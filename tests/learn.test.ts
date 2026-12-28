import { useLearnSettingsStore } from "../apps/next/src/stores/use-learn-settings-store";
import { createLearnStore } from "../apps/next/src/stores/use-learn-store";
import type {
  Distractor,
  QuestionType,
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

const makeTerms = (count: number, correctness = 0) =>
  Array.from({ length: count }, (_, i) => ({
    ...makeTerm(`term-${i}`, `definition-${i}`, { correctness }),
    appearedInRound: correctness ? 0 : undefined,
  }));

describe("Learn mode question types", () => {
  test("mixes every type into a round of new terms", () => {
    const types = getRoundTimeline(makeTerms(7)).map((q) => q.type);
    expect(types.filter((t) => t == "choice")).toHaveLength(3);
    expect(types.filter((t) => t == "flashcard")).toHaveLength(2);
    expect(types.filter((t) => t == "write")).toHaveLength(2);
  });

  test("makes familiar terms be recalled, without repeating them", () => {
    const terms = makeTerms(4, 1);
    const store = createLearnStore();
    store.getState().initialize("Learn", "Definition", terms, terms, 5);

    const { roundTimeline } = store.getState();
    expect(new Set(roundTimeline.map((q) => q.term.id)).size).toBe(4);
    expect(roundTimeline).toHaveLength(4);
    expect(roundTimeline.map((q) => q.type).sort()).toEqual([
      "flashcard",
      "flashcard",
      "write",
      "write",
    ]);
  });

  test("turns flashcards both ways, and the rest as chosen", () => {
    const seen = { flashcard: new Set(), other: new Set() };
    for (let i = 0; i < 50; i++)
      for (const q of getRoundTimeline(makeTerms(7)))
        seen[q.type == "flashcard" ? "flashcard" : "other"].add(q.answerMode);

    expect(seen.flashcard).toEqual(new Set(["Word", "Definition"]));
    expect(seen.other).toEqual(new Set(["Definition"]));
  });

  test("uses a flashcard when there's no text to write", () => {
    const terms = [makeTerm("image", ""), makeTerm("other", " ")];
    for (const q of getRoundTimeline(terms))
      if (q.answerMode == "Definition") expect(q.type).toBe("flashcard");
  });

  test("can be completed, bringing missed terms back", () => {
    const terms = makeTerms(10);
    const store = createLearnStore();
    store.getState().initialize("Learn", "Both", terms, terms, 0);

    let questions = 0;
    while (!store.getState().completed && questions++ < 200) {
      const state = store.getState();
      const { term } = state.roundTimeline[state.roundCounter]!;
      if (questions % 5 == 0) state.incorrectFromUnknown(term.id);
      else state.correctFromUnknown(term.id);
      if (store.getState().roundSummary) state.nextRound();
    }
    expect(store.getState().completed).toBe(true);
    expect(store.getState().hasMissedTerms).toBe(true);
    expect(terms.every((t) => t.correctness == 2)).toBe(true);
  });
});

const COMBINATIONS: QuestionType[][] = [
  ["choice"],
  ["write"],
  ["flashcard"],
  ["choice", "write"],
  ["choice", "flashcard"],
  ["write", "flashcard"],
  ["choice", "write", "flashcard"],
];

describe("Learn mode settings", () => {
  test.each(COMBINATIONS.map((types) => [types.join(" + "), types] as const))(
    "masters every term with only %s",
    (_, questionTypes) => {
      const terms = makeTerms(10);
      const store = createLearnStore({ questionTypes: [...questionTypes] });
      store.getState().initialize("Learn", "Both", terms, terms, 0);

      let questions = 0;
      while (!store.getState().completed && questions++ < 200) {
        const state = store.getState();
        const { term, type } = state.roundTimeline[state.roundCounter]!;
        expect(questionTypes).toContain(type);
        if (questions % 5 == 0) state.incorrectFromUnknown(term.id);
        else state.correctFromUnknown(term.id);
        if (store.getState().roundSummary) state.nextRound();
      }
      expect(store.getState().completed).toBe(true);
      expect(terms.every((t) => t.correctness == 2)).toBe(true);
    },
  );

  test("falls back to a flashcard if nothing else is possible", () => {
    const term = makeTerm("only", "definition");
    const store = createLearnStore({ questionTypes: ["choice"] });
    store.getState().initialize("Learn", "Definition", [term], [term], 0);
    expect(store.getState().roundTimeline[0]!.type).toBe("flashcard");
  });

  test("applies to the questions that are left, keeping the progress", () => {
    const terms = makeTerms(7);
    const store = createLearnStore();
    store.getState().initialize("Learn", "Definition", terms, terms, 0);
    const first = store.getState().roundTimeline[0]!;
    store.getState().correctFromUnknown(first.term.id);
    const before = store.getState().roundTimeline.map((q) => q.term.id);

    store.getState().setQuestionTypes(["write"]);
    store.getState().setAnswerMode("Word");

    const { roundTimeline, roundCounter } = store.getState();
    expect(roundCounter).toBe(1);
    expect(roundTimeline.map((q) => q.term.id)).toEqual(before);
    expect(roundTimeline[0]).toBe(first);
    for (const q of roundTimeline.slice(1)) {
      expect(q.type).toBe("write");
      expect(q.answerMode).toBe("Word");
    }
  });

  test("doesn't change a question whose result is showing", () => {
    const terms = makeTerms(7);
    const store = createLearnStore({ questionTypes: ["choice"] });
    store.getState().initialize("Learn", "Definition", terms, terms, 0);
    const first = store.getState().roundTimeline[0]!;
    store.getState().answerIncorrectly("term-3");
    store.getState().setQuestionTypes(["write"]);

    const { roundTimeline } = store.getState();
    expect(roundTimeline).toHaveLength(8);
    expect(roundTimeline[0]).toBe(first);
    expect(roundTimeline.slice(1).every((q) => q.type == "write")).toBe(true);
    expect(roundTimeline[7]!.term.id).toBe(first.term.id);
  });

  test("always keeps one question type on", () => {
    const { setTypeEnabled } = useLearnSettingsStore.getState();
    setTypeEnabled("choice", false);
    setTypeEnabled("write", false);
    setTypeEnabled("flashcard", false);
    expect(useLearnSettingsStore.getState().disabledTypes).toEqual([
      "choice",
      "write",
    ]);
    setTypeEnabled("write", true);
    expect(useLearnSettingsStore.getState().disabledTypes).toEqual(["choice"]);
  });

  test("moves on after an accent slip, without mastering or missing the term", () => {
    const terms = makeTerms(3);
    const store = createLearnStore({ questionTypes: ["write"] });
    store.getState().initialize("Learn", "Definition", terms, terms, 0);
    const { term } = store.getState().roundTimeline[0]!;
    store.getState().answerAccentSlip();
    expect(store.getState().status).toBe("accentSlip");
    store.getState().acknowledgeAccentSlip();

    expect(term.correctness).toBe(1);
    expect(term.incorrectCount).toBe(0);
    expect(store.getState().roundCounter).toBe(1);
    expect(store.getState().roundTimeline).toHaveLength(3);
  });

  test("offers the special characters of the side being typed", () => {
    const terms = [{ ...makeTerm("a", "summer’s"), word: "l’été" }];
    const store = createLearnStore();
    store.getState().initialize("Learn", "Both", terms, terms, 0);
    expect(store.getState().specialCharacters).toEqual({
      Word: ["é"],
      Definition: [],
    });
  });
});

describe("Learn mode synonyms and one-sided terms", () => {
  test("never offers a synonym as a wrong option, in both directions", () => {
    // Answering with the word: the prompt is the definition, so terms
    // sharing a definition are also right answers
    const car = { ...makeTerm("car", "the car"), word: "la voiture" };
    const auto = { ...makeTerm("auto", "the car"), word: "l'auto" };
    const terms = [
      car,
      auto,
      makeTerm("house", "the house"),
      makeTerm("bread", "bread"),
    ];

    const store = createLearnStore({ questionTypes: ["choice"] });
    store.getState().initialize("Learn", "Word", terms, terms, 0);

    for (const question of store.getState().roundTimeline) {
      expect(question.type).toBe("choice");
      const ids = question.choices.map((c) => c.id);
      if (question.term.id == "car") expect(ids).not.toContain("auto");
      if (question.term.id == "auto") expect(ids).not.toContain("car");
    }

    // Answering with the definition: the prompt is the word, so terms
    // sharing a word are also right answers
    const chat = { ...makeTerm("chat", "the cat"), word: "le chat" };
    const chat2 = { ...makeTerm("chat2", "the dog"), word: "le chat" };
    const homonyms = [
      chat,
      chat2,
      makeTerm("house", "the house"),
      makeTerm("bread", "bread"),
    ];

    const store2 = createLearnStore({ questionTypes: ["choice"] });
    store2.getState().initialize("Learn", "Definition", homonyms, homonyms, 0);

    for (const question of store2.getState().roundTimeline) {
      expect(question.type).toBe("choice");
      const ids = question.choices.map((c) => c.id);
      if (question.term.id == "chat") expect(ids).not.toContain("chat2");
      if (question.term.id == "chat2") expect(ids).not.toContain("chat");
    }
  });

  test("never offers a blank answer as an option", () => {
    const blank = makeTerm("blank", "");
    const terms = [
      makeTerm("a", "definition a"),
      makeTerm("b", "definition b"),
      blank,
    ];

    const store = createLearnStore({ questionTypes: ["choice"] });
    store.getState().initialize("Learn", "Definition", terms, terms, 0);

    for (const question of store.getState().roundTimeline) {
      if (question.term.id == "blank") {
        // Its own answer side is empty: no choice or written question
        expect(question.type).toBe("flashcard");
        continue;
      }
      expect(question.type).toBe("choice");
      expect(question.choices.map((c) => c.id)).not.toContain("blank");
      for (const choice of question.choices)
        expect(choice.definition.trim()).not.toBe("");
    }
  });

  test("asks the other direction when the prompt side is empty", () => {
    // Only a word: answering with the word would show an empty prompt
    const wordOnly = { ...makeTerm("word-only", ""), word: "le chien" };
    const store = createLearnStore();
    store.getState().initialize("Learn", "Word", [wordOnly], [wordOnly], 0);

    const question = store.getState().roundTimeline[0]!;
    expect(question.answerMode).toBe("Definition");
    // The answer side is empty too, so only a self-graded flashcard works
    expect(question.type).toBe("flashcard");

    // Only a definition: answering with the definition would show an empty prompt
    const definitionOnly = makeTerm("definition-only", "the dog");
    definitionOnly.word = "";
    const store2 = createLearnStore();
    store2
      .getState()
      .initialize("Learn", "Definition", [definitionOnly], [definitionOnly], 0);

    const question2 = store2.getState().roundTimeline[0]!;
    expect(question2.answerMode).toBe("Word");
    expect(question2.type).toBe("flashcard");
  });

  test("keeps an image-only side askable in both directions", () => {
    const imaged = { ...makeTerm("imaged", ""), assetUrl: "img.png" };
    const store = createLearnStore({ questionTypes: ["choice"] });
    store.getState().initialize("Learn", "Word", [imaged], [imaged], 0);

    // The image illustrates the definition, which is the prompt here
    expect(store.getState().roundTimeline[0]!.answerMode).toBe("Word");
  });

  test("skips terms with no content on either side, and still completes", () => {
    const empty = makeTerm("empty", "");
    empty.word = "";
    const normal = makeTerm("normal", "definition");

    // A set with only empty terms completes right away
    const store = createLearnStore();
    store.getState().initialize("Learn", "Definition", [empty], [empty], 0);
    expect(store.getState().completed).toBe(true);
    expect(store.getState().roundTimeline).toHaveLength(0);

    // Empty terms are left out of the rounds
    const store2 = createLearnStore();
    store2
      .getState()
      .initialize("Learn", "Definition", [normal, empty], [normal, empty], 0);
    expect(store2.getState().roundTimeline.map((q) => q.term.id)).toEqual([
      "normal",
    ]);

    // The session can still be completed
    let questions = 0;
    while (!store2.getState().completed && questions++ < 200) {
      const state = store2.getState();
      const { term } = state.roundTimeline[state.roundCounter]!;
      state.correctFromUnknown(term.id);
      if (store2.getState().roundSummary) store2.getState().nextRound();
    }
    expect(store2.getState().completed).toBe(true);
  });
});
