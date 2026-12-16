import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { onlineLinks } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { completedSessionSet, getChildFor, getResults, getRuns } from "@/lib/data";
import { ageGroupOf, ageOf, fmtDate } from "@/lib/age";
import { buildProfile } from "@/lib/analytics";
import { AGE_PROFILE, buildProgram } from "@/lib/program";
import type { Gender } from "@/lib/types";
import { ClientHeader, ProgramGrid, ProgressCharts, TrainStrip } from "@/components/ClientOverview";
import { CopyButton, DeleteChildButton, OnlineLinkPanel } from "@/components/ui-client";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("specialist");
  const { id } = await params;
  const child = await getChildFor(user, Number(id));
  if (!child) notFound();
  const [rows, runs, done, links] = await Promise.all([
    getResults(child.id), getRuns(child.id), completedSessionSet(child.id),
    db.select().from(onlineLinks).where(eq(onlineLinks.childId, child.id)).orderBy(desc(onlineLinks.createdAt)).limit(8),
  ]);
  const age = ageOf(child.birthDate), ag = ageGroupOf(age);
  const profile = buildProfile(rows, child.birthDate, child.gender as Gender);
  const program = buildProgram(ag);
  let next = 1;
  while (done.has(next) && next <= 25) next++;
  next = Math.min(25, next);
  const runMap: Record<number, { date: Date; mode: string }> = {};
  for (const r of runs) if (r.status === "completed" && !runMap[r.sessionNo]) runMap[r.sessionNo] = { date: r.completedAt ?? r.startedAt, mode: r.mode };
  const scores: Record<number, number> = {};
  for (const t of profile.train) scores[t.session] = t.avg;
  for (const m of profile.measures) scores[m.session] = Math.max(0, Math.min(100, (m.overall - 55) * 1.1));
  const completedRuns = runs.filter((r) => r.status === "completed");
  const mapMode = (m: string) => (m === "online" ? "Onlayn" : m === "home" ? "Evdə" : "Mərkəzdə");

  return (
    <div className="space-y-6">
      <Link href="/specialist" className="text-sm font-bold text-ink-soft hover:text-primary-dark">← Panel</Link>
      <ClientHeader child={child} age={age} ag={ag} right={
        <div className="flex flex-wrap gap-2">
          <Link href={`/specialist/clients/${child.id}/report`} className="btn btn-primary">📄 Mütəxəssis hesabatı</Link>
          <Link href={`/specialist/clients/${child.id}/report?audience=parent`} className="btn btn-soft">👪 Valideyn hesabatı</Link>
          <Link href={`/specialist/clients/${child.id}/run/${next}`} className="btn btn-lav">▶ Seans {next}</Link>
        </div>
      } />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <div className="card card-pad">
          <h3 className="font-extrabold">Müraciət səbəbi</h3>
          <p className="mt-1 text-ink-soft">{child.referral || "Qeyd olunmayıb"}</p>
          <h3 className="mt-4 font-extrabold">{AGE_PROFILE[ag].title}</h3>
          <p className="text-sm text-ink-soft">{AGE_PROFILE[ag].style}</p>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{AGE_PROFILE[ag].features.map((f) => <li key={f} className="flex gap-2"><span className="text-primary">✓</span>{f}</li>)}</ul>
        </div>
        <div className="card card-pad space-y-3">
          <h3 className="font-extrabold">Valideyn bağlantısı</h3>
          <p className="text-sm text-ink-soft">Valideyn qeydiyyatdan keçib bu kodu daxil edəndə uşağın valideyn paneli açılır (mütəxəssis bölməsi valideynə görünmür).</p>
          <div className="flex items-center gap-3 rounded-2xl bg-lav/10 px-4 py-3">
            <span className="font-mono text-2xl font-black tracking-widest text-lav">{child.inviteCode}</span>
            <CopyButton text={child.inviteCode} />
          </div>
          <div className="text-sm font-bold">{child.parentId ? "✅ Valideyn hesabı bağlanıb" : "⏳ Valideyn hələ bağlanmayıb"}</div>
          <DeleteChildButton id={child.id} />
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-2xl font-black">📊 Nəticələr və inkişaf</h2>
        <ProgressCharts profile={profile} audience="specialist" />
        <TrainStrip done={done} scores={scores} />
      </section>

      <section className="card card-pad space-y-4">
        <div>
          <h2 className="text-xl font-black">🌐 Onlayn seans linki</h2>
          <p className="text-sm text-ink-soft">Linki valideynə göndərin. Açılan səhifədə yalnız ölçmə və tapşırıqlar olur; nəticə və hesabat yalnız burada görünür.</p>
        </div>
        <OnlineLinkPanel childId={child.id} childName={child.fullName} parentPhone={child.parentPhone} defaultSession={next} sessions={program.map((s) => ({ no: s.no, title: s.title, done: done.has(s.no) }))} />
        {links.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-ink-soft"><th className="py-2">Seans</th><th>Yaradılıb</th><th>Status</th><th /></tr></thead>
              <tbody>
                {links.map((l) => {
                  const st = l.completedAt ? ["Tamamlanıb", "#2f9e6e"] : l.expiresAt < new Date() ? ["Müddəti bitib", "#d9634f"] : ["Aktiv", "#8c7bd1"];
                  return (
                    <tr key={l.token} className="border-t border-line">
                      <td className="py-2 font-bold">Seans {l.sessionNo}</td><td>{fmtDate(l.createdAt)}</td>
                      <td><span className="chip" style={{ background: st[1] + "22", color: st[1] }}>{st[0]}</span></td>
                      <td className="text-right"><CopyButton text={`/online/${l.token}`} label="Linki kopyala" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-black">🗓️ 25 seanslıq proqram</h2>
        <ProgramGrid ag={ag} done={done} base={`/specialist/clients/${child.id}`} role="specialist" runs={runMap} />
      </section>

      {completedRuns.length > 0 && (
        <section className="card card-pad">
          <h2 className="mb-3 text-xl font-black">📝 Seans jurnalı</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-ink-soft"><th className="py-2">Seans</th><th>Tarix</th><th>Rejim</th><th>Müddət</th><th>Valideyn</th><th>Qeyd</th></tr></thead>
              <tbody>
                {completedRuns.sort((a, b) => b.sessionNo - a.sessionNo).slice(0, 12).map((r) => (
                  <tr key={r.id} className="border-t border-line align-top">
                    <td className="py-2 font-bold">{r.sessionNo}</td><td>{fmtDate(r.completedAt ?? r.startedAt)}</td><td>{mapMode(r.mode)}</td><td>{Math.round(r.totalSec / 60)} dəq</td>
                    <td>{r.parentPresent ? `✓ ${r.observerName ?? ""}` : "—"}</td><td className="max-w-xs text-ink-soft">{r.note ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
