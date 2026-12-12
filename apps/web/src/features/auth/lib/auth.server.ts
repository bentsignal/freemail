import { getCookie, setCookie } from "@tanstack/react-start/server";
import { convexBetterAuthReactStart } from "@convex-dev/better-auth/react-start";

import { tokenSecondsLeft } from "~/features/auth/lib/token-lifetime";
import { urls } from "~/urls";

// Set by the Convex auth routes at sign-in and cleared at sign-out
// (@convex-dev/better-auth's convex plugin).
const CONVEX_JWT_COOKIE = "__Secure-better-auth.convex_jwt";
// More than the minute before expiry when the client treats its cached
// token as stale, so a stale client token always gets a new one.
const MIN_REUSE_SECONDS = 120;

export async function verifyOneTimeToken(token: string) {
  return await fetch(
    `${urls.convex.site}/api/auth/cross-domain/one-time-token/verify`,
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "better-auth-cookie": "",
        "content-type": "application/json",
      },
      body: JSON.stringify({ token }),
    },
  );
}

/**
 * The Convex token for this request. A still-fresh token from the cookie
 * saves a round trip to the auth HTTP action, which loads the whole auth
 * bundle and is the slowest part of a cold page load.
 */
export async function getConvexToken({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = getCookie(CONVEX_JWT_COOKIE);
    if (cached && tokenSecondsLeft(cached) >= MIN_REUSE_SECONDS) return cached;
  }
  const token = await getToken();
  if (token) {
    setCookie(CONVEX_JWT_COOKIE, token, {
      httpOnly: true,
      maxAge: tokenSecondsLeft(token),
      path: "/",
      sameSite: "lax",
      secure: true,
    });
  }
  return token;
}

export const {
  handler,
  getToken,
  fetchAuthQuery,
  fetchAuthMutation,
  fetchAuthAction,
} = convexBetterAuthReactStart({
  convexUrl: urls.convex.cloud,
  convexSiteUrl: urls.convex.site,
});
