import { createLearnStore } from "../apps/next/src/stores/use-learn-store";
import type {
  Distractor,
  StudiableTermWithDistractors,
  TermWithDistractors,
} from "../packages/interfaces";

const makeTerm = (
  id: string,
  definition: string,
  options: {
    correctness?: number;
    distractors?: Distractor[];
  } = {},
): StudiableTermWithDistractors => ({
  id,
  word: `word-${id}`,
  definition,
  wordRichText: null,
  definitionRichText: null,
  assetUrl: null,
  rank: 0,
  studySetId: "study-set",
  correctness: options.correctness ?? 0,
  incorrectCount: 0,
  distractors: options.distractors ?? [],
});

const makeDistractor = (termId: string, distractingId: string): Distractor => ({
  termId,
  distractingId,
  type: "Definition",
});

const getRoundTimeline = (
  studiableTerms: StudiableTermWithDistractors[],
  allTerms: TermWithDistractors[] = studiableTerms,
) => {
  const store = createLearnStore();
  store
    .getState()
    .initialize("Learn", "Definition", studiableTerms, allTerms, 0);
  return store.getState().roundTimeline;
};

describe("Learn mode multiple-choice questions", () => {
  test("fills distractors from the full set when only one term remains in a round", () => {
    const terms = Array.from({ length: 8 }, (_, index) =>
      makeTerm(`term-${index}`, `definition-${index}`),
    );
    terms.slice(0, 7).forEach((term) => {
      term.correctness = 2;
    });

    const timeline = getRoundTimeline(terms);
    const question = timeline[0]!;

    expect(timeline).toHaveLength(1);
    expect(question.type).toBe("choice");
    expect(question.choices).toHaveLength(4);
    expect(question.choices.map((choice) => choice.id)).toContain("term-7");
    expect(new Set(question.choices.map((choice) => choice.id)).size).toBe(4);
  });

  test("deduplicates normalized answers and ignores stale or self distractors", () => {
    const correct = makeTerm("correct", "Correct definition", {
      distractors: [
        makeDistractor("correct", "correct"),
        makeDistractor("correct", "duplicate"),
        makeDistractor("correct", "missing"),
        makeDistractor("correct", "unique-1"),
      ],
    });
    const terms = [
      correct,
      makeTerm("duplicate", "  correct   DEFINITION "),
      makeTerm("unique-1", "unique definition 1"),
      makeTerm("unique-2", "unique definition 2"),
      makeTerm("unique-3", "unique definition 3"),
    ];

    const question = getRoundTimeline([correct], terms)[0]!;
    const answers = question.choices.map((choice) =>
      choice.definition.replace(/\s+/g, " ").trim().toLowerCase(),
    );

    expect(question.type).toBe("choice");
    expect(question.choices).toHaveLength(4);
    expect(question.choices.map((choice) => choice.id)).toContain("correct");
    expect(question.choices.map((choice) => choice.id)).not.toContain(
      "duplicate",
    );
    expect(new Set(question.choices.map((choice) => choice.id)).size).toBe(4);
    expect(new Set(answers).size).toBe(4);
  });

  test("falls back to a written question when only one unique answer exists", () => {
    const correct = makeTerm("correct", "Same definition");
    const duplicate = makeTerm("duplicate", " same   DEFINITION ");

    const question = getRoundTimeline([correct], [correct, duplicate])[0]!;

    expect(question.type).toBe("write");
    expect(question.choices).toHaveLength(0);
    expect(question.term.id).toBe("correct");
  });

  test("shows the available unique options for a small set", () => {
    const correct = makeTerm("correct", "first definition");
    const other = makeTerm("other", "second definition");
    const duplicate = makeTerm("duplicate", " SECOND   DEFINITION ");

    const question = getRoundTimeline(
      [correct],
      [correct, other, duplicate],
    )[0]!;

    const answers = question.choices.map((choice) =>
      choice.definition.replace(/\s+/g, " ").trim().toLowerCase(),
    );

    expect(question.type).toBe("choice");
    expect(question.choices).toHaveLength(2);
    expect(question.choices.map((choice) => choice.id)).toContain("correct");
    expect(new Set(question.choices.map((choice) => choice.id)).size).toBe(2);
    expect(new Set(answers).size).toBe(2);
  });
});
