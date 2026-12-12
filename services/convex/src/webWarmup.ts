import { internalAction } from "./_generated/server";
import { env } from "./convex.env";
import { urls } from "./urls";

/**
 * Loads the website's sign-in page so a page load doesn't wait on a cold
 * start: rendering it starts the Vercel function and asks this deployment's
 * auth routes for a token, which loads the auth bundle.
 */
export const warmWebsite = internalAction({
  args: {},
  handler: async () => {
    if (env.ENVIRONMENT !== "production") return;
    try {
      await fetch(`${urls.web}/login`, {
        headers: { "user-agent": "freemail-warmup" },
      });
    } catch {
      // The next run tries again; nothing depends on this one.
    }
  },
});
