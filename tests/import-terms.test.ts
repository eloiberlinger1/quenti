import {
  detectTermSeparator,
  parseTerms,
} from "../apps/next/src/utils/import-terms";

const importList = (text: string) =>
  parseTerms(text, detectTermSeparator(text)).map((t) => [
    t.word,
    t.definition,
  ]);

describe("importing a pasted list", () => {
  const expected = [
    ["l'été", "summer"],
    ["la fenêtre", "the window"],
    ["porte-monnaie", "wallet"],
  ];

  it.each([
    ["tab", "\t"],
    ["comma", ","],
    ["comma", ", "],
    ["semicolon", ";"],
    ["semicolon", " ; "],
    ["dash", " - "],
    ["dash", " – "],
    ["dash", " — "],
    ["newline", "\n"],
  ])("detects %s (%j)", (name, separator) => {
    const text = expected.map((t) => t.join(separator)).join("\n");
    expect(detectTermSeparator(text)).toBe(name);
    expect(importList(text)).toEqual(expected);
  });

  it("ignores empty lines, extra spaces and Windows line breaks", () => {
    expect(
      importList("\r\n l’eau ; water \r\n\r\n \r\ncœur;heart\r\n"),
    ).toEqual([
      ["l’eau", "water"],
      ["cœur", "heart"],
    ]);
    expect(importList("l'eau\n\nwater\n\n\ncœur\n\nheart\n")).toEqual([
      ["l'eau", "water"],
      ["cœur", "heart"],
    ]);
    expect(importList(" \n\n")).toEqual([]);
  });

  it("keeps separators inside definitions", () => {
    expect(importList("salut, hi, hello\nmerci, thanks, cheers")).toEqual([
      ["salut", "hi, hello"],
      ["merci", "thanks, cheers"],
    ]);
    expect(importList("a - b - c\nd - e; f")).toEqual([
      ["a", "b - c"],
      ["d", "e; f"],
    ]);
  });

  it("prefers the real separator over commas in the text", () => {
    expect(importList("salut - hi, hello\nmerci - thanks, cheers")).toEqual([
      ["salut", "hi, hello"],
      ["merci", "thanks, cheers"],
    ]);
    expect(importList("salut - hi; hello\nmerci - thanks; cheers")).toEqual([
      ["salut", "hi; hello"],
      ["merci", "thanks; cheers"],
    ]);
    expect(importList("bon; good - well\nbeau; nice - pretty")).toEqual([
      ["bon", "good - well"],
      ["beau", "nice - pretty"],
    ]);
    expect(importList("salut\nhi, hello\nmerci\nthanks, cheers")).toEqual([
      ["salut", "hi, hello"],
      ["merci", "thanks, cheers"],
    ]);
  });

  it("does not split words with hyphens", () => {
    expect(importList("arc-en-ciel\nrainbow")).toEqual([
      ["arc-en-ciel", "rainbow"],
    ]);
  });

  it("reads quoted spreadsheet cells and keeps other quotes", () => {
    expect(importList('"oui, si",yes\nnon,"no, nope"')).toEqual([
      ["oui, si", "yes"],
      ["non", "no, nope"],
    ]);
    expect(importList('dire "oui"\tsay "yes"\nnon\t"no"')).toEqual([
      ['dire "oui"', 'say "yes"'],
      ["non", '"no"'],
    ]);
  });

  it("keeps cards with a missing definition", () => {
    expect(importList("un - one\ndeux - two\ntrois")).toEqual([
      ["un", "one"],
      ["deux", "two"],
      ["trois", ""],
    ]);
    expect(importList("un\none\ndeux")).toEqual([
      ["un", "one"],
      ["deux", ""],
    ]);
  });

  it("supports definitions of several lines between empty lines", () => {
    expect(importList("un\none\n1\n\ndeux\ntwo")).toEqual([
      ["un", "one\n1"],
      ["deux", "two"],
    ]);
  });

  it("supports other card and custom separators", () => {
    expect(detectTermSeparator("un,one;deux,two", ";")).toBe("comma");
    expect(parseTerms("un,one;deux,two;", "comma", ";")).toEqual([
      { word: "un", definition: "one" },
      { word: "deux", definition: "two" },
    ]);
    expect(parseTerms("un = one = 1\ndeux", { custom: "=" })).toEqual([
      { word: "un", definition: "one = 1" },
      { word: "deux", definition: "" },
    ]);
    expect(parseTerms("un = one", { custom: "" })).toEqual([
      { word: "un = one", definition: "" },
    ]);
    expect(parseTerms("un\none\n\ndeux\ntwo", "newline", "\n\n")).toEqual([
      { word: "un", definition: "one" },
      { word: "deux", definition: "two" },
    ]);
  });
});
