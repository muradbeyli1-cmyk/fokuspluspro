import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { completedSessionSet, getChildFor, getResults, getRuns, specialistOf } from "@/lib/data";
import { ageGroupOf, ageOf } from "@/lib/age";
import { buildProfile } from "@/lib/analytics";
import type { Gender } from "@/lib/types";
import { ReportDocument } from "@/components/ReportDocument";
import { PrintButton } from "@/components/ui-client";

export default async function ParentReport({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("parent");
  const { id } = await params;
  const child = await getChildFor(user, Number(id));
  if (!child) notFound();
  const [rows, runs, done, spec] = await Promise.all([getResults(child.id), getRuns(child.id), completedSessionSet(child.id), specialistOf(child)]);
  const age = ageOf(child.birthDate);
  const profile = buildProfile(rows, child.birthDate, child.gender as Gender);
  // Valideynə mütəxəssis qeydləri göndərilmir
  const safeRuns = runs.map((r) => ({ ...r, note: null }));
  return (
    <div>
      <div className="no-print mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 pb-2">
        <Link href={`/parent/child/${child.id}`} className="text-sm font-bold text-ink-soft hover:text-primary-dark">← Uşağın səhifəsi</Link>
        <PrintButton />
      </div>
      {profile.baseline ? (
        <ReportDocument audience="parent" child={child} specialist={{ name: spec?.name ?? "Mütəxəssis", centerName: spec?.centerName ?? null, title: spec?.title ?? null, phone: spec?.phone ?? null }} profile={profile} age={age} ag={ageGroupOf(age)} runs={safeRuns} done={done} now={new Date()} />
      ) : (
        <div className="card card-pad mx-auto max-w-xl py-12 text-center">
          <div className="text-6xl">📄</div>
          <h2 className="mt-3 text-xl font-extrabold">Hesabat hələ hazır deyil</h2>
          <p className="mt-1 text-ink-soft">İlkin ölçmə (Seans 1) tamamlandıqdan sonra hesabat burada görünəcək.</p>
        </div>
      )}
    </div>
  );
}
