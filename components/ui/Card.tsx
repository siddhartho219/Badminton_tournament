import type { ReactNode } from "react";

export type CardVariant = "default" | "elevated" | "volt" | "ember" | "dashed";
export type CardPadding = "none" | "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: "border-line bg-surface",
  elevated: "border-line-strong bg-surface-2",
  volt: "border-volt-line bg-volt-soft",
  ember: "border-ember-line bg-ember-soft",
  dashed: "border-dashed border-line-strong bg-transparent",
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export interface CardProps {
  variant?: CardVariant;
  padding?: CardPadding;
  className?: string;
  children: ReactNode;
}

/** Surface container aligned to the dark broadcast scoreboard palette. */
export function Card({ variant = "default", padding = "md", className = "", children }: CardProps) {
  return (
    <div
      className={`rounded-3xl border ${VARIANT_CLASSES[variant]} ${PADDING_CLASSES[padding]} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
