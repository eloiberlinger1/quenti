import {
  EvaluationResult,
  evaluate,
  isAccentSlip,
} from "../packages/core/evaluator";

const { Correct, Incorrect, UnknownPartial } = EvaluationResult;

describe("typed answers", () => {
  test.each([
    ["l’eau", "l'eau"],
    ["l'eau", "l’eau"],
    ["l‘eau", "l'eau"],
    ["“bonjour”", '"bonjour"'],
    ["week–end", "week-end"],
    ["week—end", "week‑end"],
    ["e\u0301te\u0301", "été"],
    ["  L’Eau ", "l'eau"],
  ])("accepts %s for %s", (input, answer) => {
    expect(evaluate("fr", "One", input, answer)).toBe(Correct);
    expect(isAccentSlip("fr", "One", input, answer)).toBe(false);
  });

  test("still tells different words apart", () => {
    expect(evaluate("fr", "One", "leau", "l'eau")).toBe(Incorrect);
    expect(evaluate("fr", "One", "le pain", "l'eau")).toBe(Incorrect);
    expect(isAccentSlip("fr", "One", "le pain", "l'été")).toBe(false);
  });

  test("handles multiple answers as before", () => {
    expect(evaluate("en", "Unknown", "car", "car, auto")).toBe(UnknownPartial);
    expect(evaluate("en", "One", "car", "car, auto")).toBe(Correct);
    expect(evaluate("en", "All", "car", "car, auto")).toBe(Incorrect);
    expect(evaluate("en", "All", "auto; car", "car, auto")).toBe(Correct);
    expect(evaluate("en", "One", "dog", "dog (animal)")).toBe(Correct);
  });

  test("stays strict for chemistry and math", () => {
    for (const language of ["chem", "math"] as const) {
      expect(evaluate(language, "One", "f’(x)", "f'(x)")).toBe(Incorrect);
      expect(evaluate(language, "One", "x–1", "x-1")).toBe(Incorrect);
      expect(evaluate(language, "One", "CO", "Co")).toBe(Incorrect);
      expect(isAccentSlip(language, "One", "x", "x\u0302")).toBe(false);
    }
  });
});

describe("accent slips", () => {
  test.each([
    ["ete", "été"],
    ["l’ete", "l'été"],
    ["où", "ou"],
    ["ano", "año"],
    ["coeur", "cœur"],
    ["uber", "über"],
  ])("%s for %s isn't correct, but is a slip", (input, answer) => {
    expect(evaluate("fr", "One", input, answer)).toBe(Incorrect);
    expect(isAccentSlip("fr", "One", input, answer)).toBe(true);
  });

  test("works with multiple answers", () => {
    expect(isAccentSlip("fr", "Unknown", "ete", "été, saison")).toBe(true);
    expect(isAccentSlip("fr", "All", "ete, saison", "été, saison")).toBe(true);
    expect(isAccentSlip("fr", "All", "ete", "été, saison")).toBe(false);
  });

  test("doesn't treat different letters of other scripts as accents", () => {
    expect(isAccentSlip("ja", "One", "か", "が")).toBe(false);
  });
});
