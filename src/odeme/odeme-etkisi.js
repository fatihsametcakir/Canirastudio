import { sarmala } from '../cekirdek/ekler.js';
import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { cakismaTelafiUygula, odemeFormVeri } from './odeme-kaydet.js';
import { manuelKuralEkle } from '../hesap/ogrenci-donemleri.js';
import { onayFarklar } from '../onay/onay-talebi.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';

/* Düzenlenen ödeme kaydedilseydi ders sayısı ne olurdu? (99zd) Yalnızca bellekte dener, veri yazmaz. */
/** @param {Odeme} orijinal */
export function odemeEtki(orijinal, data) {
  if (!orijinal || !data || !data.tarih) return [];
  var d = Object.assign({}, data);
  try {
    cakismaTelafiUygula(orijinal, d);
  } catch (e) {}
  var cift = [[orijinal.ogrenciId, orijinal.sinifId]];
  if (d.ogrenciId !== orijinal.ogrenciId || d.sinifId !== orijinal.sinifId) cift.push([d.ogrenciId, d.sinifId]);
  var oku = function (c) {
    var si = S.siniflar.find(function (x) {
        return x.id === c[1];
      }),
      k =
        si &&
        (si.kayitlar || []).find(function (x) {
          return x.ogrenciId === c[0];
        });
    if (!k || k.tip !== 'paket') return null;
    var h = hesaplaKayit(c[0], c[1]);
    return h ? { v: h.hak > 0 ? h.hak : -(h.borc || 0), bitis: h.hak > 0 ? h.bitisTarih : '' } : null;
  };
  var once = cift.map(oku),
    yedek = S.odemeler,
    sonra;
  try {
    S.odemeler = yedek.map(function (o) {
      return o.id === orijinal.id ? Object.assign({}, o, d) : o;
    });
    sonra = cift.map(oku);
  } finally {
    S.odemeler = yedek;
  }
  return cift
    .map(function (c, i) {
      return once[i] && sonra[i]
        ? {
            ogId: c[0],
            siId: c[1],
            ad:
              cift.length > 1
                ? ((
                    S.ogrenciler.find(function (o) {
                      return o.id === c[0];
                    }) || /** @type {Partial<Ogrenci>} */ ({})
                  ).ad || '?') +
                  ' · ' +
                  ((
                    S.siniflar.find(function (x) {
                      return x.id === c[1];
                    }) || /** @type {Partial<Sinif>} */ ({})
                  ).ad || '?')
                : '',
            once: once[i],
            sonra: sonra[i],
            degisti: once[i].v !== sonra[i].v
          }
        : null;
    })
    .filter(Boolean);
}
// Yeni ödeme kaydedilseydi: {once,sonra,bitis} ya da null (paket kaydı değilse / form eksikse). Yalnız bellekte dener
export function odemeEtkiYeni(data) {
  if (
    !data ||
    !data.tarih ||
    !data.sinifId ||
    !data.ogrenciId ||
    (data.odTip === 'aylik' && !(data.aylar || []).length)
  )
    return null;
  var si = S.siniflar.find(function (x) {
      return x.id === data.sinifId;
    }),
    k =
      si &&
      (si.kayitlar || []).find(function (x) {
        return x.ogrenciId === data.ogrenciId;
      });
  if (!k || k.tip !== 'paket') return null;
  var oku = function () {
      return hesaplaKayit(data.ogrenciId, data.sinifId);
    },
    v = function (h) {
      return h.hak > 0 ? h.hak : -(h.borc || 0);
    },
    yedek = S.odemeler,
    a = oku(),
    b;
  try {
    S.odemeler = yedek.concat([Object.assign(manuelKuralEkle(Object.assign({}, data)), { id: '_dene' })]);
    b = oku();
  } finally {
    S.odemeler = yedek;
  }
  return a && b ? { once: v(a), sonra: v(b), bitis: b.hak > 0 ? b.bitisTarih : '' } : null;
}
export function odEtkiYeniGoster() {
  var el = document.getElementById('od-etki-yeni');
  if (!el) return;
  var html = '',
    eksi = false;
  try {
    var si = document.getElementById('od-sinif').value,
      og = document.getElementById('od-ogrenci').value;
    if (!EDIT_ODEME && si && og) {
      var e = odemeEtkiYeni(odemeFormVeri(si, og, parseFloat(document.getElementById('od-tutar').value) || 0));
      if (e) {
        eksi = e.sonra <= 0;
        html =
          L3('Ders sayısı', 'Lessons', 'Уроков') +
          ': <b>' +
          (e.once < 0 ? '−' + -e.once : e.once) +
          ' → ' +
          (e.sonra < 0 ? '−' + -e.sonra : e.sonra) +
          '</b>' +
          (e.bitis ? ' · ' + bitisKisa(e.bitis) : '');
      }
    }
  } catch (x) {
    html = '';
  }
  var an = html + eksi;
  if (el.__h === an) return;
  el.__h = an;
  el.classList.toggle('eksi', eksi);
  el.innerHTML = html;
  el.style.display = html ? '' : 'none';
}
/** @param {number} v */
export function odEtkiSayi(v) {
  return (v < 0 ? '−' + -v : v) + ' ' + t('ders');
}
export function odEtkiMetin(l) {
  return l
    .filter(function (x) {
      return x.degisti;
    })
    .map(function (x) {
      return (x.ad ? x.ad + ': ' : '') + odEtkiSayi(x.once.v) + ' → ' + odEtkiSayi(x.sonra.v);
    })
    .join('\n');
}
function odEtkiGoster() {
  var el = document.getElementById('od-etki');
  if (!el) return;
  var html = '',
    ayni = false;
  try {
    var o =
        EDIT_ODEME &&
        S.odemeler.find(function (x) {
          return x.id === EDIT_ODEME;
        }),
      si = document.getElementById('od-sinif').value,
      og = document.getElementById('od-ogrenci').value;
    if (o && si && og) {
      var d = odemeFormVeri(si, og, parseFloat(document.getElementById('od-tutar').value) || 0);
      if (d.tarih && onayFarklar(o, d).length) {
        var l = odemeEtki(o, d),
          dg = l.filter(function (x) {
            return x.degisti;
          });
        if (dg.length)
          html =
            '<div class="oe-bas">⚠ ' +
            L3('Ders sayısı değişecek', 'Lesson count will change', 'Число уроков изменится') +
            '</div>' +
            dg
              .map(function (x) {
                return (
                  '<div class="oe-sat">' +
                  (x.ad ? waHtmlEsc(x.ad) + ': ' : '') +
                  '<b>' +
                  odEtkiSayi(x.once.v) +
                  ' → ' +
                  odEtkiSayi(x.sonra.v) +
                  '</b>' +
                  (x.sonra.bitis ? '<div class="oe-alt">' + bitisKisa(x.sonra.bitis) + '</div>' : '') +
                  '</div>'
                );
              })
              .join('');
        else if (l.length && d.tarih !== o.tarih) {
          ayni = true;
          html =
            '<div class="oe-bas">✓ ' +
            L3('Ders sayısı değişmiyor', 'Lesson count stays the same', 'Число уроков не меняется') +
            ': ' +
            odEtkiSayi(l[0].once.v) +
            '</div>' +
            (l[0].sonra.bitis !== l[0].once.bitis && l[0].sonra.bitis
              ? '<div class="oe-alt">' +
                bitisKisa(l[0].once.bitis) +
                ' → ' +
                bitisKisa(l[0].sonra.bitis).replace(/^[^:]*: /, '') +
                '</div>'
              : '');
        }
      }
    }
  } catch (e) {
    html = '';
  }
  if (el.__h === html) return;
  el.__h = html;
  el.className = ayni ? 'ayni' : '';
  el.innerHTML = html;
  el.style.display = html ? '' : 'none';
}

export function baslat() {
  var m = document.getElementById('m-odeme'),
    z = 0;
  if (!m) return;
  var planla = function () {
    clearTimeout(z);
    z = setTimeout(function () {
      odEtkiGoster();
      odEtkiYeniGoster();
    }, 30);
  };
  ['input', 'change', 'click'].forEach(function (o) {
    m.addEventListener(o, planla);
  });
  sarmala(
    'openOdemeModal',
    ac =>
      function () {
        var r = ac.apply(this, arguments);
        odEtkiGoster();
        odEtkiYeniGoster();
        planla();
        return r;
      }
  );
}
