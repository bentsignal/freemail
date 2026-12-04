import { describe, expect, it } from "vitest";

import { extractEmailLinks, formatEmailSource } from "./email-source";

describe("email source", () => {
  it("lists each link once with its visible text", () => {
    expect(
      extractEmailLinks(
        '<a href="https://example.com/reset?a=1&amp;b=2" target="_blank"><span>Reset</span> password</a>' +
          '<a href="https://example.com/reset?a=1&amp;b=2">again</a>' +
          "<a href='mailto:help@example.com'>help@example.com</a>",
      ),
    ).toEqual([
      { href: "https://example.com/reset?a=1&b=2", text: "Reset password" },
      { href: "mailto:help@example.com", text: "help@example.com" },
    ]);
  });

  it("uses a later link's text when the first one had none", () => {
    expect(
      extractEmailLinks(
        '<a href="https://example.com"><img src="logo.png" /></a><a href="https://example.com">Example</a>',
      ),
    ).toEqual([{ href: "https://example.com", text: "Example" }]);
  });

  it("skips anchors without a web or mail link", () => {
    expect(
      extractEmailLinks('<a name="top">Top</a><a href="#footer">Footer</a>'),
    ).toEqual([]);
    expect(extractEmailLinks(undefined)).toEqual([]);
  });

  it("puts each tag on its own line", () => {
    expect(formatEmailSource("<table><tr>  <td>Hi</td></tr></table>")).toBe(
      "<table>\n<tr>\n<td>Hi</td>\n</tr>\n</table>",
    );
  });
});
