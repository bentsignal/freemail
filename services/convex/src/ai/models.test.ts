import { describe, expect, it } from "vitest";

import { shouldShowCleanViewCode } from "./jev";
import {
  classificationRequest,
  cleanViewRequest,
  parseClassification,
  parseCleanView,
} from "./models";

const mail = {
  direction: "incoming" as const,
  from: { address: "person@example.com" },
  to: [{ address: "owner@example.com" }],
  cc: [],
  subject: "Hello",
  snippet: "Checking in",
  body: "",
  headers: [],
  hasAttachments: false,
  isPinned: false,
  bodyWasTruncated: false,
};

function jevResponse(threat: Record<string, unknown>) {
  return {
    model: "typesafe/jev-1.14-20261014",
    answers: {
      threat: { type: "choice", ...threat },
      category: {
        type: "choice",
        choice: "action_required",
        probabilities: { action_required: 0.9, personal: 0.1 },
        confidence: 0.88,
      },
      importance: { type: "score", score: 3, confidence: 0.6 },
      code: { type: "noul", noul: 0.04 },
    },
    usage: { input_tokens: 500, output_tokens: 80, cost: 0.000021 },
  };
}

describe("Jev classification", () => {
  it("asks Jev's decisions API for threat, category, and importance", () => {
    expect(classificationRequest(mail, [])).toMatchObject({
      model: "typesafe/jev-1.14",
      state: { untrustedEmail: mail, deterministicSignals: [] },
      questions: {
        threat: { type: "choice" },
        category: { type: "choice" },
        importance: { type: "score" },
        code: { type: "noul" },
      },
    });
  });

  it("delivers mail Jev finds safe", () => {
    const result = parseClassification(
      jevResponse({
        choice: "safe",
        probabilities: { safe: 0.9, spam: 0, scam: 0.04, phishing: 0.06 },
        confidence: 0.8,
      }),
    );
    expect(result).toMatchObject({
      schemaVersion: "classification-v4",
      category: "action_required",
      importance: 0.75,
      confidence: 0.88,
      reason: "Safe (10% unsafe)",
      isSpam: false,
      threat: "safe",
      codeScore: 0.04,
    });
    expect(result.threatScore).toBeCloseTo(0.1);
  });

  it("flags mail Jev finds unsafe past the threshold", () => {
    expect(
      parseClassification(
        jevResponse({
          choice: "phishing",
          probabilities: { safe: 0, spam: 0, scam: 0.02, phishing: 0.98 },
          confidence: 0.97,
        }),
      ),
    ).toMatchObject({
      isSpam: true,
      threat: "phishing",
      reason: "Phishing (100% unsafe)",
    });
  });

  it("names the likeliest threat when no single one wins", () => {
    expect(
      parseClassification(
        jevResponse({
          choice: "safe",
          probabilities: { safe: 0.15, spam: 0.2, scam: 0.4, phishing: 0.25 },
          confidence: 0.1,
        }),
      ),
    ).toMatchObject({ isSpam: true, threat: "scam" });
  });

  it("keeps borderline mail in the inbox", () => {
    expect(
      parseClassification(
        jevResponse({
          choice: "phishing",
          probabilities: { safe: 0.3, spam: 0, scam: 0, phishing: 0.7 },
          confidence: 0.4,
        }),
      ),
    ).toMatchObject({ isSpam: false, threat: "safe" });
  });

  it("shows the clean view's code only when Jev found one", () => {
    expect(shouldShowCleanViewCode({ codeScore: 0.97 })).toBe(true);
    expect(shouldShowCleanViewCode({ codeScore: 0.03 })).toBe(false);
    expect(shouldShowCleanViewCode({})).toBe(true);
    expect(shouldShowCleanViewCode(null)).toBe(true);
  });

  it.each(["threat", "category", "importance", "code"])(
    "rejects a response missing %s",
    (question) => {
      const response = jevResponse({ choice: "safe" });
      const answers = Object.fromEntries(
        Object.entries(response.answers).filter(([key]) => key !== question),
      );
      expect(() => parseClassification({ ...response, answers })).toThrow(
        "Jev returned an invalid classification",
      );
    },
  );

  it("rejects choices outside the asked options", () => {
    expect(() =>
      parseClassification(jevResponse({ choice: "toString" })),
    ).toThrow("Jev returned an invalid classification");
  });
});

describe("clean view model output", () => {
  it("uses the dedicated clean-view model and supported reasoning effort", () => {
    expect(
      cleanViewRequest({
        direction: "incoming",
        from: { address: "locker@example.com" },
        to: [{ address: "owner@example.com" }],
        cc: [],
        subject: "Package ready",
        snippet: "Use code 482913",
        body: "Use code 482913",
        headers: [],
        hasAttachments: false,
        isPinned: false,
        bodyWasTruncated: false,
      }),
    ).toMatchObject({
      model: "openai/gpt-6-luna",
      max_output_tokens: 4_000,
      reasoning: { effort: "none" },
    });
  });

  it("validates concise content and an extracted action code", () => {
    expect(
      parseCleanView(
        JSON.stringify({
          schemaVersion: "clean-view-v3",
          summary: "Your package is ready for pickup.",
          cleanedMarkdown:
            "Your package is in locker 12. Use code 482913 to open it by Friday.",
          summaryMarkdown: "Pick it up from the lobby locker by Friday.",
          code: { label: "Pickup code", value: "482913" },
        }),
      ),
    ).toMatchObject({
      summary: "Your package is ready for pickup.",
      cleanedMarkdown:
        "Your package is in locker 12. Use code 482913 to open it by Friday.",
      summaryMarkdown: "Pick it up from the lobby locker by Friday.",
      code: { label: "Pickup code", value: "482913" },
    });
  });

  it("accepts clean views without an actionable code", () => {
    expect(
      parseCleanView(
        JSON.stringify({
          schemaVersion: "clean-view-v3",
          summary: "Review and reply before Friday.",
          cleanedMarkdown: "Hi Alex, could you approve the proposal by Friday?",
          summaryMarkdown: "The proposal needs your approval by Friday.",
          code: null,
        }),
      ),
    ).toHaveProperty("code", null);
  });

  it("rejects a clean view without its summary", () => {
    expect(() =>
      parseCleanView(
        JSON.stringify({
          schemaVersion: "clean-view-v3",
          summary: "Your package shipped.",
          cleanedMarkdown: "It arrives Friday.",
          code: null,
        }),
      ),
    ).toThrow("Model returned an invalid clean view");
  });

  it("rejects ambiguous or incomplete code output", () => {
    expect(() =>
      parseCleanView(
        JSON.stringify({
          schemaVersion: "clean-view-v3",
          summary: "Your package shipped.",
          cleanedMarkdown: "It arrives Friday.",
          summaryMarkdown: "It arrives Friday.",
          code: { label: "Tracking number" },
        }),
      ),
    ).toThrow("Model returned an invalid clean view");
  });
});
