"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { MatchView } from "@/lib/tournament";

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      className="size-3.5 shrink-0"
      aria-hidden="true"
    >
      <rect x="7" y="7" width="9.5" height="9.5" rx="2" />
      <path d="M13 7V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      className="size-3.5 shrink-0"
      aria-hidden="true"
    >
      <path d="m4.5 10.5 3.6 3.6 7.4-7.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* Fall back to hidden textarea copy below */
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export interface CopyScoreButtonProps {
  match: MatchView;
  className?: string;
}

/**
 * Compact 1-tap share/copy pill for pasting the current match score or schedule into chat.
 * Uses navigator.clipboard with an execCommand fallback for older mobile webviews.
 */
export function CopyScoreButton({ match, className = "" }: CopyScoreButtonProps) {
  const { tr, digits, formatDate, formatTime, teamText } = useI18n();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = useCallback(async () => {
    const stage =
      match.def.stage === "group" && match.def.group
        ? `${tr.hero.group} ${match.def.group}`
        : match.def.stage === "sf"
          ? tr.hero.sf
          : tr.hero.final;

    const statusSuffix =
      match.status === "live"
        ? ` · ${tr.status.live}`
        : match.status === "done"
          ? ` · ${tr.status.done}`
          : "";

    const header = `${tr.hero.match} ${digits(match.def.no)} · ${stage}${statusSuffix}`;
    const nameA = teamText(match.teamA, match.placeholderA, match.def, "a");
    const nameB = teamText(match.teamB, match.placeholderB, match.def, "b");

    const body =
      match.status === "scheduled"
        ? match.startsAt !== null
          ? `${nameA} ${tr.hero.vs} ${nameB} · ${formatDate(match.def.day)}, ${formatTime(match.startsAt)}`
          : `${nameA} ${tr.hero.vs} ${nameB} · ${tr.status.tbdFull}`
        : `${nameA} ${match.score.a}–${match.score.b} ${nameB}`;

    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/match/${match.def.id}`
        : `/match/${match.def.id}`;

    const ok = await copyToClipboard(`${header}\n${body}\n${url}`);
    if (!ok) return;

    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 2000);
  }, [digits, formatDate, formatTime, match, teamText, tr]);

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={tr.copyScore.aria}
      className={`inline-flex min-h-[40px] max-w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-bold leading-[1.4] transition active:scale-[0.98] sm:text-sm ${
        copied
          ? "border-volt-line bg-volt-soft text-volt"
          : "border-line-strong bg-surface-2/90 text-fg hover:border-volt-line hover:text-volt"
      } ${className}`.trim()}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{copied ? tr.copyScore.copied : tr.copyScore.idle}</span>
    </button>
  );
}
