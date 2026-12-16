import { eq } from "drizzle-orm";
import { db } from "@/db";
import { children, sessionRuns, taskResults, users } from "@/db/schema";
import { hashPassword, randomCode } from "./auth";
import { ageGroupOf, ageOf } from "./age";
import { getSession, isMeasure } from "./program";
import { rawFromSS } from "./norms";
import type { Domain, Gender } from "./types";

export const DEMO_SPEC = { email: "mutexessis@fokusplus.az", password: "demo1234" };
export const DEMO_PARENT = { email: "valideyn@fokusplus.az", password: "demo1234" };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const noise = (s: number) => (Math.random() + Math.random() + Math.random() - 1.5) * (s / 0.87);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const DAY = 24 * 3600 * 1000;

type DomMap = Record<Domain, number>;

function measureMetrics(mi: number, age: number, g: Gender, base: DomMap, fin: DomMap) {
  const e = Math.pow(Math.min(1, mi / 5), 0.85);
  const dom = (d: Domain) => base[d] + (fin[d] - base[d]) * e + noise(2.5);
  const r = (key: string, d: Domain) => rawFromSS(key, age, g, dom(d) + noise(4));
  const extra = Math.max(0, r("extraPerMin", "hyperactivity"));
  return {
    cpt: { hitRate: clamp(r("hitRate", "attention"), 30, 100), rtSd: Math.max(60, r("rtSd", "attention")), rtMean: 480 - mi * 12 + noise(25), commissionRate: clamp(r("cptCommission", "impulsivity"), 0, 60), extraTaps: +(extra * 5).toFixed(1), minutes: 5, omissions: Math.round(rnd(2, 12) - mi), trials: 150 },
    gng: { commissionRate: clamp(r("ngCommission", "impulsivity"), 0, 80), hitRate: clamp(94 + noise(3), 70, 100), extraTaps: +(extra * 4).toFixed(1), minutes: 4, rtMean: 430 + noise(30), rtSd: 110, trials: 110 },
    waitstar: { extraTaps: +(Math.max(0, r("waitPerMin", "hyperactivity")) * 3).toFixed(1), minutes: 3, hitRate: clamp(92 + noise(4), 60, 100) },
    sync: { syncDev: Math.max(15, r("syncDev", "timing")), syncSd: Math.max(12, r("syncDev", "timing") * 0.9), within80: clamp(55 + mi * 5 + noise(5), 20, 98) },
    stopwatch: { timeErr: Math.max(3, r("timeErr", "timing")) },
    corsi: { span: Math.max(2, Math.round(r("visualSpan", "memory"))) },
    digit: { digitFwd: Math.max(2, Math.round(r("digitFwd", "memory"))), digitBwd: Math.max(1, Math.round(r("digitBwd", "memory"))) },
    oddout: { acc: clamp(r("percAcc", "perception"), 30, 100), rt: Math.max(700, r("percRt", "perception")) },
    shapematch: { acc: clamp(r("percAcc", "perception") + noise(3), 30, 100), rt: Math.max(700, r("percRt", "perception") + noise(150)) },
  } as Record<string, Record<string, number>>;
}

async function simulateChild(childId: number, birthDate: string, gender: Gender, upTo: number, base: DomMap, fin: DomMap, startDaysAgo: number) {
  const ag = ageGroupOf(ageOf(birthDate));
  const start = Date.now() - startDaysAgo * DAY;
  let trainI = 0;
  for (let s = 1; s <= upTo; s++) {
    const plan = getSession(s, ag);
    const when = new Date(start + (s - 1) * 2.3 * DAY);
    when.setHours(15, 0, 0, 0);
    const run = await db
      .insert(sessionRuns)
      .values({
        childId, sessionNo: s, mode: s % 3 === 0 ? "home" : "center", status: "completed", parentPresent: s === 1, observerName: s === 1 ? "Leyla Əliyeva" : null,
        startedAt: when, completedAt: new Date(when.getTime() + 50 * 60000), totalSec: plan.totalSec,
        note: s === 1 ? "İlkin ölçmə valideynin iştirakı ilə aparıldı. Uşaq əvvəlcə narahat idi, 2-ci tapşırıqdan sonra rahatlaşdı." : null,
      })
      .returning({ id: sessionRuns.id });
    const runId = run[0].id;
    const mi = MEASURE_IDX(s);
    const rows: (typeof taskResults.$inferInsert)[] = [];
    const age = ageOf(birthDate, when);
    const mm = isMeasure(s) ? measureMetrics(mi, age, gender, base, fin) : null;
    const prog = isMeasure(s) ? 0 : trainI / 18;
    plan.tasks.forEach((t, i) => {
      const parts = t.parts ?? [t];
      parts.forEach((pt, pj) => {
        const created = new Date(when.getTime() + (i * 7 + pj * 3) * 60000);
        const score = mm ? clamp(55 + mi * 5 + noise(8), 35, 96) : clamp(52 + prog * 30 + noise(8) + (t.domain === "attention" ? -2 : 0), 30, 98);
        rows.push({
          runId, childId, sessionNo: s, taskIdx: i, taskKey: pt.key, mode: pt.mode, domain: t.domain, title: t.title, ageGroup: ag,
          score, metrics: mm ? (mm[pt.mode] ?? { acc: score }) : { acc: score, rt: 900 - prog * 250 + noise(60) }, durationSec: pt.durationSec * rnd(0.93, 1), createdAt: created,
        });
      });
    });
    await db.insert(taskResults).values(rows);
    if (!isMeasure(s)) trainI++;
  }
}
const MEASURE_IDX = (s: number) => [1, 5, 10, 15, 20, 25].indexOf(s);

async function makeUser(v: typeof users.$inferInsert) {
  const ex = await db.select().from(users).where(eq(users.email, v.email)).limit(1);
  if (ex[0]) return ex[0];
  try {
    return (await db.insert(users).values(v).returning())[0];
  } catch {
    return (await db.select().from(users).where(eq(users.email, v.email)).limit(1))[0];
  }
}

export async function ensureDemo() {
  const specialist = await makeUser({
    role: "specialist", name: "Dr. Aysel Həsənova", email: DEMO_SPEC.email, passwordHash: hashPassword(DEMO_SPEC.password),
    centerName: "Fokus Neyro-İnkişaf Mərkəzi", title: "Klinik psixoloq, neyropsixoloq", phone: "+994 50 000 00 00",
  });
  const parent = await makeUser({ role: "parent", name: "Leyla Əliyeva", email: DEMO_PARENT.email, passwordHash: hashPassword(DEMO_PARENT.password), phone: "+994 55 000 00 00" });
  const have = await db.select().from(children).where(eq(children.specialistId, specialist.id)).limit(1);
  if (have[0]) return { specialistId: specialist.id, parentId: parent.id };

  const year = new Date().getFullYear();
  const mkChild = async (v: Omit<typeof children.$inferInsert, "inviteCode" | "specialistId">) =>
    (await db.insert(children).values({ ...v, specialistId: specialist.id, inviteCode: randomCode(), isDemo: true }).returning())[0];

  const a = await mkChild({
    fullName: "Nərmin Əliyeva", birthDate: `${year - 8}-02-14`, gender: "female", parentName: "Leyla Əliyeva", parentPhone: "+994 55 000 00 00",
    parentId: parent.id, referral: "Dərsdə diqqətin tez dağılması, tapşırıqları yarımçıq qoyma.",
  });
  await simulateChild(a.id, a.birthDate, "female",25,
    { attention: 76, impulsivity: 84, hyperactivity: 88, timing: 80, memory: 92, perception: 98 },
    { attention: 99, impulsivity: 101, hyperactivity: 104, timing: 97, memory: 106, perception: 108 }, 62);

  const b = await mkChild({
    fullName: "Rəşad Məmmədov", birthDate: `${year - 13}-09-03`, gender: "male", parentName: "Elçin Məmmədov", parentPhone: "+994 70 000 00 00",
    referral: "Yerində otura bilməmək, düşünmədən cavab vermə, tez-tez səbirsizlik.",
  });
  await simulateChild(b.id, b.birthDate, "male", 15,
    { attention: 82, impulsivity: 72, hyperactivity: 70, timing: 86, memory: 90, perception: 94 },
    { attention: 100, impulsivity: 94, hyperactivity: 92, timing: 102, memory: 103, perception: 105 }, 38);

  await mkChild({ fullName: "Ayan Quliyeva", birthDate: `${year - 6}-06-21`, gender: "female", parentName: "Günel Quliyeva", parentPhone: "+994 51 000 00 00", referral: "Yeni qeydiyyat — ilkin ölçmə gözlənilir." });
  return { specialistId: specialist.id, parentId: parent.id };
}
