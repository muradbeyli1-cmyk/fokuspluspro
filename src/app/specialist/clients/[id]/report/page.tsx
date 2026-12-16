import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { completedSessionSet, getChildFor, getResults, getRuns } from "@/lib/data";
import { ageGroupOf, ageOf } from "@/lib/age";
import { buildProfile } from "@/lib/analytics";
import type { Gender } from "@/lib/types";
import { ReportDocument } from "@/components/ReportDocument";
import { PrintButton } from "@/components/ui-client";

export default async function SpecialistReport({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ audience?: string }> }) {
  const user = await requireRole("specialist");
  const { id } = await params;
  const { audience } = await searchParams;
  const child = await getChildFor(user, Number(id));
  if (!child) notFound();
  const aud = audience === "parent" ? "parent" : "specialist";
  const [rows, runs, done] = await Promise.all([getResults(child.id), getRuns(child.id), completedSessionSet(child.id)]);
  const age = ageOf(child.birthDate);
  const profile = buildProfile(rows, child.birthDate, child.gender as Gender);
  const base = `/specialist/clients/${child.id}`;
  return (
    <div>
      <div className="no-print mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 pb-2">
        <Link href={base} className="text-sm font-bold text-ink-soft hover:text-primary-dark">← Klient səhifəsi</Link>
        <div className="flex flex-wrap gap-2">
          <Link href={`${base}/report`} className={`btn !py-2 text-sm ${aud === "specialist" ? "btn-primary" : "btn-ghost"}`}>Mütəxəssis hesabatı</Link>
          <Link href={`${base}/report?audience=parent`} className={`btn !py-2 text-sm ${aud === "parent" ? "btn-primary" : "btn-ghost"}`}>Valideyn hesabatı</Link>
          <PrintButton />
        </div>
      </div>
      {profile.baseline ? (
        <ReportDocument audience={aud} child={child} specialist={{ name: user.name, centerName: user.centerName, title: user.title, phone: user.phone }} profile={profile} age={age} ag={ageGroupOf(age)} runs={runs} done={done} now={new Date()} />
      ) : (
        <div className="card card-pad mx-auto max-w-xl py-12 text-center">
          <div className="text-6xl">📄</div>
          <h2 className="mt-3 text-xl font-extrabold">Hesabat üçün ilkin ölçmə lazımdır</h2>
          <p className="mt-1 text-ink-soft">Seans 1 (ilkin ölçmə) tamamlandıqdan sonra hesabat avtomatik hazırlanacaq.</p>
          <Link href={`${base}/run/1`} className="btn btn-primary mt-5">İlkin ölçməyə başla</Link>
        </div>
      )}
    </div>
  );
}
