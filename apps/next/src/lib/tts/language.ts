import type { Language } from "@quenti/core/language";

/** Study set "languages" that no voice can speak */
export const UNSPEAKABLE_LANGUAGES: Language[] = [
  "ase",
  "chem",
  "ipa",
  "math",
  "photo",
  "unknown",
];

/** Codes that need a region to pick the usual accent, or that aren't BCP-47 */
const SPEECH_TAGS: Partial<Record<Language, string>> = {
  ar: "ar-SA",
  de: "de-DE",
  en: "en-US",
  es: "es-ES",
  fil: "fil-PH",
  fr: "fr-FR",
  it: "it-IT",
  iw: "he-IL",
  ja: "ja-JP",
  ja_ka: "ja-JP",
  ja_ro: "ja-JP",
  kin: "rw-RW",
  ko: "ko-KR",
  nl: "nl-NL",
  no: "nb-NO",
  pt: "pt-BR",
  ru: "ru-RU",
  tl: "fil-PH",
  zh_cn: "zh-CN",
  zh_pi: "zh-CN",
  zh_tw: "zh-TW",
};

/** Different codes that browsers use for the same language */
const BASE_ALIASES: Record<string, string> = {
  cmn: "zh",
  in: "id",
  iw: "he",
  no: "nb",
  tl: "fil",
};

/** "zh_CN" -> "zh-cn" (Android reports underscores) */
export const normalizeTag = (tag: string) =>
  tag.replace(/_/g, "-").toLowerCase();

export const baseLanguage = (tag: string) => {
  const base = normalizeTag(tag).split("-")[0]!;
  return BASE_ALIASES[base] ?? base;
};

export const toSpeechTag = (language: Language): string | undefined => {
  if (UNSPEAKABLE_LANGUAGES.includes(language)) return undefined;
  return SPEECH_TAGS[language] ?? String(language);
};

const SCRIPTS: { pattern: RegExp; fallback: string; languages: string[] }[] = [
  {
    pattern: /\p{Script=Hangul}/gu,
    fallback: "ko-KR",
    languages: ["ko"],
  },
  {
    pattern: /\p{Script=Han}/gu,
    fallback: "zh-CN",
    languages: ["zh", "yue", "ja", "ko"],
  },
  {
    pattern: /\p{Script=Cyrillic}/gu,
    fallback: "ru-RU",
    languages: "ru uk be bg sr mk kk ky tg mn tt tyv bs uz az".split(" "),
  },
  {
    pattern: /\p{Script=Arabic}/gu,
    fallback: "ar-SA",
    languages: "ar fa ur ps sd ug ku pa ms ha".split(" "),
  },
  {
    pattern: /\p{Script=Hebrew}/gu,
    fallback: "he-IL",
    languages: ["he", "yi"],
  },
  { pattern: /\p{Script=Greek}/gu, fallback: "el-GR", languages: ["el"] },
  { pattern: /\p{Script=Thai}/gu, fallback: "th-TH", languages: ["th", "pi"] },
  {
    pattern: /\p{Script=Devanagari}/gu,
    fallback: "hi-IN",
    languages: "hi mr ne sa pi bh sd".split(" "),
  },
];

const count = (text: string, pattern: RegExp) =>
  text.match(pattern)?.length ?? 0;

/**
 * Picks the BCP-47 tag to read `text` with. Sets default to English when the
 * author never chose a language, so if the text is mostly in a script that the
 * language isn't written in (e.g. "你好" in "English"), trust the script.
 */
export const resolveSpeechTag = (
  text: string,
  language?: Language,
): string | undefined => {
  const tag = language ? toSpeechTag(language) : undefined;
  const base = tag ? baseLanguage(tag) : undefined;
  const letters = count(text, /\p{L}/gu);

  // Japanese mixes kana with Han characters, so any kana settles it
  const kana = count(text, /[\p{Script=Hiragana}\p{Script=Katakana}]/gu);
  if (kana && kana + count(text, /\p{Script=Han}/gu) > letters / 2)
    return "ja-JP";

  const script = SCRIPTS.find((s) => count(text, s.pattern) > letters / 2);
  if (!script || (base && script.languages.includes(base))) return tag;
  return script.fallback;
};
