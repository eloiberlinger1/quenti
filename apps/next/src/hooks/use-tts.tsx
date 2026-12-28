import React from "react";

import { useTTSAvailable, useTTSStore } from "../stores/use-tts-store";

/**
 * Text-to-speech for a single speaker. Only one speaker plays at a time across
 * the app, and playback stops if the one that started it unmounts.
 */
export const useTTS = () => {
  const id = React.useId();
  const available = useTTSAvailable();
  const isPlaying = useTTSStore((s) => s.playingId === id);
  const storeSpeak = useTTSStore((s) => s.speak);
  const storeStop = useTTSStore((s) => s.stop);

  /** `lang` is a BCP-47 tag, e.g. "ja-JP" */
  const speak = React.useCallback(
    (text: string, lang?: string, afterAnswer?: boolean) =>
      storeSpeak(id, text, lang, afterAnswer),
    [id, storeSpeak],
  );
  const stop = React.useCallback(() => storeStop(id), [id, storeStop]);

  React.useEffect(() => stop, [stop]);

  return { available, isPlaying, speak, stop };
};
