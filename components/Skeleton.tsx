import type { HTMLAttributes } from "react";

/** Shared spring curves for Broadcast Dark navigation and digit transitions. */
export const NAV_SPRING = {
  type: "spring",
  stiffness: 460,
  damping: 36,
  mass: 0.8,
} as const;

export const DIGIT_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 30,
  mass: 0.7,
} as const;

export function Skeleton({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-xl bg-surface-2 ${className}`.trim()}
      {...props}
    />
  );
}

/**
 * Layout-matched dark shimmer skeleton for HeroMatchCard so loading -> ready
 * cross-fades smoothly without stark text flashes or vertical layout shift.
 */
export function HeroMatchSkeleton() {
  return (
    <div
      role="status"
      aria-label="ম্যাচের তথ্য লোড হচ্ছে"
      className="surface-hairline relative overflow-hidden rounded-3xl bg-surface"
    >
      <span className="sr-only">ম্যাচের তথ্য লোড হচ্ছে</span>
      {/* Day-accent hairline placeholder */}
      <div aria-hidden="true" className="skeleton-shimmer h-[3px] w-full bg-surface-2" />

      <div className="p-5 sm:p-8">
        {/* Header meta row */}
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-4 w-20 rounded-full" />
            <Skeleton className="h-3.5 w-28 rounded-full" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>

        {/* Team vs Team row */}
        <div className="space-y-6">
          <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-6">
            <div className="flex justify-center sm:justify-end">
              <Skeleton className="h-9 w-40 rounded-2xl sm:h-10 sm:w-48" />
            </div>
            <div className="flex justify-center">
              <Skeleton className="h-7 w-14 rounded-full" />
            </div>
            <div className="flex justify-center sm:justify-start">
              <Skeleton className="h-9 w-40 rounded-2xl sm:h-10 sm:w-48" />
            </div>
          </div>

          {/* Countdown 4-cell grid */}
          <div className="flex flex-col items-center gap-3 border-t border-line pt-6">
            <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="surface-hairline flex flex-col items-center gap-2 rounded-2xl bg-surface-2/80 px-1.5 py-2.5 sm:px-3 sm:py-3"
                >
                  <Skeleton className="h-7 w-10 rounded-lg sm:h-8 sm:w-12" />
                  <Skeleton className="h-3 w-8 rounded-full" />
                </div>
              ))}
            </div>
            <Skeleton className="h-4 w-28 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
