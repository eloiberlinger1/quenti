import { useBreakpointValue } from "@chakra-ui/react";

/**
 * Picks the dvh-based value when the browser supports dynamic viewport units
 * and the vh-based fallback otherwise. 100vh includes the area under the
 * mobile browser chrome, which hides bottom content on iPhones.
 */
export const viewportHeight = (vh: string, dvh: string) =>
  typeof CSS != "undefined" && CSS.supports?.("height", "100dvh") ? dvh : vh;

/**
 * The height of the flashcard itself. On phones the card fills the space
 * between the title bar and the controls bar so the whole card and its
 * controls fit without scrolling, clear of the home indicator. Desktop keeps
 * its previous sizing.
 */
export const useFlashcardHeight = () =>
  useBreakpointValue(
    {
      base: viewportHeight(
        "max(calc(100vh - 232px), 300px)",
        "max(calc(100dvh - 232px - env(safe-area-inset-bottom)), 300px)",
      ),
      md: viewportHeight(
        "max(calc(100vh - 240px), 560px)",
        "max(calc(100dvh - 240px), 560px)",
      ),
    },
    { ssr: false, fallback: "md" },
  );
