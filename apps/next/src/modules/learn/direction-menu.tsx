import type { StudySetAnswerMode } from "@quenti/prisma/client";
import { api } from "@quenti/trpc";

import {
  Button,
  type ButtonProps,
  Menu,
  MenuButton,
  MenuItemOption,
  MenuList,
  MenuOptionGroup,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";

import { IconArrowsExchange, IconChevronDown } from "@tabler/icons-react";

import { useSet } from "../../hooks/use-set";
import { useContainerContext } from "../../stores/use-container-store";

const DIRECTIONS: {
  value: StudySetAnswerMode;
  label: string;
  description: string;
}[] = [
  {
    value: "Definition",
    label: "Term → Definition",
    description: "See the term, answer with the definition",
  },
  {
    value: "Word",
    label: "Definition → Term",
    description: "See the definition, answer with the term",
  },
  {
    value: "Both",
    label: "Both ways",
    description: "A mix of the two",
  },
];

/** Shows and changes which side of the terms to answer with */
export const DirectionMenu: React.FC<ButtonProps> = (props) => {
  const { id } = useSet();
  const answerWith = useContainerContext((s) => s.answerWith);
  const setAnswerWith = useContainerContext((s) => s.setAnswerWith);
  const apiAnswerWith = api.container.setAnswerMode.useMutation();

  const mutedColor = useColorModeValue("gray.600", "gray.400");
  const label = DIRECTIONS.find((x) => x.value == answerWith)!.label;

  return (
    <Menu isLazy placement="bottom">
      <MenuButton
        as={Button}
        variant="outline"
        size="sm"
        h="9"
        rounded="full"
        leftIcon={<IconArrowsExchange size={16} />}
        rightIcon={<IconChevronDown size={16} />}
        aria-label={`Direction: ${label}`}
        {...props}
      >
        {label}
      </MenuButton>
      <MenuList rootProps={{ zIndex: "popover" }}>
        <MenuOptionGroup
          type="radio"
          value={answerWith}
          onChange={(value) => {
            const answerWith = value as StudySetAnswerMode;
            setAnswerWith(answerWith);
            apiAnswerWith.mutate({ entityId: id, answerWith });
          }}
        >
          {DIRECTIONS.map(({ value, label, description }) => (
            <MenuItemOption key={value} value={value} minH="12">
              <Text fontWeight={600}>{label}</Text>
              <Text fontSize="sm" color={mutedColor}>
                {description}
              </Text>
            </MenuItemOption>
          ))}
        </MenuOptionGroup>
      </MenuList>
    </Menu>
  );
};
