import { makeFunctionReference } from "convex/server";
import { v } from "convex/values";

import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation } from "../functions";
import { queueNewMailNotification } from "../notifications/internal";
import { getClassificationForMessage } from "./helpers";
import { recalculateThread } from "./threadState";

/**
 * Fresh incoming mail stays out of the inbox, the unread counts, and
 * notifications until Jev has screened it and its clean view is ready, so
 * junk never shows up and mail never flickers from raw to clean. Spam goes
 * straight to the Spam mailbox. Past this deadline the mail is delivered
 * whatever is still pending.
 */
export const DELIVERY_HOLD_MAX_MS = 15_000;

const RELEASE_EXPIRED = makeFunctionReference<
  "mutation",
  { messageId: Id<"messages"> },
  null
>("mail/deliveryHold:releaseExpired");

export function shouldHoldDelivery(args: {
  notifyNewMail: boolean;
  messageExists: boolean;
  direction: "incoming" | "outgoing";
  inInbox: boolean;
  suppressed: boolean;
}) {
  return (
    args.notifyNewMail &&
    !args.messageExists &&
    args.direction === "incoming" &&
    args.inInbox &&
    !args.suppressed
  );
}

export async function holdDelivery(
  ctx: MutationCtx,
  messageId: Id<"messages">,
  now: number,
) {
  await ctx.db.patch(messageId, { deliveryHold: { heldAt: now } });
  await ctx.scheduler.runAfter(DELIVERY_HOLD_MAX_MS, RELEASE_EXPIRED, {
    messageId,
  });
}

/** Delivers held mail once screening, and the clean view, have finished. */
export async function releaseDeliveryIfReady(
  ctx: MutationCtx,
  messageId: Id<"messages">,
) {
  const message = await ctx.db.get(messageId);
  if (!message?.deliveryHold) return;
  const [classification, cleanView] = await Promise.all([
    getClassificationForMessage(ctx, messageId),
    ctx.db
      .query("messageCleanViews")
      .withIndex("by_message", (q) => q.eq("messageId", messageId))
      .unique(),
  ]);
  if (!isScreened(classification)) return;
  if (
    classification?.isSpam !== true &&
    (cleanView?.status === "pending" || cleanView?.status === "running")
  ) {
    return;
  }
  await releaseDelivery(ctx, message, classification);
}

export const releaseExpired = internalMutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, args) => {
    const message = await ctx.db.get(args.messageId);
    if (!message?.deliveryHold) return null;
    await releaseDelivery(
      ctx,
      message,
      await getClassificationForMessage(ctx, message._id),
    );
    return null;
  },
});

async function releaseDelivery(
  ctx: MutationCtx,
  message: Doc<"messages">,
  classification: Doc<"messageClassifications"> | null,
) {
  await ctx.db.patch(message._id, { deliveryHold: undefined });
  await recalculateThread(ctx, message.threadId);
  if (message.inInbox && classification?.isSpam !== true) {
    await queueNewMailNotification(ctx, {
      ownerId: message.ownerId,
      messageId: message._id,
    });
  }
}

function isScreened(classification: Doc<"messageClassifications"> | null) {
  return (
    classification?.status === "classified" ||
    classification?.status === "failed"
  );
}
