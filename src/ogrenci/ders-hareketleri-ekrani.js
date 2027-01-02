import { ekraniCiz } from '../cekirdek/cizim.js';
import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { dersHareketleri } from '../hesap/ders-hareketleri.js';
import { kiKartAc } from './kayit-islemleri-duzeni.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { ozelHareketHtml, ozelHareketVar } from '../ozel-ders/saat-hareketleri.js';
import { renderPortalIcerik } from '../portal/portal.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { PORTAL_OG_ID, PORTAL_TAB, PORTAL_TOKEN } from '../portal/durum.js';

export let PORTAL_ODE_TAB;

export let DHK = { og: '', si: '', lim: 15 };
/** @param {string} x */
let esc = function (x) {
  return waHtmlEsc(String(x == null ? '' : x));
};
/** @param {number} n */
let isaret = function (n) {
  return n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';
};
/** @param {number} n */
let tl = function (n) {
  return (Number(n) || 0).toLocaleString(LC()) + ' ₺';
};
/** @param {unknown} t */
let gun = function (t) {
  return new Date(t + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
};
/** @param {number} n */
function dersAdet(n) {
  return LANG === 'tr'
    ? n + ' Ders'
    : LANG === 'en'
      ? n + (n === 1 ? ' Lesson' : ' Lessons')
      : n +
        ' ' +
        (n % 10 === 1 && n % 100 !== 11
          ? 'урок'
          : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)
            ? 'урока'
            : 'уроков');
}
/** @param {boolean} portal */
function ad(x, portal) {
  switch (x.tur) {
    case 'odeme':
      return x.hediye === 'hasta'
        ? L3(
            'Hediye Ders · Hastalık (Raporlu)',
            'Gift Lesson · Illness (Report)',
            'Подарочный урок · болезнь (справка)'
          )
        : x.hediye === 'paket'
          ? L3('Hediye Paket', 'Gift Package', 'Подарочный пакет')
          : x.hediye
            ? L3('Hediye Ders', 'Gift Lesson', 'Подарочный урок')
            : x.tutar
              ? L3('Ödeme', 'Payment', 'Оплата') + ' · ' + tl(x.tutar)
              : L3('Ödeme', 'Payment', 'Оплата');
    case 'iade':
      return L3('İade', 'Refund', 'Возврат') + (x.tutar ? ' · −' + tl(x.tutar) : '');
    case 'ders':
      return L3('Ders', 'Lesson', 'Урок');
    case 'telafi':
      return L3('Telafi Dersi', 'Make-up Lesson', 'Отработка');
    case 'dusum':
      return L3('Ders Düşüldü', 'Lessons Deducted', 'Уроки списаны');
    case 'manuel':
      return x.n > 0
        ? L3('Elle Ders Eklendi', 'Lessons Added Manually', 'Уроки добавлены вручную')
        : L3('Elle Ders Düşüldü', 'Lessons Removed Manually', 'Уроки списаны вручную');
    case 'manuelEski':
      return x.n > 0
        ? L3('Elle Eklenen Ders', 'Manually Added Lessons', 'Уроки, добавленные вручную')
        : L3('Elle Düşülen Ders', 'Manually Removed Lessons', 'Уроки, списанные вручную');
    case 'sifir':
      return L3('Pasife Alındı · Haklar Sıfırlandı', 'Made Inactive · Lessons Reset', 'Неактивен · уроки обнулены');
    case 'tatil':
      return L3('Tatil', 'Holiday', 'Выходной') + (x.ad ? ' · ' + x.ad : '');
    case 'iptal':
      return L3('Ders İptal', 'Lesson Cancelled', 'Урок отменён');
    case 'bosluk':
      return (
        L3('Paketsiz Geçen Ders', 'Lessons Without A Package', 'Уроки без пакета') +
        (x.adet > 1 ? ' · ' + dersAdet(x.adet) : '')
      );
    case 'dondur':
      return L3('Donduruldu', 'Frozen', 'Заморожен');
    case 'coz':
      return L3('Dondurma Çözüldü', 'Unfrozen', 'Разморожен');
    case 'pasif':
      return L3('Pasife Alındı', 'Made Inactive', 'Переведён в неактивные');
    case 'aktif':
      return L3('Aktife Alındı', 'Made Active', 'Снова активен');
    case 'devreden':
      return L3('Devreden Bakiye', 'Opening Balance', 'Входящий остаток');
  }
  return '';
}
/** @param {boolean} portal */
function alt(x, portal) {
  var h = [],
    p = function (m, s) {
      h.push('<span class="dhk-hap' + (s ? ' ' + s : '') + '">' + esc(m) + '</span>');
    };
  if (x.y === 'geldi') p(L3('Geldi', 'Attended', 'Был(а)'), 'i');
  else if (x.y === 'gelmedi') p(L3('Gelmedi', 'Absent', 'Не был(а)'), 'k');
  else if (x.y) p(L3('Belirsiz', 'Unknown', 'Неясно'));
  if ((x.tur === 'ders' || x.tur === 'telafi') && x.b < 0) p(L3('Ödeme Yok', 'Not Paid', 'Без оплаты'), 'k');
  if (x.ayni) p(L3('Aynı Gün İki Paket', 'Two Packages Same Day', 'Два пакета в один день'));
  if (x.tas) p(L3('Sınıf Değişikliği', 'Class Change', 'Смена группы'));
  if (x.tur === 'odeme' && x.n === 0)
    p(L3('Aynı Dönemin Ödemesi', 'Payment For The Same Period', 'Оплата того же периода'));
  if (x.tur === 'bosluk')
    h.push(
      '<span>' +
        esc(
          (x.t0 !== x.t ? gun(x.t0) + ' – ' + gun(x.t) + ' · ' : '') +
            L3('hakka sayılmadı', 'not counted', 'не засчитано')
        ) +
        '</span>'
    );
  if (x.tur === 'manuelEski' || x.tur === 'devreden')
    h.push('<span>' + L3('Tarihi kayıtlı değil', 'Date not recorded', 'Дата не записана') + '</span>');
  if (x.neden && !portal) h.push('<span style="overflow-wrap:anywhere;">' + esc(x.neden) + '</span>');
  return h.length ? '<div class="dhk-alt">' + h.join(' ') + '</div>' : '';
}
// Öğrencinin sınıfları: kayıtlı olduğu + (yönetimde) daha önce ödemesi olan eski sınıfları
/** @param {string} ogId @param {boolean} portal */
function siniflar(ogId, portal) {
  var L = S.siniflar
    .filter(function (s) {
      return (s.kayitlar || []).some(function (k) {
        return k.ogrenciId === ogId;
      });
    })
    .map(function (s) {
      return { id: s.id, ad: s.ad };
    });
  if (!portal)
    S.siniflar.forEach(function (s) {
      if (
        !L.some(function (x) {
          return x.id === s.id;
        }) &&
        S.odemeler.some(function (o) {
          return o.sinifId === s.id && o.ogrenciId === ogId;
        })
      )
        L.push({ id: s.id, ad: s.ad + ' · ' + L3('Eski Sınıf', 'Former Class', 'Бывшая группа') });
    });
  if (ozelHareketVar(ogId)) L.push({ id: '__ozel', ad: t('ozel_dersler') });
  return L;
}
/** @param {string} ogId @param {boolean} portal @param {any} [tekSi] @param {string} [kapsam] */
export function dersHareketHtml(ogId, portal, tekSi, kapsam) {
  // tekSi: yalnız bu sınıf (Kayıt İşlemleri; sınıf ve bakiye zaten üstte yazar)
  var L = siniflar(ogId, portal);
  if (kapsam) L = L.filter(x => (x.id === '__ozel') === (kapsam === 'ozel'));
  if (tekSi)
    L = L.filter(function (x) {
      return x.id === tekSi;
    });
  if (DHK.og !== ogId) {
    DHK.og = ogId;
    DHK.si = '';
    DHK.lim = 15;
  }
  if (!L.length)
    return (
      '<div class="empty" style="padding:24px 0;"><div class="empty-text">' +
      (kapsam === 'ozel' ? L3('Hareket yok', 'No activity', 'Нет операций') : t('henuz_sinif_kaydi_yok')) +
      '</div></div>'
    );
  if (
    !L.some(function (x) {
      return x.id === DHK.si;
    })
  )
    DHK.si = L[0].id;
  var sec = /** @type {any} */ (
      L.find(function (x) {
        return x.id === DHK.si;
      })
    ),
    H =
      portal && PORTAL_TOKEN
        ? (S._portalHareket || {})[DHK.si]
        : DHK.si === '__ozel'
          ? null
          : dersHareketleri(ogId, DHK.si),
    html = '';
  if (L.length > 1)
    html +=
      '<select class="tema-sel dhk-sec" onchange="dersHareketSinif(this.value)">' +
      L.map(function (x) {
        return (
          '<option value="' + esc(x.id) + '"' + (x.id === DHK.si ? ' selected' : '') + '>' + esc(x.ad) + '</option>'
        );
      }).join('') +
      '</select>';
  if (DHK.si === '__ozel') return html + ozelHareketHtml(ogId, null, DHK.lim, 'dersHareketDaha()', portal);
  if (!H)
    return (
      html +
      '<div class="empty" style="padding:24px 0;"><div class="empty-text">' +
      L3('Hareket yok', 'No activity', 'Нет операций') +
      '</div></div>'
    );
  var b = H.bakiye;
  if (!tekSi)
    html +=
      '<div class="dhk-ozet"><div style="min-width:0;flex:1;"><div class="dhk-sinif">' +
      esc(sec.ad) +
      '</div><div class="dhk-bitis">' +
      (H.tek
        ? L3('Tek Ders', 'Single Lesson', 'Разовый урок')
        : H.bitis
          ? esc(bitisKisa(H.bitis))
          : L3('Ders Bakiyesi', 'Lesson Balance', 'Баланс уроков')) +
      '</div></div>' +
      (H.tek
        ? ''
        : '<div class="dhk-son ' +
          (b > 0 ? 'arti' : b < 0 ? 'eksi' : '') +
          '">' +
          (b < 0 ? '−' + dersAdet(-b) : dersAdet(b)) +
          '</div>') +
      '</div>';
  if (H.tek)
    html +=
      '<div class="dhk-not">' +
      L3(
        'Tek ders kaydında ders bakiyesi tutulmaz; ödemeler listelenir.',
        'No lesson balance is kept for single lessons; payments are listed.',
        'Для разовых уроков баланс не ведётся; показаны оплаты.'
      ) +
      '</div>';
  if (!H.satirlar.length)
    return (
      html +
      '<div class="empty" style="padding:24px 0;"><div class="empty-text">' +
      L3('Hareket yok', 'No activity', 'Нет операций') +
      '</div></div>'
    );
  var R = H.satirlar.slice().reverse(),
    ay = '';
  html += R.slice(0, DHK.lim)
    .map(function (x) {
      var bas = '',
        a = x.t.slice(0, 7);
      if (a !== ay) {
        ay = a;
        if (a)
          bas =
            '<div class="dhk-ay">' +
            new Date(x.t + 'T00:00:00').toLocaleDateString(LC(), { month: 'long', year: 'numeric' }) +
            '</div>';
      }
      return (
        bas +
        '<div class="dhk-satir' +
        (x.n ? '' : ' sifir') +
        '" data-tur="' +
        x.tur +
        '"><div class="dhk-gun">' +
        (x.t ? +x.t.slice(8) : '·') +
        '</div><div class="dhk-orta"><div class="dhk-ad">' +
        esc(ad(x, portal)) +
        '</div>' +
        alt(x, portal) +
        '</div>' +
        '<div class="dhk-sag">' +
        (x.n == null
          ? ''
          : '<div class="dhk-n ' +
            (x.n > 0 ? 'arti' : x.n < 0 ? 'eksi' : '') +
            '">' +
            isaret(x.n) +
            '</div><div class="dhk-b">' +
            L3('Bakiye', 'Balance', 'Остаток') +
            ' ' +
            (x.b < 0 ? '−' + -x.b : x.b) +
            '</div>') +
        '</div></div>'
      );
    })
    .join('');
  if (R.length > DHK.lim)
    html +=
      '<button class="btn btn-sm" style="width:100%;margin-top:4px;" onclick="dersHareketDaha()">' +
      L3('Daha Fazla Göster', 'Show More', 'Показать ещё') +
      ' (' +
      (R.length - DHK.lim) +
      ')</button>';
  return html;
}
let ki = null; // Kayıt İşlemleri penceresinde açık olan kart
function kiCiz() {
  document.getElementById('ki-hareket').innerHTML = dersHareketHtml(ki[0], false, ki[1]);
}
/** @param {string} ogId @param {string} siId @param {HTMLElement} b */
export function kiHareketAc(b, ogId, siId) {
  if (!b.closest('.ki-kart').classList.contains('acik')) {
    ki = [ogId, siId];
    DHK = { og: ogId, si: siId, lim: 15 };
    kiCiz();
  }
  kiKartAc(b);
}
function ciz() {
  var g = document.querySelector('#m-kayit-islem.open .ki-kart.acik #ki-hareket');
  if (g && ki && !document.querySelector('#m-og-detay.open')) kiCiz();
  else if (document.getElementById('portal-screen').style.display === 'flex' && PORTAL_OG_ID) renderPortalIcerik();
  else ekraniCiz('ogrenci-detayi');
}
/** @param {string} v */
export function dersHareketSinif(v) {
  DHK.si = v;
  DHK.lim = 15;
  ciz();
}
export function dersHareketDaha() {
  DHK.lim += 20;
  ciz();
}
/** @param {string} x */
export function portalOdeSec(x) {
  PORTAL_ODE_TAB = x;
  DHK.lim = 15;
  renderPortalIcerik();
}

/** Öğrenci detayı açılınca sınıf seçici yeni öğrenciye göre kurulur */
export function hareketSecimiSifirla() {
  DHK.og = '';
}

export function baslat() {
  // Portal: Ödemeler sekmesinde iki bölüm (Ödemeler | Ders Hareketleri)
  PORTAL_ODE_TAB = 'odemeler';
  sarmala(
    'renderPortalOdemeler',
    (/** @type {Function} */ _r) =>
      async function (/** @type {HTMLElement} */ el, /** @type {Ogrenci} */ og) {
        var var_ = !PORTAL_TOKEN || !!S._portalHareket || !!S._portalOzel; // sunucu göndermiyorsa sekme çıkmaz
        var ust = var_
          ? '<div class="detay-tab-row" style="margin-bottom:8px;">' +
            [
              ['odemeler', t('nav_odemeler')],
              ['hareket', L3('Ders Hareketleri', 'Lesson Activity', 'Движение уроков')]
            ]
              .map(function (x) {
                return (
                  '<div class="detay-tab' +
                  (PORTAL_ODE_TAB === x[0] ? ' active' : '') +
                  '" onclick="portalOdeSec(\'' +
                  x[0] +
                  '\')">' +
                  x[1] +
                  '</div>'
                );
              })
              .join('') +
            '</div>'
          : '';
        if (var_ && PORTAL_ODE_TAB === 'hareket') {
          el.innerHTML = ust + '<div class="portal-card dhk-kart">' + dersHareketHtml(og.id, true) + '</div>';
          return;
        }
        var k = document.createElement('div');
        await _r.call(this, k, og);
        if (PORTAL_TAB === 'odemeler' && !(var_ && PORTAL_ODE_TAB === 'hareket')) el.innerHTML = ust + k.innerHTML; // bu arada başka bölüme geçildiyse üzerine yazma
      }
  );
}
