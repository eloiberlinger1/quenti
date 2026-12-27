import type { Question } from "@quenti/interfaces";

import { useTermLanguage } from "../../hooks/use-term-language";
import { resolveSpeechTag, toSpeechTag } from "../../lib/tts/language";
import { ANSWER_SPEAKER, useTTSStore } from "../../stores/use-tts-store";
import { sideOf, word } from "../../utils/terms";

/**
 * Reads the correct answer of a question aloud, if that's turned on. Call this
 * directly from the tap or key press that answered it, as iOS requires.
 */
export const useSpeakAnswer = ({ answerMode, term }: Question) => {
  const { language, override } = useTermLanguage(sideOf(answerMode, "answer"));

  return () => {
    const { autoPlayAnswer, speak } = useTTSStore.getState();
    if (!autoPlayAnswer) return;

    const text = word(answerMode, term, "answer");
    speak(
      ANSWER_SPEAKER,
      text,
      override ? toSpeechTag(override) : resolveSpeechTag(text, language),
    );
  };
};
