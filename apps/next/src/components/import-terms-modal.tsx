import React, { useMemo } from "react";

import { Modal } from "@quenti/components/modal";

import {
  Button,
  ButtonGroup,
  Flex,
  FormControl,
  FormLabel,
  Input,
  Stack,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";

import { useSetEditorContext } from "../stores/use-set-editor-store";
import {
  type TermSeparator,
  detectTermSeparator,
  parseTerms,
} from "../utils/import-terms";
import { plural } from "../utils/string";
import { AutoResizeTextarea } from "./auto-resize-textarea";
import { GenericTermCard } from "./generic-term-card";

type SeparatorOption = Exclude<TermSeparator, object> | "custom";

const termOptions: [SeparatorOption, string][] = [
  ["tab", "Tab"],
  ["comma", "Comma ,"],
  ["semicolon", "Semicolon ;"],
  ["dash", "Dash -"],
  ["newline", "New line"],
  ["custom", "Other"],
];
const cardOptions: [SeparatorOption, string][] = [
  ["newline", "New line"],
  ["semicolon", "Semicolon ;"],
  ["custom", "Other"],
];

const MAX_PREVIEW = 50;

const unescape = (separator: string) =>
  separator.replace(/\\t/g, "\t").replace(/\\n/g, "\n");

export interface ImportTermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (terms: { word: string; definition: string }[]) => void;
}

export const ImportTermsModal: React.FC<ImportTermsModalProps> = ({
  isOpen,
  onClose,
  onImport,
}) => {
  const wordLanguage = useSetEditorContext((s) => s.wordLanguage);
  const definitionLanguage = useSetEditorContext((s) => s.definitionLanguage);

  const numExisting = useSetEditorContext(
    (s) => s.terms.filter((x) => x.word || x.definition).length,
  );

  const [value, setValue] = React.useState("");

  // The separator is detected until one is chosen
  const [termChoice, setTermChoice] = React.useState<SeparatorOption>();
  const [cardChoice, setCardChoice] =
    React.useState<SeparatorOption>("newline");
  const [customTerm, setCustomTerm] = React.useState("");
  const [customCard, setCustomCard] = React.useState("");

  const cardSeparator =
    cardChoice == "custom"
      ? unescape(customCard) || "\n"
      : cardChoice == "semicolon"
        ? ";"
        : "\n";
  const detected = value.trim()
    ? detectTermSeparator(value, cardSeparator)
    : undefined;
  const selected = termChoice ?? detected;

  const grayText = useColorModeValue("gray.600", "gray.400");

  React.useEffect(() => {
    if (isOpen) return;
    setValue("");
    setTermChoice(undefined);
    setCardChoice("newline");
    setCustomTerm("");
    setCustomCard("");
  }, [isOpen]);

  const previewTerms = useMemo(
    () =>
      parseTerms(
        value,
        selected == "custom"
          ? { custom: unescape(customTerm) }
          : selected ?? "newline",
        cardSeparator,
      ),
    [value, selected, customTerm, cardSeparator],
  );
  const numIncomplete = previewTerms.filter(
    ({ word, definition }) => !word || !definition,
  ).length;

  const textareaBg = useColorModeValue("gray.100", "gray.900");

  return (
    <Modal onClose={onClose} isOpen={isOpen} size="3xl" scrollBehavior="inside">
      <Modal.Overlay />
      <Modal.Content>
        <Modal.Body>
          <Modal.Heading>Import terms</Modal.Heading>
          <Stack spacing={6}>
            <FormControl>
              <FormLabel mb="3">
                Paste your list, with one term and its definition per line
              </FormLabel>
              <AutoResizeTextarea
                bg={textareaBg}
                placeholder={"le chien - the dog\nle chat - the cat"}
                minHeight="100px"
                maxHeight={{ base: "120px", md: "200px" }}
                overflowY="auto"
                rounded="lg"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                allowTab
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onPaste={(e) => {
                  // Closes the on-screen keyboard, which covers the preview
                  const textarea = e.currentTarget;
                  if (window.matchMedia("(pointer: coarse)").matches)
                    setTimeout(() => textarea.blur());
                }}
              />
            </FormControl>
            <SeparatorSelect
              label="Between term and definition"
              hint={!termChoice && detected ? "Detected from your list" : ""}
              options={termOptions}
              value={selected}
              onChange={setTermChoice}
              custom={customTerm}
              onCustomChange={setCustomTerm}
            />
            <SeparatorSelect
              label="Between cards"
              options={cardOptions}
              value={cardChoice}
              onChange={setCardChoice}
              custom={customCard}
              onCustomChange={setCustomCard}
            />
            <Stack spacing={1}>
              <Text fontWeight={700}>
                Preview{" "}
                {!!previewTerms.length && plural(previewTerms.length, "term")}
              </Text>
              {!!numIncomplete && (
                <Text
                  fontSize="sm"
                  fontWeight={600}
                  color="orange.600"
                  _dark={{ color: "orange.200" }}
                >
                  {plural(numIncomplete, "card")} without a term or definition.
                  Is the separator right?
                </Text>
              )}
              {!!previewTerms.length && !!numExisting && (
                <Text fontSize="sm" color={grayText}>
                  Will be added after the {plural(numExisting, "term")} already
                  in this set
                </Text>
              )}
            </Stack>
            <Stack>
              {previewTerms
                .slice(0, MAX_PREVIEW)
                .map(({ word, definition }, i) => (
                  <GenericTermCard
                    key={i}
                    term={{
                      word,
                      definition,
                      wordRichText: null,
                      definitionRichText: null,
                      assetUrl: null,
                      id: "",
                      studySetId: "",
                      rank: i,
                    }}
                    variantBg
                    wordLanguage={wordLanguage}
                    definitionLanguage={definitionLanguage}
                  />
                ))}
              {previewTerms.length > MAX_PREVIEW && (
                <Text color={grayText}>
                  and {previewTerms.length - MAX_PREVIEW} more
                </Text>
              )}
              {!previewTerms.length && (
                <Text color={grayText}>Nothing to preview</Text>
              )}
            </Stack>
          </Stack>
        </Modal.Body>
        <Modal.Divider />
        <Modal.Footer>
          <ButtonGroup>
            <Button variant="ghost" colorScheme="gray" onClick={onClose}>
              Cancel
            </Button>
            <Button
              isDisabled={!previewTerms.length}
              onClick={() => {
                onImport(previewTerms);
              }}
            >
              Import{" "}
              {!!previewTerms.length && plural(previewTerms.length, "term")}
            </Button>
          </ButtonGroup>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
};

interface SeparatorSelectProps {
  label: string;
  hint?: string;
  options: [SeparatorOption, string][];
  value?: SeparatorOption;
  onChange: (value: SeparatorOption) => void;
  custom: string;
  onCustomChange: (value: string) => void;
}

const SeparatorSelect: React.FC<SeparatorSelectProps> = ({
  label,
  hint,
  options,
  value,
  onChange,
  custom,
  onCustomChange,
}) => {
  const grayText = useColorModeValue("gray.600", "gray.400");

  return (
    <Stack role="group" aria-label={label}>
      <Stack spacing={0}>
        <Text fontWeight={700}>{label}</Text>
        {hint && (
          <Text fontSize="sm" color={grayText}>
            {hint}
          </Text>
        )}
      </Stack>
      <Flex flexWrap="wrap" gap="2">
        {options.map(([option, name]) => (
          <Button
            key={option}
            h="44px"
            px="3"
            fontSize="sm"
            variant={value == option ? "solid" : "outline"}
            colorScheme={value == option ? "blue" : "gray"}
            aria-pressed={value == option}
            onClick={() => onChange(option)}
          >
            {name}
          </Button>
        ))}
      </Flex>
      {value == "custom" && (
        <Input
          variant="flushed"
          aria-label={`${label}, other separator`}
          placeholder="Type the separator, e.g. = or :"
          autoCapitalize="none"
          autoCorrect="off"
          value={custom}
          onChange={(e) => onCustomChange(e.target.value)}
        />
      )}
    </Stack>
  );
};
