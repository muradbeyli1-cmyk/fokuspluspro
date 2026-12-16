import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { children, sessionRuns, taskResults, users } from "@/db/schema";
import type { AuthUser } from "./auth";
import { ageGroupOf, ageOf } from "./age";
import type { ResultRow } from "./analytics";
import { buildProfile } from "./analytics";
import type { Gender } from "./types";

export type ChildRow = typeof children.$inferSelect;

export async function getChildFor(user: AuthUser, childId: number): Promise<ChildRow | null> {
  if (!Number.isFinite(childId)) return null;
  const cond =
    user.role === "specialist"
      ? and(eq(children.id, childId), eq(children.specialistId, user.id))
      : and(eq(children.id, childId), eq(children.parentId, user.id));
  const r = await db.select().from(children).where(cond).limit(1);
  return r[0] ?? null;
}

export async function getResults(childId: number): Promise<ResultRow[]> {
  const rows = await db.select().from(taskResults).where(eq(taskResults.childId, childId));
  return rows.map((r) => ({
    sessionNo: r.sessionNo, taskIdx: r.taskIdx, mode: r.mode, domain: r.domain, title: r.title,
    score: r.score, metrics: r.metrics, durationSec: r.durationSec, createdAt: r.createdAt, runId: r.runId,
  }));
}

export async function getRuns(childId: number) {
  return db.select().from(sessionRuns).where(eq(sessionRuns.childId, childId)).orderBy(desc(sessionRuns.startedAt));
}

export async function completedSessionSet(childId: number): Promise<Set<number>> {
  const runs = await db.select({ s: sessionRuns.sessionNo }).from(sessionRuns).where(and(eq(sessionRuns.childId, childId), eq(sessionRuns.status, "completed")));
  return new Set(runs.map((r) => r.s));
}

export async function specialistOf(child: ChildRow) {
  const r = await db.select().from(users).where(eq(users.id, child.specialistId)).limit(1);
  return r[0];
}

export async function childSummaries(list: ChildRow[]) {
  if (!list.length) return [];
  const ids = list.map((c) => c.id);
  const [runs, results] = await Promise.all([
    db.select().from(sessionRuns).where(inArray(sessionRuns.childId, ids)),
    db.select().from(taskResults).where(inArray(taskResults.childId, ids)),
  ]);
  return list.map((c) => {
    const done = new Set(runs.filter((r) => r.childId === c.id && r.status === "completed").map((r) => r.sessionNo));
    const rows: ResultRow[] = results
      .filter((r) => r.childId === c.id)
      .map((r) => ({ sessionNo: r.sessionNo, taskIdx: r.taskIdx, mode: r.mode, domain: r.domain, title: r.title, score: r.score, metrics: r.metrics, durationSec: r.durationSec, createdAt: r.createdAt, runId: r.runId }));
    const profile = buildProfile(rows, c.birthDate, c.gender as Gender);
    let next = 1;
    while (done.has(next) && next <= 25) next++;
    const age = ageOf(c.birthDate);
    return { child: c, age, ag: ageGroupOf(age), done, next, profile, lastActivity: rows.length ? new Date(Math.max(...rows.map((r) => r.createdAt.getTime()))) : null };
  });
}
