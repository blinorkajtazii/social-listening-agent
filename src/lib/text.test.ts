import { describe, expect, it } from "vitest";
import { htmlToText } from "./text";

describe("htmlToText", () => {
  it("strips tags and keeps hashtag and mention text", () => {
    const html = '<p>We\'re <b>expecting</b>! <a href="https://x/tags/newbaby" class="hashtag">#<span>newbaby</span></a></p>';
    expect(htmlToText(html)).toBe("We're expecting! #newbaby");
  });

  it("turns <br> and paragraph breaks into newlines", () => {
    expect(htmlToText("<p>one</p><p>two<br>three</p>")).toBe("one\n\ntwo\nthree");
  });

  it("decodes named and numeric entities", () => {
    expect(htmlToText("Tom &amp; Jerry &#39;n&#x27; co &nbsp;&quot;x&quot;")).toBe("Tom & Jerry 'n' co  \"x\"");
  });

  it("leaves unknown or out-of-range entities alone instead of throwing", () => {
    expect(htmlToText("&bogus; &#99999999;")).toBe("&bogus; &#99999999;");
  });

  it("does not turn escaped markup back into live HTML tags", () => {
    // Stripped first, decoded second: the result is inert text for React to escape.
    expect(htmlToText("&lt;script&gt;alert(1)&lt;/script&gt;")).toBe("<script>alert(1)</script>");
  });
});
