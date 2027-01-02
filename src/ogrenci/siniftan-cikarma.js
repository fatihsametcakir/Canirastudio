import { ekraniCiz, renderAll } from '../cekirdek/cizim.js';
import { CUR_KAYIT, CUR_SINIF, S } from '../cekirdek/durum.js';
import { kayitEkle, kayitYenile } from '../cekirdek/havuz.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { toggleOgrenciDurum } from './ogrenci-durumu.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { onayIste, onayMesaji } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_ } from '../ortak/pencere.js';
import { ogrenciOlayKaydi } from './olay-kaydi.js';
import { sinifCikarEngel, sinifCikarEngelMetni, sinifCikarUyariMetni } from './sinif-cikar-kurali.js';

// ── SINIFTAN ÇIKAR (sınıf içi ve öğrenci detayı ortak) ─────────────────
// Eğitmen hakedişi etkilenmesin diye paket kayıtlı öğrencinin ödemeleri paketTipi ile
// işaretlenir: kayıt silindikten sonra da ödemeler ders tarihlerine göre aynen sayılır.
// KURAL (Fatih 30 Aralık): ders hakkı 0 ve altındaysa çıkarılır; dersi olan yalnız taşınır ya da dersi bitince çıkarılır.
// Bir öğrencinin bir sınıftaki TÜM paket ödemelerine paketTipi:true işler —
// kayıt sınıftan kaldırılırken aynı istekte yazılır. Böylece kayıt silindikten
// sonra bile hesaplaOdemeDersTarihleri/sinifGelirDonemProrated bu öğrencinin
// (o ana kadar) GERÇEKTEN KAZANILMIŞ hakedişini eğitmenin raporunda saymaya
// devam eder — "sınıftan çıkarınca eğitmenin hakedişi kaybolmasın" kuralı.
/** Ödeme işaretleri + sınıf kaydı + geçmiş TEK seferde yazılır; yazılamazsa hiçbir şey değişmez (teknik adı: atomic write)
 * @param {string} siId @param {string} kayitId * @param {OnayEki} [ek]
 */
export async function ogrenciSinifCikarCekirdek(siId, kayitId, ek) {
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) return false;
  const taze = await db.collection('siniflar').doc(siId).get(); // başka cihazda eklenen öğrenci silinmesin
  const liste = (taze.exists ? taze.data().kayitlar : si.kayitlar) || [];
  const k = liste.find((/** @type {Kayit} */ x) => x.id === kayitId);
  if (!k) return false;
  const kayitlar = liste.filter((/** @type {Kayit} */ x) => x.id !== kayitId);
  const isaret =
    k.tip === 'paket' ? S.odemeler.filter(o => o.ogrenciId === k.ogrenciId && o.sinifId === siId && !o.paketTipi) : [];
  const olaylar = [ogrenciOlayKaydi(k.ogrenciId, siId, si.ad, 'cikis', null, null, { ...(ek || {}), cikarma: true })];
  if (/** @type {number} */ (k.manuelHak) > 0)
    olaylar.push(
      ogrenciOlayKaydi(k.ogrenciId, siId, si.ad, 'hak_degisti', null, null, {
        ...(ek || {}),
        ozet: k.manuelHak + ' manuel ders kaydıyla sınıftan çıkarıldı',
        manuel: { tur: 'sil', adet: k.manuelHak }
      })
    );
  const ops = [
    { col: 'siniflar', id: siId, update: { kayitlar } },
    ...isaret.map(o => ({ col: 'odemeler', id: o.id, update: { paketTipi: true } })),
    ...olaylar.map(o => ({ col: 'ogrenciGecmisi', add: o }))
  ];
  const ids = await db.atomik(ops),
    bas = ops.length - olaylar.length;
  kayitYenile('siniflar', siId, { kayitlar });
  isaret.forEach(o => kayitYenile('odemeler', o.id, { paketTipi: true }));
  olaylar.forEach((o, i) => {
    if (!S.ogrenciGecmisi.some(g => g.id === ids[bas + i])) kayitEkle('ogrenciGecmisi', { ...o, id: ids[bas + i] });
  });
  _poll('siniflar');
  _poll('odemeler');
  return true;
}
/** @param {string} siId @param {string} kayitId @param {Function} sonra */
function sinifCikarBasla(siId, kayitId, sonra) {
  const si = S.siniflar.find(s => s.id === siId);
  const k = si && (si.kayitlar || []).find(x => x.id === kayitId);
  if (!k) return;
  const n = sinifCikarEngel(k.ogrenciId, siId);
  if (n > 0) {
    showToast(sinifCikarEngelMetni(n), 'error');
    return;
  }
  confirm_(
    L3('Sınıftan Çıkar', 'Remove From Class', 'Убрать из группы'),
    onayMesaji(sinifCikarUyariMetni(k.ogrenciId, siId), 'sinif_cikar'),
    async () => {
      try {
        if (await sinifCikarOnayaGonder(siId, k)) {
          renderAll();
          sonra();
        }
      } catch (e) {
        showToast(
          L3(
            'Çıkarılamadı, hiçbir şey değişmedi: ',
            'Not removed, nothing changed: ',
            'Не удалось, ничего не изменено: '
          ) + (e.message || e),
          'error'
        );
      }
    }
  );
}
// Kayıt İşlemleri penceresinden
export function silKayit() {
  sinifCikarBasla(/** @type {string} */ (CUR_SINIF), /** @type {string} */ (CUR_KAYIT), () =>
    closeModal('m-kayit-islem')
  );
}
// Öğrenci Detayı → Sınıflar'dan
/** @param {string} siId @param {string} kayitId */
export function ogDetaySinifSil(siId, kayitId) {
  sinifCikarBasla(siId, kayitId, () => ekraniCiz('ogrenci-detayi'));
}
/** @param {string} siId @param {Kayit} k */
export async function sinifCikarOnayaGonder(siId, k) {
  const si = S.siniflar.find(s => s.id === siId),
    og = S.ogrenciler.find(o => o.id === k.ogrenciId);
  return onayIste(
    'sinif_cikar',
    siId + ':' + k.id,
    og ? (og.ad + ' ' + (og.soyad || '')).trim() : '?',
    [(si ? si.ad : '?') + ' sınıfından çıkarılacak'],
    [],
    { siId, kayitId: k.id }
  );
}
// "İşlemler" panelindeki "Öğrenciyi Pasife Al/Aktife Al" butonu — öğrencinin
// GENEL (tüm sınıflardaki) durumunu değiştirir. Kayıt hiçbir sınıftan
// kaldırılmadığından hakediş hesapları zaten etkilenmez.
export function kayitOgrenciPasife() {
  const si = S.siniflar.find(s => s.id === CUR_SINIF);
  const k = si?.kayitlar.find(x => x.id === CUR_KAYIT);
  if (!k) return;
  // toggleOgrenciDurum kendi onay penceresini açar ve öğrenci kaydedilir
  // kaydedilmez ekranı tazeler (_poll) — burada ekstra bir yenileme
  // tetiklemiyoruz ki henüz onaylanmamış bir durumu erken göstermeyelim.
  toggleOgrenciDurum(k.ogrenciId);
}

export function baslat() {
  ONAY_ISLEM.sinif_cikar = async (
    /** @type {{ kayitId: string, siId: string }} */ a,
    /** @type {OnayEki | undefined} */ ek
  ) => {
    const si = S.siniflar.find(s => s.id === a.siId);
    if (!si || !(si.kayitlar || []).some(x => x.id === a.kayitId)) throw new OnayGecersiz();
    // Onay beklerken ödeme girildiyse dersi vardır: artık çıkarılamaz
    const k = /** @type {Kayit} */ ((si.kayitlar || []).find(x => x.id === a.kayitId));
    const n = sinifCikarEngel(k.ogrenciId, a.siId);
    if (n > 0) throw new Error(sinifCikarEngelMetni(n));
    if (!(await ogrenciSinifCikarCekirdek(a.siId, a.kayitId, ek))) throw new OnayGecersiz();
  };
}
