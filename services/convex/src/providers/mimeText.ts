import type { ParsedMail } from "mailparser";

import { toWellFormed, truncateText } from "../mail/text";

export const MAX_TEXT_LENGTH = 100_000;
export const MAX_SUBJECT_LENGTH = 2_000;
export const MAX_ADDRESSES = 500;
export const MAX_HEADER_VALUE_LENGTH = 4_000;
const MAX_HEADERS = 500;
const MAX_HEADERS_LENGTH = 64_000;

export function optionalText(value: string | undefined, maxLength: number) {
  return value ? truncateText(toWellFormed(value), maxLength) : undefined;
}

// mailparser leaves headerLines unset when the header block is over 1 MB.
export function toHeaders(lines: ParsedMail["headerLines"] | undefined) {
  const headers = new Array<{ name: string; value: string }>();
  let length = 0;
  for (const line of (lines ?? []).slice(0, MAX_HEADERS)) {
    const name = truncateText(toWellFormed(line.key), 200);
    const value = truncateText(
      toWellFormed(line.line.slice(line.line.indexOf(":") + 1).trim()),
      MAX_HEADER_VALUE_LENGTH,
    );
    if (length + name.length + value.length > MAX_HEADERS_LENGTH) continue;
    length += name.length + value.length;
    headers.push({ name, value });
  }
  return headers;
}

export function finiteTime(date: Date | number | undefined) {
  const time = date instanceof Date ? date.getTime() : date;
  return time !== undefined && Number.isFinite(time) ? time : undefined;
}

export function collapseWhitespace(value: string) {
  return value.replace(/\s+/gu, " ").trim();
}
