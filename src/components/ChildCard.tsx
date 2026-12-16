import Link from "next/link";
import { AGE_GROUP_LABEL, type AgeGroup, MEASURE_SESSIONS } from "@/lib/types";
import { ageLabel, genderLabel } from "@/lib/age";
import { classify } from "@/lib/norms";
import type { Profile } from "@/lib/analytics";
import { Donut, Sparkline } from "./charts";

export function ChildCard({
  name, age, ag, gender, done, next, profile, href, runHref, role,
}: {
  name: string; age: number; ag: AgeGroup; gender: string; done: number; next: number; profile: Profile; href: string; runHref: string; role: "specialist" | "parent";
}) {
  const overall = profile.latest?.overall;
  const cl = overall ? classify(overall) : null;
  const isMeasureNext = MEASURE_SESSIONS.includes(next);
  return (
    <div className="card card-pad fade-up flex flex-col gap-4 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-start gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-black text-white" style={{ background: gender === "female" ? "linear-gradient(135deg,#f3a0b8,#e46fa8)" : "linear-gradient(135deg,#7fb2ea,#4f8fd6)" }}>
          {name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <Link href={href} className="block truncate text-lg font-extrabold hover:text-primary-dark">{name}</Link>
          <div className="text-sm text-ink-soft">{ageLabel(age)} · {genderLabel(gender)}</div>
          <span className="chip mt-1 bg-primary-soft text-primary-dark">{AGE_GROUP_LABEL[ag]}</span>
        </div>
        <Donut value={(done / 25) * 100} color="#3d9a94" size={70}><span className="text-sm">{done}/25</span></Donut>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
        <div>
          <div className="text-xs font-bold text-ink-soft">Fokus indeksi</div>
          {overall && cl ? <div className="text-2xl font-black" style={{ color: cl.color }}>{overall.toFixed(0)} <span className="text-xs font-bold">{cl.label}</span></div> : <div className="text-sm font-bold text-ink-soft">Ölçmə gözlənilir</div>}
        </div>
        <Sparkline values={profile.measures.map((m) => m.overall)} color={cl?.color ?? "#9fb5b2"} />
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        {done >= 25 ? (
          <Link href={href} className="btn btn-soft flex-1">Proqram tamamlanıb ✓</Link>
        ) : (
          <Link href={runHref} className="btn btn-primary flex-1">▶ Seans {next}{isMeasureNext ? " (ölçmə)" : ""}</Link>
        )}
        <Link href={href} className="btn btn-ghost">{role === "specialist" ? "Aç" : "Nəticələr"}</Link>
      </div>
    </div>
  );
}
