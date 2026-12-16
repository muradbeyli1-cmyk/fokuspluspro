"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { GameProps } from "@/lib/types";
import { getTheme } from "@/lib/themes";
import { Stage, Stars, TimeBar, beep, clamp, median, useClock, useTimers } from "./gamekit";
import { makeGen, type Gen, type PlayApi, type Trial } from "./choiceModes";

export default function ChoiceEngine({ cfg, onDone }: GameProps) {
  const theme = getTheme(cfg.themeId);
  const later = useTimers();
  const genRef = useRef<Gen | null>(null);
  if (!genRef.current) genRef.current = makeGen(cfg);
  const [trial, setTrial] = useState<Trial | null>(null);
  const [stim, setStim] = useState<ReactNode>(null);
  const [phase, setPhase] = useState<"play" | "answer" | "fb">("play");
  const [chosen, setChosen] = useState<number | null>(null);
  const [stars, setStars] = useState(0);
  const doneRef = useRef(false);
  const S = useRef({ n: 0, correct: 0, rts: [] as number[], adj: 0, streak: 0, err: 0, t0: 0, qStart: 0, cur: null as Trial | null, answered: true, tid: 0 });

  const start = async () => {
    if (doneRef.current) return;
    const s = S.current;
    const lvl = clamp(cfg.p + (cfg.assess ? 0 : s.adj), 0, 1);
    const t = genRef.current!(lvl);
    const id = ++s.tid;
    s.cur = t;
    s.answered = false;
    setTrial(t);
    setChosen(null);
    setStim(t.stimulus ?? null);
    setPhase("play");
    const alive = () => id === S.current.tid && !doneRef.current;
    if (t.noAnswer) {
      s.answered = true;
      later(start, t.noAnswer);
      return;
    }
    if (t.play) {
      const api: PlayApi = {
        show: (n) => { if (alive()) setStim(n); },
        sleep: (ms) => new Promise<void>((r) => later(r, ms)),
        beep: (f, ms) => beep(f, ms),
        alive,
      };
      await t.play(api);
    }
    if (!alive()) return;
    setPhase("answer");
    s.qStart = performance.now();
    if (t.maxMs) later(() => { if (S.current.tid === id && !S.current.answered) choose(-1); }, t.maxMs);
  };

  const choose = (i: number) => {
    const s = S.current;
    if (s.answered || doneRef.current || !s.cur) return;
    s.answered = true;
    const ok = i === s.cur.correct;
    s.n++;
    if (ok) {
      s.correct++;
      s.rts.push(performance.now() - s.qStart);
      s.err = 0;
      if (++s.streak >= 3) { s.adj = Math.min(0.25, s.adj + 0.04); s.streak = 0; }
      setStars((x) => x + 1);
    } else {
      s.streak = 0;
      if (++s.err >= 2) { s.adj = Math.max(-0.25, s.adj - 0.05); s.err = 0; }
    }
    setChosen(i);
    setPhase("fb");
    later(start, cfg.assess ? 350 : ok ? 650 : 1000);
  };

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const s = S.current;
    const acc = s.n ? (s.correct / s.n) * 100 : 0;
    const rt = median(s.rts);
    const score = 0.85 * acc + 0.15 * clamp(100 - (rt - 700) / 25, 0, 100);
    onDone({
      score: clamp(Math.round(score), 0, 100),
      durationSec: Math.max(1, (performance.now() - s.t0) / 1000),
      metrics: { acc, rt, n: s.n, errors: s.n - s.correct, lvl: cfg.p + s.adj },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { frac } = useClock(cfg.durationSec, finish);
  useEffect(() => {
    S.current.t0 = performance.now();
    later(start, 700);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const opts = trial?.options ?? [];
  const cells = trial?.layout?.startsWith("cells") ? parseInt(trial.layout.slice(5)) : 0;
  const showOpts = phase !== "play" && opts.length > 0;
  const correctIdx = trial?.correct ?? -1;

  const optStyle = (i: number) => {
    if (phase !== "fb" || cfg.assess) return chosen === i ? "ring-4 ring-primary/40" : "";
    if (i === correctIdx) return "ring-4 ring-emerald-400 bg-emerald-50";
    if (i === chosen) return "ring-4 ring-amber-300 bg-amber-50 shake";
    return "opacity-60";
  };

  return (
    <div className="space-y-3">
      <TimeBar frac={frac} left={!cfg.assess ? <Stars n={stars} /> : undefined} />
      <Stage hue={theme.hue} className="min-h-[440px]">
        <div className="flex min-h-[440px] flex-col items-center justify-between gap-4 p-5 sm:p-7">
          <div className="min-h-[2.2rem] text-center text-xl font-extrabold text-ink/80 sm:text-2xl">{trial?.prompt ?? ""}</div>
          {stim !== null && <div className="flex min-h-[170px] w-full flex-1 items-center justify-center">{stim}</div>}
          <div className={`w-full transition-opacity duration-200 ${stim === null ? "my-auto" : ""} ${showOpts ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            {cells ? (
              <div className="mx-auto grid max-w-md gap-2.5" style={{ gridTemplateColumns: `repeat(${cells}, minmax(0,1fr))` }}>
                {opts.map((o, i) => (
                  <button key={i} onPointerDown={() => phase === "answer" && choose(i)} className={`no-select flex aspect-square items-center justify-center rounded-2xl bg-white shadow-md transition active:scale-95 ${optStyle(i)}`}>{o}</button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-stretch justify-center gap-3">
                {opts.map((o, i) => (
                  <button key={i} onPointerDown={() => phase === "answer" && choose(i)} className={`no-select flex min-h-[84px] min-w-[120px] items-center justify-center rounded-3xl bg-white px-7 py-4 shadow-md transition hover:-translate-y-0.5 active:scale-95 ${optStyle(i)}`}>{o}</button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Stage>
    </div>
  );
}
