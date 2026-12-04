import { decodeVisibleEntities } from "./email-text";

export interface EmailSourceLink {
  href: string;
  text: string;
}

const ANCHOR_PATTERN = /<a\b([^>]*)>([\s\S]*?)<\/a>/giu;
const HREF_PATTERN = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/iu;
const LINK_SCHEME_PATTERN = /^(?:https?|mailto):/iu;

export function extractEmailLinks(html: string | undefined) {
  const links = new Map<string, EmailSourceLink>();
  for (const [, attributes = "", content = ""] of html?.matchAll(
    ANCHOR_PATTERN,
  ) ?? []) {
    const link = parseAnchor(attributes, content);
    if (!link) continue;
    const existing = links.get(link.href);
    if (!existing) links.set(link.href, link);
    else if (!existing.text) existing.text = link.text;
  }
  return [...links.values()];
}

function parseAnchor(attributes: string, content: string) {
  const match = HREF_PATTERN.exec(attributes);
  const href = decodeVisibleEntities(
    match?.[1] ?? match?.[2] ?? match?.[3] ?? "",
  ).trim();
  if (!LINK_SCHEME_PATTERN.test(href)) return undefined;
  const text = decodeVisibleEntities(content.replace(/<[^>]*>/gu, " "))
    .replace(/\s+/gu, " ")
    .trim();
  return { href, text } satisfies EmailSourceLink;
}

export function formatEmailSource(html: string) {
  return html
    .replace(/>\s*</gu, ">\n<")
    .replace(/\n{2,}/gu, "\n")
    .trim();
}
