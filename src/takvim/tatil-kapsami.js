import { iptalGectiMi, iptalGirisEkle, iptalKilitliMi } from '../sinif/ders-iptali.js';
import { renderTatilListe } from './tatiller.js';
import { S } from '../cekirdek/durum.js';
import { kayitYenile } from '../cekirdek/havuz.js';
import { sarmala } from '../cekirdek/ekler.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { sinifGunTarihte } from '../hesap/sinif-gunleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal } from '../ortak/pencere.js';
import { sinifAcikMi } from '../sinif/sinif-acilisi.js';
import { sinifOlayEkle } from '../sinif/sinif-gecmisi.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { gecmiseEkleOnay } from '../yonetim/gecmis-kayit-izni.js';

export let tatilKapsamSec;
let KAPSAM = 'tum';
/** @param {string} x */
function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
/** @param {string} tarih */
function gunSiniflari(tarih) {
  if (!tarih) return [];
  var g = new Date(tarih + 'T00:00:00').getDay();
  return (S.siniflar || [])
    .filter(function (si) {
      return (si.durum || 'aktif') !== 'pasif' && sinifGunTarihte(si, tarih) === g && sinifAcikMi(si, tarih);
    })
    .sort(function (a, b) {
      return String(a.saat || '').localeCompare(String(b.saat || ''));
    });
}
function liste() {
  var kutu = document.getElementById('tatil-sinif-sec');
  if (!kutu) return;
  if (KAPSAM !== 'sinif') {
    kutu.style.display = 'none';
    return;
  }
  kutu.style.display = 'block';
  var tarih = document.getElementById('tatil-tarih').value;
  var sec = {};
  [].forEach.call(kutu.querySelectorAll('input:checked'), function (x) {
    sec[x.value] = 1;
  });
  var ss = gunSiniflari(tarih);
  if (!ss.length) {
    kutu.innerHTML =
      '<div class="tk-bos">' +
      L3('Bu günde dersi olan sınıf yok.', 'No classes on this day.', 'В этот день нет занятий.') +
      '</div>';
    return;
  }
  kutu.innerHTML = ss
    .map(function (si) {
      var zaten = (si.iptalTarihleri || []).indexOf(tarih) >= 0;
      return (
        '<label class="tk-sinif"' +
        (zaten ? ' style="opacity:.55"' : '') +
        '><input type="checkbox" value="' +
        si.id +
        '"' +
        (sec[si.id] && !zaten ? ' checked' : '') +
        (zaten ? ' disabled' : '') +
        '/><span class="tk-ad">' +
        esc(si.ad) +
        '</span><span class="tk-alt">' +
        esc((si.saat || '') + (zaten ? ' · ' + L3('Tatil', 'Holiday', 'Выходной') : '')) +
        '</span></label>'
      );
    })
    .join('');
}
/** @param {string} k */
function kapsamSec(k) {
  KAPSAM = k;
  [].forEach.call(document.querySelectorAll('#tatil-kapsam .tk-seg button'), function (b) {
    b.classList.toggle('act', b.dataset.k === k);
  });
  var n = document.getElementById('tatil-kapsam-not');
  if (n)
    n.textContent =
      k === 'sinif'
        ? L3(
            'Yalnızca seçilen sınıfların o günkü dersi tatil olur; paketlerinden düşmez.',
            'Only the selected classes get the day off; their packages are not charged.',
            'Только выбранные группы пропускают этот день; пакеты не списываются.'
          )
        : L3('Tüm sınıflar için tatil olur.', 'The day off applies to all classes.', 'Выходной для всех групп.');
  liste();
}
function kur() {
  var d = document.getElementById('tatil-tarih');
  if (!d) return;
  var k = document.getElementById('tatil-kapsam');
  if (k) k.remove();
  k = document.createElement('div');
  k.id = 'tatil-kapsam';
  k.className = 'field';
  k.innerHTML =
    '<label>' +
    L3('Kapsam', 'Scope', 'Охват') +
    '</label><div class="tk-seg"><button type="button" data-k="tum" onclick="tatilKapsamSec(\'tum\')">' +
    L3('Tüm Sınıflar', 'All Classes', 'Все группы') +
    '</button><button type="button" data-k="sinif" onclick="tatilKapsamSec(\'sinif\')">' +
    L3('Seçili Sınıflar', 'Selected Classes', 'Выбранные группы') +
    '</button></div><div class="tk-not" id="tatil-kapsam-not"></div><div id="tatil-sinif-sec" style="display:none"></div>';
  var f = d.closest('.field');
  f.insertAdjacentElement('afterend', k);
  d.onchange = d.oninput = function () {
    liste();
  };
  kapsamSec('tum');
}

export function baslat() {
  tatilKapsamSec = kapsamSec;
  sarmala(
    'tatilEkleAc',
    (/** @type {Function} */ ac0) =>
      function () {
        ac0.apply(this, arguments);
        try {
          kur();
        } catch (e) {}
      }
  );
  sarmala(
    'tatilEkle',
    (/** @type {Function} */ ekle0) =>
      async function kaydet(/** @type {boolean | undefined} */ onayli) {
        if (KAPSAM !== 'sinif') return ekle0.apply(this, arguments);
        var tarih = document.getElementById('tatil-tarih').value;
        var ad = document.getElementById('tatil-ad').value.trim() || L3('Tatil', 'Holiday', 'Выходной');
        if (!tarih) {
          alert(L3('Tarih seçin.', 'Select a date.', 'Выберите дату.'));
          return;
        }
        var ids = [].map.call(document.querySelectorAll('#tatil-sinif-sec input:checked'), function (x) {
          return x.value;
        });
        if (!ids.length) {
          showToast(L3('En az bir sınıf seçin', 'Select at least one class', 'Выберите хотя бы одну группу'), 'error');
          return;
        }
        if (
          (S.tatiller || []).some(function (t) {
            return t.tarih === tarih;
          })
        ) {
          alert(
            L3(
              'Bu tarih zaten genel tatil olarak ekli.',
              'This date is already a general holiday.',
              'Эта дата уже общий выходной.'
            )
          );
          return;
        }
        if (
          onayli !== true &&
          ids.some(function (id) {
            return iptalGectiMi(
              S.siniflar.find(function (x) {
                return x.id === id;
              }),
              tarih
            );
          })
        )
          return gecmiseEkleOnay(function () {
            return kaydet(true);
          });
        setSyncing(true);
        try {
          for (var i = 0; i < ids.length; i++) {
            var id = ids[i],
              fresh = await db.collection('siniflar').doc(id).get();
            if (!fresh.exists) continue;
            var iptal = Array.from(new Set((fresh.data().iptalTarihleri || []).concat([tarih]))).sort(),
              giris = iptalGirisEkle(fresh.data(), [tarih]);
            await db.collection('siniflar').doc(id).update({ iptalTarihleri: iptal, iptalGiris: giris });
            sinifOlayEkle(id, 'ders_iptal', null, null, {
              ozet:
                formatDate(tarih) +
                ' ' +
                L3('tarihli ders tatil edildi', 'lesson set as holiday', 'занятие отменено как выходной') +
                ' (' +
                ad +
                ')'
            });
            kayitYenile('siniflar', id, { iptalTarihleri: iptal, iptalGiris: giris });
          }
          _poll('siniflar');
          closeModal('m-tatil');
          renderTatilListe();
          renderAll();
          showToast(
            ids.length + ' ' + L3('sınıf için tatil eklendi', 'class(es) set as holiday', 'групп(ы) — выходной') + ' ✓',
            'success'
          );
        } catch (e) {
          alert('Hata: ' + e.message);
        }
        setSyncing(false);
      }
  );
  sarmala(
    'renderTatilListe',
    (/** @type {Function} */ rl0) =>
      function () {
        rl0.apply(this, arguments);
        try {
          var el = document.getElementById('tatil-liste');
          if (!el) return;
          var bugun = bugunTarih(),
            g = {};
          (S.siniflar || []).forEach(function (si) {
            (si.iptalTarihleri || []).forEach(function (ts) {
              (g[ts] = g[ts] || []).push(si);
            });
          });
          var tarihler = Object.keys(g).sort();
          if (!tarihler.length) return;
          if (!(S.tatiller || []).length) el.innerHTML = '';
          var baslik =
            '<div style="font-size:12px;font-weight:700;color:var(--text3);margin:10px 0 2px;">' +
            L3('Sınıfa Özel Tatiller', 'Class-Specific Holidays', 'Выходные для групп') +
            '</div>';
          el.insertAdjacentHTML(
            'beforeend',
            baslik +
              tarihler
                .map(function (ts) {
                  var d = new Date(ts + 'T00:00:00'),
                    gecti = ts < bugun;
                  var fmt = d.toLocaleDateString(LC(), {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  });
                  return (
                    '<div class="tk-satir"><div class="tk-bilgi"><div style="font-size:12px;color:var(--text3);' +
                    (gecti ? 'opacity:.7' : '') +
                    '">' +
                    esc(fmt) +
                    (gecti ? ' · ' + t('gecti') : '') +
                    '</div>' +
                    g[ts]
                      .map(function (/** @type {Sinif} */ si) {
                        return (
                          '<span class="tk-s">' +
                          esc(si.ad) +
                          (iptalKilitliMi(si, ts)
                            ? ''
                            : '<button type="button" title="' +
                              L3('Kaldır', 'Remove', 'Убрать') +
                              '" onclick="dersIptalKaldir(\'' +
                              si.id +
                              "','" +
                              ts +
                              '\')">✕</button>') +
                          '</span>'
                        );
                      })
                      .join('') +
                    '</div></div>'
                  );
                })
                .join('')
          );
        } catch (e) {}
      }
  );
}
