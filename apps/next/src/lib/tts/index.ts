import type { TTSEngine } from "./types";
import { WebSpeechEngine } from "./web-speech-engine";

/** Replace this to change the speech backend for the entire app */
export const ttsEngine: TTSEngine = new WebSpeechEngine();

/** Slightly slower than conversational speech, for clearer pronunciation */
export const TTS_RATE = 0.9;
export const TTS_PITCH = 1;
