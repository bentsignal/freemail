import { extractEmailLinks, formatEmailSource } from "@freemail/features/mail";

export function ReaderMessageSource({
  html,
  plainText,
}: {
  html: string | undefined;
  plainText: string | undefined;
}) {
  const links = extractEmailLinks(html);
  const source = getSourceText(html, plainText);
  const sourceLabel = html ? "HTML" : "Text";
  return (
    <div className="space-y-6 font-sans">
      <SourceLinks links={links} />
      <section>
        <h3 className="mail-label mb-2 text-[10px] font-medium tracking-wide uppercase">
          {sourceLabel}
        </h3>
        <pre className="bg-muted border-border max-h-[70vh] overflow-auto rounded-xl border p-4 font-mono text-xs leading-5 break-all whitespace-pre-wrap select-text">
          {source}
        </pre>
      </section>
    </div>
  );
}

function SourceLinks({
  links,
}: {
  links: ReturnType<typeof extractEmailLinks>;
}) {
  if (links.length === 0) return null;
  return (
    <section>
      <h3 className="mail-label mb-2 text-[10px] font-medium tracking-wide uppercase">
        Links
      </h3>
      <ol className="border-border divide-border divide-y rounded-xl border">
        {links.map((link) => (
          <li className="px-4 py-3" key={link.href}>
            <p className="text-sm leading-5 font-semibold">
              {link.text || "Untitled link"}
            </p>
            <a
              className="text-muted-foreground hover:text-foreground mt-1 block font-mono text-xs leading-5 break-all underline decoration-current/35 underline-offset-2"
              href={link.href}
              rel="noreferrer noopener"
              target="_blank"
            >
              {link.href}
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

function getSourceText(
  html: string | undefined,
  plainText: string | undefined,
) {
  if (html) return formatEmailSource(html);
  const text = plainText?.trim();
  if (text) return text;
  return "This message has no stored body.";
}
