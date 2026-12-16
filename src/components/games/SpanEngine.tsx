"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/lib/types";
import { allOf, getTheme } from "@/lib/themes";
import { AG_SPEED, Stage, Stars, TimeBar, beep, clamp, lerp, randInt, sample, shuffle, useClock, useTimers } from "./gamekit";

const POS = [[12, 18], [44, 8], [78, 20], [24, 46], [58, 44], [88, 56], [12, 76], [46, 82], [78, 84]];
const PAD_COL = ["#e9825f", "#4f8fd6", "#5cb27c", "#e0a63c", "#8c7bd1", "#e46fa8"];
const PAD_F = [262, 330, 392, 523, 440, 587];

export default function SpanEngine({ cfg, onDone }: GameProps) {
  const { mode, p, assess, ag } = cfg;
  const kid = ag === "g5_9";
  const sp = AG_SPEED[ag];
  const theme = getTheme(cfg.themeId);
  const later = useTimers();
  const trainBwd = !assess && p > 0.5 && !kid && (mode === "corsi" || mode === "digit");
  const pads = mode === "simonseq" ? (!kid && p > 0.5 ? 6 : 4) : 0;
  const tray = useRef(sample(allOf(theme), 9));
  const maxLen = mode === "simonseq" ? 14 : 9;
  const startL = assess ? 2 : Math.round(lerp(2, kid ? 4 : 6, p));

  const [phase, setPhase] = useState<"ready" | "show" | "input" | "fb">("ready");
  const [lit, setLit] = useState<number | null>(null);
  const [entered, setEntered] = useState<number[]>([]);
  const [fb, setFb] = useState<"ok" | "no" | null>(null);
  const [info, setInfo] = useState({ L: startL, dir: trainBwd ? "bwd" : "fwd" });
  const [stars, setStars] = useState(0);
  const [banner, setBanner] = useState("");
  const doneRef = useRef(false);
  const S = useRef({
    L: startL, dir: (trainBwd ? "bwd" : "fwd") as "fwd" | "bwd", seq: [] as number[], inp: [] as number[], att: 0,
    best: { fwd: 0, bwd: 0 }, trials: 0, ok: 0, fail: 0, maxL: 0, tid: 0, t0: 0, accepting: false,
  });

  const makeSeq = (L: number): number[] => {
    if (mode === "corsi" || mode === "picspan") return shuffle(Array.from({ length: 9 }, (_, i) => i)).slice(0, L);
    const n = mode === "simonseq" ? pads : 9;
    const a: number[] = [];
    for (let i = 0; i < L; i++) {
      let x = randInt(0, n - 1);
      while (a.length && x === a[a.length - 1]) x = randInt(0, n - 1);
      a.push(x);
    }
    return mode === "digit" ? a.map((x) => x + 1) : a;
  };

  const sleep = (ms: number) => new Promise<void>((r) => later(r, ms));

  const nextTrial = async () => {
    if (doneRef.current) return;
    const s = S.current;
    const id = ++s.tid;
    s.seq = makeSeq(s.L);
    s.inp = [];
    s.accepting = false;
    setEntered([]);
    setFb(null);
    setInfo({ L: s.L, dir: s.dir });
    setPhase("show");
    const onMs = mode === "digit" ? 1000 : assess ? 800 : lerp(900, 600, p) * (0.7 + 0.3 * sp);
    await sleep(900);
    for (const x of s.seq) {
      if (S.current.tid !== id || doneRef.current) return;
      setLit(x);
      if (mode === "simonseq") beep(PAD_F[x], onMs * 0.9, 0.2, "triangle");
      await sleep(onMs);
      setLit(null);
      await sleep(260);
    }
    if (S.current.tid !== id || doneRef.current) return;
    setPhase("input");
    s.accepting = true;
  };

  const endPhase = () => {
    const s = S.current;
    if (mode === "digit" && s.dir === "fwd") {
      s.dir = "bwd"; s.L = 2; s.att = 0;
      setBanner("Əla! İndi rəqəmləri TƏRS sırada daxil et.");
      later(() => { setBanner(""); void nextTrial(); }, 2600);
      return;
    }
    finish();
  };

  const result = (ok: boolean) => {
    const s = S.current;
    s.accepting = false;
    s.trials++;
    setFb(ok ? "ok" : "no");
    setPhase("fb");
    if (ok) { s.ok++; setStars((x) => x + 1); }
    if (assess) {
      if (ok) {
        s.best[s.dir] = Math.max(s.best[s.dir], s.L);
        s.L++; s.att = 0;
        if (s.L > maxLen) { later(endPhase, 700); return; }
      } else if (++s.att >= 2) { later(endPhase, 900); return; }
    } else if (ok) {
      s.maxL = Math.max(s.maxL, s.L); s.best[s.dir] = Math.max(s.best[s.dir], s.L);
      s.L = Math.min(maxLen, s.L + 1); s.fail = 0;
    } else if (++s.fail >= 2) { s.L = Math.max(2, s.L - 1); s.fail = 0; }
    later(() => void nextTrial(), 1000);
  };

  const expected = () => {
    const s = S.current;
    return s.dir === "bwd" ? s.seq[s.seq.length - 1 - s.inp.length] : s.seq[s.inp.length];
  };

  const tapItem = (i: number) => {
    const s = S.current;
    if (!s.accepting || doneRef.current) return;
    if (mode === "simonseq") beep(PAD_F[i], 220, 0.2, "triangle");
    if (i !== expected()) { result(false); return; }
    s.inp.push(i);
    setEntered([...s.inp]);
    if (s.inp.length === s.seq.length) result(true);
  };

  const pressDigit = (d: number) => {
    const s = S.current;
    if (!s.accepting || doneRef.current) return;
    s.inp.push(d);
    setEntered([...s.inp]);
    if (s.inp.length === s.seq.length) {
      const target = s.dir === "bwd" ? [...s.seq].reverse() : s.seq;
      result(s.inp.every((x, i) => x === target[i]));
    }
  };
  const backspace = () => {
    const s = S.current;
    if (!s.accepting) return;
    s.inp.pop();
    setEntered([...s.inp]);
  };

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const s = S.current;
    const acc = s.trials ? (s.ok / s.trials) * 100 : 0;
    const cap = { g5_9: 5, g9_12: 6, g12_15: 7, g15p: 8 }[ag];
    const bestMain = Math.max(s.best.fwd, s.best.bwd);
    const score = assess ? clamp((bestMain / cap) * 100, 0, 100) : 0.55 * acc + 0.45 * clamp((Math.max(s.maxL, 1) / cap) * 100, 0, 100);
    onDone({
      score: Math.round(clamp(score, 0, 100)),
      durationSec: Math.max(1, (performance.now() - s.t0) / 1000),
      metrics: { span: bestMain, digitFwd: s.best.fwd, digitBwd: s.best.bwd, acc, trials: s.trials },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { frac } = useClock(cfg.durationSec, finish);
  useEffect(() => {
    S.current.t0 = performance.now();
    later(() => void nextTrial(), 600);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const status =
    banner ||
    (phase === "show" ? "Diqqətlə izlə…" : phase === "input" ? (info.dir === "bwd" ? "Sənin növbən — TƏRS sırada!" : "Sənin növbən!") : fb === "ok" ? "Əla! 🎉" : fb === "no" ? "Eybi yoxdur, yenə cəhd edək 💛" : "Hazır ol…");

  return (
    <div className="space-y-3">
      <TimeBar frac={frac} left={!assess ? <Stars n={stars} /> : undefined} />
      <Stage hue={theme.hue} className="min-h-[440px]">
        <div className="flex min-h-[440px] flex-col items-center gap-3 p-5">
          <div className="flex w-full items-center justify-between">
            <span className="chip bg-white/80 text-ink/70">Uzunluq: {info.L}</span>
            <span className="text-lg font-extrabold text-ink/75">{status}</span>
            <span className="chip bg-white/80 text-ink/70">{info.dir === "bwd" ? "↩ Tərs" : "→ Düz"}</span>
          </div>

          {mode === "corsi" && (
            <div className="relative mt-2 h-[330px] w-full max-w-xl flex-1">
              {POS.map((pp, i) => (
                <button
                  key={i}
                  onPointerDown={() => tapItem(i)}
                  className="no-select absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-150 active:scale-90 sm:h-20 sm:w-20"
                  style={{
                    left: `${pp[0]}%`, top: `${pp[1] + 6}%`,
                    background: lit === i ? "radial-gradient(circle,#fff6c9,#f5c542)" : entered.includes(i) ? "#cfe9e4" : "#ffffffcc",
                    boxShadow: lit === i ? "0 0 45px 10px rgba(245,197,66,.8)" : "0 6px 16px -8px rgba(0,0,0,.3)",
                    transform: `translate(-50%,-50%) scale(${lit === i ? 1.15 : 1})`,
                  }}
                />
              ))}
            </div>
          )}

          {mode === "simonseq" && (
            <div className="mt-2 grid w-full max-w-md flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${pads === 6 ? 3 : 2}, 1fr)` }}>
              {Array.from({ length: pads }, (_, i) => (
                <button
                  key={i}
                  onPointerDown={() => tapItem(i)}
                  className="no-select min-h-[110px] rounded-[1.6rem] transition-all duration-150 active:scale-95"
                  style={{ background: PAD_COL[i], opacity: lit === null || lit === i ? 1 : 0.55, filter: lit === i ? "brightness(1.25) saturate(1.2)" : "none", boxShadow: lit === i ? `0 0 40px ${PAD_COL[i]}` : "none", transform: lit === i ? "scale(1.04)" : "scale(1)" }}
                />
              ))}
            </div>
          )}

          {mode === "digit" && (
            <div className="flex w-full flex-1 flex-col items-center justify-between gap-3">
              <div className="flex min-h-[150px] items-center justify-center">
                {phase === "show" && lit !== null ? (
                  <div className="pop-in text-[8rem] font-black leading-none text-ink/80">{lit}</div>
                ) : phase === "show" ? (
                  <div className="text-6xl">🚂</div>
                ) : (
                  <div className="flex flex-wrap justify-center gap-2">
                    {S.current.seq.map((_, i) => (
                      <div key={i} className="flex h-14 w-12 items-center justify-center rounded-2xl bg-white/90 text-3xl font-black shadow-inner">{entered[i] ?? ""}</div>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid w-full max-w-xs grid-cols-3 gap-2.5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                  <button key={d} onPointerDown={() => pressDigit(d)} className="no-select rounded-2xl bg-white py-4 text-3xl font-black shadow-md transition active:scale-90">{d}</button>
                ))}
                <div />
                <button onPointerDown={backspace} className="no-select rounded-2xl bg-white/70 py-4 text-2xl font-bold shadow-md active:scale-90">⌫</button>
                <div />
              </div>
            </div>
          )}

          {mode === "picspan" && (
            <div className="flex w-full flex-1 flex-col items-center justify-between gap-3">
              <div className="flex min-h-[130px] items-center justify-center">
                {phase === "show" && lit !== null ? (
                  <div className="pop-in text-[7rem] leading-none">{tray.current[lit]}</div>
                ) : phase === "show" ? (
                  <div className="text-6xl">🚃</div>
                ) : (
                  <div className="text-lg font-bold text-ink/60">Şəkilləri göstərilən sırada seç ({entered.length}/{S.current.seq.length})</div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {tray.current.map((g, i) => (
                  <button key={i} onPointerDown={() => tapItem(i)} className={`no-select relative flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-5xl shadow-md transition active:scale-90 sm:h-24 sm:w-24 ${entered.includes(i) ? "opacity-50" : ""}`}>
                    {g}
                    {entered.includes(i) && <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-black text-white">{entered.indexOf(i) + 1}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Stage>
    </div>
  );
}
