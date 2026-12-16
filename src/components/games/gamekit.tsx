"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { AgeGroup } from "@/lib/types";

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const randInt = (a: number, b: number) => Math.floor(rand(a, b + 1));
export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
export const sd = (a: number[]) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};
export const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const sample = <T,>(arr: T[], n: number): T[] => shuffle(arr).slice(0, n);
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const AG_SPEED: Record<AgeGroup, number> = { g5_9: 1.0, g9_12: 0.85, g12_15: 0.72, g15p: 0.62 };

/* ---------- Səs ---------- */
let actx: AudioContext | null = null;
export function beep(freq = 520, ms = 160, vol = 0.18, type: OscillatorType = "sine") {
  try {
    if (!actx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      actx = new AC();
    }
    if (actx.state === "suspended") void actx.resume();
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    o.frequency.value = freq;
    const t = actx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + ms / 1000 + 0.02);
  } catch {
    /* səs mövcud deyil */
  }
}

/* ---------- Hook-lar ---------- */
export function useLatest<T>(v: T) {
  const r = useRef(v);
  useEffect(() => {
    r.current = v;
  });
  return r;
}

export function useTimers() {
  const ids = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, Math.max(0, ms));
    ids.current.push(id);
    return id;
  }, []);
  useEffect(() => {
    const list = ids.current;
    return () => {
      list.forEach((i) => window.clearTimeout(i));
      list.length = 0;
    };
  }, []);
  return later;
}

export function useClock(durationSec: number, onEnd: () => void) {
  const [frac, setFrac] = useState(0);
  const endedRef = useRef(false);
  const startRef = useRef(0);
  const cb = useLatest(onEnd);
  useEffect(() => {
    endedRef.current = false;
    startRef.current = performance.now();
    const id = window.setInterval(() => {
      const f = (performance.now() - startRef.current) / (durationSec * 1000);
      setFrac(Math.min(1, f));
      if (f >= 1 && !endedRef.current) {
        endedRef.current = true;
        cb.current();
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [durationSec, cb]);
  const elapsed = useCallback(() => (performance.now() - startRef.current) / 1000, []);
  return { frac, endedRef, elapsed };
}

/* ---------- UI ---------- */
export function TimeBar({ frac, color = "#3d9a94", left }: { frac: number; color?: string; left?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      {left}
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/70 ring-1 ring-black/5">
        <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${(1 - frac) * 100}%`, background: color }} />
      </div>
    </div>
  );
}

export function Stage({
  children,
  hue = 180,
  className = "",
  style,
  dark = false,
}: {
  children: ReactNode;
  hue?: number;
  className?: string;
  style?: CSSProperties;
  dark?: boolean;
}) {
  const bg = dark
    ? `linear-gradient(160deg, hsl(${hue} 35% 22%), hsl(${(hue + 40) % 360} 40% 30%))`
    : `linear-gradient(160deg, hsl(${hue} 70% 96%), hsl(${(hue + 30) % 360} 65% 91%))`;
  return (
    <div
      className={`no-select relative w-full overflow-hidden rounded-[2rem] border border-white/80 shadow-[0_10px_40px_-20px_rgba(40,80,80,0.45)] ${className}`}
      style={{ background: bg, ...style }}
    >
      {children}
    </div>
  );
}

export function Prompt({ children }: { children: ReactNode }) {
  return <div className="text-center text-lg font-bold text-ink/80 sm:text-xl">{children}</div>;
}

export function GameButton({
  children,
  onClick,
  color = "#3d9a94",
  className = "",
  disabled,
  style,
}: {
  children: ReactNode;
  onClick?: () => void;
  color?: string;
  className?: string;
  disabled?: boolean;
  style?: CSSProperties;
}) {
  return (
    <button
      disabled={disabled}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (!disabled) onClick?.();
      }}
      className={`no-select rounded-3xl px-6 py-4 text-xl font-extrabold text-white shadow-[0_10px_22px_-10px_rgba(0,0,0,0.45)] transition active:scale-95 disabled:opacity-50 ${className}`}
      style={{ background: color, ...style }}
    >
      {children}
    </button>
  );
}

export function Stars({ n }: { n: number }) {
  return (
    <div className="chip bg-white/80 text-amber-600 ring-1 ring-amber-200">
      <span>⭐</span>
      <span>{n}</span>
    </div>
  );
}
