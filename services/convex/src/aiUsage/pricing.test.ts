import { describe, expect, it } from "vitest";

import {
  calculateModelCostUsd,
  canReserveDailyUsage,
  reserveResponseCostUsd,
  utcDayBounds,
} from "./pricing";

describe("AI usage pricing", () => {
  it("calculates nano input, cached input, and output cost", () => {
    expect(
      calculateModelCostUsd("gpt-5-nano", {
        inputTokens: 1_000_000,
        cachedInputTokens: 200_000,
        outputTokens: 100_000,
      }),
    ).toBeCloseTo(0.081);
  });

  it("prices Jev by input tokens only", () => {
    expect(
      calculateModelCostUsd("typesafe/jev-1.14", {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      }),
    ).toBeCloseTo(0.042);
  });

  it("prices gateway model ids like their OpenAI names", () => {
    const usage = { inputTokens: 1_000, outputTokens: 1_000 };
    expect(calculateModelCostUsd("openai/gpt-5.6-luna", usage)).toBe(
      calculateModelCostUsd("gpt-5.6-luna", usage),
    );
  });

  it("reserves at least one input token and the full output allowance", () => {
    expect(
      reserveResponseCostUsd({
        model: "gpt-5-nano",
        inputCharacters: 0,
        maxOutputTokens: 6_000,
      }),
    ).toBeGreaterThan(0.0024);
  });

  it("prices the clean-view Luna model", () => {
    expect(
      calculateModelCostUsd("gpt-5.6-luna", {
        inputTokens: 1_000_000,
        cachedInputTokens: 200_000,
        outputTokens: 100_000,
      }),
    ).toBeCloseTo(1.42);
  });

  it("rejects models without explicit pricing", () => {
    expect(() =>
      calculateModelCostUsd("unpriced-model", { inputTokens: 1 }),
    ).toThrow("pricing is not configured");
  });

  it("uses UTC day boundaries", () => {
    const bounds = utcDayBounds(Date.parse("2026-07-13T23:59:59.999Z"));
    expect(new Date(bounds.start).toISOString()).toBe(
      "2026-07-13T00:00:00.000Z",
    );
    expect(new Date(bounds.end).toISOString()).toBe("2026-07-14T00:00:00.000Z");
  });

  it("allows the exact daily limit and blocks the next reservation", () => {
    expect(canReserveDailyUsage(0.99, 0.01)).toBe(true);
    expect(canReserveDailyUsage(0.99, 0.010_001)).toBe(false);
    expect(canReserveDailyUsage(0, 1.01)).toBe(false);
  });
});
