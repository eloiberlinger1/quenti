import React from "react";

import type { TermWithDistractors } from "@quenti/interfaces";
import type {
  StudiableTerm,
  StudiableTermWithDistractors,
} from "@quenti/interfaces/studiable-term";

import { useAuthedSet } from "../hooks/use-set";
import { useContainerContext } from "../stores/use-container-store";
import {
  getEnabledTypes,
  useLearnSettingsStore,
} from "../stores/use-learn-settings-store";
import {
  LearnContext,
  type LearnStore,
  createLearnStore,
} from "../stores/use-learn-store";

export const CreateLearnData: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const { terms, container } = useAuthedSet();
  const answerWith = useContainerContext((s) => s.answerWith);
  const disabledTypes = useLearnSettingsStore((s) => s.disabledTypes);

  const storeRef = React.useRef<LearnStore>();
  if (!storeRef.current) {
    storeRef.current = createLearnStore({
      questionTypes: getEnabledTypes(disabledTypes),
    });

    const studiable = container.studiableTerms.filter((s) => s.mode == "Learn");

    let learnTerms: StudiableTerm[] = terms
      .map((term) => {
        const studiableTerm = studiable.find((s) => s.id === term.id);
        return {
          ...term,
          correctness: studiableTerm?.correctness ?? 0,
          appearedInRound: studiableTerm?.appearedInRound ?? undefined,
          incorrectCount: studiableTerm?.incorrectCount ?? 0,
          studiableRank: studiableTerm?.studiableRank,
        };
      })
      .sort((a, b) =>
        a.studiableRank != null && b.studiableRank != null
          ? a.studiableRank - b.studiableRank
          : a.rank - b.rank,
      );

    if (container.studyStarred) {
      learnTerms = learnTerms.filter((x) =>
        container.starredTerms.includes(x.id),
      );
    }
    if (container.learnMode == "Review") {
      learnTerms = learnTerms
        .filter((x) => x.incorrectCount > 0)
        .sort((a, b) => b.incorrectCount - a.incorrectCount);
    }

    storeRef.current
      .getState()
      .initialize(
        container.learnMode,
        answerWith,
        learnTerms as StudiableTermWithDistractors[],
        terms as TermWithDistractors[],
        container.learnRound,
      );
  }

  // Changed settings take effect without starting over
  React.useEffect(() => {
    storeRef.current?.getState().setAnswerMode(answerWith);
  }, [answerWith]);
  React.useEffect(() => {
    storeRef.current
      ?.getState()
      .setQuestionTypes(getEnabledTypes(disabledTypes));
  }, [disabledTypes]);

  return (
    <LearnContext.Provider value={storeRef.current}>
      {children}
    </LearnContext.Provider>
  );
};
