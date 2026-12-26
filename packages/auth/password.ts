import { randomBytes, randomInt, scrypt, timingSafeEqual } from "crypto";

const COST = { N: 2 ** 16, r: 8, p: 1 };
const KEY_LENGTH = 64;

// Without characters that are easily confused, like 0/O and 1/l/I
const ALPHABET = "23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";

const derive = (password: string, salt: Buffer, { N, r, p }: typeof COST) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password.normalize("NFKC"),
      salt,
      KEY_LENGTH,
      { N, r, p, maxmem: 256 * N * r },
      (error, key) => (error ? reject(error) : resolve(key)),
    ),
  );

/** Returns the salted hash, along with its parameters */
export const hashPassword = async (password: string) => {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return [
    "scrypt",
    COST.N,
    COST.r,
    COST.p,
    salt.toString("base64"),
    key.toString("base64"),
  ].join("$");
};

/**
 * Without a hash, this takes just as long before returning false, so as not to
 * reveal whether a user exists.
 */
export const verifyPassword = async (password: string, hash?: string) => {
  const [algorithm, N, r, p, salt, key] = hash?.split("$") ?? [];
  if (algorithm !== "scrypt" || !salt || !key) {
    await derive(password, Buffer.alloc(16), COST);
    return false;
  }

  const expected = Buffer.from(key, "base64");
  const actual = await derive(password, Buffer.from(salt, "base64"), {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

export const generatePassword = (length = 24) =>
  Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
