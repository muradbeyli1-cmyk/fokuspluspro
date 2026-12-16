"use client";
import type { ReactNode } from "react";
import type { TaskConfig } from "@/lib/types";
import { ASYM_EMOJI, ASYM_LETTERS, allOf, getTheme } from "@/lib/themes";
import { nbackN } from "@/lib/modes";
import { AG_SPEED, clamp, lerp, pick, rand, randInt, sample, shuffle } from "./gamekit";

export interface PlayApi {
  show: (n: ReactNode) => void;
  sleep: (ms: number) => Promise<void>;
  beep: (f: number, ms: number) => void;
  alive: () => boolean;
}
export interface Trial {
  prompt?: ReactNode;
  stimulus?: ReactNode;
  play?: (api: PlayApi) => Promise<void>;
  options: ReactNode[];
  layout?: string; // 'row' | 'cells3'
  correct: number;
  maxMs?: number;
  noAnswer?: number;
  note?: string;
}
export type Gen = (lvl: number) => Trial;

const Big = ({ children, c }: { children: ReactNode; c?: string }) => (
  <span className="text-3xl font-black sm:text-4xl" style={{ color: c }}>{children}</span>
);
const Dot = ({ on, color = "#4f8fd6", label }: { on: boolean; color?: string; label?: string }) => (
  <div
    className="flex h-28 w-28 items-center justify-center rounded-full text-3xl font-black text-white transition-all duration-100"
    style={{ background: on ? color : "#dbe5ea", transform: on ? "scale(1.12)" : "scale(1)", boxShadow: on ? `0 0 40px ${color}` : "none" }}
  >
    {label}
  </div>
);
const Row = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center justify-center gap-3">{children}</div>;

const COLORS = [
  { n: "QIRMIZI", c: "#e5484d" }, { n: "MAVİ", c: "#3b82f6" }, { n: "YAŞIL", c: "#22a06b" },
  { n: "SARI", c: "#e3a008" }, { n: "BƏNÖVŞƏYİ", c: "#8b5cf6" }, { n: "NARINCI", c: "#f97316" },
];

export function makeGen(cfg: TaskConfig): Gen {
  const th = getTheme(cfg.themeId);
  const all = allOf(th);
  const ag = cfg.ag;
  const kid = ag === "g5_9";
  const sp = AG_SPEED[ag];
  const asym = kid || ag === "g9_12" ? ASYM_EMOJI : ASYM_LETTERS;

  switch (cfg.mode) {
    case "flanker": {
      return (lvl) => {
        const dir = Math.random() < 0.5 ? 0 : 1;
        const ar = ["←", "→"];
        const incong = Math.random() < 0.3 + 0.3 * lvl;
        const neutral = !incong && lvl < 0.35 && Math.random() < 0.25;
        const fl = neutral ? "–" : ar[incong ? 1 - dir : dir];
        return {
          prompt: "Ortadakı ox hara baxır?",
          stimulus: (
            <div className="flex items-center justify-center gap-2 text-6xl font-black text-ink/30 sm:text-7xl">
              <span>{fl}</span><span>{fl}</span>
              <span style={{ color: "#e9825f" }} className="scale-125 text-ink">{ar[dir]}</span>
              <span>{fl}</span><span>{fl}</span>
            </div>
          ),
          options: [<Big key="l">← Sol</Big>, <Big key="r">Sağ →</Big>],
          correct: dir,
          maxMs: lerp(3500, 1600, lvl) * sp,
        };
      };
    }
    case "stroop": {
      if (kid) {
        const PAIRS = [["☀️", "🌙"], ["🔥", "❄️"], ["⬆️", "⬇️"], ["😀", "😢"], ["🐘", "🐭"], ["🌞", "⭐"]];
        return (lvl) => {
          const pair = PAIRS[randInt(0, Math.min(PAIRS.length - 1, 1 + Math.floor(lvl * 5)))];
          const side = Math.random() < 0.5 ? 0 : 1;
          const opts = Math.random() < 0.5 ? [pair[0], pair[1]] : [pair[1], pair[0]];
          return {
            prompt: "Şəklin ƏKSİNİ seç",
            stimulus: <div className="text-[7rem] leading-none">{pair[side]}</div>,
            options: opts.map((o) => <span key={o} className="text-6xl">{o}</span>),
            correct: opts.indexOf(pair[1 - side]),
          };
        };
      }
      return (lvl) => {
        const k = 3 + Math.floor(lvl * 3.2);
        const cols = COLORS.slice(0, Math.min(6, k));
        const word = pick(cols);
        const incong = Math.random() < 0.3 + 0.4 * lvl;
        const ink = incong ? pick(cols.filter((c) => c !== word)) : word;
        const switching = (ag === "g12_15" || ag === "g15p") && lvl > 0.5;
        const rule = switching && Math.random() < 0.5 ? "word" : "ink";
        const target = rule === "ink" ? ink : word;
        return {
          prompt: switching ? <span className="rounded-full bg-white/80 px-4 py-1">{rule === "ink" ? "RƏNG" : "SÖZ"}</span> : "Yazının RƏNGİNİ seç",
          stimulus: <div className="text-6xl font-black sm:text-7xl" style={{ color: ink.c }}>{word.n}</div>,
          options: cols.map((c) => <span key={c.n} className="inline-block h-14 w-14 rounded-full shadow-inner sm:h-16 sm:w-16" style={{ background: c.c }} />),
          correct: cols.indexOf(target),
          maxMs: lerp(4500, 2000, lvl) * sp,
        };
      };
    }
    case "opposite": {
      return (lvl) => {
        const side = Math.random() < 0.5 ? 0 : 1;
        const same = lvl > 0.5 && Math.random() < 0.3;
        const frame = lvl > 0.5 ? (same ? "#52c58a" : "#a78bfa") : "#cfe2df";
        return {
          prompt: same ? "Yaşıl çərçivə: EYNİ tərəf!" : "ƏKS tərəfə bas!",
          stimulus: (
            <div className="relative h-36 w-full max-w-md rounded-3xl bg-white/70" style={{ border: `6px solid ${frame}` }}>
              <span className="pop-in absolute top-1/2 -translate-y-1/2 text-7xl" style={side === 0 ? { left: "10%" } : { right: "10%" }}>{pick(th.good)}</span>
            </div>
          ),
          options: [<Big key="l">◀ Sol</Big>, <Big key="r">Sağ ▶</Big>],
          correct: same ? side : 1 - side,
          maxMs: lerp(3500, 1500, lvl) * sp,
        };
      };
    }
    case "nback": {
      const n = nbackN(cfg.p, ag);
      const set = sample(all, kid ? 5 : 6);
      const hist: string[] = [];
      return (lvl) => {
        const can = hist.length >= n;
        const match = can && Math.random() < 0.3;
        const ref = can ? hist[hist.length - n] : "";
        const g = match ? ref : pick(set.filter((x) => !can || x !== ref));
        hist.push(g);
        const stim = <div className="pop-in text-[7rem] font-black leading-none">{g}</div>;
        if (!can) return { stimulus: stim, prompt: "Yadda saxla…", options: [], correct: -1, noAnswer: 1500 * sp + 200 };
        return {
          prompt: `${n} addım əvvəlki ilə eynidir?`,
          stimulus: stim,
          options: [<Big key="e">Eyni</Big>, <Big key="f">Fərqli</Big>],
          correct: match ? 0 : 1,
          maxMs: lerp(4000, 2200, lvl) * sp + 400,
        };
      };
    }
    case "oddout": {
      return (lvl) => {
        const k = clamp(2 + Math.floor(lvl * 3.2), 2, kid ? 4 : 5);
        const types = lvl < 0.3 ? ["glyph", "size"] : lvl < 0.6 ? ["size", "rot", "hue", "glyph"] : ["size", "rot", "hue"];
        const type = pick(types);
        const odd = randInt(0, k * k - 1);
        const fs = k <= 3 ? 54 : k === 4 ? 44 : 36;
        const base = pick(th.good);
        const other = pick(th.good.filter((x) => x !== base));
        const rotG = pick(asym);
        const hue = randInt(0, 359);
        const dHue = lerp(95, 22, lvl);
        const cells = Array.from({ length: k * k }, (_, i) => {
          const isOdd = i === odd;
          if (type === "hue")
            return <span key={i} className="inline-block rounded-2xl" style={{ width: fs, height: fs, background: `hsl(${isOdd ? hue + dHue : hue} 65% 62%)` }} />;
          const g = type === "glyph" ? (isOdd ? other : base) : type === "rot" ? rotG : base;
          const st = type === "size" && isOdd ? { transform: `scale(${lerp(1.5, 1.12, lvl)})` } : type === "rot" && isOdd ? { transform: `rotate(${lerp(180, 30, lvl)}deg)` } : {};
          return <span key={i} className="inline-block font-black" style={{ fontSize: fs, lineHeight: 1, ...st }}>{g}</span>;
        });
        return { prompt: "Fərqli olanı tap", options: cells, layout: `cells${k}`, correct: odd, maxMs: lerp(9000, 5000, lvl) * sp + 2000 };
      };
    }
    case "shapematch": {
      return (lvl) => {
        const g = pick(asym);
        const maxA = kid ? lerp(0, 90, lvl) : lerp(0, 180, lvl);
        const nOpt = lvl < 0.35 ? 2 : lvl < 0.7 ? 3 : 4;
        const ci = randInt(0, nOpt - 1);
        const ang = () => Math.round(rand(-maxA, maxA) / 15) * 15;
        const opts = Array.from({ length: nOpt }, (_, i) => (
          <span key={i} className="inline-block text-6xl font-black" style={{ transform: `${i === ci ? "" : "scaleX(-1) "}rotate(${ang()}deg)` }}>{g}</span>
        ));
        return {
          prompt: kid ? "Hansı eyni tərəfə baxır?" : "Hansı nümunənin fırlanmış halıdır?",
          stimulus: <div className="text-[6.5rem] font-black leading-none">{g}</div>,
          options: opts, correct: ci, maxMs: lerp(9000, 5000, lvl) * sp + 2000,
        };
      };
    }
    case "pattern": {
      return (lvl) => {
        if (kid || lvl < 0.35) {
          const forms = lvl < 0.2 ? ["AB"] : lvl < 0.5 ? ["AB", "AAB", "ABB"] : ["AB", "AAB", "ABB", "ABC", "AABB"];
          const f = pick(forms);
          const [A, B, C] = sample(th.good, 3);
          const map: Record<string, string> = { A, B, C };
          const len = f.length * 2 + (lvl > 0.5 ? 1 : 0);
          const seq = Array.from({ length: len + 1 }, (_, i) => map[f[i % f.length]]);
          const ans = seq[len];
          const dis = sample(all.filter((x) => x !== ans), 3);
          const opts = shuffle([ans, ...dis]);
          return {
            prompt: "Sıra necə davam edir?",
            stimulus: <div className="flex flex-wrap items-center justify-center gap-3 text-5xl">{seq.slice(0, len).map((s, i) => <span key={i}>{s}</span>)}<span className="rounded-2xl border-4 border-dashed border-ink/30 px-4 text-4xl">?</span></div>,
            options: opts.map((o) => <span key={o} className="text-5xl">{o}</span>), correct: opts.indexOf(ans),
          };
        }
        const kinds = lvl < 0.5 ? ["arith"] : lvl < 0.75 ? ["arith", "geo", "alt"] : ["arith", "geo", "alt", "sq", "fib"];
        const kind = pick(kinds);
        let seq: number[] = [];
        let d = 1;
        if (kind === "arith") { const a = randInt(1, 12); d = randInt(2, 3 + Math.floor(lvl * 7)); seq = [0, 1, 2, 3, 4].map((i) => a + i * d); }
        else if (kind === "geo") { const a = randInt(1, 3); const r = lvl > 0.8 ? 3 : 2; d = r; seq = [0, 1, 2, 3, 4].map((i) => a * r ** i); }
        else if (kind === "alt") { const a = randInt(1, 9); const x = randInt(1, 4), y = randInt(2, 6); d = x + y; seq = [a]; for (let i = 0; i < 5; i++) seq.push(seq[i] + (i % 2 ? y : x)); }
        else if (kind === "sq") { const s0 = randInt(1, 4); seq = [0, 1, 2, 3, 4].map((i) => (s0 + i) ** 2); d = 2 * (s0 + 4) + 1; }
        else { const a = randInt(1, 3), b = randInt(2, 4); seq = [a, b]; for (let i = 2; i < 6; i++) seq.push(seq[i - 1] + seq[i - 2]); d = seq[4]; }
        const ans = seq[seq.length - 1];
        const shown = seq.slice(0, -1);
        const set = new Set<number>([ans]);
        const cand = [ans + 1, ans - 1, ans + 2, ans - 2, ans + d, ans - d, ans + 10];
        for (const c of shuffle(cand)) if (c > 0 && set.size < 4) set.add(c);
        const opts = shuffle([...set]);
        return {
          prompt: "Sonrakı rəqəm hansıdır?",
          stimulus: <div className="flex flex-wrap items-center justify-center gap-3 text-4xl font-black">{shown.map((s, i) => <span key={i} className="rounded-2xl bg-white/80 px-3 py-2">{s}</span>)}<span className="rounded-2xl border-4 border-dashed border-ink/30 px-4">?</span></div>,
          options: opts.map((o) => <Big key={o}>{o}</Big>), correct: opts.indexOf(ans),
        };
      };
    }
    case "category": {
      const shapes = ["●", "■", "▲", "★"];
      const cols = ["#e9825f", "#4f8fd6", "#5cb27c", "#e0a63c", "#8c7bd1"];
      let last = "";
      const card = (s: string, c: string, size = "text-7xl") => <span className={`${size} font-black leading-none`} style={{ color: c }}>{s}</span>;
      return (lvl) => {
        const [s1, s2] = sample(shapes, 2);
        const [c1, c2] = sample(cols, 2);
        const stimIsA = Math.random() < 0.5;
        const stim = stimIsA ? { s: s1, c: c2 } : { s: s2, c: c1 };
        const sw = Math.random() < 0.2 + 0.4 * lvl;
        const dim = last ? (sw ? (last === "shape" ? "color" : "shape") : last) : pick(["shape", "color"]);
        last = dim;
        const reverse = lvl > 0.65 && Math.random() < 0.3;
        let corr = dim === "shape" ? (stim.s === s1 ? 0 : 1) : stim.c === c1 ? 0 : 1;
        if (reverse) corr = 1 - corr;
        return {
          prompt: <span className="rounded-full bg-white/85 px-5 py-1.5 text-2xl font-extrabold" style={{ color: dim === "shape" ? "#4f8fd6" : "#e9825f" }}>{dim === "shape" ? "🔷 FORMA" : "🎨 RƏNG"}{reverse ? "  ↔ ƏKSİNƏ" : ""}</span>,
          stimulus: <div className="rounded-3xl bg-white/80 px-10 py-5 shadow-inner">{card(stim.s, stim.c, "text-8xl")}</div>,
          options: [card(s1, c1), card(s2, c2)], correct: corr, maxMs: lerp(5000, 2300, lvl) * sp,
        };
      };
    }
    case "numcompare": {
      return (lvl) => {
        if (kid) {
          const mx = 5 + Math.floor(lvl * 9);
          const diff = Math.max(1, Math.round(lerp(4, 1, lvl)));
          const a = randInt(diff + 1, mx), b = a - diff;
          const first = Math.random() < 0.5;
          const [x, y] = first ? [a, b] : [b, a];
          const dots = (n: number) => <div className="grid max-w-[170px] grid-cols-5 gap-1.5">{Array.from({ length: n }, (_, i) => <span key={i} className="h-5 w-5 rounded-full" style={{ background: th.hue ? `hsl(${th.hue} 60% 55%)` : "#4f8fd6" }} />)}</div>;
          return { prompt: "Hansında daha ÇOXDUR?", options: [dots(x), dots(y)], correct: x > y ? 0 : 1, maxMs: lerp(6000, 3200, lvl) * sp + 1000 };
        }
        const wantMax = !(lvl > 0.5 && Math.random() < 0.35);
        let la = "", lb = "", va = 0, vb = 0;
        if (ag === "g9_12" || lvl < 0.3) {
          const mag = lvl < 0.4 ? 99 : 999;
          va = randInt(10, mag); const df = Math.max(2, Math.round(lerp(40, 3, lvl))); vb = va + (Math.random() < 0.5 ? df : -df);
          la = String(va); lb = String(vb);
        } else if (ag === "g12_15" || lvl < 0.5) {
          const x = randInt(3, 12), y = randInt(3, 12), u = randInt(3, 12), v = randInt(3, 12);
          va = x * y; vb = u * v; if (va === vb) vb += 1; la = `${x}×${y}`; lb = `${u}×${v}`;
        } else {
          const n1 = randInt(1, 8), d1 = randInt(n1 + 1, 9), n2 = randInt(1, 8), d2 = randInt(n2 + 1, 9);
          va = n1 / d1; vb = n2 / d2; if (Math.abs(va - vb) < 0.001) vb += 0.05; la = `${n1}/${d1}`; lb = `${n2}/${d2}`;
        }
        return {
          prompt: wantMax ? "Hansı BÖYÜKDÜR?" : "Hansı KİÇİKDİR?",
          options: [<Big key="a">{la}</Big>, <Big key="b">{lb}</Big>],
          correct: (va > vb) === wantMax ? 0 : 1, maxMs: lerp(7000, 3500, lvl) * sp + 1000,
        };
      };
    }
    case "tone": {
      return (lvl) => {
        const f1 = randInt(300, 700);
        const delta = lerp(0.35, 0.03, lvl) * f1;
        const hs = Math.random() < 0.5;
        const f2 = hs ? f1 + delta : f1 - delta;
        return {
          prompt: "🔊 Hansı səs daha yüksəkdir?",
          play: async (api) => {
            api.show(<Dot on label="1" color="#8c7bd1" />); api.beep(f1, 520); await api.sleep(850);
            api.show(<Dot on={false} />); await api.sleep(300);
            api.show(<Dot on label="2" color="#e9825f" />); api.beep(f2, 520); await api.sleep(850);
            api.show(<div className="text-5xl">🤔</div>);
          },
          options: [<Big key="1">1-ci səs</Big>, <Big key="2">2-ci səs</Big>], correct: hs ? 1 : 0,
        };
      };
    }
    case "durcompare": {
      return (lvl) => {
        const d1 = randInt(600, 1100);
        const ratio = lerp(2.0, 1.12, lvl);
        const lf = Math.random() < 0.5;
        const d2 = lf ? d1 / ratio : d1 * ratio;
        return {
          prompt: "Hansı dairə daha UZUN yandı?",
          play: async (api) => {
            api.show(<Dot on color="#4f8fd6" />); await api.sleep(d1);
            api.show(<Dot on={false} />); await api.sleep(550);
            api.show(<Dot on color="#e9825f" />); await api.sleep(d2);
            api.show(<Dot on={false} />);
          },
          options: [<Big key="a" c="#4f8fd6">1-ci (mavi)</Big>, <Big key="b" c="#e9825f">2-ci (narıncı)</Big>],
          correct: d1 > d2 ? 0 : 1,
        };
      };
    }
    case "rhythmcmp": {
      return (lvl) => {
        const gaps = kid ? [350, 700] : [250, 500, 750];
        const len = 3 + Math.floor(lvl * 4);
        const A = Array.from({ length: len }, () => pick(gaps));
        const same = Math.random() < 0.5;
        const B = [...A];
        if (!same) { const i = randInt(0, len - 1); B[i] = pick(gaps.filter((g) => g !== A[i])); }
        const playSeq = async (api: PlayApi, seq: number[], color: string) => {
          for (const g of seq) {
            if (!api.alive()) return;
            api.show(<Dot on color={color} />); api.beep(640, 90); await api.sleep(110);
            api.show(<Dot on={false} />); await api.sleep(g);
          }
          api.show(<Dot on color={color} />); api.beep(640, 90); await api.sleep(110); api.show(<Dot on={false} />);
        };
        return {
          prompt: "🔊 İki ritm eynidir?",
          play: async (api) => { await playSeq(api, A, "#8c7bd1"); await api.sleep(1100); await playSeq(api, B, "#e9825f"); },
          options: [<Big key="e">Eyni</Big>, <Big key="f">Fərqli</Big>], correct: same ? 0 : 1,
        };
      };
    }
    case "coding": {
      let key: string[] = [];
      let count = 0;
      return (lvl) => {
        const k = kid ? 4 : 4 + Math.floor(lvl * 5);
        if (!key.length || count % 14 === 0 || key.length !== k) key = sample(all, k);
        count++;
        const idx = randInt(0, k - 1);
        return {
          prompt: "Bu işarənin rəqəmi hansıdır?",
          stimulus: (
            <div className="flex flex-col items-center gap-4">
              <div className="flex flex-wrap justify-center gap-2 rounded-2xl bg-white/80 p-3">
                {key.map((s, i) => (
                  <div key={i} className="flex flex-col items-center rounded-xl border border-ink/10 px-2.5 py-1">
                    <span className="text-2xl">{s}</span><span className="text-lg font-black text-primary-dark">{i + 1}</span>
                  </div>
                ))}
              </div>
              <div className="text-[5.5rem] font-black leading-none">{key[idx]}</div>
            </div>
          ),
          options: key.map((_, i) => <Big key={i}>{i + 1}</Big>), correct: idx, maxMs: lerp(7000, 3500, lvl) * sp + 1500,
        };
      };
    }
    case "count": {
      return (lvl) => {
        const total = 6 + Math.floor(lvl * 8);
        const T = randInt(2, 3 + Math.floor(lvl * 4));
        const tg = th.good[0];
        const pos = new Set(sample(Array.from({ length: total }, (_, i) => i), T));
        const dis = all.filter((x) => x !== tg);
        const seq: string[] = [];
        for (let i = 0; i < total; i++) {
          let g = pos.has(i) ? tg : pick(dis);
          while (!pos.has(i) && seq.length && g === seq[seq.length - 1]) g = pick(dis);
          seq.push(g);
        }
        const ms = lerp(950, 480, lvl) * (0.6 + sp * 0.4);
        const set = new Set<number>([T]);
        for (const c of shuffle([T - 1, T + 1, T + 2, T - 2, T + 3])) if (c >= 0 && set.size < (kid ? 3 : 4)) set.add(c);
        const opts = [...set].sort((a, b) => a - b);
        return {
          prompt: <span>Neçə dəfə <span className="text-3xl">{tg}</span> gördün?</span>,
          play: async (api) => {
            api.show(<div className="text-4xl">Hazır ol…</div>); await api.sleep(900);
            for (const g of seq) {
              if (!api.alive()) return;
              api.show(<div className="pop-in text-[6.5rem] font-black leading-none">{g}</div>); await api.sleep(ms * 0.72);
              api.show(<div className="h-6" />); await api.sleep(ms * 0.28);
            }
            api.show(<div className="text-5xl">🤔</div>);
          },
          options: opts.map((o) => <Big key={o}>{o}</Big>), correct: opts.indexOf(T),
        };
      };
    }
    case "missing": {
      return (lvl) => {
        const N = 3 + Math.floor(lvl * 5);
        const items = sample(all.length >= N + 3 ? all : [...all, ...ASYM_EMOJI], N + 3);
        const shown = items.slice(0, N);
        const m = randInt(0, N - 1);
        const miss = shown[m];
        const rest = shown.filter((_, i) => i !== m);
        const row = (arr: string[], hide = false) => (
          <div className="flex flex-wrap items-center justify-center gap-3 text-5xl">{arr.map((s, i) => <span key={i} className="rounded-2xl bg-white/80 px-3 py-2">{hide ? "❔" : s}</span>)}</div>
        );
        const opts = shuffle([miss, ...items.slice(N, N + 3)]);
        return {
          prompt: "Hansı yoxa çıxdı?",
          play: async (api) => {
            api.show(row(shown)); await api.sleep(Math.max(2600, N * 750 * (0.5 + sp * 0.5)));
            api.show(<div className="text-5xl">🙈</div>); await api.sleep(900);
            api.show(row(rest));
          },
          options: opts.map((o) => <span key={o} className="text-5xl">{o}</span>), correct: opts.indexOf(miss),
        };
      };
    }
    case "newitem": {
      return (lvl) => {
        const N = 3 + Math.floor(lvl * 6);
        const items = sample(all.length >= N + 1 ? all : [...all, ...ASYM_EMOJI], N + 1);
        const studied = items.slice(0, N);
        const fresh = items[N];
        const opts = shuffle([fresh, ...sample(studied, 3)]);
        return {
          prompt: "Hansı YENİ idi (əvvəl göstərilməmişdi)?",
          play: async (api) => {
            for (let i = 0; i < studied.length; i++) {
              if (!api.alive()) return;
              api.show(<div className="pop-in text-[6.5rem] leading-none">{studied[i]}</div>); await api.sleep(900 * (0.5 + sp * 0.5));
              api.show(<div className="h-6" />); await api.sleep(220);
            }
            api.show(<div className="text-5xl">🤔</div>);
          },
          options: opts.map((o) => <span key={o} className="text-5xl">{o}</span>), correct: opts.indexOf(fresh),
        };
      };
    }
    case "locrecall": {
      return (lvl) => {
        const cols = kid || lvl < 0.5 ? 3 : 4;
        const cells = cols * 3;
        const n = 2 + Math.floor(lvl * 4);
        const places = sample(Array.from({ length: cells }, (_, i) => i), n);
        const glyphs = sample(all, n);
        const q = randInt(0, n - 1);
        const grid = (withItems: boolean) => (
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, 64px)` }}>
            {Array.from({ length: cells }, (_, i) => {
              const j = places.indexOf(i);
              return <div key={i} className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/80 text-4xl">{withItems && j >= 0 ? glyphs[j] : ""}</div>;
            })}
          </div>
        );
        return {
          prompt: "Hardaydı?",
          play: async (api) => {
            api.show(grid(true)); await api.sleep(n * 900 * (0.5 + sp * 0.5) + 1200);
            api.show(<div className="flex flex-col items-center gap-2"><span className="text-7xl">{glyphs[q]}</span><span className="text-lg font-bold">hansı xanada idi?</span></div>);
          },
          options: Array.from({ length: cells }, (_, i) => <span key={i} className="block h-10 w-10" />),
          layout: `cells${cols}`, correct: places[q],
        };
      };
    }
  }
  return () => ({ options: [<Big key="x">OK</Big>], correct: 0 });
}
