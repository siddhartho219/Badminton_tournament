import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-volt text-bg font-bold hover:brightness-105",
  secondary: "border border-line-strong bg-surface-2 text-fg font-semibold hover:bg-white/10",
  outline: "border border-line bg-transparent text-fg font-semibold hover:border-line-strong hover:bg-white/[0.05]",
  danger: "border border-ember-line bg-ember-soft text-ember font-semibold hover:bg-ember/20",
  ghost: "bg-transparent text-muted font-medium hover:bg-white/[0.05] hover:text-fg",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[44px] px-4 text-sm",
  md: "min-h-[44px] px-5 text-sm",
  lg: "min-h-[52px] px-6 text-base font-bold",
};

export function buttonClassName({
  variant = "secondary",
  size = "md",
  fullWidth = false,
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full transition active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-40 cursor-pointer",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

/** Accessible button with >= 44px touch target across all sizes. */
export function Button({
  variant = "secondary",
  size = "md",
  fullWidth = false,
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName({ variant, size, fullWidth, className })}
      {...props}
    />
  );
}
