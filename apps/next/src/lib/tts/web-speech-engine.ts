import type { TTSEngine, TTSRequest } from "./types";
import { pickVoice } from "./voices";

/** How long to wait before concluding that the browser ignored a request */
const START_TIMEOUT = 1000;
/**
 * Before version 27, Safari finishes cancelling in the background, and ends
 * whichever utterance is current by then, even one that was queued afterwards.
 */
const CANCEL_DELAY = 100;
const MAX_RETRIES = 2;

/** Reads text with the voices built into the browser or OS */
export class WebSpeechEngine implements TTSEngine {
  /** Identifies the latest request, so that events from older ones are ignored */
  private request = 0;
  /** Chrome can garbage collect an utterance mid-speech, dropping its events */
  private utterance: SpeechSynthesisUtterance | null = null;
  /** The silent utterance from `unlock`, until it ends */
  private silence: SpeechSynthesisUtterance | null = null;
  /** When it's safe to speak again after cancelling */
  private readyAt = 0;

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
    this.start(request, this.request, onEnd, MAX_RETRIES);
  }

  private start(
    request: TTSRequest,
    id: number,
    onEnd: () => void,
    retries: number,
  ) {
    // Only ever waits if something was cancelled, meaning that speech has
    // already been allowed. Otherwise this has to run directly inside of the
    // tap, or iOS ignores it.
    const wait = this.readyAt - Date.now();
    if (wait > 0) {
      setTimeout(() => {
        if (id === this.request) this.start(request, id, onEnd, retries);
      }, wait);
      return;
    }

    const { text, lang, rate = 1, pitch = 1 } = request;
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = pitch;

    if (lang) {
      // Never wait for voices to load, for the same reason. Without a match,
      // the browser picks its own voice from `lang`.
      const voice = pickVoice(synth.getVoices(), lang);
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang ?? lang;
    }

    let started = false;
    const isCurrent = () => id === this.request && this.utterance === utterance;

    const finish = () => {
      if (!isCurrent()) return;
      this.request++;
      this.utterance = null;
      onEnd();
    };
    const retry = () => {
      if (!isCurrent()) return;
      if (!retries) return finish();
      // The OS may still have it queued, which would make it play twice
      this.utterance = null;
      this.cancelSynth();
      this.start(request, id, onEnd, retries - 1);
    };

    utterance.onstart = () => (started = true);
    // Ending without having started means that a late cancellation hit it
    utterance.onend = () => (started ? finish() : retry());
    utterance.onerror = (e) => {
      const cancelled = e.error === "canceled" || e.error === "interrupted";
      if (cancelled && !started) retry();
      else finish();
    };

    const queuedBehindSilence = !!this.silence;
    this.utterance = utterance;
    synth.speak(utterance);

    setTimeout(() => {
      if (started) return;
      // Safari drops speech that it doesn't allow without firing any event
      if (!synth.speaking && !synth.pending) finish();
      else if (queuedBehindSilence) retry();
    }, START_TIMEOUT);
  }

  unlock() {
    if (!this.isSupported()) return;

    const synth = window.speechSynthesis;
    // Already allowed, and this would delay what comes next
    if (synth.speaking || synth.pending) return;

    // Left to end by itself, since cancelling could take down the speech that
    // this same tap is about to start
    const silence = new SpeechSynthesisUtterance("");
    silence.volume = 0;
    const clear = () => {
      if (this.silence === silence) this.silence = null;
    };
    silence.onend = clear;
    silence.onerror = clear;
    this.silence = silence;
    synth.speak(silence);
  }

  cancel() {
    this.request++;
    const wasSpeaking = !!this.utterance;
    this.utterance = null;
    if (!this.isSupported()) return;

    // New speech can queue up behind the silence
    if (this.silence && !wasSpeaking) return;
    const { speaking, pending } = window.speechSynthesis;
    if (speaking || pending) this.cancelSynth();
  }

  private cancelSynth() {
    this.silence = null;
    this.readyAt = Date.now() + CANCEL_DELAY;
    window.speechSynthesis.cancel();
  }
}
