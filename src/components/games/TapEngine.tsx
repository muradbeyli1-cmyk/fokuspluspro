"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/lib/types";
import { allOf, getTheme } from "@/lib/themes";
import { AG_SPEED, Stage, Stars, TimeBar, clamp, lerp, mean, pick, rand, sd, useClock, useTimers } from "./gamekit";

interface Trial {
  glyph: string;
  target: boolean;
  start: number;
  responded: boolean;
  endedAt: number;
  simon?: boolean;
  stop?: boolean;
  light?: "green" | "yellow";
}
type View = { glyph: string; simon?: boolean; stop?: boolean; light?: string } | null;

export default function TapEngine({ cfg, onDone }: GameProps) {
  const theme = getTheme(cfg.themeId);
  const { mode, p, assess } = cfg;
  const sp = AG_SPEED[cfg.ag];
  const kid = cfg.ag === "g5_9";
  const later = useTimers();
  const [view, setView] = useState<View>(null);
  const [fb, setFb] = useState<"ok" | "no" | null>(null);
  const [stars, setStars] = useState(0);
  const doneRef = useRef(false);
  const S = useRef({
    targets: 0, nonTargets: 0, hits: 0, ntComm: 0, extra: 0, rts: [] as number[], stopTrials: 0, stopFail: 0,
    ssd: 250, prev: "", cur: null as Trial | null, last: null as Trial | null, trials: 0, t0: 0,
  });

  const base = assess ? { g5_9: 1000, g9_12: 850, g12_15: 750, g15p: 650 }[cfg.ag] : lerp(1500, 800, p) * sp;
  let stimMs = base, isiMin = base * 0.9, isiMax = base * 1.4;
  if (mode === "waitstar") { stimMs = 1700; isiMin = 4500; isiMax = 8500; }
  if (mode === "light") { stimMs = lerp(1800, 1100, p) * sp + 300; isiMin = 1800 + p * 2200; isiMax = isiMin + 1800; }
  if (mode === "stop") { stimMs = 1400 * (0.7 + sp * 0.3); isiMin = 800; isiMax = 1300; }

  const flash = (k: "ok" | "no") => {
    if (assess) return;
    setFb(k);
    later(() => setFb(null), 280);
  };

  const gen = (): Trial => {
    const s = S.current;
    const t: Trial = { glyph: "", target: false, start: 0, responded: false, endedAt: 0 };
    const all = allOf(theme);
    switch (mode) {
      case "gng": {
        const nogo = Math.random() < (assess ? 0.25 : lerp(0.2, 0.4, p));
        t.target = !nogo;
        t.glyph = nogo ? pick(theme.bad) : pick(theme.good);
        break;
      }
      case "cpt": {
        const tg = theme.good[0], A = theme.good[1];
        const ax = !assess && p > 0.6 && !kid;
        if (!ax) {
          const isT = Math.random() < 0.2;
          t.target = isT;
          t.glyph = isT ? tg : pick(all.filter((x) => x !== tg));
        } else if (s.prev === A && Math.random() < 0.55) {
          t.glyph = tg; t.target = true;
        } else {
          const r = Math.random();
          t.glyph = r < 0.22 ? A : r < 0.34 ? tg : pick(all.filter((x) => x !== tg && x !== A));
        }
        break;
      }
      case "stop": {
        t.glyph = pick(theme.good); t.target = true;
        if (Math.random() < 0.28) { t.stop = true; t.target = false; }
        break;
      }
      case "simon": {
        t.simon = Math.random() < 0.55; t.target = t.simon; t.glyph = pick(theme.good);
        break;
      }
      case "waitstar": {
        const isT = Math.random() < 0.75;
        t.target = isT; t.glyph = isT ? "⭐" : pick(["☁️", "🌙", "🪐"]);
        break;
      }
      case "light": {
        const g = Math.random() < 0.65;
        t.target = g; t.light = g ? "green" : "yellow"; t.glyph = t.light;
        break;
      }
    }
    s.prev = t.glyph;
    return t;
  };

  const endTrial = (t: Trial) => {
    if (doneRef.current) return;
    const s = S.current;
    t.endedAt = performance.now();
    s.cur = null; s.last = t; s.trials++;
    if (t.stop) {
      s.stopTrials++;
      if (t.responded) { s.stopFail++; s.ssd = clamp(s.ssd - 50, 100, 800); } else s.ssd = clamp(s.ssd + 50, 100, 800);
    } else if (t.target) s.targets++;
    else s.nonTargets++;
    setView(null);
    later(nextTrial, rand(isiMin, isiMax));
  };

  const nextTrial = () => {
    if (doneRef.current) return;
    const t = gen();
    t.start = performance.now();
    S.current.cur = t;
    setView({ glyph: t.glyph, simon: t.simon, light: t.light });
    if (t.stop) later(() => { if (S.current.cur === t) setView((v) => (v ? { ...v, stop: true } : v)); }, S.current.ssd);
    later(() => endTrial(t), stimMs);
  };

  const tap = () => {
    if (doneRef.current) return;
    const s = S.current;
    const now = performance.now();
    const t = s.cur;
    if (t) {
      if (t.responded) { s.extra++; return; }
      t.responded = true;
      if (t.stop) { flash("no"); return; }
      if (t.target) { s.hits++; s.rts.push(now - t.start); flash("ok"); setStars((x) => x + 1); }
      else { s.ntComm++; flash("no"); }
    } else {
      const l = s.last;
      if (l && !l.responded && now - l.endedAt < 250) {
        l.responded = true;
        if (l.stop) s.stopFail++;
        else if (l.target) { s.hits++; s.rts.push(now - l.start); }
        else s.ntComm++;
      } else {
        s.extra++;
        if (mode === "light" || mode === "waitstar") flash("no");
      }
    }
  };

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const s = S.current;
    const minutes = Math.max(0.2, (performance.now() - s.t0) / 60000);
    const hitRate = s.targets ? clamp((s.hits / s.targets) * 100, 0, 100) : 100;
    const commissionRate = mode === "stop"
      ? (s.stopTrials ? (s.stopFail / s.stopTrials) * 100 : 0)
      : (s.nonTargets ? (s.ntComm / s.nonTargets) * 100 : 0);
    let score: number;
    if (mode === "waitstar") score = 0.6 * hitRate + 0.4 * (100 - Math.min(100, s.extra * 12));
    else if (mode === "stop") score = 0.4 * hitRate + 0.6 * (100 - commissionRate);
    else score = 0.5 * hitRate + 0.5 * (100 - commissionRate) - Math.min(15, s.extra * 1.5);
    onDone({
      score: clamp(Math.round(score), 0, 100),
      durationSec: minutes * 60,
      metrics: {
        hitRate, omissions: Math.max(0, s.targets - s.hits), rtMean: mean(s.rts), rtSd: sd(s.rts),
        commissionRate, extraTaps: s.extra, minutes, trials: s.trials, ssd: s.ssd,
      },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { frac } = useClock(cfg.durationSec, finish);

  useEffect(() => {
    S.current.t0 = performance.now();
    later(nextTrial, 900);
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space") { e.preventDefault(); tap(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dark = mode === "waitstar";
  const ring = fb === "ok" ? "0 0 0 8px rgba(80,180,120,.45)" : fb === "no" ? "0 0 0 8px rgba(230,160,80,.45)" : "none";

  return (
    <div className="space-y-3">
      <TimeBar frac={frac} left={!assess ? <Stars n={stars} /> : undefined} />
      <Stage hue={theme.hue} dark={dark} className="min-h-[430px] cursor-pointer" style={{ boxShadow: ring }}>
        <div onPointerDown={tap} className="flex min-h-[430px] flex-col items-center justify-between gap-4 p-6">
          <div className="flex w-full flex-1 items-center justify-center">
            <Visual view={view} mode={mode} kid={kid} dark={dark} />
          </div>
          <div
            className={`flex h-24 w-24 items-center justify-center rounded-full text-lg font-extrabold text-white shadow-lg sm:h-28 sm:w-28 ${fb === "ok" ? "ring-pulse" : ""}`}
            style={{ background: dark ? "#7a6ad0" : "linear-gradient(135deg,#4aa8a1,#3d9a94)" }}
          >
            TOXUN
          </div>
          {!assess && <div className="text-sm text-ink/50">İstənilən yerə toxuna və ya Boşluq düyməsinə bas</div>}
        </div>
      </Stage>
    </div>
  );
}

function Visual({ view, mode, kid, dark }: { view: View; mode: string; kid: boolean; dark: boolean }) {
  if (mode === "light") {
    const active = view?.light ?? "red";
    return (
      <div className="flex flex-col items-center gap-3 rounded-[2rem] bg-slate-700 p-5 shadow-xl">
        {(["red", "yellow", "green"] as const).map((c) => (
          <div
            key={c}
            className="h-16 w-16 rounded-full transition-all duration-150 sm:h-20 sm:w-20"
            style={{
              background: active === c ? { red: "#f0675a", yellow: "#f6c453", green: "#52c58a" }[c] : "#475569",
              boxShadow: active === c ? `0 0 40px ${{ red: "#f0675a", yellow: "#f6c453", green: "#52c58a" }[c]}` : "none",
            }}
          />
        ))}
      </div>
    );
  }
  if (!view) {
    return <div className={`h-6 w-6 animate-pulse rounded-full ${dark ? "bg-white/40" : "bg-ink/15"}`} />;
  }
  if (mode === "simon") {
    return kid ? (
      <div className="pop-in relative text-[7rem] leading-none">
        {view.simon && <div className="absolute -top-8 left-1/2 -translate-x-1/2 text-6xl">👑</div>}
        {view.glyph}
      </div>
    ) : (
      <div className="pop-in text-center">
        <div className="text-7xl">{view.glyph}</div>
        <div className="mt-4 rounded-2xl bg-white/80 px-5 py-2 text-xl font-extrabold text-ink/80">
          {view.simon ? "Simon deyir: Toxun!" : "Toxun!"}
        </div>
      </div>
    );
  }
  if (mode === "stop") {
    return (
      <div
        className="pop-in rounded-[2rem] px-10 py-6 text-[6.5rem] leading-none transition-all"
        style={{ border: view.stop ? "8px solid #ef6a5b" : "8px solid transparent", background: view.stop ? "#fde8e4" : "transparent" }}
      >
        {view.glyph}
        {view.stop && <div className="mt-2 text-center text-xl font-extrabold text-red-500">DAYAN!</div>}
      </div>
    );
  }
  const big = view.glyph.length === 1 && /[A-Z0-9]/.test(view.glyph);
  return (
    <div className={`pop-in leading-none ${big ? "text-[8rem] font-black text-ink/80" : "text-[7.5rem]"}`}>{view.glyph}</div>
  );
}
