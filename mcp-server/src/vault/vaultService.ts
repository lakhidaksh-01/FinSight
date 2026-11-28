import crypto from "node:crypto";
import { VaultSession, type SessionType } from "./vaultModel.js";
import { decryptToken, encryptToken } from "./crypto.js";

export interface CreateVaultSessionInput {
  sessionType: SessionType;
  userId?: string;
  chatJti?: string;
  finSightJwt: string;
  expiresAt: Date;
}

/**
 * Store a FinSight JWT encrypted with AES-256-GCM in the MongoDB vault.
 * Returns the generated opaque sessionId.
 */
export async function createVaultSession(
  input: CreateVaultSessionInput
): Promise<string> {
  const sessionId = crypto.randomUUID();
  const encryptedJwt = encryptToken(input.finSightJwt);

  await VaultSession.create({
    sessionId,
    sessionType: input.sessionType,
    userId: input.userId,
    chatJti: input.chatJti,
    encryptedJwt,
    expiresAt: input.expiresAt,
  });

  return sessionId;
}

/**
 * Retrieve and decrypt the FinSight JWT for an active vault session.
 * Returns null if the session does not exist or has expired.
 */
export async function getDecryptedJwt(sessionId: string): Promise<string | null> {
  const doc = await VaultSession.findOne({ sessionId }).lean();
  if (!doc) {
    return null;
  }

  if (doc.expiresAt && new Date(doc.expiresAt).getTime() <= Date.now()) {
    await VaultSession.deleteOne({ sessionId });
    return null;
  }

  return decryptToken(doc.encryptedJwt);
}

/**
 * Extend the expiration of an existing vault session (e.g., on token refresh).
 * Returns true if the session was found and updated.
 */
export async function touchVaultSession(
  sessionId: string,
  newExpiresAt: Date,
  chatJti?: string
): Promise<boolean> {
  const update: Record<string, unknown> = { expiresAt: newExpiresAt };
  if (chatJti !== undefined) {
    update.chatJti = chatJti;
  }

  const result = await VaultSession.updateOne(
    { sessionId },
    { $set: update }
  );
  return result.matchedCount > 0;
}

/**
 * Delete a vault session immediately (on logout, revocation, or upstream 401).
 */
export async function deleteVaultSession(sessionId: string): Promise<void> {
  await VaultSession.deleteOne({ sessionId });
}
