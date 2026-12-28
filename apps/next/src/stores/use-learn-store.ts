import React from "react";
import { createStore, useStore } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

import { normalizeCharacters } from "@quenti/core/evaluator";
import {
  type ResolvedAnswerMode,
  pickDistractors,
  sideHasContent,
} from "@quenti/core/generator";
import type {
  Question,
  QuestionType,
  RoundSummary,
  StudiableTermWithDistractors,
  TermWithDistractors,
} from "@quenti/interfaces";
import { shuffleArray } from "@quenti/lib/array";
import { SPECIAL_CHAR_REGEXP } from "@quenti/lib/constants/characters";
import { LEARN_TERMS_IN_ROUND } from "@quenti/lib/constants/learn";
import { CORRECT, INCORRECT } from "@quenti/lib/constants/remarks";
import type { LearnMode, StudySetAnswerMode } from "@quenti/prisma/client";

import { word } from "../utils/terms";

/** New terms are mostly recognized, and only sometimes recalled */
const NEW_TERM_TYPES: QuestionType[] = [
  "choice",
  "flashcard",
  "write",
  "choice",
];
/** Terms that were already answered correctly once have to be recalled */
const FAMILIAR_TERM_TYPES: QuestionType[] = ["write", "flashcard"];

/** Splits `count` questions evenly over the types, in a random order */
const mixTypes = (types: QuestionType[], count: number) =>
  shuffleArray(
    Array.from({ length: count }, (_, i) => types[i % types.length]!),
  );

export const QUESTION_TYPES: QuestionType[] = ["choice", "write", "flashcard"];

const randomSide = (): ResolvedAnswerMode =>
  Math.random() < 0.5 ? "Definition" : "Word";

/** A term with no text or image on either side can't be asked in any direction */
const askable = (term: StudiableTermWithDistractors) =>
  sideHasContent("Word", term, "prompt") ||
  sideHasContent("Definition", term, "prompt");

/** The correctness of a term after answering the question correctly */
export const correctnessAfter = ({ type, term }: Question) => {
  if (type == "write") return 2;
  // Easy to guess or self-graded, so it takes two of these to master a term
  return term.correctness == 1 ? 2 : 1;
};

/** Characters that aren't on every keyboard, from one side of the terms */
const findSpecialCharacters = (
  terms: StudiableTermWithDistractors[],
  answerMode: StudySetAnswerMode,
) =>
  Array.from(
    new Set(
      terms.flatMap((term) =>
        [
          ...normalizeCharacters(word(answerMode, term, "answer")).matchAll(
            SPECIAL_CHAR_REGEXP,
          ),
        ].flatMap((x) => Array.from(x[0])),
      ),
    ),
  ).sort();

const createChoices = (
  term: StudiableTermWithDistractors,
  allTerms: TermWithDistractors[],
  answerMode: ResolvedAnswerMode,
) => shuffleArray([term, ...pickDistractors(term, answerMode, allTerms, 3)]);

type PlanOptions = Pick<
  LearnStoreProps,
  "answerMode" | "allTerms" | "questionTypes"
>;

const createQuestion = (
  term: StudiableTermWithDistractors,
  preferredType: QuestionType,
  { answerMode: chosenMode, allTerms, questionTypes }: PlanOptions,
): Question => {
  // Flashcards are always turned in both directions
  let answerMode: ResolvedAnswerMode =
    chosenMode == "Both" || preferredType == "flashcard"
      ? randomSide()
      : chosenMode;

  // A prompt side without text or image would show an empty question; ask
  // the other direction instead
  if (!sideHasContent(answerMode, term, "prompt")) {
    const other: ResolvedAnswerMode =
      answerMode == "Word" ? "Definition" : "Word";
    if (sideHasContent(other, term, "prompt")) answerMode = other;
  }

  const choices = createChoices(term, allTerms, answerMode);
  const isPossible = (type: QuestionType) => {
    // An answer side without text or image would give an empty option
    if (type == "choice")
      return choices.length > 1 && sideHasContent(answerMode, term, "answer");
    // There's nothing to type if the answer is only an image
    if (type == "write") return !!word(answerMode, term, "answer").trim();
    return true;
  };

  // A flashcard always works, even if it's turned off
  const type =
    [
      preferredType,
      ...(["write", "flashcard", "choice"] as const).filter((x) =>
        questionTypes.includes(x),
      ),
    ].find(isPossible) ?? "flashcard";

  return { answerMode, choices: type == "choice" ? choices : [], term, type };
};

const planQuestions = (
  terms: StudiableTermWithDistractors[],
  options: PlanOptions,
) => {
  const enabled = (types: QuestionType[]) => {
    const filtered = types.filter((x) => options.questionTypes.includes(x));
    return filtered.length ? filtered : options.questionTypes;
  };

  const numFamiliar = terms.filter((x) => x.correctness == 1).length;
  const familiarTypes = mixTypes(enabled(FAMILIAR_TERM_TYPES), numFamiliar);
  const newTypes = mixTypes(
    enabled(NEW_TERM_TYPES),
    terms.length - numFamiliar,
  );

  return terms.map((term) =>
    createQuestion(
      term,
      (term.correctness == 1 ? familiarTypes : newTypes).pop()!,
      options,
    ),
  );
};

/** Applies changed settings to the questions that weren't answered yet */
const replan = (state: LearnStoreProps): Partial<LearnStoreProps> => {
  if (state.completed || state.roundSummary) return {};

  // The result of the current question may still be showing
  const start = state.roundCounter + (state.status ? 1 : 0);
  const upcoming = state.roundTimeline.slice(start);
  const questions = planQuestions(
    upcoming.map((x) => x.term as StudiableTermWithDistractors),
    state,
  );

  const current = upcoming[0];
  if (
    current &&
    !state.status &&
    state.questionTypes.includes(current.type) &&
    (current.type == "flashcard" ||
      state.answerMode == "Both" ||
      state.answerMode == current.answerMode)
  )
    questions[0] = current;

  return {
    roundTimeline: state.roundTimeline.slice(0, start).concat(questions),
  };
};

export interface LearnStoreProps {
  mode: LearnMode;
  answerMode: StudySetAnswerMode;
  /** The types that are turned on, always at least one */
  questionTypes: QuestionType[];
  studiableTerms: StudiableTermWithDistractors[];
  allTerms: TermWithDistractors[];
  numTerms: number;
  termsThisRound: number;
  currentRound: number;
  roundProgress: number;
  roundCounter: number;
  roundTimeline: Question[];
  /** For typing the answers of each answer mode */
  specialCharacters: { Word: string[]; Definition: string[] };
  feedbackBank: { correct: string[]; incorrect: string[] };
  answered?: string;
  status?: "correct" | "incorrect" | "accentSlip" | "unknownPartial";
  roundSummary?: RoundSummary;
  completed: boolean;
  hasMissedTerms?: boolean;
  prevTermWasIncorrect?: boolean;
}

interface LearnState extends LearnStoreProps {
  initialize: (
    mode: LearnMode,
    answerMode: StudySetAnswerMode,
    studiableTerms: StudiableTermWithDistractors[],
    allTerms: TermWithDistractors[],
    round: number,
  ) => void;
  setAnswerMode: (answerMode: StudySetAnswerMode) => void;
  setQuestionTypes: (questionTypes: QuestionType[]) => void;
  answerCorrectly: (termId: string) => void;
  answerIncorrectly: (termId: string) => void;
  acknowledgeIncorrect: () => void;
  /** Only the accents were wrong, see `acknowledgeAccentSlip` */
  answerAccentSlip: () => void;
  acknowledgeAccentSlip: () => void;
  answerUnknownPartial: () => void;
  overrideCorrect: () => void;
  endQuestionCallback: (correct: boolean) => void;
  correctFromUnknown: (termId: string) => void;
  incorrectFromUnknown: (termId: string) => void;
  nextRound: (start?: boolean) => void;
  setFeedbackBank: (correct: string[], incorrect: string[]) => void;
}

export type LearnStore = ReturnType<typeof createLearnStore>;

export const createLearnStore = (initProps?: Partial<LearnStoreProps>) => {
  const DEFAULT_PROPS: LearnStoreProps = {
    mode: "Learn",
    answerMode: "Definition",
    questionTypes: QUESTION_TYPES,
    studiableTerms: [],
    allTerms: [],
    numTerms: 0,
    termsThisRound: 0,
    currentRound: 0,
    roundProgress: 0,
    roundCounter: 0,
    roundTimeline: [],
    specialCharacters: { Word: [], Definition: [] },
    feedbackBank: { correct: CORRECT, incorrect: INCORRECT },
    completed: false,
  };

  return createStore<LearnState>()(
    subscribeWithSelector((set) => ({
      ...DEFAULT_PROPS,
      ...initProps,
      initialize: (mode, answerMode, studiableTerms, allTerms, round) => {
        set({
          mode,
          answerMode,
          studiableTerms,
          allTerms,
          numTerms: studiableTerms.length,
          currentRound: round,
          specialCharacters: {
            Word: findSpecialCharacters(studiableTerms, "Word"),
            Definition: findSpecialCharacters(studiableTerms, "Definition"),
          },
        });

        set((state) => {
          state.nextRound(true);
          return {};
        });
      },
      setAnswerMode: (answerMode) => {
        set((state) =>
          state.answerMode == answerMode
            ? {}
            : { answerMode, ...replan({ ...state, answerMode }) },
        );
      },
      setQuestionTypes: (questionTypes) => {
        set((state) =>
          !questionTypes.length ||
          QUESTION_TYPES.every(
            (x) => questionTypes.includes(x) == state.questionTypes.includes(x),
          )
            ? {}
            : { questionTypes, ...replan({ ...state, questionTypes }) },
        );
      },
      answerCorrectly: (termId) => {
        set({
          answered: termId,
          status: "correct",
          prevTermWasIncorrect: false,
        });

        setTimeout(() => {
          set((state) => {
            const active = state.roundTimeline[state.roundCounter]!;
            active.term.correctness = correctnessAfter(active);

            state.endQuestionCallback(true);
            return {};
          });
        }, 1000);
      },
      answerIncorrectly: (termId) => {
        set((state) => ({
          answered: termId,
          status: "incorrect",
          roundTimeline:
            state.roundProgress != state.termsThisRound - 1
              ? [
                  ...state.roundTimeline,
                  state.roundTimeline[state.roundCounter]!,
                ]
              : state.roundTimeline,
          prevTermWasIncorrect: true,
        }));
      },
      acknowledgeIncorrect: () => {
        set((state) => {
          const active = state.roundTimeline[state.roundCounter]!;
          active.term.correctness = -1;
          active.term.incorrectCount++;

          state.endQuestionCallback(false);
          return {};
        });
      },
      answerAccentSlip: () => {
        set({ status: "accentSlip", prevTermWasIncorrect: false });
      },
      acknowledgeAccentSlip: () => {
        set((state) => {
          // Right, but not mastered until it's typed with the accents
          state.roundTimeline[state.roundCounter]!.term.correctness = 1;

          state.endQuestionCallback(true);
          return {};
        });
      },
      answerUnknownPartial: () => {
        set({ status: "unknownPartial" });
      },
      overrideCorrect: () => {
        set((state) => {
          const active = state.roundTimeline[state.roundCounter]!;
          active.term.correctness = 2;

          const roundTimeline = state.roundTimeline;
          if (state.roundProgress != state.termsThisRound - 1) {
            // Remove the added question from the timeline
            roundTimeline.splice(-1);
          }

          state.endQuestionCallback(true);
          return {
            roundTimeline,
            prevTermWasIncorrect: false,
          };
        });
      },
      endQuestionCallback: (correct) => {
        set((state) => {
          const masteredCount = state.studiableTerms.filter(
            (x) => x.correctness == 2,
          ).length;
          if (masteredCount == state.numTerms) {
            const hasMissedTerms = !!state.studiableTerms.find(
              (x) => x.incorrectCount > 0,
            );
            return { completed: true, hasMissedTerms };
          }

          if (state.roundProgress === state.termsThisRound - 1) {
            return {
              roundSummary: {
                round: state.currentRound,
                termsThisRound: Array.from(
                  new Set(state.roundTimeline.map((q) => q.term)),
                ),
                progress: state.studiableTerms.filter((x) => x.correctness != 0)
                  .length,
                totalTerms: state.numTerms,
              },
              status: undefined,
            };
          }

          const roundCounter = state.roundCounter + 1;
          const roundProgress = state.roundProgress + (correct ? 1 : 0);

          return {
            roundCounter,
            roundProgress,
            answered: undefined,
            status: undefined,
          };
        });
      },
      correctFromUnknown: (termId) => {
        set({
          answered: termId,
          prevTermWasIncorrect: false,
        });

        set((state) => {
          const active = state.roundTimeline[state.roundCounter]!;
          active.term.correctness = correctnessAfter(active);

          state.endQuestionCallback(true);
          return {};
        });
      },
      incorrectFromUnknown: (termId) => {
        set((state) => ({
          answered: termId,
          roundTimeline:
            state.roundProgress != state.termsThisRound - 1
              ? [
                  ...state.roundTimeline,
                  state.roundTimeline[state.roundCounter]!,
                ]
              : state.roundTimeline,
          prevTermWasIncorrect: true,
        }));

        set((state) => {
          const active = state.roundTimeline[state.roundCounter]!;
          active.term.correctness = -1;
          active.term.incorrectCount++;

          state.endQuestionCallback(false);
          return {};
        });
      },
      nextRound: (start = false) => {
        set((state) => {
          const currentRound = state.currentRound + (!start ? 1 : 0);

          const incorrectTerms = state.studiableTerms.filter(
            (x) => x.correctness == -1,
          );
          const unstudied = state.studiableTerms.filter(
            (x) => x.correctness == 0,
          );

          const familiarTerms = state.studiableTerms.filter(
            (x) => x.correctness == 1,
          );
          const isDue = (x: StudiableTermWithDistractors) =>
            currentRound - (x.appearedInRound ?? 0) >= 2;

          const termsThisRound = incorrectTerms
            // Add the familiar terms that were last seen at least 2 rounds ago
            .concat(familiarTerms.filter(isDue))
            .concat(unstudied)
            // Add the rest of the familiar terms if there's nothing else left
            .concat(familiarTerms.filter((x) => !isDue(x)))
            // Skip terms that can't be asked in any direction, so the
            // session can still be completed
            .filter(askable)
            .slice(0, LEARN_TERMS_IN_ROUND);

          // For each term that hasn't been seen (correctness == 0), set the round it appeared in as the current round
          termsThisRound.forEach((x) => {
            if (x.correctness == 0) x.appearedInRound = currentRound;
          });

          const roundTimeline = planQuestions(termsThisRound, state);

          const hasMissedTerms = !!state.studiableTerms.find(
            (x) => x.incorrectCount > 0,
          );

          return {
            roundSummary: undefined,
            termsThisRound: termsThisRound.length,
            roundTimeline,
            roundCounter: 0,
            roundProgress: 0,
            answered: undefined,
            status: undefined,
            completed: !termsThisRound.length,
            hasMissedTerms,
            currentRound,
          };
        });
      },
      setFeedbackBank: (correct, incorrect) => {
        set({
          feedbackBank: { correct, incorrect },
        });
      },
    })),
  );
};

export const LearnContext = React.createContext<LearnStore | null>(null);

export const useLearnContext = <T>(selector: (state: LearnState) => T): T => {
  const store = React.useContext(LearnContext);
  if (!store) throw new Error("Missing LearnContext.Provider in the tree");

  return useStore(store, selector);
};
