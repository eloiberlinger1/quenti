import { AnimatePresence, motion } from "framer-motion";
import React from "react";

import { api } from "@quenti/trpc";

import { Box, Button, Container, Flex, Text } from "@chakra-ui/react";

import { useAuthedSet } from "../../hooks/use-set";
import { LearnContext, useLearnContext } from "../../stores/use-learn-store";
import { AnyKeyPressLayer } from "./any-key-press-layer";

export const ActionBar = () => {
  const { container } = useAuthedSet();
  const status = useLearnContext((s) => s.status);
  const roundSummary = useLearnContext((s) => s.roundSummary);
  const store = React.useContext(LearnContext)!;

  const put = api.studiableTerms.put.useMutation();

  const handleAcknowledgeIncorrect = () => {
    const { roundTimeline, roundCounter, acknowledgeIncorrect } =
      store.getState();
    const active = roundTimeline[roundCounter]!;
    // Read first, since acknowledging increments it
    const incorrectCount = active.term.incorrectCount + 1;
    acknowledgeIncorrect();

    if (active.type == "write") {
      void (async () =>
        await put.mutateAsync({
          id: active.term.id,
          containerId: container.id,
          mode: "Learn",
          correctness: -1,
          appearedInRound: active.term.appearedInRound || 0,
          incorrectCount,
        }))();
    }
  };

  const visible = status == "incorrect" || !!roundSummary;

  const handleAction = () => {
    // Not from this render, since the button can still be pressed with outdated
    // props while the bar is sliding away
    const { status, roundSummary, nextRound } = store.getState();
    if (status == "incorrect") handleAcknowledgeIncorrect();
    else if (roundSummary) nextRound();
  };

  return (
    <>
      {visible && <AnyKeyPressLayer onSubmit={handleAction} />}
      <AnimatePresence>
        {visible && (
          <motion.div
            style={{ position: "fixed", bottom: 0, width: "100%" }}
            initial={{ translateY: 80 }}
            animate={{ translateY: 0 }}
            exit={{ translateY: 80 }}
          >
            <Box
              w="full"
              bg="white"
              borderTopWidth="2px"
              borderTopColor="gray.100"
              _dark={{
                bg: "gray.800",
                borderTopColor: "gray.750",
              }}
            >
              <Container maxW="4xl" py="4">
                <Flex alignItems="center" justifyContent="space-between">
                  <Text
                    fontSize="md"
                    color="gray.500"
                    fontWeight={500}
                    display={{ base: "none", md: "flex" }}
                  >
                    Press any key to continue
                  </Text>
                  <Button
                    w={{ base: "full", md: "auto" }}
                    onClick={handleAction}
                    fontSize="sm"
                  >
                    Continue
                    {roundSummary && ` to round ${roundSummary.round + 2}`}
                  </Button>
                </Flex>
              </Container>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
