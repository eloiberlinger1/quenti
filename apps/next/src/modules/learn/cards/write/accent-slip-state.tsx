import { GenericLabel } from "@quenti/components";
import type { Question } from "@quenti/interfaces";

import { HStack, Stack, Text, useColorModeValue } from "@chakra-ui/react";

import { Pinyin } from "../../../../components/pinyin/pinyin";
import { SpeakButton } from "../../../../components/tts/speak-button";
import { sideOf, word } from "../../../../utils/terms";
import { AnswerCard } from "./answer-card";
import { AnswerDiff } from "./answer-diff";

export const AccentSlipState: React.FC<{ active: Question; guess: string }> = ({
  active,
  guess,
}) => {
  const answer = word(active.answerMode, active.term, "answer");
  const mutedColor = useColorModeValue("gray.600", "gray.400");
  const labelColor = useColorModeValue("orange.600", "orange.200");

  return (
    <Stack spacing="4">
      <Text fontWeight={600} color={labelColor} role="status">
        Almost! Check the accents
      </Text>
      <Stack spacing="0">
        <GenericLabel>Your answer</GenericLabel>
        <AnswerCard text={guess} correct={false} skipped showIcon={false} />
      </Stack>
      <Stack spacing="0">
        <HStack spacing="0" alignItems="start">
          <GenericLabel>Correct answer</GenericLabel>
          <SpeakButton
            text={answer}
            side={sideOf(active.answerMode, "answer")}
          />
        </HStack>
        <AnswerCard
          text={<AnswerDiff guess={guess} answer={answer} />}
          correct
        />
        <Pinyin text={answer} side={sideOf(active.answerMode, "answer")} />
      </Stack>
      <Text fontSize="sm" color={mutedColor}>
        This isn&apos;t a mistake, but the{" "}
        {active.answerMode == "Definition" ? "definition" : "term"} will come
        back later so you can get the accents right.
      </Text>
    </Stack>
  );
};
