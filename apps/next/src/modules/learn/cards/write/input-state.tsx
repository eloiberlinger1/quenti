import React from "react";

import { GenericLabel } from "@quenti/components";
import {
  EvaluationResult,
  evaluate,
  isAccentSlip,
} from "@quenti/core/evaluator";
import { placeholderLanguage } from "@quenti/core/language";
import type { Question } from "@quenti/interfaces";
import { api } from "@quenti/trpc";

import {
  Box,
  Button,
  Flex,
  Input,
  Stack,
  useColorModeValue,
} from "@chakra-ui/react";

import { CharacterButtonWrapper } from "../../../../components/special-characters";
import { useAuthedSet } from "../../../../hooks/use-set";
import { useTermLanguage } from "../../../../hooks/use-term-language";
import { toSpeechTag } from "../../../../lib/tts/language";
import { useContainerContext } from "../../../../stores/use-container-store";
import { useLearnContext } from "../../../../stores/use-learn-store";
import { sideOf, word } from "../../../../utils/terms";
import { useSpeakAnswer } from "../../use-speak-answer";

export interface InputStateProps {
  active: Question;
  onSubmit: (guess?: string) => void;
}

export const InputState: React.FC<InputStateProps> = ({ active, onSubmit }) => {
  const { container, wordLanguage, definitionLanguage } = useAuthedSet();
  const mutlipleAnswerMode = useContainerContext((s) => s.multipleAnswerMode);
  const answerCorrectly = useLearnContext((s) => s.answerCorrectly);
  const answerIncorrectly = useLearnContext((s) => s.answerIncorrectly);
  const answerUnknownPartial = useLearnContext((s) => s.answerUnknownPartial);
  const answerAccentSlip = useLearnContext((s) => s.answerAccentSlip);
  const specialCharacters = useLearnContext(
    (s) =>
      s.specialCharacters[
        active.answerMode == "Definition" ? "Definition" : "Word"
      ],
  );

  const speakAnswer = useSpeakAnswer(active);
  const { language, override } = useTermLanguage(
    sideOf(active.answerMode, "answer"),
  );
  const inputLanguage = override ?? language;

  const inputBg = useColorModeValue("gray.100", "gray.800");
  const placeholderColor = useColorModeValue("gray.600", "gray.200");

  const [answer, setAnswer] = React.useState("");

  const inputRef = React.useRef<HTMLInputElement>(null);

  const put = api.studiableTerms.put.useMutation();

  const handleSubmit = (skip = false) => {
    if (skip) {
      onSubmit();
      speakAnswer();
      answerIncorrectly(active.term.id);
      return;
    }

    if (!answer.trim().length) return;

    onSubmit(answer.trim());
    speakAnswer();

    const attempt = [
      active.answerMode == "Definition" ? definitionLanguage : wordLanguage,
      mutlipleAnswerMode,
      answer,
      word(active.answerMode, active.term, "answer"),
    ] as const;
    const evaluation = evaluate(...attempt);

    if (evaluation === EvaluationResult.Correct) {
      answerCorrectly(active.term.id);

      void (async () =>
        await put.mutateAsync({
          id: active.term.id,
          containerId: container.id,
          mode: "Learn",
          correctness: 2,
          appearedInRound: active.term.appearedInRound || 0,
          incorrectCount: active.term.incorrectCount,
        }))();
    } else if (isAccentSlip(...attempt)) {
      answerAccentSlip();
    } else if (evaluation === EvaluationResult.Incorrect) {
      answerIncorrectly(active.term.id);
    } else {
      answerUnknownPartial();
    }
  };

  const handleClick = (c: string) => {
    const cursorPosition = inputRef.current!.selectionStart ?? answer.length;
    const textBeforeCursor = answer.substring(0, cursorPosition);
    const textAfterCursor = answer.substring(cursorPosition);
    setAnswer(textBeforeCursor + c + textAfterCursor);

    inputRef.current?.focus();
    requestAnimationFrame(() => {
      inputRef.current?.setSelectionRange(
        cursorPosition + c.length,
        cursorPosition + c.length,
      );
    });
  };

  return (
    <Stack spacing={{ base: 2, md: 6 }}>
      <Stack spacing="2">
        <GenericLabel>Your answer</GenericLabel>
        <Stack spacing="3">
          {!!specialCharacters.length && (
            <Box>
              <Box
                m="-4px"
                maxH="32"
                overflow="auto"
                // A single row, to leave room for the keyboard
                whiteSpace={{ base: "nowrap", md: "normal" }}
              >
                {specialCharacters.map((c, i) => (
                  <CharacterButtonWrapper
                    key={i}
                    character={c}
                    handler={handleClick}
                  />
                ))}
              </Box>
            </Box>
          )}
          {/* Side by side on phones, so that the keyboard can't cover the button */}
          <Flex gap="2">
            <Input
              ref={inputRef}
              placeholder={`Type the ${placeholderLanguage(
                wordLanguage,
                definitionLanguage,
                active.answerMode,
              )}`}
              aria-label="Your answer"
              lang={inputLanguage && toSpeechTag(inputLanguage)}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              h="12"
              px="4"
              rounded="lg"
              fontWeight={700}
              bg={inputBg}
              variant="flushed"
              borderColor="transparent"
              _placeholder={{
                color: placeholderColor,
              }}
              autoFocus
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                // Enter also confirms what was typed in e.g. Japanese. Safari
                // only tells these apart by their key code.
                if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                if (e.key === "Enter") {
                  setTimeout(() => {
                    handleSubmit();
                  });
                }
              }}
            />
            <Button
              display={{ base: "flex", md: "none" }}
              h="12"
              flexShrink={0}
              onClick={() => handleSubmit()}
            >
              Answer
            </Button>
          </Flex>
        </Stack>
      </Stack>
      <Flex justifyContent="end" gap="2">
        <Button
          variant="ghost"
          h={{ base: 11, md: 10 }}
          onClick={() => handleSubmit(true)}
        >
          Don&apos;t know?
        </Button>
        <Button
          display={{ base: "none", md: "flex" }}
          onClick={() => handleSubmit()}
        >
          Answer
        </Button>
      </Flex>
    </Stack>
  );
};
