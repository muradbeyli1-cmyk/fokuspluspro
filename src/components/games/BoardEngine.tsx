"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import type { GameProps, TaskConfig } from "@/lib/types";
import { allOf, getTheme } from "@/lib/themes";
import { AG_SPEED, Stage, Stars, TimeBar, clamp, lerp, pick, rand, randInt, sample, shuffle, useClock, useTimers } from "./gamekit";

type St = MutableRefObject<Record<string, number>>;
interface SubProps { cfg: TaskConfig; lvl: number; st: St; done: () => void; ping: () => void }

export default function BoardEngine({ cfg, onDone }: GameProps) {
  const theme = getTheme(cfg.themeId);
  const later = useTimers();
  const st = useRef<Record<string, number>>({ pairsDone: 0, moves: 0, boards: 0, hits: 0, falseTaps: 0, nodes: 0, errors: 0, timeMs: 0, found: 0, correct: 0, total: 0, rounds: 0 });
  const [round, setRound] = useState(0);
  const [stars, setStars] = useState(0);
  const doneRef = useRef(false);
  const t0 = useRef(0);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const s = st.current;
    const min = Math.max(0.2, (performance.now() - t0.current) / 60000);
    let score = 0;
    const m: Record<string, number> = {};
    switch (cfg.mode) {
      case "pairs": { const eff = s.moves ? s.pairsDone / s.moves : 0; score = 0.7 * clamp(eff * 140, 0, 100) + 0.3 * clamp(s.boards * 25, 0, 100); m.eff = eff; break; }
      case "cancel": { const acc = s.hits + s.falseTaps ? s.hits / (s.hits + s.falseTaps) : 0; score = 60 * acc + 0.4 * clamp((s.hits / min / 28) * 100, 0, 100); m.acc = acc * 100; break; }
      case "trail": { const tpn = s.nodes ? s.timeMs / s.nodes : 4000; const sp = clamp(100 * (1 - (tpn - 800) / 3500), 0, 100); const acc = s.nodes ? s.nodes / (s.nodes + s.errors) : 0; score = 0.5 * sp + 50 * acc; m.perNode = tpn; break; }
      case "spotdiff": { const acc = s.found + s.falseTaps ? s.found / (s.found + s.falseTaps) : 0; score = 60 * acc + 0.4 * clamp((s.found / min / 6) * 100, 0, 100); m.acc = acc * 100; break; }
      case "mot": score = s.total ? (s.correct / s.total) * 100 : 0; m.acc = score; break;
    }
    onDone({ score: Math.round(clamp(score, 0, 100)), durationSec: min * 60, metrics: { ...s, ...m } });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { frac } = useClock(cfg.durationSec, finish);
  useEffect(() => { t0.current = performance.now(); }, []);

  const lvl = clamp(cfg.p + round * (cfg.mode === "pairs" ? 0.07 : 0.035), 0, 1);
  const done = () => later(() => setRound((r) => r + 1), 900);
  const ping = () => setStars((x) => x + 1);
  const props: SubProps = { cfg, lvl, st, done, ping };

  return (
    <div className="space-y-3">
      <TimeBar frac={frac} left={!cfg.assess ? <Stars n={stars} /> : undefined} />
      <Stage hue={theme.hue} className="min-h-[440px]">
        <div className="flex min-h-[440px] flex-col items-center justify-center gap-3 p-4 sm:p-6">
          {cfg.mode === "pairs" && <Pairs key={round} {...props} />}
          {cfg.mode === "cancel" && <Cancel key={round} {...props} />}
          {cfg.mode === "trail" && <Trail key={round} {...props} />}
          {cfg.mode === "spotdiff" && <SpotDiff key={round} {...props} />}
          {cfg.mode === "mot" && <Mot key={round} {...props} />}
        </div>
      </Stage>
    </div>
  );
}

/* ---------------- Cütləri tap ---------------- */
interface Card { id: number; pair: number; glyph: string; shadow: boolean }
function Pairs({ cfg, lvl, st, done, ping }: SubProps) {
  const th = getTheme(cfg.themeId);
  const later = useTimers();
  const nPairs = Math.min(10, 3 + Math.floor(lvl * 7));
  const cardsN = nPairs * 2;
  const cols = cardsN <= 6 ? 3 : cardsN <= 16 ? 4 : cardsN <= 20 ? 5 : 6;
  const cards = useMemo<Card[]>(() => {
    const pool = allOf(th);
    const emoji = pool.every((g) => g.length > 1 || /[^\x00-\x7F]/.test(g));
    const glyphs = sample([...pool, ...th.good], nPairs).length === nPairs ? sample(pool, Math.min(nPairs, pool.length)) : pool;
    const extra = ["🍀", "🌈", "🎈", "🧸", "🎲", "🪁", "🎯", "🍩"].filter((e) => !glyphs.includes(e));
    const use = [...glyphs, ...extra].slice(0, nPairs);
    const shadowMode = emoji && cfg.ag !== "g5_9" && lvl > 0.45;
    const arr: Card[] = [];
    use.forEach((g, i) => {
      arr.push({ id: i * 2, pair: i, glyph: g, shadow: false });
      arr.push({ id: i * 2 + 1, pair: i, glyph: g, shadow: shadowMode });
    });
    return shuffle(arr);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const lock = useRef(false);

  const flip = (i: number) => {
    if (lock.current || flipped.includes(i) || matched.has(i)) return;
    const nf = [...flipped, i];
    setFlipped(nf);
    if (nf.length === 2) {
      st.current.moves++;
      const [a, b] = nf;
      if (cards[a].pair === cards[b].pair) {
        const nm = new Set(matched); nm.add(a); nm.add(b);
        setMatched(nm); setFlipped([]); st.current.pairsDone++; ping();
        if (nm.size === cards.length) { st.current.boards++; done(); }
      } else {
        lock.current = true;
        later(() => { setFlipped([]); lock.current = false; }, 850);
      }
    }
  };
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-lg font-extrabold text-ink/70">{matched.size / 2}/{nPairs} cüt tapıldı</div>
      <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {cards.map((c, i) => {
          const open = flipped.includes(i) || matched.has(i);
          return (
            <button
              key={c.id}
              onPointerDown={() => flip(i)}
              className={`no-select flex h-[68px] w-[68px] items-center justify-center rounded-2xl text-4xl shadow-md transition-all duration-300 active:scale-95 sm:h-[82px] sm:w-[82px] sm:text-5xl ${matched.has(i) ? "bg-emerald-50 ring-2 ring-emerald-300" : open ? "bg-white" : "bg-gradient-to-br from-teal-300 to-sky-300"}`}
              style={{ transform: open ? "rotateY(0)" : "rotateY(0)" }}
            >
              {open ? <span style={c.shadow ? { filter: "brightness(0)", opacity: 0.55 } : undefined}>{c.glyph}</span> : <span className="text-2xl text-white/90">✦</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Xəzinə axtarışı (cancellation) ---------------- */
function Cancel({ cfg, lvl, st, done, ping }: SubProps) {
  const th = getTheme(cfg.themeId);
  const rows = 4 + Math.floor(lvl * 3), cols = 5 + Math.floor(lvl * 3);
  const target = th.good[0];
  const sheet = useMemo(() => {
    const dis = sample(allOf(th).filter((x) => x !== target), 2 + Math.floor(lvl * 4));
    const n = rows * cols;
    const tcount = Math.round(n * 0.25);
    const pos = new Set(sample(Array.from({ length: n }, (_, i) => i), tcount));
    st.current.sheets = (st.current.sheets ?? 0) + 1;
    return { cells: Array.from({ length: n }, (_, i) => ({ g: pos.has(i) ? target : pick(dis), t: pos.has(i) })), tcount };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [bad, setBad] = useState<number | null>(null);
  const later = useTimers();
  const tap = (i: number) => {
    if (found.has(i)) return;
    if (sheet.cells[i].t) {
      const nf = new Set(found); nf.add(i); setFound(nf); st.current.hits++; ping();
      if (nf.size === sheet.tcount) done();
    } else { st.current.falseTaps++; setBad(i); later(() => setBad(null), 350); }
  };
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex items-center gap-3 rounded-full bg-white/85 px-5 py-2 text-lg font-extrabold">
        <span>Tap:</span><span className="text-3xl">{target}</span><span className="text-ink/50">{found.size}/{sheet.tcount}</span>
      </div>
      <div className="grid w-full max-w-[470px] gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {sheet.cells.map((c, i) => (
          <button key={i} onPointerDown={() => tap(i)} className={`no-select flex aspect-square items-center justify-center rounded-xl text-2xl font-black transition active:scale-90 sm:text-3xl ${found.has(i) ? "bg-emerald-100 ring-2 ring-emerald-300" : bad === i ? "shake bg-amber-100" : "bg-white/90 shadow-sm"}`}>
            <span style={{ opacity: found.has(i) ? 0.4 : 1 }}>{c.g}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Nöqtələri birləşdir (Trail) ---------------- */
function Trail({ cfg, lvl, st, done, ping }: SubProps) {
  const kid = cfg.ag === "g5_9";
  const N = Math.min(kid ? 10 : 14, 6 + Math.floor(lvl * 8));
  const alt = (cfg.ag === "g12_15" || cfg.ag === "g15p") && lvl > 0.4;
  const desc = !alt && lvl > 0.6;
  const info = useMemo(() => {
    let labels: string[];
    if (alt) {
      labels = [];
      for (let i = 0; labels.length < N; i++) { labels.push(String(i + 1)); if (labels.length < N) labels.push(String.fromCharCode(65 + i)); }
    } else labels = Array.from({ length: N }, (_, i) => String(i + 1));
    const order = desc ? [...labels].reverse() : labels;
    const minD = N <= 10 ? 17 : 14;
    const pts: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      let best: [number, number] = [rand(8, 92), rand(10, 90)];
      for (let a = 0; a < 300; a++) {
        const c: [number, number] = [rand(8, 92), rand(10, 90)];
        if (pts.every((q) => Math.hypot((q[0] - c[0]) * 1.33, q[1] - c[1]) >= minD)) { best = c; break; }
      }
      pts.push(best);
    }
    return { labels: shuffle(labels), order, pts };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [next, setNext] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const t0 = useRef(performance.now());
  const later = useTimers();
  const tap = (lab: string) => {
    if (lab === info.order[next]) {
      ping();
      const n = next + 1;
      setNext(n);
      if (n === N) { st.current.nodes += N; st.current.timeMs += performance.now() - t0.current; st.current.rounds++; done(); }
    } else { st.current.errors++; setErr(lab); later(() => setErr(null), 300); }
  };
  const posOf = (lab: string) => info.pts[info.labels.indexOf(lab)];
  const line = info.order.slice(0, next).map((l) => posOf(l));
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="rounded-full bg-white/85 px-5 py-1.5 text-lg font-extrabold">
        {desc ? "Böyükdən kiçiyə! " : ""}Növbəti: <span className="text-primary-dark">{info.order[Math.min(next, N - 1)]}</span>
      </div>
      <div className="relative aspect-[4/3] w-full max-w-xl rounded-3xl bg-white/60">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <polyline points={line.map((q) => `${q[0]},${q[1]}`).join(" ")} fill="none" stroke="#3d9a94" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
        </svg>
        {info.labels.map((lab, i) => {
          const isDone = info.order.indexOf(lab) < next;
          return (
            <button
              key={lab}
              onPointerDown={() => !isDone && tap(lab)}
              className={`no-select absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-lg font-black shadow-md transition active:scale-90 sm:h-12 sm:w-12 ${isDone ? "bg-emerald-400 text-white" : err === lab ? "shake bg-amber-200" : "bg-white text-ink"}`}
              style={{ left: `${info.pts[i][0]}%`, top: `${info.pts[i][1]}%` }}
            >
              {lab}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Fərqləri tap ---------------- */
function SpotDiff({ cfg, lvl, st, done, ping }: SubProps) {
  const th = getTheme(cfg.themeId);
  const k = 3 + Math.floor(lvl * 2);
  const D = Math.min(1 + Math.floor(lvl * 4), Math.floor((k * k) / 3));
  const data = useMemo(() => {
    const pool = sample(allOf(th), 5);
    const left = Array.from({ length: k * k }, () => pick(pool));
    const diffs = new Set(sample(Array.from({ length: k * k }, (_, i) => i), D));
    const right = left.map((g, i) => (diffs.has(i) ? pick(allOf(th).filter((x) => x !== g)) : g));
    return { left, right, diffs };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [found, setFound] = useState<Set<number>>(new Set());
  const [bad, setBad] = useState<number | null>(null);
  const later = useTimers();
  const tap = (i: number) => {
    if (found.has(i)) return;
    if (data.diffs.has(i)) {
      const nf = new Set(found); nf.add(i); setFound(nf); st.current.found++; ping();
      if (nf.size === D) { st.current.rounds++; done(); }
    } else { st.current.falseTaps++; setBad(i); later(() => setBad(null), 350); }
  };
  const grid = (arr: string[]) => (
    <div className="grid gap-1.5 rounded-3xl bg-white/60 p-2" style={{ gridTemplateColumns: `repeat(${k}, minmax(0, 1fr))` }}>
      {arr.map((g, i) => (
        <button key={i} onPointerDown={() => tap(i)} className={`no-select flex h-[52px] w-[52px] items-center justify-center rounded-xl text-3xl transition active:scale-90 sm:h-[60px] sm:w-[60px] ${found.has(i) ? "bg-emerald-100 ring-2 ring-emerald-300" : bad === i ? "shake bg-amber-100" : "bg-white shadow-sm"}`}>{g}</button>
      ))}
    </div>
  );
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-full bg-white/85 px-5 py-1.5 text-lg font-extrabold">Fərqlər: {found.size}/{D}</div>
      <div className="flex flex-wrap items-center justify-center gap-5">{grid(data.left)}{grid(data.right)}</div>
    </div>
  );
}

/* ---------------- İzləyici gözlər (MOT) ---------------- */
function Mot({ cfg, lvl, st, done, ping }: SubProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const kid = cfg.ag === "g5_9";
  const sp = AG_SPEED[cfg.ag];
  const total = 6 + Math.floor(lvl * 4);
  const T = Math.min(kid ? 3 : 5, 2 + Math.floor(lvl * 3));
  const [msg, setMsg] = useState("Rənglənmiş topları yadda saxla!");
  const S = useRef({ phase: "cue", balls: [] as { x: number; y: number; vx: number; vy: number; t: boolean }[], picked: [] as number[], t: 0, last: 0, over: false });
  const W = 640, H = 400, R = 22;
  const later = useTimers();
  const doneFn = useRef(done); const pingFn = useRef(ping);

  useEffect(() => {
    const speed = lerp(90, 220, lvl) * (0.75 + 0.25 * sp);
    const balls = Array.from({ length: total }, (_, i) => {
      const a = rand(0, Math.PI * 2);
      return { x: rand(R, W - R), y: rand(R, H - R), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, t: i < T };
    });
    S.current = { phase: "cue", balls, picked: [], t: 0, last: performance.now(), over: false };
    const cueMs = 2400, moveMs = (5 + lvl * 4) * 1000;
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    const draw = (now: number) => {
      const s = S.current;
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      s.t += dt * 1000;
      if (s.phase === "cue" && s.t > cueMs) { s.phase = "move"; s.t = 0; setMsg("Hamısı eyni oldu — izləməyə davam et…"); }
      else if (s.phase === "move" && s.t > moveMs) { s.phase = "pick"; s.t = 0; setMsg(`Rənglənmiş ${T} topu tap və toxun!`); }
      if (s.phase === "move" || s.phase === "cue") {
        if (s.phase === "move") for (const b of s.balls) {
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < R || b.x > W - R) { b.vx *= -1; b.x = clamp(b.x, R, W - R); }
          if (b.y < R || b.y > H - R) { b.vy *= -1; b.y = clamp(b.y, R, H - R); }
          if (Math.random() < 0.004) { const a = Math.atan2(b.vy, b.vx) + rand(-1, 1); const v = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; }
        }
      }
      ctx.clearRect(0, 0, W, H);
      s.balls.forEach((b, i) => {
        const reveal = s.phase === "cue" || s.phase === "result";
        const isT = b.t && reveal;
        const pulse = s.phase === "cue" ? 1 + 0.08 * Math.sin(s.t / 120) : 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, R * pulse, 0, Math.PI * 2);
        ctx.fillStyle = s.phase === "result" ? (b.t ? "#5cb27c" : s.picked.includes(i) ? "#e9825f" : "#8c7bd1") : isT ? "#e9825f" : "#8c7bd1";
        ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
        if (s.picked.includes(i) && s.phase === "pick") { ctx.lineWidth = 5; ctx.strokeStyle = "#3d9a94"; ctx.stroke(); }
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const click = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = S.current;
    if (s.phase !== "pick" || s.over) return;
    const r = ref.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) * W) / r.width, y = ((e.clientY - r.top) * H) / r.height;
    let best = -1, bd = R + 14;
    s.balls.forEach((b, i) => { const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    const ix = s.picked.indexOf(best);
    if (ix >= 0) s.picked.splice(ix, 1); else s.picked.push(best);
    if (s.picked.length === T) {
      s.over = true;
      const ok = s.picked.filter((i) => s.balls[i].t).length;
      st.current.correct += ok; st.current.total += T; st.current.rounds++;
      for (let i = 0; i < ok; i++) pingFn.current();
      s.phase = "result";
      setMsg(`${ok}/${T} düzgün! 🎉`);
      later(() => doneFn.current(), 1300);
    }
  };
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="rounded-full bg-white/85 px-5 py-1.5 text-lg font-extrabold">{msg}</div>
      <canvas ref={ref} width={W} height={H} onPointerDown={click} className="no-select w-full max-w-xl rounded-3xl bg-white/70 shadow-inner" style={{ touchAction: "none" }} />
    </div>
  );
}

void randInt;
