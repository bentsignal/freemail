/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { internal } from "./_generated/api";
import schema from "./schema";

const env = vi.hoisted(() => ({ ENVIRONMENT: "production" }));

vi.mock("./convex.env", () => ({ env }));
vi.mock("./urls", () => ({
  urls: { web: "https://mail.example.test" },
}));

const modules = import.meta.glob("/src/**/*.ts");
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  env.ENVIRONMENT = "production";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("loads the website's sign-in page in production", async () => {
  fetchMock.mockResolvedValue(new Response("ok"));

  await convexTest(schema, modules).action(internal.webWarmup.warmWebsite, {});

  expect(fetchMock).toHaveBeenCalledOnce();
  expect(fetchMock.mock.calls[0]?.[0]).toBe("https://mail.example.test/login");
});

it("does nothing outside production", async () => {
  env.ENVIRONMENT = "development";

  await convexTest(schema, modules).action(internal.webWarmup.warmWebsite, {});

  expect(fetchMock).not.toHaveBeenCalled();
});

it("shrugs off a failed request", async () => {
  fetchMock.mockRejectedValue(new TypeError("network down"));

  await expect(
    convexTest(schema, modules).action(internal.webWarmup.warmWebsite, {}),
  ).resolves.toBeNull();
});
