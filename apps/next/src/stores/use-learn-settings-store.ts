import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { QuestionType } from "@quenti/interfaces";

import { QUESTION_TYPES } from "./use-learn-store";

interface LearnSettingsState {
  // Saved to this device
  disabledTypes: QuestionType[];
  setTypeEnabled: (type: QuestionType, enabled: boolean) => void;
}

export const getEnabledTypes = (disabledTypes: QuestionType[]) => {
  const enabled = QUESTION_TYPES.filter((x) => !disabledTypes.includes(x));
  return enabled.length ? enabled : QUESTION_TYPES;
};

export const useLearnSettingsStore = create<LearnSettingsState>()(
  persist(
    (set) => ({
      disabledTypes: [],
      setTypeEnabled: (type, enabled) =>
        set((state) => {
          const others = state.disabledTypes.filter((x) => x != type);
          const disabledTypes = enabled ? others : [...others, type];
          // There has to be something left to ask
          if (disabledTypes.length >= QUESTION_TYPES.length) return {};
          return { disabledTypes };
        }),
    }),
    {
      name: "quenti-learn",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
