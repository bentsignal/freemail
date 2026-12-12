export { DEMO_MAIL_ACCOUNTS, DEMO_MAIL_THREADS } from "./demo";
export { readCachedAccountPage } from "./account-page-cache";
export { parseEmailText } from "./email-text";
export { prepareEmailHtmlForDisplay } from "./email-html";
export { extractEmailLinks, formatEmailSource } from "./email-source";
export type { EmailSourceLink } from "./email-source";
export {
  normalizeRecipientFields,
  normalizeRecipients,
  parseRecipientFields,
  parseRecipientList,
} from "./recipients";
export {
  canMoveMailThreadToInbox,
  getMailLocationLabel,
  getMailLocationTag,
  getMailThreadPlacement,
} from "./location";
export type {
  MailLocation,
  MailLocationKind,
  MailThreadPlacement,
} from "./location";
export { getReplyAddress, getReplyRecipient } from "./reply";
export {
  getDefaultReaderView,
  getReaderText,
  stripQuotedReply,
} from "./reader-view";
export type { MailReaderView } from "./reader-view";
export {
  getStrongSemanticMessageIds,
  mergeSearchResults,
  SEMANTIC_SEARCH_MIN_SCORE,
} from "./search";
export { sortPinnedMailRows } from "./order";
export {
  formatRecipientAddresses,
  formatSentRecipients,
  getSentStatusLabel,
  getSentSubject,
} from "./sent";
export type { SentStatus } from "./sent";
export { dedupeThreadRows } from "./thread-rows";
export type {
  ComposerAttachment,
  ComposerDraft,
  MailAccount,
  MailAccountFilter,
  MailAccountId,
  MailAddress,
  MailAttachment,
  MailMessage,
  MailProvider,
  MailThread,
} from "./types";
export type { EmailTextBlock, EmailTextInline } from "./email-text";
export type {
  RecipientAddress,
  RecipientFields,
  RecipientFieldsResult,
  RecipientParseResult,
} from "./recipients";
export {
  isReplyDraftWorthKeeping,
  mergeServerReplyDrafts,
  parseReplyDraftState,
  serializeReplyDraftState,
  toComposerDraft,
  toReplyDraft,
} from "./reply-drafts";
export type {
  ReplyDraft,
  ReplyDraftState,
  ServerReplyDraft,
} from "./reply-drafts";
export { createReplyDraftStore } from "./reply-draft-store";
export type {
  ReplyDraftRemote,
  ReplyDraftStorage,
  SavedReplyDraft,
} from "./reply-draft-store";
