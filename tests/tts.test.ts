import {
  resolveSpeechTag,
  toSpeechTag,
} from "../apps/next/src/lib/tts/language";
import { pickVoice } from "../apps/next/src/lib/tts/voices";

const voice = (name: string, lang: string, isDefault = false) => ({
  name,
  lang,
  default: isDefault,
});

describe("speech languages", () => {
  test("maps study set languages to BCP-47", () => {
    expect(toSpeechTag("fr")).toBe("fr-FR");
    expect(toSpeechTag("zh_tw")).toBe("zh-TW");
    expect(toSpeechTag("iw")).toBe("he-IL");
    expect(toSpeechTag("sv")).toBe("sv");
    expect(toSpeechTag("chem")).toBeUndefined();
  });

  test("uses the set's language when the script fits", () => {
    expect(resolveSpeechTag("bonjour", "fr")).toBe("fr-FR");
    expect(resolveSpeechTag("学生", "ja")).toBe("ja-JP");
    expect(resolveSpeechTag("學生", "zh_tw")).toBe("zh-TW");
    expect(resolveSpeechTag("привіт", "uk")).toBe("uk");
  });

  test("falls back to the script when the language can't be right", () => {
    expect(resolveSpeechTag("你好", "en")).toBe("zh-CN");
    expect(resolveSpeechTag("食べる", "en")).toBe("ja-JP");
    expect(resolveSpeechTag("안녕하세요", "en")).toBe("ko-KR");
    expect(resolveSpeechTag("привет")).toBe("ru-RU");
  });

  test("ignores a few foreign characters", () => {
    expect(resolveSpeechTag("means hello, like 你好", "en")).toBe("en-US");
    expect(resolveSpeechTag("123", "en")).toBe("en-US");
    expect(resolveSpeechTag("hello")).toBeUndefined();
  });
});

describe("voice selection", () => {
  test("prefers the exact region, then the same language", () => {
    const voices = [voice("Amélie", "fr-CA"), voice("Thomas", "fr-FR")];
    expect(pickVoice(voices, "fr-FR")?.name).toBe("Thomas");
    expect(pickVoice(voices, "fr-BE")?.name).toBe("Amélie");
    expect(pickVoice(voices, "de-DE")).toBeUndefined();
  });

  test("avoids novelty voices", () => {
    const voices = [
      voice("Albert", "en-US"),
      voice("Samantha", "en-US"),
      voice("Zarvox", "en-US"),
    ];
    expect(pickVoice(voices, "en-US")?.name).toBe("Samantha");

    const french = [voice("Jacques", "fr-FR"), voice("Thomas", "fr-FR")];
    expect(pickVoice(french, "fr-FR")?.name).toBe("Thomas");
  });

  test("understands other spellings of the same tag", () => {
    expect(pickVoice([voice("a", "zh_CN")], "zh-CN")?.name).toBe("a");
    expect(pickVoice([voice("a", "no-NO")], "nb-NO")?.name).toBe("a");
  });
});
