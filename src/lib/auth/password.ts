import "server-only";
import { randomInt } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";

// Argon2id parameters (OWASP 2024 recommendation: m=19 MiB, t=2, p=1).
const OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1, outputLen: 32 } as const;

export async function hashPassword(password: string): Promise<string> {
  // algorithm 2 = Argon2id
  return hash(password, { ...OPTIONS, algorithm: 2 });
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/** Constant-ish work for unknown accounts to reduce user-enumeration timing signals. */
let dummyHash: Promise<string> | null = null;
export async function burnPasswordCheck(password: string): Promise<void> {
  dummyHash ??= hashPassword("timing-equaliser-not-a-real-password");
  await verifyPassword(await dummyHash, password);
}

/**
 * A random password for accounts created from the command line, printed once.
 * 24 characters from an unambiguous alphabet (~120 bits), grouped for reading
 * aloud, always with a letter and a digit so it meets the password rules.
 */
export function generatePassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (;;) {
    const chars = Array.from({ length: 24 }, () => alphabet[randomInt(alphabet.length)]).join("");
    if (/[A-Za-z]/.test(chars) && /\d/.test(chars)) return chars.match(/.{6}/g)!.join("-");
  }
}
