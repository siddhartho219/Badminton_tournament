import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendNotification, setVapidDetails } from "web-push";
import { fetchFirestoreAccessToken, parseServiceAccountEnv } from "@/lib/firebase-admin-rest";
import {
  buildMorningSummaryPayload,
  buildPrematchPayload,
  getDhakaDateKey,
  getMorningMatches,
  getPrematchMatches,
  isSafePushEndpoint,
  type PushPayload,
} from "@/lib/push";

export const runtime = "nodejs";

type ReminderMode = "morning" | "prematch";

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

function isAuthorized(request: Request): boolean {
  const secrets = [process.env.CRON_SECRET ?? "", process.env.NOTIFY_SECRET ?? ""].filter(Boolean);
  if (secrets.length === 0) return false;

  const candidates = [
    parseBearerToken(request) ?? "",
    (request.headers.get("x-notify-secret") ?? "").trim(),
  ].filter(Boolean);

  for (const candidate of candidates) {
    for (const secret of secrets) {
      if (safeEqual(candidate, secret)) return true;
    }
  }
  return false;
}

/**
 * Atomically claim a reminder key in Firestore pushReminderLog so duplicate
 * cron triggers never send the same morning summary or prematch alert twice.
 * Returns true if newly claimed, false if already sent (HTTP 409).
 */
async function claimReminderKey(
  projectId: string,
  accessToken: string,
  key: string,
): Promise<boolean> {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/pushReminderLog?documentId=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: {
        sentAt: { timestampValue: new Date().toISOString() },
      },
    }),
    cache: "no-store",
  });

  if (res.status === 409) return false;
  if (!res.ok) {
    throw new Error(`Reminder dedupe claim failed (${res.status})`);
  }
  return true;
}

async function listSubscribers(projectId: string, accessToken: string): Promise<StoredSub[]> {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/pushSubscribers`;
  const results: StoredSub[] = [];
  let pageToken = "";

  for (let page = 0; page < 10; page++) {
    const url = pageToken
      ? `${baseUrl}?pageSize=300&pageToken=${encodeURIComponent(pageToken)}`
      : `${baseUrl}?pageSize=300`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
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

async function deleteSubscriberDoc(docName: string, accessToken: string): Promise<boolean> {
  if (!docName.startsWith("projects/")) return false;
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/${docName}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function dispatchPayload(
  uniqueSubs: StoredSub[],
  payload: PushPayload,
): Promise<{ sent: number; failed: number; expiredDocs: string[] }> {
  const payloadJson = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  const expiredDocs: string[] = [];
  const BATCH_SIZE = 20;

  for (let i = 0; i < uniqueSubs.length; i += BATCH_SIZE) {
    const batch = uniqueSubs.slice(i, i + BATCH_SIZE);
    const settled = await Promise.allSettled(
      batch.map(async (sub) => {
        try {
          await sendNotification(
            { endpoint: sub.endpoint, keys: sub.keys },
            payloadJson,
            { TTL: 1800 },
          );
          return { ok: true as const, expired: false, docName: sub.docName };
        } catch (err) {
          const statusCode =
            typeof err === "object" && err !== null && "statusCode" in err
              ? Number((err as { statusCode?: unknown }).statusCode)
              : 0;
          return {
            ok: false as const,
            expired: statusCode === 410 || statusCode === 404,
            docName: sub.docName,
          };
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

  return { sent, failed, expiredDocs };
}

async function handleReminders(request: Request) {
  if (!process.env.CRON_SECRET && !process.env.NOTIFY_SECRET) {
    return NextResponse.json(
      { ok: false, error: "Neither CRON_SECRET nor NOTIFY_SECRET is configured." },
      { status: 503 },
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  const url = new URL(request.url);
  const modeRaw = (url.searchParams.get("mode") ?? "morning").trim().toLowerCase();
  if (modeRaw !== "morning" && modeRaw !== "prematch") {
    return NextResponse.json(
      { ok: false, error: "Invalid mode. Use ?mode=morning or ?mode=prematch." },
      { status: 400 },
    );
  }
  const mode: ReminderMode = modeRaw;

  const nowMs = Date.now();
  const dhakaDate = getDhakaDateKey(nowMs);

  // Strict schedule check against lib/config.ts DAYS (skip rest days and TBD_DAY knockouts).
  const jobs: { dedupeKey: string; payload: PushPayload }[] = [];

  if (mode === "morning") {
    const todaysMatches = getMorningMatches(nowMs);
    if (todaysMatches.length === 0) {
      return NextResponse.json({
        ok: true,
        mode,
        dhakaDate,
        sent: 0,
        skipped: true,
        reason: "no_scheduled_matches_today",
      });
    }
    jobs.push({
      dedupeKey: `morning-${dhakaDate}`,
      payload: buildMorningSummaryPayload(dhakaDate, todaysMatches),
    });
  } else {
    const upcoming = getPrematchMatches(nowMs);
    if (upcoming.length === 0) {
      return NextResponse.json({
        ok: true,
        mode,
        dhakaDate,
        sent: 0,
        skipped: true,
        reason: "no_matches_in_prematch_window",
      });
    }
    for (const item of upcoming) {
      jobs.push({
        dedupeKey: `prematch-${item.def.id}`,
        payload: buildPrematchPayload(item),
      });
    }
  }

  // Server-side Firestore credentials are required for unattended cron reads.
  const creds = parseServiceAccountEnv(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (!creds) {
    return NextResponse.json(
      {
        ok: false,
        mode,
        dhakaDate,
        sent: 0,
        skipped: true,
        error:
          "FIREBASE_SERVICE_ACCOUNT_JSON is not configured. Add a Firebase service account JSON string to Vercel environment variables to read pushSubscribers from unattended cron jobs.",
      },
      { status: 501 },
    );
  }

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY ?? "";
  const vapidSubject = process.env.VAPID_SUBJECT ?? "mailto:organizer@example.com";

  if (!vapidPublicKey || !vapidPrivateKey) {
    return NextResponse.json(
      { ok: false, error: "Web Push VAPID keys are not configured." },
      { status: 503 },
    );
  }

  let accessToken: string;
  try {
    accessToken = await fetchFirestoreAccessToken(creds);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to authenticate with Firebase service account." },
      { status: 502 },
    );
  }

  let subscribers: StoredSub[];
  try {
    subscribers = await listSubscribers(creds.projectId, accessToken);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to read subscribers from Firestore." },
      { status: 502 },
    );
  }

  if (subscribers.length === 0) {
    return NextResponse.json({
      ok: true,
      mode,
      dhakaDate,
      sent: 0,
      failed: 0,
      cleaned: 0,
      skipped: false,
    });
  }

  // Claim dedupe keys right before sending so transient read failures never suppress a reminder,
  // while concurrent triggers still send at most once per key.
  const claimedJobs: { dedupeKey: string; payload: PushPayload }[] = [];
  for (const job of jobs) {
    try {
      const claimed = await claimReminderKey(creds.projectId, accessToken, job.dedupeKey);
      if (claimed) claimedJobs.push(job);
    } catch {
      return NextResponse.json(
        { ok: false, error: "Failed to check reminder deduplication log." },
        { status: 502 },
      );
    }
  }

  if (claimedJobs.length === 0) {
    return NextResponse.json({
      ok: true,
      mode,
      dhakaDate,
      sent: 0,
      skipped: true,
      reason: "already_sent",
    });
  }

  const seenEndpoints = new Set<string>();
  const uniqueSubs: StoredSub[] = [];
  const expiredDocSet = new Set<string>();

  for (const sub of subscribers) {
    if (seenEndpoints.has(sub.endpoint)) {
      expiredDocSet.add(sub.docName);
      continue;
    }
    seenEndpoints.add(sub.endpoint);
    uniqueSubs.push(sub);
  }

  setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  let sent = 0;
  let failed = 0;

  for (const job of claimedJobs) {
    const res = await dispatchPayload(uniqueSubs, job.payload);
    sent += res.sent;
    failed += res.failed;
    for (const docName of res.expiredDocs) {
      expiredDocSet.add(docName);
    }
  }

  const expiredDocs = Array.from(expiredDocSet);
  let cleaned = 0;
  for (let i = 0; i < expiredDocs.length; i += 20) {
    const batch = expiredDocs.slice(i, i + 20);
    const results = await Promise.all(batch.map((docName) => deleteSubscriberDoc(docName, accessToken)));
    cleaned += results.filter(Boolean).length;
  }

  return NextResponse.json({
    ok: true,
    mode,
    dhakaDate,
    jobs: claimedJobs.map((j) => j.dedupeKey),
    sent,
    failed,
    cleaned,
    skipped: false,
  });
}

export async function GET(request: Request) {
  return handleReminders(request);
}

export async function POST(request: Request) {
  return handleReminders(request);
}
