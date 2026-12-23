"use client";

import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useCallback, useEffect, useState } from "react";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";
import { useI18n } from "@/lib/i18n";
import { urlBase64ToUint8Array } from "@/lib/push";

type PushStatus = "idle" | "checking" | "on" | "denied" | "ios-hint" | "unsupported";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

const HINT_SEEN_KEY = "alerts_hint_seen";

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
  variant?: "full" | "icon";
}

/**
 * Opt-in toggle for browser Web Push live match alerts.
 * Supports full hero pill ("full") and compact navbar bell trigger ("icon").
 */
export function PushAlertButton({ className = "", variant = "full" }: PushAlertButtonProps) {
  const { tr, lang } = useI18n();
  const [status, setStatus] = useState<PushStatus>("checking");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [showCoachmark, setShowCoachmark] = useState(false);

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

  // Auto-dismiss transient feedback hints in compact icon mode.
  useEffect(() => {
    if (variant !== "icon" || !hint) return;
    const timer = setTimeout(() => setHint(null), 4000);
    return () => clearTimeout(timer);
  }, [variant, hint]);

  // One-time mobile coachmark under the navbar bell when alerts are not yet enabled.
  useEffect(() => {
    if (variant !== "icon") return;
    if (status !== "idle" && status !== "ios-hint") return;

    let seen = false;
    try {
      seen = localStorage.getItem(HINT_SEEN_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen) return;

    let cancelled = false;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    queueMicrotask(() => {
      if (cancelled) return;
      setShowCoachmark(true);
      hideTimer = setTimeout(() => {
        if (cancelled) return;
        setShowCoachmark(false);
        try {
          localStorage.setItem(HINT_SEEN_KEY, "1");
        } catch {
          /* ignore blocked storage */
        }
      }, 6000);
    });

    return () => {
      cancelled = true;
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [variant, status]);

  const dismissCoachmark = useCallback(() => {
    setShowCoachmark(false);
    try {
      localStorage.setItem(HINT_SEEN_KEY, "1");
    } catch {
      /* ignore blocked storage */
    }
  }, []);

  const handleToggle = useCallback(async () => {
    if (busy) return;
    if (variant === "icon") dismissCoachmark();
    setHint(null);

    if (status === "ios-hint") {
      setHint(tr.push.hintIos);
      return;
    }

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
  }, [busy, dismissCoachmark, lang, status, tr.push.hintDenied, tr.push.hintError, tr.push.hintIos, tr.push.hintUnconfigured, variant]);

  if (status === "unsupported") return null;

  const isOn = status === "on";
  const isDenied = status === "denied";
  const label = busy
    ? tr.push.busy
    : isOn
      ? tr.push.enabled
      : isDenied
        ? tr.push.hintDenied
        : tr.push.enable;

  if (variant === "icon") {
    const showDot = status === "idle" || status === "ios-hint";
    const showTooltip = !isOn && !isDenied && !hint && status !== "checking";
    const coachmarkText = lang === "en" ? "Live alerts" : "লাইভ অ্যালার্ট";
    return (
      <div className={`group relative inline-flex shrink-0 items-center ${className}`}>
        <button
          type="button"
          onClick={handleToggle}
          disabled={busy || isDenied || status === "checking"}
          aria-pressed={isOn}
          aria-label={label}
          data-push-nav-btn="true"
          className={`relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-60 ${
            isOn
              ? "border-volt/40 bg-volt/15 text-volt hover:bg-volt/25"
              : "border-line-strong bg-surface-2/90 text-fg/85 hover:border-volt/55 hover:text-volt"
          }`}
        >
          <BellIcon active={isOn} />
          {showDot && (
            <span
              aria-hidden="true"
              className="absolute right-1.5 top-1.5 size-2 rounded-full bg-volt ring-2 ring-bg"
            />
          )}
        </button>

        {/* Mobile one-time non-blocking coachmark pill (< 640px) */}
        {showCoachmark && showTooltip && (
          <div
            aria-hidden="true"
            data-push-coachmark="true"
            className="pointer-events-none absolute left-1/2 top-full z-40 mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-volt/40 bg-surface-2/95 px-2.5 py-1 text-[11px] font-semibold leading-[1.3] text-volt shadow-lg backdrop-blur-md sm:hidden"
          >
            <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rotate-45 border-l border-t border-volt/40 bg-surface-2" />
            {coachmarkText}
          </div>
        )}

        {/* Desktop styled hover/focus tooltip (>= 640px) */}
        {showTooltip && (
          <div
            aria-hidden="true"
            data-push-tooltip="true"
            className="pointer-events-none absolute right-0 top-full z-40 mt-2 hidden whitespace-nowrap rounded-xl border border-line-strong bg-surface-2/95 px-2.5 py-1.5 text-xs font-semibold leading-[1.3] text-fg opacity-0 shadow-lg backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 sm:block"
          >
            <span className="absolute -top-1 right-3.5 size-2 rotate-45 border-l border-t border-line-strong bg-surface-2" />
            {tr.push.enable}
          </div>
        )}

        {hint && (
          <p
            role="status"
            className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-line-strong bg-surface-2/95 px-3 py-2 text-center text-xs leading-[1.5] text-fg shadow-xl backdrop-blur-md"
          >
            {hint}
          </p>
        )}
      </div>
    );
  }

  if (status === "ios-hint") {
    return (
      <div className={`flex justify-center ${className}`}>
        <p className="max-w-sm rounded-full border border-hairline bg-surface/80 px-4 py-2 text-center text-xs leading-[1.5] text-muted">
          {tr.push.hintIos}
        </p>
      </div>
    );
  }

  const showPulseDot = status === "idle";

  return (
    <div className={`flex flex-col items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy || isDenied || status === "checking"}
        aria-pressed={isOn}
        data-push-hero-btn="true"
        className={`inline-flex min-h-[44px] max-w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold leading-[1.4] transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
          isOn
            ? "border-volt/30 bg-surface/80 text-volt/90 hover:bg-volt/10"
            : "border-volt/55 bg-volt/12 text-volt shadow-[0_0_24px_rgba(200,255,58,0.18)] hover:bg-volt/20"
        }`}
      >
        {showPulseDot && (
          <span
            aria-hidden="true"
            className="pulse inline-block size-2 shrink-0 rounded-full bg-volt"
          />
        )}
        <BellIcon active={isOn} />
        <span>{busy ? tr.push.busy : isOn ? tr.push.enabled : tr.push.enable}</span>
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
