import { sarmala } from '../cekirdek/ekler.js';
import { CUR_OG_DETAY, S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { ata_CB_ACIK, cbKapat } from '../ekran/acilir-liste.js';
import { ogDetaySinifEkleYap } from './sinif-degistirme.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';

/* Başka sınıfa ekle: çoklu seçimli combo box + onay */
export let OGE_SEC = [];
function ogeDiger() {
  var og = /** @type {Ogrenci} */ (
    S.ogrenciler.find(function (o) {
      return o.id === CUR_OG_DETAY;
    })
  );
  if (!og) return [];
  return S.siniflar.filter(function (s) {
    return (
      s.durum !== 'pasif' &&
      !(s.kayitlar || []).some(function (k) {
        return k.ogrenciId === og.id;
      })
    );
  });
}
export function ogeOzet() {
  var l = ogeDiger().filter(function (s) {
    return OGE_SEC.indexOf(s.id) >= 0;
  });
  if (!l.length) return L3('Sınıf seçin…', 'Select a class…', 'Выберите класс…');
  if (l.length === 1) return l[0].ad;
  return l.length + ' ' + L3('sınıf seçildi', 'classes selected', 'классов выбрано');
}
export function ogeBtnMetin() {
  var n = OGE_SEC.length,
    m = L3('Seçilen Sınıflara Ekle', 'Add to Selected Classes', 'Добавить в выбранные классы');
  return n ? m + ' (' + n + ') →' : m + ' →';
}
function ogeTamamMetin() {
  return L3('Tamam', 'Done', 'Готово') + (OGE_SEC.length ? ' (' + OGE_SEC.length + ')' : '');
}
function ogeYenile() {
  var sl = document.getElementById('oge-sel'),
    b = document.getElementById('oge-btn');
  if (sl) sl.innerHTML = '<option>' + ogeOzet() + '</option>';
  if (b) {
    b.disabled = !OGE_SEC.length;
    b.textContent = ogeBtnMetin();
  }
}
function ogeKapat() {
  var o = document.getElementById('cb-ov');
  if (o && o.getAttribute('data-oge')) {
    o.remove();
    ata_CB_ACIK(false);
  }
}
/** @param {HTMLElement} alan */
export function ogeAc(alan) {
  cbKapat();
  var liste = ogeDiger();
  if (!liste.length) return;
  var ilk = OGE_SEC.slice(); // Vazgeç: pencere açılmadan önceki seçim
  var ov = document.createElement('div');
  ov.id = 'cb-ov';
  ov.className = 'cb-combo';
  ov.setAttribute('data-oge', '1');
  var dd = document.createElement('div');
  dd.className = 'cb-dd';
  var alt = document.createElement('div'),
    vaz = document.createElement('button'),
    tamam = document.createElement('button');
  alt.className = 'cb-alt';
  vaz.type = tamam.type = 'button';
  vaz.className = 'btn b-vz';
  tamam.className = 'btn b-ok';
  vaz.dataset.fix = tamam.dataset.fix = '1'; // renk her dilde aynı kalsın
  vaz.textContent = L3('Vazgeç', 'Cancel', 'Отмена');
  tamam.textContent = ogeTamamMetin();
  vaz.onclick = function () {
    OGE_SEC = ilk;
    ogeYenile();
    ogeKapat();
  };
  tamam.onclick = ogeKapat;
  alt.append(vaz, tamam);
  liste.forEach(function (si) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cb-op' + (OGE_SEC.indexOf(si.id) >= 0 ? ' sec' : '');
    var sp = document.createElement('span');
    sp.textContent = si.ad;
    b.appendChild(sp);
    var c = document.createElement('span');
    c.textContent = OGE_SEC.indexOf(si.id) >= 0 ? '✓' : '';
    b.appendChild(c);
    b.onclick = function () {
      var i = OGE_SEC.indexOf(si.id);
      if (i >= 0) OGE_SEC.splice(i, 1);
      else OGE_SEC.push(si.id);
      var sec = i < 0;
      b.classList.toggle('sec', sec);
      c.textContent = sec ? '✓' : '';
      ogeYenile();
      tamam.textContent = ogeTamamMetin();
    };
    dd.appendChild(b);
  });
  if (liste.length >= 8) {
    var w = document.createElement('div');
    w.className = 'search-wrap cb-ara';
    w.innerHTML =
      '<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' +
      L3('Ara...', 'Search...', 'Поиск...') +
      '"/><button type="button" class="search-clear" aria-label="✕">✕</button><span class="cb-ara-ik">🔍</span>';
    dd.insertBefore(w, dd.firstChild);
    var bos = document.createElement('div');
    bos.className = 'cb-ara-bos';
    bos.style.display = 'none';
    bos.textContent = L3('Sonuç bulunamadı', 'No results', 'Ничего не найдено');
    dd.appendChild(bos);
    var inp = w.querySelector('input'),
      x = w.querySelector('.search-clear');
    var nz = function (q) {
      return String(q || '')
        .toLocaleLowerCase('tr')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ı/g, 'i')
        .replace(/ş/g, 's')
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c');
    };
    var suz = function () {
      var q = nz(inp.value.trim()),
        say = 0;
      dd.querySelectorAll('.cb-op').forEach(function (b) {
        var g = !q || nz(b.textContent).indexOf(q) >= 0;
        b.style.display = g ? '' : 'none';
        if (g) say++;
      });
      bos.style.display = say ? 'none' : '';
      x.classList.toggle('visible', inp.value.length > 0);
    };
    inp.addEventListener('input', suz);
    x.addEventListener('click', function () {
      inp.value = '';
      suz();
    });
  }
  dd.appendChild(alt);
  ov.appendChild(dd);
  ov.addEventListener('click', function (e) {
    if (e.target === ov) ogeKapat();
  });
  document.body.appendChild(ov);
  ata_CB_ACIK(true);
  var tr = alan.getBoundingClientRect(),
    vh = window.innerHeight,
    vw = window.innerWidth;
  var yuk = Math.min(dd.scrollHeight, Math.round(vh * 0.5)),
    asagi = vh - tr.bottom - 12,
    yukari = tr.top - 12,
    acAsagi = asagi >= yuk || asagi >= yukari;
  var mh = Math.max(120, Math.min(yuk, acAsagi ? asagi : yukari)),
    gen = Math.max(tr.width, Math.min(260, vw - 24)),
    sol = Math.max(12, Math.min(tr.left, vw - 12 - gen));
  dd.style.cssText =
    'left:' +
    Math.round(sol) +
    'px;width:' +
    Math.round(gen) +
    'px;max-height:' +
    mh +
    'px;' +
    (acAsagi ? 'top:' + Math.round(tr.bottom + 4) + 'px;' : 'bottom:' + Math.round(vh - tr.top + 4) + 'px;');
}
export function ogDetaySinifEkleSec() {
  var og = S.ogrenciler.find(function (o) {
    return o.id === CUR_OG_DETAY;
  });
  if (!og) return;
  if ((og.durum || 'aktif') !== 'aktif') {
    showToast(L3('Önce öğrenciyi aktif edin', 'Activate the student first', 'Сначала активируйте ученика'), 'error');
    return;
  }
  var ids = OGE_SEC.slice();
  if (!ids.length) {
    showToast(L3('Önce eklenecek sınıfı seçin', 'Select a class first', 'Сначала выберите класс'), 'error');
    return;
  }
  var ad = ids
    .map(function (i) {
      var s = S.siniflar.find(function (x) {
        return x.id === i;
      });
      return s ? s.ad : '';
    })
    .filter(Boolean);
  confirm_(
    L3('Sınıflara ekle', 'Add to classes', 'Добавить в классы'),
    og.ad +
      ' ' +
      (og.soyad || '') +
      ' ' +
      L3(
        'şu sınıflara EK sınıf olarak eklenecek (mevcut sınıfları değişmez): ',
        'will be added as an extra class to (current classes stay): ',
        'будет добавлен(а) дополнительно в: '
      ) +
      ad.join(', '),
    async function () {
      var sayi = 0;
      OGE_SEC = [];
      for (var k = 0; k < ids.length; k++) {
        try {
          await ogDetaySinifEkleYap(ids[k], null);
          sayi++;
        } catch (e) {}
      }
      if (sayi > 1) showToast(sayi + ' ' + L3('sınıfa eklendi ✓', 'classes added ✓', 'классов добавлено ✓'), 'success');
    },
    false,
    L3('Ekle', 'Add', 'Добавить')
  );
}

export function baslat() {
  sarmala(
    'cbKapat',
    (/** @type {Function} */ k) =>
      function () {
        ogeKapat();
        return k.apply(this, arguments);
      }
  );
  sarmala(
    'openOgDetay',
    (/** @type {Function} */ f) =>
      function () {
        OGE_SEC = [];
        return f.apply(this, arguments);
      }
  );
}
