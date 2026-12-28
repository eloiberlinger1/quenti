import { useReducedMotion } from "framer-motion";
import React from "react";

interface FlashcardSwipeProps {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

/**
 * Horizontal swiping for flashcards on touch screens. A tap still flips the
 * card, vertical pans keep scrolling natively, buttons on the card keep
 * working, and swipes starting at the left screen edge are left to the iOS
 * back gesture. Reduced motion turns off the drag feedback but keeps the
 * swipe actions.
 */
export const useFlashcardSwipe = ({
  onSwipeLeft,
  onSwipeRight,
}: FlashcardSwipeProps) => {
  const reduceMotion = useReducedMotion();

  // Swiping is for touch screens; mouse users keep the click behaviour
  const [touch, setTouch] = React.useState(false);
  React.useEffect(() => {
    setTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  const startX = React.useRef<number | null>(null);
  // Set when a swipe actually navigated, so the click its release produces
  // doesn't also flip the card. Small drags below the threshold still count
  // as taps: framer-motion starts panning after only 3px, which real finger
  // taps easily exceed.
  const swiped = React.useRef(false);

  const onPointerDownCapture = (e: React.PointerEvent) => {
    startX.current = e.clientX;
    swiped.current = false;
  };

  const onDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: { offset: { x: number }; velocity: { x: number } },
  ) => {
    // The left screen edge belongs to the iOS back gesture
    if (startX.current != null && startX.current < 30) return;

    const power = info.offset.x + info.velocity.x * 0.15;
    if (Math.abs(power) < 90) return;

    swiped.current = true;
    if (power > 0) onSwipeRight();
    else onSwipeLeft();
  };

  /** Wraps the card's click handler so a swipe release doesn't flip the card */
  const handleCardClick = (onClick: () => void) => () => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    onClick();
  };

  const dragProps = touch
    ? {
        drag: "x" as const,
        dragConstraints: { left: 0, right: 0 },
        dragElastic: reduceMotion ? 0 : 0.15,
        dragMomentum: false,
        onDragEnd,
      }
    : {};

  return { dragProps, onPointerDownCapture, handleCardClick, reduceMotion };
};
