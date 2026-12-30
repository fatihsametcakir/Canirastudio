// Uygulamanın kuruluş sırası
import './cekirdek/ortam.js';
import './cekirdek/saat.js';
import './cekirdek/durum.js';
import './dil/sozluk.js';
import './dil/ek-sozluk.js';
import './dil/ceviri.js';
import { baslat as kUygulamaVeriAkisi } from './uygulama/veri-akisi.js';
import { baslat as kEgitmenPaneliPanel } from './egitmen-paneli/panel.js';
import { baslat as kKayitFormuYonetim } from './kayit-formu/yonetim.js';
import { baslat as kOdemeSonOdemeler } from './odeme/son-odemeler.js';
import { baslat as kAsistanPaneliPanel } from './asistan-paneli/panel.js';
import { baslat as kCekirdekOturum } from './cekirdek/oturum.js';
import { baslat as kUygulamaSaatEsitleme } from './uygulama/saat-esitleme.js';
import { baslat as kCekirdekVeritabani } from './cekirdek/veritabani.js';
import { baslat as kSubeSube } from './sube/sube.js';
import { baslat as kDilOtomatikCeviri } from './dil/otomatik-ceviri.js';
import { baslat as kOrtakPencere } from './ortak/pencere.js';
import { baslat as kOrtakGezinme } from './ortak/gezinme.js';
import { baslat as kSinifMasaustuDetayi } from './sinif/masaustu-detayi.js';
import { baslat as kOrtakSigdirma } from './ortak/sigdirma.js';
import { baslat as kSinifSinifKaydet } from './sinif/sinif-kaydet.js';
import { baslat as kSinifDersVideolari } from './sinif/ders-videolari.js';
import { baslat as kSinifSinifDurumu } from './sinif/sinif-durumu.js';
import { baslat as kOgrenciOgrenciDurumu } from './ogrenci/ogrenci-durumu.js';
import { baslat as kOgrenciSiniftanCikarma } from './ogrenci/siniftan-cikarma.js';
import { baslat as kOgrenciSinifDegistirme } from './ogrenci/sinif-degistirme.js';
import { baslat as kOzelDersPaketOdemesi } from './ozel-ders/paket-odemesi.js';
import { baslat as kOzelDersPaketFormu } from './ozel-ders/paket-formu.js';
import { baslat as kOzelDersHaftalikTakvim } from './ozel-ders/haftalik-takvim.js';
import { baslat as kOrtakFormDenetimi } from './ortak/form-denetimi.js';
import { baslat as kGirisYoneticiGirisi } from './giris/yonetici-girisi.js';
import { baslat as kYonetimYetkiler } from './yonetim/yetkiler.js';
import { baslat as kUygulamaMenu } from './uygulama/menu.js';
import { baslat as kEkranTema } from './ekran/tema.js';
import { baslat as kYonetimHataGunlugu } from './yonetim/hata-gunlugu.js';
import { baslat as kParametreGiderAyarlari } from './parametre/gider-ayarlari.js';
import { baslat as kYonetimEgitmenler } from './yonetim/egitmenler.js';
import { baslat as kRaporEgitmenOdemeleri } from './rapor/egitmen-odemeleri.js';
import { baslat as kRaporGiderRaporu } from './rapor/gider-raporu.js';
import { baslat as kEgitmenPaneliBaglanti } from './egitmen-paneli/baglanti.js';
import { baslat as kEgitmenPaneliOzelDersler } from './egitmen-paneli/ozel-dersler.js';
import { baslat as kPortalPortalBaglanti } from './portal/portal-baglanti.js';
import { baslat as kOnayOnayAyarlari } from './onay/onay-ayarlari.js';
import { baslat as kUygulamaAcilis } from './uygulama/acilis.js';
import { baslat as kUygulamaKurulum } from './uygulama/kurulum.js';
import { baslat as kEkranAcilirListeTema } from './ekran/acilir-liste-tema.js';
import { baslat as kEkranTarihSaatSecici } from './ekran/tarih-saat-secici.js';
import { baslat as kEkranKutuyaSigdirma } from './ekran/kutuya-sigdirma.js';
import { baslat as kUygulamaTekSeferlikIsler } from './uygulama/tek-seferlik-isler.js';
import { baslat as kUygulamaMenuDuzeni } from './uygulama/menu-duzeni.js';
import { baslat as kEkranFormSadelestirme } from './ekran/form-sadelestirme.js';
import { baslat as kBildirimBekleyenIsler } from './bildirim/bekleyen-isler.js';
import { baslat as kOrtakTekBildirim } from './ortak/tek-bildirim.js';
import { baslat as kEkranYaziBoyutu } from './ekran/yazi-boyutu.js';
import { baslat as kYoklamaYoklamaAlEki } from './yoklama/yoklama-al-eki.js';
import { baslat as kEkranBaglantiCubugu } from './ekran/baglanti-cubugu.js';
import { baslat as kEkranDokunmaAlani } from './ekran/dokunma-alani.js';
import { baslat as kBildirimOgrenciMesajlari } from './bildirim/ogrenci-mesajlari.js';
import { baslat as kRaporOdemeBekleyenSiniflar } from './rapor/odeme-bekleyen-siniflar.js';
import { baslat as kRaporEgitmenSecici } from './rapor/egitmen-secici.js';
import { baslat as kEkranAcilirListeDuzeltme } from './ekran/acilir-liste-duzeltme.js';
import { baslat as kEkranAcilirListe } from './ekran/acilir-liste.js';
import { baslat as kSinifDersVideolariEkrani } from './sinif/ders-videolari-ekrani.js';
import { baslat as kEkranGereksizCizimOnleme } from './ekran/gereksiz-cizim-onleme.js';
import { baslat as kUygulamaCiftKayitKilidi } from './uygulama/cift-kayit-kilidi.js';
import { baslat as kDilDilSigdirma } from './dil/dil-sigdirma.js';
import { baslat as kUygulamaMenuSigdirma } from './uygulama/menu-sigdirma.js';
import { baslat as kEkranHakSatiriSigdirma } from './ekran/hak-satiri-sigdirma.js';
import { baslat as kOgrenciPasifUyarisi } from './ogrenci/pasif-uyarisi.js';
import { baslat as kEkranOzetRakamSigdirma } from './ekran/ozet-rakam-sigdirma.js';
import { baslat as kOdemeBosTutar } from './odeme/bos-tutar.js';
import { baslat as kAnaSayfaOzelEksikKarti } from './ana-sayfa/ozel-eksik-karti.js';
import { baslat as kOrtakOnaySigdirma } from './ortak/onay-sigdirma.js';
import { baslat as kAnaSayfaPaketYenilemeOzeti } from './ana-sayfa/paket-yenileme-ozeti.js';
import { baslat as kOgrenciDondurPasifEngeli } from './ogrenci/dondur-pasif-engeli.js';
import { baslat as kAsistanPaneliKancalar } from './asistan-paneli/kancalar.js';
import { baslat as kYoklamaBaslikSigdirma } from './yoklama/baslik-sigdirma.js';
import { baslat as kEkranTemaAnahtari } from './ekran/tema-anahtari.js';
import { baslat as kEkranAltMenu } from './ekran/alt-menu.js';
import { baslat as kEkranSekmeKapsulu } from './ekran/sekme-kapsulu.js';
import { baslat as kEkranDilDugmesiAnimasyonu } from './ekran/dil-dugmesi-animasyonu.js';
import { baslat as kEkranKaydetKutlamasi } from './ekran/kaydet-kutlamasi.js';
import { baslat as kEkranSiraliGiris } from './ekran/sirali-giris.js';
import { baslat as kEkranBasmaEfekti } from './ekran/basma-efekti.js';
import { baslat as kEkranAcilirKart } from './ekran/acilir-kart.js';
import { baslat as kEkranPencereAcilisi } from './ekran/pencere-acilisi.js';
import { baslat as kEkranKapanis } from './ekran/kapanis.js';
import { baslat as kOzelDersKartAnimasyonu } from './ozel-ders/kart-animasyonu.js';
import { baslat as kEkranKaydetDurumu } from './ekran/kaydet-durumu.js';
import { baslat as kEkranSayacVeKonum } from './ekran/sayac-ve-konum.js';
import { baslat as kEkranSekmeGecisi } from './ekran/sekme-gecisi.js';
import { baslat as kSinifDetayHaplari } from './sinif/detay-haplari.js';
import { baslat as kEkranBuyukBaslik } from './ekran/buyuk-baslik.js';
import { baslat as kEkranPencereSurukleme } from './ekran/pencere-surukleme.js';
import { baslat as kEkranKullaniciAdiSatiri } from './ekran/kullanici-adi-satiri.js';
import { baslat as kEkranSiyahTema } from './ekran/siyah-tema.js';
import { baslat as kOzelDersPaketTakvimi } from './ozel-ders/paket-takvimi.js';
import { baslat as kEkranParaVeKenar } from './ekran/para-ve-kenar.js';
import { baslat as kAnaSayfaArama } from './ana-sayfa/arama.js';
import { baslat as kEkranOrtakOgeGecisi } from './ekran/ortak-oge-gecisi.js';
import { baslat as kEkranBilgiHaplari } from './ekran/bilgi-haplari.js';
import { baslat as kEkranAltMenuGizleme } from './ekran/alt-menu-gizleme.js';
import { baslat as kEkranSekmeSurukleme } from './ekran/sekme-surukleme.js';
import { baslat as kAnaSayfaBugununAkisi } from './ana-sayfa/bugunun-akisi.js';
import { baslat as kRaporMiniGrafik } from './rapor/mini-grafik.js';
import { baslat as kRaporGiderRaporuPdf } from './rapor/gider-raporu-pdf.js';
import { baslat as kEkranIkonlar } from './ekran/ikonlar.js';
import { baslat as kOdemeOdemeTuruKilidi } from './odeme/odeme-turu-kilidi.js';
import { baslat as kOdemeSonOdemeNotu } from './odeme/son-odeme-notu.js';
import { baslat as kTakvimTatilKapsami } from './takvim/tatil-kapsami.js';
import { baslat as kEkranStudyoAdiYenile } from './ekran/studyo-adi-yenile.js';
import { baslat as kHesapCizimOnbellegi } from './hesap/cizim-onbellegi.js';
import { baslat as kRaporTumSubeler } from './rapor/tum-subeler.js';
import { baslat as kRaporHaftalikDoluluk } from './rapor/haftalik-doluluk.js';
import { baslat as kYonetimTehlikeliIslemler } from './yonetim/tehlikeli-islemler.js';
import { baslat as kSinifTelafiAciklamasi } from './sinif/telafi-aciklamasi.js';
import { baslat as kOgrenciKayitIslemleriDuzeni } from './ogrenci/kayit-islemleri-duzeni.js';
import { baslat as kOgrenciBaskaSinifaEkle } from './ogrenci/baska-sinifa-ekle.js';
import { baslat as kOgrenciOdemeListesiSiniri } from './ogrenci/odeme-listesi-siniri.js';
import { baslat as kEgitmenPaneliTatilTelafi } from './egitmen-paneli/tatil-telafi.js';
import { baslat as kEkranUstCubuk } from './ekran/ust-cubuk.js';
import { baslat as kEgitmenPaneliOzelTakvim } from './egitmen-paneli/ozel-takvim.js';
import { baslat as kOgrenciDondurmaHakSarti } from './ogrenci/dondurma-hak-sarti.js';
import { baslat as kOdemeHapYerlesimi } from './odeme/hap-yerlesimi.js';
import { baslat as kSinifDansTurleri } from './sinif/dans-turleri.js';
import { baslat as kSinifEskiOgrenciler } from './sinif/eski-ogrenciler.js';
import { baslat as kSinifKapaliSinif } from './sinif/kapali-sinif.js';
import { baslat as kPortalQrYoklama } from './portal/qr-yoklama.js';
import { baslat as kOgrenciDonukPasifDugmesi } from './ogrenci/donuk-pasif-dugmesi.js';
import { baslat as kPortalSelamlama } from './portal/selamlama.js';
import { baslat as kEkranFormIkiSutun } from './ekran/form-iki-sutun.js';
import { baslat as kOdemeOdemeEtkisi } from './odeme/odeme-etkisi.js';
import { baslat as kGirisSifreTalebi } from './giris/sifre-talebi.js';
import { baslat as kOgrenciDersHareketleriEkrani } from './ogrenci/ders-hareketleri-ekrani.js';
import { baslat as kYonetimSilmeKilidi } from './yonetim/silme-kilidi.js';
import { kur as kOrtakTutarKutusu } from './ortak/tutar-kutusu.js';
import { baslat as kYonetimIslemKayitlari } from './yonetim/islem-kayitlari.js';

// Yalnız ekrandaki düğmelerden çağrılan modüller
import './ana-sayfa/ogrenci-dagilimi.js';
import './ana-sayfa/aktif-trend.js';
import './giris/giris-ekrani.js';
import './ogrenci/bilgi-yildizlama.js';
import './yoklama/yoklama-al.js';
import './odeme/manuel-ders.js';
import './sinif/telafi.js';
import './egitmen-paneli/yoklama.js';
import './kayit-formu/belge.js';
import './ogrenci/donuk-bilgi.js';
import './ozel-ders/saat-dus-ekle.js';
import './rapor/whatsapp-kuyrugu.js';
import './sinif/ders-iptali.js';
import './sube/sube-ekrani.js';
import './yoklama/yoklama-gecmisi.js';
import './yonetim/excel.js';
import './bildirim/bildirim-ayrintisi.js';
import './giris/sifre-talebi-karari.js';
import './odeme/odeme-iptali.js';
import './odeme/odeme-kaydet.js';
import './ogrenci/ogrenci-gecmisi.js';
import './ozel-ders/paket-listesi.js';
import './ozel-ders/saat-denetimi.js';
import './ozel-ders/seans-detayi.js';
import './portal/not-gonderme.js';
import './rapor/rapor-gezinme.js';
import './sinif/sinif-ac.js';
import './uygulama/hizli-ekle.js';
import './yonetim/kullanici-erisimi.js';
import './yonetim/ogrenci-sinif-sil.js';
import './yonetim/yedekleme.js';

// Sıra önemlidir: her satır kendinden öncekilerin kurduğu şeye dayanabilir
/** @type {[string, () => void][]} */
const ADIMLAR = [
  ['uygulama/veri-akisi', kUygulamaVeriAkisi],
  ['egitmen-paneli/panel', kEgitmenPaneliPanel],
  ['kayit-formu/yonetim', kKayitFormuYonetim],
  ['odeme/son-odemeler', kOdemeSonOdemeler],
  ['asistan-paneli/panel', kAsistanPaneliPanel],
  ['cekirdek/oturum', kCekirdekOturum],
  ['uygulama/saat-esitleme', kUygulamaSaatEsitleme],
  ['cekirdek/veritabani', kCekirdekVeritabani],
  ['sube/sube', kSubeSube],
  ['dil/otomatik-ceviri', kDilOtomatikCeviri],
  ['ortak/pencere', kOrtakPencere],
  ['ortak/gezinme', kOrtakGezinme],
  ['sinif/masaustu-detayi', kSinifMasaustuDetayi],
  ['ortak/sigdirma', kOrtakSigdirma],
  ['sinif/sinif-kaydet', kSinifSinifKaydet],
  ['sinif/ders-videolari', kSinifDersVideolari],
  ['sinif/sinif-durumu', kSinifSinifDurumu],
  ['ogrenci/ogrenci-durumu', kOgrenciOgrenciDurumu],
  ['ogrenci/siniftan-cikarma', kOgrenciSiniftanCikarma],
  ['ogrenci/sinif-degistirme', kOgrenciSinifDegistirme],
  ['ozel-ders/paket-odemesi', kOzelDersPaketOdemesi],
  ['ozel-ders/paket-formu', kOzelDersPaketFormu],
  ['ozel-ders/haftalik-takvim', kOzelDersHaftalikTakvim],
  ['ortak/form-denetimi', kOrtakFormDenetimi],
  ['giris/yonetici-girisi', kGirisYoneticiGirisi],
  ['yonetim/yetkiler', kYonetimYetkiler],
  ['uygulama/menu', kUygulamaMenu],
  ['ekran/tema', kEkranTema],
  ['yonetim/hata-gunlugu', kYonetimHataGunlugu],
  ['parametre/gider-ayarlari', kParametreGiderAyarlari],
  ['yonetim/egitmenler', kYonetimEgitmenler],
  ['rapor/egitmen-odemeleri', kRaporEgitmenOdemeleri],
  ['rapor/gider-raporu', kRaporGiderRaporu],
  ['egitmen-paneli/baglanti', kEgitmenPaneliBaglanti],
  ['egitmen-paneli/ozel-dersler', kEgitmenPaneliOzelDersler],
  ['portal/portal-baglanti', kPortalPortalBaglanti],
  ['onay/onay-ayarlari', kOnayOnayAyarlari],
  ['uygulama/acilis', kUygulamaAcilis],
  ['uygulama/kurulum', kUygulamaKurulum],
  ['ekran/acilir-liste-tema', kEkranAcilirListeTema],
  ['ekran/tarih-saat-secici', kEkranTarihSaatSecici],
  ['ekran/kutuya-sigdirma', kEkranKutuyaSigdirma],
  ['uygulama/tek-seferlik-isler', kUygulamaTekSeferlikIsler],
  ['uygulama/menu-duzeni', kUygulamaMenuDuzeni],
  ['ekran/form-sadelestirme', kEkranFormSadelestirme],
  ['bildirim/bekleyen-isler', kBildirimBekleyenIsler],
  ['ortak/tek-bildirim', kOrtakTekBildirim],
  ['ekran/yazi-boyutu', kEkranYaziBoyutu],
  ['yoklama/yoklama-al-eki', kYoklamaYoklamaAlEki],
  ['ekran/baglanti-cubugu', kEkranBaglantiCubugu],
  ['ekran/dokunma-alani', kEkranDokunmaAlani],
  ['bildirim/ogrenci-mesajlari', kBildirimOgrenciMesajlari],
  ['rapor/odeme-bekleyen-siniflar', kRaporOdemeBekleyenSiniflar],
  ['rapor/egitmen-secici', kRaporEgitmenSecici],
  ['ekran/acilir-liste-duzeltme', kEkranAcilirListeDuzeltme],
  ['ekran/acilir-liste', kEkranAcilirListe],
  ['sinif/ders-videolari-ekrani', kSinifDersVideolariEkrani],
  ['ekran/gereksiz-cizim-onleme', kEkranGereksizCizimOnleme],
  ['uygulama/cift-kayit-kilidi', kUygulamaCiftKayitKilidi],
  ['dil/dil-sigdirma', kDilDilSigdirma],
  ['uygulama/menu-sigdirma', kUygulamaMenuSigdirma],
  ['ekran/hak-satiri-sigdirma', kEkranHakSatiriSigdirma],
  ['ogrenci/pasif-uyarisi', kOgrenciPasifUyarisi],
  ['ekran/ozet-rakam-sigdirma', kEkranOzetRakamSigdirma],
  ['odeme/bos-tutar', kOdemeBosTutar],
  ['ana-sayfa/ozel-eksik-karti', kAnaSayfaOzelEksikKarti],
  ['ortak/onay-sigdirma', kOrtakOnaySigdirma],
  ['ana-sayfa/paket-yenileme-ozeti', kAnaSayfaPaketYenilemeOzeti],
  ['ogrenci/dondur-pasif-engeli', kOgrenciDondurPasifEngeli],
  ['asistan-paneli/kancalar', kAsistanPaneliKancalar],
  ['yoklama/baslik-sigdirma', kYoklamaBaslikSigdirma],
  ['ekran/tema-anahtari', kEkranTemaAnahtari],
  ['ekran/alt-menu', kEkranAltMenu],
  ['ekran/sekme-kapsulu', kEkranSekmeKapsulu],
  ['ekran/dil-dugmesi-animasyonu', kEkranDilDugmesiAnimasyonu],
  ['ekran/kaydet-kutlamasi', kEkranKaydetKutlamasi],
  ['ekran/sirali-giris', kEkranSiraliGiris],
  ['ekran/basma-efekti', kEkranBasmaEfekti],
  ['ekran/acilir-kart', kEkranAcilirKart],
  ['ekran/pencere-acilisi', kEkranPencereAcilisi],
  ['ekran/kapanis', kEkranKapanis],
  ['ozel-ders/kart-animasyonu', kOzelDersKartAnimasyonu],
  ['ekran/kaydet-durumu', kEkranKaydetDurumu],
  ['ekran/sayac-ve-konum', kEkranSayacVeKonum],
  ['ekran/sekme-gecisi', kEkranSekmeGecisi],
  ['sinif/detay-haplari', kSinifDetayHaplari],
  ['ekran/buyuk-baslik', kEkranBuyukBaslik],
  ['ekran/pencere-surukleme', kEkranPencereSurukleme],
  ['ekran/kullanici-adi-satiri', kEkranKullaniciAdiSatiri],
  ['ekran/siyah-tema', kEkranSiyahTema],
  ['ozel-ders/paket-takvimi', kOzelDersPaketTakvimi],
  ['ekran/para-ve-kenar', kEkranParaVeKenar],
  ['ana-sayfa/arama', kAnaSayfaArama],
  ['ekran/ortak-oge-gecisi', kEkranOrtakOgeGecisi],
  ['ekran/bilgi-haplari', kEkranBilgiHaplari],
  ['ekran/alt-menu-gizleme', kEkranAltMenuGizleme],
  ['ekran/sekme-surukleme', kEkranSekmeSurukleme],
  ['ana-sayfa/bugunun-akisi', kAnaSayfaBugununAkisi],
  ['rapor/mini-grafik', kRaporMiniGrafik],
  ['rapor/gider-raporu-pdf', kRaporGiderRaporuPdf],
  ['ekran/ikonlar', kEkranIkonlar],
  ['odeme/odeme-turu-kilidi', kOdemeOdemeTuruKilidi],
  ['odeme/son-odeme-notu', kOdemeSonOdemeNotu],
  ['takvim/tatil-kapsami', kTakvimTatilKapsami],
  ['ekran/studyo-adi-yenile', kEkranStudyoAdiYenile],
  ['hesap/cizim-onbellegi', kHesapCizimOnbellegi],
  ['rapor/tum-subeler', kRaporTumSubeler],
  ['rapor/haftalik-doluluk', kRaporHaftalikDoluluk],
  ['yonetim/tehlikeli-islemler', kYonetimTehlikeliIslemler],
  ['sinif/telafi-aciklamasi', kSinifTelafiAciklamasi],
  ['ogrenci/kayit-islemleri-duzeni', kOgrenciKayitIslemleriDuzeni],
  ['ogrenci/baska-sinifa-ekle', kOgrenciBaskaSinifaEkle],
  ['ogrenci/odeme-listesi-siniri', kOgrenciOdemeListesiSiniri],
  ['egitmen-paneli/tatil-telafi', kEgitmenPaneliTatilTelafi],
  ['ekran/ust-cubuk', kEkranUstCubuk],
  ['egitmen-paneli/ozel-takvim', kEgitmenPaneliOzelTakvim],
  ['ogrenci/dondurma-hak-sarti', kOgrenciDondurmaHakSarti],
  ['odeme/hap-yerlesimi', kOdemeHapYerlesimi],
  ['sinif/dans-turleri', kSinifDansTurleri],
  ['sinif/eski-ogrenciler', kSinifEskiOgrenciler],
  ['sinif/kapali-sinif', kSinifKapaliSinif],
  ['portal/qr-yoklama', kPortalQrYoklama],
  ['ogrenci/donuk-pasif-dugmesi', kOgrenciDonukPasifDugmesi],
  ['portal/selamlama', kPortalSelamlama],
  ['ekran/form-iki-sutun', kEkranFormIkiSutun],
  ['odeme/odeme-etkisi', kOdemeOdemeEtkisi],
  ['giris/sifre-talebi', kGirisSifreTalebi],
  ['ogrenci/ders-hareketleri-ekrani', kOgrenciDersHareketleriEkrani],
  ['yonetim/silme-kilidi', kYonetimSilmeKilidi],
  ['ortak/tutar-kutusu', kOrtakTutarKutusu],
  ['yonetim/islem-kayitlari', kYonetimIslemKayitlari]
];

export function baslat() {
  for (const [ad, kur] of ADIMLAR) {
    // Bir adımın hatası uygulamanın kalanını durdurmaz; Hata Günlüğü'ne yazılır
    try {
      kur();
    } catch (e) {
      console.error('Başlatılamadı: ' + ad, e);
      if (window.hataKaydet) window.hataKaydet('Başlatma', ad + ': ' + (e && e.message), '', e && e.stack);
    }
  }
}
