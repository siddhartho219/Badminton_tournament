"use client";

import Link from "next/link";
import { AdminGate } from "@/components/AdminGate";
import { MatchRow } from "@/components/MatchRow";
import { Button, PageHeader, Section } from "@/components/ui";
import { useOrganizer } from "@/lib/auth";
import { DAYS } from "@/lib/config";
import { dateBn } from "@/lib/format";
import { useTournament } from "@/lib/store";

function Inner() {
  const { t, mode, resetLocal } = useTournament();
  const o = useOrganizer();
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="অর্গানাইজার"
        title="অ্যাডমিন: স্কোর আপডেট"
        actions={
          <>
            {o.email && <span className="text-sm text-muted">{o.email}</span>}
            {o.email && (
              <Button variant="outline" size="sm" onClick={o.signOut}>
                লগআউট
              </Button>
            )}
            {mode === "local" && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => confirm("এই ব্রাউজারের সব স্কোর মুছে যাবে। নিশ্চিত?") && resetLocal()}
              >
                লোকাল ডেটা মুছুন
              </Button>
            )}
          </>
        }
      />

      {DAYS.map((d) => (
        <Section
          key={d.date}
          accent={d.accent}
          rule
          title={
            <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span>{d.bn}</span>
              <span className="text-sm font-normal text-muted">{dateBn(d.date)}</span>
            </span>
          }
        >
          <div className="space-y-2">
            {t.views
              .filter((v) => v.def.day === d.date)
              .map((v) => (
                <MatchRow key={v.def.id} v={v} href={`/admin/match/${v.def.id}`} />
              ))}
          </div>
        </Section>
      ))}
      <Link href="/" className="inline-flex min-h-[44px] items-center text-sm text-muted transition hover:text-fg">
        ← পাবলিক সাইট
      </Link>
    </div>
  );
}

export default function AdminPage() {
  return (
    <AdminGate>
      <Inner />
    </AdminGate>
  );
}
