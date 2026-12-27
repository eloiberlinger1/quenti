/** Runs saves one after the other, in the order in which they were made */
export const createSaveQueue = (
  onPendingChange?: (pending: number) => void,
) => {
  let last: Promise<unknown> = Promise.resolve();
  let pending = 0;

  return (save: () => Promise<unknown>) => {
    onPendingChange?.(++pending);

    last = last
      .then(save)
      // A failed save must not block the next ones
      .catch(() => undefined)
      .then(() => onPendingChange?.(--pending));
    return last;
  };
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
