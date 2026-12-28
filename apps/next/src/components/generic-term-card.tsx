import React from "react";

import type { Language } from "@quenti/core/language";
import type { Term } from "@quenti/prisma/client";

import { Box, Card, Flex, Text, useColorModeValue } from "@chakra-ui/react";

import { Pinyin } from "./pinyin/pinyin";
import { ScriptFormatter } from "./script-formatter";
import { SpeakButton } from "./tts/speak-button";

export interface GenericTermCardProps {
  term: Omit<Term, "ephemeral" | "authorId" | "submissionId" | "topicId">;
  variantBg?: boolean;
  wordLanguage?: Language;
  definitionLanguage?: Language;
}

export const GenericTermCard: React.FC<GenericTermCardProps> = ({
  term,
  variantBg,
  wordLanguage,
  definitionLanguage,
}) => {
  const setBg = useColorModeValue("gray.100", "gray.750");

  return (
    <Card
      px="4"
      py="5"
      bg={variantBg ? setBg : undefined}
      rounded="xl"
      borderWidth="1px"
      borderColor="gray.100"
      _dark={{
        borderColor: "gray.700",
      }}
    >
      <Flex
        flexDir={["column-reverse", "row", "row"]}
        alignItems="stretch"
        gap={[0, 6, 6]}
      >
        <Flex w="full" flexDir={["column", "row", "row"]} gap={[2, 6, 6]}>
          <Flex w="full" gap="2">
            <Box w="full">
              <Text whiteSpace="pre-wrap" overflowWrap="anywhere">
                <ScriptFormatter>{term.word}</ScriptFormatter>
              </Text>
              <Pinyin text={term.word} side="word" language={wordLanguage} />
            </Box>
            <SpeakButton text={term.word} side="word" language={wordLanguage} />
          </Flex>
          <Box
            bg={useColorModeValue("gray.200", "gray.600")}
            h="full"
            rounded="full"
            w="4px"
          />
          <Flex w="full" gap="2">
            <Box w="full">
              <Text whiteSpace="pre-wrap" overflowWrap="anywhere">
                <ScriptFormatter>{term.definition}</ScriptFormatter>
              </Text>
              <Pinyin
                text={term.definition}
                side="definition"
                language={definitionLanguage}
              />
            </Box>
            <SpeakButton
              text={term.definition}
              side="definition"
              language={definitionLanguage}
            />
          </Flex>
        </Flex>
      </Flex>
    </Card>
  );
};
