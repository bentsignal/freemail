export type MailReaderView = "clean" | "summary" | "original" | "source";

export interface ReaderViewMessage {
  category?: string;
  direction?: "incoming" | "outgoing";
}

/**
 * A conversation (Shawn replied, or a person wrote more than once) opens
 * clean, a person's first email opens as they sent it, and everything else
 * opens summarized.
 */
export function getDefaultReaderView(messages: readonly ReaderViewMessage[]) {
  const isConversation =
    messages.some((message) => message.direction === "outgoing") ||
    (messages.length > 1 && messages.at(-1)?.category === "personal");
  if (isConversation) return "clean";
  if (messages.at(-1)?.category === "personal") return "original";
  return "summary";
}

export interface ReaderTextSource {
  cleanedMarkdown?: string;
  plainText?: string | readonly string[];
  summaryMarkdown?: string;
}

/**
 * Clean views from before `summaryMarkdown` existed hold an overview in
 * `cleanedMarkdown`, so only the summary view shows it; their clean view
 * falls back to the plain text without its quoted history and signature.
 */
export function getReaderText(
  source: ReaderTextSource,
  view: "clean" | "summary",
) {
  const cleaned = usableText(source.cleanedMarkdown);
  const summary = usableText(source.summaryMarkdown);
  if (view === "summary" && (summary ?? cleaned)) {
    return { markdown: true, text: summary ?? cleaned };
  }
  if (view === "clean" && source.summaryMarkdown !== undefined && cleaned) {
    return { markdown: true, text: cleaned };
  }
  const plainText =
    typeof source.plainText === "string"
      ? source.plainText
      : source.plainText?.join("\n\n");
  return { markdown: false, text: stripQuotedReply(usableText(plainText)) };
}

const SIGNATURE_DELIMITER = /^--\s*$/u;
const MOBILE_SIGNATURE = /^sent from my [\p{L}\s]+$/iu;
const ORIGINAL_MESSAGE = /^-{2,}\s*original message\s*-{2,}$/iu;
const ATTRIBUTION_START = /^on\s/iu;
const ATTRIBUTION_END = /wrote:$/iu;
const OUTLOOK_FROM = /^from:\s/iu;
const OUTLOOK_SENT = /^(sent|date):\s/iu;

/** Drops quoted earlier messages, the signature, and "Sent from my iPhone". */
export function stripQuotedReply(text: string | undefined) {
  if (!text) return text;
  const lines = text.split(/\r?\n/u);
  const kept = lines
    .slice(0, findReplyStart(lines))
    .filter((line) => !MOBILE_SIGNATURE.test(line.trim()));
  return kept.join("\n").trim() || text.trim();
}

function findReplyStart(lines: readonly string[]) {
  const index = lines.findIndex((_, lineIndex) =>
    isReplyStart(lines, lineIndex),
  );
  return index === -1 ? lines.length : index;
}

function isReplyStart(lines: readonly string[], index: number) {
  const rawLine = lines[index] ?? "";
  const line = rawLine.trim();
  const next = lines[index + 1]?.trim() ?? "";
  return (
    SIGNATURE_DELIMITER.test(rawLine) ||
    ORIGINAL_MESSAGE.test(line) ||
    isAttribution(line, next) ||
    (OUTLOOK_FROM.test(line) && OUTLOOK_SENT.test(next)) ||
    (line.startsWith(">") && isQuotedToEnd(lines.slice(index)))
  );
}

function isAttribution(line: string, next: string) {
  return (
    ATTRIBUTION_START.test(line) &&
    (ATTRIBUTION_END.test(line) || ATTRIBUTION_END.test(next))
  );
}

function isQuotedToEnd(lines: readonly string[]) {
  return lines.every((line) => {
    const trimmed = line.trim();
    return !trimmed || trimmed.startsWith(">");
  });
}

function usableText(value: string | undefined) {
  const text = value?.trim();
  if (!text || text === "undefined" || text === "null") return undefined;
  return text;
}
