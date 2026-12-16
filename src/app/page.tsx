import Link from "next/link";
import { Brand } from "@/components/Logo";
import { DemoButton } from "@/components/ui-client";
import { AGE_PROFILE } from "@/lib/program";
import { AGE_GROUPS, DOMAINS, DOMAIN_META } from "@/lib/types";

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Brand size={44} sub="Diqqət · İmpuls · Zamanlama · Hafizə" />
        <div className="flex gap-2">
          <Link href="/auth/parent" className="btn btn-ghost">Valideyn girişi</Link>
          <Link href="/auth/specialist" className="btn btn-primary">Mütəxəssis girişi</Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-8 lg:grid-cols-[1.1fr_.9fr]">
        <div className="fade-up">
          <span className="chip bg-primary-soft text-primary-dark">🌿 Sakit, oyunlu və elmi əsaslı proqram</span>
          <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Fokus tapmaq <span className="text-primary">oyun kimi</span> asan ola bilər.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
            <b>Fokusplus</b> — diqqət çatışmazlığı, hiperaktivlik, impulsivlik, zamanlama, hafizə və qavrama üçün
            25 seanslıq korreksiya proqramı. Hər seans 50 dəqiqə, 7 fərqli oyun, sadədən mürəkkəbə doğru.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/auth/specialist" className="btn btn-primary text-lg">👩‍⚕️ Mütəxəssis kimi başla</Link>
            <Link href="/auth/parent" className="btn btn-lav text-lg">👨‍👩‍👧 Valideyn kimi daxil ol</Link>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
            <span>Sürətli tanışlıq:</span>
            <DemoButton role="specialist" className="btn btn-soft !px-4 !py-2 text-sm">Demo — mütəxəssis</DemoButton>
            <DemoButton role="parent" className="btn btn-soft !px-4 !py-2 text-sm">Demo — valideyn</DemoButton>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -left-6 -top-6 h-40 w-40 rounded-full bg-lav/20 blur-3xl" />
          <div className="absolute -bottom-8 -right-4 h-44 w-44 rounded-full bg-teal-300/30 blur-3xl" />
          <div className="card card-pad relative space-y-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              {[["25", "seans"], ["7", "tapşırıq / seans"], ["50", "dəqiqə"]].map(([a, b]) => (
                <div key={b} className="rounded-2xl bg-primary-soft/70 py-4"><div className="text-3xl font-black text-primary-dark">{a}</div><div className="text-xs font-bold text-ink-soft">{b}</div></div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {DOMAINS.map((d) => (
                <div key={d} className="flex items-center gap-3 rounded-2xl px-3 py-3" style={{ background: DOMAIN_META[d].soft }}>
                  <span className="text-2xl">{DOMAIN_META[d].icon}</span>
                  <span className="text-sm font-extrabold" style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].label}</span>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-dashed border-line p-4 text-sm text-ink-soft">
              Hər 5 seansdan bir inkişaf ölçülür, nəticələr ilkin ölçmə və yaş-cins normaları ilə müqayisə edilir, 12–15 səhifəlik hesabat hazırlanır.
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14">
        <h2 className="mb-6 text-2xl font-black">Dörd yaş qrupu — dörd ayrı proqram</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AGE_GROUPS.map((g, i) => (
            <div key={g} className="card card-pad">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl text-2xl" style={{ background: ["#dff3f1", "#e0eafa", "#ebe7f8", "#fbf0d6"][i] }}>{["🧸", "🚀", "⚡", "🎯"][i]}</div>
              <h3 className="font-extrabold">{AGE_PROFILE[g].title}</h3>
              <p className="mt-1 text-sm text-ink-soft">{AGE_PROFILE[g].style}</p>
              <ul className="mt-3 space-y-1 text-sm">{AGE_PROFILE[g].features.map((f) => <li key={f} className="flex gap-2"><span className="text-primary">✓</span>{f}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-16 md:grid-cols-3">
        {[
          ["📋", "İlkin ölçmə — valideynin gözü önündə", "Seans 1-də 7 ölçmə tapşırığı. Valideyn müşahidə edir, nəticələr yaş və cins normaları ilə müqayisə olunur."],
          ["🎮", "Hər seans 7 fərqli oyun", "40 müxtəlif oyun mexanikası, 20 mövzu. Heç bir tapşırıq təkrarlanmır; çətinlik 19 məşq seansı boyunca tədricən artır."],
          ["🌐", "Onlayn rejim", "Mütəxəssis link göndərir — uşaq evdə yalnız oyunları oynayır. Nəticə və hesabat yalnız mütəxəssisin panelində görünür."],
        ].map(([i, t, d]) => (
          <div key={t} className="card card-pad"><div className="text-3xl">{i}</div><h3 className="mt-2 font-extrabold">{t}</h3><p className="mt-1 text-sm text-ink-soft">{d}</p></div>
        ))}
      </section>
      <footer className="border-t border-white/70 py-6 text-center text-xs text-ink-soft">
        © Fokusplus · Bu proqram skrininq və məşq vasitəsidir, klinik diaqnoz qoymur. Qərarları mütəxəssis verir.
      </footer>
    </div>
  );
}
