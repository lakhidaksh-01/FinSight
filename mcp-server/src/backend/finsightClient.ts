import { env } from "../config/env.js";
import { deleteVaultSession, getDecryptedJwt } from "../vault/vaultService.js";

export interface BackendApiResponse {
  success: boolean;
  data?: unknown;
  message?: string;
  pagination?: unknown;
  errors?: unknown;
}

export class FinSightAuthError extends Error {
  readonly statusCode = 401;

  constructor(message = "Authentication required or session expired") {
    super(message);
    this.name = "FinSightAuthError";
  }
}

export class FinSightApiError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "FinSightApiError";
    this.statusCode = statusCode;
  }
}

/**
 * Call backend-v1 directly with an explicit FinSight JWT.
 */
export async function callBackend(
  path: string,
  finSightJwt: string,
  init: RequestInit = {}
): Promise<BackendApiResponse> {
  const url = `${env.finsightApiUrl}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
      Authorization: `Bearer ${finSightJwt}`,
    },
  });

  let body: BackendApiResponse;
  try {
    body = (await res.json()) as BackendApiResponse;
  } catch {
    if (res.status === 401) {
      throw new FinSightAuthError("FinSight session expired. Please re-authenticate.");
    }
    throw new FinSightApiError(
      res.status,
      `Non-JSON response from backend (HTTP ${res.status})`
    );
  }

  if (res.status === 401) {
    throw new FinSightAuthError(
      body.message ?? "FinSight session expired. Please re-authenticate."
    );
  }

  if (!res.ok) {
    throw new FinSightApiError(
      res.status,
      body.message ?? `FinSight API error (HTTP ${res.status})`
    );
  }

  return body;
}

/**
 * Look up and decrypt the FinSight JWT for `sessionId`, call backend-v1,
 * and automatically delete the vault session if backend-v1 returns 401.
 */
export async function executeWithSession(
  sessionId: string,
  path: string
): Promise<unknown> {
  const finSightJwt = await getDecryptedJwt(sessionId);
  if (!finSightJwt) {
    throw new FinSightAuthError("Session expired or not found. Please re-authenticate.");
  }

  try {
    const response = await callBackend(path, finSightJwt);
    return response.data;
  } catch (error) {
    if (error instanceof FinSightAuthError) {
      await deleteVaultSession(sessionId);
    }
    throw error;
  }
}
