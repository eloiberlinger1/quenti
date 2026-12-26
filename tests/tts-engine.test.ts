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

/** Follows WebKit before version 27, where a cancellation lands late */
const mockLateCancel = (delay: number) => {
  interface Utterance {
    text: string;
    onstart?: () => void;
    onend?: () => void;
  }
  const heard: string[] = [];
  let queue: Utterance[] = [];

  const next = () => {
    const utterance = queue[0];
    if (!utterance) return;
    setTimeout(() => {
      if (queue[0] !== utterance) return;
      utterance.onstart?.();
      if (utterance.text) heard.push(utterance.text);
      setTimeout(() => end(utterance), utterance.text ? 2000 : 0);
    }, 20);
  };
  const end = (utterance?: Utterance) => {
    if (!utterance || queue[0] !== utterance) return;
    queue.shift();
    utterance.onend?.();
    next();
  };
  const synth = {
    get speaking() {
      return queue.length > 0;
    },
    get pending() {
      return queue.length > 1;
    },
    getVoices: () => [],
    speak(utterance: Utterance) {
      queue.push(utterance);
      if (queue.length === 1) next();
    },
    cancel() {
      const wasSpeaking = queue.length > 0;
      queue = [];
      if (wasSpeaking) setTimeout(() => end(queue[0]), delay);
    },
  };
  class SpeechSynthesisUtterance {
    constructor(public text: string) {}
  }
  Object.assign(globalThis, {
    window: { speechSynthesis: synth, SpeechSynthesisUtterance },
    SpeechSynthesisUtterance,
  });
  return heard;
};

describe("speech in Safari before version 27", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("speaks right after being unlocked", () => {
    const heard = mockLateCancel(10);
    const engine = new WebSpeechEngine();
    const onEnd = jest.fn();

    engine.unlock();
    engine.speak({ text: "bonjour" }, onEnd);
    jest.advanceTimersByTime(5000);
    expect(heard).toEqual(["bonjour"]);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  // The second one lands after the engine has stopped waiting for it
  test.each([10, 110])(
    "replaces speech when cancelling takes %dms",
    (delay) => {
      const heard = mockLateCancel(delay);
      const engine = new WebSpeechEngine();
      const onFirstEnd = jest.fn();
      const onEnd = jest.fn();

      engine.speak({ text: "bonjour" }, onFirstEnd);
      jest.advanceTimersByTime(500);
      engine.cancel();
      engine.speak({ text: "au revoir" }, onEnd);
      jest.advanceTimersByTime(5000);
      expect(heard).toEqual(["bonjour", "au revoir"]);
      expect(onFirstEnd).not.toHaveBeenCalled();
      expect(onEnd).toHaveBeenCalledTimes(1);
    },
  );

  test("stays quiet if cancelled while waiting to speak", () => {
    const heard = mockLateCancel(10);
    const engine = new WebSpeechEngine();

    engine.speak({ text: "bonjour" }, jest.fn());
    jest.advanceTimersByTime(500);
    engine.speak({ text: "au revoir" }, jest.fn());
    engine.cancel();
    jest.advanceTimersByTime(5000);
    expect(heard).toEqual(["bonjour"]);
  });
});
