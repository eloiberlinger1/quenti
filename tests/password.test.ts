import {
  generatePassword,
  hashPassword,
  verifyPassword,
} from "../packages/auth/password";

describe("passwords", () => {
  test("verifies only the right password", async () => {
    const hash = await hashPassword("correct horse");
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("Correct horse", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
  });

  test("salts hashes", async () => {
    expect(await hashPassword("a")).not.toBe(await hashPassword("a"));
  });

  test("rejects missing or malformed hashes", async () => {
    expect(await verifyPassword("a", undefined)).toBe(false);
    expect(await verifyPassword("", "")).toBe(false);
    expect(await verifyPassword("a", "scrypt$1$1$1")).toBe(false);
  });

  test("generates long, unique passwords", () => {
    expect(generatePassword()).toMatch(/^[a-zA-Z0-9]{24}$/);
    expect(generatePassword()).not.toBe(generatePassword());
  });
});
