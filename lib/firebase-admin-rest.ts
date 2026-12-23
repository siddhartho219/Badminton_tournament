import { createSign } from "node:crypto";

export interface ServiceAccountCreds {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

function base64url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

/**
 * Parse FIREBASE_SERVICE_ACCOUNT_JSON from the environment.
 * Returns null if unset or malformed (never throws raw secret content).
 */
export function parseServiceAccountEnv(raw: string | undefined): ServiceAccountCreds | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const projectId = typeof parsed.project_id === "string" ? parsed.project_id.trim() : "";
    const clientEmail = typeof parsed.client_email === "string" ? parsed.client_email.trim() : "";
    const privateKeyRaw = typeof parsed.private_key === "string" ? parsed.private_key : "";
    const privateKey = privateKeyRaw.replace(/\\n/g, "\n").trim();
    if (!projectId || !clientEmail || !privateKey.includes("PRIVATE KEY")) {
      return null;
    }
    return { projectId, clientEmail, privateKey };
  } catch {
    return null;
  }
}

/**
 * Exchange a signed service-account JWT for a short-lived Google OAuth2 access token
 * scoped to Cloud Firestore (zero firebase-admin dependency).
 */
export async function fetchFirestoreAccessToken(creds: ServiceAccountCreds): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64url(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );

  const unsigned = `${header}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = base64url(signer.sign(creds.privateKey));

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`OAuth token exchange failed (${res.status})`);
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("OAuth token response missing access_token");
  }
  return data.access_token;
}
