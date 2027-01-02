import { bildirimlerAc } from './bildirimler.js';
import { formatDate } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { geriAlBildirimi, showToast } from '../ortak/bildirim-kutusu.js';
import { uyariPencere } from '../ortak/pencere.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';
import { RAPOR_SAYFA_ID_LISTESI } from '../ortak/gezinme.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';

let OM = { filtre: 'yeni', ara: '', sec: new Set(), veri: /** @type {any[]} */ ([]) };
/** @param {string} x */
function esc(x) {
  return typeof waHtmlEsc === 'function'
    ? waHtmlEsc(x || '')
    : String(x || '').replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
}
function durum(n) {
  return n.arsiv ? 'arsiv' : n.okundu ? 'okunmus' : 'yeni';
}
function liste() {
  var f = OM.filtre,
    q = OM.ara.trim().toLocaleLowerCase('tr');
  return OM.veri
    .filter(function (n) {
      if (f !== 'hepsi') {
        if (f === 'yeni' && durum(n) !== 'yeni') return false;
        if (f === 'okunmus' && durum(n) !== 'okunmus') return false;
        if (f === 'arsiv' && durum(n) !== 'arsiv') return false;
      } else if (durum(n) === 'arsiv') return false;
      if (q && ((n.ad || '') + ' ' + (n.mesaj || '')).toLocaleLowerCase('tr').indexOf(q) < 0) return false;
      return true;
    })
    .sort(function (a, b) {
      return (b.olusturma || 0) - (a.olusturma || 0);
    });
}
/** @param {string} k */
function sayi(k) {
  return OM.veri.filter(function (n) {
    var d = durum(n);
    return k === 'hepsi' ? d !== 'arsiv' : d === k;
  }).length;
}
function ciz() {
  var el = document.getElementById('ogr-mesaj-content');
  if (!el) return;
  var L = liste(),
    f = OM.filtre,
    secN = OM.sec.size;
  var tabs = [
    ['yeni', 'Okunmamış', 'yeni'],
    ['okunmus', 'Okunmuş', 'okunmus'],
    ['arsiv', 'Arşiv', 'arsiv'],
    ['hepsi', 'Hepsi', 'hepsi']
  ];
  var h =
    '<div class="om-filtre">' +
    tabs
      .map(function (t) {
        return (
          '<button class="' +
          (f === t[0] ? 'on' : '') +
          '" onclick="ogrMesajFiltre(\'' +
          t[0] +
          '\')"><b>' +
          sayi(t[2]) +
          '</b>' +
          t[1] +
          '</button>'
        );
      })
      .join('') +
    '</div>';
  h +=
    '<input class="om-ara" id="om-ara" type="search" placeholder="İsim veya mesajda ara" value="' +
    esc(OM.ara) +
    '" oninput="ogrMesajAra(this.value)">';
  if (L.length) {
    var hepsi = L.every(function (n) {
      return OM.sec.has(n.id);
    });
    h +=
      '<div class="om-ust"><span>' +
      L.length +
      ' mesaj</span><button class="btn btn-sm b-nt" onclick="ogrMesajTumunuSec()">' +
      (hepsi ? 'Seçimi kaldır' : 'Tümünü seç') +
      '</button></div>';
  }
  if (!L.length)
    h +=
      '<div class="empty" style="padding:28px 0;"><div class="empty-text">' +
      (OM.ara ? 'Eşleşen mesaj yok' : 'Bu bölümde mesaj yok') +
      '</div></div>';
  h += L.map(function (n) {
    var d = durum(n),
      s = OM.sec.has(n.id);
    return (
      '<div class="om-kart' +
      (d === 'yeni' ? ' yeni' : '') +
      (s ? ' sec' : '') +
      '" onclick="ogrMesajSec(\'' +
      n.id +
      '\')"><div class="om-kutu">✓</div><div style="flex:1;min-width:0;"><div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;"><div style="font-size:14px;font-weight:600;flex:1;min-width:0;">' +
      esc(n.ad) +
      '</div>' +
      (d === 'yeni' ? '<span class="badge badge-purple" style="font-size:10px;">Yeni</span>' : '') +
      '<span style="font-size:11px;color:var(--text3);white-space:nowrap;">' +
      (typeof formatDate === 'function' ? formatDate(n.tarih) : esc(n.tarih)) +
      '</span></div><div style="font-size:13px;color:var(--text2);line-height:1.5;word-break:break-word;">' +
      esc(n.mesaj) +
      '</div></div></div>'
    );
  }).join('');
  if (secN) {
    var b = '';
    if (f === 'arsiv')
      b =
        '<button class="btn b-nt" onclick="ogrMesajIslem(\'geri\')">Arşivden çıkar</button><button class="btn b-no" onclick="ogrMesajIslem(\'sil\')">Kalıcı sil (' +
        secN +
        ')</button>';
    else {
      var secYeni = OM.veri.filter(function (n) {
        return OM.sec.has(n.id) && durum(n) === 'yeni';
      }).length;
      b =
        (secYeni
          ? '<button class="btn b-ok" onclick="ogrMesajIslem(\'okundu\')">✓ Okundu (' + secYeni + ')</button>'
          : '') +
        '<button class="btn b-nt" onclick="ogrMesajIslem(\'arsiv\')">Arşivle (' +
        secN +
        ')</button><button class="btn b-no" onclick="ogrMesajIslem(\'sil\')">Sil (' +
        secN +
        ')</button>';
    }
    h += '<div class="om-bar">' + b + '</div>';
  }
  var ara = document.getElementById('om-ara'),
    odak = ara && document.activeElement === ara,
    pos = odak ? ara.selectionStart : 0;
  el.innerHTML = h;
  if (odak) {
    var y = document.getElementById('om-ara');
    y.focus();
    try {
      y.setSelectionRange(pos, pos);
    } catch (e) {}
  }
}
async function yukle() {
  try {
    OM.veri = await fsTumBelgeler('ogrenci_notlar');
  } catch (e) {
    OM.veri = [];
  }
  ciz();
}
export function ogrMesajSayfaAc() {
  OM.sec = new Set();
  OM.ara = '';
  OM.filtre = 'yeni';
  if (RAPOR_SAYFA_ID_LISTESI.indexOf('ogr-mesajlar') < 0) RAPOR_SAYFA_ID_LISTESI.push('ogr-mesajlar');
  openRaporSayfa('ogr-mesajlar', 'ogrenci_notlari', null);
  yukle();
}
/** @param {string} f */
export function ogrMesajFiltre(f) {
  OM.filtre = f;
  OM.sec = new Set();
  ciz();
}
/** @param {string} v */
export function ogrMesajAra(v) {
  OM.ara = v;
  ciz();
}
/** @param {string} id */
export function ogrMesajSec(id) {
  if (OM.sec.has(id)) OM.sec.delete(id);
  else OM.sec.add(id);
  ciz();
}
export function ogrMesajTumunuSec() {
  var L = liste(),
    hepsi = L.every(function (n) {
      return OM.sec.has(n.id);
    });
  L.forEach(function (n) {
    if (hepsi) OM.sec.delete(n.id);
    else OM.sec.add(n.id);
  });
  ciz();
}
/** @param {unknown} alan */
async function toplu(ids, alan) {
  for (var i = 0; i < ids.length; i += 400) {
    var b = db.batch();
    ids.slice(i, i + 400).forEach(function (/** @type {string} */ id) {
      var r = db.collection('ogrenci_notlar').doc(id);
      if (alan === 'sil') b.delete(r);
      else b.update(r, alan);
    });
    await b.commit();
  }
}
/** @param {unknown} tip */
export async function ogrMesajIslem(tip) {
  var ids = /** @type {any[]} */ ([]).concat(Array.from(OM.sec));
  if (!ids.length) return;
  try {
    if (tip === 'sil') {
      var ok = await uyariPencere({
        baslik: 'Kalıcı silinsin mi?',
        mesaj: ids.length + ' mesaj kalıcı olarak silinecek. Bu işlem geri alınamaz.',
        iptal: true,
        tamam: 'Sil'
      });
      if (!ok) return;
      await toplu(ids, 'sil');
    } else if (tip === 'okundu') await toplu(ids, { okundu: true });
    else if (tip === 'arsiv') await toplu(ids, { okundu: true, arsiv: true });
    else if (tip === 'geri') await toplu(ids, { arsiv: false });
    OM.sec = new Set();
    await yukle();
    showToast(
      '✓ ' +
        ids.length +
        ' mesaj ' +
        { sil: 'silindi', okundu: 'okundu yapıldı', arsiv: 'arşivlendi', geri: 'arşivden çıkarıldı' }[tip]
    );
  } catch (e) {
    showToast('İşlem yapılamadı: ' + e.message, 'error');
  }
}
/** @param {string} id */
export async function ogrMesajOkundu(id) {
  try {
    await db.collection('ogrenci_notlar').doc(id).update({ okundu: true });
  } catch (e) {
    showToast('İşlem yapılamadı', 'error');
    return;
  }
  geriAlBildirimi('Mesaj okundu yapıldı', async function () {
    await db.collection('ogrenci_notlar').doc(id).update({ okundu: false });
    bildirimlerAc();
  });
  bildirimlerAc();
}

export function baslat() {
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('drawerBtnWaSablon');
    if (!b || !b.parentNode) return;
    var y = b.cloneNode(true);
    y.setAttribute('data-yetki', 'ogrmesaj');
    y.setAttribute('onclick', 'yonetimSayfaAc(ogrMesajSayfaAc)');
    y.innerHTML = '✉️ <span>Öğrenci Mesajları</span>';
    b.parentNode.insertBefore(y, b.nextSibling);
  });
}
