"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

export interface GuardedResetProps {
  label: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

/**
 * Two-step inline confirmation button that replaces blocking browser confirm() dialogs.
 * Arms on first tap and auto-disarms after 5 seconds to prevent accidental night-court resets.
 */
export function GuardedReset({
  label,
  confirmLabel,
  cancelLabel,
  onConfirm,
  size = "sm",
  disabled = false,
  className = "",
}: GuardedResetProps) {
  const { tr } = useI18n();
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(timer);
  }, [armed]);

  if (!armed) {
    return (
      <Button
        variant="ghost"
        size={size}
        disabled={disabled}
        onClick={() => setArmed(true)}
        className={`text-ember/90 hover:bg-ember-soft hover:text-ember ${className}`.trim()}
      >
        {label}
      </Button>
    );
  }

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-2 ${className}`.trim()}
      role="group"
      aria-label={label}
    >
      <Button
        variant="danger"
        size={size}
        disabled={disabled}
        onClick={() => {
          setArmed(false);
          onConfirm();
        }}
      >
        {confirmLabel ?? tr.admin.confirmReset}
      </Button>
      <Button variant="outline" size={size} onClick={() => setArmed(false)}>
        {cancelLabel ?? tr.admin.cancel}
      </Button>
    </div>
  );
}
