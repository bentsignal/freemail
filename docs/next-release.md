# Next release: extra steps

One-off steps the next release needs on top of the normal flow in
[releasing.md](releasing.md). The `freemail-release` skill requires working
through this file. Do every step in order, and check each one's **Verify**
before moving on. A step that fails or can't be done blocks the release;
tell Shawn instead of skipping it.

After the release, open a PR that removes the finished steps (leave the
heading and intro so the file stays in place for the next release).

Adding steps: any PR whose release needs something beyond deploying adds a
section here in that PR (see AGENTS.md → Releases), in this form:

```md
## <what> (#<PR>)

- When: before / after the Convex deploy, the website deploy, or the phone build
- Commands: ...
- Verify: ...
```

## Move to the production deployment (#54)

The cutover is done ([production-migration.md](production-migration.md)).
These steps are left, each one Shawn's to do: the main checkout's
`.env.local` is off-limits to agents, and agents have no access to the
Google, Microsoft, or Notes settings.

- When: after the cutover
- Commands:
  - In the main checkout, `cd services/convex && npx convex deployment
select bentsignal:rodge-mail:dev/agents`, so `.env.local` selects
    development (`tidy-emu-857`) and new worktrees copy that. Until then it
    still selects `dazzling-dog-633`.
  - Google Cloud console, the OAuth client: add the redirect URI
    `https://colorful-ostrich-734.convex.site/providers/gmail/oauth/callback`.
  - Microsoft Entra, the app registration: add the Web redirect URI
    `https://colorful-ostrich-734.convex.site/providers/microsoft/oauth/callback`.
  - Notes' production deployment, from `~/dev/notes/services/convex`:
    `pnpm exec convex env set --prod TRANSACTIONAL_MAIL_URL
https://colorful-ostrich-734.convex.site/transactional-mail/send`, and
    the same URL in Notes' docs.
- Verify: `scripts/backend.sh status` in a new worktree names
  `tidy-emu-857`; connecting a Gmail and a Microsoft 365 account reaches
  the consent screen and returns to Freemail; Notes emails a sign-in code.

## CLI send, delete, and mark-read (#65)

- When: after the Convex deploy (the CLI's new commands call `cli/mail:*`,
  which production doesn't have until then; nothing else depends on order)
- Commands: on the Mac, from the main checkout,
  `pnpm --filter @freemail/cli start -- mail send --from shawn@rodgers.dev
--to <your Gmail address> --subject "Freemail CLI test" --body "Sent
from the CLI."` (run `auth login` first if `auth status` says false). Then
  the same on GamerBox for Vera.
- Verify: the command prints `"status": "sent"`, the message arrives in the
  Gmail inbox, and it shows in Freemail's Sent for shawn@rodgers.dev.

## Bring back order mail an unsubscribe sent to Spam (#PR)

Unsubscribing from a store used to send all its list mail to Spam,
order and shipping updates included (dbrand's "Your order is ready to
ship"). The fix only applies to new mail; this rescreens what's already
there.

- When: after the Convex deploy
- Commands: from `services/convex`, look up the owner ID
  (`AUTH_ALLOWED_USER_ID` in `pnpm exec convex env list --prod`), then
  `pnpm exec convex run --prod mailingLists/internal:rescreenSuppressedSpam
'{"ownerId":"<owner ID>"}'`. It works through Spam ten messages every 20
  seconds; let it finish (a few minutes).
- Verify: dbrand's "Your order is ready to ship" (11 Dec) is back in the
  inbox, dbrand's marketing is still in Spam, and the dbrand unsubscribe
  is still on (`pnpm exec convex data --prod mailingListSuppressions`
  shows no `disabledAt` for `robots@dbrand.com`).
