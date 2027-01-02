import { PAGE, S, S_RAW } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { ayHesapla } from '../hesap/ay-hesabi.js';
import { ONAY_ISLEM } from '../onay/onay-islemleri.js';
import { onayIste } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { topbarBaslikSigdir } from '../ortak/gezinme.js';
import { confirm_ } from '../ortak/pencere.js';
import { ata_openSinifModal, openSinifModal } from './sinif-formu.js';
import { seviyeAd, seviyeListe } from './sinif-seviyesi.js';
import { ekraniCiz, renderAll } from '../cekirdek/cizim.js';
import { adSatirHtml, adSatirSonuDuzenle } from '../ortak/ad-satiri.js';
import { listeFarklari } from '../ortak/liste-farklari.js';
import { onayAciklama, onayBaslik } from '../onay/onay-durumu.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';
import { ata_ozelStudyoYukle, ozelStudyoYukle } from '../sube/studyo-verisi.js';

/* Dans türleri (99xzd) */
let DANS_LISTE = null;
let DANS_VARSAYILAN = [{ id: 'bachata', ad: 'Bachata' }];
let DANS_SOZ = {
  bachata: ['Bachata', 'Бачата'],
  salsa: ['Salsa', 'Сальса'],
  reggaeton: ['Reggaeton', 'Реггетон'],
  oryantal: ['Belly Dance', 'Восточные танцы'],
  'hip hop': ['Hip Hop', 'Хип-хоп'],
  kizomba: ['Kizomba', 'Кизомба'],
  zouk: ['Zouk', 'Зук'],
  tango: ['Tango', 'Танго'],
  vals: ['Waltz', 'Вальс'],
  flamenko: ['Flamenco', 'Фламенко'],
  bale: ['Ballet', 'Балет'],
  'modern dans': ['Modern Dance', 'Современный танец'],
  latin: ['Latin', 'Латина'],
  merengue: ['Merengue', 'Меренге'],
  swing: ['Swing', 'Свинг'],
  jazz: ['Jazz', 'Джаз'],
  'çağdaş dans': ['Contemporary Dance', 'Современный танец'],
  'halk oyunları': ['Folk Dance', 'Народные танцы'],
  dancehall: ['Dancehall', 'Дэнсхолл'],
  afro: ['Afro', 'Афро']
};
export function dansListe() {
  return DANS_LISTE && DANS_LISTE.length ? DANS_LISTE : DANS_VARSAYILAN;
}
/** @param {Sinif} si */
export function dansTuruId(si) {
  return (si && si.dansTuru) || 'bachata';
}
/** @param {string} id */
export function dansAd(id) {
  var x = dansListe().find(function (y) {
    return String(y.id) === String(id);
  });
  return x ? x.ad : String(id) === 'bachata' ? 'Bachata' : '—';
}
/** @param {string} ad */
export function dansAdCevir(ad) {
  if (!ad || typeof LANG === 'undefined' || LANG === 'tr') return ad || '';
  var k = String(ad).toLocaleLowerCase('tr-TR').trim(),
    s = DANS_SOZ[k];
  return s ? (LANG === 'ru' ? s[1] : s[0]) : ad;
}
/** @param {string} s */
function dansEsc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}
async function dansYukle() {
  try {
    var d = await db.collection('ayarlar').doc('danslar').get();
    DANS_LISTE =
      d.exists && Array.isArray(d.data().liste)
        ? d.data().liste.filter(function (x) {
            return x && x.id && x.ad;
          })
        : null;
    try {
      renderAll();
    } catch (e) {}
  } catch (e) {
    console.warn('Dans türleri yüklenemedi', e);
  }
}
/* Parametreler kartı */
export let DANS_TASLAK = [];
export function dansTaslakYukle() {
  DANS_TASLAK = dansListe().map(function (/** @type {{ ad: string, id: string }} */ x) {
    return { id: x.id, ad: x.ad };
  });
}
export function dansCiz() {
  var el = document.getElementById('dans-liste');
  if (!el) return;
  el.innerHTML = DANS_TASLAK.map(function (x, i) {
    return adSatirHtml(x.ad, 'DANS_TASLAK', i, 'dansSil', L3('Dans türü adı', 'Dance type name', 'Название танца'));
  }).join('');
}
export function dansEkle() {
  DANS_TASLAK.push({ id: 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), ad: '' });
  dansCiz();
  adSatirSonuDuzenle('dans-liste');
}
export function dansSil(i) {
  var x = DANS_TASLAK[i];
  if (!x) return;
  if (DANS_TASLAK.length <= 1) {
    showToast(
      L3(
        'En az bir dans türü olmalı.',
        'At least one dance type is required.',
        'Должен остаться хотя бы один тип танца.'
      ),
      'error'
    );
    return;
  }
  var ham = typeof S_RAW !== 'undefined' && S_RAW.siniflar ? S_RAW.siniflar : S.siniflar;
  var n = ham.filter(function (si) {
    return dansTuruId(si) === String(x.id);
  }).length;
  if (n) {
    showToast(
      L3(
        'Bu dans türünde ' + n + ' sınıf var, silinemez. Adı değiştirebilirsin.',
        'This dance type has ' + n + ' class(es) and cannot be deleted. You can rename it.',
        'В этом типе танца ' + n + ' класс(ов), удалить нельзя. Можно переименовать.'
      ),
      'error'
    );
    return;
  }
  DANS_TASLAK.splice(i, 1);
  dansCiz();
}
export async function dansKaydet() {
  var liste = DANS_TASLAK.map(function (x) {
    return { id: String(x.id), ad: (x.ad || '').trim() };
  }).filter(function (x) {
    return x.ad;
  });
  if (!liste.length) {
    showToast(
      L3(
        'En az bir dans türü adı gerekli.',
        'At least one dance type name is required.',
        'Нужно название хотя бы одного типа танца.'
      ),
      'error'
    );
    return;
  }
  if (
    new Set(
      liste.map(function (x) {
        return x.ad.toLocaleLowerCase('tr-TR');
      })
    ).size !== liste.length
  ) {
    showToast(
      L3(
        'Aynı isimde iki dans türü olamaz.',
        'Two dance types cannot have the same name.',
        'Два типа танца не могут называться одинаково.'
      ),
      'error'
    );
    return;
  }
  var farklar = listeFarklari(dansListe(), liste, L3('Dans türü', 'Dance type', 'Тип танца'));
  if (!farklar.length) {
    showToast(t('onay_degisiklik_yok'), 'error');
    return;
  }
  confirm_(onayBaslik('dans_ayar'), onayAciklama('dans_ayar'), function () {
    return onayIste(
      'dans_ayar',
      'danslar',
      L3('Dans türü değişikliği talebi', 'Dance type change request', 'Запрос на изменение типов танца'),
      [],
      farklar,
      { liste: liste }
    );
  });
}
/* Sınıflar süzgeci */
export let SINIF_DANS_FILTRE = 'hepsi';
/** @param {string} g */
function setSinifDansFiltre(g) {
  SINIF_DANS_FILTRE = g;
  ekraniCiz('siniflar');
}
export function dansFiltreGoster() {
  var set = {};
  S.siniflar.forEach(function (x) {
    if ((x.durum || 'aktif') !== 'pasif') set[dansTuruId(x)] = 1;
  });
  return Object.keys(set).length > 1;
}
/** @param {HTMLElement} wrap */
export function DANS_SATIR(wrap) {
  if (!dansFiltreGoster()) return;
  var r = document.createElement('div');
  r.className = 'sg-r1';
  var ds = document.createElement('select');
  ds.className = 'tema-sel';
  ds.setAttribute('aria-label', L3('Dans türü', 'Dance type', 'Тип танца'));
  ds.style.cssText = 'flex:1 1 0;min-width:0;';
  var kul = {};
  S.siniflar.forEach(function (x) {
    if ((x.durum || 'aktif') !== 'pasif') kul[dansTuruId(x)] = 1;
  });
  ds.innerHTML =
    '<option value="hepsi">' +
    L3('Tüm dans türleri', 'All dance types', 'Все типы танца') +
    '</option>' +
    dansListe()
      .filter(function (d) {
        return kul[d.id];
      })
      .map(function (d) {
        return (
          '<option value="' +
          dansEsc(d.id) +
          '"' +
          (SINIF_DANS_FILTRE === d.id ? ' selected' : '') +
          '>' +
          dansEsc(dansAdCevir(d.ad)) +
          '</option>'
        );
      })
      .join('');
  ds.value = SINIF_DANS_FILTRE;
  if (SINIF_DANS_FILTRE !== 'hepsi') ds.classList.add('og-durum-act');
  ds.onchange = function () {
    setSinifDansFiltre(this.value);
  };
  r.appendChild(ds);
  wrap.appendChild(r);
}
/* Rapor: Dans Türüne Göre Gelir */
let DG_AY = null;
/** @param {number} n */
function dgPara(n) {
  var v = Math.round(n || 0);
  return (v < 0 ? '−' : '') + Math.abs(v).toLocaleString(LC()) + ' ₺';
}
export function openDansGelir() {
  if (!DG_AY) {
    var d = simdikiZaman();
    DG_AY = ayKey(d.getFullYear(), d.getMonth() + 1);
  }
  openRaporSayfa('dans-gelir', 'aylik_gelir_trendi', renderDansGelir);
  var e = document.getElementById('topbarPageTitle');
  if (e) {
    e.textContent = L3('Dans Türüne Göre Gelir', 'Income by Dance Type', 'Доход по типам танца');
    try {
      topbarBaslikSigdir();
    } catch (x) {}
  }
}
/** @param {number} d */
export function dgAyGit(d) {
  var p = DG_AY.split('-').map(Number);
  var n = new Date(p[0], p[1] - 1 + d, 1);
  DG_AY = ayKey(n.getFullYear(), n.getMonth() + 1);
  renderDansGelir();
}
function renderDansGelir() {
  var el = document.getElementById('dans-gelir-content');
  if (!el) return;
  var ay = DG_AY,
    p = ay.split('-').map(Number);
  var etiket = new Date(p[0], p[1] - 1, 1).toLocaleDateString(LC(), { month: 'long', year: 'numeric' });
  var nav =
    '<div class="ts-nav"><button onclick="dgAyGit(-1)" aria-label="‹">‹</button><div class="ts-ay">' +
    etiket +
    '</div><button onclick="dgAyGit(1)" aria-label="›">›</button></div>';
  var h;
  try {
    h = ayHesapla(ay);
  } catch (e) {
    el.innerHTML =
      nav +
      '<div class="ts-pay" style="text-align:center;padding:14px;">' +
      L3('Hesaplanamadı.', 'Could not be calculated.', 'Не удалось рассчитать.') +
      '</div>';
    return;
  }
  var grup = {};
  dansListe().forEach(function (/** @type {{ ad: string, id: string }} */ d) {
    grup[d.id] = { ad: d.ad, gelir: 0, aktif: 0, sinifler: [] };
  });
  S.siniflar.forEach(function (si) {
    var id = dansTuruId(si);
    if (!grup[id]) grup[id] = { ad: dansAd(id), gelir: 0, aktif: 0, sinifler: [] };
    if ((si.durum || 'aktif') !== 'pasif') grup[id].aktif++;
  });
  h.siniflar.forEach(function (d) {
    var id = dansTuruId(d.si);
    if (!grup[id]) grup[id] = { ad: dansAd(id), gelir: 0, aktif: 0, sinifler: [] };
    grup[id].gelir += d.sinifGelir || 0;
    if ((d.sinifGelir || 0) > 0) grup[id].sinifler.push({ ad: d.si.ad, gelir: d.sinifGelir });
  });
  var satir = Object.keys(grup)
    .map(function (k) {
      return grup[k];
    })
    .filter(function (g) {
      return g.gelir > 0 || g.aktif > 0;
    })
    .sort(function (a, b) {
      return b.gelir - a.gelir;
    });
  var toplam = h.toplamGelir || 0;
  /** @param {number | SayiYaziOlabilir} v */
  var pay = function (v) {
    return toplam > 0 ? Math.max(0, Math.round((v / toplam) * 100)) : 0;
  };
  var T =
    '<div class="ts-toplam"><div class="ts-baslik">' +
    L3('Toplam Gelir', 'Total Income', 'Общий доход') +
    '</div><div class="ts-satir"><span>' +
    L3('Gelir', 'Income', 'Доход') +
    '</span><b>' +
    dgPara(toplam) +
    '</b></div></div>';
  /** @param {string} ad @param {number} gelir @param {string} [altSatirlar] @param {string} [ek] */
  var blok = function (ad, gelir, altSatirlar, ek) {
    return (
      '<div class="ts-sube"><div class="ts-sube-ad">' +
      dansEsc(ad) +
      '</div><div class="ts-satir"><span>' +
      L3('Gelir', 'Income', 'Доход') +
      '</span><b>' +
      dgPara(gelir) +
      '</b></div>' +
      (ek || '') +
      (altSatirlar || '') +
      '<div class="ts-cubuk"><i style="width:' +
      pay(gelir) +
      '%"></i></div><div class="ts-pay">' +
      L3('Toplam gelirin', 'Share of total income', 'Доля общего дохода') +
      ': %' +
      pay(gelir) +
      '</div></div>'
    );
  };
  var gh = satir
    .map(function (g) {
      var alt = g.sinifler
        .sort(function (a, b) {
          return b.gelir - a.gelir;
        })
        .map(function (/** @type {{ ad: string, gelir: number }} */ s) {
          return (
            '<div class="ts-satir" style="font-size:12px;"><span style="overflow:hidden;text-overflow:ellipsis;">' +
            dansEsc(s.ad) +
            '</span><b>' +
            dgPara(s.gelir) +
            '</b></div>'
          );
        })
        .join('');
      var say =
        '<div class="ts-satir"><span>' +
        L3('Aktif sınıf', 'Active classes', 'Активных классов') +
        '</span><b>' +
        g.aktif +
        '</b></div>';
      return blok(dansAdCevir(g.ad), g.gelir, alt, say);
    })
    .join('');
  var diger = '';
  if ((h.ozelGelir || 0) > 0) diger += blok(L3('Özel Dersler', 'Private Lessons', 'Частные уроки'), h.ozelGelir);
  if ((h.ekGelirToplam || 0) > 0) diger += blok(L3('Ek Gelirler', 'Other Income', 'Прочие доходы'), h.ekGelirToplam);
  el.innerHTML = nav + T + (gh || '') + diger;
}

// Başka modüllerden değiştirilebilen değerler
/** @param {string} v */
export function ata_SINIF_DANS_FILTRE(v) {
  return (SINIF_DANS_FILTRE = v);
}

export function baslat() {
  (function () {
    var o = /** @type {any} */ (ozelStudyoYukle);
    if (typeof o !== 'function' || o.__dans) return;
    var w = function () {
      try {
        dansYukle();
      } catch (e) {}
      return o.apply(this, arguments);
    };
    w.__dans = 1;
    ata_ozelStudyoYukle(w);
  })();
  ONAY_ISLEM.dans_ayar = async function (a, /** @type {unknown} */ ek) {
    await db.collection('ayarlar').doc('danslar').set({ liste: a.liste });
    DANS_LISTE = a.liste;
    try {
      if (PAGE === 'egitmen-panel') {
        dansTaslakYukle();
        dansCiz();
      }
    } catch (e) {}
    try {
      renderAll();
    } catch (e) {}
  };
  /* Sınıf formu: üstte zorunlu Dans Türü */
  (function () {
    var o = /** @type {any} */ (openSinifModal);
    if (typeof o !== 'function' || o.__dans) return;
    /** @param {string} [id] */
    var w = function (id) {
      var r = o.apply(this, arguments);
      try {
        var sel = document.getElementById('si-dans');
        sel.innerHTML =
          '<option value="">' +
          t('secin') +
          '</option>' +
          dansListe()
            .map(function (/** @type {{ ad: string, id: string }} */ d) {
              return '<option value="' + dansEsc(d.id) + '">' + dansEsc(dansAdCevir(d.ad)) + '</option>';
            })
            .join('');
        var sv = document.getElementById('si-seviye'),
          svs = id
            ? S.siniflar.find(function (s) {
                return s.id === id;
              })
            : null;
        sv.innerHTML =
          '<option value="">' +
          t('secin') +
          '</option>' +
          seviyeListe()
            .map(function (a) {
              return '<option value="' + a[0] + '">' + a[1] + '</option>';
            })
            .join('');
        sv.value = svs && seviyeAd(svs.seviye) ? svs.seviye : '';
        if (id) {
          var si = S.siniflar.find(function (s) {
            return s.id === id;
          });
          sel.value = si ? dansTuruId(si) : '';
        } else sel.value = dansListe().length === 1 ? dansListe()[0].id : '';
      } catch (e) {}
      return r;
    };
    w.__dans = 1;
    ata_openSinifModal(w);
  })();
}
