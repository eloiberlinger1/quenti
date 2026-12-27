import {
  generateMcqQuestion,
  generateTrueFalseQuestion,
} from "../packages/core/generator";
import type {
  Distractor,
  FacingTerm,
  MultipleChoiceData,
  TermWithDistractors,
} from "../packages/interfaces";
import { TestQuestionType } from "../packages/interfaces";

const makeTerm = (
  id: string,
  word: string,
  definition: string,
  distractors: Distractor[] = [],
): TermWithDistractors => ({
  id,
  word,
  definition,
  wordRichText: null,
  definitionRichText: null,
  assetUrl: null,
  rank: 0,
  studySetId: "study-set",
  distractors,
});

const makeDistractor = (
  termId: string,
  distractingId: string,
  type: "Word" | "Definition",
): Distractor => ({ termId, distractingId, type });

const normalize = (answer: string) =>
  answer.replace(/\s+/g, " ").trim().toLowerCase();

const answerSide = (mode: string, term: FacingTerm) =>
  mode == "Definition" ? term.definition : term.word;

const makeSet = (count: number): TermWithDistractors[] =>
  Array.from({ length: count }, (_, index) =>
    makeTerm(`term-${index}`, `word-${index}`, `definition-${index}`),
  );

describe("generateMcqQuestion", () => {
  test("fills up to 4 distinct options from the set when no distractors are stored", () => {
    const terms = makeSet(10);
    const question = generateMcqQuestion(terms[0]!, "Definition", terms);

    expect(question.type).toBe(TestQuestionType.MultipleChoice);
    if (question.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");

    const { choices, term } = question.data as MultipleChoiceData;
    expect(choices).toHaveLength(4);
    expect(choices.map((c) => c.id)).toContain(term.id);
    expect(new Set(choices.map((c) => c.id)).size).toBe(4);
    expect(
      new Set(choices.map((c) => normalize(answerSide(question.answerMode, c))))
        .size,
    ).toBe(4);
  });

  test("prefers stored distractors over other set terms", () => {
    const terms = makeSet(10);
    const term = makeTerm("term-0", "word-0", "definition-0", [
      makeDistractor("term-0", "term-1", "Definition"),
      makeDistractor("term-0", "term-2", "Definition"),
      makeDistractor("term-0", "term-3", "Definition"),
    ]);
    terms[0] = term;

    const question = generateMcqQuestion(term, "Definition", terms);
    if (question.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");

    const data = question.data as MultipleChoiceData;
    expect(data.choices.map((c) => c.id).sort()).toEqual([
      "term-0",
      "term-1",
      "term-2",
      "term-3",
    ]);
  });

  test("ignores stale distractor ids and never duplicates an answer", () => {
    const term = makeTerm("correct", "word", "Correct definition", [
      makeDistractor("correct", "correct", "Definition"),
      makeDistractor("correct", "missing", "Definition"),
      makeDistractor("correct", "duplicate", "Definition"),
    ]);
    const terms = [
      term,
      makeTerm("duplicate", "other word", "  correct   DEFINITION "),
      makeTerm("unique-1", "word-1", "unique definition 1"),
      makeTerm("unique-2", "word-2", "unique definition 2"),
      makeTerm("unique-3", "word-3", "unique definition 3"),
    ];

    const question = generateMcqQuestion(term, "Definition", terms);
    if (question.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");

    const { choices } = question.data as MultipleChoiceData;
    expect(choices).toHaveLength(4);
    expect(choices.every((c) => c !== undefined)).toBe(true);
    expect(choices.map((c) => c.id)).not.toContain("missing");
    expect(
      new Set(choices.map((c) => normalize(answerSide(question.answerMode, c))))
        .size,
    ).toBe(4);
  });

  test("deduplicates on the answer side of the mode really used", () => {
    // Same word, different definitions: only distinct in Definition mode
    const term = makeTerm("a", "shared word", "definition a");
    const terms = [
      term,
      makeTerm("b", "shared word", "definition b"),
      makeTerm("c", "word c", "definition c"),
      makeTerm("d", "word d", "definition d"),
    ];

    const wordMode = generateMcqQuestion(term, "Word", terms);
    if (wordMode.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");
    const wordData = wordMode.data as MultipleChoiceData;
    expect(wordData.choices.map((c) => c.id)).not.toContain("b");
    expect(wordData.choices).toHaveLength(3);

    const definitionMode = generateMcqQuestion(term, "Definition", terms);
    if (definitionMode.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");
    const definitionData = definitionMode.data as MultipleChoiceData;
    expect(definitionData.choices.map((c) => c.id)).toContain("b");
    expect(definitionData.choices).toHaveLength(4);
  });

  test("generates a written question when no distinct wrong answer exists", () => {
    const term = makeTerm("only", "word", "definition");

    const alone = generateMcqQuestion(term, "Definition", [term]);
    expect(alone.type).toBe(TestQuestionType.Write);
    if (alone.type !== TestQuestionType.Write) throw new Error("unreachable");
    expect(alone.data.term.id).toBe("only");
    expect(alone.answerMode).toBe("Definition");

    const duplicate = makeTerm("dup", "other word", " definition ");
    const withDuplicate = generateMcqQuestion(term, "Definition", [
      term,
      duplicate,
    ]);
    expect(withDuplicate.type).toBe(TestQuestionType.Write);
  });

  test("never returns Both as the answer mode", () => {
    const terms = makeSet(10);
    for (let i = 0; i < 50; i++) {
      const question = generateMcqQuestion(terms[0]!, "Both", terms);
      expect(question.answerMode).not.toBe("Both");
      if (question.type === TestQuestionType.MultipleChoice) {
        const data = question.data as MultipleChoiceData;
        expect(
          new Set(
            data.choices.map((c) =>
              normalize(answerSide(question.answerMode, c)),
            ),
          ).size,
        ).toBe(data.choices.length);
      }
    }
  });
});

describe("generateTrueFalseQuestion", () => {
  test("uses a stored distractor matching the direction really used with Both", () => {
    // The stored distractor shares the definition, so it is only a valid
    // wrong answer in Word mode
    const term = makeTerm("term", "le chien", "the dog", [
      makeDistractor("term", "distractor", "Word"),
    ]);
    const distractor = makeTerm("distractor", "le chat", "the dog");
    const terms = [
      term,
      distractor,
      makeTerm("other-1", "la maison", "the house"),
      makeTerm("other-2", "le pain", "bread"),
    ];

    let sawDistractor = false;
    let sawWordModeDistractor = false;
    for (let i = 0; i < 200; i++) {
      const question = generateTrueFalseQuestion(term, "Both", terms);
      expect(question.answerMode).not.toBe("Both");

      const { distractor: picked } = question.data;
      if (!picked) continue;
      sawDistractor = true;

      // A false statement must actually be false in the direction asked
      expect(normalize(answerSide(question.answerMode, picked))).not.toBe(
        normalize(answerSide(question.answerMode, term)),
      );

      if (question.answerMode == "Word") {
        sawWordModeDistractor = true;
        // The stored distractor is preferred in Word mode
        expect(picked.id).toBe("distractor");
      } else {
        // It duplicates the definition, so it can't be used in Definition mode
        expect(picked.id).not.toBe("distractor");
      }
    }

    expect(sawDistractor).toBe(true);
    expect(sawWordModeDistractor).toBe(true);
  });

  test("falls back to the true statement when no distinct wrong answer exists", () => {
    const term = makeTerm("only", "word", "definition");
    const duplicate = makeTerm("dup", " word ", "DEFINITION");

    for (let i = 0; i < 50; i++) {
      const alone = generateTrueFalseQuestion(term, "Definition", [term]);
      expect(alone.type).toBe(TestQuestionType.TrueFalse);
      expect(alone.data.distractor).toBeUndefined();

      const withDuplicate = generateTrueFalseQuestion(term, "Definition", [
        term,
        duplicate,
      ]);
      expect(withDuplicate.data.distractor).toBeUndefined();
    }
  });

  test("ignores stale distractor ids", () => {
    const term = makeTerm("term", "word", "definition", [
      makeDistractor("term", "missing", "Definition"),
    ]);
    const terms = [term, makeTerm("other", "other word", "other definition")];

    for (let i = 0; i < 50; i++) {
      const question = generateTrueFalseQuestion(term, "Definition", terms);
      const { distractor } = question.data;
      if (!distractor) continue;
      expect(distractor.id).toBe("other");
    }
  });
});
