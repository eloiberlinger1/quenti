import { useSession } from "next-auth/react";
import { log } from "next-axiom";
import React from "react";

import { GenericLabel } from "@quenti/components";
import type { Question } from "@quenti/interfaces";
import { api } from "@quenti/trpc";

import {
  Box,
  Button,
  Portal,
  SimpleGrid,
  Stack,
  useColorModeValue,
} from "@chakra-ui/react";

import { IconCheck, IconRotate2, IconX } from "@tabler/icons-react";

import { SortableShortcutLayer } from "../../../components/sortable-shortcut-layer";
import { useAuthedSet } from "../../../hooks/use-set";
import {
  correctnessAfter,
  useLearnContext,
} from "../../../stores/use-learn-store";
import { BottomBar } from "../bottom-bar";

/** A double tap on "Flip card" would otherwise also grade the card */
const GRADE_DELAY = 300;

export interface FlashcardCardProps {
  active: Question;
  flipped: boolean;
  onFlip: () => void;
}

/** The card's text is shown (and read aloud) by the interaction card */
export const FlashcardCard: React.FC<FlashcardCardProps> = ({
  active,
  flipped,
  onFlip,
}) => {
  const session = useSession();
  const { container } = useAuthedSet();
  const correctFromUnknown = useLearnContext((s) => s.correctFromUnknown);
  const incorrectFromUnknown = useLearnContext((s) => s.incorrectFromUnknown);

  const buttonBorder = useColorModeValue("gray.300", "gray.500");

  const put = api.studiableTerms.put.useMutation();

  const [start] = React.useState(Date.now());
  // Stays true after turning the card back over
  const [revealed, setRevealed] = React.useState(flipped);
  if (flipped && !revealed) setRevealed(true);

  const revealedAt = React.useRef(0);
  React.useEffect(() => {
    if (revealed) revealedAt.current = Date.now();
  }, [revealed]);

  const grade = (known: boolean) => {
    if (!revealed || Date.now() - revealedAt.current < GRADE_DELAY) return;

    // Read first, since grading changes the term
    const { id, appearedInRound, incorrectCount } = active.term;
    const correctness = known ? correctnessAfter(active) : -1;

    if (known) correctFromUnknown(id);
    else incorrectFromUnknown(id);

    put.mutate({
      id,
      containerId: container.id,
      mode: "Learn",
      correctness,
      appearedInRound: appearedInRound || 0,
      incorrectCount: incorrectCount + (known ? 0 : 1),
    });

    log.info(`learn.flashcard.${known ? "correct" : "incorrect"}`, {
      userId: session.data?.user?.id,
      containerId: container.id,
      termId: id,
      elapsed: Date.now() - start,
    });
  };

  const actions = revealed ? (
    <SimpleGrid columns={2} spacing={{ base: 3, md: 6 }}>
      <Button
        size="lg"
        variant="outline"
        colorScheme="red"
        borderColor={buttonBorder}
        px="2"
        fontSize={{ base: "md", md: "lg" }}
        leftIcon={<IconX size={20} />}
        onClick={() => grade(false)}
      >
        Still learning
      </Button>
      <Button
        size="lg"
        variant="outline"
        colorScheme="green"
        borderColor={buttonBorder}
        px="2"
        fontSize={{ base: "md", md: "lg" }}
        leftIcon={<IconCheck size={20} />}
        onClick={() => grade(true)}
      >
        I knew it
      </Button>
    </SimpleGrid>
  ) : (
    <Button
      w="full"
      size="lg"
      leftIcon={<IconRotate2 size={20} />}
      onClick={onFlip}
    >
      Flip card
    </Button>
  );

  return (
    <Stack spacing="3">
      <SortableShortcutLayer
        triggerFlip={onFlip}
        triggerStillLearning={() => grade(false)}
        triggerKnow={() => grade(true)}
      />
      <GenericLabel>
        {revealed
          ? "Did you know it?"
          : `Think of the ${
              active.answerMode == "Definition" ? "definition" : "term"
            }, then flip the card`}
      </GenericLabel>
      <Box display={{ base: "none", md: "block" }}>{actions}</Box>
      {/* Outside of the card, which would otherwise move this as it animates */}
      <Portal>
        <BottomBar
          display={{ base: "block", md: "none" }}
          position="fixed"
          bottom="0"
          zIndex={10}
        >
          {actions}
        </BottomBar>
      </Portal>
    </Stack>
  );
};
