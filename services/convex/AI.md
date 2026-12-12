# AI classification and semantic search

New provider inbox mail is classified asynchronously while Freemail keeps one
chronological inbox. Message fields are bounded and normalized before they are
sent as untrusted JSON to the model. The model receives no tools, URLs are not
fetched, and its structured response is validated again before storage.

## Provider setup

Model calls go through the [Convex AI Gateway](https://docs.convex.dev/ai-gateway/overview)
(`src/ai/gateway.ts`), which holds the provider credentials. There is no API
key to set: each request gets a short-lived token from
`getServiceToken("ai-gateway")`, so it works on every cloud deployment of the
team's paid plan, isolated dev deployments included. Usage is billed on the
Convex invoice. Every request asks for zero-data-retention endpoints
(`provider: { zdr: true }`).

Classification uses TypeSafe's Jev (`typesafe/jev-1.14`, ZDR) through the
gateway's decisions API (`POST /alpha/decisions`, `src/ai/jev.ts`). Jev
doesn't write text: it answers choice and score questions with
probabilities, in about 100 ms, for about $0.00002 an email. Clean views
and embeddings use OpenAI models, addressed as `openai/<model>`.

Override the models per deployment (add `--prod` after `env set` for
production). Clean-view and embedding overrides are bare OpenAI names (the
`openai/` prefix is added for you); a classification override must be a
`typesafe/` model, and anything else is ignored:

```sh
pnpm --filter @freemail/convex exec convex env set AI_CLASSIFICATION_MODEL typesafe/jev-1.14
pnpm --filter @freemail/convex exec convex env set AI_CLEAN_VIEW_MODEL gpt-6-luna
pnpm --filter @freemail/convex exec convex env set AI_EMBEDDING_MODEL text-embedding-3-small
```

The model variables are optional. Classification defaults to
`typesafe/jev-1.14`, clean-view generation to `gpt-6-luna` (reasoning
effort `none`, the fastest of the small ZDR models benchmarked at equal or
better quality), and embeddings
to `text-embedding-3-small`. A model needs an entry in `aiUsage/pricing.ts`
before it can be used; when the gateway reports a request's cost, that cost
is recorded instead. If the gateway is unreachable (a self-hosted or
anonymous local backend), classification falls back to deterministic rules
after its retries, and embedding jobs fail.

## Screening and the delivery hold

Jev answers four questions about each message in one request:

- `threat`: safe, spam, scam, or phishing. The message is spam when Jev puts
  at least `SPAM_THRESHOLD` (0.8) of its probability on the three unsafe
  answers. The stored classification keeps `threat` (the likeliest unsafe
  answer, or `safe`), `threatScore` (that probability), and a reason such as
  `Phishing (97% unsafe)`.
- `category`: one of the six categories.
- `importance`: a five-level score, stored as 0 to 1.
- `code`: whether the mail gives the recipient a code to enter or show,
  stored as `codeScore`. The clean view's extracted code is shown only past
  `CODE_THRESHOLD` (0.5), so reply keywords, promo codes, and order numbers
  the clean-view model picks up stay hidden.

Fresh incoming mail (what a sync would notify about) gets a `deliveryHold`
(`src/mail/deliveryHold.ts`). Its classification and clean view start
together. While it's held, the message isn't in its thread's inbox
projection, the unread counts, search, or the reader, and no notification
goes out. It's released when:

- Jev flags it: straight to the Spam mailbox, with no notification.
- Jev clears it and its clean view is ready (or failed): into the inbox,
  then the new-mail notification.
- `DELIVERY_HOLD_MAX_MS` (15 s) passes first: delivered as it is, so a slow
  or unreachable gateway never loses mail.

Mail from full syncs, imports, and other backfills isn't held.

Mail from a sender Shawn unsubscribed from (`mailingListSuppressions`) is
screened like any other, and the suppression applies after Jev picks a
category: marketing goes to Spam, while a `transactional` message (an
order, shipment, receipt, or account notice) is delivered. Rescuing one
from Spam doesn't turn the unsubscribe off.

## Clean views

One clean-view request (`src/ai/payloads.ts`) writes two texts for each
message, and the readers show either:

- `cleanedMarkdown`, **Clean**: the message's own words in their order,
  without markup, quoted earlier messages, signatures, disclaimers, or
  tracking text. Nothing is summarized.
- `summaryMarkdown`, **Summary**: a short task-first overview.

A thread opens on Clean when it's a conversation (Shawn sent one of its
messages, or a person wrote more than once), on Original for a person's
first email, and on Summary for everything else
(`getDefaultReaderView` in `shared/features/src/mail/reader-view.ts`).
Views from before `clean-view-v4` have no `summaryMarkdown` and an overview
in `cleanedMarkdown`, so they show it only as the summary, and their Clean
view (like that of Shawn's own sent messages, which get no clean view) is
the plain text with the quoted history and signature cut off.

## Classification lifecycle

The `classification/internal:queue` boundary creates one job per message
revision and prompt version. Re-queuing the same input is a no-op. Scheduled actions use a
per-owner rate limit, retry transient failures with bounded backoff, and reject
stale completions by job key. After the final model failure, deterministic
signals provide an explainable fallback instead of leaving the message stuck.

The stored record includes the input hash, prompt and output-schema versions,
model, attempts, signals, reason, and confidence. Legacy bucket fields are
optional so existing rows remain valid. New model, rule, manual, and seed
classifications do not write them.

Category, scalar importance, reason, and summary are required on every stored
classification. A brand-new pending job uses the neutral `unclassified`
category; reclassifying an existing message preserves its last completed
payload until the replacement result commits, so an abandoned job cannot
silently discard importance or a valid embedding.

## Selective embeddings

The pipeline embeds messages above the shared scalar importance threshold,
plus pinned or explicitly selected messages. Vectors live in a separate table and use 512
dimensions to keep normal mail reads small. Removing the last selection reason
removes the vector.

`embedding/search:semanticSearch` is the only public vector-search boundary.
It authenticates and rate-limits the caller, filters the vector index by owner,
then rechecks owner, optional account, and inbox state while hydrating results.
The vector itself is never returned.

## Version changes

Change `CLASSIFICATION_PROMPT_VERSION` when normalization, signals, or prompt
policy changes enough to require reclassification. Change
`CLASSIFICATION_OUTPUT_SCHEMA_VERSION` when the model response shape changes.
Changing embedding model or dimensions requires a deliberate reindex; schema
and runtime dimensions must always match.
