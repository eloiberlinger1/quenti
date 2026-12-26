export interface TTSRequest {
  text: string;
  /** BCP-47 tag, e.g. "fr-FR". Leave out to use the engine's default voice. */
  lang?: string;
  /** 1 is normal speed */
  rate?: number;
  /** 1 is normal pitch. Engines may ignore this. */
  pitch?: number;
}

/**
 * What the UI needs from a speech backend. To move to a self-hosted service
 * (e.g. Piper), implement this and swap the instance exported from `./index`.
 */
export interface TTSEngine {
  /** Must be safe to call on the server, where it returns false */
  isSupported(): boolean;
  /** Called once on page load to warm up anything that loads asynchronously */
  prepare(): void;
  /**
   * Called during the user's first interaction with the page, for browsers that
   * otherwise block speech that isn't started by a tap (i.e. auto-play on iOS)
   */
  unlock(): void;
  /** Whether there's a voice for this BCP-47 tag */
  hasVoice(lang: string): boolean;
  /**
   * Speaks the text, replacing anything already playing. `onEnd` fires once when
   * playback finishes or fails, but never after it was cancelled or replaced.
   */
  speak(request: TTSRequest, onEnd: () => void): void;
  cancel(): void;
}
