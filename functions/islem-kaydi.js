/**
 * İşlem Kayıtları, sunucu tarafı (append-only audit log): eğitmen / asistan / öğrenci panelinden yapılanlar.
 * Yönetici uygulaması kendi kayıtlarını src/yonetim/islem-kayitlari.js ile yazar; biçim AYNIDIR:
 *   {konu, zaman, kisi, kisiAd?, is, sube, deg: JSON [{c,id,t:'e'|'d'|'s',a:[[alan,eski,yeni]],og,si,b}], s:{<konu>: sunucu zamanı}}
 * kisi = 'egitmen:<id>' | 'asistan:<id>' | 'ogrenci:<id>'. Kayıt silinemediği için ÖĞRENCİ adı yazılmaz (ekranda öğrenci kaydından okunur), şifre asla yazılmaz.
 */
const crypto = require('crypto');
const KOL = 'islem_kayitlari';
function kayit(konu, kim, deg, sube) {
  const simdi = new Date();
  return {
    konu, zaman: simdi.getTime(), kisi: `${kim.tip}:${kim.id}`, ...(kim.ad && kim.tip !== 'ogrenci' ? { kisiAd: String(kim.ad).slice(0, 80) } : {}),
    is: crypto.randomBytes(4).toString('hex'), sube: sube || null, deg: JSON.stringify(deg), s: { [konu]: simdi },
  };
}
// Asıl yazmayla aynı istekte: ya ikisi de yazılır ya hiçbiri
const ekle = (db, batch, ...a) => batch.set(db.collection(KOL).doc(), kayit(...a));
// Giriş gibi veri değiştirmeyen olaylar: kayıt yazılamazsa giriş engellenmez
const olay = async (db, ad, kim) => { try { await db.collection(KOL).doc().set(kayit('giris', kim, [{ c: '_olay', id: ad, t: 'e', a: [] }])); } catch (e) { console.error('işlem kaydı', e && e.message); } };

const DERS = ['tarih', 'saat', 'sure', 'studyo'];
const kisa = (d) => { const b = {}; ['tarih', 'saat', 'sure'].forEach((k) => { if (d[k] !== undefined && d[k] !== null && d[k] !== '') b[k] = d[k]; }); return b; };
// Özel ders: eski (yoksa eklendi) → yeni (yoksa silindi)
function seansFarki(id, eski, yeni) {
  const v = yeni || eski, alan = eski && yeni ? DERS : DERS.concat('ogrenciId', 'egitmenId', 'paketId'), al = (o, k) => (o && o[k] !== undefined ? o[k] : null);
  const a = alan.filter((k) => JSON.stringify(al(eski, k)) !== JSON.stringify(al(yeni, k))).map((k) => [k, al(eski, k), al(yeni, k)]);
  return [{ c: 'ozelSeanslar', id, t: !eski ? 'e' : !yeni ? 's' : 'd', a, og: v.ogrenciId, b: kisa(v) }];
}
// Yoklama: aynı derste eklenen ve çıkarılan öğrenciler tek kayıtta
const yoklamaFarki = (si, tarih, eklenen, cikan) => [...eklenen.map((x) => ({ ...x, t: 'e' })), ...cikan.map((x) => ({ ...x, t: 's' }))]
  .map((x) => ({ c: 'yoklamalar', id: x.id, t: x.t, a: [], og: x.og, si, b: { tarih } }));
module.exports = { KOL, ekle, olay, seansFarki, yoklamaFarki };
