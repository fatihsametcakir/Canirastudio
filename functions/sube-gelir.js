'use strict';
// Eğitmen gelirini şube bazında hesaplar: her şube KENDİ sınıfları, ödemeleri, özel ders paketleri ve
// KENDİ gider ayarlarıyla (ayarlar/giderAyarlari_<şubeId>) hesaplanır; yönetici uygulamasındaki şube
// katmanıyla (index.html: subeSuz, giderDocId) aynı kurallar. Tek şube varken hiçbir süzme yapılmaz,
// hesap eskisiyle birebir aynıdır.
const { gelirHesapla } = require('./hesap');

const BOS_GIDER = () => ({ kira: 0, basEgitmenPayPct: 30, grupKiraGecmisi: [], pratikKiraGecmisi: [], pratikIptalTarihleri: [], ozelKiraGecmisi: [] });

/**
 * veri: { siniflar, ogrenciler, odemeler, egitmenler, tatiller, ogrenciGecmisi, ozelPaketler }
 * subeListe: ayarlar/subeler belgesindeki liste (ilk eleman varsayılan şube)
 * varsayilanGider: ilk şubenin (ve tek şubeli düzenin) gider ayarları — ayarlar/giderAyarlari
 * subeGiderleri: { şubeId: gider ayarları } — ilk şube dışındakiler (belgesi yoksa boş ayarlar kullanılır)
 */
function subeliGelirHesapla(veri, subeListe, varsayilanGider, subeGiderleri) {
  const liste = (subeListe || []).filter((s) => s && s.id);
  if (liste.length < 2) return gelirHesapla({ ...veri, giderAyarlari: varsayilanGider });
  const ilkId = liste[0].id;
  // subeId'si olmayan eski kayıtlar ilk şubeye aittir
  const uygun = (sid) => (r) => (r.subeId || ilkId) === sid;
  const sonuc = {};
  liste.forEach(({ id: sid }) => {
    const ilk = sid === ilkId;
    const siniflar = (veri.siniflar || []).filter(uygun(sid));
    const kayitli = new Set();
    siniflar.forEach((si) => (si.kayitlar || []).forEach((k) => kayitli.add(k.ogrenciId)));
    const ogrenciler = (veri.ogrenciler || []).filter((o) =>
      Array.isArray(o.subeIds) ? o.subeIds.includes(sid) || kayitli.has(o.id) : kayitli.has(o.id) || ilk);
    const harita = gelirHesapla({
      ...veri, siniflar, ogrenciler,
      odemeler: (veri.odemeler || []).filter(uygun(sid)),
      ozelPaketler: (veri.ozelPaketler || []).filter(uygun(sid)),
      giderAyarlari: ilk ? varsayilanGider : ((subeGiderleri || {})[sid] || BOS_GIDER()),
    });
    Object.keys(harita).forEach((e) => { (sonuc[e] = sonuc[e] || []).push(...harita[e]); });
  });
  return sonuc;
}

module.exports = { subeliGelirHesapla };
