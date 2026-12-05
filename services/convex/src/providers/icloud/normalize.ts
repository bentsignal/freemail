"use node";

/* eslint-disable complexity -- RFC 5322 normalization deliberately handles absent and partial message fields. */
import type {
  FetchMessageObject,
  ListResponse,
  MessageAddressObject,
} from "imapflow";
import { simpleParser } from "mailparser";

import type { NormalizedMessage } from "../types";
import { sanitizeEmailHtml } from "../../mail/html";
import { toWellFormed, truncateText } from "../../mail/text";
import {
  collapseWhitespace,
  finiteTime,
  MAX_ADDRESSES,
  MAX_HEADER_VALUE_LENGTH,
  MAX_SUBJECT_LENGTH,
  MAX_TEXT_LENGTH,
  optionalText,
  toHeaders,
} from "../mimeText";
import {
  createAttachmentId,
  createRemoteMessageId,
  createThreadId,
} from "./identifiers";

export async function normalizeMessage(
  accountAddress: string,
  mailbox: ListResponse,
  uidValidity: string,
  message: FetchMessageObject,
) {
  const parsed = await simpleParser(message.source ?? Buffer.alloc(0));
  const direction = mailboxKind(mailbox) === "sent" ? "outgoing" : "incoming";
  const receivedAt =
    finiteTime(parsed.date) ??
    finiteTime(message.envelope?.date) ??
    finiteTime(toDate(message.internalDate)) ??
    Date.now();
  const internetMessageId = message.envelope?.messageId;
  const remoteMessageId = createRemoteMessageId(
    mailbox.path,
    uidValidity,
    message.uid,
  );
  const plainText = optionalText(parsed.text, MAX_TEXT_LENGTH);
  const sanitizedHtml = sanitizeEmailHtml(
    typeof parsed.html === "string"
      ? truncateText(parsed.html, MAX_TEXT_LENGTH)
      : undefined,
  );
  const subject = optionalText(
    parsed.subject ?? message.envelope?.subject,
    MAX_SUBJECT_LENGTH,
  );
  const snippet = truncateText(
    collapseWhitespace(plainText ?? subject ?? ""),
    500,
  );
  const references = Array.isArray(parsed.references)
    ? parsed.references
    : parsed.references
      ? [parsed.references]
      : [];
  return {
    remoteMessageId,
    remoteThreadId: createThreadId(
      references.at(0) ?? message.envelope?.inReplyTo ?? internetMessageId,
      parsed.subject,
    ),
    internetMessageId: optionalText(internetMessageId, MAX_HEADER_VALUE_LENGTH),
    from: toAddresses(message.envelope?.from)[0] ?? {
      address: accountAddress,
    },
    replyTo: optionalAddresses(message.envelope?.replyTo),
    to: toAddresses(message.envelope?.to),
    cc: toAddresses(message.envelope?.cc),
    bcc: toAddresses(message.envelope?.bcc),
    subject: subject ?? "(no subject)",
    snippet,
    plainText,
    sanitizedHtml: sanitizedHtml && toWellFormed(sanitizedHtml),
    headers: toHeaders(parsed.headerLines),
    remoteLabelIds: [mailbox.path],
    sentAt: direction === "outgoing" ? receivedAt : undefined,
    receivedAt,
    hasAttachments: parsed.attachments.length > 0,
    inInbox: mailboxKind(mailbox) === "inbox",
    isRead: message.flags?.has("\\Seen") ?? false,
    direction,
    attachments: parsed.attachments.map((attachment, index) => ({
      remoteAttachmentId: createAttachmentId(remoteMessageId, index),
      fileName:
        optionalText(attachment.filename, 500) ?? `attachment-${index + 1}`,
      contentType:
        optionalText(attachment.contentType, 255) ?? "application/octet-stream",
      size: Number.isFinite(attachment.size) ? attachment.size : 0,
      isInline:
        attachment.contentDisposition === "inline" ||
        attachment.related === true,
      contentId: optionalText(attachment.contentId, 1_000),
    })),
  } satisfies NormalizedMessage;
}

export function isSelectableMailbox(mailbox: ListResponse) {
  return !mailbox.flags.has("\\Noselect");
}

export function toNormalizedFolder(mailbox: ListResponse) {
  return {
    remoteFolderId: mailbox.path,
    name: mailbox.name,
    kind: mailboxKind(mailbox),
  };
}

function mailboxKind(mailbox: ListResponse) {
  const specialUse = mailbox.specialUse?.toLowerCase();
  if (mailbox.path.toUpperCase() === "INBOX" || specialUse === "\\inbox") {
    return "inbox" as const;
  }
  if (specialUse === "\\sent") return "sent" as const;
  if (specialUse === "\\drafts") return "drafts" as const;
  if (specialUse === "\\archive" || specialUse === "\\all") {
    return "archive" as const;
  }
  if (specialUse === "\\trash") return "trash" as const;
  if (specialUse === "\\junk") return "junk" as const;
  return "custom" as const;
}

function toAddresses(addresses: MessageAddressObject[] | undefined) {
  return (addresses ?? [])
    .filter((address) => Boolean(address.address?.includes("@")))
    .slice(0, MAX_ADDRESSES)
    .map((address) => ({
      address: toWellFormed(address.address?.toLowerCase() ?? ""),
      name: optionalText(address.name, 500),
    }));
}

function optionalAddresses(addresses: MessageAddressObject[] | undefined) {
  const normalized = toAddresses(addresses);
  return normalized.length > 0 ? normalized : undefined;
}

function toDate(value: Date | string | undefined) {
  return typeof value === "string" ? new Date(value) : value;
}
