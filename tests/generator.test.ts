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

const promptSide = (mode: string, term: FacingTerm) =>
  mode == "Definition" ? term.word : term.definition;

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
    // Same answer side: "shared word" would be offered twice
    expect(wordData.choices.map((c) => c.id)).not.toContain("b");
    expect(wordData.choices).toHaveLength(3);

    const definitionMode = generateMcqQuestion(term, "Definition", terms);
    if (definitionMode.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");
    const definitionData = definitionMode.data as MultipleChoiceData;
    // Same prompt side: "definition b" would also be a right answer to
    // "shared word", so it must not be offered as a wrong one
    expect(definitionData.choices.map((c) => c.id)).not.toContain("b");
    expect(definitionData.choices).toHaveLength(3);
  });

  test("never offers a synonym as a wrong answer, in both directions", () => {
    // Answering with the word: the prompt is the definition, so terms
    // sharing a definition are synonyms and also right answers
    const car = makeTerm("car", "la voiture", "the car");
    const terms = [
      car,
      makeTerm("auto", "l'auto", "the car"),
      makeTerm("finish", "finir", "to finish"),
      makeTerm("terminate", "terminer", "to finish"),
      makeTerm("house", "la maison", "the house"),
      makeTerm("bread", "le pain", "bread"),
    ];

    const wordMode = generateMcqQuestion(car, "Word", terms);
    if (wordMode.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");
    const wordIds = (wordMode.data as MultipleChoiceData).choices.map(
      (c) => c.id,
    );
    expect(wordIds).toContain("car");
    expect(wordIds).not.toContain("auto");
    expect(new Set(wordIds).size).toBe(wordIds.length);

    // Answering with the definition: the prompt is the word, so terms
    // sharing a word are also right answers
    const chat = makeTerm("chat", "le chat", "the cat");
    const homonyms = [
      chat,
      makeTerm("chat-2", "le chat", "the dog"),
      makeTerm("house", "la maison", "the house"),
      makeTerm("bread", "le pain", "bread"),
      makeTerm("car", "la voiture", "the car"),
    ];

    const definitionMode = generateMcqQuestion(chat, "Definition", homonyms);
    if (definitionMode.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");
    const definitionIds = (
      definitionMode.data as MultipleChoiceData
    ).choices.map((c) => c.id);
    expect(definitionIds).toContain("chat");
    expect(definitionIds).not.toContain("chat-2");
  });

  test("skips candidates with a blank answer side", () => {
    const term = makeTerm("term", "word", "definition");
    const terms = [
      term,
      makeTerm("blank", "other word", "  "),
      makeTerm("unique-1", "word-1", "unique definition 1"),
      makeTerm("unique-2", "word-2", "unique definition 2"),
      makeTerm("unique-3", "word-3", "unique definition 3"),
    ];

    const question = generateMcqQuestion(term, "Definition", terms);
    if (question.type !== TestQuestionType.MultipleChoice)
      throw new Error("unreachable");
    const { choices } = question.data as MultipleChoiceData;
    expect(choices.map((c) => c.id)).not.toContain("blank");
    expect(choices).toHaveLength(4);
  });

  test("does not degrade a blank answer without image to a written question", () => {
    const term = makeTerm("only", "word", "");

    for (let i = 0; i < 50; i++) {
      const alone = generateMcqQuestion(term, "Definition", [term]);
      expect(alone.type).not.toBe(TestQuestionType.Write);
      expect(alone.type).toBe(TestQuestionType.TrueFalse);

      const withOthers = generateMcqQuestion(term, "Definition", [
        term,
        makeTerm("other", "other word", "other definition"),
      ]);
      expect(withOthers.type).not.toBe(TestQuestionType.Write);
    }

    // With an image illustrating the answer side, the question is askable
    const imaged = { ...makeTerm("imaged", "word", ""), assetUrl: "img.png" };
    const withImage = generateMcqQuestion(imaged, "Definition", [
      imaged,
      makeTerm("other", "other word", "other definition"),
    ]);
    expect(withImage.type).toBe(TestQuestionType.MultipleChoice);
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
  test("never uses a stored distractor that shares the prompt or answer", () => {
    // The stored distractor shares the definition: in Word mode the prompt
    // is the definition, so it would also be a right answer; in Definition
    // mode it duplicates the answer. It is invalid in both directions.
    const term = makeTerm("term", "le chien", "the dog", [
      makeDistractor("term", "distractor", "Word"),
      makeDistractor("term", "distractor", "Definition"),
    ]);
    const distractor = makeTerm("distractor", "le chat", "the dog");
    const terms = [
      term,
      distractor,
      makeTerm("other-1", "la maison", "the house"),
      makeTerm("other-2", "le pain", "bread"),
    ];

    let sawDistractor = false;
    for (let i = 0; i < 200; i++) {
      const question = generateTrueFalseQuestion(term, "Both", terms);
      expect(question.answerMode).not.toBe("Both");

      const { distractor: picked } = question.data;
      if (!picked) continue;
      sawDistractor = true;

      // A false statement must actually be false in the direction asked:
      // neither the answer nor the prompt may match the term's
      expect(picked.id).not.toBe("distractor");
      expect(normalize(answerSide(question.answerMode, picked))).not.toBe(
        normalize(answerSide(question.answerMode, term)),
      );
      expect(normalize(promptSide(question.answerMode, picked))).not.toBe(
        normalize(promptSide(question.answerMode, term)),
      );
    }

    expect(sawDistractor).toBe(true);
  });

  test("never uses a synonym in a false statement, in both directions", () => {
    const car = makeTerm("car", "la voiture", "the car");
    const terms = [
      car,
      makeTerm("auto", "l'auto", "the car"),
      makeTerm("house", "la maison", "the house"),
      makeTerm("bread", "le pain", "bread"),
    ];

    for (let i = 0; i < 100; i++) {
      // Answering with the word: "l'auto" shares the prompt "the car"
      const wordMode = generateTrueFalseQuestion(car, "Word", terms);
      const picked = wordMode.data.distractor;
      if (picked) {
        expect(picked.id).not.toBe("auto");
        expect(normalize(promptSide("Word", picked))).not.toBe(
          normalize(promptSide("Word", car)),
        );
      }

      // Answering with the definition: a term sharing the word "la voiture"
      const homonym = makeTerm("car-2", "la voiture", "the automobile");
      const definitionMode = generateTrueFalseQuestion(car, "Definition", [
        ...terms,
        homonym,
      ]);
      const pickedDefinition = definitionMode.data.distractor;
      if (pickedDefinition) {
        expect(pickedDefinition.id).not.toBe("car-2");
        expect(normalize(promptSide("Definition", pickedDefinition))).not.toBe(
          normalize(promptSide("Definition", car)),
        );
      }
    }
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
