/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { Id } from "../_generated/dataModel";
import { api, internal } from "../_generated/api";
import { CLASSIFICATION_OUTPUT_SCHEMA_VERSION } from "../classification/constants";
import schema from "../schema";

vi.mock("../convex.env", () => ({
  env: { AUTH_ALLOWED_USER_ID: "owner" },
}));

const modules = import.meta.glob("/src/**/*.ts");
const OWNER = "owner";
const NOW = Date.UTC(2026, 11, 4, 12);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

async function setup() {
  const t = convexTest(schema, modules);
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
  return { t, owner: t.withIdentity({ subject: OWNER }), accountId };
}

type Setup = Awaited<ReturnType<typeof setup>>;

async function receive(
  { t, accountId }: Setup,
  { notifyNewMail = true }: { notifyNewMail?: boolean } = {},
) {
  await t.mutation(internal.sync.internal.upsertProviderMessage, {
    ownerId: OWNER,
    accountId,
    notifyNewMail,
    message: {
      remoteMessageId: "remote-1",
      remoteThreadId: "thread-1",
      from: { address: "sender@example.com" },
      to: [{ address: "me@example.com" }],
      cc: [],
      bcc: [],
      subject: "Hello",
      snippet: "Hello there",
      plainText: "Hello there",
      headers: [],
      remoteLabelIds: [],
      receivedAt: NOW,
      hasAttachments: false,
      inInbox: true,
      isRead: false,
      direction: "incoming",
      attachments: [],
    },
  });
  return await t.run(async (ctx) => {
    const message = await ctx.db.query("messages").first();
    if (!message) throw new Error("message not stored");
    return message._id;
  });
}

async function inboxSubjects({ owner }: Setup) {
  const inbox = await owner.query(api.mail.queries.listInbox, {
    paginationOpts: { cursor: null, numItems: 10 },
  });
  return inbox.page.map((row) => row.subject);
}

async function notificationCount({ t }: Setup) {
  return await t.run(
    async (ctx) =>
      (await ctx.db.query("notificationDeliveries").collect()).length,
  );
}

async function completeClassification(
  { t }: Setup,
  messageId: Id<"messages">,
  isSpam: boolean,
) {
  const jobKey = await t.run(async (ctx) => {
    const classification = await ctx.db
      .query("messageClassifications")
      .withIndex("by_message", (q) => q.eq("messageId", messageId))
      .unique();
    if (!classification?.jobKey) throw new Error("classification not queued");
    await ctx.db.patch(classification._id, { status: "running" });
    return classification.jobKey;
  });
  await t.mutation(internal.classification.internal.complete, {
    messageId,
    jobKey,
    schemaVersion: CLASSIFICATION_OUTPUT_SCHEMA_VERSION,
    category: "personal",
    importance: 0.7,
    confidence: 0.9,
    reason: isSpam ? "Phishing (99% unsafe)" : "Safe (1% unsafe)",
    isSpam,
    threat: isSpam ? "phishing" : "safe",
    threatScore: isSpam ? 0.99 : 0.01,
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
    summary: "Sender says hello.",
    cleanedMarkdown: "Hello there",
    code: { label: "Reply", value: "C" },
    model: "gpt-6-luna",
  });
}

it("keeps fresh mail out of the inbox until it's screened and cleaned", async () => {
  const s = await setup();
  const messageId = await receive(s);

  expect(await inboxSubjects(s)).toEqual([]);
  expect(await notificationCount(s)).toBe(0);
  await expect(
    s.owner.query(api.mail.queries.getUnreadCounts, {}),
  ).resolves.toMatchObject({ all: 0 });

  await completeClassification(s, messageId, false);
  expect(await inboxSubjects(s)).toEqual([]);

  await completeCleanView(s, messageId);
  expect(await inboxSubjects(s)).toEqual(["Hello"]);
  expect(await notificationCount(s)).toBe(1);
  await expect(
    s.owner.query(api.mail.queries.getUnreadCounts, {}),
  ).resolves.toMatchObject({ all: 1 });
  const detail = await s.owner.query(api.mail.queries.getMessage, {
    messageId,
  });
  expect(detail.cleanView).toMatchObject({ summary: "Sender says hello." });
  expect(detail.cleanView?.code).toBeUndefined();
});

it("sends spam straight to Spam without a notification", async () => {
  const s = await setup();
  const messageId = await receive(s);

  await completeClassification(s, messageId, true);

  expect(await inboxSubjects(s)).toEqual([]);
  expect(await notificationCount(s)).toBe(0);
  const spam = await s.owner.query(api.mail.queries.listSpam, {
    paginationOpts: { cursor: null, numItems: 10 },
  });
  expect(spam.page.map((row) => row.subject)).toEqual(["Hello"]);
  await expect(
    s.t.run(
      async (ctx) => (await ctx.db.get(messageId))?.deliveryHold === undefined,
    ),
  ).resolves.toBe(true);
});

it("delivers held mail at the deadline when screening hasn't finished", async () => {
  const s = await setup();
  const messageId = await receive(s);

  await s.t.mutation(internal.mail.deliveryHold.releaseExpired, { messageId });

  expect(await inboxSubjects(s)).toEqual(["Hello"]);
  expect(await notificationCount(s)).toBe(1);
});

it("doesn't hold mail from a full sync", async () => {
  const s = await setup();
  await receive(s, { notifyNewMail: false });

  expect(await inboxSubjects(s)).toEqual(["Hello"]);
  expect(await notificationCount(s)).toBe(0);
});
