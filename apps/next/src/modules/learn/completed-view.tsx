import { useRouter } from "next/router";
import React from "react";

import { Link } from "@quenti/components";
import { api } from "@quenti/trpc";

import { Button, Center, Heading, Stack, Text, VStack } from "@chakra-ui/react";

import { IconReload } from "@tabler/icons-react";

import { ConfirmModal } from "../../components/confirm-modal";
import { effectChannel } from "../../events/effects";
import { useAuthedSet } from "../../hooks/use-set";
import { useLearnContext } from "../../stores/use-learn-store";
import { plural } from "../../utils/string";
import { DisplayableTermPure } from "../main/displayable-term";
import { TermMastery } from "./term-mastery";

export const CompletedView = () => {
  const { id, container } = useAuthedSet();
  const router = useRouter();
  const terms = useLearnContext((s) => s.studiableTerms);
  const numTerms = terms.length;
  const missedTerms = terms
    .filter((x) => x.incorrectCount > 0)
    .sort((a, b) => b.incorrectCount - a.incorrectCount);
  const hasMissedTerms = useLearnContext((s) => s.hasMissedTerms) === true;

  const resetProgress = api.container.resetLearnProgress.useMutation({
    onSuccess() {
      router.reload();
    },
  });
  const beginReview = api.container.beginReview.useMutation({
    onSuccess() {
      router.reload();
    },
  });

  // Every term was left out, see IncompleteNotice
  const nothingToLearn = useLearnContext(
    (s) => !s.numTerms && !!s.incompleteTerms.length,
  );

  React.useEffect(() => {
    if (!nothingToLearn) effectChannel.emit("confetti");
  }, [nothingToLearn]);

  const [resetModalOpen, setResetModalOpen] = React.useState(false);

  const canReview = container.learnMode == "Learn" && hasMissedTerms;

  if (nothingToLearn)
    return (
      <Stack spacing="3" textAlign="center" py="10">
        <Heading size="lg">Nothing to learn yet</Heading>
        <Text>Cards need both a term and a definition.</Text>
      </Stack>
    );

  return (
    <>
      <ConfirmModal
        isOpen={resetModalOpen}
        onClose={() => {
          setResetModalOpen(false);
        }}
        onConfirm={async () => {
          await resetProgress.mutateAsync({ entityId: id });
        }}
        heading="Reset Progress"
        body={
          <Text>
            Are you sure you want to reset your progress for{" "}
            {plural(numTerms, "term")}?
          </Text>
        }
        isLoading={resetProgress.isLoading}
      />
      <Center minH={"calc(100vh - 240px)"}>
        <Stack spacing={{ base: 10, md: 20 }} pb="20" w="full">
          <Center>
            <TermMastery />
          </Center>
          <VStack textAlign="center" spacing={6}>
            <Heading>Congratulations, you&apos;ve learned everything!</Heading>
            {canReview && (
              <Text>
                Keep reviewing your most missed terms to make sure they stick.
              </Text>
            )}
          </VStack>
          <Center>
            <VStack w="max" spacing="3">
              {canReview ? (
                <Button
                  h="12"
                  isLoading={beginReview.isLoading}
                  onClick={async () => {
                    await beginReview.mutateAsync({ entityId: id });
                  }}
                >
                  Review missed terms
                </Button>
              ) : (
                <Button as={Link} href={`/${id}`} w="full" h="12">
                  Finish Learn
                </Button>
              )}
              <Button
                variant="ghost"
                w="full"
                h="12"
                leftIcon={<IconReload size={18} />}
                onClick={() => {
                  setResetModalOpen(true);
                }}
              >
                Reset progress
              </Button>
            </VStack>
          </Center>
          {canReview && (
            <Stack spacing={4}>
              <Heading size="md">Words you missed</Heading>
              <Stack spacing="14px">
                {missedTerms.map((term) => (
                  <DisplayableTermPure term={term} key={term.id} />
                ))}
              </Stack>
            </Stack>
          )}
        </Stack>
      </Center>
    </>
  );
};
