import {
  createSaveQueue,
  matchImportedIds,
} from "../apps/next/src/utils/save-queue";

describe("save queue", () => {
  it("runs saves in the order in which they were made", async () => {
    const log: string[] = [];
    const queue = createSaveQueue({
      onStart: () => log.push("start"),
      onFinish: () => log.push("finish"),
    });

    let finishImport = () => {};
    const done = queue.add(async () => {
      await new Promise<void>((resolve) => (finishImport = resolve));
      log.push("import");
    });
    void queue.add(async () => log.push("delete"));

    await Promise.resolve();
    expect(log).toEqual(["start"]);
    finishImport();
    await done;
    expect(log).toEqual(["start", "import", "delete", "finish"]);
  });

  it("keeps a failed save and the ones after it until a retry", async () => {
    const log: string[] = [];
    let online = false;
    const queue = createSaveQueue({ onError: () => log.push("error") });
    const save = (name: string) => () => {
      if (!online) return Promise.reject(new Error("offline"));
      log.push(name);
      return Promise.resolve();
    };

    await queue.add(save("first"));
    await queue.add(save("second"));
    expect(log).toEqual(["error", "error"]);

    online = true;
    await queue.retry();
    await queue.retry();
    expect(log).toEqual(["error", "error", "first", "second"]);
  });

  it("skips saves that can never work", async () => {
    const log: string[] = [];
    const queue = createSaveQueue({
      onError: () => log.push("error"),
      canRetry: () => false,
    });

    await queue.add(() => Promise.reject(new Error("not found")));
    await queue.add(async () => log.push("next"));
    expect(log).toEqual(["error", "next"]);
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
