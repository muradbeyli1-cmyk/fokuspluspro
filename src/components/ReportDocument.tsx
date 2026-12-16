import type { ReactNode } from "react";
import type { ChildRow } from "@/lib/data";
import type { Profile } from "@/lib/analytics";
import { AGE_GROUP_LABEL, DOMAINS, DOMAIN_META, MEASURE_SESSIONS, type AgeGroup, type Domain, type Gender } from "@/lib/types";
import { METRICS, METRIC_BY_KEY, classify, fmtVal, normFor, percentile } from "@/lib/norms";
import { AGE_PROFILE } from "@/lib/program";
import { ageLabel, fmtDate, genderLabel } from "@/lib/age";
import { DOMAIN_TEXT, changeWord } from "@/lib/reportText";
import { LogoMark } from "./Logo";
import { BandBars, BellCurve, CompareColumns, Donut, Gauge, LineChart, MetricNormBar, RadarChart, SessionStrip } from "./charts";

export interface ReportProps {
  audience: "parent" | "specialist";
  child: ChildRow;
  specialist: { name: string; centerName: string | null; title: string | null; phone: string | null };
  profile: Profile;
  age: number;
  ag: AgeGroup;
  runs: { sessionNo: number; status: string; parentPresent: boolean; observerName: string | null; mode: string; completedAt: Date | null; startedAt: Date; note: string | null }[];
  done: Set<number>;
  now: Date;
}

const f1 = (n: number) => n.toFixed(1);
const f0 = (n: number) => n.toFixed(0);
const sign = (n: number) => (n >= 0 ? "+" : "") + n.toFixed(1);

function Delta({ v }: { v: number }) {
  const c = changeWord(v);
  return <b style={{ color: c.color }}>{sign(v)}</b>;
}
function Box({ title, children, className = "", style }: { title?: string; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return <div className={`rp-box ${className}`} style={style}>{title && <h3>{title}</h3>}{children}</div>;
}
function Kpi({ label, value, color = "#2f6f6c", sub }: { label: string; value: ReactNode; color?: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-[#dbe7e4] bg-white px-3 py-2.5 text-center">
      <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#7a9190]">{label}</div>
      <div className="text-2xl font-black leading-tight" style={{ color }}>{value}</div>
      {sub && <div className="text-[10.5px] text-[#7a9190]">{sub}</div>}
    </div>
  );
}
function Bullets({ items }: { items: string[] }) {
  return <ul className="space-y-1.5">{items.map((t) => <li key={t} className="flex gap-2 text-[12px] leading-snug"><span className="text-[#3d9a94]">●</span><span>{t}</span></li>)}</ul>;
}
function ZoneScale() {
  const z = [["<80", "Dəstək tələb edən", "#f6d3cb", 30], ["80–89", "Sərhəd", "#f8e6bf", 20], ["90–110", "Norma daxilində", "#cdebd9", 30], [">110", "Normadan yüksək", "#bfe3e6", 20]] as const;
  return (
    <div>
      <div className="flex overflow-hidden rounded-xl text-center text-[10.5px] font-bold text-[#34524f]">
        {z.map(([a, b, c, w]) => <div key={a} style={{ background: c, width: `${w}%` }} className="px-1 py-2"><div className="text-[13px] font-black">{a}</div>{b}</div>)}
      </div>
      <div className="mt-1 text-center text-[10px] text-[#7a9190]">Standart bal (orta = 100, SD = 15) — eyni yaş və cinsdəki uşaqların normasına nisbətən</div>
    </div>
  );
}

export function ReportDocument(p: ReportProps) {
  const { audience: aud, child, specialist, profile, age, ag, runs, done, now } = p;
  const { baseline, latest, measures } = profile;
  if (!baseline || !latest) return null;
  const parent = aud === "parent";
  const gender = child.gender as Gender;
  const hasMore = measures.length > 1;
  const center = specialist.centerName || "Fokusplus mərkəzi";
  const first = child.fullName.split(" ")[0];
  const adult = age >= 18;
  const groupName = `${Math.floor(latest.age)} yaşlı ${gender === "female" ? (adult ? "qadın" : "qız") : adult ? "kişi" : "oğlan"}`;
  const ds = DOMAINS.filter((d) => latest.domains[d]);
  const rank = [...ds].sort((a, b) => latest.domains[b]!.ss - latest.domains[a]!.ss);
  const best = rank[0], weakest = rank[rank.length - 1];
  const delta = latest.overall - baseline.overall;
  const cl = classify(latest.overall);
  const nextMeasure = MEASURE_SESSIONS.find((s) => !measures.some((m) => m.session === s));
  const xl = measures.map((m) => `Seans ${m.session}|${fmtDate(m.date).slice(0, 5)}`);
  const run1 = runs.find((r) => r.sessionNo === 1 && r.status === "completed");
  const totalMin = profile.totalMinutes;
  const lastN = (arr: number[], n: number) => arr.slice(-n);
  const firstN = (arr: number[], n: number) => arr.slice(0, n);
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const trainDom = (d: Domain) => {
    const v = profile.train.map((t) => t.byDomain[d]).filter((x): x is number => typeof x === "number");
    return { first: avg(firstN(v, 3)), last: avg(lastN(v, 3)), n: v.length };
  };
  const scores: Record<number, number> = {};
  for (const t of profile.train) scores[t.session] = t.avg;
  for (const m of measures) scores[m.session] = Math.max(0, Math.min(100, (m.overall - 55) * 1.1));

  const titles = parent
    ? ["Hesabatı necə oxumalı", "Uşağınız haqqında", "Ümumi şəkil", "Güclü tərəflər və dəstək sahələri", ...DOMAINS.map((d) => DOMAIN_META[d].label), "İnkişaf yolu", "İlkin ölçmə ilə müqayisə", "Seanslar və iştirak", "Evdə tövsiyələr və növbəti addımlar"]
    : ["Mündəricat və metodologiya", "Klient məlumatları və test şəraiti", "Ümumi xülasə", "Sahələr üzrə profil", ...DOMAINS.map((d) => DOMAIN_META[d].label), "İnkişaf dinamikası", "İlkin ölçmə ilə müqayisə", "Məşq performansı", "Klinik şərh, tövsiyələr və imza"];
  const total = titles.length + 1;

  /* ---------- Səhifə qabığı ---------- */
  const Page = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => (
    <section className="report-page" key={n}>
      <div className="rp-head">
        <span className="flex items-center gap-2"><LogoMark size={22} /><b className="text-[#2d6d69]">Fokusplus</b><span>· {parent ? "Valideyn hesabatı" : "Mütəxəssis hesabatı"}</span></span>
        <span>{center}</span>
      </div>
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2>{title}</h2>
        <span className="text-[11px] font-bold text-[#7a9190]">{child.fullName}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3">{children}</div>
      <div className="rp-foot"><span>Hazırlanma tarixi: {fmtDate(now)}</span><span>{specialist.name}{specialist.title ? `, ${specialist.title}` : ""}</span><span>Səhifə {n} / {total}</span></div>
    </section>
  );

  /* ---------- 1. Üz qabığı ---------- */
  const cover = (
    <section className="report-page" style={{ padding: 0 }} key="cover">
      <div className="relative overflow-hidden p-[18mm] text-white" style={{ height: "63%", background: "linear-gradient(150deg,#3d9a94 0%,#59a8c9 55%,#8c7bd1 100%)" }}>
        <svg className="absolute -right-24 -top-24" width="420" height="420" viewBox="0 0 420 420" fill="none">{[60, 110, 160, 210].map((r) => <circle key={r} cx="210" cy="210" r={r} stroke="#fff" strokeOpacity={0.16} strokeWidth="2" />)}</svg>
        <svg className="absolute -bottom-20 -left-16" width="300" height="300" viewBox="0 0 300 300" fill="none">{[50, 90, 130].map((r) => <circle key={r} cx="150" cy="150" r={r} stroke="#fff" strokeOpacity={0.13} strokeWidth="2" />)}</svg>
        <div className="relative flex items-center gap-3"><LogoMark size={50} /><div className="text-3xl font-black tracking-tight">Fokus<span className="text-[#e5defc]">plus</span></div></div>
        <div className="relative mt-[34mm]">
          <div className="text-[11px] font-bold tracking-[0.25em] text-white/80">DİQQƏT · İMPULS · HİPERAKTİVLİK · ZAMANLAMA · HAFİZƏ · QAVRAMA</div>
          <h1 className="mt-4 text-[40px] font-black leading-[1.1]">Qiymətləndirmə və inkişaf hesabatı</h1>
          <div className="mt-5 inline-block rounded-full bg-white/20 px-5 py-2 text-[14px] font-extrabold backdrop-blur">{parent ? "👪 Valideyn hesabatı" : "👩‍⚕️ Mütəxəssis hesabatı"}</div>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between p-[18mm] pt-[10mm]">
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-[13px]">
          {[
            ["Klient", child.fullName], ["Yaş / cins", `${ageLabel(age)} · ${genderLabel(gender)}`],
            ["Doğum tarixi", fmtDate(child.birthDate)], ["Proqram qrupu", AGE_GROUP_LABEL[ag]],
            ["Ölçmə sayı", `${measures.length} (Seans ${measures.map((m) => m.session).join(", ")})`], ["Hesabat tarixi", fmtDate(now)],
          ].map(([a, b]) => <div key={a}><div className="text-[10.5px] font-bold uppercase tracking-wide text-[#7a9190]">{a}</div><div className="text-[15px] font-extrabold text-[#1f4f4c]">{b}</div></div>)}
        </div>
        <div className="rounded-2xl border border-[#dbe7e4] bg-[#f6fbfa] p-5">
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-[#7a9190]">Mərkəz</div>
          <div className="text-[20px] font-black text-[#1f4f4c]">{center}</div>
          <div className="mt-3 text-[10.5px] font-bold uppercase tracking-wide text-[#7a9190]">Mütəxəssis</div>
          <div className="text-[17px] font-extrabold text-[#2d6d69]">{specialist.name}</div>
          <div className="text-[12px] text-[#5b7776]">{specialist.title}{specialist.phone ? ` · ${specialist.phone}` : ""}</div>
        </div>
        <div className="text-[10.5px] leading-snug text-[#7a9190]">Bu hesabat skrininq və məşq nəticələrini əks etdirir, klinik diaqnoz deyil. Qərarlar mütəxəssis tərəfindən digər məlumatlarla birlikdə verilir.</div>
      </div>
    </section>
  );

  /* ---------- 2. Mündəricat / necə oxumalı ---------- */
  const toc = (
    <Box title={parent ? "Hesabatda nələr var" : "Mündəricat"}>
      <ol className="grid grid-cols-2 gap-x-6 gap-y-1">
        {titles.map((t, i) => <li key={t} className="flex items-baseline gap-2 text-[12px]"><span className="w-5 text-right font-black text-[#3d9a94]">{i + 2}</span><span className="flex-1 border-b border-dotted border-[#cfe0dc]">{t}</span></li>)}
      </ol>
    </Box>
  );
  const page2 = parent ? (
    <Page n={2} title={titles[0]} key="p2">
      <p>Hörmətli valideyn, bu hesabat <b>{first}</b>nin Fokusplus proqramındakı ölçmə nəticələrini sadə dildə izah edir. Qrafiklərə baxarkən aşağıdakı üç anlayışı bilmək kifayətdir.</p>
      <div className="grid grid-cols-3 gap-3">
        <Box title="1. Standart bal"><p>100 — eyni yaşda və cinsdə olan uşaqların <b>orta</b> göstəricisidir. 90–110 arası normal hesab olunur.</p></Box>
        <Box title="2. Percentil"><p>“Percentil 60” — bu yaşda 100 uşaqdan 60-nın nəticəsindən daha yaxşı nəticə deməkdir.</p></Box>
        <Box title="3. Ölçmə nöqtələri"><p>Seans 1, 5, 10, 15, 20, 25-də eyni tapşırıqlar təkrarlanır ki, inkişafı düzgün müqayisə edək.</p></Box>
      </div>
      <ZoneScale />
      <Box title="Altı sahə nəyi göstərir?">
        <div className="grid grid-cols-2 gap-2.5">
          {DOMAINS.map((d) => <div key={d} className="flex items-start gap-2.5 rounded-xl p-2.5" style={{ background: DOMAIN_META[d].soft }}><span className="text-xl">{DOMAIN_META[d].icon}</span><div><div className="text-[12.5px] font-black" style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].label}</div><div className="text-[11px] leading-snug text-[#456260]">{DOMAIN_META[d].measures}</div></div></div>)}
        </div>
      </Box>
      {toc}
      <Box style={{ background: "#fff8e8" }}><p className="text-[11.5px]"><b>Mühüm:</b> Hesabat diaqnoz qoymur. Uşağın bir günlük performansı yuxu, əhval və yorğunluqdan asılıdır. Nəticələri mütəxəssislə birlikdə müzakirə edin; uşağı nəticələrə görə müqayisə etməyin və ya danlamayın.</p></Box>
    </Page>
  ) : (
    <Page n={2} title={titles[0]} key="p2">
      {toc}
      <Box title="Fokusplus nəyi ölçür?">
        <div className="grid grid-cols-2 gap-2">
          {DOMAINS.map((d) => <div key={d} className="flex gap-2.5 rounded-xl p-2.5" style={{ background: DOMAIN_META[d].soft }}><span className="text-lg">{DOMAIN_META[d].icon}</span><div><div className="text-[12px] font-black" style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].label}</div><div className="text-[10.5px] leading-snug text-[#456260]">{DOMAIN_TEXT[d].specWhat.split(":")[0]}.</div></div></div>)}
        </div>
      </Box>
      <Box title="Metodologiya">
        <p>Fokusplus 7 ölçmə tapşırığından ibarət batareya tətbiq edir: davamlı performans testi (CPT), Go/No-Go, gözləmə (stimulsuz dövrdə lazımsız cavab), sinxron tapping və vaxt istehsalı (Interactive Metronome prinsipi), Corsi blokları, rəqəm həcmi (düz/tərs) və vizual fərqləndirmə/fəza tapşırıqları. Ölçmə Seans 1 (ilkin) və hər 5 seansdan bir (5, 10, 15, 20, 25) <b>paralel formada</b> təkrarlanır.</p>
        <p className="mt-2">Xam göstəricilər <b>yaş (5–18+ üzrə xətti interpolyasiya) və cins</b> üzrə norma ortalaması və SD ilə müqayisə edilərək standart bala (orta 100, SD 15) çevrilir; sahə balı həmin sahədəki göstəricilərin ortasıdır. Ümumi indeks 6 sahənin ortasıdır.</p>
      </Box>
      <ZoneScale />
      <Box style={{ background: "#fff8e8" }}><p className="text-[11.5px]"><b>Məhdudiyyət:</b> Norma cədvəlləri nəşr olunmuş inkişaf tədqiqatlarının trayektoriyasına əsaslanan istinad dəyərləridir və Azərbaycan populyasiyası üzrə ayrıca standartlaşdırma aparılmayıb. Nəticələr skrininq və monitorinq məqsədlidir; diaqnoz anamnez, sorğu və klinik müşahidə ilə birlikdə qoyulmalıdır.</p></Box>
    </Page>
  );

  /* ---------- 3. Klient məlumatları ---------- */
  const calendar = MEASURE_SESSIONS.map((s) => {
    const m = measures.find((x) => x.session === s);
    const r = runs.find((x) => x.sessionNo === s && x.status === "completed");
    return { s, m, r };
  });
  const page3 = (
    <Page n={3} title={titles[1]} key="p3">
      <div className="grid grid-cols-2 gap-3">
        <Box title="Klient">
          <table className="rp-table"><tbody>
            {[["Ad, soyad", child.fullName], ["Doğum tarixi", fmtDate(child.birthDate)], ["İlk ölçmədə yaş", ageLabel(baseline.age)], ["Cins", genderLabel(gender)], ["Norma qrupu", groupName], ["Proqram", AGE_GROUP_LABEL[ag]], ["Valideyn", child.parentName ?? "—"]].map(([a, b]) => <tr key={a}><td className="font-bold text-[#5b7776]">{a}</td><td>{b}</td></tr>)}
          </tbody></table>
        </Box>
        <Box title="Mərkəz və mütəxəssis">
          <table className="rp-table"><tbody>
            {[["Mərkəz", center], ["Mütəxəssis", specialist.name], ["Vəzifə", specialist.title ?? "—"], ["Əlaqə", specialist.phone ?? "—"], ["Hesabat tarixi", fmtDate(now)], ["Tamamlanan seans", `${done.size} / 25`], ["Ümumi fəal vaxt", `${f0(totalMin)} dəq`]].map(([a, b]) => <tr key={a}><td className="font-bold text-[#5b7776]">{a}</td><td>{b}</td></tr>)}
          </tbody></table>
        </Box>
      </div>
      <Box title={parent ? "Müraciət səbəbi" : "Müraciət səbəbi və anamnez qeydi"}><p>{child.referral || "Qeyd olunmayıb."}</p></Box>
      <Box title="İlkin ölçmə şəraiti">
        <p>{run1 ? <>İlkin ölçmə (Seans 1) <b>{fmtDate(run1.completedAt ?? run1.startedAt)}</b> tarixində {run1.mode === "online" ? "onlayn" : run1.mode === "home" ? "evdə" : "mərkəzdə"} aparılıb. <b>Valideyn iştirakı: {run1.parentPresent ? `bəli${run1.observerName ? ` (${run1.observerName})` : ""}` : "qeyd edilməyib"}</b>. {parent ? "Siz uşağın yanında müşahidə etdiniz, tapşırıqlara kömək etmədiniz — bu, nəticələrin etibarlı olmasını təmin etdi." : "Ölçmə valideynin müşahidəsi ilə, köməksiz icra şəraitində aparılıb."}</> : "İlkin ölçmə məlumatı mövcud deyil."}</p>
        {!parent && run1?.note && <p className="mt-1.5 rounded-lg bg-[#f6fbfa] p-2 text-[11.5px] text-[#456260]"><b>Mütəxəssis qeydi:</b> {run1.note}</p>}
      </Box>
      <Box title="Ölçmə təqvimi">
        <table className="rp-table">
          <thead><tr><th>Seans</th><th>Tarix</th><th>Rejim</th><th>Ümumi indeks</th><th>Status</th></tr></thead>
          <tbody>{calendar.map(({ s, m, r }) => (
            <tr key={s}><td className="font-bold">{s === 1 ? "1 (ilkin)" : s}</td><td>{m ? fmtDate(m.date) : "—"}</td><td>{r ? (r.mode === "online" ? "Onlayn" : r.mode === "home" ? "Evdə" : "Mərkəzdə") : "—"}</td><td className="font-bold" style={{ color: m ? classify(m.overall).color : "#999" }}>{m ? f0(m.overall) : "—"}</td><td>{m ? "✓ Tamamlanıb" : "Gözlənilir"}</td></tr>
          ))}</tbody>
        </table>
      </Box>
      {!parent && (
        <Box title="Ölçmə batareyası (7 tapşırıq)">
          <table className="rp-table"><thead><tr><th>Tapşırıq</th><th>Sahə</th><th>Əsas göstərici</th></tr></thead><tbody>
            {[["Gözətçi (CPT)", "Diqqət, impulsivlik", "Hədəfə cavab %, RT SD, komissiya"], ["Tut və ya Burax (Go/No-Go)", "İmpulsivlik", "Qadağaya rəğmən toxunma %"], ["Ulduz Gözləyən", "Hiperaktivlik", "Gözləmədə tez toxunma / dəq"], ["Ritm və Gizli Saniyə", "Zamanlama", "Sinxron sapma (ms), vaxt xətası %"], ["Sehrli İşıqlar (Corsi)", "Hafizə", "Vizual-məkan həcmi"], ["Rəqəm Qatarı", "Hafizə", "Düz və tərs rəqəm həcmi"], ["Detektiv Gözü", "Qavrama", "Dəqiqlik %, qərar sürəti"]].map(([a, b, c]) => <tr key={a}><td className="font-bold">{a}</td><td>{b}</td><td>{c}</td></tr>)}
          </tbody></table>
        </Box>
      )}
    </Page>
  );

  /* ---------- 4. Ümumi xülasə ---------- */
  const narrative = parent
    ? `${first} üçün son ölçmədə (Seans ${latest.session}) ümumi fokus indeksi ${f0(latest.overall)} olub — bu, “${cl.label.toLowerCase()}” səviyyəsidir. ${best ? `Ən güclü sahə: ${DOMAIN_META[best].label} (${f0(latest.domains[best]!.ss)}). ` : ""}${weakest && weakest !== best ? `Ən çox dəstək tələb edən sahə: ${DOMAIN_META[weakest].label} (${f0(latest.domains[weakest]!.ss)}). ` : ""}${hasMore ? `İlkin ölçmə ilə müqayisədə ümumi indeks ${sign(delta)} bal dəyişib (${changeWord(delta).word}).` : "Növbəti ölçmə Seans 5-dən sonra aparılacaq və inkişaf göstəriləcək."}`
    : `Klientin (${groupName} norma qrupu) Seans ${latest.session} ölçməsində ümumi fokus indeksi ${f1(latest.overall)} (${percentile(latest.overall)}-ci percentil, ${cl.label.toLowerCase()}). Ən yüksək sahə — ${DOMAIN_META[best].label} (${f1(latest.domains[best]!.ss)}), ən aşağı sahə — ${DOMAIN_META[weakest].label} (${f1(latest.domains[weakest]!.ss)}). ${hasMore ? `İlkin ölçmədən (${f1(baseline.overall)}) bəri dəyişiklik ${sign(delta)} bal (${changeWord(delta).word}).` : "Yalnız ilkin ölçmə mövcuddur; dinamika növbəti ölçmədən sonra göstəriləcək."}`;
  const radarVals = (m: typeof latest) => DOMAINS.map((d) => m.domains[d]?.ss ?? null);
  const page4 = (
    <Page n={4} title={parent ? "Uşağınızın ümumi şəkli" : titles[2]} key="p4">
      <div className="grid grid-cols-[.8fr_1.2fr] gap-3">
        <Box title="Ümumi fokus indeksi"><div className="mx-auto max-w-[250px]"><Gauge value={latest.overall} label={`Seans ${latest.session}`} /></div>
          <div className="mt-1 grid grid-cols-2 gap-2"><Kpi label="Percentil" value={percentile(latest.overall)} /><Kpi label="İlkin ölçmədən" value={hasMore ? sign(delta) : "—"} color={changeWord(delta).color} /></div></Box>
        <Box title="Profil: norma ilə müqayisə"><div className="mx-auto max-w-[330px]">
          <RadarChart labels={DOMAINS.map((d) => DOMAIN_META[d].short)} icons={DOMAINS.map((d) => DOMAIN_META[d].icon)} size={360} series={[...(hasMore ? [{ name: "İlkin", color: "#8c7bd1", values: radarVals(baseline), dashed: true }] : []), { name: "Son", color: "#2f9e9a", values: radarVals(latest) }]} /></div>
          <div className="flex justify-center gap-4 text-[10.5px] font-bold text-[#456260]">{hasMore && <span>┅ İlkin ölçmə</span>}<span style={{ color: "#2f9e9a" }}>━ {hasMore ? "Son ölçmə" : "Cari nəticə"}</span><span style={{ color: "#2f9e6e" }}>▒ Norma (90–110)</span></div></Box>
      </div>
      <Box title="Qısa nəticə"><p className="text-[13px]">{narrative}</p></Box>
      <table className="rp-table">
        <thead><tr><th>Sahə</th>{hasMore && <th>İlkin</th>}<th>Son</th>{hasMore && <th>Δ</th>}<th>Percentil</th><th>Qiymətləndirmə</th></tr></thead>
        <tbody>{ds.map((d) => { const s = latest.domains[d]!, b = baseline.domains[d], c = classify(s.ss); return (
          <tr key={d}><td className="font-bold"><span style={{ color: DOMAIN_META[d].color }}>●</span> {DOMAIN_META[d].label}</td>{hasMore && <td>{b ? f1(b.ss) : "—"}</td>}<td className="font-black" style={{ color: c.color }}>{f1(s.ss)}</td>{hasMore && <td>{b ? <Delta v={s.ss - b.ss} /> : "—"}</td>}<td>{s.pct}</td><td><span className="rounded-full px-2 py-0.5 text-[10.5px] font-bold" style={{ background: c.soft, color: c.color }}>{c.label}</span></td></tr>); })}</tbody>
      </table>
    </Page>
  );

  /* ---------- 5. Zolaqlar ---------- */
  const strengths = rank.slice(0, 2), needs = [...rank].reverse().slice(0, 2);
  const page5 = (
    <Page n={5} title={titles[3]} key="p5">
      <Box><BandBars width={680} rowH={50} labelW={150} items={ds.map((d) => ({ label: DOMAIN_META[d].label, icon: DOMAIN_META[d].icon, color: DOMAIN_META[d].color, value: latest.domains[d]!.ss, baseline: hasMore ? baseline.domains[d]?.ss ?? null : null, sub: `${latest.domains[d]!.pct}-ci percentil` }))} />
        <div className="mt-1 flex flex-wrap gap-3 text-[10.5px] font-semibold text-[#5b7776]"><span>■ qırmızı: &lt;80</span><span>■ sarı: 80–89</span><span>■ yaşıl: 90–110 (norma)</span><span>■ mavi: &gt;110</span>{hasMore && <span style={{ color: "#8c7bd1" }}>◍ bənövşəyi nöqtə — ilkin ölçmə</span>}</div></Box>
      {parent ? (
        <div className="grid grid-cols-2 gap-3">
          <Box title="💪 Güclü tərəflər" style={{ background: "#f1faf5" }}>
            {strengths.map((d) => <div key={d} className="mb-2 text-[12px]"><b style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].icon} {DOMAIN_META[d].label} ({f0(latest.domains[d]!.ss)})</b><div className="text-[#456260]">{DOMAIN_TEXT[d].parent[classify(latest.domains[d]!.ss).band]}</div></div>)}
          </Box>
          <Box title="🌱 Dəstək sahələri" style={{ background: "#fffaf0" }}>
            {needs.map((d) => <div key={d} className="mb-2 text-[12px]"><b style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].icon} {DOMAIN_META[d].label} ({f0(latest.domains[d]!.ss)})</b><div className="text-[#456260]">{DOMAIN_TEXT[d].parent[classify(latest.domains[d]!.ss).band]}</div></div>)}
          </Box>
        </div>
      ) : (
        <>
          <Box title="Standart bal necə hesablanır?">
            <p>Hər göstərici üçün <b>z = (xam − norma ortalaması) / SD</b> hesablanır; “aşağı daha yaxşı” göstəricilərdə (xəta, sapma) işarə çevrilir. Standart bal = 100 + 15·z. Norma ortalaması və SD uşağın <b>yaşına (interpolyasiya)</b> və <b>cinsinə</b> görə seçilir; cins düzəlişi mövcud tədqiqatlarda təsvir olunan kiçik fərqləri (məs., oğlanlarda hiperaktivlik və komissiya xətalarının bir qədər yüksək olması) əks etdirir.</p>
            <table className="rp-table mt-2"><thead><tr><th>Zona</th><th>Standart bal</th><th>Z-skor</th><th>Şərh</th></tr></thead><tbody>
              <tr><td>Norma daxilində</td><td>≥ 90</td><td>≥ −0,67</td><td>Yaş normasında</td></tr><tr><td>Sərhəd</td><td>80–89</td><td>−0,67…−1,33</td><td>İzləmə tövsiyə olunur</td></tr><tr><td>Dəstək tələb edir</td><td>&lt; 80</td><td>&lt; −1,33</td><td>Məqsədyönlü məşq / klinik baxış</td></tr></tbody></table>
          </Box>
          <div className="grid grid-cols-2 gap-3">
            <Box title="Güclü sahələr">{strengths.map((d) => <p key={d} className="mb-1"><b style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].label}</b> — {f1(latest.domains[d]!.ss)} ({classify(latest.domains[d]!.ss).label})</p>)}</Box>
            <Box title="Prioritet sahələr">{needs.map((d) => <p key={d} className="mb-1"><b style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].label}</b> — {f1(latest.domains[d]!.ss)} ({classify(latest.domains[d]!.ss).label})</p>)}</Box>
          </div>
        </>
      )}
    </Page>
  );

  /* ---------- 6–11. Sahə səhifələri ---------- */
  const domainPage = (d: Domain, idx: number) => {
    const meta = DOMAIN_META[d], txt = DOMAIN_TEXT[d];
    const s = latest.domains[d], b = baseline.domains[d];
    if (!s) return <Page n={6 + idx} title={meta.label} key={`d${d}`}><Box><p>Bu sahə üzrə ölçmə məlumatı yoxdur.</p></Box></Page>;
    const c = classify(s.ss);
    const series = measures.map((m) => m.domains[d]?.ss ?? null);
    return (
      <Page n={6 + idx} title={`${meta.icon} ${meta.label}`} key={`d${d}`}>
        <div className="grid grid-cols-[1fr_1.05fr] gap-3">
          <Box>
            <BellCurve value={s.ss} baseline={hasMore ? b?.ss : null} color={meta.color} width={340} height={150} label="Son" />
            <div className="mt-2 grid grid-cols-3 gap-2"><Kpi label="Standart bal" value={f0(s.ss)} color={c.color} /><Kpi label="Percentil" value={s.pct} /><Kpi label="Dəyişiklik" value={hasMore && b ? sign(s.ss - b.ss) : "—"} color={hasMore && b ? changeWord(s.ss - b.ss).color : "#7a9190"} /></div>
            <div className="mt-2 rounded-xl px-3 py-1.5 text-center text-[12px] font-extrabold" style={{ background: c.soft, color: c.color }}>{c.label}</div>
          </Box>
          <Box title="Bu sahə nəyi göstərir?" style={{ background: meta.soft + "88" }}>
            <p className="text-[11.5px]">{parent ? txt.parentWhat : txt.specWhat}</p>
            <h3 className="mt-2">Nəticənin şərhi</h3>
            <p className="text-[11.5px]"><b style={{ color: c.color }}>{parent ? first : "Klient"}:</b> {parent ? txt.parent[c.band] : txt.spec[c.band]}</p>
          </Box>
        </div>
        <Box title={parent ? "Ölçülən göstəricilər" : "Göstərici üzrə təhlil (yaş-cins normasına görə)"}>
          <div className="space-y-1.5">
            {s.parts.map((pt) => {
              const def = METRIC_BY_KEY[pt.key], nm = normFor(pt.key, latest.age, gender);
              const bp = b?.parts.find((x) => x.key === pt.key);
              const pc = classify(pt.ss);
              return (
                <div key={pt.key} className="grid grid-cols-[210px_1fr] items-center gap-3 border-b border-[#eef4f2] pb-1.5 last:border-0">
                  <div>
                    <div className="text-[11.5px] font-extrabold leading-tight">{def.label}</div>
                    <div className="text-[11px]"><b style={{ color: pc.color }}>{fmtVal(pt.key, pt.value)} {def.unit}</b>{hasMore && bp ? <span className="text-[#7a9190]"> (ilkin {fmtVal(pt.key, bp.value)})</span> : null}</div>
                    <div className="text-[10px] text-[#7a9190]">{parent ? `Yaşıdlarda orta: ${fmtVal(pt.key, nm.mean)}` : `Norma: ${fmtVal(pt.key, nm.mean)} ± ${fmtVal(pt.key, nm.sd)} · SS ${f0(pt.ss)}`}</div>
                  </div>
                  <MetricNormBar value={pt.value} baseline={hasMore && bp ? bp.value : null} mean={nm.mean} sd={nm.sd} higherBetter={def.higherBetter} unit={def.unit} dec={def.dec} width={440} />
                </div>
              );
            })}
          </div>
        </Box>
        <Box title="Ölçmələr üzrə dinamika">
          <LineChart xLabels={xl} width={680} height={170} legend={false} bandLabel series={[{ name: meta.label, color: meta.color, values: series, width: 3.4 }]} min={60} max={130} />
          {!hasMore && <p className="text-[11px] text-[#7a9190]">Növbəti ölçmə (Seans 5) sonrası dinamika xətti formalaşacaq.</p>}
        </Box>
        <div className="grid grid-cols-2 gap-3">
          <Box title="Bu sahəni hansı oyunlar məşq etdirir?"><p className="text-[11.5px]">{txt.trains}.</p><p className="mt-1 text-[11px] text-[#7a9190]">Tapşırıqlar 19 məşq seansı boyunca sadədən mürəkkəbə doğru, {AGE_GROUP_LABEL[ag]} qrupuna uyğun mövzu və tempo ilə təqdim olunur.</p></Box>
          <Box title={parent ? "🏠 Evdə nə edə bilərsiniz?" : "🩺 Klinik müşahidə qeydləri"}><Bullets items={parent ? txt.tips.slice(0, 3) : txt.clin} /></Box>
        </div>
      </Page>
    );
  };

  /* ---------- 12. Dinamika ---------- */
  const dynIdx = 6 + DOMAINS.length;
  const pageDyn = (
    <Page n={dynIdx} title={titles[dynIdx - 2]} key="pdyn">
      <Box title="Altı sahə və ümumi indeks — hər 5 seansdan bir">
        <LineChart xLabels={xl} width={680} height={290} legend={false} showValues={false} min={60} max={130} series={[
          ...ds.map((d) => ({ name: DOMAIN_META[d].short, color: DOMAIN_META[d].color, values: measures.map((m) => m.domains[d]?.ss ?? null), width: 2.4 })),
          { name: "İndeks", color: "#24403f", values: measures.map((m) => m.overall), width: 4.4 },
        ]} />
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-bold">{ds.map((d) => <span key={d} style={{ color: DOMAIN_META[d].color }}>━ {DOMAIN_META[d].short}</span>)}<span>━ Ümumi indeks (qalın)</span></div>
      </Box>
      <Box title="Standart ballar cədvəli">
        <table className="rp-table"><thead><tr><th>Ölçmə</th>{DOMAINS.map((d) => <th key={d}>{DOMAIN_META[d].short}</th>)}<th>İndeks</th></tr></thead>
          <tbody>{measures.map((m) => (<tr key={m.session}><td className="font-bold">Seans {m.session}<div className="text-[10px] font-normal text-[#7a9190]">{fmtDate(m.date)}</div></td>{DOMAINS.map((d) => <td key={d} className="font-bold" style={{ color: m.domains[d] ? classify(m.domains[d]!.ss).color : "#aaa" }}>{m.domains[d] ? f0(m.domains[d]!.ss) : "—"}</td>)}<td className="font-black">{f0(m.overall)}</td></tr>))}
            {hasMore && <tr className="bg-[#f4faf8]"><td className="font-black">Δ ilkin → son</td>{DOMAINS.map((d) => <td key={d}>{latest.domains[d] && baseline.domains[d] ? <Delta v={latest.domains[d]!.ss - baseline.domains[d]!.ss} /> : "—"}</td>)}<td><Delta v={delta} /></td></tr>}
          </tbody></table>
      </Box>
      <Box title="Şərh">
        <p>{hasMore
          ? (parent ? `${first}nin ümumi indeksi ilkin ölçmədən bəri ${f0(baseline.overall)} → ${f0(latest.overall)} olub (${changeWord(delta).word}). ` : `Ümumi indeks ilkin ${f1(baseline.overall)} → son ${f1(latest.overall)} (${sign(delta)}; ${changeWord(delta).word}). `)
          + `Ən böyük irəliləyiş: ${DOMAIN_META[[...ds].sort((a, b) => (latest.domains[b]!.ss - (baseline.domains[b]?.ss ?? 0)) - (latest.domains[a]!.ss - (baseline.domains[a]?.ss ?? 0)))[0]].label}. ${parent ? "Hər kiçik irəliləyiş vacibdir — davamlılıq nəticə verir." : "Dəyişiklik ≥ 10 bal “əhəmiyyətli”, 5–9 “orta”, < 5 “yüngül/sabit” kimi qiymətləndirilir; ölçmə xətası və təcrübə effekti nəzərə alınmalıdır."}`
          : "Hələ yalnız ilkin ölçmə mövcuddur. Növbəti ölçmə Seans 5-dən sonra aparılacaq və bu səhifədə inkişaf xətti görünəcək."}</p>
        {nextMeasure && <p className="mt-1.5 font-bold text-[#6d5fb8]">Növbəti ölçmə: Seans {nextMeasure}.</p>}
      </Box>
    </Page>
  );

  /* ---------- 13. Müqayisə ---------- */
  const pageCmp = (
    <Page n={dynIdx + 1} title={titles[dynIdx - 1]} key="pcmp">
      <Box title="İlkin ölçmə ↔ Son ölçmə (standart bal)">
        {hasMore
          ? <CompareColumns width={680} height={250} rows={ds.map((d) => ({ label: DOMAIN_META[d].short, icon: DOMAIN_META[d].icon, color: DOMAIN_META[d].color, baseline: baseline.domains[d]?.ss ?? null, latest: latest.domains[d]!.ss }))} />
          : <p>Müqayisə üçün ən azı iki ölçmə lazımdır. Hazırda yalnız ilkin ölçmə mövcuddur.</p>}
      </Box>
      {parent ? (
        <Box title="Sahələr üzrə sadə izah">
          <div className="space-y-2">{ds.map((d) => { const dl = hasMore && baseline.domains[d] ? latest.domains[d]!.ss - baseline.domains[d]!.ss : null; const cw = dl != null ? changeWord(dl) : null; return (
            <div key={d} className="flex items-center gap-3 rounded-xl p-2.5" style={{ background: DOMAIN_META[d].soft + "99" }}>
              <span className="text-xl">{DOMAIN_META[d].icon}</span>
              <div className="flex-1"><div className="text-[12.5px] font-black" style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].label}</div><div className="text-[11.5px] text-[#456260]">{dl != null ? `${f0(baseline.domains[d]!.ss)} → ${f0(latest.domains[d]!.ss)}: ${cw!.word}` : `Hazırkı səviyyə: ${f0(latest.domains[d]!.ss)}`}</div></div>
              {dl != null && <div className="text-2xl">{dl >= 2 ? "📈" : dl > -2 ? "➖" : "📉"}</div>}
            </div>); })}</div>
        </Box>
      ) : (
        <Box title="Göstəricilər üzrə müqayisə">
          <table className="rp-table"><thead><tr><th>Göstərici</th><th>Norma</th>{hasMore && <th>İlkin</th>}<th>Son</th>{hasMore && <th>ΔSS</th>}<th>SS</th></tr></thead>
            <tbody>{METRICS.filter((m) => latest.raw[m.key] !== undefined).map((m) => { const nm = normFor(m.key, latest.age, gender); const lp = latest.domains[m.domain]?.parts.find((x) => x.key === m.key); const bp = baseline.domains[m.domain]?.parts.find((x) => x.key === m.key); return (
              <tr key={m.key}><td className="font-bold">{m.label} <span className="font-normal text-[#7a9190]">({m.unit})</span></td><td>{fmtVal(m.key, nm.mean)}±{fmtVal(m.key, nm.sd)}</td>{hasMore && <td>{bp ? fmtVal(m.key, bp.value) : "—"}</td>}<td className="font-black">{fmtVal(m.key, latest.raw[m.key])}</td>{hasMore && <td>{lp && bp ? <Delta v={lp.ss - bp.ss} /> : "—"}</td>}<td style={{ color: lp ? classify(lp.ss).color : undefined }} className="font-bold">{lp ? f0(lp.ss) : "—"}</td></tr>); })}</tbody></table>
          <p className="mt-1.5 text-[10.5px] text-[#7a9190]">ΔSS — standart bal fərqi (müsbət = yaxşılaşma, bütün göstəricilər üçün istiqamət nəzərə alınıb).</p>
        </Box>
      )}
    </Page>
  );

  /* ---------- 14. Məşq ---------- */
  const improved = [...profile.modeScores].filter((m) => m.n >= 2).sort((a, b) => b.last - b.first - (a.last - a.first)).slice(0, parent ? 5 : 6);
  const trainAvg = avg(profile.train.map((t) => t.avg));
  const pageTrain = (
    <Page n={dynIdx + 2} title={titles[dynIdx]} key="ptrain">
      <div className="grid grid-cols-4 gap-2.5">
        <Kpi label="Tamamlanan seans" value={`${done.size}/25`} />
        <Kpi label="Fəal vaxt" value={`${f0(totalMin)} dəq`} sub={`~${f1(totalMin / 60)} saat`} />
        <Kpi label="Orta məşq performansı" value={f0(trainAvg)} sub="100-dən" color="#3d9a94" />
        <Kpi label="Məşq seansları" value={profile.train.length} sub="19-dan" color="#8c7bd1" />
      </div>
      <Box title="25 seans üzrə gedişat"><SessionStrip done={done} measure={MEASURE_SESSIONS} scores={scores} width={680} />
        <p className="text-[10.5px] text-[#7a9190]">Sütun hündürlüyü seansın orta performansıdır. Bənövşəyi sütunlar ölçmə seanslarıdır.</p></Box>
      <Box title="Məşq performansı sahələr üzrə (ilk 3 seans → son 3 seans)">
        <div className="grid grid-cols-6 gap-2">{DOMAINS.map((d) => { const t = trainDom(d); return (
          <div key={d} className="text-center"><Donut value={t.last} color={DOMAIN_META[d].color} size={74}>{f0(t.last)}</Donut>
            <div className="mt-1 text-[10.5px] font-black" style={{ color: DOMAIN_META[d].color }}>{DOMAIN_META[d].short}</div>
            <div className="text-[10px] text-[#7a9190]">{t.n ? `${f0(t.first)} → ${f0(t.last)}` : "—"}</div></div>); })}</div>
      </Box>
      <Box title={parent ? "🌟 Ən çox irəliləyən oyunlar" : "Ən çox irəliləyən tapşırıqlar"}>
        {improved.length === 0 ? <p>Müqayisə üçün hələ kifayət qədər məşq məlumatı yoxdur.</p> : (
          <table className="rp-table"><thead><tr><th>Tapşırıq</th><th>Sahə</th><th>İlk</th><th>Son</th><th>Δ</th></tr></thead>
            <tbody>{improved.map((m) => <tr key={m.mode}><td className="font-bold">{m.title.split(":")[0]}</td><td>{DOMAIN_META[m.domain].label}</td><td>{f0(m.first)}</td><td>{f0(m.last)}</td><td><Delta v={m.last - m.first} /></td></tr>)}</tbody></table>
        )}
      </Box>
      {parent && (
        <Box title="Seans iştirakı">
          <p>{done.size} seans tamamlanıb. İlkin ölçmə {run1?.parentPresent ? "sizin iştirakınızla" : ""} aparılıb. Düzgün rejim: həftədə 2–3 seans, hər seans 50 dəqiqə. Uşağın əhvalı yaxşı olmayanda seansı təxirə salmaq daha məqsədəuyğundur.</p>
        </Box>
      )}
    </Page>
  );

  /* ---------- 15 / 14. Yekun ---------- */
  const lows = ds.filter((d) => classify(latest.domains[d]!.ss).band === "low");
  const mids = ds.filter((d) => classify(latest.domains[d]!.ss).band === "mid");
  const sig = (
    <div className="mt-auto grid grid-cols-2 gap-8 pt-4 text-[11.5px]">
      <div><div className="h-10 border-b border-[#9fb5b2]" /><div className="mt-1 font-bold">{specialist.name}</div><div className="text-[#7a9190]">{specialist.title} · {center}</div></div>
      <div><div className="h-10 border-b border-[#9fb5b2]" /><div className="mt-1 font-bold">Tarix</div><div className="text-[#7a9190]">{fmtDate(now)}</div></div>
    </div>
  );
  const pageEnd = parent ? (
    <Page n={total} title={titles[titles.length - 1]} key="pend">
      <Box title="🌿 Gündəlik rejim üçün 5 qızıl qayda">
        <Bullets items={["Eyni vaxtda yatıb-durun: 9–11 yaş üçün 9–11 saat yuxu lazımdır.", "Gündə ən azı 30–60 dəqiqə hərəkətli oyun və ya idman.", "Ev tapşırıqları 10–15 dəqiqəlik bloklarla, aralarda qısa fasilə ilə.", "Ekran vaxtını məhdudlaşdırın, yatmazdan 1 saat əvvəl söndürün.", "Uğuru konkret tərifləyin: “Gözləyə bildin, bu çox yaxşıdır!”"]} />
      </Box>
      {[...needs].map((d) => (
        <Box key={d} title={`${DOMAIN_META[d].icon} ${DOMAIN_META[d].label} üçün evdə tətbiq`} style={{ background: DOMAIN_META[d].soft + "66" }}><Bullets items={DOMAIN_TEXT[d].tips} /></Box>
      ))}
      <Box title="Növbəti addımlar">
        <Bullets items={[nextMeasure ? `Növbəti ölçmə: Seans ${nextMeasure}. Bu seansı mərkəzdə və ya mütəxəssisin göndərəcəyi onlayn link ilə keçirin.` : "Proqram tamamlanıb: yekun görüşdə növbəti mərhələ müzakirə olunacaq.", "Seansları həftədə 2–3 dəfə, uşağı sıxmadan, oyun əhvalı ilə keçirin.", "Sualınız olarsa mütəxəssislə əlaqə saxlayın: " + (specialist.phone || center) + "."]} />
      </Box>
      <Box style={{ background: "#fff8e8" }}><p className="text-[11px]">Bu hesabat tibbi diaqnoz deyil. Uşağın davranışı ilə bağlı narahatlıq olarsa, mütəxəssis (psixoloq, nevroloq, psixiatr) məsləhətinə müraciət edin.</p></Box>
      {sig}
    </Page>
  ) : (
    <Page n={total} title={titles[titles.length - 1]} key="pend">
      <Box title="Profil xülasəsi">
        <p>{lows.length ? `Dəstək tələb edən sahələr (SS < 80): ${lows.map((d) => DOMAIN_META[d].label).join(", ")}. ` : "SS < 80 olan sahə yoxdur. "}{mids.length ? `Sərhəd sahələr (80–89): ${mids.map((d) => DOMAIN_META[d].label).join(", ")}. ` : ""}Güclü sahələr: {strengths.map((d) => DOMAIN_META[d].label).join(", ")}.
          {" "}{(["attention", "impulsivity", "hyperactivity"] as Domain[]).every((d) => latest.domains[d]) && (latest.domains.attention?.ss ?? 100) < 90 && ((latest.domains.impulsivity?.ss ?? 100) < 90 || (latest.domains.hyperactivity?.ss ?? 100) < 90) ? "Diqqət göstəricilərinin impulsivlik/hiperaktivlik ilə birgə zəifləməsi qarışıq (kombinə) profili xatırladır; bu skrininq nəticəsidir və klinik təsdiq tələb edir." : (latest.domains.attention?.ss ?? 100) < 90 ? "Əsasən diqqət göstəricilərinin zəifliyi (passiv/diqqət üstün) profili müşahidə olunur." : "Diqqət–impuls–hərəkət göstəriciləri klinik həddi aşmır."}</p>
      </Box>
      <Box title="Tövsiyələr">
        <Bullets items={[
          ...lows.map((d) => `${DOMAIN_META[d].label}: bu sahədə hər məşq seansına əlavə 1 tapşırıq (${DOMAIN_TEXT[d].trains.split(",")[0]} və s.) daxil edin; 5 seansdan sonra təkrar ölçün.`),
          ...mids.map((d) => `${DOMAIN_META[d].label}: sərhəd zonası — standart proqramla izləyin, növbəti ölçmədə dinamikanı qiymətləndirin.`),
          "Seans tezliyi: həftədə 2–3 (hər biri 50 dəq). Ardıcıllıq pozulmamalı, ən çox 4 günlük fasilə.",
          nextMeasure ? `Növbəti ölçmə: Seans ${nextMeasure}.` : "Proqram tamamlanıb: yekun ölçmə nəticələrini valideynlə müzakirə edin, dəstək planını yeniləyin.",
          "Aşağı göstəricilər 15 seansdan sonra da dəyişmirsə (SS < 80), geniş klinik qiymətləndirmə (nevroloq/psixiatr, sorğular: valideyn və müəllim) tövsiyə olunur.",
          "Ev və məktəb üçün qısa tövsiyələr valideyn hesabatında verilib; müəllimlə əməkdaşlıq (oturma yeri, qısa tapşırıqlar, hərəkət fasilələri) faydalıdır.",
        ]} />
      </Box>
      <Box title="Məhdudiyyətlər və etibarlılıq">
        <Bullets items={["Norma dəyərləri istinad xarakterlidir (Azərbaycan üzrə ayrıca standartlaşdırma aparılmayıb); nəticələr diaqnostik tək əsas deyil.", "Ölçmə performansı yuxu, əhval, motivasiya, cihaz (toxunma/siçan) və onlayn rejimdə mühit şəraitindən təsirlənir.", "Təkrar ölçmələrdə təcrübə effekti mümkündür; paralel formalar və təsadüfi stimul ardıcıllığı bunu azaldır.", `Ölçmə şəraiti: ilkin ölçmə ${run1?.parentPresent ? "valideyn iştirakı ilə" : "valideyn iştirakı qeyd edilmədən"} aparılıb.`]} />
      </Box>
      {sig}
    </Page>
  );

  const pages: ReactNode[] = [cover, page2, page3, page4, page5, ...DOMAINS.map((d, i) => domainPage(d, i)), pageDyn, pageCmp, pageTrain, pageEnd];
  return <div className="report-wrap">{pages}</div>;
}
