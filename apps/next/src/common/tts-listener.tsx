import React from "react";

import { ttsEngine } from "../lib/tts";
import { useTTSStore } from "../stores/use-tts-store";

export const TTSListener = () => {
  React.useEffect(() => {
    void useTTSStore.persist?.rehydrate();
    ttsEngine.prepare();
    useTTSStore.setState({ supported: ttsEngine.isSupported() });

    // Browsers otherwise keep talking after the page is closed or reloaded
    const stop = () => useTTSStore.getState().stop();
    window.addEventListener("pagehide", stop);

    // Capture, since cards stop the propagation of clicks on their buttons
    const options = { capture: true };
    const unlock = (e: Event) => {
      // Speaker buttons unlock speech by themselves
      if ((e.target as Element | null)?.closest?.("[data-tts]")) return;
      ttsEngine.unlock();
      removeUnlock();
    };
    const removeUnlock = () => {
      document.removeEventListener("click", unlock, options);
      document.removeEventListener("keydown", unlock, options);
    };
    document.addEventListener("click", unlock, options);
    document.addEventListener("keydown", unlock, options);

    return () => {
      window.removeEventListener("pagehide", stop);
      removeUnlock();
    };
  }, []);

  return <></>;
};
