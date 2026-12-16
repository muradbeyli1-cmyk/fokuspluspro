import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { children, users } from "@/db/schema";
import { createSession, destroySession, hashPassword, homeFor, verifyPassword } from "@/lib/auth";
import { DEMO_PARENT, DEMO_SPEC, ensureDemo } from "@/lib/demo";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as Record<string, string>;
  try {
    if (action === "logout") {
      await destroySession();
      return Response.json({ ok: true, redirect: "/" });
    }
    if (action === "demo") {
      const role = b.role === "parent" ? "parent" : "specialist";
      const ids = await ensureDemo();
      await createSession(role === "parent" ? ids.parentId : ids.specialistId);
      return Response.json({ ok: true, redirect: homeFor(role), hint: role === "parent" ? DEMO_PARENT : DEMO_SPEC });
    }
    const email = String(b.email ?? "").trim().toLowerCase();
    const password = String(b.password ?? "");
    const role = b.role === "parent" ? "parent" : "specialist";
    if (action === "login") {
      const u = (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];
      if (!u || !verifyPassword(password, u.passwordHash)) return Response.json({ error: "E-poçt və ya şifrə yanlışdır" }, { status: 401 });
      if (u.role !== role) return Response.json({ error: u.role === "parent" ? "Bu hesab valideyn hesabıdır — valideyn girişindən daxil olun." : "Bu hesab mütəxəssis hesabıdır — mütəxəssis girişindən daxil olun." }, { status: 403 });
      await createSession(u.id);
      return Response.json({ ok: true, redirect: homeFor(u.role) });
    }
    if (action === "register") {
      const name = String(b.name ?? "").trim();
      if (name.length < 2) return Response.json({ error: "Ad və soyadı daxil edin" }, { status: 400 });
      if (!/^\S+@\S+\.\S+$/.test(email)) return Response.json({ error: "E-poçt düzgün deyil" }, { status: 400 });
      if (password.length < 6) return Response.json({ error: "Şifrə ən azı 6 simvol olmalıdır" }, { status: 400 });
      if (role === "specialist" && !String(b.centerName ?? "").trim()) return Response.json({ error: "Mərkəzin adını daxil edin" }, { status: 400 });
      const exists = (await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1))[0];
      if (exists) return Response.json({ error: "Bu e-poçt artıq qeydiyyatdadır" }, { status: 409 });
      const u = (
        await db.insert(users).values({
          role, name, email, passwordHash: hashPassword(password), centerName: role === "specialist" ? String(b.centerName).trim() : null,
          title: role === "specialist" ? String(b.title ?? "").trim() || "Psixoloq" : null, phone: String(b.phone ?? "").trim() || null,
        }).returning()
      )[0];
      if (role === "parent" && b.code) {
        const c = (await db.select().from(children).where(eq(children.inviteCode, String(b.code).trim().toUpperCase())).limit(1))[0];
        if (c && !c.parentId) await db.update(children).set({ parentId: u.id }).where(eq(children.id, c.id));
      }
      await createSession(u.id);
      return Response.json({ ok: true, redirect: homeFor(role) });
    }
    return Response.json({ error: "Naməlum əməliyyat" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Server xətası" }, { status: 500 });
  }
}
