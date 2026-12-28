import { Link } from "@quenti/components";

import { Text, useColorModeValue } from "@chakra-ui/react";

import { SetCreatorOnly } from "../../components/set-creator-only";
import { useAuthedSet } from "../../hooks/use-set";
import { useLearnContext } from "../../stores/use-learn-store";

const MAX_NAMES = 3;

/** Otherwise there's no telling why some terms are never asked */
export const IncompleteNotice = () => {
  const { id } = useAuthedSet();
  const terms = useLearnContext((s) => s.incompleteTerms);
  const color = useColorModeValue("gray.600", "gray.400");
  const linkColor = useColorModeValue("blue.600", "blue.200");

  if (!terms.length) return null;

  const names = terms
    .map((x) => x.word.trim() || x.definition.trim())
    .filter((x) => !!x);
  const more = names.length > MAX_NAMES ? "…" : "";

  return (
    <Text fontSize="sm" color={color} overflowWrap="anywhere">
      {terms.length == 1
        ? "1 card is skipped because one side is empty"
        : `${terms.length} cards are skipped because one side is empty`}
      {names.length ? `: ${names.slice(0, MAX_NAMES).join(", ")}${more}` : ""}.{" "}
      <SetCreatorOnly>
        <Text
          as={Link}
          href={`/${id}/edit`}
          color={linkColor}
          fontWeight={600}
          whiteSpace="nowrap"
        >
          Edit set
        </Text>
      </SetCreatorOnly>
    </Text>
  );
};
