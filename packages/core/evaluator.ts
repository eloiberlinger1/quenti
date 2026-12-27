import type { MultipleAnswerMode } from "@quenti/prisma/client";

import type { Language } from "./language";

export enum EvaluationResult {
  Correct,
  Incorrect,
  UnknownPartial,
}

/**
 * Makes different ways to type the same character equal, since keyboards (most
 * notably on iOS) insert curly quotes and long dashes by themselves. Every
 * replacement has the same length as the original.
 */
export const normalizeCharacters = (text: string): string =>
  text
    .normalize("NFC")
    .replace(/[\u2018-\u201B\u2032\u02B9\u02BC\u00B4`\uFF07]/g, "'")
    .replace(/[\u201C-\u201F\u2033\u00AB\u00BB\uFF02]/g, '"')
    .replace(/[\u2010-\u2015\u2212\uFF0D]/g, "-");

/**
 * Removes accents from letters. Marks of other scripts are left alone, since
 * they make for different letters (e.g. か and が).
 */
const removeAccents = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036F]/g, "")
    .normalize("NFC")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "OE")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "AE");

const isStrict = (language: Language) =>
  language == "chem" || language == "math";

/**
 * Evaluates whether the input is correct, incorrect, or in a partially correct unknown state, based on the term language and multiple answer mode.
 * @param language The language of the term/definition, determines the use of strict equality
 * @param multipleAnswerMode How to handle multiple answers
 * @param input The user input
 * @param answer The expected answer
 * @returns The result of the evaluation
 */
export const evaluate = (
  language: Language,
  multipleAnswerMode: MultipleAnswerMode,
  input: string,
  answer: string,
): EvaluationResult => {
  const strictEquality = isStrict(language);

  if (!strictEquality) {
    input = normalizeCharacters(input);
    answer = normalizeCharacters(answer);
  }

  input = cleanSpaces(input.trim());
  answer = cleanSpaces(answer.trim());

  /**
   * Evaluates whether the input is equal to the answer, ignoring differences in whitespace between words.
   * @param i The user input
   * @param a The expected answer
   * @returns Whether the input is equal to the answer
   */
  const answerEvaluator = (i: string, a: string): boolean => {
    // Break both into words and compare each word individually
    const inputWords = i
      .split(" ")
      .map((w) => w.trim())
      .filter((w) => w.length);
    const answerWords = a
      .split(" ")
      .map((w) => w.trim())
      .filter((w) => w.length);

    if (inputWords.length != answerWords.length) return false;
    for (let i = 0; i < inputWords.length; i++) {
      if (inputWords[i] != answerWords[i]) return false;
    }

    return true;
  };

  /**
   * Evaluates whether the input is correct, incorrect, or partially correct based on
   * the separation of the term/definition based on commas, semicolons, and slashes.
   * @returns The result of the evaluation
   */
  const evaluateInner = (): EvaluationResult => {
    const inputAnswers = input.split(/[,;\/]/).map((a) => a.trim());
    const answerAnswers = answer.split(/[,;\/]/).map((a) => a.trim());

    const fullEquality = answerAnswers.every(
      (a) => !!inputAnswers.find((i) => answerEvaluator(i, a)),
    );
    const partialEquality = answerAnswers.some(
      (a) => !!inputAnswers.find((i) => answerEvaluator(i, a)),
    );

    if (fullEquality) return EvaluationResult.Correct;
    if (multipleAnswerMode == "Unknown" && partialEquality)
      return EvaluationResult.UnknownPartial;
    if (multipleAnswerMode == "One" && partialEquality)
      return EvaluationResult.Correct;

    return EvaluationResult.Incorrect;
  };

  if (strictEquality) {
    return evaluateInner();
  }

  // Ignore text in parentheses
  input = input
    .replace(/\(.*?\)/g, "")
    .trim()
    .toLowerCase();
  answer = answer
    .replace(/\(.*?\)/g, "")
    .trim()
    .toLowerCase();

  return evaluateInner();
};

/**
 * Whether an incorrect input would have been accepted if it weren't for its
 * accents (e.g. "ete" for "été"). `evaluate` never accepts these by itself, so
 * it's up to each study mode to decide what to do with them.
 */
export const isAccentSlip = (
  language: Language,
  multipleAnswerMode: MultipleAnswerMode,
  input: string,
  answer: string,
): boolean =>
  !isStrict(language) &&
  evaluate(language, multipleAnswerMode, input, answer) ==
    EvaluationResult.Incorrect &&
  evaluate(
    language,
    multipleAnswerMode,
    removeAccents(input),
    removeAccents(answer),
  ) != EvaluationResult.Incorrect;

export const cleanSpaces = (text: string): string => {
  return text.replace(/\s+/g, " ").trim();
};
