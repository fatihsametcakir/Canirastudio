import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { openPaketDersler } from './paket-dersleri.js';

export let pdModDegis;

export function baslat() {
  /* Özel ders paketi: takvim görünümü (minimal aylık ızgara) */
  if (typeof openPaketDersler !== 'function') return;
  var MOD = false,
    LISTE = '';
  function gunler() {
    return LANG === 'ru'
      ? ['П', 'В', 'С', 'Ч', 'П', 'С', 'В']
      : LANG === 'en'
        ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
        : ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];
  }
  /** @param {number} y @param {number} m */
  function ayAdi(y, m) {
    try {
      var a = new Date(y, m, 1).toLocaleDateString(LC(), { month: 'long' });
      return a.charAt(0).toUpperCase() + a.slice(1);
    } catch (e) {
      return String(m + 1);
    }
  }
  /** @param {string} pid */
  function seanslar(pid) {
    return S.ozelSeanslar.filter(function (s) {
      return (
        s.paketId === pid ||
        (Array.isArray(s.dusumler) &&
          s.dusumler.some(function (d) {
            return d.paketId === pid;
          }))
      );
    });
  }
  /** @param {string} pid */
  function takvimHtml(pid) {
    var yap = {},
      pln = {},
      /** @type {any} */ ilk = null,
      son = null;
    seanslar(pid).forEach(function (s) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s.tarih || '')) return;
      (s.dusuldu ? yap : pln)[s.tarih] = 1;
      if (ilk === null || s.tarih < ilk) ilk = s.tarih;
      if (son === null || s.tarih > son) son = s.tarih;
    });
    if (!ilk)
      return (
        '<div style="font-size:13px;color:var(--text3);padding:16px 0;text-align:center;">' +
        t('henuz_ders_yok') +
        '</div>'
      );
    var y = +ilk.slice(0, 4),
      m = +ilk.slice(5, 7) - 1,
      yS = +(/** @type {any} */ (son).slice(0, 4)),
      mS = +(/** @type {any} */ (son).slice(5, 7)) - 1,
      aylar = [];
    while (y < yS || (y === yS && m <= mS)) {
      aylar.push([y, m]);
      m++;
      if (m > 11) {
        m = 0;
        y++;
      }
    }
    var gh = gunler()
      .map(function (g) {
        return '<span style="color:var(--text3);font-size:9px;font-weight:600;">' + g + '</span>';
      })
      .join('');
    var kart = aylar
      .map(function (a) {
        var ilkGun = (new Date(a[0], a[1], 1).getDay() + 6) % 7,
          say = new Date(a[0], a[1] + 1, 0).getDate(),
          h = '',
          n = 0;
        for (var i = 0; i < ilkGun; i++) h += '<span></span>';
        for (var d = 1; d <= say; d++) {
          var k = a[0] + '-' + String(a[1] + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'),
            stil;
          if (yap[k]) {
            stil = 'background:var(--green);color:var(--bg);font-weight:700;';
            n++;
          } else if (pln[k]) {
            stil = 'border:1.5px solid var(--amber);color:var(--amber);font-weight:600;';
            n++;
          } else stil = 'color:var(--text3);';
          h +=
            '<span style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;box-sizing:border-box;border-radius:50%;font-size:10px;font-variant-numeric:tabular-nums;margin:0 auto;' +
            stil +
            '">' +
            d +
            '</span>';
        }
        return (
          '<div style="min-width:0;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:8px 6px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:4px;padding:0 4px 6px;white-space:nowrap;"><span style="font-size:12px;font-weight:700;">' +
          ayAdi(a[0], a[1]) +
          '</span><span style="font-size:10px;color:var(--text3);">' +
          a[0] +
          '</span></div>' +
          '<div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px 0;text-align:center;">' +
          gh +
          h +
          '</div></div>'
        );
      })
      .join('');
    var lej =
      '<div style="display:flex;gap:14px;font-size:11px;color:var(--text2);margin:10px 2px 2px;">' +
      '<span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:10px;height:10px;border-radius:50%;background:var(--green);display:inline-block;"></i>' +
      L3('Yapılan', 'Done', 'Проведено') +
      '</span>' +
      '<span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:10px;height:10px;box-sizing:border-box;border-radius:50%;border:1.5px solid var(--amber);display:inline-block;"></i>' +
      L3('Planlı', 'Planned', 'План') +
      '</span></div>';
    return (
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--bosluk);">' +
      kart +
      '</div>' +
      lej
    );
  }
  /** @param {string} pid */
  function boya(pid) {
    var el = document.getElementById('m-paket-dersler-content');
    if (!el) return;
    el.innerHTML =
      '<button class="btn btn-ghost btn-sm" id="pd-mod-btn" style="width:100%;margin-bottom:var(--bosluk);white-space:nowrap;" onclick="pdModDegis()">' +
      (MOD
        ? '☰ ' + L3('Liste görünümü', 'List view', 'Список')
        : '📅 ' + L3('Takvim görünümü', 'Calendar view', 'Календарь')) +
      '</button>' +
      '<div id="pd-icerik">' +
      (MOD ? takvimHtml(pid) : LISTE) +
      '</div>';
    var b = document.getElementById('pd-mod-btn');
    if (b) b.dataset.pid = pid;
  }
  pdModDegis = function () {
    var b = document.getElementById('pd-mod-btn');
    if (!b) return;
    MOD = !MOD;
    boya(b.dataset.pid);
    var el = document.getElementById('m-paket-dersler-content');
    if (el) el.scrollTop = 0;
  };
  sarmala(
    'openPaketDersler',
    (/** @type {Function} */ asil) =>
      function (/** @type {string} */ pid) {
        var ov = document.getElementById('m-paket-dersler'),
          aciktı = ov && ov.classList.contains('open');
        if (!aciktı) MOD = false;
        asil(pid);
        var el = document.getElementById('m-paket-dersler-content');
        if (!el) return;
        if (!seanslar(pid).length) return; // boş durumda düğme yok
        LISTE = el.innerHTML;
        boya(pid);
      }
  );
}
