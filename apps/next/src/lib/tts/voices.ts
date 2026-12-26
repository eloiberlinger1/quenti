import { baseLanguage, normalizeTag } from "./language";

type Voice = Pick<SpeechSynthesisVoice, "name" | "lang" | "default">;

const HIGH_QUALITY = /natural|neural|premium|enhanced|siri|google/i;
/** Joke and robotic voices that macOS and iOS list alongside the real ones */
const NOVELTY =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph|eddy|flo|grandma|grandpa|jacques|reed|rocko|sandy|shelley)\b/i;

const score = (voice: Voice, tag: string) => {
  let total = 0;
  if (normalizeTag(voice.lang) === normalizeTag(tag)) total += 100;
  if (HIGH_QUALITY.test(voice.name)) total += 20;
  if (voice.default) total += 10;
  if (NOVELTY.test(voice.name)) total -= 200;
  return total;
};

/** Best voice for the exact region, else any voice for the same language */
export const pickVoice = <T extends Voice>(
  voices: T[],
  tag: string,
): T | undefined => {
  let best: T | undefined;
  for (const voice of voices) {
    if (baseLanguage(voice.lang) !== baseLanguage(tag)) continue;
    if (!best || score(voice, tag) > score(best, tag)) best = voice;
  }
  return best;
};
