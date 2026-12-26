import type { TTSEngine, TTSRequest } from "./types";
import { pickVoice } from "./voices";

const VOICES_TIMEOUT = 1000;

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

    this.withVoices((voices) => {
      if (id !== this.request) return;

      const { text, lang, rate = 1, pitch = 1 } = request;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = pitch;

      if (lang) {
        const voice = pickVoice(voices, lang);
        // Without a match, the browser picks its own fallback from `lang`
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
      window.speechSynthesis.speak(utterance);
    });
  }

  cancel() {
    this.request++;
    this.utterance = null;
    if (!this.isSupported()) return;

    const { speaking, pending } = window.speechSynthesis;
    if (speaking || pending) window.speechSynthesis.cancel();
  }

  /**
   * Chrome loads voices asynchronously. Runs synchronously when they're ready,
   * since iOS only allows speech directly inside of a user gesture.
   */
  private withVoices(callback: (voices: SpeechSynthesisVoice[]) => void) {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    if (voices.length) return callback(voices);

    let done = false;
    const ready = () => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      // Older versions of Safari don't implement EventTarget here
      synth.removeEventListener?.("voiceschanged", ready);
      callback(synth.getVoices());
    };
    const timeout = setTimeout(ready, VOICES_TIMEOUT);
    synth.addEventListener?.("voiceschanged", ready);
  }
}
