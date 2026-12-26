import React from "react";

import type { Language } from "@quenti/core/language";

import { SetContext } from "../modules/hydrate-set-data";
import { type TermSide, useTTSStore } from "../stores/use-tts-store";
import { useFolder } from "./use-folder";

/**
 * The language of a side of a term, from the study set that it belongs to.
 * `studySetId` is needed in folders, which mix terms from several sets.
 */
export const useTermLanguage = (side: TermSide, studySetId?: string) => {
  const set = React.useContext(SetContext)?.data;
  const folder = useFolder();

  const source =
    set && (!studySetId || set.id === studySetId)
      ? set
      : folder.sets.find((s) => s.id === studySetId);
  const id = source?.id;

  /** Chosen by the user on this device */
  const override = useTTSStore((s) =>
    id ? s.languages[id]?.[side] : undefined,
  );
  const language = (
    side == "word" ? source?.wordLanguage : source?.definitionLanguage
  ) as Language | undefined;

  return { language, override };
};
