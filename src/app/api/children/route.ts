import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { children, onlineLinks, sessionRuns, taskResults } from "@/db/schema";
import { getUser, randomCode } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Giriş tələb olunur" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, string>;
  try {
    if (b.action === "create") {
      if (user.role !== "specialist") return Response.json({ error: "İcazə yoxdur" }, { status: 403 });
      const fullName = String(b.fullName ?? "").trim();
      if (fullName.length < 2) return Response.json({ error: "Uşağın adını daxil edin" }, { status: 400 });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.birthDate))) return Response.json({ error: "Doğum tarixini daxil edin" }, { status: 400 });
      const age = (Date.now() - new Date(b.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000);
      if (age < 4.5 || age > 60) return Response.json({ error: "Proqram 5 yaşdan yuxarı üçün nəzərdə tutulub" }, { status: 400 });
      const gender = b.gender === "female" ? "female" : "male";
      let code = randomCode();
      for (let i = 0; i < 5; i++) {
        const ex = await db.select({ id: children.id }).from(children).where(eq(children.inviteCode, code)).limit(1);
        if (!ex[0]) break;
        code = randomCode();
      }
      const c = (
        await db.insert(children).values({
          specialistId: user.id, fullName, birthDate: b.birthDate, gender, parentName: b.parentName || null,
          parentPhone: b.parentPhone || null, referral: b.referral || null, inviteCode: code,
        }).returning()
      )[0];
      return Response.json({ ok: true, id: c.id });
    }
    if (b.action === "link") {
      if (user.role !== "parent") return Response.json({ error: "İcazə yoxdur" }, { status: 403 });
      const c = (await db.select().from(children).where(eq(children.inviteCode, String(b.code ?? "").trim().toUpperCase())).limit(1))[0];
      if (!c) return Response.json({ error: "Kod tapılmadı. Mütəxəssisdən kodu yenidən soruşun." }, { status: 404 });
      if (c.parentId && c.parentId !== user.id) return Response.json({ error: "Bu kod artıq başqa hesaba bağlıdır" }, { status: 409 });
      await db.update(children).set({ parentId: user.id }).where(eq(children.id, c.id));
      return Response.json({ ok: true, id: c.id });
    }
    if (b.action === "delete") {
      if (user.role !== "specialist") return Response.json({ error: "İcazə yoxdur" }, { status: 403 });
      const id = Number(b.id);
      const c = (await db.select().from(children).where(and(eq(children.id, id), eq(children.specialistId, user.id))).limit(1))[0];
      if (!c) return Response.json({ error: "Tapılmadı" }, { status: 404 });
      await db.delete(taskResults).where(eq(taskResults.childId, id));
      await db.delete(sessionRuns).where(eq(sessionRuns.childId, id));
      await db.delete(onlineLinks).where(eq(onlineLinks.childId, id));
      await db.delete(children).where(eq(children.id, id));
      return Response.json({ ok: true });
    }
    return Response.json({ error: "Naməlum əməliyyat" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Server xətası" }, { status: 500 });
  }
}
