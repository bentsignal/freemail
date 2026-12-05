import { describe, expect, it } from "vitest";

import { emailHtmlToPlainText, sanitizeEmailHtml } from "./html";

describe("email HTML", () => {
  it("removes active content while preserving readable mail layout", () => {
    const html = sanitizeEmailHtml(`
      <div onclick="steal()"><h1>Shipment update</h1>
      <script>steal()</script><p>Your package arrives Friday.</p>
      <a href="https://example.com/track">Track it</a></div>
    `);

    expect(html).toContain("Shipment update");
    expect(html).toContain('target="_blank"');
    expect(html).not.toContain("script");
    expect(html).not.toContain("onclick");
  });

  it("converts HTML-only provider bodies into useful plain text", () => {
    expect(
      emailHtmlToPlainText(
        "<p>Hello Shawn,</p><ul><li>First update</li><li>Second update</li></ul>",
      ),
    ).toBe("Hello Shawn,\n• First update\n• Second update");
  });

  it("upgrades insecure image sources for iOS-compatible rendering", () => {
    expect(
      sanitizeEmailHtml(
        '<a href="http://example.com"><img src="http://images.example.com/barcode.jpg"></a>',
      ),
    ).toContain('<img src="https://images.example.com/barcode.jpg" />');
  });

  it("drops the document title instead of showing it as body text", () => {
    const html = sanitizeEmailHtml(
      "<html><head><title>Reset your password</title></head><body><p>Hi</p></body></html>",
    );

    expect(html).toBe("<p>Hi</p>");
  });

  it("keeps table background colors so buttons stay visible", () => {
    const html = sanitizeEmailHtml(
      '<table><tr><td bgcolor="#f38020"><a href="https://example.com/reset" style="color:#ffffff">Reset password</a></td></tr></table><font color="#666666">Footer</font>',
    );

    expect(html).toContain('<td bgcolor="#f38020">');
    expect(html).toContain('<font color="#666666">');
  });
});
