import React from "react";

import type { Language } from "@quenti/core/language";

import { getPinyin, hasMandarin, loadPinyin } from "../lib/pinyin";
import type { TermSide } from "../stores/use-tts-store";
import { useTermLanguage } from "./use-term-language";

export interface PinyinSource {
  text: string;
  side: TermSide;
  /** Needed in folders, which mix terms from several sets */
  studySetId?: string;
  /** Skips looking up the language from the study set */
  language?: Language;
}

/** The pinyin of `text`, or undefined while loading or if it isn't Mandarin */
export const usePinyin = (
  { text, side, studySetId, language: explicitLanguage }: PinyinSource,
  enabled = true,
) => {
  const { language, override } = useTermLanguage(side, studySetId);
  const needed =
    enabled && hasMandarin(text, explicitLanguage ?? override ?? language);

  const [, setLoaded] = React.useState(false);
  const convert = getPinyin();

  React.useEffect(() => {
    if (!needed) return;
    // Another card may have loaded it since this one was rendered
    if (getPinyin()) return setLoaded(true);

    let mounted = true;
    loadPinyin()
      .then(() => mounted && setLoaded(true))
      // The text can still be studied without it, like when offline
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [needed, text]);

  return React.useMemo(
    () => (needed && convert ? convert(text) : undefined),
    [needed, convert, text],
  );
};
