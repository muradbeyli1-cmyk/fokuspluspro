import type { AgeGroup, Domain } from "./types";
import type { Theme } from "./themes";

export type Family = "tap" | "choice" | "span" | "board" | "timing";

export interface ModeDef {
  id: string;
  family: Family;
  domain: Domain;
  title: string;
  icon: string;
  blurb: string;
  how: (t: Theme, ag: AgeGroup, p: number) => string;
}

const g = (t: Theme, n = 3) => t.good.slice(0, n).join(" ");
const b = (t: Theme, n = 3) => t.bad.slice(0, n).join(" ");
const kid = (ag: AgeGroup) => ag === "g5_9";

export function nbackN(p: number, ag: AgeGroup): number {
  if (ag === "g5_9") return 1;
  if (p < 0.45) return 1;
  if (p < 0.8) return 2;
  return ag === "g9_12" ? 2 : 3;
}

const M = (
  id: string,
  family: Family,
  domain: Domain,
  title: string,
  icon: string,
  blurb: string,
  how: ModeDef["how"],
): ModeDef => ({ id, family, domain, title, icon, blurb, how });

export const MODE_LIST: ModeDef[] = [
  // ---------- Toxunma axını (tap) ----------
  M("gng", "tap", "impulsivity", "Tut və ya Burax", "🎣", "Toxunmazdan əvvəl bir anlıq dayanıb düşün.",
    (t) => `${g(t)} çıxanda ekrana toxun. ${b(t)} çıxanda toxunma — sadəcə burax!`),
  M("cpt", "tap", "attention", "Gözətçi", "🔭", "Uzun müddət hədəfə fokuslanma bacarığı.",
    (t, ag, p) =>
      p > 0.6 && !kid(ag)
        ? `Yalnız ${t.good[1]} göründükdən DƏRHAL SONRA ${t.good[0]} gələndə toxun. Başqa hallarda gözlə.`
        : `Şəkillər bir-bir keçir. Yalnız ${t.good[0]} çıxanda toxun. Qalanlarında sakitcə gözlə.`),
  M("stop", "tap", "impulsivity", "Dayan Siqnalı", "🛑", "Başlanmış hərəkəti son anda saxlamaq.",
    (t) => `${g(t)} çıxan kimi tez toxun! Amma şəkil qırmızı çərçivəyə düşsə — dərhal dayan, toxunma.`),
  M("light", "tap", "hyperactivity", "Svetofor", "🚦", "Gözləmək və yalnız vaxtında hərəkət etmək.",
    () => "Qırmızı yananda gözlə. Yalnız YAŞIL yananda toxun. Sarı yananda hələ toxunma!"),
  M("simon", "tap", "impulsivity", "Padşah Deyir", "👑", "Qaydaya uyğun hərəkət, yanlış əmrə qarşı dayanma.",
    (_t, ag) => (kid(ag) ? "Yalnız taclı padşah 👑 əmr verəndə toxun. Tacsız personajın sözünə baxma!" : "Yalnız “Simon deyir” yazılanda toxun. Yazılmayıbsa — toxunma!")),
  M("waitstar", "tap", "hyperactivity", "Ulduz Gözləyən", "🌙", "Sakit qalmaq və səbirlə gözləmək.",
    () => "Gecə səmasını sakitcə seyr et. Yalnız ⭐ göründüyü an toxun. Başqa vaxtlarda əllərini rahat burax."),

  // ---------- Seçim axını (choice) ----------
  M("flanker", "choice", "impulsivity", "Ortadakı Hara Baxır?", "🧭", "Yayındırıcıları görməzdən gəlmək.",
    () => "Ortadakı (rəngli) ox hansı tərəfi göstərir? Sol və ya sağ düyməsinə bas. Yanlardakı oxlar səni çaşdıra bilər!"),
  M("stroop", "choice", "impulsivity", "Əks Rəng Oyunu", "🎨", "Avtomatik cavabı saxlayıb qaydaya uymaq.",
    (_t, ag, p) =>
      kid(ag)
        ? "Şəkil göstərilir. Onun ƏKSİNİ seç: Gün → Ay, Od → Buz."
        : p > 0.5 && ag !== "g9_12"
          ? "Yuxarıdakı işarəyə bax: RƏNG yazılıbsa yazının rəngini, SÖZ yazılıbsa sözün mənasını seç."
          : "Sözün yazıldığı RƏNGİ seç — sözün mənasına aldanma!"),
  M("opposite", "choice", "impulsivity", "Əks Tərəf", "↔️", "Təbii reaksiyanı əksinə çevirmək.",
    (_t, _ag, p) => `Top hansı tərəfdə görünsə, ƏKS tərəfdəki düyməyə bas.${p > 0.5 ? " Çərçivə yaşıl olanda isə eyni tərəfə bas!" : ""}`),
  M("nback", "choice", "memory", "Yaddaş Zənciri", "🔗", "İşçi yaddaşda məlumatı yeniləmək.",
    (_t, ag, p) => {
      const n = nbackN(p, ag);
      return n === 1
        ? "Hər yeni şəkil bir əvvəlki ilə eynidirsə “Eyni”, deyilsə “Fərqli” düyməsinə bas."
        : `Hər yeni şəkil ${n} addım əvvəlki ilə eynidirsə “Eyni”, deyilsə “Fərqli” düyməsinə bas.`;
    }),
  M("oddout", "choice", "perception", "Fərqli Olanı Tap", "🔍", "Vizual fərqləndirmə və diqqətlə baxış.",
    () => "Hamısı bir-birinə oxşayır, yalnız biri azca fərqlidir. Onu tap və toxun!"),
  M("shapematch", "choice", "perception", "Güzgü Detektivi", "🪞", "Fəza təsəvvürü və fiqurun çevrilməsi.",
    (_t, ag) => (kid(ag) ? "Nümunə ilə EYNİ tərəfə baxan şəkli seç. Güzgüdəki əksi deyil!" : "Nümunənin fırlanmış halını tap. Güzgü əksi olanlar düzgün deyil!")),
  M("pattern", "choice", "perception", "Sıranı Tamamla", "🧩", "Qanunauyğunluğu görmək.",
    () => "Sıraya diqqətlə bax. Sonda gələn şəkil/rəqəm hansıdır? Düzgün cavabı seç."),
  M("category", "choice", "attention", "Qaydanı Dəyiş", "🃏", "Diqqəti bir qaydadan digərinə keçirmək.",
    () => "Yuxarıdakı işarəyə bax: RƏNG yazılıbsa rəngə, FORMA yazılıbsa formaya görə uyğun kartı seç. Qayda dəyişə bilər!"),
  M("numcompare", "choice", "perception", "Hansı Böyükdür?", "⚖️", "Sürətli müqayisə və emal sürəti.",
    (_t, ag) => (kid(ag) ? "İki qrupdan hansında daha çox nöqtə var? Tez seç!" : "İki dəyərdən hansı daha böyükdür (və ya sualda kiçik soruşulursa — kiçik)? Tez və dəqiq seç.")),
  M("tone", "choice", "perception", "Səs Detektivi", "🎧", "Eşitmə qavrayışı və səsləri fərqləndirmə.",
    () => "İki səs eşidəcəksən (səsi aç!). Hansı daha yüksək (incə) səsdir?"),
  M("durcompare", "choice", "timing", "Hansı Uzun Yandı?", "💡", "Qısa zaman fərqlərini hiss etmək.",
    () => "İki dairə ardıcıl yanacaq. Hansı daha uzun müddət yandı? Dəqiq izlə!"),
  M("rhythmcmp", "choice", "timing", "Ritm Cütlüyü", "🥁", "Ritm nümunələrini müqayisə etmək.",
    () => "İki ritm eşidəcəksən (səsi aç!). Onlar eynidir, yoxsa fərqli?"),
  M("coding", "choice", "perception", "Şifrə Açarı", "🔐", "Emal sürəti və vizual-motor uyğunlaşma.",
    () => "Yuxarıdakı açara bax: hər işarənin öz rəqəmi var. Göstərilən işarənin rəqəmini tez tap!"),
  M("count", "choice", "attention", "Say Görək", "🔢", "Seçici diqqət və saymaq.",
    (t) => `Şəkillər tez-tez keçəcək. ${t.good[0]} neçə dəfə göründüyünü saymağa çalış, sonda cavabı seç.`),
  M("missing", "choice", "memory", "Nə Yoxa Çıxdı?", "🎩", "Vizual yaddaş.",
    () => "Əşyalara diqqətlə bax və yadda saxla. Biri yoxa çıxacaq — hansı olduğunu tap!"),
  M("newitem", "choice", "memory", "Yeni Qonaq", "🚪", "Tanıma yaddaşı.",
    () => "Gələn qonaqları bir-bir yadda saxla. Sonda göstərilənlərdən yalnız biri yeni idi — hansı?"),
  M("locrecall", "choice", "memory", "Kim Harada?", "📍", "Məkan yaddaşı.",
    () => "Şəkillər xanalarda görünüb itəcək. Soruşulan şəklin harada olduğunu xatırla və o xanaya toxun."),

  // ---------- Yaddaş silsilələri (span) ----------
  M("corsi", "span", "memory", "Sehrli İşıqlar", "✨", "Vizual-məkan işçi yaddaş.",
    (_t, ag, p) => `İşıqlanan dairələrin ardıcıllığını izlə və eyni sıra ilə toxun.${p > 0.5 && ag !== "g5_9" ? " Bu dəfə TƏRS sırada!" : ""}`),
  M("simonseq", "span", "memory", "Rəng və Səs Zənciri", "🎶", "Eşitmə-görmə ardıcıllığı yaddaşı.",
    () => "Rənglər səslə birlikdə yanır. Ardıcıllığı yadda saxla və eyni sıra ilə təkrar et."),
  M("digit", "span", "memory", "Rəqəm Qatarı", "🚂", "Rəqəm yaddaşı.",
    (_t, ag, p) => `Rəqəmlər bir-bir görünür. Sonda onları ${p > 0.5 && ag !== "g5_9" ? "TƏRS sırada" : "eyni sırada"} daxil et.`),
  M("picspan", "span", "memory", "Şəkil Qatarı", "🚃", "Şəkil ardıcıllığı yaddaşı.",
    () => "Şəkillər bir-bir göstərilir. Sonra onları göstərilən sırada altdakı lövhədən seç."),

  // ---------- Lövhə oyunları (board) ----------
  M("pairs", "board", "memory", "Cütləri Tap", "🎴", "Yaddaş və strategiya.",
    () => "Kartları çevir və eyni cütləri tap. Cütü tapdıqca kartlar açıq qalır."),
  M("cancel", "board", "attention", "Xəzinə Axtarışı", "🗺️", "Seçici diqqət (cancellation).",
    (t) => `Lövhədə gizlənmiş bütün ${t.good[0]} işarələrini tap və toxun. Başqa şəkillərə toxunma!`),
  M("trail", "board", "attention", "Nöqtələri Birləşdir", "✏️", "Ardıcıl diqqət və keçid.",
    (_t, ag, p) => `Dairələrə düzgün sırada toxun.${p > 0.4 && ag !== "g5_9" && ag !== "g9_12" ? " Rəqəm və hərfləri növbə ilə izlə: 1-A-2-B…" : " Rəqəmləri 1-dən başlayaraq sıra ilə tap."}`),
  M("spotdiff", "board", "perception", "Fərqləri Tap", "🔎", "Vizual müqayisə və detallara diqqət.",
    () => "İki lövhə demək olar ki, eynidir. Sağdakı lövhədə fərqli olan xanaları tap!"),
  M("mot", "board", "attention", "İzləyici Gözlər", "👀", "Bölünmüş diqqət: hərəkət edən obyektləri izləmək.",
    () => "Rənglənmiş toplara diqqət et. Hamısı eyni olub hərəkət edəcək. Dayananda ilk rənglənənləri tap!"),

  // ---------- Zamanlama və sakitləşmə (timing) ----------
  M("sync", "timing", "timing", "Metronom Rəqsi", "🎼", "Ritmə uyğunlaşmaq (Interactive Metronome prinsipi).",
    () => "Səsin döyüntüsünə uyğun olaraq tam vaxtında toxun. Hər döyüntüdə bir toxunuş!"),
  M("echo", "timing", "timing", "Ritm Əks-Sədası", "🔔", "Ritm nümunəsini yadda saxlayıb təkrarlamaq.",
    () => "Ritmi dinlə və izlə. Sonra eyni ritmi dairəyə toxunaraq təkrarla — gecikmələr də eyni olsun!"),
  M("stopwatch", "timing", "timing", "Gizli Saniyə", "⏳", "Daxili saat — vaxtı hiss etmək.",
    () => "Hədəf müddəti oxu. “Başla”ya bas, saat bir qədər sonra gizlənəcək. Müddət bitdi deyə düşündüyün anda “Dayan”a bas!"),
  M("coincide", "timing", "timing", "Vaxtında Tut", "🏀", "Hərəkətin çatma vaxtını qabaqcadan görmək.",
    () => "Top sağa doğru yuvarlanır. Hədəf xəttinə çatdığı ANDA toxun! Bəzən top tunelin içində görünməz olacaq."),
  M("slow", "timing", "hyperactivity", "Tısbağa Yarışı", "🐢", "Hərəkəti ləngitmək, sürətə qarşı nəzarət.",
    () => "Tısbağa yalnız yavaş addımla gedir. Hər toxunuş arasında yazılan müddət qədər gözlə — tələssən tısbağa dayanır!"),
  M("hold", "timing", "hyperactivity", "Sehrli Balon", "🎈", "Motor nəzarət və səbir.",
    () => "Barmağını balonun üstündə basılı saxla — balon şişəcək. Müddət tamam olanda burax!"),
  M("breath", "timing", "hyperactivity", "Nəfəs Dənizi", "🌊", "Nəfəs ilə özünü sakitləşdirmə.",
    () => "Dairə böyüyəndə düyməni bas və saxla (nəfəs al). Dairə kiçilməyə başlayanda burax (nəfəs ver)."),
  M("scan", "timing", "hyperactivity", "Bədən Səyahəti", "🧘", "Bədəni hiss etmək, rahatlaşma.",
    () => "Ekrandakı yumşaq təlimatları oxu və bədəninin həmin hissəsini hiss et. Hazır olanda “Hiss etdim”ə bas."),
];

export const MODES: Record<string, ModeDef> = Object.fromEntries(MODE_LIST.map((m) => [m.id, m]));
