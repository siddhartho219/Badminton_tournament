"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Button, Card } from "@/components/ui";
import { useOrganizer } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useTournament } from "@/lib/store";

export function AdminGate({ children }: { children: ReactNode }) {
  const o = useOrganizer();
  const { mode, ready } = useTournament();
  const { tr } = useI18n();

  if (o.loading || !ready) {
    return (
      <div className="min-h-[65vh] space-y-4" aria-busy="true" aria-label={tr.admin.loadingLabel}>
        <div className="skeleton-shimmer h-10 w-52 rounded-2xl border border-line bg-surface" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="skeleton-shimmer h-20 rounded-2xl border border-line bg-surface" />
          <div className="skeleton-shimmer h-20 rounded-2xl border border-line bg-surface" />
          <div className="skeleton-shimmer h-20 rounded-2xl border border-line bg-surface" />
          <div className="skeleton-shimmer h-20 rounded-2xl border border-line bg-surface" />
        </div>
        <div className="skeleton-shimmer h-40 rounded-3xl border border-line bg-surface" />
        <p className="sr-only">{tr.hero.loading}</p>
      </div>
    );
  }

  if (!o.allowed) {
    return (
      <Card
        padding="lg"
        className="card-specular mx-auto my-8 max-w-md overflow-hidden bg-surface text-center"
      >
        <p className="eyebrow mb-2 text-volt">{tr.admin.eyebrow}</p>
        <h1 className="mb-3 text-2xl font-extrabold leading-tight sm:text-3xl">
          {tr.admin.loginTitle}
        </h1>
        <p className="mb-6 text-sm leading-relaxed text-muted">
          {o.email ? tr.admin.loginDenied(o.email) : tr.admin.loginDesc}
        </p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button variant="primary" size="lg" onClick={o.signIn}>
            {tr.admin.loginGoogle}
          </Button>
          {o.email && (
            <Button variant="outline" size="lg" onClick={o.signOut}>
              {tr.admin.logout}
            </Button>
          )}
        </div>
        <div className="mt-5 border-t border-line pt-4">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-sm text-muted transition hover:text-fg"
          >
            {tr.admin.backToPublic}
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <>
      {mode === "local" && (
        <div
          role="status"
          className="card-specular card-specular-ember mb-4 flex items-center gap-2.5 rounded-2xl border border-ember-line bg-ember-soft px-3.5 py-2.5 text-xs leading-relaxed text-fg sm:text-sm"
        >
          <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-ember" />
          <p className="min-w-0">
            <b>{tr.admin.localModeLabel}</b> {tr.admin.localModeBody}
          </p>
        </div>
      )}
      {children}
    </>
  );
}
