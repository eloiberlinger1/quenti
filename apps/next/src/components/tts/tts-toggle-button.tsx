import { IconButton, type IconButtonProps, Tooltip } from "@chakra-ui/react";

import { IconVolume, IconVolumeOff } from "@tabler/icons-react";

import { useTTSStore } from "../../stores/use-tts-store";

export const TTSToggleButton: React.FC<
  Omit<IconButtonProps, "aria-label" | "icon" | "onClick">
> = (props) => {
  const supported = useTTSStore((s) => s.supported);
  const ttsEnabled = useTTSStore((s) => s.ttsEnabled);
  const setTTSEnabled = useTTSStore((s) => s.setTTSEnabled);

  if (!supported) return null;

  return (
    <Tooltip label={`Text-to-speech: ${ttsEnabled ? "on" : "off"}`}>
      <IconButton
        icon={ttsEnabled ? <IconVolume /> : <IconVolumeOff />}
        aria-label="Text-to-speech"
        aria-pressed={ttsEnabled}
        rounded="full"
        variant="ghost"
        colorScheme="gray"
        {...props}
        onClick={() => setTTSEnabled(!ttsEnabled)}
      />
    </Tooltip>
  );
};
