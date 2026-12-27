import { motion } from "framer-motion";

import { Box, HStack, Heading, Stack } from "@chakra-ui/react";

import { IconKeyframes, IconRepeat } from "@tabler/icons-react";

import { useLearnContext } from "../../stores/use-learn-store";
import { DisplayableTermPure } from "../main/displayable-term";
import { BOTTOM_BAR_SPACE } from "./bottom-bar";
import { TermMastery } from "./term-mastery";

export const RoundSummary = () => {
  const roundSummary = useLearnContext((s) => s.roundSummary)!;
  const roundTimeline = useLearnContext((s) => s.roundTimeline);

  // Missed terms are asked again in the same round, except for the last one
  const missed = roundSummary.termsThisRound.filter(
    (term) =>
      roundTimeline.filter((q) => q.term.id == term.id).length > 1 ||
      roundTimeline.some(
        (q) => q.term.id == term.id && q.term.correctness == -1,
      ),
  );
  const others = roundSummary.termsThisRound.filter((x) => !missed.includes(x));

  const progressPercent = roundSummary.progress / roundSummary.totalTerms;

  return (
    <Stack
      spacing={{ base: 6, md: 12 }}
      pb={BOTTOM_BAR_SPACE}
      pt={{ base: 2, md: 0 }}
    >
      <Stack spacing={{ base: 3, md: 6 }}>
        <HStack>
          <Heading size="lg">
            {roundSummary.progress} / {roundSummary.totalTerms}
          </Heading>
          <Heading size="md">terms</Heading>
        </HStack>
        <Box
          h="1"
          w="full"
          rounded="full"
          bg="gray.200"
          _dark={{
            bg: "gray.750",
          }}
          overflow="hidden"
        >
          <motion.div
            style={{
              height: "100%",
            }}
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent * 100}%` }}
            transition={{
              duration: 1,
              stiffness: 0,
              delay: 0.5,
              mass: 100,
            }}
          >
            <Box w="full" h="full" bg="blue.300" />
          </motion.div>
        </Box>
      </Stack>
      <TermMastery />
      {!!missed.length && (
        <Stack spacing={6}>
          <HStack>
            <IconRepeat size={18} />
            <Heading size="md">Missed this round</Heading>
          </HStack>
          <Stack spacing="14px">
            {missed.map((term) => (
              <DisplayableTermPure term={term} key={term.id} />
            ))}
          </Stack>
        </Stack>
      )}
      {!!others.length && (
        <Stack spacing={6}>
          <HStack>
            <IconKeyframes size={18} />
            <Heading size="md">
              {missed.length
                ? "Other terms studied this round"
                : "Terms studied this round"}
            </Heading>
          </HStack>
          <Stack spacing="14px">
            {others.map((term) => (
              <DisplayableTermPure term={term} key={term.id} />
            ))}
          </Stack>
        </Stack>
      )}
    </Stack>
  );
};
