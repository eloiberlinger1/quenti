import type { TTSEngine, TTSRequest } from "./types";
import { pickVoice } from "./voices";

/** How long to wait before concluding that the browser ignored a request */
const START_TIMEOUT = 1000;

/** Reads text with the voices built into the browser or OS */
export class WebSpeechEngine implements TTSEngine {
  /** Identifies the latest request, so that events from older ones are ignored */
  private request = 0;
  /** Chrome can garbage collect an utterance mid-speech, dropping its events */
  private utterance: SpeechSynthesisUtterance | null = null;

  isSupported() {
    return (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      "SpeechSynthesisUtterance" in window
    );
  }

  prepare() {
    // The first call is what makes Chrome start loading its voices
    if (this.isSupported()) window.speechSynthesis.getVoices();
  }

  hasVoice(lang: string) {
    return (
      this.isSupported() &&
      !!pickVoice(window.speechSynthesis.getVoices(), lang)
    );
  }

  speak(request: TTSRequest, onEnd: () => void) {
    if (!this.isSupported()) return onEnd();

    this.cancel();
    const id = this.request;

    const { text, lang, rate = 1, pitch = 1 } = request;
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = pitch;

    if (lang) {
      // Never wait for voices to load: iOS ignores speech that doesn't start
      // directly inside of a tap. Without a match, the browser picks its own
      // voice from `lang`.
      const voice = pickVoice(synth.getVoices(), lang);
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang ?? lang;
    }

    const finish = () => {
      if (id !== this.request) return;
      this.request++;
      this.utterance = null;
      onEnd();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    this.utterance = utterance;
    synth.speak(utterance);

    // Safari drops speech that it doesn't allow without firing any event
    setTimeout(() => {
      if (!synth.speaking && !synth.pending) finish();
    }, START_TIMEOUT);
  }

  unlock() {
    if (!this.isSupported()) return;

    const synth = window.speechSynthesis;
    // Already allowed, and this would cut it off
    if (synth.speaking || synth.pending) return;

    const silence = new SpeechSynthesisUtterance("");
    silence.volume = 0;
    synth.speak(silence);
    synth.cancel();
  }

  cancel() {
    this.request++;
    this.utterance = null;
    if (!this.isSupported()) return;

    const { speaking, pending } = window.speechSynthesis;
    if (speaking || pending) window.speechSynthesis.cancel();
  }
}
