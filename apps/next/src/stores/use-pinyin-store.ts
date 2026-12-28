import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** "reveal" is only after flipping a card or answering a question */
export type PinyinMode = "always" | "reveal" | "off";

interface PinyinState {
  // Saved to this device
  mode: PinyinMode;
  setMode: (mode: PinyinMode) => void;
}

export const usePinyinStore = create<PinyinState>()(
  persist(
    (set) => ({
      mode: "always",
      setMode: (mode) => set({ mode }),
    }),
    {
      name: "quenti-pinyin",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
