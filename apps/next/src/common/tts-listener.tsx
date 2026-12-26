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
    return () => window.removeEventListener("pagehide", stop);
  }, []);

  return <></>;
};
