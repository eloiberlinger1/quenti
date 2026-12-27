import React from "react";

import { type Language, languageName, languages } from "@quenti/core/language";

import {
  Flex,
  FormControl,
  FormLabel,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";

import { useTermLanguage } from "../../hooks/use-term-language";
import { ttsEngine } from "../../lib/tts";
import { UNSPEAKABLE_LANGUAGES, toSpeechTag } from "../../lib/tts/language";
import { SetContext } from "../../modules/hydrate-set-data";
import { type TermSide, useTTSStore } from "../../stores/use-tts-store";

const speakableLanguages = (
  Object.entries(languages) as [Language, string][]
).filter(([language]) => !UNSPEAKABLE_LANGUAGES.includes(language));

export interface TTSSettingsProps {
  /** Hide in modes that show every card at once */
  showAutoPlay?: boolean;
}

/** Inside of a study set, this also lets you choose its spoken languages */
export const TTSSettings: React.FC<TTSSettingsProps> = ({
  showAutoPlay = true,
}) => {
  const setId = React.useContext(SetContext)?.data.id;
  const supported = useTTSStore((s) => s.supported);
  const ttsEnabled = useTTSStore((s) => s.ttsEnabled);
  const setTTSEnabled = useTTSStore((s) => s.setTTSEnabled);
  const autoPlay = useTTSStore((s) => s.autoPlay);
  const setAutoPlay = useTTSStore((s) => s.setAutoPlay);
  const autoPlayFlip = useTTSStore((s) => s.autoPlayFlip);
  const setAutoPlayFlip = useTTSStore((s) => s.setAutoPlayFlip);
  const autoPlayAnswer = useTTSStore((s) => s.autoPlayAnswer);
  const setAutoPlayAnswer = useTTSStore((s) => s.setAutoPlayAnswer);

  return (
    <Stack spacing="5" w="full">
      <ToggleRow
        label="Text-to-speech"
        description={
          supported
            ? "Show buttons to listen to terms and definitions."
            : "Your browser doesn't support text-to-speech."
        }
        isChecked={supported && ttsEnabled}
        isDisabled={!supported}
        onChange={setTTSEnabled}
      />
      {showAutoPlay && (
        <>
          <ToggleRow
            label="Auto-play on flip"
            description="Read the other side aloud when you flip a flashcard."
            isChecked={supported && ttsEnabled && autoPlayFlip}
            isDisabled={!supported || !ttsEnabled}
            onChange={setAutoPlayFlip}
          />
          <ToggleRow
            label="Auto-play answers in Learn"
            description="Read the correct answer aloud after each multiple choice or written question."
            isChecked={supported && ttsEnabled && autoPlayAnswer}
            isDisabled={!supported || !ttsEnabled}
            onChange={setAutoPlayAnswer}
          />
          <ToggleRow
            label="Auto-play on card change"
            description="Read each new card aloud in flashcards and learn."
            isChecked={supported && ttsEnabled && autoPlay}
            isDisabled={!supported || !ttsEnabled}
            onChange={setAutoPlay}
          />
        </>
      )}
      {setId && supported && ttsEnabled && (
        <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
          <LanguageSelect setId={setId} side="word" />
          <LanguageSelect setId={setId} side="definition" />
        </SimpleGrid>
      )}
    </Stack>
  );
};

interface ToggleRowProps {
  label: string;
  description: string;
  isChecked: boolean;
  isDisabled: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  isChecked,
  isDisabled,
  onChange,
}) => {
  const id = React.useId();
  const mutedColor = useColorModeValue("gray.600", "gray.400");

  return (
    <Flex gap={8}>
      <Stack spacing={1} w="full">
        <Text as="label" htmlFor={id} fontWeight={700} fontSize="lg">
          {label}
        </Text>
        <Text id={`${id}-description`} fontSize="sm" color={mutedColor}>
          {description}
        </Text>
      </Stack>
      <Switch
        id={id}
        aria-describedby={`${id}-description`}
        size="lg"
        isChecked={isChecked}
        isDisabled={isDisabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </Flex>
  );
};

const LanguageSelect: React.FC<{ setId: string; side: TermSide }> = ({
  setId,
  side,
}) => {
  const { language, override } = useTermLanguage(side, setId);
  const setLanguage = useTTSStore((s) => s.setLanguage);
  const mutedColor = useColorModeValue("gray.600", "gray.400");

  const selected = override ?? language;
  const tag = selected ? toSpeechTag(selected) : undefined;

  return (
    <FormControl>
      <FormLabel fontSize="sm" fontWeight={600}>
        {side == "word" ? "Term voice" : "Definition voice"}
      </FormLabel>
      <Select
        size="sm"
        rounded="lg"
        value={override ?? ""}
        onChange={(e) =>
          setLanguage(
            setId,
            side,
            (e.target.value || undefined) as Language | undefined,
          )
        }
      >
        <option value="">
          Auto{language ? ` (${languageName(language)})` : ""}
        </option>
        {speakableLanguages.map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </Select>
      {selected && tag && !ttsEngine.hasVoice(tag) && (
        <Text fontSize="xs" color={mutedColor} mt="1">
          No {languageName(selected)} voice was found on this device.
        </Text>
      )}
    </FormControl>
  );
};
