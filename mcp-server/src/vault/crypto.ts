import crypto from "node:crypto";
import { env } from "../config/env.js";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96-bit NIST recommended IV for GCM

/**
 * Parse a 32-byte key from either a 64-char hex string or a 32-byte base64 string.
 */
export function parseEncryptionKey(rawKey: string = env.vaultEncryptionKey): Buffer {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    throw new Error("VAULT_ENCRYPTION_KEY is not configured");
  }

  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }

  const base64Buf = Buffer.from(trimmed, "base64");
  if (base64Buf.length === 32) {
    return base64Buf;
  }

  throw new Error(
    "VAULT_ENCRYPTION_KEY must be a 64-character hex string or a base64-encoded 32-byte key"
  );
}

/**
 * Encrypt plaintext using AES-256-GCM.
 * Returns `iv:authTag:ciphertext` (base64-encoded segments).
 */
export function encryptToken(plaintext: string, rawKey?: string): string {
  const key = parseEncryptionKey(rawKey);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Decrypt an `iv:authTag:ciphertext` payload produced by `encryptToken`.
 */
export function decryptToken(payload: string, rawKey?: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted vault payload format");
  }

  const [ivB64, tagB64, dataB64] = parts;
  const key = parseEncryptionKey(rawKey);
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(dataB64, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}
