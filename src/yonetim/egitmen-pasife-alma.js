import { esc, gunluk, ham, kisiAd, sahipMi, sahipUyari, tl } from './silme-kilidi-metin.js';
import { S } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { EG_ODEME_BASLANGIC, egKapaliBorcMu, egOdemeAnahtar, egOdemeYapildiMi } from '../hesap/egitmen-odemesi.js';
import { sinifDonemPayHesapla } from '../hesap/hak-edis.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import {
  egOzelPayPct,
  ozelGelirKalemleri,
  ozelKalemKomisyon,
  ozelKomisyonAy,
  ozelPaketAktifMi
} from '../hesap/ozel-ders.js';
import { egDonemAraligi, egDonemIndex, egGuncelDonemIndex, odemelerOgSinif } from '../hesap/sinif-donemleri.js';
import { donemGeliriyle, sinifIlgiliOgrenciIdleri } from '../hesap/sinif-geliri.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { ooAdi } from '../ozel-ders/paket-odemesi.js';
import { seansKisi } from '../ozel-ders/seans-kisi.js';
import { egBildirimGuncelle } from '../rapor/egitmen-odemeleri.js';
import { ekraniCiz, renderAll, setSyncing } from '../cekirdek/cizim.js';
import { EGL_ACIK, egNorm } from './egitmen-bilgi.js';
import {
  GIDER_AYARLARI,
  GIDER_AYARLARI_YUKLENDI,
  giderAyarlariTazele,
  giderDocId,
  giderAlanYaz
} from '../parametre/gider-verisi.js';
import { ozelDersKilitliMi } from '../ozel-ders/ders-durumu.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';

/* ═══ EĞİTMENİ PASİFE ALMA ═══ */
/** @param {Egitmen} e */
function egSatirHtml(e) {
  const ac = EGL_ACIK.has(e.id),
    p = e.durum === 'pasif',
    rol =
      (e.basEgitmen ? t('bas_egitmen') : t('asistan_egitmen')) +
      (p
        ? e.pasifTarih
          ? ' · ' + formatDate(e.pasifTarih)
          : ''
        : egOzelPayPct(e) !== null
          ? ' · ' + t('ozel_dersler') + ' %' + egOzelPayPct(e)
          : '');
  return (
    '<div class="egs' +
    (ac ? ' acik' : '') +
    (p ? ' k-pasif' : '') +
    '" data-id="' +
    e.id +
    '" style="background:' +
    (e.basEgitmen ? 'var(--purplebg)' : 'var(--surface2)') +
    ';border-color:' +
    (e.basEgitmen ? '#a78bfa40' : 'var(--border2)') +
    ';"><div class="egs-ust" onclick="egSatirAc(\'' +
    e.id +
    '\')"><div class="egs-simge">' +
    (e.basEgitmen ? '⭐' : '👤') +
    '</div><div class="egs-metin"><div class="egs-ad">' +
    esc(e.ad) +
    '</div><div class="egs-rol">' +
    rol +
    '</div></div><span class="egs-ok"></span></div>' +
    '<div class="egs-alt">' +
    (p
      ? ''
      : '<button class="btn btn-sm" style="background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="egitmenDuzenle(\'' +
        e.id +
        '\')">' +
        t('btn_duzenle_kisa') +
        '</button>') +
    '<button class="btn btn-sm ' +
    (p ? 'btn-green' : 'btn-amber') +
    '"' +
    (sahipMi() ? '' : ' disabled style="opacity:.4;"') +
    ' onclick="' +
    (p ? 'egitmenAktifEt' : 'egitmenPasifAc') +
    "('" +
    e.id +
    '\')">' +
    (p ? L3('Aktife Al', 'Make Active', 'В активные') : L3('Pasife Al', 'Make Inactive', 'В неактивные')) +
    '</button></div></div>'
  );
}
export function egSatirlarHtml() {
  const q = egNorm((document.getElementById('eg-liste-ara') || {}).value || '').trim(),
    h = [...S.egitmenler].sort((x, y) => (x.ad || '').localeCompare(y.ad || '', LC()));
  const l = q
    ? h.filter(
        e =>
          egNorm(e.ad).includes(q) ||
          String(e.tel || '')
            .replace(/\D/g, '')
            .includes(q.replace(/\D/g, '') || '\u0000')
      )
    : h;
  if (!l.length)
    return (
      '<div style="font-size:13px;color:var(--text2);padding:8px 0 4px;">' +
      (h.length ? L3('Sonuç bulunamadı.', 'No results found.', 'Ничего не найдено.') : t('henuz_egitmen_yok')) +
      '</div>'
    );
  const G = [
    [L3('Baş Eğitmenler', 'Head Instructors', 'Главные тренеры'), l.filter(e => e.durum !== 'pasif' && e.basEgitmen)],
    [
      L3('Asistan Eğitmenler', 'Assistant Instructors', 'Тренеры-ассистенты'),
      l.filter(e => e.durum !== 'pasif' && !e.basEgitmen)
    ],
    [L3('Pasif Eğitmenler', 'Inactive Instructors', 'Неактивные тренеры'), l.filter(e => e.durum === 'pasif')]
  ].filter(g => g[1].length);
  return G.map(
    g =>
      (G.length > 1 ? '<div class="egs-grup">' + g[0] + ' · ' + g[1].length + '</div>' : '') +
      g[1].map(egSatirHtml).join('')
  ).join('');
}
// Eğitmenin ödenmemiş hak edişi: biten dönemler + bitmemiş dönemde sınıfın kapandığı güne kadar verilen dersler
/** @param {string} egId */
export function egitmenAlacak(egId) {
  const r = [],
    bg = bugunTarih(),
    ds = (/** @type {Date} */ x) =>
      x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'),
    say = S.siniflar.filter(s => (s.durum || 'aktif') !== 'pasif').length;
  S.siniflar
    .filter(
      s => (s.egitmenId === egId || s.egitmen2Id === egId) && ((s.durum || 'aktif') !== 'pasif' || egKapaliBorcMu(s))
    )
    .forEach(si => {
      let g;
      try {
        g = egGuncelDonemIndex(si);
      } catch (e) {
        return;
      }
      const son = (si.durum === 'pasif' && si.kapanisTarihi) || bg;
      for (let i = 0; i <= g; i++) {
        if (egOdemeYapildiMi(si.id, i, egId)) continue;
        let d;
        try {
          const a = egDonemAraligi(si, i),
            bit = ds(a.bitis);
          if (bit < EG_ODEME_BASLANGIC) continue;
          const pay = () => sinifDonemPayHesapla(si, i, say);
          d = son < bit ? donemGeliriyle((x, n) => sinifGelirGuneKadar(x, n, son), pay) : pay();
        } catch (e) {
          continue;
        }
        const t = !d
          ? 0
          : d.egitmen && d.egitmen.id === egId
            ? d.asistanOdeme
            : d.egitmen2 && d.egitmen2.id === egId
              ? d.asistan2Odeme
              : 0;
        if (t > 0)
          r.push({
            siId: si.id,
            ad: si.ad,
            idx: i,
            bas: /** @type {PayDagilimi} */ (d).donemAralik.bas,
            bitis: /** @type {PayDagilimi} */ (d).donemAralik.bitis,
            surer: ds(/** @type {PayDagilimi} */ (d).donemAralik.bitis) >= bg,
            tutar: Math.round(t)
          });
      }
    });
  return r;
}
/** @param {Sinif} si @param {number} idx @param {string} son */
function sinifGelirGuneKadar(si, idx, son) {
  // sinifGelirDonemProrated ile aynı, yalnız 'son' gününe kadar verilen dersler
  let top = 0;
  sinifIlgiliOgrenciIdleri(si).forEach(o => {
    const k = (si.kayitlar || []).find(x => x.ogrenciId === o),
      L = odemelerOgSinif(o, si.id);
    if (!(k ? k.tip === 'paket' : L.some(x => x.paketTipi === true))) {
      L.forEach(x => {
        if (x.tarih && x.tarih <= son && egDonemIndex(si, x.tarih) === idx) top += x.tutar || 0;
      });
      return;
    }
    hesaplaOdemeDersTarihleri(o, si.id).forEach(({ od, tarihler, dusum }) => {
      if (dusum) tarihler = tarihler.concat(dusum);
      const n = tarihler.filter(d => d <= son && egDonemIndex(si, d) === idx).length;
      if (n) top += ((od.tutar || 0) * n) / tarihler.length;
    });
  });
  return Math.round(top);
}
let EP = null;
/** @param {string} id */
export async function egitmenPasifAc(id) {
  if (!sahipUyari()) return;
  const e = S.egitmenler.find(x => x.id === id);
  if (!e) return;
  try {
    await giderAyarlariTazele(true);
  } catch (_) {}
  if (!GIDER_AYARLARI_YUKLENDI) {
    showToast(
      L3(
        'Hak ediş bilgisi okunamadı, tekrar deneyin.',
        'Could not read fees, try again.',
        'Не удалось загрузить выплаты, повторите.'
      ),
      'error'
    );
    return;
  }
  const eng = [],
    ek = (/** @type {string} */ a, /** @type {string} */ b) => eng.push([a, b]);
  ham('siniflar')
    .filter((/** @type {Sinif} */ s) => (s.durum || 'aktif') !== 'pasif' && (s.egitmenId === id || s.egitmen2Id === id))
    .forEach((/** @type {Sinif} */ s) => ek(s.ad, L3('Açık Sınıf', 'Open Class', 'Открытая группа')));
  ham('ozelPaketler')
    .filter((/** @type {OzelPaket} */ p) => (p.egitmenIds || []).includes(id) && ozelPaketAktifMi(p))
    .forEach((/** @type {OzelPaket} */ p) => ek(ooAdi(p), L3('Özel Ders Paketi', 'Private Package', 'Пакет')));
  ham('ozelSeanslar')
    .filter(
      (/** @type {OzelSeans} */ s) =>
        s.egitmenId === id &&
        !ozelDersKilitliMi(s) &&
        !ham('ozelPaketler').some(
          (/** @type {OzelPaket} */ p) => p.id === s.paketId && (p.egitmenIds || []).includes(id) && ozelPaketAktifMi(p)
        )
    )
    .forEach(s => ek(kisiAd(seansKisi(s.ogrenciId)), L3('Planlı Ders', 'Planned Lesson', 'Занятие')));
  if (e.basEgitmen && !S.egitmenler.some(x => x.id !== id && x.basEgitmen && x.durum !== 'pasif'))
    ek(L3('Tek baş eğitmen', 'Only head instructor', 'Единственный главный'), '');
  const al = e.basEgitmen || eng.length ? [] : egitmenAlacak(id),
    oz =
      !e.basEgitmen &&
      ozelGelirKalemleri().some(p => {
        const k = ozelKalemKomisyon(p);
        return k && k.egitmen.id === id && k.pay > 0;
      }),
    top = al.reduce((a, x) => a + x.tutar, 0);
  EP = { id, al, oz };
  /** @param {Date} d */
  const fm = d => d.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  const z = simdikiZaman(),
    onc = new Date(z.getFullYear(), z.getMonth() - 1, 1),
    pay = (/** @type {Date} */ d) => (ozelKomisyonAy(ayKey(d.getFullYear(), d.getMonth() + 1))[id] || { pay: 0 }).pay,
    ayAd = (/** @type {Date} */ d) => d.toLocaleDateString(LC(), { month: 'long' });
  document.getElementById('ep-baslik').textContent = e.ad;
  document.getElementById('ep-icerik').innerHTML = eng.length
    ? '<div class="sk-metin">' +
      L3(
        'Şu an pasife alınamaz. Önce sınıfını kapatın ya da başka eğitmene verin, özel ders paketini bitirin:',
        'Cannot be made inactive yet. First close or hand over the class and finish private packages:',
        'Пока нельзя. Сначала закройте или передайте группу и завершите пакеты:'
      ) +
      '</div>' +
      eng
        .map(
          x =>
            '<div class="sk-satir engel"><span>' +
            esc(x[0]) +
            '</span><b style="font-weight:500;color:var(--text3);">' +
            esc(x[1]) +
            '</b></div>'
        )
        .join('')
    : '<div class="sk-metin">' +
      L3(
        'Girişi kapanır, yeni sınıf ve derste seçilemez. Geçmişi ve raporları durur.',
        'Sign-in closes and they cannot be chosen for new classes or lessons. History and reports stay.',
        'Вход закроется, выбрать для новых занятий нельзя. История и отчёты останутся.'
      ) +
      '</div>' +
      (al.length
        ? '<div class="sk-alt">' +
          L3('Alacağı', 'Amount Due', 'К выплате') +
          '</div>' +
          al
            .map(
              x =>
                '<div class="sk-satir"><span>' +
                esc(x.ad) +
                '<br>' +
                fm(x.bas) +
                ' – ' +
                fm(x.bitis) +
                (x.surer ? ' · ' + L3('Bitmemiş Dönem', 'Unfinished Period', 'Незавершённый период') : '') +
                '</span><b>' +
                tl(x.tutar) +
                '</b></div>'
            )
            .join('') +
          '<div class="sk-satir uyari"><span>' +
          L3('Toplam', 'Total', 'Итого') +
          '</span><b>' +
          tl(top) +
          '</b></div>'
        : '') +
      (oz
        ? '<div class="sk-alt">' +
          L3('Özel Ders Payı', 'Private Lesson Share', 'Доля за частные уроки') +
          '</div><div class="sk-satir"><span>' +
          ayAd(onc) +
          '</span><b>' +
          tl(pay(onc)) +
          '</b></div><div class="sk-satir"><span>' +
          ayAd(z) +
          '</span><b>' +
          tl(pay(z)) +
          '</b></div><label class="sk-kutu"><input type="checkbox" id="ep-ozel" onchange="epDugme()">' +
          L3('Özel ders payı ödendi', 'Private lesson share paid', 'Доля за частные уроки выплачена') +
          '</label>'
        : '') +
      '<button class="btn btn-amber" style="width:100%;padding:13px;margin-top:10px;" id="ep-tamam" onclick="egitmenPasifUygula()">' +
      (al.length
        ? L3('Ödendi, Pasife Al', 'Paid, Make Inactive', 'Выплачено, деактивировать')
        : L3('Pasife Al', 'Make Inactive', 'В неактивные')) +
      '</button>';
  epDugme();
  openModal('m-eg-pasif');
}
export function epDugme() {
  const b = document.getElementById('ep-tamam'),
    k = document.getElementById('ep-ozel');
  if (b) {
    b.disabled = !!k && !k.checked;
    b.style.opacity = b.disabled ? '.45' : '';
  }
}
export async function egitmenPasifUygula() {
  if (!EP || !sahipUyari()) return;
  const { id, al } = EP,
    e = S.egitmenler.find(x => x.id === id),
    b = document.getElementById('ep-tamam');
  if (!e || b.disabled) return;
  b.disabled = true;
  setSyncing(true);
  try {
    if (al.length) {
      const od = { ...(GIDER_AYARLARI.egOdemeler || {}) },
        tu = { ...(GIDER_AYARLARI.egOdemeTutarlari || {}) };
      al.forEach(
        (
          /** @type {{ ad: string, bas: Date, bitis: Date, idx: number, siId: string, surer: boolean, tutar: number }} */ x
        ) => {
          const k = egOdemeAnahtar(x.siId, x.idx, id);
          od[k] = Date.now();
          tu[k] = x.tutar;
        }
      );
      await db.collection('ayarlar').doc(giderDocId()).update({ egOdemeler: od, egOdemeTutarlari: tu });
      giderAlanYaz({ egOdemeler: od, egOdemeTutarlari: tu });
    }
    const v = { durum: 'pasif', pasifTarih: bugunTarih() };
    await db.collection('egitmenler').doc(id).update(v);
    alanYaz(e, v);
    try {
      for (const o of (await fsTumBelgeler('portal_oturum')).filter(o => o.egitmenId === id))
        await db.collection('portal_oturum').doc(o.id).delete();
    } catch (_) {}
    gunluk(
      L3('Eğitmen pasife alındı', 'Instructor made inactive', 'Преподаватель деактивирован') + ': ' + e.ad,
      al
        .map(
          (
            /** @type {{ ad: string, bas: Date, bitis: Date, idx: number, siId: string, surer: boolean, tutar: number }} */ x
          ) =>
            x.ad +
            ' · ' +
            (x.idx + 1) +
            '. ' +
            L3('dönem', 'period', 'период') +
            ' · ' +
            tl(x.tutar) +
            ' ' +
            L3('ödendi', 'paid', 'выплачено')
        )
        .concat(
          EP.oz ? [L3('Özel ders payı ödendi', 'Private lesson share paid', 'Доля за частные уроки выплачена')] : []
        )
    );
    closeModal('m-eg-pasif');
    _poll('egitmenler');
    try {
      egBildirimGuncelle();
      ekraniCiz('egitmenler');
      renderAll();
    } catch (_) {}
    toastGoster('✓ ' + L3('Pasife alındı', 'Made inactive', 'Деактивирован'));
  } catch (x) {
    b.disabled = false;
    showToast(L3('Kaydedilemedi, tekrar deneyin', 'Could not save, try again', 'Не сохранено, повторите'), 'error');
  }
  setSyncing(false);
}
/** @param {string} id */
export function egitmenAktifEt(id) {
  const e = S.egitmenler.find(x => x.id === id);
  if (!e || !sahipUyari()) return;
  confirm_(
    L3('Aktife Alınsın mı?', 'Make Active?', 'Активировать?'),
    e.ad,
    async () => {
      try {
        await db.collection('egitmenler').doc(id).update({ durum: 'aktif', pasifTarih: null });
        alanYaz(e, { durum: 'aktif', pasifTarih: null });
        gunluk(L3('Eğitmen aktife alındı', 'Instructor made active', 'Преподаватель активирован') + ': ' + e.ad);
        _poll('egitmenler');
        ekraniCiz('egitmenler');
      } catch (x) {
        showToast(x.message, 'error');
      }
    },
    false,
    L3('Aktife Al', 'Make Active', 'В активные')
  );
}
/** @param {string} id */
export function egitmenSil(id) {
  return egitmenPasifAc(id);
}
