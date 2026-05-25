import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from "node:crypto";
import type { EncryptedSecret } from "../shared/types.js";

const ITERATIONS = 210_000;
const KEY_LENGTH = 32;
const DIGEST = "sha256";

function deriveKey(password: string, salt: Buffer, iterations: number): Buffer {
  if (!password) {
    throw new Error("Master password is required");
  }
  return pbkdf2Sync(password, salt, iterations, KEY_LENGTH, DIGEST);
}

export async function encryptSecret(secret: string, password: string): Promise<EncryptedSecret> {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = deriveKey(password, salt, ITERATIONS);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    version: 1,
    algorithm: "aes-256-gcm",
    kdf: "pbkdf2-sha256",
    iterations: ITERATIONS,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
    authTag: authTag.toString("base64")
  };
}

export async function decryptSecret(encrypted: EncryptedSecret, password: string): Promise<string> {
  try {
    if (encrypted.version !== 1 || encrypted.algorithm !== "aes-256-gcm" || encrypted.kdf !== "pbkdf2-sha256") {
      throw new Error("Unsupported encrypted secret format");
    }

    const salt = Buffer.from(encrypted.salt, "base64");
    const iv = Buffer.from(encrypted.iv, "base64");
    const key = deriveKey(password, salt, encrypted.iterations);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(Buffer.from(encrypted.authTag, "base64"));

    return Buffer.concat([
      decipher.update(Buffer.from(encrypted.ciphertext, "base64")),
      decipher.final()
    ]).toString("utf8");
  } catch (error) {
    if (error instanceof Error && error.message === "Master password is required") {
      throw error;
    }
    throw new Error("Unable to decrypt secret");
  }
}
