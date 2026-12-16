"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import GameHost from "@/components/games/GameHost";
import { getTheme } from "@/lib/themes";
import { DOMAIN_META, AGE_GROUP_LABEL, type AgeGroup, type Outcome, type TaskConfig } from "@/lib/types";
import { scaleTask, type SessionPlan } from "@/lib/program";

interface Props {
  child: { id: number; name: string; ageText: string; ag: AgeGroup };
  plan: SessionPlan;
  mode: "center" | "home" | "online";
  token?: string;
  exitHref: string;
  fast?: boolean;
  parentName?: string;
}
type Stage = "gate" | "intro" | "play" | "result" | "rest" | "done";

export default function SessionRunner({ child, plan, mode, token, exitHref, fast, parentName }: Props) {
  const tasks = useMemo(() => plan.tasks.map((t) => (fast ? scaleTask(t, 0.08) : t)), [plan, fast]);
  const [stage, setStage] = useState<Stage>("gate");
  const [ti, setTi] = useState(0);
  const [pi, setPi] = useState(0);
  const [runId, setRunId] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [present, setPresent] = useState(false);
  const [observer, setObserver] = useState(parentName ?? "");
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [totalMin, setTotalMin] = useState(0);
  const outcomes = useRef<Record<number, Outcome[]>>({});
  const t0 = useRef(0);
  const measure = plan.kind === "measure";
  const needParent = plan.no === 1;

  useEffect(() => {
    if (stage === "gate" || stage === "done") return;
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - t0.current) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  async function api(body: Record<string, unknown>) {
    const r = await fetch("/api/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, token }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Xəta baş verdi");
    return j;
  }

  async function begin() {
    setBusy(true); setErr("");
    try {
      const j = await api({ action: "start", childId: child.id, sessionNo: plan.no, mode, parentPresent: present, observerName: observer });
      setRunId(j.runId);
      const done: number[] = j.doneIdx ?? [];
      let first = 0;
      while (done.includes(first) && first < tasks.length) first++;
      t0.current = Date.now();
      if (first >= tasks.length) { setStage("done"); void finalize(j.runId); return; }
      setTi(first); setPi(0); setStage("intro");
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  const task: TaskConfig = tasks[ti];
  const parts = task?.parts ?? (task ? [task] : []);
  const cur = parts[pi];

  async function onPartDone(o: Outcome) {
    const part = parts[pi];
    (outcomes.current[ti] ??= []).push(o);
    api({ action: "task", runId, taskIdx: ti, taskKey: part.key, mode: part.mode, domain: task.domain, title: parts.length > 1 ? `${task.title} · ${part.mode}` : task.title, ageGroup: child.ag, score: o.score, metrics: o.metrics, durationSec: o.durationSec }).catch(() => setErr("Nəticə saxlanmadı, amma davam edə bilərsən."));
    if (pi + 1 < parts.length) { setPi(pi + 1); setStage("intro"); } else setStage("result");
  }

  async function finalize(id: number | null) {
    try { const j = await api({ action: "finish", runId: id }); setTotalMin(Math.round((j.totalSec ?? 0) / 60)); } catch { /* ignore */ }
  }

  function nextTask() {
    if (ti + 1 >= tasks.length) { setStage("done"); void finalize(runId); return; }
    setTi(ti + 1); setPi(0); setStage("intro");
  }

  async function saveNote() {
    try { await api({ action: "note", runId, note }); setNoteSaved(true); } catch { setErr("Qeyd saxlanmadı"); }
  }

  const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const avgScore = (ti in outcomes.current ? outcomes.current[ti] : []).reduce((a, o) => a + o.score, 0) / Math.max(1, (outcomes.current[ti] ?? []).length);
  const starsN = avgScore >= 80 ? 3 : avgScore >= 58 ? 2 : 1;

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-5">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-sky-400 text-lg font-black text-white shadow">F+</div>
          <div className="leading-tight">
            <div className="text-sm font-extrabold text-primary-dark">Fokusplus</div>
            <div className="text-xs text-ink-soft">{child.name} · Seans {plan.no}</div>
          </div>
        </div>
        {stage !== "gate" && stage !== "done" && (
          <div className="flex items-center gap-2">
            <span className="chip bg-white text-ink-soft ring-1 ring-line">⏱ {mm(elapsed)}</span>
            <Link href={exitHref} onClick={(e) => { if (!confirm("Seansdan çıxmaq istəyirsən? Tamamlanan tapşırıqlar saxlanılıb.")) e.preventDefault(); }} className="btn btn-ghost !px-4 !py-2 text-sm">Çıx</Link>
          </div>
        )}
      </header>

      {stage !== "gate" && stage !== "done" && (
        <div className="mb-4 flex items-center gap-1.5">
          {tasks.map((t, i) => (
            <div key={t.key} className="h-2 flex-1 rounded-full transition-all" style={{ background: i < ti || (i === ti && stage === "result") ? "#3d9a94" : i === ti ? "#9fd3cf" : "#d9e6e3" }} />
          ))}
        </div>
      )}

      {err && <div className="mb-3 rounded-2xl bg-amber-50 px-4 py-2 text-sm text-amber-800 ring-1 ring-amber-200">{err}</div>}

      {stage === "gate" && (
        <div className="card card-pad fade-up space-y-5">
          <div className="flex items-start gap-4">
            <div className="floaty text-5xl">{measure ? "📋" : "🌈"}</div>
            <div>
              <h1 className="text-2xl font-extrabold">{plan.title}</h1>
              <p className="mt-1 text-ink-soft">{plan.subtitle}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="chip bg-primary-soft text-primary-dark">{AGE_GROUP_LABEL[child.ag]} proqramı</span>
                <span className="chip bg-lav/15 text-lav">~{Math.round(plan.totalSec / 60)} dəq tapşırıq</span>
                <span className="chip bg-amber-100 text-amber-700">{plan.tasks.length} tapşırıq</span>
                {fast && <span className="chip bg-rose-100 text-rose-600">Sürətli sınaq rejimi</span>}
              </div>
            </div>
          </div>
          <ol className="grid gap-2 sm:grid-cols-2">
            {plan.tasks.map((t, i) => (
              <li key={t.key} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-3 py-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl text-xl" style={{ background: DOMAIN_META[t.domain].soft }}>{t.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{i + 1}. {t.title}</div>
                  <div className="text-xs text-ink-soft">{Math.round(t.durationSec / 60)} dəq · {DOMAIN_META[t.domain].label}</div>
                </div>
              </li>
            ))}
          </ol>
          {needParent && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="mb-2 font-extrabold text-amber-800">👨‍👩‍👧 İlkin ölçmə valideynin gözü önündə aparılır</div>
              <p className="mb-3 text-sm text-amber-800/90">Valideyn uşağın yanında oturub müşahidə edir, lakin tapşırıqlarda kömək etmir və yönləndirmir. Bu, nəticələrin düzgün olmasını təmin edir.</p>
              <label className="flex cursor-pointer items-center gap-3 font-bold">
                <input type="checkbox" className="h-5 w-5 accent-teal-600" checked={present} onChange={(e) => setPresent(e.target.checked)} />
                Valideyn ölçmə zamanı iştirak edir
              </label>
              {present && (
                <div className="mt-3">
                  <label className="label">İştirak edən valideynin adı</label>
                  <input className="input" value={observer} onChange={(e) => setObserver(e.target.value)} placeholder="Ad, soyad" />
                </div>
              )}
            </div>
          )}
          {measure && !needParent && <div className="rounded-2xl bg-sky-50 p-3 text-sm text-sky-800 ring-1 ring-sky-100">Bu ölçmə seansıdır: tapşırıqlar sakit mühitdə, köməksiz icra olunmalıdır. Nəticələr ilkin ölçmə ilə müqayisə üçün istifadə olunacaq.</div>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href={exitHref} className="btn btn-ghost">← Geri</Link>
            <button className="btn btn-primary text-lg" disabled={busy || (needParent && !present)} onClick={begin}>{busy ? "Yüklənir…" : "Seansa başla ▶"}</button>
          </div>
          {needParent && !present && <p className="text-right text-xs text-ink-soft">Başlamaq üçün valideyn iştirakını təsdiqləyin.</p>}
        </div>
      )}

      {stage === "intro" && cur && (
        <div className="card card-pad fade-up space-y-5 text-center">
          <div className="floaty mx-auto flex h-24 w-24 items-center justify-center rounded-[2rem] text-6xl" style={{ background: DOMAIN_META[task.domain].soft }}>{cur.icon || task.icon}</div>
          <div>
            <div className="text-sm font-bold text-ink-soft">Tapşırıq {ti + 1}/{tasks.length}{parts.length > 1 ? ` · Hissə ${pi + 1}/${parts.length}` : ""}</div>
            <h2 className="mt-1 text-3xl font-extrabold">{parts.length > 1 ? task.title : cur.title}</h2>
            {cur.blurb && <p className="mt-1 text-ink-soft">{cur.blurb}</p>}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <span className="chip" style={{ background: DOMAIN_META[task.domain].soft, color: DOMAIN_META[task.domain].color }}>{DOMAIN_META[task.domain].icon} {DOMAIN_META[task.domain].label}</span>
            {!task.assess && <span className="chip bg-white text-ink-soft ring-1 ring-line">Səviyyə {task.level}/10</span>}
            <span className="chip bg-white text-ink-soft ring-1 ring-line">~{Math.max(1, Math.round(cur.durationSec / 60))} dəq</span>
          </div>
          <div className="rounded-3xl bg-primary-soft/70 p-5 text-left text-lg font-semibold leading-relaxed text-ink/85">
            <div className="mb-1 text-sm font-extrabold uppercase tracking-wide text-primary-dark">Necə oynanır?</div>
            {cur.how}
            {["gng", "stop", "simon", "cpt"].includes(cur.mode) && (
              <div className="mt-3 flex flex-wrap items-center gap-4 text-3xl">
                <span className="rounded-2xl bg-emerald-100 px-3 py-1">✅ {getTheme(cur.themeId).good.slice(0, cur.mode === "cpt" ? 1 : 3).join(" ")}</span>
                {cur.mode === "gng" && <span className="rounded-2xl bg-rose-100 px-3 py-1">🚫 {getTheme(cur.themeId).bad.join(" ")}</span>}
              </div>
            )}
          </div>
          <button className="btn btn-primary text-xl" onClick={() => setStage("play")}>Hazıram, başla! ▶</button>
        </div>
      )}

      {stage === "play" && cur && <GameHost key={`${cur.key}-${pi}`} cfg={cur} onDone={onPartDone} />}

      {stage === "result" && (
        <div className="card card-pad pop-in space-y-5 text-center">
          <div className="text-6xl">{task.assess ? "✅" : starsN === 3 ? "🌟" : starsN === 2 ? "⭐" : "🌱"}</div>
          <h2 className="text-3xl font-extrabold">{task.assess ? "Tapşırıq tamamlandı!" : starsN === 3 ? "Möhtəşəm!" : starsN === 2 ? "Çox yaxşı!" : "Əla cəhd!"}</h2>
          {!task.assess && (
            <div className="flex justify-center gap-2 text-5xl">
              {[1, 2, 3].map((i) => <span key={i} className={i <= starsN ? "" : "opacity-20 grayscale"}>⭐</span>)}
            </div>
          )}
          <p className="text-ink-soft">{ti + 1 >= tasks.length ? "Bu seansın son tapşırığı idi." : `Növbəti: ${tasks[ti + 1].title}`}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button className="btn btn-soft" onClick={() => setStage("rest")}>🍃 Qısa fasilə</button>
            <button className="btn btn-primary text-lg" onClick={nextTask}>{ti + 1 >= tasks.length ? "Seansı bitir" : "Davam et ▶"}</button>
          </div>
        </div>
      )}

      {stage === "rest" && (
        <div className="card card-pad fade-up space-y-6 text-center">
          <h2 className="text-2xl font-extrabold">Dərin nəfəs al…</h2>
          <div className="mx-auto flex h-56 w-56 items-center justify-center">
            <div className="h-40 w-40 rounded-full bg-gradient-to-br from-teal-200 to-violet-200" style={{ animation: "breathe 8s ease-in-out infinite" }} />
          </div>
          <style>{"@keyframes breathe{0%,100%{transform:scale(.6)}50%{transform:scale(1.25)}}"}</style>
          <p className="text-ink-soft">Hazır olanda davam et. Tələsmə.</p>
          <button className="btn btn-primary" onClick={nextTask}>Hazıram ▶</button>
        </div>
      )}

      {stage === "done" && (
        <div className="card card-pad pop-in space-y-5 text-center">
          <div className="text-7xl">🎉</div>
          <h2 className="text-3xl font-extrabold">Seans tamamlandı!</h2>
          <p className="text-lg text-ink-soft">
            {child.name}, bu gün çox yaxşı çalışdın{totalMin ? ` (${totalMin} dəqiqə fəal iş)` : ""}. {mode === "online" ? "Nəticələr mütəxəssisə göndərildi — bu səhifəni bağlaya bilərsən." : "Növbəti seansda görüşənədək!"}
          </p>
          {mode === "center" && (
            <div className="space-y-2 text-left">
              <label className="label">Mütəxəssis qeydi (ixtiyari)</label>
              <textarea className="input min-h-[90px]" value={note} onChange={(e) => { setNote(e.target.value); setNoteSaved(false); }} placeholder="Seans zamanı müşahidələr, davranış, motivasiya…" />
              <button className="btn btn-soft" onClick={saveNote}>{noteSaved ? "✓ Saxlandı" : "Qeydi saxla"}</button>
            </div>
          )}
          {mode !== "online" && <Link href={exitHref} className="btn btn-primary">Əsas səhifəyə qayıt</Link>}
        </div>
      )}
    </div>
  );
}
