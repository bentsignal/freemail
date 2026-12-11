/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { Id } from "../_generated/dataModel";
import type { ClassificationCategory } from "../classification/constants";
import { api, internal } from "../_generated/api";
import { CLASSIFICATION_OUTPUT_SCHEMA_VERSION } from "../classification/constants";
import schema from "../schema";
import { MAILING_LIST_SUPPRESSION_PROMPT_VERSION } from "./suppression";

vi.mock("../convex.env", () => ({
  env: { AUTH_ALLOWED_USER_ID: "owner" },
}));

const modules = import.meta.glob("/src/**/*.ts");
const OWNER = "owner";
const NOW = Date.UTC(2026, 11, 11, 12);
const STORE = "robots@store.example";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

function newConvex() {
  return convexTest(schema, modules);
}

async function setup() {
  const t = newConvex();
  const accountId = await t.run(
    async (ctx) =>
      await ctx.db.insert("mailAccounts", {
        ownerId: OWNER,
        provider: "hosted",
        remoteAccountId: "me@example.com",
        address: "me@example.com",
        status: "connected",
        createdAt: 1,
        updatedAt: 1,
      }),
  );
  const s = { t, owner: t.withIdentity({ subject: OWNER }), accountId };
  const sourceMessageId = await receive(s, "You're unsubscribed", false);
  await t.run(async (ctx) => {
    await ctx.db.insert("mailingListSuppressions", {
      ownerId: OWNER,
      accountId,
      sourceMessageId,
      senderAddress: STORE,
      displayName: "Store",
      remoteMethod: "one_click",
      remoteStatus: "succeeded",
      createdAt: 1,
      updatedAt: 1,
    });
  });
  return s;
}

interface Setup {
  t: ReturnType<typeof newConvex>;
  owner: ReturnType<ReturnType<typeof newConvex>["withIdentity"]>;
  accountId: Id<"mailAccounts">;
}

async function receive(
  { t, accountId }: Setup,
  subject: string,
  inInbox = true,
) {
  await t.mutation(internal.sync.internal.upsertProviderMessage, {
    ownerId: OWNER,
    accountId,
    notifyNewMail: true,
    message: {
      remoteMessageId: subject,
      remoteThreadId: subject,
      from: { address: STORE, name: "Store" },
      to: [{ address: "me@example.com" }],
      cc: [],
      bcc: [],
      subject,
      snippet: subject,
      plainText: subject,
      headers: [
        {
          name: "List-Unsubscribe",
          value: "<https://store.example/unsubscribe/token>",
        },
        { name: "List-Unsubscribe-Post", value: "List-Unsubscribe=One-Click" },
      ],
      remoteLabelIds: [],
      receivedAt: NOW,
      hasAttachments: false,
      inInbox,
      isRead: false,
      direction: "incoming",
      attachments: [],
    },
  });
  return await t.run(async (ctx) => {
    const message = await ctx.db
      .query("messages")
      .filter((q) => q.eq(q.field("subject"), subject))
      .first();
    if (!message) throw new Error("message not stored");
    return message._id;
  });
}

async function classify(
  { t }: Setup,
  messageId: Id<"messages">,
  category: ClassificationCategory,
) {
  const jobKey = await t.run(async (ctx) => {
    const classification = await ctx.db
      .query("messageClassifications")
      .withIndex("by_message", (q) => q.eq("messageId", messageId))
      .unique();
    if (classification?.status !== "pending" || !classification.jobKey) {
      throw new Error("classification not queued");
    }
    await ctx.db.patch(classification._id, { status: "running" });
    return classification.jobKey;
  });
  await t.mutation(internal.classification.internal.complete, {
    messageId,
    jobKey,
    schemaVersion: CLASSIFICATION_OUTPUT_SCHEMA_VERSION,
    category,
    importance: 0.6,
    confidence: 0.95,
    reason: "Safe (3% unsafe)",
    isSpam: false,
    threat: "safe",
    threatScore: 0.03,
    codeScore: 0.02,
    signals: [],
    source: "model",
    model: "typesafe/jev-1.14",
  });
}

async function completeCleanView({ t }: Setup, messageId: Id<"messages">) {
  const jobKey = await t.run(async (ctx) => {
    const cleanView = await ctx.db
      .query("messageCleanViews")
      .withIndex("by_message", (q) => q.eq("messageId", messageId))
      .unique();
    if (!cleanView) throw new Error("clean view not queued");
    await ctx.db.patch(cleanView._id, { status: "running" });
    return cleanView.jobKey;
  });
  await t.mutation(internal.cleanView.internal.complete, {
    messageId,
    jobKey,
    summary: "Your order shipped.",
    cleanedMarkdown: "Your order shipped.",
    model: "gpt-6-luna",
  });
}

async function subjects({ owner }: Setup, list: "inbox" | "spam") {
  const query =
    list === "inbox" ? api.mail.queries.listInbox : api.mail.queries.listSpam;
  const page = await owner.query(query, {
    paginationOpts: { cursor: null, numItems: 10 },
  });
  return page.page.map((row) => row.subject);
}

async function notificationCount({ t }: Setup) {
  return await t.run(
    async (ctx) =>
      (await ctx.db.query("notificationDeliveries").collect()).length,
  );
}

it("delivers an unsubscribed store's order update to the inbox", async () => {
  const s = await setup();
  const messageId = await receive(s, "Your order is ready to ship");

  expect(await subjects(s, "inbox")).toEqual([]);
  await classify(s, messageId, "transactional");
  await completeCleanView(s, messageId);

  expect(await subjects(s, "inbox")).toEqual(["Your order is ready to ship"]);
  expect(await subjects(s, "spam")).toEqual([]);
  expect(await notificationCount(s)).toBe(1);
});

it("sends an unsubscribed store's marketing to Spam without a notification", async () => {
  const s = await setup();
  const messageId = await receive(s, "This email contains a countdown.");

  await classify(s, messageId, "newsletter");

  expect(await subjects(s, "inbox")).toEqual([]);
  expect(await subjects(s, "spam")).toEqual([
    "This email contains a countdown.",
  ]);
  expect(await notificationCount(s)).toBe(0);
});

it("keeps an order update in place when the sender is resynced", async () => {
  const s = await setup();
  const messageId = await receive(s, "Order confirmed");
  await classify(s, messageId, "transactional");
  await completeCleanView(s, messageId);

  await receive(s, "Order confirmed");

  expect(await subjects(s, "inbox")).toEqual(["Order confirmed"]);
});

it("rescreens order mail an unsubscribe sent to Spam", async () => {
  const s = await setup();
  const orderId = await receive(s, "Your order is ready to ship");
  const promoId = await receive(s, "RIP our budget");
  for (const messageId of [orderId, promoId]) {
    await s.t.mutation(internal.mail.deliveryHold.releaseExpired, {
      messageId,
    });
  }
  await s.t.run(async (ctx) => {
    for (const messageId of [orderId, promoId]) {
      const classification = await ctx.db
        .query("messageClassifications")
        .withIndex("by_message", (q) => q.eq("messageId", messageId))
        .unique();
      if (!classification) throw new Error("classification missing");
      await ctx.db.patch(classification._id, {
        status: "classified",
        category: "newsletter",
        isSpam: true,
        source: "manual",
        promptVersion: MAILING_LIST_SUPPRESSION_PROMPT_VERSION,
        jobKey: `suppression:${messageId}`,
        updatedAt: NOW - 1,
      });
    }
  });
  expect(await subjects(s, "spam")).toHaveLength(2);

  const result = await s.t.mutation(
    internal.mailingLists.internal.rescreenSuppressedSpam,
    { ownerId: OWNER },
  );
  expect(result).toMatchObject({ done: true, queued: 2 });

  await classify(s, orderId, "transactional");
  await classify(s, promoId, "newsletter");

  expect(await subjects(s, "inbox")).toEqual(["Your order is ready to ship"]);
  expect(await subjects(s, "spam")).toEqual(["RIP our budget"]);
  await expect(
    s.t.run(
      async (ctx) =>
        (await ctx.db.query("mailingListSuppressions").first())?.disabledAt ===
        undefined,
    ),
  ).resolves.toBe(true);
});
