import React from "react";

import { Link } from "@quenti/components";
import { HeadSeo } from "@quenti/components/head-seo";

import { Flex, Heading, IconButton, Skeleton, Stack } from "@chakra-ui/react";

import { IconArrowLeft, IconSettings } from "@tabler/icons-react";

import { TTSToggleButton } from "../../components/tts/tts-toggle-button";
import { useSet } from "../../hooks/use-set";
import { useLearnContext } from "../../stores/use-learn-store";
import { DirectionMenu } from "./direction-menu";
import { LearnSettingsModal } from "./learn-settings-modal";

export const Titlebar = () => {
  const { id, title } = useSet();

  const completed = useLearnContext((s) => s.completed);
  const currentRound = useLearnContext((s) => s.currentRound);

  const [settingsOpen, setSettingsOpen] = React.useState(false);

  return (
    <>
      <HeadSeo title={`Learn: ${title}`} />
      <LearnSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        dirtyOnReset
      />
      <Flex alignItems="center">
        <IconButton
          // Links don't pass on other props, such as a label
          icon={<IconArrowLeft role="img" aria-label="Back" />}
          rounded="full"
          aria-label="Back"
          variant="ghost"
          as={Link}
          href={`/${id}`}
        />
        <Stack flex="1" alignItems="center" spacing={{ base: 1, md: 2 }}>
          <Heading size={{ base: "md", md: "lg" }}>
            {completed ? "Review" : `Round ${currentRound + 1}`}
          </Heading>
          {!completed && <DirectionMenu />}
        </Stack>
        <TTSToggleButton colorScheme="blue" />
        <IconButton
          icon={<IconSettings />}
          rounded="full"
          aria-label="Settings"
          variant="ghost"
          onClick={() => {
            setSettingsOpen(true);
          }}
        />
      </Flex>
    </>
  );
};

Titlebar.Skeleton = function TitlebarSkeleton() {
  return (
    <Flex alignItems="center">
      <Skeleton fitContent rounded="full">
        <IconButton
          icon={<IconArrowLeft />}
          rounded="full"
          aria-label="Back"
          variant="ghost"
        />
      </Skeleton>
      <Flex flex="1" justifyContent="center">
        <Stack alignItems="center" spacing={{ base: 1, md: 2 }}>
          <Skeleton fitContent rounded="lg">
            <Heading size={{ base: "md", md: "lg" }}>Round 1</Heading>
          </Skeleton>
          <Skeleton rounded="full" h="9" w="44" />
        </Stack>
      </Flex>
      <Skeleton fitContent rounded="full">
        <IconButton
          icon={<IconSettings />}
          rounded="full"
          aria-label="Settings"
          variant="ghost"
        />
      </Skeleton>
    </Flex>
  );
};
