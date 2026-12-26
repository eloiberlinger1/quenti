import { TTSSettings } from "../../components/tts/tts-settings";
import { SectionWrapper } from "./section-wrapper";

export const TextToSpeech = () => {
  return (
    <SectionWrapper
      heading="Text-to-speech"
      description="Listen to terms and definitions. Saved to this device."
    >
      <TTSSettings />
    </SectionWrapper>
  );
};
