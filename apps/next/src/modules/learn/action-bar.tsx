import { AnimatePresence, motion } from "framer-motion";
import React from "react";

import { api } from "@quenti/trpc";

import { Button, Flex, Text } from "@chakra-ui/react";

import { useAuthedSet } from "../../hooks/use-set";
import { LearnContext, useLearnContext } from "../../stores/use-learn-store";
import { AnyKeyPressLayer } from "./any-key-press-layer";
import { BottomBar } from "./bottom-bar";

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

  const handleAcknowledgeAccentSlip = () => {
    const { roundTimeline, roundCounter, acknowledgeAccentSlip } =
      store.getState();
    const { term } = roundTimeline[roundCounter]!;
    acknowledgeAccentSlip();

    put.mutate({
      id: term.id,
      containerId: container.id,
      mode: "Learn",
      correctness: 1,
      appearedInRound: term.appearedInRound || 0,
      incorrectCount: term.incorrectCount,
    });
  };

  const visible =
    status == "incorrect" || status == "accentSlip" || !!roundSummary;

  const handleAction = () => {
    // Not from this render, since the button can still be pressed with outdated
    // props while the bar is sliding away
    const { status, roundSummary, nextRound } = store.getState();
    if (status == "incorrect") handleAcknowledgeIncorrect();
    else if (status == "accentSlip") handleAcknowledgeAccentSlip();
    else if (roundSummary) nextRound();
  };

  return (
    <>
      {visible && <AnyKeyPressLayer onSubmit={handleAction} />}
      <AnimatePresence>
        {visible && (
          <motion.div
            style={{ position: "fixed", bottom: 0, width: "100%", zIndex: 10 }}
            initial={{ translateY: "100%" }}
            animate={{ translateY: "0%" }}
            exit={{ translateY: "100%" }}
            transition={{ type: "tween", duration: 0.2 }}
          >
            <BottomBar>
              <Flex alignItems="center" justifyContent="space-between">
                <Text
                  fontSize="md"
                  color="gray.500"
                  fontWeight={500}
                  display={{ base: "none", md: "flex" }}
                  sx={{ "@media (hover: none)": { display: "none" } }}
                >
                  Press any key to continue
                </Text>
                <Button
                  w={{ base: "full", md: "auto" }}
                  h={{ base: "12", md: "10" }}
                  ml="auto"
                  onClick={handleAction}
                  fontSize={{ base: "md", md: "sm" }}
                >
                  Continue
                  {roundSummary && ` to round ${roundSummary.round + 2}`}
                </Button>
              </Flex>
            </BottomBar>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
