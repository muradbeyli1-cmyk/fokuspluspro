import { AGE_THEMES, getTheme } from "./themes";
import { MODES } from "./modes";
import { AGE_GROUPS, MEASURE_SESSIONS, TOTAL_SESSIONS, type AgeGroup, type Domain, type TaskConfig } from "./types";

export const isMeasure = (s: number) => MEASURE_SESSIONS.includes(s);

const POOLS = {
  calm: ["breath", "slow", "hold", "scan", "waitstar", "light"],
  attention: ["cancel", "cpt", "trail", "count", "mot", "category"],
  impulse: ["gng", "stop", "simon", "stroop", "opposite", "flanker"],
  timing: ["sync", "echo", "stopwatch", "coincide", "durcompare", "rhythmcmp"],
  memory: ["corsi", "digit", "pairs", "missing", "picspan", "simonseq", "newitem", "locrecall", "nback"],
  perception: ["oddout", "shapematch", "pattern", "numcompare", "tone", "coding", "spotdiff"],
  challenge: ["category", "nback", "stop", "mot", "coding", "trail", "pairs", "coincide", "stroop", "count", "cancel", "digit", "flanker"],
};
const SLOTS: (keyof typeof POOLS)[] = ["calm", "attention", "impulse", "timing", "memory", "perception", "challenge"];
const AGE_OFFSET: Record<AgeGroup, number> = { g5_9: 0, g9_12: 2, g12_15: 4, g15p: 5 };
const TRAIN_TOTAL = TOTAL_SESSIONS - MEASURE_SESSIONS.length; // 19

export interface SessionPlan {
  no: number;
  kind: "measure" | "train";
  title: string;
  subtitle: string;
  level: number;
  p: number;
  tasks: TaskConfig[];
  totalSec: number;
  ag: AgeGroup;
}

export const AGE_PROFILE: Record<AgeGroup, { title: string; style: string; features: string[] }> = {
  g5_9: {
    title: "5–9 yaş: Oyun adaları",
    style: "Rəngarəng heyvan, meyvə və nağıl obrazları, iri düymələr, qısa və sadə qaydalar.",
    features: ["Təsvirli qaydalar (oxumaq tələb olunmur)", "Yavaş tempi, uzun cavab pəncərələri", "Qısa silsilələr (2–5 element)", "Gün-Ay, Od-Buz kimi əks şəkil oyunları"],
  },
  g9_12: {
    title: "9–12 yaş: Kəşfiyyatçı missiyaları",
    style: "Kosmos, idman, cəngəl, texnologiya mövzulu missiyalar; rəng-söz və say tapşırıqları.",
    features: ["Orta tempi və 5–7 elementli silsilələr", "Rəng-Söz (Stroop) və 1-geri yaddaş", "Say və məkan yaddaşı", "Qaydanın dəyişdiyi oyunlar"],
  },
  g12_15: {
    title: "12–15 yaş: Neon laboratoriya",
    style: "Həndəsi fiqurlar, hərflər, rəqəmlər və oxlar; sürətli qərar və 2-geri yaddaş.",
    features: ["Hərf-rəqəm növbələşməsi (Trail B)", "2-geri və tərs silsilə yaddaşı", "Daha qısa stimul müddətləri", "Qayda dəyişən (DCCS) və ikili tapşırıqlar"],
  },
  g15p: {
    title: "15+ yaş: Fokus protokolu",
    style: "Sadə, ciddi və minimalist stimullar; yüksək sürət, 3-geri yaddaş və mürəkkəb qaydalar.",
    features: ["3-geri yaddaş və uzun silsilələr", "Qaydaya əsaslı cavab (AX-CPT)", "Fraksiya və ifadə müqayisəsi", "Dəqiq zamanlama: 600 ms-ə qədər tempo"],
  },
};

const hash = (s: string) => s.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
const trainIdx = (s: number) => {
  let c = 0;
  for (let i = 2; i < s; i++) if (!isMeasure(i)) c++;
  return c;
};

function mk(
  key: string,
  idx: number,
  mode: string,
  ag: AgeGroup,
  themeId: string,
  p: number,
  durationSec: number,
  assess: boolean,
  titleOverride?: string,
  blurbOverride?: string,
): TaskConfig {
  const m = MODES[mode];
  const th = getTheme(themeId);
  return {
    key,
    idx,
    mode,
    title: titleOverride ?? `${m.title}: ${th.name}`,
    blurb: blurbOverride ?? m.blurb,
    how: m.how(th, ag, p),
    domain: m.domain,
    icon: m.icon,
    level: 1 + Math.round(p * 9),
    p,
    ag,
    durationSec,
    themeId,
    assess,
  };
}

function composite(
  key: string,
  idx: number,
  title: string,
  blurb: string,
  domain: Domain,
  icon: string,
  parts: TaskConfig[],
): TaskConfig {
  return {
    key,
    idx,
    mode: "composite",
    title,
    blurb,
    how: parts.map((p, i) => `${i + 1}) ${p.how}`).join("  "),
    domain,
    icon,
    level: 5,
    p: 0.4,
    ag: parts[0].ag,
    durationSec: parts.reduce((a, p) => a + p.durationSec, 0),
    themeId: parts[0].themeId,
    assess: true,
    parts,
  };
}

function assessmentTasks(no: number, ag: AgeGroup): TaskConfig[] {
  const T = AGE_THEMES[ag];
  const k = (n: string) => `${ag}-s${no}-${n}`;
  const cpt = mk(k("cpt"), 0, "cpt", ag, T[0], 0.35, 300, true, "Fokus testi — Gözətçi", "Davamlı diqqət və reaksiya sabitliyi ölçülür.");
  const gng = mk(k("gng"), 1, "gng", ag, T[1], 0.35, 240, true, "Qərar testi — Tut və ya Burax", "İmpulsivlik nəzarəti ölçülür.");
  const wait = mk(k("wait"), 2, "waitstar", ag, T[4], 0.5, 180, true, "Sakitlik testi — Ulduz Gözləyən", "Gözləmə zamanı hərəkət nəzarəti ölçülür.");
  const sync = mk(k("sync"), 3, "sync", ag, T[2], 0.4, 150, true, "Ritm", "");
  const sw = mk(k("sw"), 3, "stopwatch", ag, T[2], 0.4, 120, true, "Saniyə", "");
  const rhythm = composite(k("rhythm"), 3, "Zaman testi — Ritm və Gizli Saniyə", "Ritmə uyğunluq və daxili saat ölçülür.", "timing", "⏱️", [sync, sw]);
  const corsi = mk(k("corsi"), 4, "corsi", ag, T[5], 0.3, 240, true, "Yaddaş testi — Sehrli İşıqlar", "Vizual-məkan yaddaş həcmi ölçülür.");
  const digit = mk(k("digit"), 5, "digit", ag, T[6], 0.3, 300, true, "Yaddaş testi — Rəqəm Qatarı", "Rəqəm yaddaşı (düz və tərs) ölçülür.");
  const odd = mk(k("odd"), 6, "oddout", ag, T[2], 0.4, 150, true, "Fərqləndirmə", "");
  const shp = mk(k("shape"), 6, "shapematch", ag, T[2], 0.4, 150, true, "Güzgü", "");
  const perc = composite(k("perc"), 6, "Qavrama testi — Detektiv Gözü", "Vizual fərqləndirmə və fəza qavrayışı ölçülür.", "perception", "👁️", [odd, shp]);
  return [cpt, gng, wait, rhythm, corsi, digit, perc];
}

const cache: Partial<Record<AgeGroup, SessionPlan[]>> = {};

export function buildProgram(ag: AgeGroup): SessionPlan[] {
  if (cache[ag]) return cache[ag]!;
  const uses: Record<string, number> = {};
  const plans: SessionPlan[] = [];
  const themes = AGE_THEMES[ag];
  for (let no = 1; no <= TOTAL_SESSIONS; no++) {
    if (isMeasure(no)) {
      const tasks = assessmentTasks(no, ag);
      const n = MEASURE_SESSIONS.indexOf(no);
      plans.push({
        no,
        kind: "measure",
        title: no === 1 ? "İlkin ölçmə (valideyn iştirakı ilə)" : no === 25 ? "Yekun ölçmə" : `Ara ölçmə №${n}`,
        subtitle:
          no === 1
            ? "Başlanğıc səviyyəni müəyyən edən 7 tapşırıq — valideynin gözü önündə"
            : "İnkişafı ilkin ölçmə ilə müqayisə etmək üçün eyni 7 ölçmə tapşırığı (paralel forma)",
        level: 0,
        p: 0,
        tasks,
        totalSec: tasks.reduce((a, t) => a + t.durationSec, 0),
        ag,
      });
      continue;
    }
    const k = trainIdx(no);
    const p = 0.04 + (0.92 * k) / (TRAIN_TOTAL - 1);
    const used = new Set<string>();
    const tasks: TaskConfig[] = SLOTS.map((slot, i) => {
      const pool = POOLS[slot];
      let j = k + AGE_OFFSET[ag] + i * 2;
      let mode = pool[j % pool.length];
      let guard = 0;
      while (used.has(mode) && guard++ < pool.length) {
        j++;
        mode = pool[j % pool.length];
      }
      used.add(mode);
      const c = uses[mode] ?? 0;
      uses[mode] = c + 1;
      const themeId = themes[(hash(mode) + c * 5 + (ag === "g5_9" ? 0 : AGE_OFFSET[ag])) % themes.length];
      const pp = slot === "challenge" ? Math.min(1, p + 0.06) : slot === "calm" ? Math.max(0.03, p - 0.05) : p;
      return mk(`${ag}-s${no}-t${i}`, i, mode, ag, themeId, pp, i === 0 ? 240 : 420, false);
    });
    const focus = [...new Set(tasks.slice(1, 6).map((t) => t.domain))];
    plans.push({
      no,
      kind: "train",
      title: `Məşq seansı ${no}`,
      subtitle: `Səviyyə ${1 + Math.round(p * 9)}/10 · 7 tapşırıq · ${Math.round(tasks.reduce((a, t) => a + t.durationSec, 0) / 60)} dəq oyun`,
      level: 1 + Math.round(p * 9),
      p,
      tasks,
      totalSec: tasks.reduce((a, t) => a + t.durationSec, 0),
      ag,
    });
    void focus;
  }
  cache[ag] = plans;
  return plans;
}

export function getSession(no: number, ag: AgeGroup): SessionPlan {
  return buildProgram(ag)[no - 1];
}

/** Tapşırıq müddətlərini miqyaslandırır (sürətli sınaq rejimi) */
export function scaleTask(t: TaskConfig, factor: number): TaskConfig {
  if (factor >= 1) return t;
  const f = (s: number) => Math.max(20, Math.round(s * factor));
  return { ...t, durationSec: f(t.durationSec), parts: t.parts?.map((x) => ({ ...x, durationSec: f(x.durationSec) })) };
}

export function verifyUniqueness() {
  const out: Record<string, { tasks: number; uniqueTitles: number; uniqueKeys: number }> = {};
  for (const ag of AGE_GROUPS) {
    const titles = new Set<string>();
    const keys = new Set<string>();
    let n = 0;
    for (const s of buildProgram(ag)) {
      if (s.kind === "measure") continue;
      for (const t of s.tasks) {
        n++;
        titles.add(t.title);
        keys.add(`${t.mode}|${t.themeId}`);
      }
    }
    out[ag] = { tasks: n, uniqueTitles: titles.size, uniqueKeys: keys.size };
  }
  return out;
}
