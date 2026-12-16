import { METRICS, percentile, standardScore, classify } from "./norms";
import { DOMAINS, MEASURE_SESSIONS, type Domain, type Gender } from "./types";
import { ageOf } from "./age";

export interface ResultRow {
  sessionNo: number;
  taskIdx: number;
  mode: string;
  domain: string;
  title: string;
  score: number;
  metrics: Record<string, number>;
  durationSec: number;
  createdAt: Date;
  runId: number;
}

export interface DomainScore {
  ss: number;
  pct: number;
  parts: { key: string; value: number; ss: number }[];
}

export interface MeasurePoint {
  session: number;
  date: Date;
  age: number;
  raw: Record<string, number>;
  domains: Partial<Record<Domain, DomainScore>>;
  overall: number;
}

const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export function rawMetrics(rows: ResultRow[]): Record<string, number> {
  const bm: Record<string, Record<string, number>> = {};
  for (const r of rows) bm[r.mode] = r.metrics;
  const m: Record<string, number> = {};
  const { cpt, gng, waitstar, sync, stopwatch, corsi, digit, oddout, shapematch } = bm;
  if (cpt) {
    m.hitRate = cpt.hitRate;
    m.rtSd = cpt.rtSd;
    m.cptCommission = cpt.commissionRate;
  }
  if (gng) m.ngCommission = gng.commissionRate;
  const tapMin = (cpt?.minutes ?? 0) + (gng?.minutes ?? 0);
  if (tapMin > 0) m.extraPerMin = ((cpt?.extraTaps ?? 0) + (gng?.extraTaps ?? 0)) / tapMin;
  if (waitstar && waitstar.minutes > 0) m.waitPerMin = waitstar.extraTaps / waitstar.minutes;
  if (sync) m.syncDev = sync.syncDev;
  if (stopwatch) m.timeErr = stopwatch.timeErr;
  if (corsi) m.visualSpan = corsi.span;
  if (digit) {
    m.digitFwd = digit.digitFwd;
    m.digitBwd = digit.digitBwd;
  }
  const pa = [oddout?.acc, shapematch?.acc].filter((x): x is number => typeof x === "number");
  const pr = [oddout?.rt, shapematch?.rt].filter((x): x is number => typeof x === "number" && x > 0);
  if (pa.length) m.percAcc = avg(pa);
  if (pr.length) m.percRt = avg(pr);
  for (const k of Object.keys(m)) if (!Number.isFinite(m[k])) delete m[k];
  return m;
}

export function computeMeasure(rows: ResultRow[], birthDate: string, gender: Gender, session: number): MeasurePoint | null {
  const mine = rows.filter((r) => r.sessionNo === session);
  if (!mine.length) return null;
  const date = new Date(Math.max(...mine.map((r) => r.createdAt.getTime())));
  const age = ageOf(birthDate, date);
  const raw = rawMetrics(mine);
  const domains: Partial<Record<Domain, DomainScore>> = {};
  for (const d of DOMAINS) {
    const parts = METRICS.filter((m) => m.domain === d && raw[m.key] !== undefined).map((m) => ({
      key: m.key,
      value: raw[m.key],
      ss: standardScore(m.key, raw[m.key], age, gender),
    }));
    if (!parts.length) continue;
    const ss = avg(parts.map((p) => p.ss));
    domains[d] = { ss, pct: percentile(ss), parts };
  }
  const vals = Object.values(domains).map((d) => d!.ss);
  if (!vals.length) return null;
  return { session, date, age, raw, domains, overall: avg(vals) };
}

export interface TrainSession {
  session: number;
  avg: number;
  minutes: number;
  tasks: number;
  date: Date;
  byDomain: Partial<Record<Domain, number>>;
}

export interface Profile {
  measures: MeasurePoint[];
  baseline: MeasurePoint | null;
  latest: MeasurePoint | null;
  train: TrainSession[];
  totalMinutes: number;
  sessionsDone: number;
  modeScores: { mode: string; title: string; domain: Domain; first: number; last: number; n: number }[];
}

export function buildProfile(rows: ResultRow[], birthDate: string, gender: Gender): Profile {
  const measures: MeasurePoint[] = [];
  for (const s of MEASURE_SESSIONS) {
    const mp = computeMeasure(rows, birthDate, gender, s);
    if (mp) measures.push(mp);
  }
  const bySession = new Map<number, ResultRow[]>();
  for (const r of rows) {
    if (!bySession.has(r.sessionNo)) bySession.set(r.sessionNo, []);
    bySession.get(r.sessionNo)!.push(r);
  }
  const train: TrainSession[] = [];
  for (const [session, rs] of [...bySession.entries()].sort((a, b) => a[0] - b[0])) {
    if (MEASURE_SESSIONS.includes(session)) continue;
    const byDomain: Partial<Record<Domain, number>> = {};
    for (const d of DOMAINS) {
      const x = rs.filter((r) => r.domain === d).map((r) => r.score);
      if (x.length) byDomain[d] = avg(x);
    }
    train.push({
      session,
      avg: avg(rs.map((r) => r.score)),
      minutes: rs.reduce((a, r) => a + r.durationSec, 0) / 60,
      tasks: new Set(rs.map((r) => r.taskIdx)).size,
      date: new Date(Math.max(...rs.map((r) => r.createdAt.getTime()))),
      byDomain,
    });
  }
  const totalMinutes = rows.reduce((a, r) => a + r.durationSec, 0) / 60;
  const sessionsDone = bySession.size;

  const byMode = new Map<string, ResultRow[]>();
  for (const r of rows) {
    if (MEASURE_SESSIONS.includes(r.sessionNo)) continue;
    if (!byMode.has(r.mode)) byMode.set(r.mode, []);
    byMode.get(r.mode)!.push(r);
  }
  const modeScores = [...byMode.entries()]
    .map(([mode, rs]) => {
      const s = rs.sort((a, b) => a.sessionNo - b.sessionNo);
      return { mode, title: s[0].title, domain: s[0].domain as Domain, first: s[0].score, last: s[s.length - 1].score, n: s.length };
    })
    .sort((a, b) => b.last - a.last);

  return {
    measures,
    baseline: measures[0] ?? null,
    latest: measures.length ? measures[measures.length - 1] : null,
    train,
    totalMinutes,
    sessionsDone,
    modeScores,
  };
}

export function completedSessions(rows: { sessionNo: number }[]): Set<number> {
  return new Set(rows.map((r) => r.sessionNo));
}

export { classify };
