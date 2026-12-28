interface SaveQueueOptions {
  onStart?: () => void;
  onFinish?: () => void;
  onError?: (error: unknown) => void;
  /** Whether trying the same save again could work */
  canRetry?: (error: unknown) => boolean;
}

/**
 * Runs saves one after the other, in the order in which they were made. A save
 * that can be retried stays first in line, and runs again with the next save or
 * when calling `retry`.
 */
export const createSaveQueue = ({
  onStart,
  onFinish,
  onError,
  canRetry = () => true,
}: SaveQueueOptions = {}) => {
  const saves: (() => Promise<unknown>)[] = [];
  let running = false;

  const retry = async () => {
    if (running || !saves.length) return;
    running = true;
    onStart?.();

    while (saves.length) {
      try {
        await saves[0]!();
      } catch (error) {
        onError?.(error);
        if (canRetry(error)) break;
      }
      saves.shift();
    }

    running = false;
    onFinish?.();
  };

  const add = (save: () => Promise<unknown>) => {
    saves.push(save);
    return retry();
  };

  return { add, retry };
};

/**
 * Finds the server ids of cards that were just imported. The server puts them
 * after all other cards, so they always have the highest ranks.
 */
export const matchImportedIds = (
  clientKeys: string[],
  serverTerms: { id: string; rank: number }[],
): Map<string, string> => {
  const imported = [...serverTerms]
    .sort((a, b) => a.rank - b.rank)
    .slice(-clientKeys.length);
  if (!clientKeys.length || imported.length != clientKeys.length)
    return new Map();

  return new Map(clientKeys.map((key, i) => [key, imported[i]!.id]));
};
