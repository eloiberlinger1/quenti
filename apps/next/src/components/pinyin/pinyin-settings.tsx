import React from "react";

import {
  Box,
  Flex,
  Select,
  Stack,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";

import { type PinyinMode, usePinyinStore } from "../../stores/use-pinyin-store";

export const PinyinSettings = () => {
  const id = React.useId();
  const mode = usePinyinStore((s) => s.mode);
  const setMode = usePinyinStore((s) => s.setMode);
  const mutedColor = useColorModeValue("gray.600", "gray.400");

  return (
    <Flex gap={{ base: 3, sm: 8 }} flexDir={{ base: "column", sm: "row" }}>
      <Stack spacing={1} w="full">
        <Text as="label" htmlFor={id} fontWeight={700} fontSize="lg">
          Pinyin
        </Text>
        <Text id={`${id}-description`} fontSize="sm" color={mutedColor}>
          Show how to pronounce Mandarin text. Saved on this device.
        </Text>
      </Stack>
      <Box flexShrink={0} w={{ base: "full", sm: "52" }}>
        <Select
          id={id}
          aria-describedby={`${id}-description`}
          rounded="lg"
          value={mode}
          onChange={(e) => setMode(e.target.value as PinyinMode)}
        >
          <option value="always">Always</option>
          <option value="reveal">After flip or answer</option>
          <option value="off">Off</option>
        </Select>
      </Box>
    </Flex>
  );
};
