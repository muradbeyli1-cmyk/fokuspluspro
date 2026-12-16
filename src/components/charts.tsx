import type { ReactNode } from "react";
import { DOMAIN_META, type Domain } from "@/lib/types";
import { classify } from "@/lib/norms";

const INK = "#24403f";
const SOFT = "#7a9190";
export const SS_MIN = 55;
export const SS_MAX = 145;

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};
const arc = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) => {
  const [x0, y0] = polar(cx, cy, r1, a0), [x1, y1] = polar(cx, cy, r1, a1);
  const [x2, y2] = polar(cx, cy, r0, a1), [x3, y3] = polar(cx, cy, r0, a0);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${x0},${y0} A${r1},${r1} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${large} 0 ${x3},${y3} Z`;
};
const f = (n: number, d = 0) => n.toFixed(d);

/* ================= RADAR ================= */
export interface RadarSeries { name: string; color: string; values: (number | null)[]; dashed?: boolean }
export function RadarChart({ labels, icons, series, size = 400, min = 55, max = 135 }: { labels: string[]; icons?: string[]; series: RadarSeries[]; size?: number; min?: number; max?: number }) {
  const cx = size / 2, cy = size / 2, R = size / 2 - 62, n = labels.length;
  const ang = (i: number) => (360 / n) * i;
  const rad = (v: number) => ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * R;
  const poly = (vals: (number | null)[]) => vals.map((v, i) => polar(cx, cy, rad(v ?? min), ang(i)).join(",")).join(" ");
  const ring = (v: number) => Array.from({ length: n }, (_, i) => polar(cx, cy, rad(v), ang(i)).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full">
      <polygon points={ring(110)} fill="#e3f4ea" />
      <polygon points={ring(90)} fill="#ffffff" />
      {[70, 90, 110, 130].filter((v) => v <= max).map((v) => <polygon key={v} points={ring(v)} fill="none" stroke="#d3e3df" strokeWidth={1} />)}
      <polygon points={ring(100)} fill="none" stroke="#2f9e6e" strokeWidth={1.4} strokeDasharray="5 4" />
      {labels.map((_, i) => { const [x, y] = polar(cx, cy, R, ang(i)); return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#d3e3df" />; })}
      {[70, 90, 110].map((v) => <text key={v} x={cx + 4} y={cy - rad(v) - 2} fontSize={9} fill={SOFT}>{v}</text>)}
      {series.map((s, si) => (
        <g key={si}>
          <polygon points={poly(s.values)} fill={s.color} fillOpacity={s.dashed ? 0.06 : 0.22} stroke={s.color} strokeWidth={2.4} strokeDasharray={s.dashed ? "6 5" : undefined} strokeLinejoin="round" />
          {s.values.map((v, i) => { if (v == null) return null; const [x, y] = polar(cx, cy, rad(v), ang(i)); return <circle key={i} cx={x} cy={y} r={4.2} fill="#fff" stroke={s.color} strokeWidth={2.4} />; })}
        </g>
      ))}
      {labels.map((l, i) => {
        const [x, y] = polar(cx, cy, R + 34, ang(i));
        const last = series[series.length - 1];
        const v = last?.values[i];
        return (
          <g key={l}>
            <text x={x} y={y - 3} textAnchor="middle" fontSize={13} fontWeight={800} fill={INK}>{icons?.[i] ?? ""} {l}</text>
            {v != null && <text x={x} y={y + 14} textAnchor="middle" fontSize={13} fontWeight={800} fill={last.color}>{f(v)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/* ================= ZONALI ZOLAQ ================= */
export function zoneColors() {
  return [
    { from: SS_MIN, to: 80, c: "#f6d3cb" },
    { from: 80, to: 90, c: "#f8e6bf" },
    { from: 90, to: 110, c: "#cdebd9" },
    { from: 110, to: SS_MAX, c: "#bfe3e6" },
  ];
}
export interface BandItem { label: string; color: string; value: number; baseline?: number | null; sub?: string; icon?: string }
export function BandBars({ items, width = 640, rowH = 54, labelW = 150 }: { items: BandItem[]; width?: number; rowH?: number; labelW?: number }) {
  const W = width - labelW - 56;
  const x = (v: number) => labelW + ((Math.max(SS_MIN, Math.min(SS_MAX, v)) - SS_MIN) / (SS_MAX - SS_MIN)) * W;
  const H = items.length * rowH + 34;
  return (
    <svg viewBox={`0 0 ${width} ${H}`} className="h-auto w-full">
      {items.map((it, i) => {
        const y = i * rowH + 8;
        const cl = classify(it.value);
        return (
          <g key={it.label}>
            <text x={0} y={y + 20} fontSize={13} fontWeight={800} fill={INK}>{it.icon} {it.label}</text>
            {it.sub && <text x={0} y={y + 36} fontSize={10} fill={SOFT}>{it.sub}</text>}
            {zoneColors().map((z, k) => <rect key={k} x={x(z.from)} y={y + 6} width={x(z.to) - x(z.from)} height={26} fill={z.c} rx={k === 0 ? 8 : 0} />)}
            {it.baseline != null && <g><line x1={x(it.baseline)} x2={x(it.baseline)} y1={y + 2} y2={y + 36} stroke="#8c7bd1" strokeWidth={2.5} strokeDasharray="3 3" /><circle cx={x(it.baseline)} cy={y + 19} r={5} fill="#fff" stroke="#8c7bd1" strokeWidth={2.5} /></g>}
            <rect x={labelW} y={y + 14} width={Math.max(2, x(it.value) - labelW)} height={10} rx={5} fill={it.color} opacity={0.92} />
            <circle cx={x(it.value)} cy={y + 19} r={9} fill={it.color} stroke="#fff" strokeWidth={3} />
            <text x={width - 4} y={y + 24} textAnchor="end" fontSize={15} fontWeight={900} fill={cl.color}>{f(it.value)}</text>
          </g>
        );
      })}
      {[60, 70, 80, 90, 100, 110, 120, 130, 140].map((v) => (
        <g key={v}><line x1={x(v)} x2={x(v)} y1={H - 26} y2={H - 20} stroke={SOFT} /><text x={x(v)} y={H - 8} textAnchor="middle" fontSize={9.5} fill={SOFT}>{v}</text></g>
      ))}
    </svg>
  );
}

/* ================= XƏTT QRAFİKİ ================= */
export interface LineSeries { name: string; color: string; values: (number | null)[]; dashed?: boolean; width?: number }
export function LineChart({ xLabels, series, width = 640, height = 300, min = 60, max = 130, showValues = true, bandLabel = true, legend = true }: { xLabels: string[]; series: LineSeries[]; width?: number; height?: number; min?: number; max?: number; showValues?: boolean; bandLabel?: boolean; legend?: boolean }) {
  const L = 44, Rr = 36, T = 18, B = 46;
  const w = width - L - Rr, h = height - T - B;
  const x = (i: number) => L + (xLabels.length === 1 ? w / 2 : (i / (xLabels.length - 1)) * w);
  const y = (v: number) => T + (1 - (Math.max(min, Math.min(max, v)) - min) / (max - min)) * h;
  const ticks = [];
  for (let v = Math.ceil(min / 10) * 10; v <= max; v += 10) ticks.push(v);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full">
      <rect x={L} y={y(110)} width={w} height={y(90) - y(110)} fill="#dff3e8" />
      {bandLabel && <text x={L + 6} y={y(110) + 12} textAnchor="start" fontSize={10} fill="#2f9e6e" fontWeight={700}>Norma diapazonu (90–110)</text>}
      {ticks.map((v) => (
        <g key={v}><line x1={L} x2={L + w} y1={y(v)} y2={y(v)} stroke="#e4eeeb" /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize={10} fill={SOFT}>{v}</text></g>
      ))}
      <line x1={L} x2={L + w} y1={y(100)} y2={y(100)} stroke="#2f9e6e" strokeDasharray="5 4" strokeWidth={1.2} />
      {xLabels.map((l, i) => (
        <text key={i} x={x(i)} y={height - 22} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK}>{l.split("|")[0]}<tspan x={x(i)} dy={13} fontSize={9.5} fontWeight={500} fill={SOFT}>{l.split("|")[1] ?? ""}</tspan></text>
      ))}
      {series.map((s, si) => {
        const pts = s.values.map((v, i) => (v == null ? null : ([x(i), y(v)] as const)));
        const path = pts.filter(Boolean).map((p, i) => `${i ? "L" : "M"}${p![0]},${p![1]}`).join(" ");
        return (
          <g key={si}>
            <path d={path} fill="none" stroke={s.color} strokeWidth={s.width ?? 3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.dashed ? "6 5" : undefined} />
            {pts.map((p, i) => p && (
              <g key={i}>
                <circle cx={p[0]} cy={p[1]} r={4.6} fill="#fff" stroke={s.color} strokeWidth={2.6} />
                {showValues && series.length <= 3 && <text x={p[0]} y={p[1] - 10} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={s.color}>{f(s.values[i]!)}</text>}
              </g>
            ))}
          </g>
        );
      })}
      {legend && series.map((s, i) => (
        <g key={s.name} transform={`translate(${L + i * Math.min(150, w / series.length)}, ${height - 4})`}>
          <rect y={-9} width={12} height={4} rx={2} fill={s.color} /><text x={16} y={-4} fontSize={10} fill={INK}>{s.name}</text>
        </g>
      ))}
    </svg>
  );
}

/* ================= ZƏNG ƏYRİSİ ================= */
export function BellCurve({ value, baseline, color = "#2f9e9a", width = 420, height = 150, label }: { value: number; baseline?: number | null; color?: string; width?: number; height?: number; label?: string }) {
  const L = 14, w = width - 2 * L, h = height - 46;
  const pdf = (v: number) => Math.exp(-0.5 * ((v - 100) / 15) ** 2);
  const x = (v: number) => L + ((v - SS_MIN) / (SS_MAX - SS_MIN)) * w;
  const y = (v: number) => 12 + (1 - pdf(v)) * h;
  const path = (a: number, b: number) => {
    let d = `M${x(a)},${12 + h}`;
    for (let v = a; v <= b + 0.01; v += 1) d += ` L${x(v)},${y(v)}`;
    return d + ` L${x(b)},${12 + h} Z`;
  };
  const zones = zoneColors();
  const mark = (v: number, c: string, t: string, up = true) => (
    <g>
      <line x1={x(v)} x2={x(v)} y1={y(v)} y2={12 + h} stroke={c} strokeWidth={2.4} />
      <circle cx={x(v)} cy={y(v)} r={6} fill={c} stroke="#fff" strokeWidth={2.5} />
      <text x={x(v)} y={up ? y(v) - 10 : 12 + h + 28} textAnchor="middle" fontSize={11} fontWeight={800} fill={c}>{t}</text>
    </g>
  );
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full">
      {zones.map((z, i) => <path key={i} d={path(Math.max(z.from, SS_MIN), Math.min(z.to, SS_MAX))} fill={z.c} />)}
      <path d={(() => { let d = ""; for (let v = SS_MIN; v <= SS_MAX; v += 1) d += `${v === SS_MIN ? "M" : "L"}${x(v)},${y(v)} `; return d; })()} fill="none" stroke="#5d7f7c" strokeWidth={1.6} />
      <line x1={L} x2={L + w} y1={12 + h} y2={12 + h} stroke="#b9cdc9" />
      {[70, 85, 100, 115, 130].map((v) => <text key={v} x={x(v)} y={12 + h + 13} textAnchor="middle" fontSize={9.5} fill={SOFT}>{v}</text>)}
      {baseline != null && mark(baseline, "#8c7bd1", `İlkin ${f(baseline)}`, false)}
      {mark(value, color, `${label ?? "Hazırkı"} ${f(value)}`)}
    </svg>
  );
}

/* ================= GÖSTƏRİCİ (GAUGE) ================= */
export function Gauge({ value, label, size = 260 }: { value: number; label?: string; size?: number }) {
  const cx = size / 2, cy = size / 2 + 10, r1 = size / 2 - 14, r0 = r1 - 26;
  const a = (v: number) => -100 + ((Math.max(SS_MIN, Math.min(SS_MAX, v)) - SS_MIN) / (SS_MAX - SS_MIN)) * 200;
  const zones = [{ f: SS_MIN, t: 80, c: "#f2b8ab" }, { f: 80, t: 90, c: "#f4d894" }, { f: 90, t: 110, c: "#9edbb8" }, { f: 110, t: SS_MAX, c: "#93d2d9" }];
  const [nx, ny] = polar(cx, cy, r0 - 4, a(value));
  const cl = classify(value);
  return (
    <svg viewBox={`0 0 ${size} ${size * 0.8}`} className="h-auto w-full">
      {zones.map((z, i) => <path key={i} d={arc(cx, cy, r0, r1, a(z.f), a(z.t))} fill={z.c} />)}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={9} fill={INK} />
      <text x={cx} y={cy - 36} textAnchor="middle" fontSize={34} fontWeight={900} fill={cl.color}>{f(value)}</text>
      <text x={cx} y={cy + 26} textAnchor="middle" fontSize={12} fontWeight={800} fill={cl.color}>{cl.label}</text>
      {label && <text x={cx} y={cy + 44} textAnchor="middle" fontSize={11} fill={SOFT}>{label}</text>}
    </svg>
  );
}

/* ================= MÜQAYİSƏ SÜTUNLARI ================= */
export function CompareColumns({ rows, width = 640, height = 280 }: { rows: { label: string; color: string; baseline: number | null; latest: number | null; icon?: string }[]; width?: number; height?: number }) {
  const L = 36, B = 52, T = 22;
  const w = width - L - 10, h = height - T - B;
  const y = (v: number) => T + (1 - (Math.max(55, Math.min(135, v)) - 55) / 80) * h;
  const gw = w / rows.length;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full">
      <rect x={L} y={y(110)} width={w} height={y(90) - y(110)} fill="#dff3e8" />
      {[60, 80, 100, 120].map((v) => <g key={v}><line x1={L} x2={L + w} y1={y(v)} y2={y(v)} stroke="#e4eeeb" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize={10} fill={SOFT}>{v}</text></g>)}
      <line x1={L} x2={L + w} y1={y(100)} y2={y(100)} stroke="#2f9e6e" strokeDasharray="5 4" />
      {rows.map((r, i) => {
        const cx = L + gw * i + gw / 2, bw = Math.min(30, gw / 3);
        return (
          <g key={r.label}>
            {r.baseline != null && <g><rect x={cx - bw - 3} y={y(r.baseline)} width={bw} height={y(55) - y(r.baseline)} rx={6} fill="#c9c0ee" /><text x={cx - bw / 2 - 3} y={y(r.baseline) - 5} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#7566b8">{f(r.baseline)}</text></g>}
            {r.latest != null && <g><rect x={cx + 3} y={y(r.latest)} width={bw} height={y(55) - y(r.latest)} rx={6} fill={r.color} /><text x={cx + bw / 2 + 3} y={y(r.latest) - 5} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={r.color}>{f(r.latest)}</text></g>}
            <text x={cx} y={height - 30} textAnchor="middle" fontSize={11} fontWeight={800} fill={INK}>{r.icon} {r.label}</text>
          </g>
        );
      })}
      <g transform={`translate(${L}, ${height - 8})`}><rect y={-9} width={12} height={8} rx={3} fill="#c9c0ee" /><text x={17} y={-2} fontSize={10} fill={INK}>İlkin ölçmə</text><rect x={100} y={-9} width={12} height={8} rx={3} fill="#2f9e9a" /><text x={117} y={-2} fontSize={10} fill={INK}>Son ölçmə</text></g>
    </svg>
  );
}

/* ================= METRİK NORMA ZOLAĞI ================= */
export function MetricNormBar({ value, baseline, mean, sd, higherBetter, unit, dec = 0, width = 560 }: { value: number; baseline?: number | null; mean: number; sd: number; higherBetter: boolean; unit: string; dec?: number; width?: number }) {
  const L = 6, w = width - 12;
  const lo = mean - 3 * sd, hi = mean + 3 * sd;
  const pos = (v: number) => {
    let t = (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo);
    if (!higherBetter) t = 1 - t;
    return L + t * w;
  };
  const seg = (a: number, b: number, c: string) => <rect x={Math.min(pos(a), pos(b))} y={10} width={Math.abs(pos(b) - pos(a))} height={16} fill={c} />;
  return (
    <svg viewBox={`0 -9 ${width} 67`} className="h-auto w-full">
      <g>
        {seg(mean - 3 * sd, mean - 1.33 * sd, "#f6d3cb")}
        {seg(mean - 1.33 * sd, mean - 0.67 * sd, "#f8e6bf")}
        {seg(mean - 0.67 * sd, mean + 0.67 * sd, "#cdebd9")}
        {seg(mean + 0.67 * sd, mean + 3 * sd, "#bfe3e6")}
      </g>
      <line x1={pos(mean)} x2={pos(mean)} y1={6} y2={30} stroke="#2f9e6e" strokeWidth={1.5} strokeDasharray="3 2" />
      <text x={pos(mean)} y={44} textAnchor="middle" fontSize={9.5} fill="#2f9e6e" fontWeight={700}>norma {mean.toFixed(dec)}</text>
      {baseline != null && <circle cx={pos(baseline)} cy={18} r={5.5} fill="#fff" stroke="#8c7bd1" strokeWidth={2.5} />}
      <circle cx={pos(value)} cy={18} r={8} fill="#2f9e9a" stroke="#fff" strokeWidth={3} />
      <text x={pos(value)} y={5} textAnchor="middle" fontSize={11} fontWeight={900} fill="#2f6f6c">{value.toFixed(dec)} {unit}</text>
      <text x={L} y={54} fontSize={9} fill={SOFT}>{higherBetter ? "daha zəif" : "daha yaxşı"}</text>
      <text x={width - 6} y={54} textAnchor="end" fontSize={9} fill={SOFT}>{higherBetter ? "daha güclü" : "daha zəif"}</text>
    </svg>
  );
}

/* ================= SEANS ZOLAĞI ================= */
export function SessionStrip({ total = 25, done, measure, scores, width = 640 }: { total?: number; done: Set<number>; measure: number[]; scores?: Record<number, number>; width?: number }) {
  const gap = 5, cw = (width - gap * (total - 1)) / total;
  return (
    <svg viewBox={`0 0 ${width} 70`} className="h-auto w-full">
      {Array.from({ length: total }, (_, i) => {
        const s = i + 1, isM = measure.includes(s), d = done.has(s);
        const sc = scores?.[s];
        const hh = d ? 18 + ((sc ?? 60) / 100) * 30 : 14;
        return (
          <g key={s}>
            <rect x={i * (cw + gap)} y={52 - hh} width={cw} height={hh} rx={4} fill={d ? (isM ? "#8c7bd1" : "#4aa8a1") : "#e4eeeb"} />
            {isM && <circle cx={i * (cw + gap) + cw / 2} cy={6} r={4} fill="#8c7bd1" />}
            <text x={i * (cw + gap) + cw / 2} y={65} textAnchor="middle" fontSize={8.5} fill={SOFT}>{s}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ================= KİÇİK ================= */
export function Sparkline({ values, color = "#2f9e9a", width = 120, height = 36 }: { values: number[]; color?: string; width?: number; height?: number }) {
  if (values.length < 2) return <svg width={width} height={height} />;
  const mn = Math.min(...values), mx = Math.max(...values), rg = mx - mn || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (width - 8) + 4},${height - 6 - ((v - mn) / rg) * (height - 12)}`);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1].split(",")[0]} cy={pts[pts.length - 1].split(",")[1]} r={3.5} fill={color} />
    </svg>
  );
}

export function Donut({ value, color, size = 92, children }: { value: number; color: string; size?: number; children?: ReactNode }) {
  const r = size / 2 - 9, c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e8f0ee" strokeWidth={9} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeDasharray={`${(Math.max(0, Math.min(100, value)) / 100) * c} ${c}`} />
      </svg>
      <div className="absolute text-center text-lg font-black" style={{ color }}>{children ?? Math.round(value)}</div>
    </div>
  );
}

export function DomainDot({ d }: { d: Domain }) {
  return <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: DOMAIN_META[d].color }} />;
}

export function ScoreBadge({ ss }: { ss: number }) {
  const c = classify(ss);
  return <span className="chip" style={{ background: c.soft, color: c.color }}>{c.label}</span>;
}
