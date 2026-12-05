# Freemail architecture

Freemail treats Convex as the canonical local mailbox and provider APIs as
eventually consistent transports. Every client reads the same normalized mail
model instead of rendering Gmail, Microsoft, or IMAP payloads directly.

## Runtime shape

```text
Gmail API + Pub/Sub ─┐
Microsoft Graph ─────┼─> provider adapters ─> Convex mail model
iCloud IMAP/SMTP ────┘                          │
                                               ├─> importance classifier
                                               ├─> selective embeddings
                                               └─> text/vector search

TanStack Start web ──┐
Expo mobile ─────────┼─> Convex queries, mutations, and auth
freemail CLI ────────┘
```

Opening the app reads the session, the Convex token, and the inbox's first
page from the device, then reconciles with live data
([data-loading.md](data-loading.md)).

## Identity and mailbox access

Freemail authentication and mailbox authorization are separate concerns.

- Better Auth protects the Freemail account with email identity and passkeys.
- Gmail uses delegated Google OAuth with offline access.
- Microsoft 365 uses delegated Microsoft Graph OAuth with offline access.
- iCloud uses an app-specific password for IMAP and SMTP.

Provider credentials are encrypted at rest with a versioned server-side key.
They are never returned by Convex queries or written to logs.

Registration verifies email ownership with a single-use code before issuing
WebAuthn options. Passkey creation then requires the verified Better Auth
session. An account that already has a passkey is never issued a
registration code and never accepts one. Every emailed code, registration or
recovery, draws on one request budget and one attempt budget stored in
Convex (`services/convex/AUTH.md`). Every mailbox query and mutation remains
scoped to the authenticated user.

## Mail model

List queries stay lean. Accounts, folders, threads, messages, large message
content, attachments, drafts, outbox intents, sync state, classification, and
embeddings are stored separately. Provider writes are idempotent by account and
remote identifier.

Remote state changes enter an outbox before an action calls a provider. This
provides retry visibility and prevents a client retry from sending twice.

Sent mail is read from the outbox (`outbox/queries`): `listUnsent` (queued,
sending, failed), `listSent` (paginated), and `getSentMessage` (recipients,
body, attachments). A delivered row carries the `messageId` and `threadId` of
the provider's copy when it has synced into the mailbox (matched by account
and remote message ID); the web and mobile apps open those in the reader and
show the outbox copy otherwise. Delivery keeps a summary of the attachments
(`sentAttachments`) because their uploads are deleted once sent. The web
Sent view is `/sent`; on mobile it's a mailbox like the others, in the
toolbar's mailbox menu. Both clients can narrow it to one account: `listSent`
takes an optional `accountId`, and the outbox rows are filtered on the client.
Mail sent from other clients isn't listed there yet.

## Synchronization

Webhooks are wake-up hints; provider cursors are the source of truth.

- Gmail uses history IDs and renews `watch` subscriptions. A periodic repair
  sync covers delayed or dropped Pub/Sub notifications.
- Microsoft uses an Inbox delta link with immutable Outlook message IDs. A
  scheduled repair follows opaque next/delta URLs; change notifications can be
  added later as wake-up hints without replacing cursor reconciliation.
- iCloud uses Convex Node actions to make bounded TLS connections to Apple's
  IMAP and SMTP servers. Encrypted app-specific credentials, imported IMAP
  identifiers, sync runs, and outbox reconciliation all remain in Convex.

All adapters normalize into one internal mutation and use leases, bounded
batches, exponential backoff, and periodic reconciliation.

## Importance classification

Classification is an idempotent structured workflow, not a tool-using chat
agent. Message bodies are untrusted input and the classifier has no tools.

Deterministic signals run before the model: conversation direction, list and
automated headers, action and transactional language, attachments, pin state,
and manual overrides. The model (TypeSafe's Jev, a decision model) answers
four questions: whether the mail is safe, spam, a scam, or phishing; its
category; its importance; and whether it gives the recipient a code to use. Fresh mail is held out of the inbox until that
screening and its clean view finish ([AI.md](../services/convex/AI.md#screening-and-the-delivery-hold)).

The result records the content hash, prompt/schema/model versions, attempts,
and timestamp. A mutation only accepts it if the source revision still matches.
Pinned messages and explicit importance feedback always win. Optional historical
bucket fields are compatibility data, not the product abstraction.

Stored category, importance, reason, and summary are always present. Pending
reclassification retains the previous completed payload; a message without a
prior result uses a neutral `unclassified` category until classification
finishes.

Embeddings are generated only for important, pinned, or manually selected mail.
Header search remains available for every message.

## Privacy boundaries

- Raw mail and credentials never enter client logs, AI telemetry, or analytics.
- The classifier receives bounded, normalized plain text with control
  characters, excess whitespace, and unneeded headers removed.
- HTML is sanitized before display. Remote images are blocked or proxied by
  default to avoid tracking pixels.
- Attachments remain private and require an authorization check before access.
- Removing an account hides it at once and then deletes its mail, cached
  files, and encrypted credentials in batches. It doesn't revoke the
  provider's grant or delete anything at the provider
  ([PROVIDERS.md](../services/convex/PROVIDERS.md#removing-an-account)).

## Names from before Freemail

The project was called Rodge Mail. A few identifiers keep that name because
installed apps, stored data, or live infrastructure depend on them, and
renaming them would sign the phone out, break stored credentials, or orphan
AWS resources. A fork should pick its own values for the first three before
it ships.

- Bundle IDs and Android packages `com.bentsignal.rodgemail` and
  `com.bentsignal.rodgemail.dev` (`app.config.ts`, the `.well-known` files,
  `services/convex/src/http.ts`), the EAS project slug `rodge-mail`, and the
  URL schemes `rodge-mail://` and `rodge-mail-dev://`.
- The AWS resource names in `scripts/hosted-mail.mjs` (`rodge-mail` receipt
  rule set, configuration set, bucket prefix, and `rodge-mail-convex` IAM
  user).
- Storage keys on the phone and the website (`rodge-mail.palette`, the auth
  `storagePrefix`, ...), agent token prefixes (`rodge_agent_`), and the
  salts for agent tokens, provider credentials, and OAuth state.
- Message ID and idempotency header formats on outgoing mail, which a
  retried send looks up to find mail it already sent, and the `removeThreadFromRodge`
  Convex function, which installed apps call by name.
- The backend still trusts `*.rodge-mail.local` origins so worktrees from
  before the rename keep signing in.
