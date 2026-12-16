import { eq } from "drizzle-orm";
import { db } from "@/db";
import { children } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { childSummaries } from "@/lib/data";
import { ChildCard } from "@/components/ChildCard";
import { LinkCodeForm } from "@/components/ui-client";

export default async function ParentHome() {
  const user = await requireRole("parent");
  const list = await db.select().from(children).where(eq(children.parentId, user.id));
  const sums = await childSummaries(list);
  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-3xl font-black">Salam, {user.name} 👋</h1>
        <p className="mt-1 text-ink-soft">Uşağınızın proqramdakı inkişafını buradan izləyə bilərsiniz.</p>
      </div>
      {sums.length === 0 ? (
        <div className="card card-pad py-12 text-center">
          <div className="floaty text-6xl">🧒</div>
          <h2 className="mt-3 text-xl font-extrabold">Uşağınızı bağlayın</h2>
          <p className="mx-auto mt-1 max-w-md text-ink-soft">Mütəxəssis uşağınızı sistemə əlavə edib sizə 6 simvollu kod verir. Kodu daxil edin.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sums.map((s) => (
            <ChildCard key={s.child.id} name={s.child.fullName} age={s.age} ag={s.ag} gender={s.child.gender} done={s.done.size} next={Math.min(25, s.next)} profile={s.profile} href={`/parent/child/${s.child.id}`} runHref={`/parent/child/${s.child.id}/run/${Math.min(25, s.next)}`} role="parent" />
          ))}
        </div>
      )}
      <div className="card card-pad">
        <h3 className="mb-3 font-extrabold">{sums.length ? "Başqa uşaq əlavə et" : "Kodu daxil et"}</h3>
        <LinkCodeForm />
      </div>
    </div>
  );
}
