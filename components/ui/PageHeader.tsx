import Link from "next/link";
import type { ReactNode } from "react";

export interface PageHeaderProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
  className?: string;
}

/**
 * Shared editorial page header with strong hierarchy, optional back link,
 * right-aligned actions, and a thin bottom divider rule.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  backHref,
  backLabel,
  actions,
  className = "",
}: PageHeaderProps) {
  return (
    <header className={`border-b border-line pb-6 ${className}`.trim()}>
      {backHref && backLabel && (
        <Link
          href={backHref}
          className="mb-3 inline-flex min-h-[44px] items-center gap-1.5 text-sm text-muted transition hover:text-fg"
        >
          {backLabel}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-2">
          {eyebrow !== undefined && <p className="eyebrow text-volt">{eyebrow}</p>}
          {title !== undefined && (
            <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">{title}</h1>
          )}
          {description !== undefined && <p className="max-w-2xl text-muted">{description}</p>}
        </div>
        {actions !== undefined && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
