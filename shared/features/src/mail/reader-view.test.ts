import { describe, expect, it } from "vitest";

import {
  getDefaultReaderView,
  getReaderText,
  stripQuotedReply,
} from "./reader-view";

describe("getDefaultReaderView", () => {
  it("summarizes mail from companies", () => {
    expect(
      getDefaultReaderView([{ category: "newsletter", direction: "incoming" }]),
    ).toBe("summary");
    expect(getDefaultReaderView([{ direction: "incoming" }])).toBe("summary");
  });

  it("shows a person's first email as they sent it", () => {
    expect(
      getDefaultReaderView([{ category: "personal", direction: "incoming" }]),
    ).toBe("original");
  });

  it("opens conversations clean", () => {
    expect(
      getDefaultReaderView([
        { category: "personal", direction: "incoming" },
        { category: "personal", direction: "outgoing" },
      ]),
    ).toBe("clean");
    expect(
      getDefaultReaderView([
        { category: "transactional", direction: "incoming" },
        { direction: "outgoing" },
        { category: "transactional", direction: "incoming" },
      ]),
    ).toBe("clean");
    expect(
      getDefaultReaderView([
        { category: "personal", direction: "incoming" },
        { category: "personal", direction: "incoming" },
      ]),
    ).toBe("clean");
  });
});

describe("getReaderText", () => {
  const current = {
    cleanedMarkdown: "Hi Alex, **8** works.",
    plainText: "Hi Alex, 8 works.\n\n> earlier",
    summaryMarkdown: "Priya confirmed 8.",
  };

  it("shows each generated view", () => {
    expect(getReaderText(current, "clean")).toEqual({
      markdown: true,
      text: "Hi Alex, **8** works.",
    });
    expect(getReaderText(current, "summary")).toEqual({
      markdown: true,
      text: "Priya confirmed 8.",
    });
  });

  it("keeps an older overview out of the clean view", () => {
    const older = {
      cleanedMarkdown: "An overview.",
      plainText: current.plainText,
    };
    expect(getReaderText(older, "summary").text).toBe("An overview.");
    expect(getReaderText(older, "clean")).toEqual({
      markdown: false,
      text: "Hi Alex, 8 works.",
    });
  });

  it("strips the plain text when nothing was generated", () => {
    expect(
      getReaderText({ plainText: ["Sounds good.", "> On Thu"] }, "summary"),
    ).toEqual({ markdown: false, text: "Sounds good." });
  });
});

describe("stripQuotedReply", () => {
  it("drops a Gmail attribution and everything after it", () => {
    expect(
      stripQuotedReply(
        "Could we make it 8?\n\nAlex\n\nOn Thu, Dec 10, 2026 at 3:00 PM Priya Patel <\npriya@example.org> wrote:\n> Hi Alex,\n> 7:30?",
      ),
    ).toBe("Could we make it 8?\n\nAlex");
  });

  it("drops signatures and mobile sign-offs", () => {
    expect(
      stripQuotedReply(
        "8 is perfect.\n\nPriya\n\n--\nPriya Patel\n555 0100\n\nSent from my iPhone",
      ),
    ).toBe("8 is perfect.\n\nPriya");
    expect(stripQuotedReply("Yes!\n\nSent from my iPhone")).toBe("Yes!");
  });

  it("drops an Outlook reply header", () => {
    expect(
      stripQuotedReply(
        "Approved.\n\nFrom: Sam Okafor <sam@example.org>\nSent: Monday\nSubject: Budget",
      ),
    ).toBe("Approved.");
    expect(
      stripQuotedReply("Done.\n-----Original Message-----\nFrom: Sam"),
    ).toBe("Done.");
  });

  it("keeps inline quotes that are answered below", () => {
    const text = "> Can you come?\nYes, at 8.";
    expect(stripQuotedReply(text)).toBe(text);
  });

  it("keeps the text when everything would be removed", () => {
    expect(stripQuotedReply("> only a quote")).toBe("> only a quote");
  });
});
