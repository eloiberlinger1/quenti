import React from "react";

import { type Language, languageName } from "@quenti/core/language";

import {
  Button,
  Flex,
  PopoverAnchor,
  SimpleGrid,
  Text,
} from "@chakra-ui/react";

import { IconChevronDown } from "@tabler/icons-react";

import { useSetEditorContext } from "../../stores/use-set-editor-store";
import { LanguageMenuWrapper } from "./language-menu";

export const LanguageArea = () => {
  const wordLanguage = useSetEditorContext((s) => s.wordLanguage);
  const definitionLanguage = useSetEditorContext((s) => s.definitionLanguage);
  const setWordLanguage = useSetEditorContext((s) => s.setWordLanguage);
  const setDefinitionLanguage = useSetEditorContext(
    (s) => s.setDefinitionLanguage,
  );

  return (
    <SimpleGrid columns={2} spacing={4} maxW={{ base: "full", md: "md" }}>
      <LanguageSelect
        label="Term language"
        language={wordLanguage}
        onChange={setWordLanguage}
      />
      <LanguageSelect
        label="Definition language"
        language={definitionLanguage}
        onChange={setDefinitionLanguage}
      />
    </SimpleGrid>
  );
};

interface LanguageSelectProps {
  label: string;
  language: Language;
  onChange: (language: Language) => void;
}

const LanguageSelect: React.FC<LanguageSelectProps> = ({
  label,
  language,
  onChange,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <Flex direction="column" gap="1" minW="0">
      <Text fontSize="sm" color="gray.500">
        {label}
      </Text>
      <LanguageMenuWrapper
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        selected={language}
        onChange={onChange}
        isLazy
      >
        <PopoverAnchor>
          <Button
            h="44px"
            px="3"
            variant="outline"
            colorScheme="gray"
            justifyContent="space-between"
            rightIcon={<IconChevronDown size={18} />}
            aria-label={`${label}: ${languageName(language)}`}
            onClick={() => setIsOpen(true)}
          >
            <Text as="span" noOfLines={1} textAlign="left">
              {languageName(language)}
            </Text>
          </Button>
        </PopoverAnchor>
      </LanguageMenuWrapper>
    </Flex>
  );
};
