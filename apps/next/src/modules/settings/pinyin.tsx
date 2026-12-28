import { PinyinSettings } from "../../components/pinyin/pinyin-settings";
import { SectionWrapper } from "./section-wrapper";

export const PinyinSection = () => {
  return (
    <SectionWrapper
      heading="Pinyin"
      description="Learn the pronunciation of Chinese characters."
    >
      <PinyinSettings />
    </SectionWrapper>
  );
};
