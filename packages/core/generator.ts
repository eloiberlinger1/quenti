import type { FacingTerm } from "@quenti/interfaces";
import {
  type MatchData,
  type MultipleChoiceData,
  type TermWithDistractors,
  type TestQuestion,
  TestQuestionType,
  type TrueFalseData,
  type WriteData,
} from "@quenti/interfaces";
import { shuffleArray } from "@quenti/lib/array";
import type { StudySetAnswerMode } from "@quenti/prisma/client";

/** The answer mode a question is really asked in, never "Both" */
export type ResolvedAnswerMode = Exclude<StudySetAnswerMode, "Both">;

export const getAnswerMode = (
  answerMode: StudySetAnswerMode,
): ResolvedAnswerMode => {
  if (answerMode == "Both") return Math.random() > 0.5 ? "Word" : "Definition";
  return answerMode;
};

const normalizeAnswer = (answer: string) =>
  answer.replace(/\s+/g, " ").trim().toLowerCase();

/** The side of a term that is shown as the answer in `mode` */
const answerSide = (mode: ResolvedAnswerMode, term: FacingTerm) =>
  mode == "Definition" ? term.definition : term.word;

/**
 * Picks up to `count` distinct wrong answers for `term`, preferring its stored
 * distractors and filling up from the other terms of the set. Stale
 * distractor ids, the term itself and duplicate answers are ignored.
 */
const pickDistractors = (
  term: TermWithDistractors,
  mode: ResolvedAnswerMode,
  allTerms: FacingTerm[],
  count: number,
): FacingTerm[] => {
  const distractorIds = term.distractors
    .filter((d) => d.type == mode)
    .map((d) => d.distractingId);
  const preferredDistractors = allTerms.filter((t) =>
    distractorIds.includes(t.id),
  );
  const candidates = preferredDistractors.concat(
    shuffleArray(Array.from(allTerms)),
  );

  const distractors: FacingTerm[] = [];
  const seenIds = new Set([term.id]);
  const seenAnswers = new Set([normalizeAnswer(answerSide(mode, term))]);

  for (const candidate of candidates) {
    const answer = normalizeAnswer(answerSide(mode, candidate));
    if (seenIds.has(candidate.id) || seenAnswers.has(answer)) continue;

    seenIds.add(candidate.id);
    seenAnswers.add(answer);
    distractors.push(candidate);
    if (distractors.length === count) break;
  }

  return distractors;
};

export const generateTrueFalseQuestion = (
  term: TermWithDistractors,
  answerMode: StudySetAnswerMode,
  allTerms: FacingTerm[],
): TestQuestion<TrueFalseData> => {
  const mode = getAnswerMode(answerMode);
  const evaluation = Math.random() > 0.5;
  // A false statement needs a distinct wrong answer; when there is none,
  // show the true statement instead
  const distractor = !evaluation
    ? pickDistractors(term, mode, allTerms, 1)[0]
    : undefined;

  return {
    type: TestQuestionType.TrueFalse,
    answerMode: mode,
    data: {
      term,
      distractor,
    },
    answered: false,
  };
};

export const generateMcqQuestion = (
  term: TermWithDistractors,
  answerMode: StudySetAnswerMode,
  allTerms: FacingTerm[],
): TestQuestion<MultipleChoiceData> | TestQuestion<WriteData> => {
  const mode = getAnswerMode(answerMode);
  const distractors = pickDistractors(term, mode, allTerms, 3);

  const choices = shuffleArray([term, ...distractors]);

  // Never show a single-option question: fall back to a written one
  if (choices.length < 2) return generateWriteQuestion(term, mode);

  return {
    type: TestQuestionType.MultipleChoice,
    answerMode: mode,
    data: {
      term,
      choices,
    },
    answered: false,
  };
};

export const generateMatchQuestion = (
  terms: FacingTerm[],
  answerMode: StudySetAnswerMode,
): TestQuestion<MatchData> => {
  return {
    type: TestQuestionType.Match,
    answerMode: getAnswerMode(answerMode),
    data: {
      terms: shuffleArray(Array.from(terms)),
      zones: terms,
      answer: [],
    },
    answered: false,
  };
};

export const generateWriteQuestion = (
  term: FacingTerm,
  answerMode: StudySetAnswerMode,
): TestQuestion<WriteData> => {
  return {
    type: TestQuestionType.Write,
    answerMode: getAnswerMode(answerMode),
    data: { term, answer: "" },
    answered: false,
  };
};
