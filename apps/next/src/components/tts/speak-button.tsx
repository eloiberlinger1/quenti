import React from "react";

import type { Language } from "@quenti/core/language";

import { IconButton, type IconButtonProps } from "@chakra-ui/react";

import { IconVolume } from "@tabler/icons-react";

import { useTermLanguage } from "../../hooks/use-term-language";
import { useTTS } from "../../hooks/use-tts";
import { resolveSpeechTag, toSpeechTag } from "../../lib/tts/language";
import { type TermSide, useTTSStore } from "../../stores/use-tts-store";

export interface SpeakButtonProps
  extends Omit<IconButtonProps, "aria-label" | "icon" | "onClick"> {
  /** Pass a function if the text should only be read when clicked */
  text: string | (() => string);
  side: TermSide;
  studySetId?: string;
  /** Skips looking up the language from the study set */
  language?: Language;
  /**
   * Identifies the card. With auto-play on, the text is spoken whenever this
   * changes, or when `side` does (i.e. the card was flipped).
   */
  autoPlayKey?: string;
  /** Also auto-play when first rendered, if each card has its own button */
  autoPlayOnMount?: boolean;
  iconSize?: number;
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  side,
  studySetId,
  language: explicitLanguage,
  autoPlayKey,
  autoPlayOnMount = false,
  iconSize = 16,
  ...props
}) => {
  const { available, isPlaying, speak, stop } = useTTS();
  const { language, override } = useTermLanguage(side, studySetId);

  const play = (afterAnswer = false) => {
    const value = typeof text == "string" ? text : text();
    speak(
      value,
      override && !explicitLanguage
        ? toSpeechTag(override)
        : resolveSpeechTag(value, explicitLanguage ?? language),
      afterAnswer,
    );
  };

  // Stop if the text is swapped out, like when a flashcard flips
  const staticText = typeof text == "string" ? text : undefined;
  React.useEffect(() => stop, [staticText, stop]);

  const previous = React.useRef<{ key: string; side: TermSide }>();
  React.useEffect(() => {
    if (!autoPlayKey) return;

    const last = previous.current;
    const current = { key: autoPlayKey, side };
    if (last?.key === autoPlayKey && last.side === side) return;
    if (!last && !autoPlayOnMount) {
      previous.current = current;
      return;
    }

    // The same card, now showing its other side
    const isFlip = last?.key === autoPlayKey;

    const timeout = setTimeout(() => {
      previous.current = current;
      const { autoPlay, autoPlayFlip } = useTTSStore.getState();
      if (isFlip ? autoPlayFlip : autoPlay) play(!isFlip);
    });
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlayKey, side]);

  if (!available) return null;

  return (
    <IconButton
      size="xs"
      rounded="full"
      flexShrink={0}
      variant={isPlaying ? "solid" : "ghost"}
      colorScheme={isPlaying ? "blue" : "gray"}
      {...props}
      data-tts
      icon={<IconVolume size={iconSize} style={{ pointerEvents: "none" }} />}
      aria-label={isPlaying ? "Stop audio" : `Listen to ${sideName(side)}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isPlaying) stop();
        else play();
      }}
      // Don't take focus from an answer input, or make the next press of space
      // replay the audio instead of flipping the card
      onMouseDown={(e) => e.preventDefault()}
      // Don't start dragging the card that this is on
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      // When focused by keyboard, don't also trigger the page's shortcuts
      onKeyDown={(e) => {
        if (e.key == " " || e.key == "Enter") e.stopPropagation();
      }}
    />
  );
};

const sideName = (side: TermSide) => (side == "word" ? "term" : "definition");
