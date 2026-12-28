import { Text, type TextProps, useColorModeValue } from "@chakra-ui/react";

import { type PinyinSource, usePinyin } from "../../hooks/use-pinyin";
import { usePinyinStore } from "../../stores/use-pinyin-store";

export interface PinyinProps
  extends PinyinSource,
    Omit<TextProps, "children" | keyof PinyinSource> {
  /** Whether the card was flipped, or the question answered */
  revealed?: boolean;
}

/** The pronunciation of a side of a term, if it's in Mandarin */
export const Pinyin: React.FC<PinyinProps> = ({
  text,
  side,
  studySetId,
  language,
  revealed = true,
  ...props
}) => {
  const mode = usePinyinStore((s) => s.mode);
  const pinyin = usePinyin(
    { text, side, studySetId, language },
    mode == "always" || (mode == "reveal" && revealed),
  );
  const color = useColorModeValue("gray.600", "gray.400");

  if (!pinyin) return null;
  return (
    <Text
      lang="zh-Latn-pinyin"
      fontSize="sm"
      fontWeight={400}
      color={color}
      overflowWrap="anywhere"
      {...props}
    >
      {pinyin}
    </Text>
  );
};

/**
 * Shown on the back of a card. When pinyin only appears after flipping, that's
 * the first time that the front can show its own.
 */
export const FrontPinyin: React.FC<
  PinyinSource & Omit<TextProps, "children" | keyof PinyinSource>
> = ({ text, side, studySetId, language, ...props }) => {
  const mode = usePinyinStore((s) => s.mode);
  const pinyin = usePinyin(
    { text, side, studySetId, language },
    mode == "reveal",
  );
  const color = useColorModeValue("gray.600", "gray.400");

  if (!pinyin) return null;
  return (
    <Text fontSize="sm" color={color} overflowWrap="anywhere" {...props}>
      {`${text} · ${pinyin}`}
    </Text>
  );
};
