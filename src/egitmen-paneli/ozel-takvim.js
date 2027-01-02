import { egBugun, egKalan, egOgAdi, egSaatYaz } from './ozel-dersler.js';
import { egRender } from './panel.js';
import { sarmala } from '../cekirdek/ekler.js';
import { guvenliDeger } from '../cekirdek/guvenli-metin.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { egEsc } from '../ortak/metin.js';
import { EG, EG_DUZENLE, ata_EG_DUZENLE } from './durum.js';
import { egApi, egVeriTazele } from './sunucu.js';

export let egDersUyari;
let B = 9,
  S = 22,
  SLOT; // 09:00 - 22:00, yarım saatlik
let HAFTA = null;
/** @param {string} x */
function esc(x) {
  return egEsc(x);
}
/** @param {Date} d */
function yaz(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
/** @param {string} t */
function pzt(t) {
  var d = new Date(t + 'T00:00:00');
  var g = d.getDay();
  d.setDate(d.getDate() + (g === 0 ? -6 : 1 - g));
  return d;
}
/** @param {string | undefined} s */
function dk(s) {
  var m = /^(\d{1,2}):(\d{2})/.exec(s || '');
  return m ? +m[1] * 60 + +m[2] : null;
}
/** @param {string} s */
function slot(s) {
  var m = dk(s);
  return m == null ? null : Math.round((m - B * 60) / 30);
}
/** @param {number} x */
function sureSlot(x) {
  return Math.max(1, Math.round((x || 1) / 0.5));
}
function std() {
  return EG.studyolar && EG.studyolar.length
    ? EG.studyolar
    : [
        { id: '1', ad: 'Stüdyo 1', grup: '' },
        { id: '2', ad: 'Stüdyo 2', grup: '' },
        { id: '3', ad: 'Stüdyo 3', grup: '' }
      ];
}
/** @param {string} id */
function stdAd(id) {
  var x = std().find(function (/** @type {{ ad: string, grup: string, id: string }} */ y) {
    return String(y.id) === String(id);
  });
  return x ? x.ad : 'Stüdyo ' + id;
}
/** @param {string} id */
function stdKisa(id) {
  var ad = stdAd(id),
    m = /^Stüdyo\s*(\d+)$/i.exec(ad),
    b = /^b/.test(String(id));
  return m ? (b ? 'B' : 'S') + m[1] : ad.replace(/\s+/g, '').slice(0, 3);
}
/** @param {number | string} sec */
function stdSecenek(sec) {
  var g = {};
  std().forEach(function (/** @type {{ ad: string, grup: string, id: string }} */ x) {
    (g[x.grup || ''] = g[x.grup || ''] || []).push(x);
  });
  return (
    '<option value="">' +
    esc(L3('Seçin', 'Select', 'Выберите')) +
    '</option>' +
    Object.keys(g)
      .map(function (k) {
        var etiket = k
          ? k + ' ' + L3('Stüdyoları', 'Studios', 'Студии')
          : L3('Özel Ders Stüdyoları', 'Private Lesson Studios', 'Студии частных уроков');
        return (
          '<optgroup label="' +
          esc(etiket) +
          '">' +
          g[k]
            .map(function (/** @type {{ ad: string, grup: string, id: string }} */ x) {
              return (
                '<option value="' +
                esc(x.id) +
                '"' +
                (String(sec) === String(x.id) ? ' selected' : '') +
                '>' +
                esc(x.ad) +
                '</option>'
              );
            })
            .join('') +
          '</optgroup>'
        );
      })
      .join('')
  );
}
/** @param {string} id */
function ilkAd(id) {
  var o = (EG.ozelOgrenciler || []).find(function (x) {
    return x.id === id;
  });
  return o ? esc(o.ad || '') : '—';
}
/* ── Takvim ── */
/** @param {number} n */
export function egOtHafta(n) {
  HAFTA = new Date(HAFTA.getTime() + n * 7 * 86400000);
  egRender();
}
export function egOtTakvimHtml() {
  var bug = egBugun();
  if (!HAFTA) HAFTA = pzt(bug);
  var gunler = [];
  for (var i = 0; i < 7; i++) gunler.push(new Date(HAFTA.getTime() + i * 86400000));
  var gunAd = L3(
    ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
  );
  /** @param {Date} d */
  var ay = function (d) {
    return d.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  };
  var h =
    '<div class="egot-nav"><button class="btn btn-ghost egot-ok" onclick="egOtHafta(-1)" aria-label="‹">‹</button><div class="egot-etiket tek-satir-sigdir">' +
    esc(ay(gunler[0]) + ' – ' + ay(gunler[6])) +
    '</div><button class="btn btn-ghost egot-ok" onclick="egOtHafta(1)" aria-label="›">›</button></div>';
  var g = '<div class="egot-gh" style="grid-column:1;grid-row:1"></div>';
  gunler.forEach(function (d, i) {
    var t = yaz(d);
    g +=
      '<div class="egot-gh' +
      (t === bug ? ' bugun' : '') +
      '" style="grid-column:' +
      (i + 2) +
      ';grid-row:1">' +
      gunAd[d.getDay()] +
      '<b>' +
      d.getDate() +
      '</b></div>';
  });
  for (var s = B; s < S; s++)
    g +=
      '<div class="egot-sl" style="grid-column:1;grid-row:' +
      ((s - B) * 2 + 2) +
      ' / span 2">' +
      String(s).padStart(2, '0') +
      '</div>';
  for (var k = 0; k < SLOT; k++) {
    var m = B * 60 + k * 30,
      ss = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    gunler.forEach(function (d, i) {
      var t = yaz(d);
      g +=
        '<div class="egot-h' +
        (k % 2 === 0 ? ' cizgi' : '') +
        (t < bug ? ' gecmis' : '') +
        (t === bug ? ' bugun' : '') +
        '" style="grid-column:' +
        (i + 2) +
        ';grid-row:' +
        (k + 2) +
        '"' +
        (t < bug ? '' : ' onclick="egDersForm(null,\'' + t + "','" + ss + '\')"') +
        '></div>';
    });
  }
  gunler.forEach(function (d, i) {
    var t = yaz(d);
    var benim = (EG.seanslar || [])
      .filter(function (x) {
        return x.tarih === t && slot(x.saat) != null;
      })
      .map(function (x) {
        return { k: 'benim', x: x };
      });
    var dolu = (EG.doluSeanslar || [])
      .filter(function (/** @type {DoluSaat} */ x) {
        return x.tarih === t && slot(x.saat) != null;
      })
      .map(function (/** @type {DoluSaat} */ x) {
        return { k: 'dolu', x: x };
      });
    benim.concat(dolu).forEach(function (o) {
      var b = /** @type {number} */ (slot(o.x.saat));
      if (b < 0 || b >= SLOT) return;
      var span = Math.min(sureSlot(o.x.sure), SLOT - b);
      var yarim = o.k === 'dolu';
      g +=
        '<div class="egot-b ' +
        o.k +
        (o.k === 'benim' && o.x.dusuldu ? ' islendi' : '') +
        '" style="grid-column:' +
        (i + 2) +
        ';grid-row:' +
        (b + 2) +
        ' / span ' +
        span +
        (yarim ? ';width:55%;margin-left:auto;' : ';width:calc(100% - 2px);') +
        '"' +
        (o.k === 'benim' ? ' onclick="event.stopPropagation();egDersForm(\'' + o.x.id + '\')"' : '') +
        '><span class="std">' +
        esc(stdKisa(o.x.studyo || 1)) +
        '</span><span class="ad">' +
        (o.k === 'benim' ? ilkAd(o.x.ogrenciId) : esc(L3('Dolu', 'Busy', 'Занято'))) +
        '</span></div>';
    });
  });
  h +=
    '<div class="yatay-kaydirma-alani" style="overflow:hidden;"><div class="egot-grid" style="grid-template-rows:auto repeat(' +
    SLOT +
    ',18px);">' +
    g +
    '</div></div>';
  h +=
    '<div class="egot-aciklama"><span><i style="background:#22d3ee"></i>' +
    esc(L3('Benim derslerim', 'My lessons', 'Мои уроки')) +
    '</span><span><i style="background:repeating-linear-gradient(135deg,#9a98b866 0 3px,#9a98b822 3px 6px);border:1px dashed #9a98b8"></i>' +
    esc(L3('Başka dersle dolu', 'Taken by another lesson', 'Занято другим уроком')) +
    '</span></div>';
  return '<div class="egot">' + h + '</div>';
}
/* ── Form (yönetici formuyla aynı alanlar) ── */
function uyariHesapla() {
  var u = document.getElementById('egd-uyari'),
    btn = document.getElementById('egd-kaydet');
  if (!u) return;
  var tarih = document.getElementById('egd-tarih').value,
    saat = document.getElementById('egd-saat').value;
  var sure = parseFloat(document.getElementById('egd-sure').value),
    st = document.getElementById('egd-studyo').value;
  u.className = 'egd-uyari';
  u.textContent = '';
  if (btn) btn.disabled = false;
  if (!tarih || !saat) return;
  var a1 = /** @type {number} */ (dk(saat)),
    a2 = a1 + Math.round(sure * 60);
  /** @param {OzelSeans} x */
  var kes = function (x) {
    var b1 = dk(x.saat);
    if (b1 == null) return false;
    return x.tarih === tarih && a1 < b1 + Math.round((x.sure || 1) * 60) && b1 < a2;
  };
  if (
    (EG.seanslar || []).some(function (x) {
      return x.id !== EG_DUZENLE && kes(x);
    })
  ) {
    u.className = 'egd-uyari hata';
    u.textContent = L3(
      'Bu saatte başka bir dersiniz var.',
      'You already have a lesson at this time.',
      'В это время у вас уже есть урок.'
    );
    if (btn) btn.disabled = true;
    return;
  }
  if (st) {
    var ayni = (EG.doluSeanslar || [])
      .concat(
        (EG.seanslar || []).filter(function (x) {
          return x.id !== EG_DUZENLE;
        })
      )
      .some(function (/** @type {OzelSeans} */ x) {
        return String(x.studyo || 1) === String(st) && kes(x);
      });
    if (ayni) {
      u.className = 'egd-uyari hata';
      u.textContent = L3(
        'Bu saatte seçtiğiniz stüdyo dolu. Başka bir stüdyo ya da saat seçin.',
        'The selected studio is taken at this time. Choose another studio or time.',
        'В это время выбранная студия занята. Выберите другую студию или время.'
      );
      if (btn) btn.disabled = true;
      return;
    }
  }
  if ((EG.doluSeanslar || []).some(kes)) {
    u.className = 'egd-uyari bilgi';
    u.textContent = L3(
      'Bu saatte başka bir stüdyoda ders var; stüdyonuz boşsa kaydedebilirsiniz.',
      'Another lesson is held at this time in a different studio; you can save if your studio is free.',
      'В это время идёт урок в другой студии; можно сохранить, если ваша студия свободна.'
    );
  }
}
/** @param {string | null} [id] @param {Tarih} [tarih0] @param {string} [saat0] */
export function egDersForm(id, tarih0, saat0) {
  ata_EG_DUZENLE(id || null);
  var x = id
    ? EG.seanslar.find(function (s) {
        return s.id === id;
      })
    : null;
  if (x && x.dusuldu) {
    toastGoster(
      L3(
        'Paketten düşülmüş ders düzenlenemez.',
        'A lesson already deducted cannot be edited.',
        'Списанный урок изменить нельзя.'
      )
    );
    return;
  }
  /** @type {any[]} */ var ogs = [];
  EG.paketler
    .filter(function (p) {
      return egKalan(p) > 0.0001;
    })
    .forEach(function (p) {
      if (ogs.indexOf(p.ogrenciId) < 0) ogs.push(p.ogrenciId);
    });
  document.getElementById('m-kayit-islem-title').textContent = x ? t('eg_ders_duzenle') : t('eg_ders_planla');
  var sureler = [0.5, 1, 1.5, 2];
  if (x && sureler.indexOf(x.sure) < 0) sureler.push(x.sure);
  /** @param {string} a @param {string} b @param {string} c */
  var tr = function (a, b, c) {
    return esc(L3(a, b, c));
  };
  document.getElementById('m-kayit-islem-content').innerHTML =
    '<div class="field"><label>' +
    t('lbl_ogrenci') +
    '</label>' +
    (x
      ? '<div class="eg-in">' + egOgAdi(x.ogrenciId) + '</div>'
      : '<select class="eg-in" id="egd-og">' +
        ogs
          .map(function (i) {
            return '<option value="' + i + '">' + egOgAdi(i) + '</option>';
          })
          .join('') +
        '</select>') +
    '</div>' +
    '<div class="field"><label>' +
    t('eg_tarih') +
    '</label><input class="eg-in" id="egd-tarih" type="date" min="' +
    egBugun() +
    '" value="' +
    (x ? x.tarih : tarih0 || egBugun()) +
    '" onchange="egDersUyari()"/></div>' +
    '<div class="field"><label>' +
    tr('Başlangıç Saati', 'Start Time', 'Время начала') +
    '</label><input class="eg-in" id="egd-saat" type="time" step="1800" value="' +
    (x ? x.saat : saat0 || '19:00') +
    '" onchange="egDersUyari()"/></div>' +
    '<div class="field"><label>' +
    tr('Süre', 'Duration', 'Длительность') +
    '</label><select class="eg-in" id="egd-sure" onchange="egDersUyari()">' +
    sureler
      .map(function (v) {
        return (
          '<option value="' +
          v +
          '"' +
          ((x ? x.sure : 1) == v ? ' selected' : '') +
          '>' +
          egSaatYaz(v) +
          ' ' +
          t('eg_saat_kisa') +
          '</option>'
        );
      })
      .join('') +
    '</select></div>' +
    '<div class="field"><label>' +
    tr('Stüdyo', 'Studio', 'Студия') +
    '</label><select class="eg-in" id="egd-studyo" onchange="egDersUyari()">' +
    stdSecenek(x ? x.studyo || 1 : '') +
    '</select></div>' +
    '<div id="egd-uyari" class="egd-uyari"></div>' +
    '<div style="font-size:11px;color:var(--text3);margin:4px 0 12px;">' +
    t('eg_ders_not') +
    '</div>' +
    '<div style="display:flex;gap:8px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal(\'m-kayit-islem\')">' +
    t('btn_iptal') +
    '</button><button class="btn btn-purple" style="flex:1;" id="egd-kaydet" onclick="egDersKaydet()">' +
    t('btn_kaydet') +
    '</button></div>';
  openModal('m-kayit-islem');
  uyariHesapla();
}
export async function egDersKaydet() {
  var tarih = document.getElementById('egd-tarih').value,
    saat = document.getElementById('egd-saat').value,
    sure = parseFloat(document.getElementById('egd-sure').value),
    studyo = document.getElementById('egd-studyo').value;
  if (!tarih || !saat) {
    alert(t('eg_tarih_saat_gir'));
    return;
  }
  if (!studyo) {
    alert(L3('Stüdyo seçin.', 'Select a studio.', 'Выберите студию.'));
    return;
  }
  var btn = document.getElementById('egd-kaydet');
  btn.disabled = true;
  try {
    if (EG_DUZENLE)
      await egApi('e_plan_duzenle', { id: EG_DUZENLE, tarih: tarih, saat: saat, sure: sure, studyo: studyo });
    else {
      var ogrenciId = document.getElementById('egd-og') && document.getElementById('egd-og').value;
      if (!ogrenciId) {
        alert(t('eg_ogrenci_sec'));
        btn.disabled = false;
        return;
      }
      await egApi('e_planla', { ogrenciId: ogrenciId, tarih: tarih, saat: saat, sure: sure, studyo: studyo });
    }
    closeModal('m-kayit-islem');
    toastGoster('✓ ' + t('eg_ders_kaydedildi'));
    await egVeriTazele();
    egRender();
  } catch (e) {
    var m = e.message || '';
    if (/stüdyo dolu/i.test(m))
      m = L3(
        'Bu saatte seçtiğiniz stüdyo dolu. Başka bir stüdyo ya da saat seçin.',
        'The selected studio is taken at this time. Choose another studio or time.',
        'В это время выбранная студия занята. Выберите другую студию или время.'
      );
    else if (/Stüdyo seçin/.test(m)) m = L3('Stüdyo seçin.', 'Select a studio.', 'Выберите студию.');
    alert(m);
    btn.disabled = false;
  }
}

// Sunucudan gelen stüdyo listesi ve dolu saatler panel verisine

export function baslat() {
  SLOT = (S - B) * 2;
  sarmala(
    'egRenderOzel',
    (/** @type {Function} */ ro) =>
      function (/** @type {HTMLElement} */ el) {
        ro.apply(this, arguments);
        try {
          var ilkKart = el.querySelector('.portal-card');
          var bolum = document.createElement('div');
          bolum.innerHTML = egOtTakvimHtml();
          if (ilkKart) el.insertBefore(bolum, ilkKart);
          else el.appendChild(bolum);
        } catch (e) {
          console.error(e);
        }
      }
  );
  egDersUyari = uyariHesapla;
  sarmala(
    'egVeriYerlestir',
    (/** @type {Function} */ yer) =>
      function (d) {
        var r = yer.apply(this, arguments);
        try {
          EG.studyolar = ((d && d.studyolar) || []).map(
            function (/** @type {{ ad: string, grup: string, id: string }} */ x) {
              return guvenliDeger(x);
            }
          );
          EG.doluSeanslar = ((d && d.doluSeanslar) || []).map(function (/** @type {DoluSaat} */ x) {
            return guvenliDeger(x);
          });
        } catch (e) {}
        return r;
      }
  );
}
