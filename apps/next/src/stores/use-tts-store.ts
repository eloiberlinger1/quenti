import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Language } from "@quenti/core/language";

import { TTS_PITCH, TTS_RATE, ttsEngine } from "../lib/tts";

export type TermSide = "word" | "definition";
type LanguageOverrides = Partial<Record<TermSide, Language>>;

interface TTSState {
  // Saved to this device
  ttsEnabled: boolean;
  autoPlay: boolean;
  /** Read the other side of a flashcard when flipping it */
  autoPlayFlip: boolean;
  /** Languages chosen by the user in place of the study set's own, by set id */
  languages: Record<string, LanguageOverrides>;

  /** False until mounted, so that the server and first client render agree */
  supported: boolean;
  /** Id of the speaker (see useTTS) that is currently playing */
  playingId: string | null;

  setTTSEnabled: (ttsEnabled: boolean) => void;
  setAutoPlay: (autoPlay: boolean) => void;
  setAutoPlayFlip: (autoPlayFlip: boolean) => void;
  setLanguage: (setId: string, side: TermSide, language?: Language) => void;
  speak: (id: string, text: string, lang?: string) => void;
  /** Stops playback, or only that of the given speaker */
  stop: (id?: string) => void;
}

export const useTTSStore = create<TTSState>()(
  persist(
    (set, get) => ({
      ttsEnabled: true,
      autoPlay: false,
      autoPlayFlip: true,
      languages: {},
      supported: false,
      playingId: null,

      setTTSEnabled: (ttsEnabled) => {
        if (!ttsEnabled) get().stop();
        set({ ttsEnabled });
      },
      setAutoPlay: (autoPlay) => set({ autoPlay }),
      setAutoPlayFlip: (autoPlayFlip) => set({ autoPlayFlip }),
      setLanguage: (setId, side, language) =>
        set((state) => ({
          languages: {
            ...state.languages,
            [setId]: { ...state.languages[setId], [side]: language },
          },
        })),
      speak: (id, text, lang) => {
        const { ttsEnabled, supported } = get();
        if (!ttsEnabled || !supported || !text.trim()) return;

        set({ playingId: id });
        ttsEngine.speak({ text, lang, rate: TTS_RATE, pitch: TTS_PITCH }, () =>
          set({ playingId: null }),
        );
      },
      stop: (id) => {
        const { playingId } = get();
        if (playingId === null || (id && id !== playingId)) return;

        ttsEngine.cancel();
        set({ playingId: null });
      },
    }),
    {
      name: "quenti-tts",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ ttsEnabled, autoPlay, autoPlayFlip, languages }) => ({
        ttsEnabled,
        autoPlay,
        autoPlayFlip,
        languages,
      }),
      // Done by TTSListener after mounting, to avoid a hydration mismatch
      skipHydration: true,
    },
  ),
);

export const useTTSAvailable = () =>
  useTTSStore((s) => s.supported && s.ttsEnabled);
