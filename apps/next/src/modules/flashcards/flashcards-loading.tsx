import { Container, Stack } from "@chakra-ui/react";

import { LoadingFlashcard } from "../../components/loading-flashcard";
import { ControlsBar } from "./controls-bar";
import { TitleBar } from "./titlebar";
import { useFlashcardHeight, viewportHeight } from "./viewport-height";

interface FlashcardsLoadingProps {
  titlePlaceholder?: string;
}

export const FlashcardsLoading: React.FC<FlashcardsLoadingProps> = ({
  titlePlaceholder,
}) => {
  const h = useFlashcardHeight();

  return (
    <Container
      maxW="full"
      h={viewportHeight("calc(100vh - 80px)", "calc(100dvh - 80px)")}
      minHeight={{ base: "0", md: "720px" }}
      px="0"
      overflow="hidden"
    >
      <Container
        maxW="7xl"
        h={viewportHeight("calc(100vh - 180px)", "calc(100dvh - 180px)")}
        minHeight={{ base: "0", md: "620px" }}
      >
        <Stack spacing={6}>
          <TitleBar.Skeleton titlePlaceholder={titlePlaceholder} />
          <LoadingFlashcard h={h} />
          <ControlsBar.Skeleton />
        </Stack>
      </Container>
    </Container>
  );
};
