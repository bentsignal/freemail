import { v } from "convex/values";

/* eslint-disable max-lines -- Mail's shared document validators intentionally remain colocated. */

export const vMailProvider = v.union(
  v.literal("gmail"),
  v.literal("microsoft"),
  v.literal("icloud"),
  v.literal("hosted"),
);

export const vMailAccountStatus = v.union(
  v.literal("connected"),
  v.literal("syncing"),
  v.literal("error"),
  v.literal("reauthorization_required"),
  v.literal("disconnected"),
);

export const vMailFolderKind = v.union(
  v.literal("inbox"),
  v.literal("sent"),
  v.literal("drafts"),
  v.literal("archive"),
  v.literal("trash"),
  v.literal("junk"),
  v.literal("custom"),
);

export const vMailboxAddress = v.object({
  address: v.string(),
  name: v.optional(v.string()),
});

export const vMessageHeader = v.object({
  name: v.string(),
  value: v.string(),
});

export const vFocusBucket = v.union(
  v.literal("focused"),
  v.literal("other"),
  v.literal("unclassified"),
);

export const vMessageDirection = v.union(
  v.literal("incoming"),
  v.literal("outgoing"),
);

export const vMessageBodyState = v.union(
  v.literal("available"),
  v.literal("remote"),
  v.literal("truncated"),
);

export const vMailAccount = v.object({
  ownerId: v.string(),
  provider: vMailProvider,
  remoteAccountId: v.string(),
  address: v.string(),
  displayName: v.optional(v.string()),
  displayLabel: v.optional(v.string()),
  status: vMailAccountStatus,
  isDemo: v.optional(v.boolean()),
  syncCursor: v.optional(v.string()),
  grantedScopes: v.optional(v.array(v.string())),
  credentialKeyVersion: v.optional(v.string()),
  connectedAt: v.optional(v.number()),
  lastSyncedAt: v.optional(v.number()),
  lastSyncError: v.optional(v.string()),
  deletingAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vMailFolder = v.object({
  ownerId: v.string(),
  accountId: v.id("mailAccounts"),
  remoteFolderId: v.string(),
  name: v.string(),
  kind: vMailFolderKind,
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vThread = v.object({
  ownerId: v.string(),
  accountId: v.id("mailAccounts"),
  remoteThreadId: v.string(),
  subject: v.string(),
  snippet: v.string(),
  participants: v.array(vMailboxAddress),
  latestMessageAt: v.number(),
  latestInboxMessageAt: v.optional(v.number()),
  latestInboxMessageId: v.optional(v.id("messages")),
  messageCount: v.number(),
  unreadCount: v.number(),
  inInbox: v.optional(v.boolean()),
  isPinned: v.optional(v.boolean()),
  archivedAt: v.optional(v.number()),
  hasAttachments: v.boolean(),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vMessage = v.object({
  ownerId: v.string(),
  accountId: v.id("mailAccounts"),
  threadId: v.id("threads"),
  remoteMessageId: v.string(),
  internetMessageId: v.optional(v.string()),
  direction: vMessageDirection,
  from: vMailboxAddress,
  replyTo: v.optional(v.array(vMailboxAddress)),
  to: v.array(vMailboxAddress),
  cc: v.array(vMailboxAddress),
  bcc: v.array(vMailboxAddress),
  subject: v.string(),
  snippet: v.string(),
  searchText: v.string(),
  headers: v.optional(v.array(vMessageHeader)),
  remoteLabelIds: v.optional(v.array(v.string())),
  bodyState: vMessageBodyState,
  sentAt: v.optional(v.number()),
  receivedAt: v.number(),
  hasAttachments: v.boolean(),
  inInbox: v.boolean(),
  archivedAt: v.optional(v.number()),
  archivedFromInbox: v.optional(v.boolean()),
  hiddenAt: v.optional(v.number()),
  /** New mail kept out of the inbox until it's screened (`deliveryHold.ts`). */
  deliveryHold: v.optional(v.object({ heldAt: v.number() })),
  isRead: v.boolean(),
  isPinned: v.boolean(),
  focusBucket: v.optional(vFocusBucket),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vMessageContent = v.object({
  ownerId: v.string(),
  messageId: v.id("messages"),
  plainText: v.optional(v.string()),
  sanitizedHtml: v.optional(v.string()),
  htmlStorageId: v.optional(v.id("_storage")),
  rawStorageId: v.optional(v.id("_storage")),
  truncated: v.boolean(),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vAttachmentStatus = v.union(
  v.literal("remote"),
  v.literal("available"),
  v.literal("error"),
);

export const vAttachment = v.object({
  ownerId: v.string(),
  messageId: v.id("messages"),
  remoteAttachmentId: v.string(),
  fileName: v.string(),
  contentType: v.string(),
  size: v.number(),
  isInline: v.boolean(),
  contentId: v.optional(v.string()),
  status: vAttachmentStatus,
  storageId: v.optional(v.id("_storage")),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vClassificationStatus = v.union(
  v.literal("pending"),
  v.literal("running"),
  v.literal("classified"),
  v.literal("failed"),
);

export const vClassificationCategory = v.union(
  v.literal("personal"),
  v.literal("action_required"),
  v.literal("transactional"),
  v.literal("newsletter"),
  v.literal("notification"),
  v.literal("noise"),
);

export const vStoredClassificationCategory = v.union(
  v.literal("unclassified"),
  vClassificationCategory,
);

export const vClassificationSource = v.union(
  v.literal("seed"),
  v.literal("rules"),
  v.literal("model"),
  v.literal("manual"),
);

export const vMailThreat = v.union(
  v.literal("safe"),
  v.literal("spam"),
  v.literal("scam"),
  v.literal("phishing"),
);

export const vClassificationSignal = v.object({
  code: v.string(),
  explanation: v.string(),
  weight: v.number(),
});

export const vMessageClassification = v.object({
  ownerId: v.string(),
  messageId: v.id("messages"),
  status: vClassificationStatus,
  bucket: v.optional(vFocusBucket),
  category: vStoredClassificationCategory,
  importance: v.number(),
  confidence: v.number(),
  reason: v.string(),
  summary: v.string(),
  cleanedMarkdown: v.optional(v.string()),
  isSpam: v.optional(v.boolean()),
  /** Jev's screening verdict and how likely it found the mail unsafe. */
  threat: v.optional(vMailThreat),
  threatScore: v.optional(v.number()),
  /** How likely Jev found a code to use; the clean view's code shows past 0.5. */
  codeScore: v.optional(v.number()),
  shouldEmbed: v.boolean(),
  source: vClassificationSource,
  promptVersion: v.string(),
  outputSchemaVersion: v.optional(v.string()),
  jobKey: v.optional(v.string()),
  inputHash: v.optional(v.string()),
  attempt: v.optional(v.number()),
  nextAttemptAt: v.optional(v.number()),
  signals: v.optional(v.array(vClassificationSignal)),
  model: v.optional(v.string()),
  error: v.optional(v.string()),
  generateCleanViewAfterClassification: v.optional(v.boolean()),
  recoveryAttemptedAt: v.optional(v.number()),
  classifiedAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

/** One per thread the inbox counts as unread (see `inboxUnread.ts`). */
export const vInboxUnreadThread = v.object({
  ownerId: v.string(),
  accountId: v.id("mailAccounts"),
  threadId: v.id("threads"),
});

/** Each account's count of `inboxUnreadThreads`, one document per owner. */
export const vInboxUnreadCounts = v.object({
  ownerId: v.string(),
  byAccount: v.record(v.string(), v.number()),
  /** Set once every unread thread has been counted; until then reads scan. */
  readyAt: v.optional(v.number()),
  updatedAt: v.number(),
});

export const vCleanViewStatus = v.union(
  v.literal("pending"),
  v.literal("running"),
  v.literal("ready"),
  v.literal("failed"),
);

export const vMessageCleanView = v.object({
  ownerId: v.string(),
  messageId: v.id("messages"),
  status: vCleanViewStatus,
  promptVersion: v.string(),
  outputSchemaVersion: v.string(),
  jobKey: v.string(),
  inputHash: v.string(),
  summary: v.optional(v.string()),
  /** The message's own words without markup, quotes, or signatures. */
  cleanedMarkdown: v.optional(v.string()),
  /** A short task-first overview; absent on views from before clean-view-v4. */
  summaryMarkdown: v.optional(v.string()),
  code: v.optional(
    v.object({
      label: v.string(),
      value: v.string(),
    }),
  ),
  model: v.optional(v.string()),
  error: v.optional(v.string()),
  generatedAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vSyncReason = v.union(
  v.literal("initial"),
  v.literal("incremental"),
  v.literal("manual"),
  v.literal("reconcile"),
);

export const vSyncStatus = v.union(
  v.literal("pending"),
  v.literal("running"),
  v.literal("succeeded"),
  v.literal("failed"),
);

export const vSyncRun = v.object({
  ownerId: v.string(),
  accountId: v.id("mailAccounts"),
  reason: vSyncReason,
  status: vSyncStatus,
  cursor: v.optional(v.string()),
  attempt: v.number(),
  error: v.optional(v.string()),
  createdAt: v.number(),
  startedAt: v.optional(v.number()),
  completedAt: v.optional(v.number()),
  updatedAt: v.number(),
});

export const vEncryptedEnvelope = v.object({
  formatVersion: v.literal(1),
  keyVersion: v.string(),
  iv: v.string(),
  ciphertext: v.string(),
});

export const vProviderCredential = v.object({
  ownerId: v.string(),
  accountId: v.id("mailAccounts"),
  provider: vMailProvider,
  encryptedTokens: vEncryptedEnvelope,
  tokenExpiresAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vProviderOAuthState = v.object({
  ownerId: v.string(),
  provider: vMailProvider,
  stateHash: v.string(),
  encryptedCodeVerifier: vEncryptedEnvelope,
  returnPath: v.string(),
  expiresAt: v.number(),
  createdAt: v.number(),
});

export const vOutboxStatus = v.union(
  v.literal("pending"),
  v.literal("sending"),
  v.literal("sent"),
  v.literal("failed"),
);

export const vOutboxMessage = v.object({
  ownerId: v.string(),
  accountId: v.id("mailAccounts"),
  idempotencyKey: v.string(),
  to: v.array(vMailboxAddress),
  cc: v.array(vMailboxAddress),
  bcc: v.array(vMailboxAddress),
  subject: v.string(),
  plainText: v.string(),
  replyToMessageId: v.optional(v.id("messages")),
  replyToInternetMessageId: v.optional(v.string()),
  replyToRemoteMessageId: v.optional(v.string()),
  attachmentIds: v.optional(v.array(v.id("draftAttachments"))),
  sentAttachments: v.optional(
    v.array(
      v.object({
        fileName: v.string(),
        contentType: v.string(),
        size: v.number(),
      }),
    ),
  ),
  status: vOutboxStatus,
  attempt: v.number(),
  leaseId: v.optional(v.string()),
  remoteMessageId: v.optional(v.string()),
  error: v.optional(v.string()),
  sentAt: v.optional(v.number()),
  createdAt: v.number(),
  updatedAt: v.number(),
});

export const vDraftAttachmentStatus = v.union(
  v.literal("pending"),
  v.literal("ready"),
  v.literal("claimed"),
);

export const vDraftAttachment = v.object({
  ownerId: v.string(),
  fileName: v.string(),
  contentType: v.string(),
  declaredSize: v.number(),
  size: v.optional(v.number()),
  sha256: v.optional(v.string()),
  storageId: v.optional(v.id("_storage")),
  status: vDraftAttachmentStatus,
  outboxId: v.optional(v.id("outboxMessages")),
  createdAt: v.number(),
  updatedAt: v.number(),
});
