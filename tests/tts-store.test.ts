import { ttsEngine } from "../apps/next/src/lib/tts";
import type { TTSRequest } from "../apps/next/src/lib/tts/types";
import {
  ANSWER_SPEAKER,
  useTTSStore,
} from "../apps/next/src/stores/use-tts-store";

jest.mock("../apps/next/src/lib/tts", () => ({
  ttsEngine: { speak: jest.fn(), cancel: jest.fn() },
}));

const speakMock = ttsEngine.speak as jest.Mock<void, [TTSRequest, () => void]>;
const spoken = () => speakMock.mock.calls.map(([request]) => request.text);
const finishLast = () => speakMock.mock.calls.at(-1)![1]();

describe("reading answers aloud", () => {
  const { speak, stop } = useTTSStore.getState();

  beforeEach(() => {
    stop();
    jest.clearAllMocks();
    useTTSStore.setState({ supported: true, ttsEnabled: true });
  });

  test("is on by default", () => {
    expect(useTTSStore.getState().autoPlayAnswer).toBe(true);
  });

  test("isn't cut off by the next question, which waits for it", () => {
    speak(ANSWER_SPEAKER, "l'eau");
    speak("card", "the dog", "en-US", true);
    stop("previous-card");
    expect(spoken()).toEqual(["l'eau"]);
    expect(ttsEngine.cancel).not.toHaveBeenCalled();

    finishLast();
    expect(spoken()).toEqual(["l'eau", "the dog"]);
    expect(useTTSStore.getState().playingId).toBe("card");
  });

  test("forgets a waiting question that is gone or was answered", () => {
    speak(ANSWER_SPEAKER, "l'eau");
    speak("card", "the dog", undefined, true);
    stop("card");
    finishLast();
    expect(spoken()).toEqual(["l'eau"]);

    speak(ANSWER_SPEAKER, "l'eau");
    speak("card", "the dog", undefined, true);
    speak(ANSWER_SPEAKER, "le chien");
    finishLast();
    expect(spoken()).toEqual(["l'eau", "l'eau", "le chien"]);
  });

  test("tapping a speaker or turning speech off doesn't wait", () => {
    speak(ANSWER_SPEAKER, "l'eau");
    speak("button", "the dog");
    expect(spoken()).toEqual(["l'eau", "the dog"]);

    speak(ANSWER_SPEAKER, "l'eau");
    speak("card", "the cat", undefined, true);
    useTTSStore.getState().setTTSEnabled(false);
    expect(ttsEngine.cancel).toHaveBeenCalled();
    expect(useTTSStore.getState().playingId).toBeNull();
    expect(spoken()).not.toContain("the cat");
  });
});
