import type { Language } from "@quenti/core/language";

const HAN = /\p{Script=Han}+/gu;
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
/** Other languages that are written with Han characters */
const NOT_MANDARIN: Language[] = ["ja", "ja_ka", "ja_ro", "ko"];

/**
 * Common words that pinyin-pro gets wrong, mostly by missing a neutral tone.
 * Only used for the whole text, since "学生" isn't a word in "大学生活".
 */
const CORRECTIONS: Record<string, string> = {
  东西: "dōng xi",
  事情: "shì qing",
  倒水: "dào shuǐ",
  先生: "xiān sheng",
  关系: "guān xi",
  名字: "míng zi",
  告诉: "gào su",
  地方: "dì fang",
  学生: "xué sheng",
  客气: "kè qi",
  干嘛: "gàn má",
  意思: "yì si",
  打算: "dǎ suan",
  早上: "zǎo shang",
  时候: "shí hou",
  明白: "míng bai",
  晚上: "wǎn shang",
  月亮: "yuè liang",
  有空: "yǒu kòng",
  没关系: "méi guān xi",
  消息: "xiāo xi",
  清楚: "qīng chu",
  眼睛: "yǎn jing",
  窗户: "chuāng hu",
  舒服: "shū fu",
  谢谢: "xiè xie",
  还钱: "huán qián",
  還是: "hái shì",
  麻烦: "má fan",
};

/**
 * Whether `text` has Chinese characters to read in Mandarin. The language isn't
 * required to be Chinese, since sets default to English.
 */
export const hasMandarin = (text: string, language?: Language) =>
  text.search(HAN) >= 0 &&
  !KANA.test(text) &&
  !(language && NOT_MANDARIN.includes(language));

type Convert = (text: string) => string;

let convert: Convert | undefined;
let loading: Promise<Convert> | undefined;

/** The converter if it was loaded already, to not flicker on every card */
export const getPinyin = () => convert;

/** The dictionary is large, so it's only loaded for sets that need it */
export const loadPinyin = () =>
  (loading ??= import("pinyin-pro").then(
    ({ pinyin }) =>
      (convert = (text) =>
        // Leaves out everything that isn't Chinese
        (text.match(HAN) ?? [])
          .map(
            (run) =>
              CORRECTIONS[run] ??
              // Tones as in a dictionary, "yī diǎn" instead of "yì diǎn"
              pinyin(run, { toneSandhi: false }),
          )
          .join(" ")),
    (e) => {
      // Try again with the next card
      loading = undefined;
      throw e;
    },
  ));
