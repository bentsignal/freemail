import { createServerFn } from "@tanstack/react-start";

import { getConvexToken } from "~/features/auth/lib/auth.server";

export const getAuth = createServerFn({ method: "GET" })
  .inputValidator((input?: { forceRefresh?: boolean }) => ({
    forceRefresh: input?.forceRefresh === true,
  }))
  .handler(async ({ data }) => {
    return (await getConvexToken(data)) ?? null;
  });
