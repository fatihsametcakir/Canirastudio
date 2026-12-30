/* Aktife alınan öğrencinin dersi 0 değilse çıkan uyarı ve 'Dersleri Sıfırla' */
import { S } from '../cekirdek/durum.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { L3 } from '../dil/ceviri.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { DD, ddAd } from './ders-dusme.js';
import { ddDers, dersDusYaz } from './ders-dusme-kaydi.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { YAZMA_RED_MESAJ, yazabilir } from './yetkiler.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';
import { kayitIslemAcikysaYenile } from '../ogrenci/kayit-islemleri.js';
import { renderOgDetay } from '../ogrenci/ogrenci-detayi.js';

/* Pasiften dönen: açık sınıflardaki paket kayıtlarında ders 0 değilse uyarı */
/** @param {string} ogId */
export function aktifHakListe(ogId) {
  var r = [];
  S.siniflar.forEach(function (si) {
    if ((si.durum || 'aktif') === 'pasif') return;
    var k = (si.kayitlar || []).find(function (x) {
      return x.ogrenciId === ogId;
    });
    if (!k || k.tip !== 'paket') return;
    var h = hesaplaKayit(ogId, si.id);
    if (!h) return;
    var v = h.hak > 0 ? h.hak : -(h.borc || 0);
    if (v) r.push({ si: si, v: v });
  });
  return r;
}
/** @param {string} ogId */
export function aktifHakKaydet(ogId) {
  aktifHakListe(ogId).forEach(function (x) {
    ogrenciOlayEkle(ogId, x.si.id, x.si.ad, 'aktif_hak', null, null, { aktifHak: x.v });
  });
} // geçmişe: −1 dersle aktif edildi
/** @param {string} ogId */
export function aktifHakUyari(ogId) {
  var l = aktifHakListe(ogId),
    og = S.ogrenciler.find(function (o) {
      return o.id === ogId;
    });
  if (!l.length || !og) return false;
  var arti = l.some(function (x) {
      return x.v > 0;
    }),
    eksi = l.some(function (x) {
      return x.v < 0;
    });
  document.getElementById('ah-baslik').textContent =
    '⚠ ' + L3('Ders Sayısı 0 Değil', 'Lessons Are Not 0', 'Число уроков не 0');
  document.getElementById('ah-icerik').innerHTML =
    '<div class="dd-not" style="font-size:13px;line-height:1.5;color:var(--text2);margin-bottom:10px;"><b style="color:var(--text);">' +
    waHtmlEsc(ddAd(og)) +
    '</b> ' +
    L3(
      'aktife alındı. Pasiften dönenin dersi 0 olmalı.',
      'is active again. A returning student should have 0 lessons.',
      'снова активен. У вернувшегося должно быть 0 уроков.'
    ) +
    '</div>' +
    l
      .map(function (x) {
        return (
          '<div class="dd-uy" style="--k:var(' +
          (x.v > 0 ? '--amber' : '--accent') +
          ')"><span class="dd-orta"><span class="dd-ad tek-satir-sigdir" style="display:block;">' +
          waHtmlEsc(x.si.ad) +
          '</span></span><span class="badge ' +
          (x.v > 0 ? 'badge-amber' : 'badge-red') +
          '">' +
          (x.v > 0 ? '+' : '−') +
          ddDers(Math.abs(x.v)) +
          '</span></div>'
        );
      })
      .join('') +
    '<div class="dd-not" style="font-size:12.5px;line-height:1.5;color:var(--text2);margin-top:8px;">' +
    L3('Ders hakkı hatalıysa düzeltin: ', 'If this is wrong, correct it: ', 'Если число неверно, исправьте: ') +
    [
      eksi
        ? L3(
            'eksik ders için hediye ders ekleyin',
            'add gift lessons for missing ones',
            'недостающие добавьте как подарочные'
          )
        : '',
      arti ? L3('fazla dersi düşün', 'remove the extra lessons', 'лишние спишите') : ''
    ]
      .filter(Boolean)
      .join(', ') +
    '.</div>' +
    (arti
      ? '<button class="btn btn-amber" style="width:100%;padding:13px;margin-top:10px;" onclick="aktifHakSifirla(\'' +
        ogId +
        '\')">' +
        L3('Dersleri Sıfırla', 'Reset Lessons', 'Обнулить уроки') +
        '</button>'
      : '') +
    '<button class="btn btn-ghost" style="width:100%;padding:13px;margin-top:8px;" onclick="closeModal(\'m-aktif-hak\')">' +
    (arti ? L3('Böyle Kalsın', 'Keep As Is', 'Оставить так') : L3('Tamam', 'OK', 'Хорошо')) +
    '</button>';
  openModal('m-aktif-hak');
  return true;
}
/** @param {string} ogId */
export async function aktifHakSifirla(ogId) {
  if (!yazabilir('odeme')) {
    showToast(YAZMA_RED_MESAJ, 'error');
    return;
  }
  if (DD.mesgul) return;
  DD.mesgul = true;
  setSyncing(true);
  try {
    var l = aktifHakListe(ogId).filter(function (x) {
      return x.v > 0;
    });
    for (var i = 0; i < l.length; i++)
      await dersDusYaz(
        l[i].si.id,
        ogId,
        l[i].v,
        L3('Pasiften dönüş', 'Returned from inactive', 'Возврат из неактивных')
      );
    showToast(L3('Dersler sıfırlandı ✓', 'Lessons reset ✓', 'Уроки обнулены ✓'), 'success');
  } catch (e) {
    showToast(L3('Sıfırlanamadı: ', 'Not reset: ', 'Не удалось: ') + e.message, 'error');
  }
  setSyncing(false);
  DD.mesgul = false;
  closeModal('m-aktif-hak');
  renderAll();
  try {
    kayitIslemAcikysaYenile();
    renderOgDetay();
  } catch (e) {}
}
