import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { children } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { childSummaries } from "@/lib/data";
import { ChildCard } from "@/components/ChildCard";
import { MEASURE_SESSIONS } from "@/lib/types";

export default async function SpecialistHome() {
  const user = await requireRole("specialist");
  const list = await db.select().from(children).where(eq(children.specialistId, user.id));
  const sums = await childSummaries(list);
  const totalSessions = sums.reduce((a, s) => a + s.done.size, 0);
  const withIdx = sums.filter((s) => s.profile.latest);
  const avg = withIdx.length ? withIdx.reduce((a, s) => a + s.profile.latest!.overall, 0) / withIdx.length : null;
  const pendingMeasure = sums.filter((s) => s.next <= 25 && MEASURE_SESSIONS.includes(s.next)).length;
  const week = Date.now() - 7 * 24 * 3600 * 1000;
  const activeWeek = sums.filter((s) => s.lastActivity && s.lastActivity.getTime() > week).length;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black">Salam, {user.name} 👋</h1>
          <p className="mt-1 text-ink-soft">{user.centerName} · {user.title}</p>
        </div>
        <Link href="/specialist/clients/new" className="btn btn-primary">+ Yeni klient əlavə et</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { l: "Klientlər", v: sums.length, i: "👧", bg: "#dff3f1" },
          { l: "Tamamlanmış seans", v: totalSessions, i: "✅", bg: "#e0eafa" },
          { l: "Orta fokus indeksi", v: avg ? avg.toFixed(0) : "—", i: "📈", bg: "#ebe7f8" },
          { l: "Gözləyən ölçmə / bu həftə fəal", v: `${pendingMeasure} / ${activeWeek}`, i: "🗓️", bg: "#fbf0d6" },
        ].map((c) => (
          <div key={c.l} className="card card-pad flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl text-2xl" style={{ background: c.bg }}>{c.i}</div>
            <div><div className="text-2xl font-black">{c.v}</div><div className="text-xs font-bold text-ink-soft">{c.l}</div></div>
          </div>
        ))}
      </div>

      {sums.length === 0 ? (
        <div className="card card-pad py-14 text-center">
          <div className="floaty text-6xl">🌱</div>
          <h2 className="mt-3 text-xl font-extrabold">Hələ klient yoxdur</h2>
          <p className="mx-auto mt-1 max-w-md text-ink-soft">İlk klientinizi əlavə edin — proqram yaşa uyğun avtomatik seçiləcək və ilkin ölçmə seansı hazır olacaq.</p>
          <Link href="/specialist/clients/new" className="btn btn-primary mt-5">Klient əlavə et</Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sums.map((s) => (
            <ChildCard key={s.child.id} name={s.child.fullName} age={s.age} ag={s.ag} gender={s.child.gender} done={s.done.size} next={Math.min(25, s.next)} profile={s.profile} href={`/specialist/clients/${s.child.id}`} runHref={`/specialist/clients/${s.child.id}/run/${Math.min(25, s.next)}`} role="specialist" />
          ))}
        </div>
      )}
    </div>
  );
}
