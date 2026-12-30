import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih, formatDateTamYil, otTarihStr } from '../cekirdek/tarih.js';
import { t } from '../dil/ceviri.js';
import { bugunTarihDe, saatGeldiMi } from '../hesap/ders-saati.js';
import { sinifGunNo } from '../hesap/sinif-gunleri.js';

// ── SINIF AÇILIŞ TARİHİ ────────────────────────────────────────────────
// Açılış tarihi: formda girilmişse (si.acilisTarihi) o kullanılır. Girilmemişse
// sınıfın İLK ÖDEME HAFTASI açılış sayılır (o haftadaki sınıf günü). Daha önce
// yoklama kaydı varsa sınıf o zaman da çalışıyordur, onda en eski olan alınır.
// ("Dönem Başlangıç Tarihi" hakediş dönemleri içindir, açılış tarihi değildir.)
/** @param {Sinif} si */
function sinifAcilis(si) {
  if (!si) return null;
  if (si.acilisTarihi) return { tarih: si.acilisTarihi, kaynak: 'girildi' };
  const adaylar = [];
  const odemeTarihleri = S.odemeler.filter(o => o.sinifId === si.id && o.tarih).map(o => o.tarih);
  if (odemeTarihleri.length) {
    const ilk = odemeTarihleri.reduce((m, x) => (x < m ? x : m));
    const gunNo = sinifGunNo(si);
    let tarih = ilk;
    if (gunNo >= 0) {
      const p = new Date(ilk + 'T00:00:00');
      const d = new Date(p);
      d.setDate(p.getDate() - ((p.getDay() + 6) % 7) + ((gunNo + 6) % 7)); // aynı haftanın (Pzt-Paz) sınıf günü
      tarih = otTarihStr(d);
    }
    adaylar.push({ tarih, kaynak: 'ilk_odeme' });
  }
  const yoklamaTarihleri = (S.yoklamalar || []).filter(y => y.sinifId === si.id && y.tarih).map(y => y.tarih);
  if (yoklamaTarihleri.length)
    adaylar.push({ tarih: yoklamaTarihleri.reduce((m, x) => (x < m ? x : m)), kaynak: 'ilk_yoklama' });
  if (!adaylar.length) return null;
  return adaylar.reduce((m, x) => (x.tarih < m.tarih ? x : m));
}
/** @param {Sinif} si */
function sinifAcilisTarihi(si) {
  const a = sinifAcilis(si);
  return a ? a.tarih : null;
}
// Açılış tarihinden önceki günlerde sınıfın dersi yoktur
/** @param {Sinif} si @param {string} tarihStr */
export function sinifAcikMi(si, tarihStr) {
  const a = sinifAcilisTarihi(si);
  return !a || tarihStr >= a;
}
/** @param {Sinif | null} si */
export function sinifAcilisIpucuGuncelle(si) {
  const el = document.getElementById('si-acilis-ipucu');
  if (!el) return;
  const temel = t('x_acilis_acik');
  const a = si && !si.acilisTarihi ? sinifAcilis(si) : null;
  el.textContent =
    temel +
    (a
      ? t('x_acilis_oto') +
        formatDateTamYil(a.tarih) +
        ' (' +
        t(a.kaynak === 'ilk_yoklama' ? 'ilk_yoklama_lbl' : 'ilk_odeme_lbl') +
        ').'
      : '');
}
// Kapalı sınıfın kapanış tarihi: sınıf geçmişindeki son "kapatıldı" olayı
/** @param {Sinif} si */
function sinifKapanisTarihi(si) {
  if ((si.durum || 'aktif') !== 'pasif') return null;
  const ol = (S.sinifGecmisi || [])
    .filter(g => g.sinifId === si.id && g.olay === 'sinif_pasif' && g.tarih)
    .map(g => g.tarih)
    .sort();
  return ol.length ? ol[ol.length - 1] : null;
}
// Saati gelmiş telafi yalnız girildiği gün kaldırılabilir
export function telafiKilitliMi(x) {
  return telafiGectiMi(x) && (x.giris || (x.olusturma ? bugunTarihDe(new Date(x.olusturma)) : '')) !== bugunTarih();
}
// Günü ya da saati gelmiş telafi
export function telafiGectiMi(x) {
  return !!x.tarih && (x.tarih < bugunTarih() || (x.tarih === bugunTarih() && saatGeldiMi(x.saat)));
}
// Açılıştan bugüne (kapalıysa kapanışa kadar) geçen hafta ve işlenen ders sayısı.
// Ders sayısı: sınıf gününe denk gelen, tatil/iptal olmayan ve gerçekleşmiş dersler.
/** @param {Sinif} si @returns {any} */
export function sinifAcilisBilgisi(si) {
  const ac = sinifAcilis(si);
  if (!ac) return { durum: 'yok' };
  const acilis = ac.tarih;
  const bugun = bugunTarih();
  if (acilis > bugun) return { durum: 'gelecek', acilis };
  const kapanis = sinifKapanisTarihi(si);
  const bitisStr = kapanis && kapanis < bugun ? kapanis : bugun;
  const bas = new Date(acilis + 'T00:00:00');
  // Hafta = o güne kadar yapılması planlanan ders günü sayısı (ders ile AYNI sayım).
  // Ders = bunlardan tatil/iptal olmayanlar + saati gelmiş telafiler.
  // (Eskiden hafta, açılış tarihinden bugüne geçen 7 günlük süre sayılıyordu: ilk ders
  // açılış günündeyse 10. ders günü "9 hafta (10 ders)" çıkıyordu.)
  let hafta = Math.floor((new Date(bitisStr + 'T00:00:00') - bas) / (7 * 86400000));
  let ders = 0;
  const gunNo = sinifGunNo(si);
  if (gunNo >= 0) {
    const tatil = new Set([...(S.tatiller || []).map(t => t.tarih), ...(si.iptalTarihleri || [])]);
    const m = /^(\d{1,2}):(\d{2})/.exec(si.saat || '');
    const saatDk = m ? +m[1] * 60 + +m[2] : 0;
    const simdi = simdikiZaman();
    const simdiDk = simdi.getHours() * 60 + simdi.getMinutes();
    let planlanan = 0;
    const d = new Date(bas);
    while (d.getDay() !== gunNo) d.setDate(d.getDate() + 1);
    for (;;) {
      const ts = otTarihStr(d);
      if (ts > bitisStr) break;
      const gecti = ts < bugun || (ts === bugun && simdiDk >= saatDk);
      if (gecti) {
        planlanan++;
        if (!tatil.has(ts)) ders++;
      }
      d.setDate(d.getDate() + 7);
    }
    hafta = planlanan;
  }
  ders += (si.telafiler || []).filter(x => x.tarih >= acilis && x.tarih <= bitisStr && telafiGectiMi(x)).length;
  return { durum: kapanis ? 'kapali' : 'acik', acilis, kaynak: ac.kaynak, kapanis, hafta, ders };
}
/** @param {Sinif} si */
export function sinifAcilisMetni(si) {
  const ab = sinifAcilisBilgisi(si);
  if (ab.durum === 'yok') return '📅 ' + t('acilis_yok');
  if (ab.durum === 'gelecek')
    return '📅 ' + t('acilis_lbl') + ': ' + formatDateTamYil(ab.acilis) + ' · ' + t('acilmadi_lbl');
  const kaynak =
    ab.kaynak === 'ilk_odeme'
      ? ' (' + t('ilk_odeme_lbl') + ')'
      : ab.kaynak === 'ilk_yoklama'
        ? ' (' + t('ilk_yoklama_lbl') + ')'
        : '';
  return (
    '📅 ' +
    t('acilis_lbl') +
    ': ' +
    formatDateTamYil(ab.acilis) +
    kaynak +
    ' · ' +
    ab.hafta +
    ' ' +
    t('hafta_lbl') +
    ' (' +
    ab.ders +
    ' ' +
    t('ders') +
    ')' +
    (ab.kapanis ? ' · ' + t('kapanis_lbl') + ': ' + formatDateTamYil(ab.kapanis) : '')
  );
}
