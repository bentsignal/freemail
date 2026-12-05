import type { Value } from "convex/values";
import type { FetchMessageObject, ListResponse } from "imapflow";
import { validate } from "convex-helpers/validators";
import { convexToJson } from "convex/values";
import { describe, expect, it, vi } from "vitest";

import { REPLACEMENT_CHARACTER } from "../../mail/text";
import { vNormalizedMessage } from "../../sync/internal";
import { normalizeMessage } from "./normalize";

vi.mock("../../convex.env", () => ({
  env: { AUTH_ALLOWED_USER_ID: "owner" },
}));

const EMOJI = "\u{1F600}";
const LONE_HIGH_SURROGATE = "\uD83D";
const INBOX = {
  path: "INBOX",
  pathAsListed: "INBOX",
  name: "INBOX",
  delimiter: "/",
  parent: [],
  parentPath: "",
  flags: new Set<string>(),
  specialUse: "\\Inbox",
  listed: true,
  subscribed: true,
} satisfies ListResponse;
const INTERNAL_DATE = new Date("2026-12-04T22:20:00Z");

describe("iCloud message normalization", () => {
  it("replaces a lone surrogate in an envelope sender name", async () => {
    const message = await normalize(mime({}, "Body"), {
      from: [
        {
          name: `Sender ${LONE_HIGH_SURROGATE}`,
          address: "Sender@Example.com",
        },
      ],
    });

    expect(message.from).toEqual({
      address: "sender@example.com",
      name: `Sender ${REPLACEMENT_CHARACTER}`,
    });
    expectStorable(message);
  });

  it("replaces a lone surrogate decoded from an encoded-word subject", async () => {
    const utf16 = Buffer.from([0xd8, 0x3d, 0x00, 0x48, 0x00, 0x69]);
    const message = await normalize(
      mime({ Subject: `=?utf-16be?B?${utf16.toString("base64")}?=` }, "Body"),
    );

    expect(message.subject).toBe(`${REPLACEMENT_CHARACTER}Hi`);
    expectStorable(message);
  });

  it("doesn't cut an emoji in half at the end of the snippet", async () => {
    const message = await normalize(
      mime({}, `${"a".repeat(499)}${EMOJI} and the rest of the message`),
    );

    expect(message.snippet).toBe("a".repeat(499));
    expectStorable(message);
  });

  it("keeps a long body well formed where it is cut", async () => {
    const message = await normalize(mime({}, `${"b".repeat(99_999)}${EMOJI}`));

    expect(message.plainText).toBe("b".repeat(99_999));
    expectStorable(message);
  });
});

async function normalize(
  source: string,
  envelope: FetchMessageObject["envelope"] = {},
) {
  return await normalizeMessage("owner@icloud.com", INBOX, "1", {
    seq: 1,
    uid: 42,
    source: Buffer.from(source),
    envelope,
    flags: new Set<string>(),
    internalDate: INTERNAL_DATE,
  });
}

function mime(headers: Record<string, string>, body: string) {
  const lines = Object.entries({
    From: "Sender <sender@example.com>",
    To: "owner@icloud.com",
    Subject: "Hello",
    Date: "Fri, 04 Dec 2026 17:20:00 -0500",
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Transfer-Encoding": "8bit",
    ...headers,
  }).map(([name, value]) => `${name}: ${value}`);
  return [...lines, "", body].join("\r\n");
}

// The backend parses arguments with serde_json, which rejects the escape
// JSON.stringify writes for a lone surrogate.
function expectStorable(message: Value) {
  expect(validate(vNormalizedMessage, message, { throw: true })).toBe(true);
  const loneSurrogates = new Array<string>();
  JSON.parse(
    JSON.stringify(convexToJson(message)),
    (key: string, value: unknown) => {
      if (typeof value === "string" && /\p{Cs}/u.test(value)) {
        loneSurrogates.push(key);
      }
      return value;
    },
  );
  expect(loneSurrogates).toEqual([]);
}
