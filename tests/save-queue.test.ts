import {
  createSaveQueue,
  matchImportedIds,
} from "../apps/next/src/utils/save-queue";

describe("save queue", () => {
  it("runs saves in order and continues after a failure", async () => {
    const log: string[] = [];
    const pending: number[] = [];
    const enqueue = createSaveQueue((n) => pending.push(n));

    let finishImport = () => {};
    void enqueue(async () => {
      await new Promise<void>((resolve) => (finishImport = resolve));
      log.push("import");
    });
    void enqueue(() => {
      log.push("failed edit");
      return Promise.reject(new Error());
    });
    const last = enqueue(async () => {
      await Promise.resolve();
      log.push("delete");
    });

    await Promise.resolve();
    expect(log).toEqual([]);
    finishImport();
    await last;

    expect(log).toEqual(["import", "failed edit", "delete"]);
    expect(pending).toEqual([1, 2, 3, 2, 1, 0]);
  });
});

describe("matching imported cards", () => {
  it("uses the highest ranks, whatever the order of the response", () => {
    const ids = matchImportedIds(
      ["a", "b"],
      [
        { id: "server-b", rank: 3 },
        { id: "old-1", rank: 0 },
        { id: "server-a", rank: 2 },
        { id: "old-2", rank: 1 },
      ],
    );
    expect([...ids]).toEqual([
      ["a", "server-a"],
      ["b", "server-b"],
    ]);
  });

  it("matches nothing rather than the wrong cards", () => {
    expect(matchImportedIds(["a", "b"], [{ id: "x", rank: 0 }]).size).toBe(0);
    expect(matchImportedIds([], [{ id: "x", rank: 0 }]).size).toBe(0);
  });
});
