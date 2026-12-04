import { useRef, useState } from "react";

import type { EmailTextBlock, EmailTextInline } from "@freemail/features/mail";
import {
  parseEmailText,
  prepareEmailHtmlForDisplay,
} from "@freemail/features/mail";

import type { ThreadMessageDetail } from "../types";
import { formatFullDate, getInitials } from "../format";
import { ReaderAttachments } from "./reader-attachments";
import { ReaderMessageSource } from "./reader-message-source";

export type ReaderViewMode = "clean" | "original" | "source";

export function ReaderMessage({
  message,
  viewMode,
}: {
  message: ThreadMessageDetail;
  viewMode: ReaderViewMode;
}) {
  const senderName = getAddressName(message.from);
  const recipients = [...message.to, ...message.cc];

  return (
    <section className="pt-7">
      <header className="flex items-center gap-3">
        <div className="border-border bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-[11px] border text-[11px] font-semibold">
          {getInitials(senderName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <p className="truncate text-sm font-semibold">{senderName}</p>
            <time className="mail-label ml-auto shrink-0 text-[11px] font-medium tabular-nums">
              {formatFullDate(
                new Date(message.sentAt ?? message.receivedAt).toISOString(),
              )}
            </time>
          </div>
          <p className="mail-label mt-0.5 truncate text-[11px] font-medium">
            {message.from.address} · to {formatRecipients(recipients)}
          </p>
        </div>
      </header>

      <div className="text-foreground mt-7 space-y-5 text-[17px] leading-[1.75] tracking-[-0.008em] sm:pl-[52px] sm:text-[18px]">
        <ReaderMessageContent
          message={message}
          senderName={senderName}
          viewMode={viewMode}
        />
      </div>

      <ReaderAttachments attachments={message.attachments} />
    </section>
  );
}

function ReaderMessageContent({
  message,
  senderName,
  viewMode,
}: {
  message: ThreadMessageDetail;
  senderName: string;
  viewMode: ReaderViewMode;
}) {
  const html = message.content?.sanitizedHtml;
  if (viewMode === "source") {
    return (
      <ReaderMessageSource html={html} plainText={message.content?.plainText} />
    );
  }
  if (viewMode === "original" && html) {
    return (
      <OriginalHtml html={html} title={`Original email from ${senderName}`} />
    );
  }
  const body = parseEmailText(getReaderBody(message, viewMode), {
    markdown: viewMode === "clean",
  });
  return (
    <>
      <OriginalUnavailableNotice viewMode={viewMode} />
      <EmailMessageBody blocks={body} messageId={message._id} />
    </>
  );
}

function OriginalUnavailableNotice({ viewMode }: { viewMode: ReaderViewMode }) {
  if (viewMode !== "original") return null;
  return (
    <p className="mail-label font-sans text-xs">
      Original HTML is not available for this older message. Showing its
      extracted text.
    </p>
  );
}

function OriginalHtml({ html, title }: { html: string; title: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(420);
  return (
    <iframe
      className="border-border w-full rounded-xl border bg-white"
      height={height}
      onLoad={() => {
        const nextHeight = frameRef.current?.contentDocument?.body.scrollHeight;
        if (nextHeight)
          setHeight(Math.max(320, Math.min(2_400, nextHeight + 32)));
      }}
      ref={frameRef}
      referrerPolicy="no-referrer"
      sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin"
      srcDoc={prepareEmailHtmlForDisplay(html)}
      title={title}
    />
  );
}

function EmailMessageBody({
  blocks,
  messageId,
}: {
  blocks: EmailTextBlock[];
  messageId: string;
}) {
  if (blocks.length === 0) {
    return <p>This message body has not been downloaded yet.</p>;
  }
  return blocks.map((block, index) => (
    <EmailBlock block={block} key={`${messageId}-${block.type}-${index}`} />
  ));
}

function EmailBlock({ block }: { block: EmailTextBlock }) {
  if (block.type === "heading") {
    return (
      <h3 className={getHeadingClassName(block.level)}>
        <EmailInlineContent content={block.content} />
      </h3>
    );
  }
  if (block.type === "paragraph") {
    return (
      <p className="whitespace-pre-line">
        <EmailInlineContent content={block.content} />
      </p>
    );
  }
  if (block.type === "quote") {
    return (
      <blockquote className="border-border text-muted-foreground space-y-3 border-l-2 pl-4">
        {block.paragraphs.map((paragraph, index) => (
          <p className="whitespace-pre-line" key={index}>
            <EmailInlineContent content={paragraph} />
          </p>
        ))}
      </blockquote>
    );
  }
  if (block.ordered) {
    return (
      <ol className="list-decimal space-y-2 pl-6" start={block.start}>
        <EmailListItems items={block.items} />
      </ol>
    );
  }
  return (
    <ul className="marker:text-muted-foreground list-disc space-y-2 pl-6">
      <EmailListItems items={block.items} />
    </ul>
  );
}

function getHeadingClassName(level: number) {
  if (level === 1) return "text-2xl font-semibold leading-tight";
  if (level === 2) return "text-xl font-semibold leading-snug";
  return "text-lg font-semibold leading-snug";
}

function EmailListItems({ items }: { items: EmailTextInline[][] }) {
  return items.map((item, index) => (
    <li className="pl-1 whitespace-pre-line" key={index}>
      <EmailInlineContent content={item} />
    </li>
  ));
}

function EmailInlineContent({ content }: { content: EmailTextInline[] }) {
  return content.map((token, index) => (
    <EmailInline key={`${token.type}-${index}`} token={token} />
  ));
}

function EmailInline({ token }: { token: EmailTextInline }) {
  if (token.type === "text") return <span>{token.value}</span>;
  if (token.type === "strong") return <strong>{token.value}</strong>;
  if (token.type === "emphasis") return <em>{token.value}</em>;
  if (token.type === "code") {
    return (
      <code className="bg-muted rounded px-1 py-0.5 font-mono text-[0.82em]">
        {token.value}
      </code>
    );
  }
  if (token.href.toLowerCase().startsWith("mailto:")) {
    return (
      <a
        className="text-foreground font-sans text-[0.84em] font-semibold underline decoration-current/35 underline-offset-3 hover:decoration-current"
        href={token.href}
        title={token.href}
      >
        {token.display}
      </a>
    );
  }
  return (
    <a
      className="text-foreground font-sans text-[0.84em] font-semibold underline decoration-current/35 underline-offset-3 hover:decoration-current"
      href={token.href}
      rel="noreferrer noopener"
      target="_blank"
      title={token.href}
    >
      {token.display}
    </a>
  );
}

function formatRecipients(recipients: ThreadMessageDetail["to"]) {
  if (recipients.length === 0) return "undisclosed recipients";
  return recipients.map(getAddressName).join(", ");
}

function getAddressName(address: ThreadMessageDetail["from"]) {
  const name = address.name?.trim();
  if (name) return name;
  return address.address;
}

function readableBody(value: string | undefined, fallback: string) {
  const body = value?.trim();
  if (!body || body === "undefined" || body === "null") return fallback;
  return body;
}

function getReaderBody(message: ThreadMessageDetail, viewMode: ReaderViewMode) {
  const source =
    viewMode === "clean"
      ? (message.cleanView?.cleanedMarkdown ?? message.content?.plainText)
      : message.content?.plainText;
  return readableBody(source, message.snippet);
}
