import { WebSpeechEngine } from "../apps/next/src/lib/tts/web-speech-engine";

interface FakeUtterance {
  text: string;
  lang?: string;
  onend?: () => void;
}

/** Follows WebKit on iOS: speech is silently dropped until used inside a tap */
const mockSafari = () => {
  const state = { inTap: false, allowed: false, spoken: [] as FakeUtterance[] };
  const synth = {
    speaking: false,
    pending: false,
    getVoices: () => [],
    speak(utterance: FakeUtterance) {
      if (state.inTap) state.allowed = true;
      if (!state.allowed) return;
      synth.speaking = true;
      state.spoken.push(utterance);
    },
    cancel() {
      synth.speaking = false;
    },
  };
  class SpeechSynthesisUtterance {
    constructor(public text: string) {}
  }
  Object.assign(globalThis, {
    window: { speechSynthesis: synth, SpeechSynthesisUtterance },
    SpeechSynthesisUtterance,
  });

  const tap = (callback: () => void) => {
    state.inTap = true;
    callback();
    state.inTap = false;
  };
  const words = () => state.spoken.map((u) => u.text).filter(Boolean);
  return { state, tap, words };
};

describe("speech on iOS", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("speaks inside of the tap, even if no voices are listed", () => {
    const { state, tap, words } = mockSafari();
    const engine = new WebSpeechEngine();

    tap(() => engine.speak({ text: "bonjour", lang: "fr-FR" }, jest.fn()));
    expect(words()).toEqual(["bonjour"]);
    expect(state.spoken[0]?.lang).toBe("fr-FR");
  });

  test("ends when the browser ignores the request", () => {
    const { words } = mockSafari();
    const onEnd = jest.fn();

    new WebSpeechEngine().speak({ text: "bonjour" }, onEnd);
    expect(words()).toEqual([]);
    jest.runAllTimers();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  test("can auto-play after being unlocked by a tap", () => {
    const { tap, words } = mockSafari();
    const engine = new WebSpeechEngine();
    const onEnd = jest.fn();

    tap(() => engine.unlock());
    engine.speak({ text: "bonjour" }, onEnd);
    expect(words()).toEqual(["bonjour"]);
    jest.runAllTimers();
    expect(onEnd).not.toHaveBeenCalled();
  });

  test("unlocking doesn't interrupt speech", () => {
    const { tap, words } = mockSafari();
    const engine = new WebSpeechEngine();

    tap(() => {
      engine.speak({ text: "bonjour" }, jest.fn());
      engine.unlock();
    });
    expect(words()).toEqual(["bonjour"]);
    expect(window.speechSynthesis.speaking).toBe(true);
  });
});
