import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { completedSessionSet, getChildFor, getResults, getRuns } from "@/lib/data";
import { ageGroupOf, ageOf } from "@/lib/age";
import { buildProfile } from "@/lib/analytics";
import type { Gender } from "@/lib/types";
import { ClientHeader, ProgramGrid, ProgressCharts, TrainStrip } from "@/components/ClientOverview";

export default async function ParentChild({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("parent");
  const { id } = await params;
  const child = await getChildFor(user, Number(id));
  if (!child) notFound();
  const [rows, runs, done] = await Promise.all([getResults(child.id), getRuns(child.id), completedSessionSet(child.id)]);
  const age = ageOf(child.birthDate), ag = ageGroupOf(age);
  const profile = buildProfile(rows, child.birthDate, child.gender as Gender);
  let next = 1;
  while (done.has(next) && next <= 25) next++;
  next = Math.min(25, next);
  const runMap: Record<number, { date: Date; mode: string }> = {};
  for (const r of runs) if (r.status === "completed" && !runMap[r.sessionNo]) runMap[r.sessionNo] = { date: r.completedAt ?? r.startedAt, mode: r.mode };
  const scores: Record<number, number> = {};
  for (const t of profile.train) scores[t.session] = t.avg;
  for (const m of profile.measures) scores[m.session] = Math.max(0, Math.min(100, (m.overall - 55) * 1.1));
  return (
    <div className="space-y-6">
      <Link href="/parent" className="text-sm font-bold text-ink-soft hover:text-primary-dark">← Uşaqlarım</Link>
      <ClientHeader child={child} age={age} ag={ag} right={
        <div className="flex flex-wrap gap-2">
          <Link href={`/parent/child/${child.id}/report`} className="btn btn-primary">📄 Valideyn hesabatı</Link>
          <Link href={`/parent/child/${child.id}/run/${next}`} className="btn btn-lav">▶ Seans {next}</Link>
        </div>
      } />
      <div className="card card-pad bg-gradient-to-br from-white to-primary-soft/50">
        <div className="flex items-start gap-4">
          <div className="text-4xl">💡</div>
          <div>
            <h3 className="font-extrabold">Valideyn üçün qısa qeyd</h3>
            <p className="mt-1 text-ink-soft">Ölçmə seansları (1, 5, 10, 15, 20, 25) mütəxəssislə mərkəzdə və ya onlayn link vasitəsilə aparılır. Digər seansları evdə sakit mühitdə, uşağı sıxmadan keçirə bilərsiniz. Nəticələr qrafiklərdə və hesabatda göstərilir.</p>
          </div>
        </div>
      </div>
      <section className="space-y-3">
        <h2 className="text-2xl font-black">📊 İnkişaf</h2>
        <ProgressCharts profile={profile} audience="parent" />
        <TrainStrip done={done} scores={scores} />
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-black">🗓️ Proqram</h2>
        <ProgramGrid ag={ag} done={done} base={`/parent/child/${child.id}`} role="parent" runs={runMap} />
      </section>
    </div>
  );
}
