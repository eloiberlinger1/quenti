import { hasMandarin, loadPinyin } from "../apps/next/src/lib/pinyin";

describe("pinyin", () => {
  test("only detects Mandarin", () => {
    expect(hasMandarin("经常", "zh_cn")).toBe(true);
    // Sets default to English
    expect(hasMandarin("经常", "en")).toBe(true);
    expect(hasMandarin("经常")).toBe(true);
    expect(hasMandarin("truc / 东西", "fr")).toBe(true);
    expect(hasMandarin("souvent", "zh_cn")).toBe(false);
    expect(hasMandarin("", "zh_cn")).toBe(false);
    expect(hasMandarin("学校", "ja")).toBe(false);
    expect(hasMandarin("食べる")).toBe(false);
  });

  test.each([
    ["经常", "jīng cháng"],
    ["一点", "yī diǎn"],
    ["还是", "hái shì"],
    ["银行", "yín háng"],
    ["干嘛", "gàn má"],
    ["东西", "dōng xi"],
    ["大学生活", "dà xué shēng huó"],
    ["你好，我叫 Eloi。", "nǐ hǎo wǒ jiào"],
    ["truc / 东西", "dōng xi"],
  ])("converts %s", async (text, expected) => {
    expect((await loadPinyin())(text)).toBe(expected);
  });
});
