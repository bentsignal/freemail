import { z } from "zod/v4";

const claimsSchema = z.object({ exp: z.number() });

/** Seconds until a JWT expires, or 0 when it can't be read. */
export function tokenSecondsLeft(token: string, nowMs = Date.now()) {
  const payload = token.split(".")[1];
  if (!payload) return 0;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const claims = claimsSchema.safeParse(JSON.parse(json));
    if (!claims.success) return 0;
    return Math.max(0, Math.floor(claims.data.exp - nowMs / 1000));
  } catch {
    return 0;
  }
}
