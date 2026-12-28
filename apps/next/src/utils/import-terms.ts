export interface ImportedTerm {
  word: string;
  definition: string;
}

export type TermSeparator =
  | "tab"
  | "comma"
  | "semicolon"
  | "dash"
  | "newline"
  | { custom: string };

const PATTERNS = {
  tab: /\t/,
  comma: /,/,
  semicolon: /;/,
  // iOS likes to turn hyphens into longer dashes
  dash: /\s[-–—]\s/,
};

const splitFirst = (
  text: string,
  separator: RegExp | string,
): [string, string] | null => {
  const found =
    typeof separator == "string" ? separator : separator.exec(text)?.[0];
  if (!found || !text.includes(found)) return null;

  const index = text.indexOf(found);
  return [text.slice(0, index), text.slice(index + found.length)];
};

const unquote = (text: string) => text.slice(1, -1).replace(/""/g, '"');

const QUOTED = /^"(?:[^"]|"")*"$/s;
const STARTS_QUOTED = /^("(?:[^"]|"")*")(.*)$/s;

/** Splits on the first separator, so that definitions can contain it too */
const splitCard = (card: string, separator: RegExp | string): ImportedTerm => {
  const text = card.trim();

  // Spreadsheets put quotes around cells that contain the separator
  const [, quotedWord, afterWord] = STARTS_QUOTED.exec(text) ?? [];
  const rest = afterWord ? splitFirst(afterWord, separator) : null;
  if (quotedWord && rest && !rest[0].trim()) {
    const definition = rest[1].trim();
    return {
      word: unquote(quotedWord).trim(),
      definition: QUOTED.test(definition)
        ? unquote(definition).trim()
        : definition,
    };
  }

  const [word, rawDefinition] = splitFirst(card, separator) ?? [card, ""];
  const definition = rawDefinition.trim();
  const isQuotedCell =
    QUOTED.test(definition) &&
    (definition.includes('""') || !!splitFirst(definition, separator));

  return {
    word: word.trim(),
    definition: isQuotedCell ? unquote(definition).trim() : definition,
  };
};

const nonEmptyLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => !!line);

const pairLines = (text: string): ImportedTerm[] => {
  const blocks = text
    .split(/\n[^\S\n]*\n/)
    .map(nonEmptyLines)
    .filter((block) => !!block.length);

  // Cards separated by empty lines, some with a definition of several lines
  if (
    blocks.length > 1 &&
    blocks.every((block) => block.length > 1) &&
    blocks.some((block) => block.length % 2)
  ) {
    return blocks.map(([word, ...definition]) => ({
      word: word!,
      definition: definition.join("\n"),
    }));
  }

  const lines = blocks.flat();
  return Array.from({ length: Math.ceil(lines.length / 2) }, (_, i) => ({
    word: lines[i * 2]!,
    definition: lines[i * 2 + 1] ?? "",
  }));
};

const normalize = (text: string) =>
  text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

/** Finds what most cards have between their term and definition */
export const detectTermSeparator = (
  text: string,
  cardSeparator = "\n",
): Exclude<TermSeparator, object> => {
  const cards = normalize(text)
    .split(cardSeparator || "\n")
    .filter((card) => !!card.trim());
  if (!cards.length) return "newline";

  const matches = (separator: keyof typeof PATTERNS) =>
    cards.filter((card) => PATTERNS[separator].test(card)).length;
  // Exactly half can mean that only the definitions contain it, with every term
  // and definition on its own line
  const isCommon = (count: number) => count > cards.length / 2;

  if (isCommon(matches("tab"))) return "tab";

  const semicolons = matches("semicolon");
  const dashes = matches("dash");
  if (isCommon(Math.max(semicolons, dashes))) {
    if (semicolons != dashes) return semicolons > dashes ? "semicolon" : "dash";

    const dashFirst = cards.filter(
      (card) => card.search(PATTERNS.dash) < card.search(PATTERNS.semicolon),
    ).length;
    return dashFirst > cards.length / 2 ? "dash" : "semicolon";
  }

  return isCommon(matches("comma")) ? "comma" : "newline";
};

export const parseTerms = (
  text: string,
  termSeparator: TermSeparator,
  cardSeparator = "\n",
): ImportedTerm[] => {
  const normalized = normalize(text);

  if (termSeparator == "newline" && cardSeparator == "\n")
    return pairLines(normalized);

  const separator =
    typeof termSeparator == "object"
      ? termSeparator.custom
      : termSeparator == "newline"
        ? "\n"
        : PATTERNS[termSeparator];

  return (cardSeparator ? normalized.split(cardSeparator) : [normalized])
    .map((card) =>
      // The line break around a card is not part of it
      splitCard(card.replace(/^\n+|\n+$/g, ""), separator),
    )
    .filter(({ word, definition }) => word || definition);
};
