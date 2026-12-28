import { motion } from "framer-motion";
import React from "react";

import { GenericLabel } from "@quenti/components";
import { cleanSpaces } from "@quenti/core/evaluator";
import type { Question } from "@quenti/interfaces";
import { getRandom } from "@quenti/lib/array";

import { HStack, Stack } from "@chakra-ui/react";

import { Pinyin } from "../../../../components/pinyin/pinyin";
import { SpeakButton } from "../../../../components/tts/speak-button";
import { useLearnContext } from "../../../../stores/use-learn-store";
import { sideOf, word } from "../../../../utils/terms";
import { AnswerCard } from "./answer-card";

export const CorrectState: React.FC<{
  active: Question;
  guess: string;
}> = ({ active, guess }) => {
  const feedbackBank = useLearnContext((s) => s.feedbackBank);

  const [remark] = React.useState(getRandom(feedbackBank.correct));

  return (
    <motion.div
      initial={{
        translateY: -16,
        opacity: 0.5,
      }}
      animate={{
        translateY: 0,
        opacity: 1,
      }}
    >
      <Stack spacing="2" pb="4">
        <HStack spacing="0" alignItems="start">
          <GenericLabel evaluation>{remark}</GenericLabel>
          <SpeakButton
            text={word(active.answerMode, active.term, "answer")}
            side={sideOf(active.answerMode, "answer")}
          />
        </HStack>
        <AnswerCard text={cleanSpaces(guess)} correct />
        <Pinyin
          text={word(active.answerMode, active.term, "answer")}
          side={sideOf(active.answerMode, "answer")}
        />
      </Stack>
    </motion.div>
  );
};
