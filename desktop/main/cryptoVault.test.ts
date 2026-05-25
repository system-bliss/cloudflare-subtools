import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "./cryptoVault";

describe("crypto vault", () => {
  it("encrypts and decrypts the API token with a master password", async () => {
    const encrypted = await encryptSecret("api-token-1", "master-password");

    expect(encrypted).toMatchObject({
      version: 1,
      algorithm: "aes-256-gcm",
      kdf: "pbkdf2-sha256"
    });
    expect(encrypted.ciphertext).not.toContain("api-token-1");
    await expect(decryptSecret(encrypted, "master-password")).resolves.toBe("api-token-1");
  });

  it("rejects an incorrect master password", async () => {
    const encrypted = await encryptSecret("api-token-1", "master-password");

    await expect(decryptSecret(encrypted, "wrong-password")).rejects.toThrow("Unable to decrypt secret");
  });
});
