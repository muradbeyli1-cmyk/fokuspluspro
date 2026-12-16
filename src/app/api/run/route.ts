import { NextRequest } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { children, onlineLinks, sessionRuns, taskResults } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { ageGroupOf, ageOf } from "@/lib/age";
import { getSession, isMeasure } from "@/lib/program";

export const dynamic = "force-dynamic";

type Body = Record<string, unknown> & { action?: string; token?: string };

async function resolveActor(body: Body, childIdHint?: number) {
  if (body.token) {
    const l = (await db.select().from(onlineLinks).where(and(eq(onlineLinks.token, String(body.token)), gt(onlineLinks.expiresAt, new Date()))).limit(1))[0];
    if (!l) return null;
    return { kind: "online" as const, childId: l.childId, linkSession: l.sessionNo, token: l.token };
  }
  const user = await getUser();
  if (!user || !childIdHint) return null;
  const c = (await db.select().from(children).where(eq(children.id, childIdHint)).limit(1))[0];
  if (!c) return null;
  if (user.role === "specialist" && c.specialistId === user.id) return { kind: "center" as const, childId: c.id };
  if (user.role === "parent" && c.parentId === user.id) return { kind: "home" as const, childId: c.id };
  return null;
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const action = body.action;
  try {
    if (action === "start") {
      const actor = await resolveActor(body, Number(body.childId));
      if (!actor) return Response.json({ error: "İcazə yoxdur" }, { status: 403 });
      const sessionNo = actor.kind === "online" ? actor.linkSession : Number(body.sessionNo);
      if (!(sessionNo >= 1 && sessionNo <= 25)) return Response.json({ error: "Yanlış seans" }, { status: 400 });
      if (actor.kind === "home" && isMeasure(sessionNo)) return Response.json({ error: "Ölçmə seansları mərkəzdə və ya onlayn link ilə aparılır" }, { status: 403 });
      const child = (await db.select().from(children).where(eq(children.id, actor.childId)).limit(1))[0];
      const ag = ageGroupOf(ageOf(child.birthDate));
      const plan = getSession(sessionNo, ag);
      const since = new Date(Date.now() - 6 * 3600 * 1000);
      const existing = (
        await db.select().from(sessionRuns).where(and(eq(sessionRuns.childId, child.id), eq(sessionRuns.sessionNo, sessionNo), eq(sessionRuns.status, "in_progress"), gt(sessionRuns.startedAt, since))).limit(1)
      )[0];
      const mode = actor.kind === "online" ? "online" : actor.kind;
      let runId = existing?.id;
      if (!runId) {
        const ins = await db
          .insert(sessionRuns)
          .values({ childId: child.id, sessionNo, mode, parentPresent: Boolean(body.parentPresent), observerName: body.observerName ? String(body.observerName) : null })
          .returning({ id: sessionRuns.id });
        runId = ins[0].id;
      } else if (body.parentPresent) {
        await db.update(sessionRuns).set({ parentPresent: true, observerName: body.observerName ? String(body.observerName) : existing.observerName }).where(eq(sessionRuns.id, runId));
      }
      const rows = await db.select().from(taskResults).where(eq(taskResults.runId, runId));
      const doneIdx: number[] = [];
      plan.tasks.forEach((t, i) => {
        const need = t.parts?.length ?? 1;
        if (rows.filter((r) => r.taskIdx === i).length >= need) doneIdx.push(i);
      });
      return Response.json({ runId, doneIdx });
    }

    const runId = Number(body.runId);
    const run = (await db.select().from(sessionRuns).where(eq(sessionRuns.id, runId)).limit(1))[0];
    if (!run) return Response.json({ error: "Seans tapılmadı" }, { status: 404 });
    const actor = await resolveActor(body, run.childId);
    if (!actor || actor.childId !== run.childId) return Response.json({ error: "İcazə yoxdur" }, { status: 403 });

    if (action === "task") {
      const taskKey = String(body.taskKey);
      await db.delete(taskResults).where(and(eq(taskResults.runId, runId), eq(taskResults.taskKey, taskKey)));
      await db.insert(taskResults).values({
        runId, childId: run.childId, sessionNo: run.sessionNo, taskIdx: Number(body.taskIdx), taskKey,
        mode: String(body.mode), domain: String(body.domain), title: String(body.title).slice(0, 200),
        ageGroup: String(body.ageGroup), score: Number(body.score) || 0,
        metrics: (body.metrics as Record<string, number>) ?? {}, durationSec: Number(body.durationSec) || 0,
      });
      return Response.json({ ok: true });
    }
    if (action === "finish") {
      const rows = await db.select().from(taskResults).where(eq(taskResults.runId, runId));
      const totalSec = Math.round(rows.reduce((a, r) => a + r.durationSec, 0));
      await db.update(sessionRuns).set({ status: "completed", completedAt: new Date(), totalSec }).where(eq(sessionRuns.id, runId));
      if (actor.kind === "online") await db.update(onlineLinks).set({ completedAt: new Date() }).where(eq(onlineLinks.token, actor.token));
      return Response.json({ ok: true, totalSec });
    }
    if (action === "note") {
      if (actor.kind !== "center") return Response.json({ error: "İcazə yoxdur" }, { status: 403 });
      await db.update(sessionRuns).set({ note: String(body.note ?? "").slice(0, 3000) }).where(eq(sessionRuns.id, runId));
      return Response.json({ ok: true });
    }
    return Response.json({ error: "Naməlum əməliyyat" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Server xətası" }, { status: 500 });
  }
}
