import { diffChars } from "diff";
import React from "react";

import { normalizeCharacters } from "@quenti/core/evaluator";

import { ScriptFormatter } from "../../../../components/script-formatter";

/** The answer, with the parts that the guess got wrong standing out */
export const AnswerDiff: React.FC<{ guess: string; answer: string }> = ({
  guess,
  answer,
}) => {
  const diff = diffChars(
    normalizeCharacters(guess),
    normalizeCharacters(answer),
    { ignoreCase: true },
  );

  return (
    <>
      {diff
        .filter((x) => !x.removed)
        .map((x, i) =>
          x.added ? (
            <b key={i} style={{ textDecoration: "underline" }}>
              <ScriptFormatter>{x.value}</ScriptFormatter>
            </b>
          ) : (
            <ScriptFormatter key={i}>{x.value}</ScriptFormatter>
          ),
        )}
    </>
  );
};
