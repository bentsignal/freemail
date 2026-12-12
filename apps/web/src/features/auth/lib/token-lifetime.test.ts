import { describe, expect, it } from "vitest";

import { tokenSecondsLeft } from "./token-lifetime";

function jwt(claims: object) {
  const payload = btoa(JSON.stringify(claims))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${payload}.signature`;
}

describe("tokenSecondsLeft", () => {
  const now = 1_800_000_000_000;

  it("counts down to the token's expiry", () => {
    expect(tokenSecondsLeft(jwt({ exp: now / 1000 + 600 }), now)).toBe(600);
  });

  it("is 0 for an expired token", () => {
    expect(tokenSecondsLeft(jwt({ exp: now / 1000 - 5 }), now)).toBe(0);
  });

  it("reads base64url payloads", () => {
    const token = jwt({ exp: now / 1000 + 60, sub: "??>>~~" });
    expect(token).toMatch(/[-_]/);
    expect(tokenSecondsLeft(token, now)).toBe(60);
  });

  it.each(["", "not-a-jwt", "a.%%%.c", jwt({ sub: "x" }), jwt({ exp: "1" })])(
    "is 0 for an unreadable token %s",
    (token) => {
      expect(tokenSecondsLeft(token, now)).toBe(0);
    },
  );
});
