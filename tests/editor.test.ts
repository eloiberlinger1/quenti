import type { JSONContent } from "@tiptap/react";

import {
  editorInput,
  getPlainText,
  getRichTextJson,
  hasRichText,
  plainTextToHtml,
  richTextToHtml,
} from "../packages/lib/editor";

const open = (text: string) =>
  getRichTextJson(plainTextToHtml(text)) as unknown as JSONContent;

describe("opening plain text in the editor", () => {
  it.each([
    "a<b",
    "if a<b and c>d",
    "<b>bold</b>",
    "l'été",
    'say "hi"',
    "R&D",
    "&lt; &amp; &apos;",
    "1 < 2\nl'eau & co",
    "aujourd’hui, cœur",
    "",
  ])("keeps %j unchanged and plain", (text) => {
    const json = open(text);
    expect(getPlainText(json)).toBe(text);
    expect(hasRichText(json, text)).toBe(false);
  });
});

describe("rich text", () => {
  const richText = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", marks: [{ type: "bold" }], text: "a<b" },
          { type: "text", text: " & l'été" },
        ],
      },
    ],
  };

  it("is not escaped twice when saved", () => {
    const html = richTextToHtml(richText);
    expect(html).toBe(
      "<p><strong>a&lt;b</strong> &amp; l&apos;\u00e9t\u00e9</p>",
    );
    expect(getRichTextJson(html)).toEqual(richText);
    expect(hasRichText(richText, getPlainText(richText))).toBe(true);
  });

  it("is opened as it is", () => {
    const term = {
      word: "a<b & l'été",
      definition: "a<b",
      wordRichText: richText as unknown as JSON,
    };
    expect(editorInput(term, "word")).toBe(richText);
    expect(editorInput(term, "definition")).toBe("<p>a&lt;b</p>");
  });
});
