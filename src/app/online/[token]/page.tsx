import { eq } from "drizzle-orm";
import { db } from "@/db";
import { children, onlineLinks } from "@/db/schema";
import { ageGroupOf, ageLabel, ageOf } from "@/lib/age";
import { getSession } from "@/lib/program";
import SessionRunner from "@/components/SessionRunner";
import { Brand } from "@/components/Logo";

export const dynamic = "force-dynamic";

function Msg({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <Brand size={44} />
      <div className="card card-pad w-full space-y-3"><div className="text-6xl">{icon}</div><h1 className="text-2xl font-extrabold">{title}</h1><p className="text-ink-soft">{text}</p></div>
    </div>
  );
}

export default async function OnlinePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = (await db.select().from(onlineLinks).where(eq(onlineLinks.token, token)).limit(1))[0];
  if (!link) return <Msg icon="🔍" title="Link tapılmadı" text="Link yanlışdır. Zəhmət olmasa mütəxəssisdən yeni link istəyin." />;
  if (link.completedAt) return <Msg icon="🎉" title="Bu seans artıq tamamlanıb" text="Təşəkkür edirik! Nəticələr mütəxəssisə göndərilib." />;
  if (link.expiresAt < new Date()) return <Msg icon="⏰" title="Linkin müddəti bitib" text="Zəhmət olmasa mütəxəssisdən yeni link istəyin." />;
  const child = (await db.select().from(children).where(eq(children.id, link.childId)).limit(1))[0];
  if (!child) return <Msg icon="🔍" title="Link tapılmadı" text="Zəhmət olmasa mütəxəssislə əlaqə saxlayın." />;
  const age = ageOf(child.birthDate), ag = ageGroupOf(age);
  return (
    <SessionRunner
      child={{ id: child.id, name: child.fullName.split(" ")[0], ageText: ageLabel(age), ag }}
      plan={getSession(link.sessionNo, ag)}
      mode="online"
      token={token}
      exitHref={`/online/${token}`}
      parentName={child.parentName ?? ""}
    />
  );
}
