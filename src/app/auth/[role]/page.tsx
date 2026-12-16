import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Brand } from "@/components/Logo";
import { AuthForm } from "@/components/ui-client";
import { getUser, homeFor } from "@/lib/auth";

export default async function AuthPage({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (role !== "specialist" && role !== "parent") notFound();
  const user = await getUser();
  if (user) redirect(homeFor(user.role));
  const isSpec = role === "specialist";
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6">
      <div className="flex items-center justify-between">
        <Link href="/"><Brand size={40} /></Link>
        <Link href={isSpec ? "/auth/parent" : "/auth/specialist"} className="btn btn-ghost text-sm">{isSpec ? "Valideyn girişi →" : "Mütəxəssis girişi →"}</Link>
      </div>
      <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-2">
        <div className="fade-up">
          <div className="floaty mb-4 flex h-20 w-20 items-center justify-center rounded-[2rem] text-5xl" style={{ background: isSpec ? "#dff3f1" : "#ebe7f8" }}>{isSpec ? "👩‍⚕️" : "👨‍👩‍👧"}</div>
          <h1 className="text-4xl font-black tracking-tight">{isSpec ? "Mütəxəssis girişi" : "Valideyn girişi"}</h1>
          <p className="mt-3 max-w-md text-lg text-ink-soft">
            {isSpec
              ? "Klientlərinizi idarə edin, seansları aparın, onlayn link göndərin və peşəkar hesabatları alın. Qeydiyyatda mərkəzin adı hesabata yazılır."
              : "Uşağınızın inkişafını izləyin, valideyn üçün hazırlanmış sadə dildə hesabatı oxuyun. Mütəxəssis panelinə giriş mümkün deyil."}
          </p>
          <ul className="mt-5 space-y-2 text-ink-soft">
            {(isSpec
              ? ["Klient və 25 seanslıq proqram idarəsi", "Hər 5 seansdan bir inkişaf qrafikləri", "Mütəxəssis hesabatı (15 səhifə)"]
              : ["Uşağın inkişaf qrafikləri", "Valideyn hesabatı (13 səhifə)", "Evdə tətbiq üçün tövsiyələr"]).map((x) => (
              <li key={x} className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-soft text-xs text-primary-dark">✓</span>{x}</li>
            ))}
          </ul>
        </div>
        <div className="fade-up"><AuthForm role={role} /></div>
      </div>
    </div>
  );
}
