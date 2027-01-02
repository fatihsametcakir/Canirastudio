/* VERİ SÖZLÜĞÜ (teknik adı: type declarations / data dictionary)
 * Veritabanındaki her kaydın alanları ve türleri. Uygulamaya GİRMEZ; yalnız `node tools/tur-denetimi.js` okur.
 * Yeni alan eklenince buraya da yazılır; yazılmazsa ya da adı yanlış yazılırsa denetim durur.
 * `?` = alan bazı kayıtlarda (çoğu zaman eskilerde) bulunmayabilir. */

/** 'YYYY-AA-GG' */
type Tarih = string;
/** 'YYYY-AA' */
type Ay = string;
/** Girişte yazı olarak da kaydedilmiş olabilir; hesapta Number() ile okunur */
type SayiYaziOlabilir = number | string;
type Durum = 'aktif' | 'pasif';

interface Ogrenci {
  id: string;
  ad: string;
  soyad?: string;
  tel?: string;
  not?: string;
  cinsiyet?: 'k' | 'e';
  durum?: Durum;
  /** Pasife alındığı an (ms) */
  pasifTarih?: number | null;
  asistan?: boolean;
  sadeceOzelDers?: boolean;
  okulOgrencisi?: boolean;
  subeId?: string;
  subeIds?: string[];
  /** Bilgileri kalıcı olarak yıldızlandı */
  yildizli?: boolean;
  kayitBasvuruId?: string;
  olusturma?: number;
  /** Kayıt zamanı (Firestore oluşturma zamanı ya da kayitTarihi) */
  _ct?: number;
}

/** Elle verilen (+) ya da düşülen (−) ders */
interface ManuelKayit {
  adet: number;
  tarih?: Tarih;
  zaman?: number;
  kisi?: string;
  /** Taşınan manuel ders */
  tur?: string;
  sinifId?: string;
  sinifAdi?: string;
  ekleyen?: string | null;
}

/** Öğrencinin bir sınıftaki kaydı */
interface Kayit {
  id: string;
  ogrenciId: string;
  tip: 'paket' | 'tekders';
  hak: number;
  bitisTarih?: Tarih;
  manuelHak?: number;
  manuelGecmis?: ManuelKayit[];
  donduruldu?: boolean;
  /** Tek dersten pakete çevrildiği gün */
  paketeGecis?: Tarih | null;
  /** Sınıfa girdiği gün */
  basTarih?: Tarih;
  /** Süreli dondurma (gösterim ve otomatik çözme için kopya; hesap öğrenci geçmişini okur) */
  donmaBas?: Tarih | null;
  donmaSon?: Tarih | null;
  /** Yalnız Ödemeler ekranında: sınıftan ayrılmış öğrencinin geçici satırı */
  _eski?: boolean;
}

interface Telafi {
  id: string;
  tarih: Tarih;
  saat?: string;
  tur?: 'ayri' | 'blok';
  iptalTarih?: Tarih;
}

interface Sinif {
  id: string;
  ad: string;
  gun?: string;
  saat?: string;
  durum?: Durum;
  kayitlar: Kayit[];
  egitmenId?: string | null;
  egitmen2Id?: string | null;
  asistanPct?: number;
  asistan2Pct?: number;
  /** Eski, tarihsiz sınıf kirası */
  kira?: number | null;
  acilisTarihi?: Tarih | null;
  kapanisTarihi?: Tarih | null;
  donemBaslangic?: Tarih;
  iptalTarihleri?: Tarih[];
  telafiler?: Telafi[];
  /** Ders günü değişikliği: eski gün ve onun son geçerli günü */
  gunGecmisi?: { gun: string; bitis: Tarih }[];
  /** Yeni gündeki ilk ders (yalnız eğitmen dönemi okur) */
  donemGunKayma?: Tarih[];
  subeId?: string;
  /** Ücretler: aylık paket, tek ders */
  paket?: number;
  tekders?: number;
  seviye?: string;
  dansTuru?: string;
  /** Geçmişe eklenen iptalin girildiği gün: {iptal günü: girildiği gün} */
  iptalGiris?: Record<Tarih, Tarih>;
}

interface Iade {
  ders?: number;
  tutar?: number;
  tarih?: Tarih;
}

/** Elle düşülen dersler */
interface DersDusum {
  adet: number;
  tarih: Tarih;
  neden?: string;
  zaman?: number;
  kim?: string | null;
}

interface Odeme {
  id: string;
  ogrenciId: string;
  sinifId: string;
  tutar: number;
  tarih: Tarih;
  odTip?: 'aylik' | 'tekders';
  /** Dönem anahtarları: 'd5' (yeni) ya da 'YYYY-AA' (eski) */
  aylar?: string[];
  yontem?: string;
  not?: string;
  tip?: string;
  hediye?: boolean;
  hastalik?: boolean;
  paketTipi?: boolean;
  /** Tam dönemden farklı ders sayısı (1–3 hediye, bölünen ödeme, ders düşme) */
  dersSayisiOzel?: number | null;
  dersDusum?: DersDusum[];
  iade?: Iade | null;
  /** Kural bayrakları: yalnız o kuraldan sonra girilen ödemede bulunur (eski haklar değişmez) */
  zincirDevam?: boolean;
  sinir4?: boolean;
  manuelKural?: number;
  manuelHavuz?: number;
  zincirBas?: Tarih;
  dersBas?: Tarih;
  subeId?: string;
  olusturma?: number;
  /** Eski kayıtlarda sınıfın o günkü adı */
  sinifAdi?: string;
  /** Öğrenci Detayı listesinde hazır çizilmiş satır (özel ders) */
  html?: string;
}

interface Egitmen {
  id: string;
  ad: string;
  tel?: string;
  basEgitmen?: boolean;
  ozelPayPct?: SayiYaziOlabilir | null;
  durum?: Durum;
  /** Pasife alındığı gün (öğrencide ms, eğitmende gün yazılır) */
  pasifTarih?: Tarih | null;
}

interface OzelOdeme {
  id: string;
  tarih: Tarih;
  tutar: SayiYaziOlabilir;
  yontem?: string;
}

interface OzelPaket {
  id: string;
  ogrenciId: string;
  tarih: Tarih;
  tutar?: SayiYaziOlabilir;
  yontem?: string;
  toplamSaat: SayiYaziOlabilir;
  yapilanSaat: SayiYaziOlabilir;
  aktif?: boolean;
  egitmenIds?: string[];
  odemeler?: OzelOdeme[];
  sonDersTarihi?: Tarih;
  not?: string;
  /** Elle girilen, takvimde karşılığı olmayan başlangıç saati */
  bazSaat?: number;
  /** Saat Ekle / düzenleme izleri */
  saatGecmis?: any[];
  subeId?: string;
  olusturma?: number;
}

/** Bir özel dersin hangi paketten kaç saat düştüğü */
interface OzelDusum {
  paketId: string;
  saat: number;
}

interface OzelSeans {
  id: string;
  ogrenciId?: string;
  paketId?: string;
  egitmenId?: string;
  tarih: Tarih;
  saat?: string;
  sure?: number;
  dusuldu?: boolean;
  dusumler?: OzelDusum[];
  /** Paketlerin karşılamadığı saat */
  fazla?: number;
  /** Sayı: ortak özel ders stüdyosu, 'b<no>': şube stüdyosu */
  studyo?: number | string;
  subeId?: string;
}

interface Yoklama {
  id: string;
  /** Aynı günkü ikinci derste '<sınıf>~<saat>' */
  sinifId: string;
  anaSinifId?: string;
  ogrenciId: string;
  tarih: Tarih;
  kaydeden?: string;
  kaydedenAd?: string;
  telafi?: boolean;
  olusturma?: number;
}

interface Tatil {
  id?: string;
  tarih: Tarih;
  ad?: string;
}

/** Süreli dondurma bilgisi */
interface Donma {
  son: Tarih;
  ders?: number;
  /** Dondurma hakkı okul öğrencisi kuralıyla mı */
  ogr?: boolean;
  acik?: boolean;
}

interface GecmisOlay {
  id: string;
  ogrenciId: string;
  sinifId?: string;
  olay: string;
  tarih: Tarih;
  olusturma?: number;
  otomatik?: boolean;
  donma?: Donma;
  donmaDevir?: string[];
  /** Pasif/aktif olayında: o gün dersi yapılmış sınıflar. Çözme olayında: o günün dersi yapıldı mı */
  dersYapildi?: string[] | boolean;
  /* Yalnız gösterim için saklanan bilgiler */
  sinifAdi?: string | null;
  kullanici?: string;
  odemeId?: string;
  odemeTarih?: Tarih;
  paketId?: string;
  ozet?: string;
  detay?: any;
  dusum?: any;
  aktifHak?: any;
  pasifHak?: any;
  /** 'Sınıftan Çıkar' ile yazılan çıkış */
  cikarma?: boolean;
  manuel?: any;
  iptal?: any;
  eskiDeger?: any;
  yeniDeger?: any;
  talepEden?: string;
  onaylayan?: string;
  /** İşlem türü için onay kapalıydı, doğrudan yapıldı */
  onaysiz?: boolean;
  /** Üye türü değişti: okul öğrencisi mi */
  uyeTuru?: { eski: boolean | null; yeni: boolean };
}

/** Tarihli kira: o tarihten itibaren geçerli tutar */
interface TarihliTutar {
  tarih: Tarih;
  tutar?: number;
  /** Sınıflara bölünsün mü */
  bol?: boolean | null;
}
interface PratikKira {
  tarih: Tarih;
  saat?: number;
  saatlikUcret?: number;
  bol?: boolean | null;
}
interface EkGider {
  id: string;
  ad: string;
  gecmis?: TarihliTutar[];
}
interface EkGelir {
  id: string;
  ad?: string;
  tutar: number;
  tarih: Tarih;
  aciklama?: string;
}

interface GiderAyarlari {
  /** Eski, tarihsiz özel ders stüdyo kirası */
  kira?: number;
  basEgitmenPayPct?: number;
  grupKiraGecmisi?: TarihliTutar[];
  ozelKiraGecmisi?: TarihliTutar[];
  pratikKiraGecmisi?: PratikKira[];
  pratikIptalTarihleri?: Tarih[];
  pratikIptalAciklamalari?: Record<Tarih, string>;
  ekGiderler?: EkGider[];
  ekGelirler?: EkGelir[];
  /** 'sınıf|dönem|eğitmen' → ödendiği an (ms) */
  egOdemeler?: Record<string, number | boolean>;
  egOdemeTutarlari?: Record<string, number>;
}

/** Ortak veri havuzu: S (src/cekirdek/durum.js) */
interface Veri {
  ogrenciler: Ogrenci[];
  siniflar: Sinif[];
  odemeler: Odeme[];
  ozelOgrenciler: any[];
  ozelPaketler: OzelPaket[];
  yoklamalar: Yoklama[];
  egitmenler: Egitmen[];
  tatiller: Tatil[];
  videoSiniflar: any[];
  ozelSeanslar: OzelSeans[];
  ogrenciGecmisi: GecmisOlay[];
  sinifGecmisi: any[];
  _portalOzel?: any;
  _portalHareket?: any;
  _portalNotlar?: any;
}

/* ── Hesapların sonuçları ── */

/** hesaplaKayit: ekranda görünen ders hakkı */
interface HakSonucu {
  hak: number;
  bitisTarih?: Tarih;
  /** Kalan hakkın kaçı elle verilmiş */
  manuel?: number;
  /** Gecikme: ekranda −N */
  borc?: number;
  manuelKul?: number;
  hediye?: number;
  hediyeDonem?: boolean;
}

/** Zincir kurulurken manuel derslerin tüketildiği günler */
interface ManuelDefter {
  kul: Tarih[];
  kural?: boolean;
}

/** [başlangıç, bitiş): bitiş günü dahil değil. Üçüncü eleman: başlangıcı tahmini eski pasif */
interface Aralik extends Array<string | boolean> {
  0: Tarih;
  1: Tarih;
  2?: true;
  /** Başlangıç gününün dersi yapılmış */
  d0?: boolean;
  /** Bitiş gününün dersi yapılmamış sayılır */
  d1?: boolean;
}

/** Bir ödemenin karşılık geldiği gerçek ders günleri */
interface OdemeDersleri {
  od: Odeme;
  tarihler: Tarih[];
  /** Ücreti yazılan ama yapılmayan dersler (elle düşülen, pasifte sıfırlanan) */
  dusum?: Tarih[] | null;
  pasifKes?: boolean;
}

interface DonemAralik {
  bas: Date;
  bitis: Date;
}
interface DonemKarti extends DonemAralik {
  no: number;
  ek?: boolean;
  ana?: string;
  /** Tarihler gerçek ders günlerinden (ilk ders–son ders) */
  gercek?: boolean;
}

interface GelirKalemi {
  ogrenciId: string;
  odemeId: string;
  tutar: number;
  iade?: boolean;
}
type AyHaritasi = Record<Ay, { toplam: number; kalemler: GelirKalemi[] }>;
interface SinifAyBilgisi {
  si: Sinif;
  /** Hak ediş (ders gününe göre) */
  h: AyHaritasi;
  /** Kasaya giren (ödeme gününe göre) */
  n: AyHaritasi;
  ilk: Ay | null;
}
interface Kalem {
  ad: string;
  tutar: number;
}
interface KarPayi {
  egitmenId: string | null;
  ad: string | null;
  tutar: number;
}

/** Bir sınıfın bir ay ya da dönem için gelir, kira ve pay dağılımı */
interface PayDagilimi {
  si: Sinif;
  egitmen?: Egitmen;
  egitmen2?: Egitmen;
  sinifGelir: number;
  iade: { toplam: number; kalemler: Kalem[] };
  kira: number;
  pratikPay: number;
  bolunenPay: number;
  bolunenKalemler: Kalem[];
  asistanOdeme: number;
  asistanAd: string | null;
  asistanPct: number;
  asistan2Odeme: number;
  asistan2Ad: string | null;
  asistan2Pct: number;
  ikiBasEgitmen: boolean;
  karPaylari: KarPayi[];
  basEgitmenKar: number;
  /** Dönemde sıra numarası, ayda 'YYYY-AA' */
  donemIdx: number | Ay;
  donemAralik: DonemAralik;
  kalemler?: GelirKalemi[];
  hakedis?: number;
  /** Gider Raporu: sınıfın renk sırası */
  idx?: number;
}

/** Bir takvim ayının bütün gelir ve giderleri */
interface AySonucu {
  ay: Ay;
  gelecek: boolean;
  siniflar: PayDagilimi[];
  grupGelir: number;
  ozelGelir: number;
  toplamGelir: number;
  hakedis: number;
  kira: number;
  pratik: number;
  asistan: number;
  ozelKom: number;
  ozelStudyoKira: number;
  ek: { id: string; ad: string; tutar: number }[];
  ekToplam: number;
  ekGelir: EkGelir[];
  ekGelirToplam: number;
  toplamGider: number;
  net: number;
}

/** O gün ders sayılmaz mı (tatil, iptal, dondurma, pasif) */
type GunDenetimi = (tarih: Tarih) => boolean;
/** Date → 'YYYY-AA-GG' */
type TarihYazici = (gun: Date) => Tarih;

/** Dönem kartları: dönem anahtarı → numara ve tarihler */
interface DonemZinciri {
  harita: Record<string, DonemKarti>;
  adet: number;
  sonBitis: Date | null;
  ilkIdx: number | null;
  sonIdx: number | null;
}
/** Düzenlenen ödemenin formdaki, henüz kaydedilmemiş hali */
interface OdemeOnizleme {
  id: string;
  tarih?: Tarih;
  aylar?: string[];
}
interface DusumPlani {
  dusumler: OzelDusum[];
  fazla: number;
}
/** Bir ders gününden sonraki gün düzeni: haftanın günü (0 Pazar) ve geçerli olduğu aralık */
interface GunDilimi {
  gunNo: number;
  bitis: Tarih | null;
  bas: Date | null;
}
interface OzelKomisyon {
  egitmen: Egitmen;
  pct: number;
  tutar: number;
  pay: number;
  studyo: number;
}
/** Ödemenin tarihiyle bir gelir kalemi olan özel paket */
interface OzelGelirKalemi extends OzelPaket {
  tarih: Tarih;
  tutar: number;
  _odemeId: string;
}
interface IadeKalemi {
  odemeId: string;
  odemeTarih: Tarih;
  odemeTutar: number;
  toplamDers: number;
  kalanDers: number;
  dersBasi: number;
  tutar: number;
}
interface IadeSinifi {
  si: Sinif;
  kalemler: IadeKalemi[];
  kalanDers: number;
  tutar: number;
  toplamHak: number;
  manuel: number;
}
/** Bitmiş ama ödenmemiş eğitmen dönemi */
interface EgitmenBekleyen {
  siId: string;
  siAd: string;
  idx: number;
  bas: Date;
  bitis: Date;
  kisiler: { egId: string; ad: string; tutar: number; odendi?: boolean }[];
}
/** Ders Hareketleri satırı */
interface Hareket {
  t: Tarih;
  tur: string;
  /** Artan ya da eksilen ders (tek derste null) */
  n: number | null;
  /** Satırdan sonraki bakiye */
  b?: number;
  /** Aynı gündeki sıra ve ekleniş sırası (yalnız sıralarken) */
  s?: any;
  i?: any;
  [ek: string]: any;
}

/* ── Ekranların kendi aralarında gezdirdiği ara kayıtlar (veritabanına yazılmaz) ── */
/** Onay akışından işleme giden bilgi: kim istedi, kim onayladı */
interface OnayEki {
  talepEden?: string;
  onaylayan?: string;
  /** Onay kapalıyken doğrudan yapıldı */
  onaysiz?: boolean;
  kullanici?: string;
}
/** Ana Sayfa → Bekleyen Ödeme satırı */
interface BekleyenSatir {
  og: Ogrenci;
  /** Sinif; yeni kayıtta (henüz sınıfı yokken) null */
  si: any;
  siAd?: string;
  yeniKayit: boolean;
  hicOdeme: boolean;
}
/** Ana Sayfa → Paket Yenileme satırı */
interface YenilemeSatiri {
  og: Ogrenci;
  sinif: Sinif;
  kayit: Kayit;
  hesap: HakSonucu;
  /** Bitişe kalan gün */
  dl: number;
}
/** Yoklama ekranında bir günün dersi */
interface GunDersi {
  si: Sinif;
  saat: string;
  alindi: boolean;
}
/** Yoklama listesindeki kişi */
interface YoklamaKisisi {
  id: string;
  ad: string;
  kayitli: boolean;
  dondu: boolean;
}
/** Eğitmen panelinde bir dönemin payı */
interface PanelDonemi {
  i: number;
  bas: Tarih;
  bitis: Tarih;
  pay: number;
  durum?: 'odendi' | 'bekliyor' | string;
  odenen?: number;
  fark?: number;
}
/** Stüdyonun dolu olduğu aralık */
interface DoluSaat {
  tarih: Tarih;
  saat: string;
  sure: number;
  studyo: number | string;
}
/** Ödeme düzenlenince ders sayısının nasıl değişeceği */
interface DersEtkisi {
  ogId: string;
  siId: string;
  ad: string;
  degisti: boolean;
  once: { v: number; bitis: Tarih };
  sonra: { v: number; bitis: Tarih };
}
/** İptal edilen kaydın öğrenci geçmişinde saklanan asıl hali */
interface IptalKaydi {
  tur: string;
  neden: string;
  veri: any;
  paketId?: string;
  dersler?: OzelSeans[];
  paketler?: string[];
}
/** Veritabanına giden tek yazma (Firestore commit isteğinin bir satırı) */
interface FsYazma {
  update?: { name: string; fields: any };
  updateMask?: { fieldPaths: string[] };
  currentDocument?: { exists?: boolean; updateTime?: string };
  delete?: string;
}

/* ── Sayfaya ayrıca yüklenen kütüphaneler ve sayfa başındaki küçük betikler ── */
/** .filter(Boolean) boş olanları eler */
interface Array<T> {
  filter(eleyen: BooleanConstructor): NonNullable<T>[];
}
/** Tarayıcı sayıyı yazıya çevirip okur */
declare function parseFloat(deger: string | number | null | undefined): number;
declare function parseInt(deger: string | number | null | undefined, taban?: number): number;
/** '{n}' yerine sayı da konur; tarayıcı yazıya çevirir */
interface String {
  replace(aranan: string | RegExp, yeni: number): string;
}
declare function isNaN(deger: number | Date): boolean;
/** Sunucu hatasına eklenen bilgi: yanıtın durum numarası, hata kodu */
interface Error {
  durum?: number;
  kod?: any;
}
declare const jsQR: any;
declare const QRCode: any;
declare const XLSX: any;
declare function hataListeOku(): any[];
declare function hataListeYaz(liste: any[]): void;
declare module 'ortam-ayari' {
  export const ORTAM: any;
}

/** Ekran öğesi: üzerine kendi geçici işaretlerimizi (`__sgd`, `_p` gibi alt çizgiyle başlayan alanlar) de yazdığımız HTML öğesi */
interface Oge extends HTMLElement {
  [isaret: `_${string}`]: any;
}
