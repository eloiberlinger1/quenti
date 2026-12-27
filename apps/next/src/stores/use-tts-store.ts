import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Language } from "@quenti/core/language";

import { TTS_PITCH, TTS_RATE, ttsEngine } from "../lib/tts";

export type TermSide = "word" | "definition";
/**
 * Speaker id for answers read aloud by Learn. It doesn't belong to a component,
 * so that it keeps playing when the next question arrives.
 */
export const ANSWER_SPEAKER = "learn-answer";

type LanguageOverrides = Partial<Record<TermSide, Language>>;

interface TTSState {
  // Saved to this device
  ttsEnabled: boolean;
  autoPlay: boolean;
  /** Read the other side of a flashcard when flipping it */
  autoPlayFlip: boolean;
  /** Read the correct answer after a question was answered in Learn */
  autoPlayAnswer: boolean;
  /** Languages chosen by the user in place of the study set's own, by set id */
  languages: Record<string, LanguageOverrides>;

  /** False until mounted, so that the server and first client render agree */
  supported: boolean;
  /** Id of the speaker (see useTTS) that is currently playing */
  playingId: string | null;

  setTTSEnabled: (ttsEnabled: boolean) => void;
  setAutoPlay: (autoPlay: boolean) => void;
  setAutoPlayFlip: (autoPlayFlip: boolean) => void;
  setAutoPlayAnswer: (autoPlayAnswer: boolean) => void;
  setLanguage: (setId: string, side: TermSide, language?: Language) => void;
  /**
   * Replaces what's playing. With `afterAnswer`, an answer that is still being
   * read is finished first.
   */
  speak: (
    id: string,
    text: string,
    lang?: string,
    afterAnswer?: boolean,
  ) => void;
  /** Stops playback, or only that of the given speaker */
  stop: (id?: string) => void;
}

/** Waits for an answer to be read */
let queued: { id: string; text: string; lang?: string } | null = null;

export const useTTSStore = create<TTSState>()(
  persist(
    (set, get) => ({
      ttsEnabled: true,
      autoPlay: false,
      autoPlayFlip: true,
      autoPlayAnswer: true,
      languages: {},
      supported: false,
      playingId: null,

      setTTSEnabled: (ttsEnabled) => {
        if (!ttsEnabled) get().stop();
        set({ ttsEnabled });
      },
      setAutoPlay: (autoPlay) => set({ autoPlay }),
      setAutoPlayFlip: (autoPlayFlip) => set({ autoPlayFlip }),
      setAutoPlayAnswer: (autoPlayAnswer) => set({ autoPlayAnswer }),
      setLanguage: (setId, side, language) =>
        set((state) => ({
          languages: {
            ...state.languages,
            [setId]: { ...state.languages[setId], [side]: language },
          },
        })),
      speak: (id, text, lang, afterAnswer = false) => {
        const { ttsEnabled, supported, playingId } = get();
        if (!ttsEnabled || !supported || !text.trim()) return;

        if (afterAnswer && playingId === ANSWER_SPEAKER) {
          queued = { id, text, lang };
          return;
        }

        queued = null;
        set({ playingId: id });
        ttsEngine.speak(
          { text, lang, rate: TTS_RATE, pitch: TTS_PITCH },
          () => {
            const next = queued;
            queued = null;
            set({ playingId: null });
            if (next) get().speak(next.id, next.text, next.lang);
          },
        );
      },
      stop: (id) => {
        if (!id || id === queued?.id) queued = null;

        const { playingId } = get();
        if (playingId === null || (id && id !== playingId)) return;

        queued = null;
        ttsEngine.cancel();
        set({ playingId: null });
      },
    }),
    {
      name: "quenti-tts",
      storage: createJSONStorage(() => localStorage),
      partialize: ({
        ttsEnabled,
        autoPlay,
        autoPlayFlip,
        autoPlayAnswer,
        languages,
      }) => ({
        ttsEnabled,
        autoPlay,
        autoPlayFlip,
        autoPlayAnswer,
        languages,
      }),
      // Done by TTSListener after mounting, to avoid a hydration mismatch
      skipHydration: true,
    },
  ),
);

export const useTTSAvailable = () =>
  useTTSStore((s) => s.supported && s.ttsEnabled);
