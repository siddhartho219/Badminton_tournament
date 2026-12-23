"use client";

import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useCallback, useEffect, useState } from "react";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";
import { useI18n } from "@/lib/i18n";
import { urlBase64ToUint8Array } from "@/lib/push";

type PushStatus = "idle" | "checking" | "on" | "denied" | "ios-hint" | "unsupported";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function isIosNonStandalone(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const nav = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    nav.standalone === true || window.matchMedia?.("(display-mode: standalone)").matches;
  return isIos && !isStandalone;
}

function BellIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill={active ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.75"
      className="size-4 shrink-0"
      aria-hidden="true"
    >
      <path
        d="M10 2.8a4.5 4.5 0 0 0-4.5 4.5v2.3c0 .9-.3 1.7-.9 2.4l-.8.9A.7.7 0 0 0 4.3 14h11.4a.7.7 0 0 0 .5-1.1l-.8-.9c-.6-.7-.9-1.5-.9-2.4V7.3A4.5 4.5 0 0 0 10 2.8Z"
        strokeLinejoin="round"
      />
      <path d="M8.2 16a2 2 0 0 0 3.6 0" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export interface PushAlertButtonProps {
  className?: string;
}

/**
 * Compact opt-in toggle for browser Web Push live match alerts.
 * Gracefully handles denied permissions, iOS Add-to-Home-Screen, and missing VAPID config.
 */
export function PushAlertButton({ className = "" }: PushAlertButtonProps) {
  const { tr, lang } = useI18n();
  const [status, setStatus] = useState<PushStatus>("checking");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function inspect() {
      if (typeof window === "undefined") return;

      const supported =
        "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

      if (!supported) {
        if (!cancelled) setStatus(isIosNonStandalone() ? "ios-hint" : "unsupported");
        return;
      }

      if (Notification.permission === "denied") {
        if (!cancelled) setStatus("denied");
        return;
      }

      try {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const existing = await reg?.pushManager.getSubscription();
        if (!cancelled) setStatus(existing ? "on" : "idle");
      } catch {
        if (!cancelled) setStatus("idle");
      }
    }

    void inspect();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggle = useCallback(async () => {
    if (busy) return;
    setHint(null);

    if (status === "on") {
      setBusy(true);
      try {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const existing = await reg?.pushManager.getSubscription();
        await existing?.unsubscribe();
        setStatus("idle");
      } catch {
        setHint(tr.push.hintError);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!VAPID_PUBLIC_KEY || !isFirebaseConfigured) {
      setHint(tr.push.hintUnconfigured);
      return;
    }

    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const readyReg = await navigator.serviceWorker.ready;

      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();

      if (permission === "denied") {
        setStatus("denied");
        setHint(tr.push.hintDenied);
        return;
      }
      if (permission !== "granted") {
        setStatus("idle");
        return;
      }

      const activeReg = readyReg || reg;
      let sub = await activeReg.pushManager.getSubscription();
      if (!sub) {
        sub = await activeReg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        });
      }

      const json = sub.toJSON();
      const endpoint = typeof json.endpoint === "string" ? json.endpoint : "";
      const p256dh = typeof json.keys?.p256dh === "string" ? json.keys.p256dh : "";
      const auth = typeof json.keys?.auth === "string" ? json.keys.auth : "";

      if (!endpoint || !p256dh || !auth) {
        setHint(tr.push.hintError);
        return;
      }

      const fb = getFirebase();
      if (!fb) {
        setHint(tr.push.hintUnconfigured);
        return;
      }

      await addDoc(collection(fb.db, "pushSubscribers"), {
        endpoint,
        keys: { p256dh, auth },
        lang,
        createdAt: serverTimestamp(),
      });

      setStatus("on");

      try {
        await activeReg.showNotification(
          lang === "en" ? "Live Alerts Enabled!" : "লাইভ অ্যালার্ট চালু হয়েছে!",
          {
            body:
              lang === "en"
                ? "You'll get notified for match start, Hope Ball (13), Game Ball (14), and final scores."
                : "ম্যাচ শুরু, হোপ বল (১৩), গেম বল (১৪) ও ফাইনাল স্কোরের আপডেট এখানেই পাবেন।",
            icon: "/icon.svg",
            badge: "/icon.svg",
            tag: "sbt-welcome",
            data: { url: "/" },
          },
        );
      } catch {
        /* ignore if OS suppresses the local confirmation notification */
      }
    } catch {
      setHint(tr.push.hintError);
    } finally {
      setBusy(false);
    }
  }, [busy, lang, status, tr.push.hintDenied, tr.push.hintError, tr.push.hintUnconfigured]);

  if (status === "unsupported") return null;

  if (status === "ios-hint") {
    return (
      <div className={`flex justify-center ${className}`}>
        <p className="max-w-sm rounded-full border border-hairline bg-surface/80 px-4 py-2 text-center text-xs leading-[1.5] text-muted">
          {tr.push.hintIos}
        </p>
      </div>
    );
  }

  const isOn = status === "on";
  const isDenied = status === "denied";
  const label = busy
    ? tr.push.busy
    : isOn
      ? tr.push.enabled
      : tr.push.enable;

  return (
    <div className={`flex flex-col items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy || isDenied || status === "checking"}
        aria-pressed={isOn}
        className={`inline-flex min-h-[44px] max-w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold leading-[1.4] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
          isOn
            ? "border-volt-line bg-volt-soft text-volt hover:bg-volt/20"
            : "border-line-strong bg-surface/90 text-fg hover:border-volt-line hover:bg-surface-2"
        }`}
      >
        <BellIcon active={isOn} />
        <span>{label}</span>
      </button>

      {(isDenied || hint) && (
        <p
          role="status"
          className="max-w-xs text-center text-xs leading-[1.5] text-muted"
        >
          {isDenied ? tr.push.hintDenied : hint}
        </p>
      )}
    </div>
  );
}
