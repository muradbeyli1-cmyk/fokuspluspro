"use client";
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";
import type { GameProps, TaskConfig } from "@/lib/types";
import { getTheme } from "@/lib/themes";
import { Stage, Stars, TimeBar, beep, clamp, lerp, mean, rand, randInt, sd, useClock, useTimers } from "./gamekit";

interface TS {
  final?: () => void;
  devs: number[]; sdev: number[]; beats: number; interval: number;
  echoErr: number[]; swErr: number[]; coErr: number[];
  ok: number; bad: number; holdErr: number[]; match: number; samples: number; steps: number; stepsDone: number;
}
type St = MutableRefObject<TS>;
interface SubProps { cfg: TaskConfig; lvl: number; st: St; end: () => void; ping: () => void }

export default function TimingEngine({ cfg, onDone }: GameProps) {
  const theme = getTheme(cfg.themeId);
  const st = useRef<TS>({ devs: [], sdev: [], beats: 0, interval: 800, echoErr: [], swErr: [], coErr: [], ok: 0, bad: 0, holdErr: [], match: 0, samples: 0, steps: 1, stepsDone: 0 });
  const [stars, setStars] = useState(0);
  const doneRef = useRef(false);
  const t0 = useRef(0);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const s = st.current;
    s.final?.();
    const m: Record<string, number> = {};
    let score = 0;
    switch (cfg.mode) {
      case "sync": {
        const dev = s.devs.length ? mean(s.devs) : s.interval / 2;
        m.syncDev = dev; m.syncSd = sd(s.sdev); m.within80 = s.devs.length ? (s.devs.filter((d) => d <= 80).length / s.devs.length) * 100 : 0;
        score = 100 * (1 - dev / (s.interval * 0.4));
        break;
      }
      case "echo": { const e = s.echoErr.length ? mean(s.echoErr) : 0.6; m.echoErr = e * 100; score = 100 * (1 - e / 0.5); break; }
      case "stopwatch": { const e = s.swErr.length ? mean(s.swErr) : 0.6; m.timeErr = e * 100; score = 100 - e * 160; break; }
      case "coincide": { const e = s.coErr.length ? mean(s.coErr) : 500; m.coErr = e; score = 100 * (1 - e / 350); break; }
      case "slow": { const tot = s.ok + s.bad; m.slowAcc = tot ? (s.ok / tot) * 100 : 0; score = m.slowAcc; break; }
      case "hold": { const tot = s.ok + s.bad; m.holdErr = s.holdErr.length ? mean(s.holdErr) * 100 : 0; score = tot ? (s.ok / tot) * 100 : 0; break; }
      case "breath": { m.match = s.samples ? (s.match / s.samples) * 100 : 0; score = m.match; break; }
      case "scan": { score = 100 * (s.stepsDone / Math.max(1, s.steps)); m.stepsDone = s.stepsDone; break; }
    }
    onDone({ score: Math.round(clamp(score, 0, 100)), durationSec: Math.max(1, (performance.now() - t0.current) / 1000), metrics: { ...m, ok: s.ok, bad: s.bad } });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { frac } = useClock(cfg.durationSec, finish);
  useEffect(() => { t0.current = performance.now(); }, []);
  const props: SubProps = { cfg, lvl: cfg.p, st, end: finish, ping: () => setStars((x) => x + 1) };
  const calm = ["breath", "scan", "hold", "slow"].includes(cfg.mode);

  return (
    <div className="space-y-3">
      <TimeBar frac={frac} color={calm ? "#8c7bd1" : "#3d9a94"} left={!cfg.assess ? <Stars n={stars} /> : undefined} />
      <Stage hue={calm ? 230 : theme.hue} className="min-h-[440px]">
        <div className="flex min-h-[440px] flex-col items-center justify-center gap-3 p-5">
          {cfg.mode === "sync" && <Sync {...props} />}
          {cfg.mode === "echo" && <Echo {...props} />}
          {cfg.mode === "stopwatch" && <Stopwatch {...props} />}
          {cfg.mode === "coincide" && <Coincide {...props} />}
          {cfg.mode === "slow" && <Slow {...props} />}
          {cfg.mode === "hold" && <Hold {...props} />}
          {cfg.mode === "breath" && <Breath {...props} />}
          {cfg.mode === "scan" && <Scan {...props} duration={cfg.durationSec} />}
        </div>
      </Stage>
    </div>
  );
}

/* ---------- Metronom rəqsi ---------- */
function Sync({ cfg, lvl, st, end, ping }: SubProps) {
  const assess = cfg.assess;
  const kid = cfg.ag === "g5_9";
  const I = assess ? { g5_9: 900, g9_12: 800, g12_15: 700, g15p: 650 }[cfg.ag] : Math.max(kid ? 720 : 520, lerp(1000, 560, lvl));
  const lead = 4, scored = 24;
  const later = useTimers();
  const [pulse, setPulse] = useState({ k: 0, muted: false, lead: true });
  const [fb, setFb] = useState("");
  const beats = useRef<number[]>([]);
  const taps = useRef<number[]>([]);
  const t0 = useRef(0);
  st.current.interval = I;

  useEffect(() => {
    let alive = true;
    t0.current = performance.now() + 1000;
    const muteAt = (k: number) => !assess && lvl > 0.5 && k >= lead && (k - lead) % 28 >= 12 && (k - lead) % 28 < 20;
    const tick = (k: number) => {
      if (!alive) return;
      const now = performance.now();
      const muted = muteAt(k);
      if (!muted) beep(k % 4 === 0 ? 1000 : 760, 70, 0.22, "triangle");
      if (k >= lead) beats.current.push(now);
      setPulse({ k, muted, lead: k < lead });
      if (assess && k >= lead + scored - 1) { later(() => { if (alive) end(); }, I * 0.8); return; }
      later(() => tick(k + 1), t0.current + (k + 1) * I - performance.now());
    };
    later(() => tick(0), t0.current - performance.now());
    st.current.final = () => {
      const devs: number[] = [], sdev: number[] = [];
      for (const b of beats.current) {
        let best = Infinity, bd = 0;
        for (const t of taps.current) { const d = t - b; if (Math.abs(d) < best) { best = Math.abs(d); bd = d; } }
        if (best <= I / 2) { devs.push(best); sdev.push(bd); } else devs.push(Math.min(I / 2, 400));
      }
      st.current.devs = devs; st.current.sdev = sdev;
    };
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = () => {
    const now = performance.now();
    taps.current.push(now);
    if (now < t0.current - 200) return;
    const k = Math.round((now - t0.current) / I);
    const dev = now - (t0.current + k * I);
    if (!assess) {
      if (Math.abs(dev) < 70) { setFb("Əla! 🎯"); ping(); } else setFb(dev < 0 ? "Bir az tez ⏩" : "Bir az gec ⏪");
      later(() => setFb(""), 500);
    }
  };
  return (
    <div className="no-select flex w-full flex-1 cursor-pointer flex-col items-center justify-center gap-6 py-6" onPointerDown={tap}>
      <div className="text-lg font-extrabold text-ink/70">{pulse.lead ? "Əvvəlcə dinlə…" : pulse.muted ? "Səs sönüb — tempi özün saxla!" : "Döyüntü ilə birlikdə toxun!"}</div>
      <div
        key={pulse.k}
        className="flex h-44 w-44 items-center justify-center rounded-full text-6xl text-white"
        style={{
          background: pulse.muted ? "transparent" : "radial-gradient(circle,#b3a6ea,#8c7bd1)",
          border: pulse.muted ? "6px dashed #8c7bd1" : "none",
          animation: "pop-in .22s ease-out",
          boxShadow: pulse.muted ? "none" : "0 0 50px rgba(140,123,209,.55)",
        }}
      >
        {pulse.muted ? "" : "🎵"}
      </div>
      <div className="h-8 text-xl font-extrabold text-primary-dark">{fb}</div>
      <div className="rounded-full bg-white/80 px-6 py-3 text-lg font-extrabold text-ink/70">TOXUN</div>
    </div>
  );
}

/* ---------- Ritm əks-sədası ---------- */
function Echo({ cfg, lvl, st, ping }: SubProps) {
  const kid = cfg.ag === "g5_9";
  const later = useTimers();
  const [phase, setPhase] = useState<"listen" | "repeat" | "fb">("listen");
  const [lit, setLit] = useState(false);
  const [msg, setMsg] = useState("");
  const [round, setRound] = useState(0);
  const R = useRef({ pat: [] as number[], taps: [] as number[], id: 0, idle: 0 });
  const sleep = (ms: number) => new Promise<void>((r) => later(r, ms));

  const evaluate = () => {
    const r = R.current;
    const gaps = r.taps.slice(1).map((t, i) => t - r.taps[i]);
    const sumU = gaps.reduce((a, b) => a + b, 0), sumP = r.pat.reduce((a, b) => a + b, 0);
    const scale = sumU / sumP || 1;
    const err = mean(gaps.map((g, i) => Math.abs(g / scale - r.pat[i]) / r.pat[i]));
    st.current.echoErr.push(err);
    const ok = err < 0.3;
    if (ok) { ping(); st.current.ok++; } else st.current.bad++;
    setMsg(ok ? "Mükəmməl ritm! 🥁" : "Yaxşı cəhd! Növbəti ritmə keçək 💛");
    setPhase("fb");
    later(() => setRound((x) => x + 1), 1400);
  };

  useEffect(() => {
    const r = R.current;
    const id = ++r.id;
    const m = 3 + Math.floor(clamp(lvl + round * 0.03, 0, 1) * 4);
    const set = kid ? [450, 900] : [300, 600, 900];
    r.pat = Array.from({ length: m - 1 }, () => set[randInt(0, set.length - 1)]);
    r.taps = [];
    setPhase("listen"); setMsg("Dinlə və izlə…");
    (async () => {
      await sleep(900);
      for (let i = 0; i < m; i++) {
        if (R.current.id !== id) return;
        setLit(true); beep(660, 120, 0.22, "triangle"); await sleep(140);
        setLit(false);
        if (i < m - 1) await sleep(r.pat[i] - 140);
      }
      if (R.current.id !== id) return;
      setMsg("Sənin növbən! Eyni ritmi təkrarla"); setPhase("repeat");
      const watch = () => {
        later(() => {
          if (R.current.id !== id) return;
          const last = R.current.taps[R.current.taps.length - 1] ?? 0;
          if (performance.now() - (last || R.current.idle) > 4500) { st.current.echoErr.push(0.6); st.current.bad++; setMsg("Vaxt bitdi, yenisinə keçək"); setPhase("fb"); later(() => setRound((x) => x + 1), 1200); }
          else watch();
        }, 600);
      };
      R.current.idle = performance.now(); watch();
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const tap = () => {
    const r = R.current;
    if (phase !== "repeat") return;
    r.taps.push(performance.now()); beep(660, 100, 0.22, "triangle");
    setLit(true); later(() => setLit(false), 120);
    if (r.taps.length === r.pat.length + 1) evaluate();
  };
  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-6">
      <div className="text-xl font-extrabold text-ink/75">{msg}</div>
      <button onPointerDown={tap} className="no-select h-44 w-44 rounded-full text-6xl transition-all" style={{ background: lit ? "radial-gradient(circle,#ffd7c9,#e9825f)" : "radial-gradient(circle,#fff,#e8e4f7)", boxShadow: lit ? "0 0 60px rgba(233,130,95,.7)" : "0 10px 30px -12px rgba(0,0,0,.35)", transform: lit ? "scale(1.08)" : "scale(1)" }}>🔔</button>
      <div className="text-sm text-ink/50">{phase === "listen" ? "Hələ toxunma — yalnız dinlə" : phase === "repeat" ? "Dairəyə toxun" : ""}</div>
    </div>
  );
}

/* ---------- Gizli saniyə ---------- */
function Stopwatch({ cfg, lvl, st, end, ping }: SubProps) {
  const kid = cfg.ag === "g5_9";
  const targets = useRef<number[]>(cfg.assess ? (kid ? [2, 4, 6, 8] : [3, 5, 8, 10]) : []);
  const [idx, setIdx] = useState(0);
  const [T, setT] = useState(() => cfg.assess ? targets.current[0] : kid ? 3 : 3);
  const [phase, setPhase] = useState<"ready" | "run" | "fb">("ready");
  const [now, setNow] = useState(0);
  const [msg, setMsg] = useState("");
  const startRef = useRef(0);
  const later = useTimers();
  const hideAfter = cfg.assess ? 1000 : lerp(2000, 400, lvl);

  useEffect(() => {
    if (phase !== "run") return;
    const id = window.setInterval(() => setNow(performance.now() - startRef.current), 60);
    return () => window.clearInterval(id);
  }, [phase]);

  const start = () => { startRef.current = performance.now(); setNow(0); setPhase("run"); };
  const stop = () => {
    const t = (performance.now() - startRef.current) / 1000;
    const err = Math.abs(t - T) / T;
    st.current.swErr.push(err);
    if (err < 0.15) ping();
    setMsg(`${t.toFixed(1)} san — hədəf ${T} san`);
    setPhase("fb");
    later(() => {
      const n = idx + 1;
      if (cfg.assess && n >= targets.current.length) { end(); return; }
      setIdx(n);
      setT(cfg.assess ? targets.current[n] : clamp(Math.round(lerp(2, kid ? 8 : 14, lvl) * rand(0.8, 1.2)), 2, 20));
      setPhase("ready");
    }, 1900);
  };
  const visible = phase === "run" && now < hideAfter;
  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-5">
      <div className="text-2xl font-extrabold text-ink/75">Hədəf: <span className="text-4xl text-lav">{T}</span> saniyə</div>
      <div className="relative flex h-48 w-48 items-center justify-center rounded-full bg-white/80 shadow-inner">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#e5e0f6" strokeWidth="8" />
          {visible && <circle cx="50" cy="50" r="44" fill="none" stroke="#8c7bd1" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${Math.min(1, now / 1000 / T) * 276} 276`} />}
        </svg>
        <div className="text-center">
          {phase === "run" ? (visible ? <span className="text-4xl font-black">{(now / 1000).toFixed(1)}</span> : <span className="text-5xl">🙈</span>) : phase === "fb" ? <span className="text-lg font-extrabold">{msg}</span> : <span className="text-5xl">⏳</span>}
        </div>
      </div>
      {phase === "ready" && <button onPointerDown={start} className="btn btn-lav no-select text-xl">Başla</button>}
      {phase === "run" && <button onPointerDown={stop} className="btn no-select bg-rose-400 text-xl text-white shadow-lg">Dayan!</button>}
      {phase === "fb" && <div className="h-12" />}
    </div>
  );
}

/* ---------- Vaxtında tut ---------- */
function Coincide({ cfg, lvl, st, ping }: SubProps) {
  const ballRef = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState("Hazır ol…");
  const [round, setRound] = useState(0);
  const R = useRef({ start: 0, Tt: 2000, resolved: false, z: 0.8 });
  const later = useTimers();
  const tunnel = lvl + round * 0.01 > 0.4;
  const L = clamp(lvl + round * 0.012, 0, 1);

  useEffect(() => {
    const r = R.current;
    const Tt = lerp(2800, 1300, L) * rand(0.9, 1.1);
    r.Tt = Tt; r.resolved = false;
    let raf = 0;
    const go = () => {
      r.start = performance.now();
      setMsg("Hədəf xəttinə çatanda toxun!");
      const frame = () => {
        const x = (performance.now() - r.start) / Tt;
        if (ballRef.current) {
          ballRef.current.style.left = `${x * 100}%`;
          ballRef.current.style.opacity = tunnel && x > 0.36 && x < 0.7 ? "0" : "1";
        }
        if (x > 1.08 && !r.resolved) {
          r.resolved = true; st.current.coErr.push(500); st.current.bad++;
          setMsg("Keçdi! Növbəti topa hazır ol");
          later(() => setRound((n) => n + 1), 1000);
          return;
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    if (ballRef.current) { ballRef.current.style.left = "0%"; ballRef.current.style.opacity = "1"; }
    later(go, 800);
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);

  const tap = () => {
    const r = R.current;
    if (r.resolved || !r.start || performance.now() - r.start < 150) return;
    r.resolved = true;
    const err = performance.now() - (r.start + r.z * r.Tt);
    st.current.coErr.push(Math.min(500, Math.abs(err)));
    if (Math.abs(err) < 130) { ping(); st.current.ok++; setMsg("Tam vaxtında! 🎯"); } else { st.current.bad++; setMsg(err < 0 ? "Bir az tez idi ⏩" : "Bir az gec idi ⏪"); }
    if (ballRef.current) ballRef.current.style.opacity = "1";
    later(() => setRound((n) => n + 1), 1100);
  };
  return (
    <div className="no-select flex w-full flex-1 cursor-pointer flex-col items-center justify-center gap-6" onPointerDown={tap}>
      <div className="text-xl font-extrabold text-ink/75">{msg}</div>
      <div className="relative h-40 w-full max-w-xl overflow-hidden rounded-3xl bg-white/70">
        <div className="absolute inset-y-0 w-2 bg-primary/70" style={{ left: "80%" }} />
        <div className="absolute inset-y-4 w-16 -translate-x-1/2 rounded-2xl border-4 border-dashed border-primary/60" style={{ left: "80%" }} />
        {tunnel && <div className="absolute inset-y-2 rounded-2xl bg-slate-300/80 text-center text-xs font-bold leading-[8rem] text-slate-500" style={{ left: "36%", width: "34%" }}>tunel</div>}
        <div ref={ballRef} className="absolute top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full text-4xl leading-[3.5rem]" style={{ left: "0%" }}>🏀</div>
      </div>
      <div className="rounded-full bg-white/80 px-6 py-3 text-lg font-extrabold text-ink/70">İstənilən yerə toxun</div>
    </div>
  );
}

/* ---------- Tısbağa yarışı ---------- */
function Slow({ cfg, lvl, st, ping }: SubProps) {
  const kid = cfg.ag === "g5_9";
  const T = clamp(lerp(1.2, 4, lvl), 1.2, kid ? 3 : 4);
  const [pos, setPos] = useState(0);
  const [tick, setTick] = useState(0);
  const [msg, setMsg] = useState(`Hər addım arasında ${T.toFixed(1)} san gözlə`);
  const last = useRef(performance.now());
  const STEPS = 10;
  const tap = () => {
    const now = performance.now();
    const gap = (now - last.current) / 1000;
    last.current = now;
    setTick((x) => x + 1);
    if (gap < T) { st.current.bad++; setMsg("Çox tez! Yavaşla 🐢"); return; }
    st.current.ok++; ping();
    setMsg(gap > T * 2.5 ? "Əla səbir! 🌿" : "Mükəmməl addım! ✨");
    setPos((p) => (p + 1 >= STEPS ? 0 : p + 1));
  };
  return (
    <div className="no-select flex w-full flex-1 cursor-pointer flex-col items-center justify-center gap-6" onPointerDown={tap}>
      <div className="text-xl font-extrabold text-ink/75">{msg}</div>
      <div className="relative h-24 w-full max-w-xl rounded-3xl bg-gradient-to-r from-emerald-100 to-emerald-200">
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-4xl">🏁</div>
        <div className="absolute top-1/2 -translate-y-1/2 text-5xl transition-all duration-700" style={{ left: `${3 + (pos / STEPS) * 80}%` }}>🐢</div>
      </div>
      <div className="h-3 w-64 overflow-hidden rounded-full bg-white/80">
        <div key={tick} className="h-full rounded-full bg-lav" style={{ animation: `grow ${T}s linear forwards` }} />
      </div>
      <style>{"@keyframes grow{from{width:0}to{width:100%}}"}</style>
      <div className="rounded-full bg-white/80 px-6 py-3 text-lg font-extrabold text-ink/70">Bar dolanda toxun</div>
    </div>
  );
}

/* ---------- Sehrli balon ---------- */
function Hold({ cfg, lvl, st, ping }: SubProps) {
  const kid = cfg.ag === "g5_9";
  const hidden = lvl > 0.5;
  const [round, setRound] = useState(0);
  const D = clamp(lerp(3, 16, lvl) + (round % 3) * 0.7, 2, kid ? 9 : 18);
  const [t, setT] = useState(0);
  const [holding, setHolding] = useState(false);
  const [msg, setMsg] = useState(hidden ? `${D.toFixed(0)} saniyə saxla (sayğac gizlidir) və burax` : `Balonu ${D.toFixed(0)} saniyə saxla`);
  const R = useRef({ start: 0, on: false, D });
  const later = useTimers();
  R.current.D = D;

  useEffect(() => {
    if (!holding) return;
    const id = window.setInterval(() => setT((performance.now() - R.current.start) / 1000), 50);
    return () => window.clearInterval(id);
  }, [holding]);

  useEffect(() => {
    const up = () => {
      const r = R.current;
      if (!r.on) return;
      r.on = false; setHolding(false);
      const held = (performance.now() - r.start) / 1000;
      const d = r.D;
      const ok = hidden ? Math.abs(held - d) <= 0.25 * d : held >= d && held <= d + 5;
      st.current.holdErr.push(Math.abs(held - d) / d);
      if (ok) { st.current.ok++; ping(); setMsg(hidden ? `Bəs ${held.toFixed(1)} san! Əla! 🎈` : "Balon tam şişdi! 🎈"); }
      else { st.current.bad++; setMsg(held < d ? (hidden ? `${held.toFixed(1)} san — bir az tez burax…` : "Bir az tez buraxdın, yenə cəhd 💛") : `${held.toFixed(1)} san — bir az gec`); }
      later(() => { setT(0); setRound((x) => x + 1); }, 1300);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { setMsg(hidden ? `${D.toFixed(0)} saniyə saxla (sayğac gizlidir) və burax` : `Balonu ${D.toFixed(0)} saniyə saxla`); }, [round, D, hidden]);

  const down = () => { if (R.current.on) return; R.current = { ...R.current, start: performance.now(), on: true }; setHolding(true); setT(0); };
  const prog = hidden ? Math.min(0.7, t / D) : Math.min(1.05, t / D);
  return (
    <div className="no-select flex w-full flex-1 flex-col items-center justify-center gap-6">
      <div className="text-xl font-extrabold text-ink/75">{msg}</div>
      <button onPointerDown={down} className="relative flex h-64 w-64 items-end justify-center" style={{ touchAction: "none" }}>
        <div className="flex items-center justify-center rounded-full text-white transition-all duration-100" style={{ width: 90 + prog * 150, height: 100 + prog * 160, background: "radial-gradient(circle at 35% 30%,#ffc3d6,#e46fa8)", boxShadow: holding ? "0 0 50px rgba(228,111,168,.55)" : "0 10px 24px -10px rgba(0,0,0,.4)", fontSize: 30 + prog * 40 }}>🎈</div>
      </button>
      {!hidden && <div className="h-3 w-64 overflow-hidden rounded-full bg-white/80"><div className="h-full rounded-full bg-pink-400" style={{ width: `${Math.min(100, (t / D) * 100)}%` }} /></div>}
      <div className="text-sm text-ink/50">Balonun üstündə barmağını/siçanı basılı saxla</div>
    </div>
  );
}

/* ---------- Nəfəs dənizi ---------- */
function Breath({ cfg, lvl, st }: SubProps) {
  const kid = cfg.ag === "g5_9";
  const pat = kid
    ? lvl < 0.3 ? [3, 0, 3] : lvl < 0.6 ? [3, 1, 4] : lvl < 0.85 ? [4, 1, 5] : [4, 2, 6]
    : lvl < 0.25 ? [3, 0, 3] : lvl < 0.5 ? [4, 1, 4] : lvl < 0.75 ? [4, 2, 6] : [4, 4, 6];
  const cyc = pat[0] + pat[1] + pat[2];
  const [view, setView] = useState({ label: "Hazır ol…", scale: 0.55, ph: 3, pressed: false });
  const pressed = useRef(false);
  const t0 = useRef(performance.now() + 3000);

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = (performance.now() - t0.current) / 1000;
      if (t < 0) { setView((v) => ({ ...v, label: "Hazır ol…", ph: 3, pressed: pressed.current })); return; }
      const c = t % cyc;
      let ph = 0, label = "Nəfəs al 🌬️", scale = 0.55 + 0.45 * (c / pat[0]), pt = c;
      if (c >= pat[0] && c < pat[0] + pat[1]) { ph = 1; label = "Saxla ✨"; scale = 1; pt = c - pat[0]; }
      else if (c >= pat[0] + pat[1]) { ph = 2; pt = c - pat[0] - pat[1]; label = "Nəfəs ver 🍃"; scale = 1 - 0.45 * (pt / pat[2]); }
      if (pt > 0.6) { st.current.samples++; if ((ph < 2) === pressed.current) st.current.match++; }
      setView({ label, scale, ph, pressed: pressed.current });
    }, 100);
    return () => window.clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (v: boolean) => { pressed.current = v; };
  useEffect(() => {
    const up = () => set(false);
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);
  return (
    <div className="no-select flex w-full flex-1 flex-col items-center justify-center gap-6" onPointerDown={() => set(true)} style={{ touchAction: "none" }}>
      <div className="text-2xl font-extrabold text-ink/75">{view.label}</div>
      <div className="flex h-72 w-72 items-center justify-center">
        <div className="rounded-full transition-[width,height] duration-100" style={{ width: 280 * view.scale, height: 280 * view.scale, background: view.pressed ? "radial-gradient(circle,#c9f0ea,#6cc3bb)" : "radial-gradient(circle,#e8e4f7,#b9aef0)", boxShadow: view.pressed ? "0 0 60px rgba(108,195,187,.6)" : "0 0 40px rgba(140,123,209,.35)" }} />
      </div>
      <div className="max-w-sm text-center text-sm text-ink/55">Dairə böyüyəndə (və dayananda) barmağını basılı saxla. Kiçilməyə başlayanda burax.</div>
    </div>
  );
}

/* ---------- Bədən səyahəti ---------- */
const STEPS = [
  "Ayaq barmaqlarını hiss et… yumşaq və rahat.",
  "Ayaqlarının yerə toxunduğunu hiss et.",
  "Dizlərini boşalt, ağırlığı burax.",
  "Qarnının nəfəslə yavaşca qalxıb endiyini izlə.",
  "Çiyinlərini yavaşca aşağı sal.",
  "Əllərini və barmaqlarını yumşaq burax.",
  "Çənəni və dodaqlarını boşalt.",
  "Gözlərinin ətrafını rahatlat.",
  "Alnını hamarla, qaşlarını boşalt.",
  "Bütün bədənin rahat və ağırdır.",
  "Dərin nəfəs al və gülümsə.",
  "Yavaşca gözlərini aç — hazırsan.",
];
function Scan({ st, end, ping, duration }: SubProps & { duration: number }) {
  const n = clamp(Math.floor(duration / 18), 4, 12);
  const per = (duration * 1000) / n;
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const idx = useRef(0);
  const later = useTimers();
  st.current.steps = n;
  const stepTexts = STEPS.filter((_, k) => n >= 12 || k % Math.ceil(12 / n) === 0).slice(0, n);

  useEffect(() => {
    setReady(false);
    const a = later(() => setReady(true), Math.min(6000, per * 0.4));
    const b = later(() => advance(), per);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  const advance = () => {
    if (idx.current !== i && idx.current > i) return;
    st.current.stepsDone = idx.current + 1; ping();
    if (idx.current + 1 >= n) { later(end, 600); return; }
    idx.current++; setI(idx.current);
  };
  return (
    <div className="flex w-full flex-1 flex-col items-center justify-center gap-8 px-4 text-center">
      <div className="floaty text-7xl">🧘</div>
      <div key={i} className="fade-up max-w-md text-2xl font-extrabold leading-relaxed text-ink/80">{stepTexts[i] ?? STEPS[0]}</div>
      <div className="flex gap-1.5">{Array.from({ length: n }, (_, k) => <span key={k} className="h-2.5 w-2.5 rounded-full" style={{ background: k <= i ? "#8c7bd1" : "#ddd8f2" }} />)}</div>
      <button disabled={!ready} onPointerDown={advance} className="btn btn-lav text-lg">Hiss etdim</button>
    </div>
  );
}

void sd;
