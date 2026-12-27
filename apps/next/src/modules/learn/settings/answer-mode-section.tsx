import { Box, Flex, Stack, Text, useColorModeValue } from "@chakra-ui/react";

import { DirectionMenu } from "../direction-menu";

export const AnswerModeSection = () => {
  const mutedColor = useColorModeValue("gray.600", "gray.400");

  return (
    <Flex gap={{ base: 4, sm: 8 }} flexDir={{ base: "column", sm: "row" }}>
      <Stack spacing={0} w="full">
        <Text fontWeight={700}>Direction</Text>
        <Text fontSize="sm" color={mutedColor}>
          Choose which side to answer with. Flashcards always go both ways.
        </Text>
      </Stack>
      <Box flexShrink={0}>
        <DirectionMenu />
      </Box>
    </Flex>
  );
};
