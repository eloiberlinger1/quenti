import React from "react";

import type { QuestionType } from "@quenti/interfaces";

import { Flex, Stack, Switch, Text, useColorModeValue } from "@chakra-ui/react";

import {
  getEnabledTypes,
  useLearnSettingsStore,
} from "../../../stores/use-learn-settings-store";

const TYPES: { type: QuestionType; label: string }[] = [
  { type: "choice", label: "Multiple choice" },
  { type: "write", label: "Writing" },
  { type: "flashcard", label: "Flashcards" },
];

export const QuestionTypesSection = () => {
  const id = React.useId();
  const mutedColor = useColorModeValue("gray.600", "gray.400");

  const enabled = getEnabledTypes(
    useLearnSettingsStore((s) => s.disabledTypes),
  );
  const setTypeEnabled = useLearnSettingsStore((s) => s.setTypeEnabled);

  return (
    <Stack spacing={2}>
      <Stack spacing={0}>
        <Text fontWeight={700}>Question types</Text>
        <Text fontSize="sm" color={mutedColor}>
          At least one stays on. Saved on this device.
        </Text>
      </Stack>
      {TYPES.map(({ type, label }) => (
        <Flex key={type} alignItems="center" minH="11">
          <Text as="label" htmlFor={`${id}-${type}`} flex="1" py="2">
            {label}
          </Text>
          <Switch
            id={`${id}-${type}`}
            size="lg"
            isChecked={enabled.includes(type)}
            isDisabled={enabled.length == 1 && enabled[0] == type}
            onChange={(e) => setTypeEnabled(type, e.target.checked)}
          />
        </Flex>
      ))}
    </Stack>
  );
};
