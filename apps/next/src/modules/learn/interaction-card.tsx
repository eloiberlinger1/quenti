import { motion } from "framer-motion";
import React from "react";

import { Display } from "@quenti/components/display";
import type { Question } from "@quenti/interfaces";

import {
  Box,
  Card,
  Fade,
  Flex,
  HStack,
  Stack,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";

import { FrontPinyin, Pinyin } from "../../components/pinyin/pinyin";
import { SquareAssetPreview } from "../../components/terms/square-asset-preview";
import { SpeakButton } from "../../components/tts/speak-button";
import { useLearnContext } from "../../stores/use-learn-store";
import { richWord, sideOf, word } from "../../utils/terms";
import { BOTTOM_BAR_SPACE } from "./bottom-bar";
import { ChoiceCard } from "./cards/choice";
import { FlashcardCard } from "./cards/flashcard";
import { WriteCard } from "./cards/write";

export const InteractionCard = () => {
  const active = useLearnContext((s) => s.roundTimeline[s.roundCounter]);
  const roundCounter = useLearnContext((s) => s.roundCounter);
  if (!active) return null;

  // A missed term can come right back, so its id alone isn't enough. Settings
  // can also change how it's asked.
  return (
    <QuestionCard
      key={`${roundCounter}-${active.term.id}-${active.type}-${active.answerMode}`}
      active={active}
    />
  );
};

const QuestionCard: React.FC<{ active: Question }> = ({ active }) => {
  const termsThisRound = useLearnContext((s) => s.termsThisRound);
  const roundCounter = useLearnContext((s) => s.roundCounter);
  const roundProgress = useLearnContext((s) => s.roundProgress);
  const prevTermWasIncorrect = useLearnContext((s) => s.prevTermWasIncorrect);
  const status = useLearnContext((s) => s.status);

  const correctColor = useColorModeValue("#38a169", "#68d391");
  const incorrectColor = useColorModeValue("#e53e3e", "#fc8181");
  const neutralColor = useColorModeValue("#0042da", "#7ea6ff");
  const almostColor = useColorModeValue("#e67200", "#ffbf7d");

  const [flipped, setFlipped] = React.useState(false);
  const visible = flipped ? "answer" : "prompt";
  const side = sideOf(active.answerMode, visible);
  const flip = () => setFlipped((f) => !f);

  // The last question could have been scrolled down
  React.useEffect(() => window.scrollTo(0, 0), []);

  return (
    <motion.div
      initial={{ translateY: -20, opacity: 0.5 }}
      animate={{ translateY: 0, opacity: 1 }}
      style={{
        paddingBottom: BOTTOM_BAR_SPACE,
      }}
    >
      <Card
        shadow="xl"
        bg="white"
        borderWidth="2px"
        borderColor="gray.100"
        _dark={{
          bg: "gray.750",
          borderColor: "gray.700",
        }}
        rounded="2xl"
        position="relative"
      >
        {status !== undefined && (
          <Fade
            in
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              zIndex: -1,
            }}
            transition={{
              enter: {
                duration: 0.3,
              },
            }}
          >
            <Box
              w="full"
              h="full"
              background="red"
              rounded="2xl"
              boxShadow={`0 5px 60px -5px ${
                status == "correct"
                  ? correctColor
                  : status == "incorrect"
                    ? incorrectColor
                    : status == "accentSlip"
                      ? almostColor
                      : neutralColor
              }`}
              opacity="0.2"
              zIndex={300}
            />
          </Fade>
        )}
        <Box w="full" h="full" rounded="2xl" overflow="hidden">
          <motion.div
            style={{
              overflow: "hidden",
            }}
            initial={{
              width: `calc(100% * ${Math.max(
                roundProgress - (prevTermWasIncorrect ? 0 : 1),
                0,
              )} / ${termsThisRound})`,
            }}
            animate={{
              width: `calc(100% * ${roundProgress} / ${termsThisRound})`,
            }}
            transition={{
              duration: 0.5,
              ease: "easeOut",
            }}
          >
            <Box height="1" w="full" bg="orange.300" />
          </motion.div>
          <Stack
            spacing={{ base: 3, md: 6 }}
            px={{ base: 5, md: 8 }}
            py={{ base: 4, md: 6 }}
          >
            <HStack spacing="3">
              <Text textColor="gray.500" fontSize="sm" fontWeight={600}>
                {side == "word" ? "Term" : "Definition"}
              </Text>
              <Box
                bg="transparent"
                borderWidth="2px"
                borderColor="gray.100"
                _dark={{
                  borderColor: "gray.600",
                }}
                py="1"
                px="3"
                rounded="full"
                visibility={active.term.correctness < 0 ? "visible" : "hidden"}
              >
                <Text fontSize="xs" fontWeight={600}>
                  Let&apos;s try again
                </Text>
              </Box>
            </HStack>
            <Box
              minH={{ base: "48px", md: "140px" }}
              {...(active.type == "flashcard" && {
                cursor: "pointer",
                onClick: flip,
              })}
            >
              <Flex gap="4" justifyContent="space-between">
                {/* Replaced as a whole when flipping, in case that a browser
                    extension changed the text */}
                <Stack key={visible} spacing="1">
                  <Text
                    fontSize="xl"
                    whiteSpace="pre-wrap"
                    overflowWrap="anywhere"
                  >
                    <Display
                      {...richWord(active.answerMode, active.term, visible)}
                    />
                  </Text>
                  <Pinyin
                    text={word(active.answerMode, active.term, visible)}
                    side={side}
                    revealed={flipped || status !== undefined}
                    fontSize="md"
                  />
                  {flipped && (
                    <FrontPinyin
                      text={word(active.answerMode, active.term, "prompt")}
                      side={sideOf(active.answerMode, "prompt")}
                      fontSize="md"
                    />
                  )}
                </Stack>
                <HStack alignItems="start">
                  <SpeakButton
                    text={word(active.answerMode, active.term, visible)}
                    side={side}
                    autoPlayKey={`${roundCounter}-${active.term.id}`}
                    autoPlayOnMount
                    size="sm"
                    iconSize={20}
                  />
                  {side == "definition" && active.term.assetUrl && (
                    // Opens the image instead of flipping the card
                    <Box onClick={(e) => e.stopPropagation()}>
                      <SquareAssetPreview
                        rounded={8}
                        size={100}
                        src={active.term.assetUrl}
                      />
                    </Box>
                  )}
                </HStack>
              </Flex>
            </Box>
            {active.type == "choice" ? (
              <ChoiceCard active={active} />
            ) : active.type == "flashcard" ? (
              <FlashcardCard active={active} flipped={flipped} onFlip={flip} />
            ) : (
              <WriteCard active={active} />
            )}
          </Stack>
        </Box>
      </Card>
    </motion.div>
  );
};
