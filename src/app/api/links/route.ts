import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import crypto from "crypto";
import { db } from "@/db";
import { children, onlineLinks } from "@/db/schema";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user || user.role !== "specialist") return Response.json({ error: "İcazə yoxdur" }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { childId?: number; sessionNo?: number };
  const childId = Number(b.childId), sessionNo = Number(b.sessionNo);
  if (!(sessionNo >= 1 && sessionNo <= 25)) return Response.json({ error: "Seans nömrəsi yanlışdır" }, { status: 400 });
  const c = (await db.select().from(children).where(and(eq(children.id, childId), eq(children.specialistId, user.id))).limit(1))[0];
  if (!c) return Response.json({ error: "Klient tapılmadı" }, { status: 404 });
  const token = crypto.randomBytes(18).toString("base64url");
  await db.insert(onlineLinks).values({ token, childId, sessionNo, createdBy: user.id, expiresAt: new Date(Date.now() + 14 * 24 * 3600 * 1000) });
  return Response.json({ ok: true, token, path: `/online/${token}` });
}
