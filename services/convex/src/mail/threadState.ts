import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

interface InboxStateMessage<TId extends string> {
  _id: TId;
  inInbox: boolean;
  isPinned: boolean;
  receivedAt: number;
  deliveryHold?: unknown;
}

/** Held mail (`deliveryHold.ts`) isn't in the inbox until it's released. */
export function isShownInInbox(message: {
  inInbox: boolean;
  deliveryHold?: unknown;
}) {
  return message.inInbox && message.deliveryHold === undefined;
}

export function getThreadInboxState<TId extends string>(
  messages: InboxStateMessage<TId>[],
) {
  const inboxMessages = messages.filter(isShownInInbox);
  const latestInboxMessage = inboxMessages.reduce<
    InboxStateMessage<TId> | undefined
  >(
    (latest, message) =>
      !latest || message.receivedAt > latest.receivedAt ? message : latest,
    undefined,
  );
  return {
    inInbox: latestInboxMessage !== undefined,
    isPinned: inboxMessages.some((message) => message.isPinned),
    latestInboxMessage,
    latestInboxMessageAt: latestInboxMessage?.receivedAt,
    latestInboxMessageId: latestInboxMessage?._id,
  };
}

export function getThreadRowFlags(
  thread: { unreadCount: number; isPinned?: boolean },
  legacyPinned: boolean,
) {
  return {
    isRead: thread.unreadCount === 0,
    isPinned: thread.isPinned ?? legacyPinned,
  };
}

export function getThreadProjectionUpdate<TId extends string>(
  currentLatestMessageAt: number,
  messages: InboxStateMessage<TId>[],
) {
  const state = getThreadInboxState(messages);
  const latestMessageAt = messages.reduce(
    (latest, message) => Math.max(latest, message.receivedAt),
    currentLatestMessageAt,
  );
  return {
    latestMessageAt: state.latestInboxMessageAt ?? latestMessageAt,
    latestInboxMessageAt: state.latestInboxMessageAt,
    latestInboxMessageId: state.latestInboxMessageId,
    inInbox: state.inInbox,
    isPinned: state.isPinned,
  };
}

export async function updateThreadInboxProjection(
  ctx: MutationCtx,
  threadId: Id<"threads">,
) {
  const [thread, messages] = await Promise.all([
    ctx.db.get(threadId),
    ctx.db
      .query("messages")
      .withIndex("by_thread_received", (q) => q.eq("threadId", threadId))
      .collect(),
  ]);
  if (!thread) return;
  const state = getThreadInboxState(messages);
  await ctx.db.patch(threadId, {
    latestInboxMessageAt: state.latestInboxMessageAt,
    latestInboxMessageId: state.latestInboxMessageId,
    inInbox: state.inInbox,
    isPinned: state.isPinned,
    updatedAt: Date.now(),
  });
}

export async function recalculateThread(
  ctx: MutationCtx,
  threadId: Id<"threads">,
) {
  const thread = await ctx.db.get(threadId);
  if (!thread) return;
  const messages = await ctx.db
    .query("messages")
    .withIndex("by_thread_received", (q) => q.eq("threadId", threadId))
    .collect();
  if (messages.length === 0) {
    await ctx.db.delete(threadId);
    return;
  }
  const delivered = messages.filter(
    (message) => message.deliveryHold === undefined,
  );
  const latest = (delivered.length > 0 ? delivered : messages).reduce(
    (current, message) =>
      message.receivedAt > current.receivedAt ? message : current,
  );
  const inboxState = getThreadInboxState(messages);
  await ctx.db.patch(threadId, {
    subject: latest.subject,
    snippet: latest.snippet,
    participants: uniqueAddresses(
      messages.flatMap((message) => [
        message.from,
        ...message.to,
        ...message.cc,
      ]),
    ),
    latestMessageAt:
      inboxState.latestInboxMessage?.receivedAt ?? latest.receivedAt,
    latestInboxMessageAt: inboxState.latestInboxMessageAt,
    latestInboxMessageId: inboxState.latestInboxMessageId,
    messageCount: messages.length,
    unreadCount: delivered.filter((message) => !message.isRead).length,
    inInbox: inboxState.inInbox,
    isPinned: inboxState.isPinned,
    hasAttachments: messages.some((message) => message.hasAttachments),
    updatedAt: Date.now(),
  });
}

export function uniqueAddresses(
  addresses: { address: string; name?: string }[],
) {
  return [
    ...new Map(
      addresses.map((address) => [address.address.toLowerCase(), address]),
    ).values(),
  ];
}
