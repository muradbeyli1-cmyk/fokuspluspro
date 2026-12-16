import type { Band } from "./norms";
import type { Domain } from "./types";

export interface DomainText {
  parentWhat: string;
  specWhat: string;
  parent: Record<Band, string>;
  spec: Record<Band, string>;
  trains: string;
  tips: string[];
  clin: string[];
}

export const DOMAIN_TEXT: Record<Domain, DomainText> = {
  attention: {
    parentWhat: "Diqqət — uşağın bir işə uzun müddət fokuslanması, yayındırıcılara baxmayaraq tapşırığı davam etdirməsi bacarığıdır. Bunu uzun oyunda hədəfi nə qədər dəqiq və sabit tutduğuna görə ölçürük.",
    specWhat: "Davamlı diqqət davamlı performans testi (CPT) ilə qiymətləndirilir: hədəfə düzgün cavab faizi (omissiya xətaları) və reaksiya vaxtının dəyişkənliyi (RT SD). RT dəyişkənliyi diqqət fluktuasiyalarının ən həssas göstəricisidir.",
    parent: {
      good: "Uşağınızın diqqəti yaşına uyğun səviyyədədir. Oyun boyu hədəfləri sabit izləyə bilir.",
      mid: "Diqqət yaş normasının aşağı sərhəddindədir. Uşaq bəzən hədəfləri qaçırır və ya reaksiyası qeyri-sabit olur. Bu, məşqlə yaxşılaşa bilən sahədir.",
      low: "Diqqət yaş normasından aşağıdır: uşaq hədəfləri tez-tez qaçırır və fokus tez dəyişir. Bu sahə proqramın əsas hədəflərindən biridir; mütəxəssislə birgə izləmək tövsiyə olunur.",
    },
    spec: {
      good: "Hədəfə cavab faizi və RT sabitliyi yaş-cins normasındadır; omissiya xətaları normanı aşmır.",
      mid: "Omissiya xətaları və/və ya RT dəyişkənliyi sərhəd zonasındadır (−0,67…−1,33 SD). Diqqət fluktuasiyaları izlənməlidir.",
      low: "Omissiya xətaları artıb və RT dəyişkənliyi yüksəkdir (< −1,33 SD): davamlı diqqətin pozulması ehtimalı. Anamnez və sorğu məlumatları ilə birlikdə klinik qiymətləndirmə məsləhətdir.",
    },
    trains: "Gözətçi, Xəzinə Axtarışı, Nöqtələri Birləşdir, İzləyici Gözlər, Say Görək, Qaydanı Dəyiş",
    tips: ["Ev tapşırıqlarını 10–15 dəqiqəlik bloklara bölün, aralarda qısa hərəkət fasiləsi verin.", "İş zamanı televizor və telefon sönük olsun, masada yalnız lazım olan əşya qalsın.", "Tapşırığı 1-2-3 addımlı şəkilli cədvəllə göstərin.", "Düzgün fokusu dərhal və konkret tərifləyin."],
    clin: ["Omissiya və komissiya nisbətini birlikdə qiymətləndirin: omissiya ↑ + komissiya ↓ — passiv diqqətsizlik; hər ikisi ↑ — qarışıq profil.", "Gün ərzində performansın dəyişməsi, yorğunluq və motivasiya amillərini nəzərə alın.", "Nəticə skrininq xarakterlidir; diaqnoz üçün tək başına əsas deyil."],
  },
  impulsivity: {
    parentWhat: "İmpulsivlik — düşünmədən, tələsik cavab vermək meylidir. Bunu “toxunma” qadağası olan oyunlarda uşağın özünü saxlaya bilməsinə görə ölçürük.",
    specWhat: "Cavab inhibisiyası Go/No-Go və CPT komissiya xətaları ilə ölçülür: qadağa stimuluna verilən cavabların faizi (commission errors).",
    parent: {
      good: "Uşağınız cavab verməzdən əvvəl bir anlıq dayanıb düşünə bilir. Özünü saxlama bacarığı yaşına uyğundur.",
      mid: "Bəzən “dayan” siqnalını qaçırır və tələsik toxunur. Yaş üçün bu, tez-tez rast gəlinir və məşqlə yaxşılaşır.",
      low: "Tələsik cavab vermə yaş normasından çoxdur. Uşaq düşünmədən hərəkət edə bilər; “dayan–düşün–et” strategiyası ardıcıl məşq olunmalıdır.",
    },
    spec: {
      good: "Komissiya xətaları yaş-cins normasındadır; cavab inhibisiyası yetərlidir.",
      mid: "Komissiya xətaları sərhəd zonasındadır. Qadağa siqnalına cavabın ləngidilməsində qeyri-sabitlik müşahidə olunur.",
      low: "Komissiya xətaları normadan əhəmiyyətli yüksəkdir (< −1,33 SD): cavab inhibisiyasının zəifliyi. Motor və koqnitiv impulsivliyi ayırd etmək üçün əlavə sorğu tövsiyə olunur.",
    },
    trains: "Tut və ya Burax, Dayan Siqnalı, Padşah Deyir, Ortadakı Hara Baxır, Əks Rəng Oyunu, Əks Tərəf",
    tips: ["“Dayan–Nəfəs al–Düşün–Et” qaydasını gündəlik həyatda tətbiq edin.", "Növbə gözləmə tələb edən lövhə və kart oyunları oynayın.", "Qərardan əvvəl 3 saniyə gözləməni tərifləyin.", "Seçimləri azaldın: eyni anda 2–3 variant təklif edin."],
    clin: ["Komissiya xətalarının RT-si: çox sürətli (<250 ms) — motor impulsivlik; yavaş — qaydanın tətbiqində çətinlik.", "Stop-signal məşq performansı ilə uyğunluğu yoxlayın.", "Emosional impulsivliyi (sorğu/müşahidə) ayrıca qiymətləndirin."],
  },
  hyperactivity: {
    parentWhat: "Hiperaktivlik — hərəkətin çoxluğu və oturub gözləməkdə çətinlikdir. Oyunda heç nə baş vermədiyi anda edilən lazımsız toxunuşlar və uzun gözləmədə səbirsizlik hərəkətləri sayılır.",
    specWhat: "Motor aktivlik indeksi: stimulsuz dövrdə lazımsız cavab tezliyi (dəq-də) və uzun gözləmə tapşırığında vaxtından əvvəl cavablar.",
    parent: {
      good: "Uşağınız gözləmə və sakit qalma tələb edən oyunlarda yaşına uyğun sakitlik göstərir.",
      mid: "Gözləmə zamanı bəzən səbirsizlik hərəkətləri müşahidə olunur. Gündəlik fiziki fəaliyyət və nəfəs məşqləri faydalıdır.",
      low: "Lazımsız hərəkət və səbirsizlik yaş normasından çoxdur. Uşaq gözləməkdə çətinlik çəkə bilər; enerjinin yönləndirilməsi və sakitləşdirmə texnikaları proqramın əsas hissəsidir.",
    },
    spec: {
      good: "Lazımsız cavab tezliyi və gözləmə zamanı vaxtından əvvəl cavablar yaş-cins normasındadır.",
      mid: "Motor aktivlik göstəricisi sərhəd zonasındadır; gözləmə şəraitində səbirsizlik hərəkətləri müşahidə olunur.",
      low: "Lazımsız hərəkət göstəricisi normadan əhəmiyyətli yüksəkdir (< −1,33 SD). Hiperaktivlik–impulsivlik profili ehtimalı: klinik müşahidə və çoxmənbəli sorğu (valideyn, müəllim) ilə təsdiqləyin.",
    },
    trains: "Svetofor, Ulduz Gözləyən, Tısbağa Yarışı, Sehrli Balon, Nəfəs Dənizi, Bədən Səyahəti",
    tips: ["Gündəlik 30–60 dəqiqə fiziki fəaliyyət planlaşdırın: qaçış, üzgüçülük, top oyunları.", "Dərs aralarında 2–3 dəqiqəlik “hərəkət fasilələri” verin.", "Yatmazdan 1 saat əvvəl ekranları söndürün.", "Gündə 2–3 dəfə 3 dəqiqəlik nəfəs məşqi edin."],
    clin: ["Aktivliyin kontekstdən asılılığını (struktur/qeyri-struktur şərait) müşahidə edin.", "Yuxu keyfiyyəti, qidalanma və fiziki fəaliyyət amillərini sorğulayın.", "Gözləmə tapşırığında performans dinamikası (vaxt keçdikcə artım) yorğunluq/səbirsizlik göstəricisidir."],
  },
  timing: {
    parentWhat: "Zamanlama — ritmi tutmaq, vaxtı hiss etmək və hərəkəti düzgün anda etmək bacarığıdır. Bu bacarıq oxuma, yazma və idmanda vacibdir.",
    specWhat: "Zamanlama: metronom ilə sinxron tapping (orta mütləq sapma, ms) və vaxt istehsalı (hədəf müddətindən xəta, %). Interactive Metronome prinsipinə əsaslanır.",
    parent: {
      good: "Uşağınız ritmə və vaxt hissinə yaxşı uyğunlaşır; hərəkətlərini düzgün anda edə bilir.",
      mid: "Ritm və vaxt hissində kiçik qeyri-dəqiqliklər var. Musiqi və ritm oyunları bu sahəni sürətlə gücləndirir.",
      low: "Ritmə uyğunlaşma və vaxtı qiymətləndirmədə çətinlik var. Uşaq hərəkətləri tez və ya gec edə bilər; ritm məşqləri bu sahədə ən təsirli vasitələrdəndir.",
    },
    spec: {
      good: "Sinxron tapping sapması və vaxt istehsalı xətası norma daxilindədir.",
      mid: "Sinxronizasiya sapması və/və ya vaxt xətası sərhəd zonasındadır; temporal emal dəyişkənliyi mövcuddur.",
      low: "Sinxron tapping sapması və vaxt xətası normadan yüksəkdir (< −1,33 SD). Temporal emalın zəifliyi diqqət və motor planlaşdırma ilə əlaqəli ola bilər.",
    },
    trains: "Metronom Rəqsi, Ritm Əks-Sədası, Gizli Saniyə, Vaxtında Tut, Hansı Uzun Yandı, Ritm Cütlüyü",
    tips: ["Musiqi ilə birlikdə əl çalın, nağara və ritm oyunları oynayın.", "“Bir dəqiqə nə qədərdir?” oyunu: gözləri yumub 30 saniyəni təxmin edin.", "Tapşırıqlara qum saatı və ya taymer ilə vaxt ayırın.", "Rəqs, idman kimi ritmik fəaliyyətlərə yer verin."],
    clin: ["Sinxron tapping-də sistematik erkən (negativ) asinxroniya — impulsivlik, gec — emal sürətinin ləngiməsi ilə əlaqələndirilə bilər.", "Vaxt istehsalında qısaltma meyli tez-tez hiperaktivlik profili ilə müşahidə olunur.", "Ritm məşqləri motor-planlaşdırma və diqqətə transfer effekti verə bilər."],
  },
  memory: {
    parentWhat: "Hafizə və yaddaş — məlumatı bir neçə saniyə yadda saxlayıb istifadə etmək (işçi yaddaş) bacarığıdır. Rəqəm və məkan yaddaşı ilə ölçülür.",
    specWhat: "İşçi yaddaş: Corsi vizual-məkan həcmi, rəqəm həcmi (düz — qısamüddətli saxlama; tərs — manipulyasiya və icraçı nəzarət).",
    parent: {
      good: "Yaddaş həcmi yaşa uyğundur. Uşağınız təlimatları və ardıcıllıqları yaxşı yadda saxlayır.",
      mid: "Yaddaş həcmi norma aşağı sərhəddindədir. Uzun təlimatları addım-addım vermək faydalıdır.",
      low: "Yaddaş həcmi yaş normasından aşağıdır. Uşaq çoxaddımlı təlimatları unuda bilər; vizual xatırladıcılar və yaddaş məşqləri tövsiyə olunur.",
    },
    spec: {
      good: "Vizual-məkan və rəqəm həcmi (düz/tərs) yaş-cins normasındadır.",
      mid: "İşçi yaddaş göstəriciləri sərhəd zonasındadır; tərs rəqəm həcmi (manipulyasiya) daha həssas ola bilər.",
      low: "İşçi yaddaş həcmi normadan aşağıdır (< −1,33 SD). Düz–tərs fərqinə və vizual–verbal uyğunsuzluğa diqqət yetirin; akademik performansla əlaqəni qiymətləndirin.",
    },
    trains: "Sehrli İşıqlar, Rəqəm Qatarı, Rəng və Səs Zənciri, Şəkil Qatarı, Cütləri Tap, Yaddaş Zənciri, Nə Yoxa Çıxdı, Yeni Qonaq, Kim Harada",
    tips: ["Təlimatları 1–2 addımla verin, uşağın təkrar etməsini xahiş edin.", "Gündəlik xatırlama söhbətləri: “Bu gün nə yedik? Kimlə oynadıq?”", "Şəkilli cədvəl və vizual xatırladıcılardan istifadə edin.", "Yaddaş oyunları: alış-veriş siyahısı, “çantaya nə qoyaq”."],
    clin: ["Düz span ≫ tərs span — icraçı funksiyada (manipulyasiya) zəiflik göstəricisidir.", "Vizual-məkan ilə rəqəm yaddaşı arasındakı fərq öyrənmə üslubunu göstərə bilər.", "Yaddaş məşqlərinin uzaq transferi məhduddur — gündəlik strategiyalarla birgə tətbiq edin."],
  },
  perception: {
    parentWhat: "Qavrama — görmə və eşitmə ilə gələn məlumatı düzgün və tez ayırd etmək, fiqurları müqayisə etmək bacarığıdır.",
    specWhat: "Vizual fərqləndirmə və fəza qavrayışı: fərqli elementi tapma və güzgü/fırlanma müqayisəsi; dəqiqlik (%) və qərar sürəti (ms).",
    parent: {
      good: "Qavrama dəqiqliyi və sürəti yaşa uyğundur. Uşağınız fərqləri tez və düzgün görür.",
      mid: "Qavrama norma aşağı sərhəddindədir: fərqləri görmək bir qədər çox vaxt aparır.",
      low: "Qavrama dəqiqliyi və/və ya sürəti yaş normasından aşağıdır. Vizual oyunlar və tapmacalar bu sahəni gücləndirir.",
    },
    spec: {
      good: "Qavrama dəqiqliyi və emal sürəti yaş-cins normasındadır.",
      mid: "Dəqiqlik və ya sürət sərhəd zonasındadır; sürət–dəqiqlik balansı izlənməlidir.",
      low: "Qavrama dəqiqliyi və/və ya emal sürəti normadan aşağıdır (< −1,33 SD). Görmə kəskinliyi və eşitmə yoxlaması, vizual-motor inteqrasiya testi tövsiyə olunur.",
    },
    trains: "Fərqli Olanı Tap, Güzgü Detektivi, Sıranı Tamamla, Hansı Böyükdür, Səs Detektivi, Şifrə Açarı, Fərqləri Tap",
    tips: ["Puzzle, Lego, tapmaca və “fərqi tap” oyunları oynayın.", "Rəsm, xətt çəkmə və kəsmə-yapışdırma fəaliyyətləri edin.", "Oxuyarkən barmaq və ya xətkeşlə sətri izləyin.", "Səs–şəkil uyğunlaşdırma oyunları oynayın."],
    clin: ["Yüksək dəqiqlik + yavaş sürət — ehtiyatlı/perfeksionist üslub; aşağı dəqiqlik + sürətli — impulsiv üslub.", "Güzgü/fırlanma tapşırıqlarında səhvlər vizual-fəza inkişafını göstərir.", "Sensor yoxlama (görmə, eşitmə) nəticələrini nəzərə alın."],
  },
};

export function changeWord(delta: number): { word: string; color: string } {
  if (delta >= 10) return { word: "əhəmiyyətli artım", color: "#2f9e6e" };
  if (delta >= 5) return { word: "orta artım", color: "#2f9e6e" };
  if (delta >= 2) return { word: "yüngül artım", color: "#5cb27c" };
  if (delta > -2) return { word: "sabit", color: "#7a9190" };
  if (delta > -5) return { word: "yüngül azalma", color: "#d9992b" };
  return { word: "azalma", color: "#d9634f" };
}
