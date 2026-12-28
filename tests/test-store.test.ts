import { createTestStore } from "../apps/next/src/stores/use-test-store";
import type {
  MultipleChoiceData,
  TermWithDistractors,
  WriteData,
} from "../packages/interfaces";
import { TestQuestionType } from "../packages/interfaces";

const makeTerm = (id: string, word: string, definition: string) => ({
  id,
  word,
  definition,
  wordRichText: null,
  definitionRichText: null,
  assetUrl: null,
  rank: 0,
  studySetId: "study-set",
  distractors: [],
});

const makeSet = (count: number): TermWithDistractors[] =>
  Array.from({ length: count }, (_, index) =>
    makeTerm(`term-${index}`, `word-${index}`, `definition-${index}`),
  );

describe("Test store question generation", () => {
  test("multiple choice questions fill their options from the set", () => {
    const store = createTestStore();
    store
      .getState()
      .initialize(
        makeSet(10),
        [],
        4,
        [TestQuestionType.MultipleChoice],
        false,
        "Definition",
      );

    const { timeline, outline } = store.getState();
    expect(timeline).toHaveLength(4);
    for (const question of timeline) {
      expect(question.type).toBe(TestQuestionType.MultipleChoice);
      const data = question.data as MultipleChoiceData;
      expect(data.choices).toHaveLength(4);
      expect(new Set(data.choices.map((c) => c.id)).size).toBe(4);
    }
    expect(
      outline.every((o) => o.type == TestQuestionType.MultipleChoice),
    ).toBe(true);
  });

  test("a single-option multiple choice question becomes a written one", () => {
    const store = createTestStore();
    store
      .getState()
      .initialize(
        [makeTerm("only", "word", "definition")],
        [],
        1,
        [TestQuestionType.MultipleChoice],
        false,
        "Definition",
      );

    const { timeline, outline } = store.getState();
    expect(timeline).toHaveLength(1);
    expect(timeline[0]!.type).toBe(TestQuestionType.Write);
    // The outline stays in sync so the written card is rendered
    expect(outline[0]!.type).toBe(TestQuestionType.Write);
  });

  test("submitting grades degraded written questions without crashing", () => {
    const store = createTestStore();
    store
      .getState()
      .initialize(
        [makeTerm("only", "word", "definition")],
        [],
        1,
        [TestQuestionType.MultipleChoice],
        false,
        "Definition",
      );

    store.getState().answerQuestion(0, "definition");
    expect(() => store.getState().submit([])).not.toThrow();

    const { result } = store.getState();
    expect(result).toBeDefined();
    expect(result!.score).toBe(1);
    // Written questions show up in the by-type breakdown even though the
    // test was configured with multiple choice only
    const written = result!.byType.find(
      (t) => t.type == TestQuestionType.Write,
    );
    expect(written).toEqual({
      type: TestQuestionType.Write,
      score: 1,
      total: 1,
    });
  });

  test("true/false questions never show a false statement without a wrong answer", () => {
    // The second term duplicates the first one's answers, so no distinct
    // wrong answer exists for either
    const store = createTestStore();
    store
      .getState()
      .initialize(
        [
          makeTerm("a", "word", "definition"),
          makeTerm("b", " word ", "DEFINITION"),
        ],
        [],
        2,
        [TestQuestionType.TrueFalse],
        false,
        "Both",
      );

    const { timeline } = store.getState();
    expect(timeline).toHaveLength(2);
    for (const question of timeline) {
      expect(question.type).toBe(TestQuestionType.TrueFalse);
      expect(question.answerMode).not.toBe("Both");
      expect(
        (question.data as { distractor?: unknown }).distractor,
      ).toBeUndefined();
    }
  });

  test("written answers are graded from the timeline data", () => {
    const store = createTestStore();
    store
      .getState()
      .initialize(
        makeSet(4),
        [],
        2,
        [TestQuestionType.Write],
        false,
        "Definition",
      );

    const { timeline } = store.getState();
    timeline.forEach((question, index) => {
      const data = question.data as WriteData;
      store.getState().answerQuestion(index, data.term.definition);
    });
    store.getState().submit([]);

    expect(store.getState().result!.score).toBe(2);
  });

  test("a multiple choice question with a blank answer becomes true/false", () => {
    const store = createTestStore();
    store
      .getState()
      .initialize(
        [makeTerm("only", "word", "")],
        [],
        1,
        [TestQuestionType.MultipleChoice],
        false,
        "Definition",
      );

    const { timeline, outline } = store.getState();
    expect(timeline).toHaveLength(1);
    // Never an unanswerable written question, and the outline stays in sync
    expect(timeline[0]!.type).toBe(TestQuestionType.TrueFalse);
    expect(outline[0]!.type).toBe(TestQuestionType.TrueFalse);
  });

  test("results don't list question types that have no questions", () => {
    const store = createTestStore();
    store
      .getState()
      .initialize(
        [makeTerm("only", "word", "definition")],
        [],
        1,
        [TestQuestionType.MultipleChoice],
        false,
        "Definition",
      );

    // The only multiple choice question degrades to a written one
    store.getState().answerQuestion(0, "definition");
    store.getState().submit([]);

    const { byType } = store.getState().result!;
    expect(byType.every((t) => t.total > 0)).toBe(true);
    expect(byType.map((t) => t.type)).toEqual([TestQuestionType.Write]);
    expect(byType[0]).toEqual({
      type: TestQuestionType.Write,
      score: 1,
      total: 1,
    });
  });
});
