import type { ReactNode } from "react";

export interface SectionProps {
  id?: string;
  title?: ReactNode;
  meta?: ReactNode;
  accent?: string;
  rule?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Groups related content with an optional broadcast-style heading bar
 * (day/section accent stripe, title, right-aligned meta, thin bottom rule).
 */
export function Section({ id, title, meta, accent, rule = false, className = "", children }: SectionProps) {
  const hasHeader = title !== undefined || meta !== undefined;
  return (
    <section id={id} className={`space-y-4 ${className}`.trim()}>
      {hasHeader && (
        <div
          className={`flex flex-wrap items-center gap-3 ${rule ? "border-b border-line pb-3" : ""}`.trim()}
        >
          {accent && <span aria-hidden className="h-7 w-1 shrink-0 rounded-full" style={{ background: accent }} />}
          {title !== undefined && <h2 className="text-2xl font-bold leading-snug sm:text-3xl">{title}</h2>}
          {meta !== undefined && <div className="ml-auto flex items-center gap-2 text-sm text-muted">{meta}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
