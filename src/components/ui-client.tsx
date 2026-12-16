"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

async function post(url: string, body: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, data: j as Record<string, string> };
}

export function AuthForm({ role }: { role: "specialist" | "parent" }) {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [v, setV] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  const isSpec = role === "specialist";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const { ok, data } = await post(`/api/auth/${tab}`, { ...v, role });
    if (ok) { router.push(data.redirect); router.refresh(); } else { setErr(data.error || "Xəta baş verdi"); setBusy(false); }
  }
  async function demo() {
    setBusy(true); setErr("");
    const { ok, data } = await post("/api/auth/demo", { role });
    if (ok) { router.push(data.redirect); router.refresh(); } else { setErr(data.error || "Demo yüklənmədi"); setBusy(false); }
  }
  return (
    <div className="card overflow-hidden">
      <div className="flex border-b border-line">
        {(["login", "register"] as const).map((t) => (
          <button key={t} onClick={() => { setTab(t); setErr(""); }} className={`flex-1 py-4 text-center font-extrabold transition ${tab === t ? "bg-primary-soft text-primary-dark" : "text-ink-soft hover:bg-slate-50"}`}>
            {t === "login" ? "Giriş" : "Qeydiyyat"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4 p-6">
        {tab === "register" && (
          <>
            <div><label className="label">Ad, soyad</label><input className="input" required onChange={set("name")} placeholder={isSpec ? "Dr. Ad Soyad" : "Valideynin adı"} /></div>
            {isSpec && (
              <>
                <div><label className="label">Mərkəzin adı (hesabatda göstəriləcək)</label><input className="input" required onChange={set("centerName")} placeholder="Məs: Fokus Neyro-İnkişaf Mərkəzi" /></div>
                <div><label className="label">Vəzifə / ixtisas</label><input className="input" onChange={set("title")} placeholder="Klinik psixoloq" /></div>
              </>
            )}
            <div><label className="label">Telefon</label><input className="input" onChange={set("phone")} placeholder="+994 50 000 00 00" /></div>
            {!isSpec && <div><label className="label">Uşağın kodu (mütəxəssisdən alınıb — ixtiyari)</label><input className="input uppercase" onChange={set("code")} placeholder="Məs: K7M2QX" /></div>}
          </>
        )}
        <div><label className="label">E-poçt</label><input type="email" required className="input" onChange={set("email")} placeholder="ad@mail.az" /></div>
        <div><label className="label">Şifrə</label><input type="password" required minLength={6} className="input" onChange={set("password")} placeholder="Ən azı 6 simvol" /></div>
        {err && <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 ring-1 ring-rose-100">{err}</div>}
        <button disabled={busy} className="btn btn-primary w-full text-lg">{busy ? "Gözləyin…" : tab === "login" ? "Daxil ol" : "Hesab yarat"}</button>
        <div className="relative py-1 text-center text-xs font-bold text-ink-soft"><span className="bg-white px-3">və ya</span></div>
        <button type="button" onClick={demo} disabled={busy} className="btn btn-soft w-full">✨ Demo hesabla yoxla ({isSpec ? "mütəxəssis" : "valideyn"})</button>
      </form>
    </div>
  );
}

export function DemoButton({ role, children, className = "btn btn-soft" }: { role: "specialist" | "parent"; children: React.ReactNode; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className={className} disabled={busy} onClick={async () => {
      setBusy(true);
      const { ok, data } = await post("/api/auth/demo", { role });
      if (ok) { router.push(data.redirect); router.refresh(); } else setBusy(false);
    }}>{busy ? "Yüklənir…" : children}</button>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button className="btn btn-ghost !px-4 !py-2 text-sm" onClick={async () => { await post("/api/auth/logout", {}); router.push("/"); router.refresh(); }}>Çıxış</button>
  );
}

export function PrintButton({ label = "🖨️ Çap et / PDF saxla" }: { label?: string }) {
  return <button className="btn btn-primary" onClick={() => window.print()}>{label}</button>;
}

export function CopyButton({ text, label = "Kopyala" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button className="btn btn-soft !px-4 !py-2 text-sm" onClick={async () => {
      const full = text.startsWith("/") ? window.location.origin + text : text;
      try { await navigator.clipboard.writeText(full); } catch { /* ignore */ }
      setOk(true); setTimeout(() => setOk(false), 1600);
    }}>{ok ? "✓ Kopyalandı" : label}</button>
  );
}

export function NewChildForm() {
  const router = useRouter();
  const [v, setV] = useState<Record<string, string>>({ gender: "male" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const { ok, data } = await post("/api/children", { ...v, action: "create" });
    if (ok) { router.push(`/specialist/clients/${data.id}`); router.refresh(); } else { setErr(data.error || "Xəta"); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="card card-pad space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">Uşağın / klientin adı, soyadı</label><input className="input" required onChange={set("fullName")} /></div>
        <div><label className="label">Doğum tarixi</label><input type="date" className="input" required onChange={set("birthDate")} /></div>
        <div><label className="label">Cins (norma hesablamaları üçün)</label>
          <select className="input" value={v.gender} onChange={set("gender")}><option value="male">Oğlan / Kişi</option><option value="female">Qız / Qadın</option></select></div>
        <div><label className="label">Valideynin adı</label><input className="input" onChange={set("parentName")} /></div>
        <div><label className="label">Valideynin telefonu (onlayn link üçün)</label><input className="input" onChange={set("parentPhone")} placeholder="+994 50 000 00 00" /></div>
        <div className="sm:col-span-2"><label className="label">Müraciət səbəbi / qeydlər</label><textarea className="input min-h-[90px]" onChange={set("referral")} /></div>
      </div>
      {err && <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600">{err}</div>}
      <button disabled={busy} className="btn btn-primary">{busy ? "Saxlanılır…" : "Klienti əlavə et"}</button>
    </form>
  );
}

export function LinkCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr("");
      const { ok, data } = await post("/api/children", { action: "link", code });
      if (ok) { setCode(""); router.refresh(); } else setErr(data.error || "Xəta");
      setBusy(false);
    }}>
      <div className="min-w-[200px] flex-1"><label className="label">Mütəxəssisin verdiyi uşaq kodu</label><input className="input uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Məs: K7M2QX" required /></div>
      <button className="btn btn-primary" disabled={busy}>Uşağı bağla</button>
      {err && <div className="w-full text-sm font-semibold text-rose-600">{err}</div>}
    </form>
  );
}

export function DeleteChildButton({ id }: { id: number }) {
  const router = useRouter();
  return (
    <button className="btn btn-ghost !px-4 !py-2 text-sm text-rose-500" onClick={async () => {
      if (!confirm("Bu klientin bütün məlumatları silinəcək. Əminsiniz?")) return;
      await post("/api/children", { action: "delete", id });
      router.push("/specialist"); router.refresh();
    }}>Klienti sil</button>
  );
}

export function OnlineLinkPanel({ childId, childName, parentPhone, sessions, defaultSession }: { childId: number; childName: string; parentPhone?: string | null; sessions: { no: number; title: string; done: boolean }[]; defaultSession: number }) {
  const router = useRouter();
  const [no, setNo] = useState(defaultSession);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const msg = `Salam! ${childName} üçün Fokusplus onlayn seansı (Seans ${no}). Sakit bir yerdə, planşet/kompüterdə açın: ${url}`;
  const phone = (parentPhone ?? "").replace(/\D/g, "");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <label className="label">Seans seçin</label>
          <select className="input" value={no} onChange={(e) => { setNo(Number(e.target.value)); setUrl(""); }}>
            {sessions.map((s) => <option key={s.no} value={s.no}>{s.done ? "✓ " : ""}Seans {s.no} — {s.title}</option>)}
          </select>
        </div>
        <button className="btn btn-lav" disabled={busy} onClick={async () => {
          setBusy(true); setErr("");
          const { ok, data } = await post("/api/links", { childId, sessionNo: no });
          if (ok) { setUrl(window.location.origin + data.path); router.refresh(); } else setErr(data.error || "Xəta");
          setBusy(false);
        }}>🔗 Onlayn link yarat</button>
      </div>
      {err && <div className="text-sm font-semibold text-rose-600">{err}</div>}
      {url && (
        <div className="fade-up space-y-3 rounded-2xl bg-lav/10 p-4 ring-1 ring-lav/20">
          <input readOnly className="input !bg-white font-mono text-sm" value={url} onFocus={(e) => e.target.select()} />
          <div className="flex flex-wrap gap-2">
            <CopyButton text={url} label="📋 Linki kopyala" />
            <a className="btn btn-soft !px-4 !py-2 text-sm" target="_blank" rel="noreferrer" href={`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`}>💬 WhatsApp</a>
            <a className="btn btn-soft !px-4 !py-2 text-sm" href={`mailto:?subject=${encodeURIComponent("Fokusplus onlayn seans")}&body=${encodeURIComponent(msg)}`}>✉️ E-poçt</a>
            <a className="btn btn-soft !px-4 !py-2 text-sm" href={`sms:${phone}?body=${encodeURIComponent(msg)}`}>📱 SMS</a>
          </div>
          <p className="text-xs text-ink-soft">Link 14 gün aktivdir. Açılan səhifədə yalnız ölçmə və tapşırıqlar var — nəticə və hesabat yalnız sizin panelinizdə görünür.</p>
        </div>
      )}
    </div>
  );
}
