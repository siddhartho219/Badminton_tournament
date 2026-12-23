import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendNotification, setVapidDetails } from "web-push";
import {
  MATCH_ID_RE,
  buildNotificationPayload,
  isPushMilestone,
  isSafePushEndpoint,
  type NotifyRequestBody,
} from "@/lib/push";
import type { Side } from "@/lib/types";

export const runtime = "nodejs";

interface FirestoreDoc {
  name: string;
  fields?: {
    endpoint?: { stringValue?: string };
    keys?: {
      mapValue?: {
        fields?: {
          p256dh?: { stringValue?: string };
          auth?: { stringValue?: string };
        };
      };
    };
  };
}

interface StoredSub {
  docName: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

function getOrganizerAllowlist(): string[] {
  const raw = process.env.ORGANIZER_EMAILS ?? process.env.NEXT_PUBLIC_ORGANIZER_EMAILS ?? "";
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function parseBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

async function verifyOrganizerIdToken(
  idToken: string,
  apiKey: string,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const allowlist = getOrganizerAllowlist();
  if (allowlist.length === 0) {
    return { ok: false, status: 500, error: "Organizer allowlist is not configured." };
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      },
    );
    if (!res.ok) {
      return { ok: false, status: 401, error: "Invalid Firebase ID token." };
    }
    const data = (await res.json()) as {
      users?: { email?: string; emailVerified?: boolean }[];
    };
    const user = data.users?.[0];
    const email = user?.email?.toLowerCase() ?? "";
    if (!user?.emailVerified || !email || !allowlist.includes(email)) {
      return { ok: false, status: 403, error: "Forbidden: organizer account required." };
    }
    return { ok: true };
  } catch {
    return { ok: false, status: 502, error: "Could not verify Firebase ID token." };
  }
}

async function listSubscribers(projectId: string, idToken: string): Promise<StoredSub[]> {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/pushSubscribers`;
  const results: StoredSub[] = [];
  let pageToken = "";

  for (let page = 0; page < 10; page++) {
    const url = pageToken
      ? `${baseUrl}?pageSize=300&pageToken=${encodeURIComponent(pageToken)}`
      : `${baseUrl}?pageSize=300`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Firestore list failed (${res.status})`);
    }

    const data = (await res.json()) as {
      documents?: FirestoreDoc[];
      nextPageToken?: string;
    };

    for (const doc of data.documents ?? []) {
      const endpoint = doc.fields?.endpoint?.stringValue ?? "";
      const p256dh = doc.fields?.keys?.mapValue?.fields?.p256dh?.stringValue ?? "";
      const auth = doc.fields?.keys?.mapValue?.fields?.auth?.stringValue ?? "";
      if (isSafePushEndpoint(endpoint) && p256dh && auth) {
        results.push({ docName: doc.name, endpoint, keys: { p256dh, auth } });
      }
    }

    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return results;
}

async function deleteSubscriberDoc(docName: string, idToken: string): Promise<boolean> {
  if (!docName.startsWith("projects/")) return false;
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/${docName}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${idToken}` },
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

function parseSide(value: unknown): Side | null {
  return value === "a" || value === "b" ? value : null;
}

function parseBody(raw: unknown): NotifyRequestBody | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.matchId !== "string" || !MATCH_ID_RE.test(obj.matchId)) return null;
  if (!isPushMilestone(obj.milestone)) return null;
  if (typeof obj.matchNo !== "number" || !Number.isInteger(obj.matchNo) || obj.matchNo < 1) {
    return null;
  }
  if (typeof obj.scoreA !== "number" || !Number.isInteger(obj.scoreA) || obj.scoreA < 0 || obj.scoreA > 15) {
    return null;
  }
  if (typeof obj.scoreB !== "number" || !Number.isInteger(obj.scoreB) || obj.scoreB < 0 || obj.scoreB > 15) {
    return null;
  }
  if (typeof obj.teamABn !== "string" || typeof obj.teamBBn !== "string") return null;

  return {
    matchId: obj.matchId,
    matchNo: obj.matchNo,
    milestone: obj.milestone,
    teamABn: obj.teamABn.slice(0, 80),
    teamAEn: typeof obj.teamAEn === "string" ? obj.teamAEn.slice(0, 80) : "",
    teamBBn: obj.teamBBn.slice(0, 80),
    teamBEn: typeof obj.teamBEn === "string" ? obj.teamBEn.slice(0, 80) : "",
    scoreA: obj.scoreA,
    scoreB: obj.scoreB,
    leaderSide: parseSide(obj.leaderSide),
    winnerSide: parseSide(obj.winnerSide),
  };
}

export async function POST(request: Request) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "";
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "";
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY ?? "";
  const vapidSubject = process.env.VAPID_SUBJECT ?? "mailto:organizer@example.com";
  const sharedSecret = process.env.NOTIFY_SECRET ?? "";

  if (!vapidPublicKey || !vapidPrivateKey) {
    return NextResponse.json(
      { ok: false, error: "Web Push VAPID keys are not configured." },
      { status: 503 },
    );
  }

  const idToken = parseBearerToken(request);
  const headerSecret = request.headers.get("x-notify-secret") ?? "";
  const hasValidSecret = Boolean(sharedSecret && headerSecret && safeEqual(headerSecret, sharedSecret));

  if (!idToken && !hasValidSecret) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  if (idToken) {
    if (!apiKey || !projectId) {
      return NextResponse.json(
        { ok: false, error: "Firebase environment variables are not configured." },
        { status: 503 },
      );
    }
    const authResult = await verifyOrganizerIdToken(idToken, apiKey);
    if (!authResult.ok) {
      return NextResponse.json(
        { ok: false, error: authResult.error },
        { status: authResult.status },
      );
    }
  } else {
    return NextResponse.json(
      {
        ok: false,
        error: "Organizer Firebase ID token is required to read pushSubscribers from Firestore.",
      },
      { status: 400 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const body = parseBody(rawBody);
  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid notification payload." }, { status: 400 });
  }

  let subscribers: StoredSub[];
  try {
    subscribers = await listSubscribers(projectId, idToken);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to read subscribers from Firestore." },
      { status: 502 },
    );
  }

  if (subscribers.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, failed: 0, cleaned: 0 });
  }

  setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  const payloadJson = JSON.stringify(buildNotificationPayload(body));
  const seenEndpoints = new Set<string>();
  const uniqueSubs: StoredSub[] = [];
  const duplicateDocs: string[] = [];

  for (const sub of subscribers) {
    if (seenEndpoints.has(sub.endpoint)) {
      duplicateDocs.push(sub.docName);
      continue;
    }
    seenEndpoints.add(sub.endpoint);
    uniqueSubs.push(sub);
  }

  let sent = 0;
  let failed = 0;
  const expiredDocs: string[] = [...duplicateDocs];
  const BATCH_SIZE = 20;

  for (let i = 0; i < uniqueSubs.length; i += BATCH_SIZE) {
    const batch = uniqueSubs.slice(i, i + BATCH_SIZE);
    const settled = await Promise.allSettled(
      batch.map(async (sub) => {
        try {
          await sendNotification(
            { endpoint: sub.endpoint, keys: sub.keys },
            payloadJson,
            { TTL: 300 },
          );
          return { ok: true as const, expired: false, docName: sub.docName };
        } catch (err) {
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: unknown }).statusCode)
              : 0;
          const expired = statusCode === 410 || statusCode === 404;
          return { ok: false as const, expired, docName: sub.docName };
        }
      }),
    );

    for (const item of settled) {
      if (item.status === "fulfilled" && item.value.ok) {
        sent += 1;
      } else {
        failed += 1;
        if (item.status === "fulfilled" && item.value.expired) {
          expiredDocs.push(item.value.docName);
        }
      }
    }
  }

  let cleaned = 0;
  for (let i = 0; i < expiredDocs.length; i += BATCH_SIZE) {
    const batch = expiredDocs.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(batch.map((docName) => deleteSubscriberDoc(docName, idToken)));
    cleaned += results.filter(Boolean).length;
  }

  return NextResponse.json({ ok: true, sent, failed, cleaned });
}
