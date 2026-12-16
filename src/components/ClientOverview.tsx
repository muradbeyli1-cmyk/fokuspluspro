import Link from "next/link";
import type { ChildRow } from "@/lib/data";
import type { Profile } from "@/lib/analytics";
import { AGE_GROUP_LABEL, DOMAINS, DOMAIN_META, MEASURE_SESSIONS, type AgeGroup } from "@/lib/types";
import { ageLabel, fmtDate, genderLabel } from "@/lib/age";
import { buildProgram } from "@/lib/program";
import { classify } from "@/lib/norms";
import { BandBars, CompareColumns, Gauge, LineChart, RadarChart, SessionStrip } from "./charts";

export function ClientHeader({ child, age, ag, right }: { child: ChildRow; age: number; ag: AgeGroup; right?: React.ReactNode }) {
  return (
    <div className="card card-pad flex flex-wrap items-center gap-5">
      <div className="flex h-20 w-20 items-center justify-center rounded-[1.6rem] text-4xl font-black text-white" style={{ background: child.gender === "female" ? "linear-gradient(135deg,#f3a0b8,#e46fa8)" : "linear-gradient(135deg,#7fb2ea,#4f8fd6)" }}>{child.fullName.charAt(0)}</div>
      <div className="min-w-[200px] flex-1">
        <h1 className="text-3xl font-black">{child.fullName}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
          <span className="chip bg-primary-soft text-primary-dark">{AGE_GROUP_LABEL[ag]} proqramı</span>
          <span>{ageLabel(age)} · {genderLabel(child.gender)} · Doğum: {fmtDate(child.birthDate)}</span>
        </div>
        {child.parentName && <div className="mt-1 text-sm text-ink-soft">Valideyn: {child.parentName}{child.parentPhone ? ` · ${child.parentPhone}` : ""}</div>}
      </div>
      {right}
    </div>
  );
}

export function ProgressCharts({ profile, audience }: { profile: Profile; audience: "parent" | "specialist" }) {
  const { latest, baseline, measures } = profile;
  if (!latest || !baseline) {
    return (
      <div className="card card-pad py-12 text-center">
        <div className="floaty text-6xl">📊</div>
        <h3 className="mt-3 text-xl font-extrabold">Qrafiklər ilkin ölçmədən sonra görünəcək</h3>
        <p className="mx-auto mt-1 max-w-lg text-ink-soft">Seans 1 (ilkin ölçmə) tamamlandıqdan sonra bu bölmədə norma ilə müqayisə, sahələr üzrə profil və inkişaf qrafikləri yaranacaq.</p>
      </div>
    );
  }
  const hasMore = measures.length > 1;
  const labels = DOMAINS.map((d) => DOMAIN_META[d].short);
  const icons = DOMAINS.map((d) => DOMAIN_META[d].icon);
  const vals = (m: typeof latest) => DOMAINS.map((d) => m.domains[d]?.ss ?? null);
  const cl = classify(latest.overall);
  const delta = latest.overall - baseline.overall;
  const xl = measures.map((m) => `Seans ${m.session}|${fmtDate(m.date).slice(0, 5)}`);
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
        <div className="card card-pad">
          <h3 className="font-extrabold">Ümumi fokus indeksi</h3>
          <p className="text-xs text-ink-soft">6 sahənin orta standart balı (norma = 100)</p>
          <div className="mx-auto mt-2 max-w-[280px]"><Gauge value={latest.overall} label={`Seans ${latest.session} ölçməsi`} /></div>
          {hasMore && (
            <div className="mt-2 rounded-2xl px-4 py-2.5 text-center text-sm font-bold" style={{ background: delta >= 0 ? "#dff3e8" : "#fbe3dd", color: delta >= 0 ? "#2f9e6e" : "#d9634f" }}>
              İlkin ölçmə ilə müqayisədə {delta >= 0 ? "+" : ""}{delta.toFixed(1)} bal
            </div>
          )}
          <div className="mt-2 text-center text-xs font-semibold" style={{ color: cl.color }}>{cl.label}</div>
        </div>
        <div className="card card-pad">
          <h3 className="font-extrabold">Profil: {hasMore ? "ilkin ölçmə və son ölçmə" : "ilkin ölçmə"}</h3>
          <p className="text-xs text-ink-soft">Yaşıl zona — yaş və cinsə görə norma diapazonu (90–110)</p>
          <div className="mx-auto max-w-[420px]">
            <RadarChart labels={labels} icons={icons} size={420} series={[
              ...(hasMore ? [{ name: "İlkin", color: "#8c7bd1", values: vals(baseline), dashed: true }] : []),
              { name: "Son", color: "#2f9e9a", values: vals(latest) },
            ]} />
          </div>
          <div className="flex justify-center gap-4 text-xs font-bold">
            {hasMore && <span className="flex items-center gap-1.5"><span className="h-0.5 w-5 border-t-2 border-dashed border-[#8c7bd1]" />İlkin ölçmə</span>}
            <span className="flex items-center gap-1.5"><span className="h-1 w-5 rounded bg-[#2f9e9a]" />{hasMore ? "Son ölçmə" : "Cari nəticə"}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card card-pad">
          <h3 className="mb-2 font-extrabold">Sahələr üzrə standart bal</h3>
          <BandBars items={DOMAINS.filter((d) => latest.domains[d]).map((d) => ({ label: DOMAIN_META[d].label, icon: DOMAIN_META[d].icon, color: DOMAIN_META[d].color, value: latest.domains[d]!.ss, baseline: hasMore ? baseline.domains[d]?.ss ?? null : null, sub: `${latest.domains[d]!.pct}-ci percentil` }))} width={560} rowH={52} labelW={140} />
          <div className="mt-1 flex flex-wrap gap-3 text-[11px] font-semibold text-ink-soft">
            <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-[#f6d3cb]" />&lt;80</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-[#f8e6bf]" />80–89</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-[#cdebd9]" />90–110 norma</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded bg-[#bfe3e6]" />&gt;110</span>
            {hasMore && <span className="text-lav">◍ bənövşəyi nöqtə — ilkin ölçmə</span>}
          </div>
        </div>
        <div className="card card-pad">
          <h3 className="mb-2 font-extrabold">İnkişaf dinamikası (hər 5 seansdan bir)</h3>
          <LineChart xLabels={xl} width={560} height={300} legend={false} showValues={false} series={[
            ...DOMAINS.filter((d) => measures.some((m) => m.domains[d])).map((d) => ({ name: DOMAIN_META[d].short, color: DOMAIN_META[d].color, values: measures.map((m) => m.domains[d]?.ss ?? null), width: 2.4 })),
            { name: "İndeks", color: "#24403f", values: measures.map((m) => m.overall), width: 4 },
          ]} />
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold">
            {DOMAINS.map((d) => <span key={d} className="flex items-center gap-1"><i className="inline-block h-2 w-4 rounded" style={{ background: DOMAIN_META[d].color }} />{DOMAIN_META[d].short}</span>)}
            <span className="flex items-center gap-1"><i className="inline-block h-2 w-4 rounded bg-[#24403f]" />Ümumi indeks</span>
          </div>
        </div>
      </div>

      {hasMore && (
        <div className="card card-pad">
          <h3 className="mb-1 font-extrabold">İlkin ölçmə ↔ son ölçmə</h3>
          <p className="mb-2 text-xs text-ink-soft">{audience === "parent" ? "Hər sahədə uşağınızın başlanğıc və hazırkı səviyyəsi" : "Standart ballar: bənövşəyi — Seans 1, rəngli — Seans " + latest.session}</p>
          <CompareColumns rows={DOMAINS.filter((d) => latest.domains[d]).map((d) => ({ label: DOMAIN_META[d].short, icon: DOMAIN_META[d].icon, color: DOMAIN_META[d].color, baseline: baseline.domains[d]?.ss ?? null, latest: latest.domains[d]!.ss }))} width={900} height={290} />
        </div>
      )}
    </div>
  );
}

export function ProgramGrid({
  ag, done, base, role, runs,
}: {
  ag: AgeGroup; done: Set<number>; base: string; role: "specialist" | "parent"; runs?: Record<number, { date: Date; mode: string }>;
}) {
  const program = buildProgram(ag);
  let next = 1;
  while (done.has(next) && next <= 25) next++;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {program.map((s) => {
        const isDone = done.has(s.no), isNext = s.no === next, isM = MEASURE_SESSIONS.includes(s.no);
        const canStart = role === "specialist" || !isM;
        return (
          <div key={s.no} className={`card relative overflow-hidden p-4 ${isNext ? "ring-2 ring-primary/50" : ""}`}>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg font-black text-white" style={{ background: isDone ? "linear-gradient(135deg,#4aa8a1,#3d9a94)" : isM ? "linear-gradient(135deg,#a89be0,#8c7bd1)" : "#cfdcd9" }}>{isDone ? "✓" : s.no}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-extrabold">{isM ? s.title : `Seans ${s.no} · Səviyyə ${s.level}/10`}</div>
                <div className="text-xs text-ink-soft">{isM ? `Seans ${s.no} · ölçmə` : "Məşq"} · {Math.round(s.totalSec / 60)} dəq · {s.tasks.length} tapşırıq</div>
                {isDone && runs?.[s.no] && <div className="text-xs font-semibold text-primary-dark">{fmtDate(runs[s.no].date)} · {runs[s.no].mode === "online" ? "onlayn" : runs[s.no].mode === "home" ? "evdə" : "mərkəzdə"}</div>}
              </div>
              {isM && <span className="chip bg-lav/15 text-lav">📏 ölçmə</span>}
            </div>
            {role === "specialist" && (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-xs font-bold text-ink-soft">Tapşırıqlar</summary>
                <ol className="mt-2 space-y-1">
                  {s.tasks.map((t) => <li key={t.key} className="flex items-center gap-2 text-xs"><span>{t.icon}</span><span className="flex-1 truncate">{t.title}</span><span className="text-ink-soft">{Math.round(t.durationSec / 60)}′</span></li>)}
                </ol>
              </details>
            )}
            <div className="mt-3 flex gap-2">
              {canStart ? (
                <Link href={`${base}/run/${s.no}`} className={`btn flex-1 !py-2 text-sm ${isNext ? "btn-primary" : "btn-ghost"}`}>{isDone ? "Təkrar" : role === "parent" ? "Evdə başla" : "Başlat"}</Link>
              ) : (
                <div className="flex-1 rounded-full bg-slate-50 py-2 text-center text-xs font-bold text-ink-soft">Mərkəzdə / onlayn link ilə</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TrainStrip({ done, scores }: { done: Set<number>; scores: Record<number, number> }) {
  return (
    <div className="card card-pad">
      <h3 className="mb-1 font-extrabold">25 seans — gedişat</h3>
      <p className="mb-2 text-xs text-ink-soft">Sütun hündürlüyü seansın orta performansını göstərir. Bənövşəyi — ölçmə seansları.</p>
      <SessionStrip done={done} measure={MEASURE_SESSIONS} scores={scores} width={900} />
    </div>
  );
}
