import { sarmala } from '../cekirdek/ekler.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { TX, txKur, txNorm } from '../dil/otomatik-ceviri.js';
import { onayAyarAc } from '../onay/onay-ayarlari.js';
import { _YD, yedekDurumYukle } from '../yonetim/github-yedek.js';
import { veriKontrolAc } from '../yonetim/veri-kontrolu.js';
import { veriKontrolHesapla } from '../yonetim/veri-denetimleri.js';
import { GIDER_AYARLARI } from '../parametre/gider-verisi.js';
import { drawerAc } from '../ortak/yan-menu.js';

/* Hamburger menü düzeni (test): bölümler, alt yazılar, rozetler, tek açık bölüm */

let MK = {
  g_gunluk: ['Günlük', 'Daily', 'Ежедневно'],
  g_yonetim: ['Yönetim', 'Management', 'Управление'],
  g_uygulama: ['Uygulama', 'App', 'Приложение'],
  t_tehlike: ['Tehlikeli işlemler', 'Danger zone', 'Опасные действия'],
  s_yonetim: [
    'Eğitmenler, parametreler, şubeler',
    'Instructors, parameters, branches',
    'Преподаватели, параметры, филиалы'
  ],
  s_tema: ['Görünümü seç', 'Choose appearance', 'Выбрать оформление'],
  s_guvenlik: ['Şifre, ad ve kullanıcılar', 'Password, name and users', 'Пароль, имя и пользователи'],
  s_yedek: ['Yedek durumu ve geri yükleme', 'Backup status and restore', 'Статус копий и восстановление'],
  s_excel: ['Tüm sekmeler tek dosyada', 'All tabs in one file', 'Все вкладки в одном файле'],
  s_pwa: ['Ana ekrana ekle', 'Add to home screen', 'Добавить на главный экран'],
  s_birlestir: [
    'Özel ders öğrencilerini birleştir',
    'Merge private-lesson students',
    'Объединить учеников индивидуальных'
  ],
  s_veri: ['Kontrol, günlük ve denetimler', 'Checks, log and audits', 'Проверки, журнал и аудит'],
  s_tehlike: ['Kalıcı silme işlemleri', 'Permanent deletions', 'Безвозвратное удаление'],
  r_egitmen: ['Eğitmen listesi ve pay oranları', 'Instructor list and pay rates', 'Список преподавателей и ставки'],
  r_param: ['Tatil, kira ve ek giderler', 'Holidays, rent and extra costs', 'Праздники, аренда и доп. расходы'],
  r_wa: ['Hatırlatma mesaj şablonları', 'Reminder message templates', 'Шаблоны сообщений'],
  r_sube: ['Şubeleri yönet', 'Manage branches', 'Управление филиалами'],
  r_studyo: ['Stüdyoları yönet', 'Manage studios', 'Управление студиями'],
  r_islem: ['Kim, ne zaman, neyi değiştirdi', 'Who changed what, and when', 'Кто, что и когда изменил'],
  r_dersdus: ['Fazla dersi düzeltir', 'Corrects extra lessons', 'Исправляет лишние уроки'],
  r_onay: ['Onay kuralları', 'Approval rules', 'Правила подтверждения'],
  r_vkontrol: ['Şüpheli kayıtları gösterir', 'Shows suspicious records', 'Показывает подозрительные записи'],
  r_hata: ['Bu cihazdaki son hatalar', 'Recent errors on this device', 'Последние ошибки на устройстве'],
  r_ozelsaat: ['Paket saatlerini denetler', 'Audits package hours', 'Проверяет часы пакетов'],
  r_ogsil: ['Öğrenciyi kalıcı siler', 'Deletes a student permanently', 'Удаляет ученика навсегда'],
  r_sinsil: ['Sınıfı kalıcı siler', 'Deletes a class permanently', 'Удаляет класс навсегда']
};
let SATIR = [
  ['openEgitmenlerSayfa', 'r_egitmen'],
  ['openEgitmenGiderler', 'r_param'],
  ['openWaSablonModal', 'r_wa'],
  ['subeSayfaAc', 'r_sube'],
  ['studyoSayfaAc', 'r_studyo'],
  ['dersDusAc', 'r_dersdus'],
  ['islemKayitAc', 'r_islem'],
  ['onayAyarAc', 'r_onay'],
  ['veriKontrolAc', 'r_vkontrol'],
  ['hataLogAc', 'r_hata'],
  ['ozelSaatDenetimi', 'r_ozelsaat'],
  ["veriSilAc('ogrenci')", 'r_ogsil'],
  ["veriSilAc('sinif')", 'r_sinsil']
];
let ACCALT = {
  'acc-yonetim': 's_yonetim',
  'acc-tema': 's_tema',
  'acc-guvenlik': 's_guvenlik',
  'acc-yedek': 's_yedek',
  'acc-excel': 's_excel',
  'acc-pwa': 's_pwa',
  'acc-birlestir': 's_birlestir',
  'acc-veri': 's_veri',
  'acc-tehlike': 's_tehlike'
};
let DIN = { veriN: /** @type {any} */ (null), yedekYas: /** @type {any} */ (null) };
/** @param {string | null} k */
function mt(k) {
  var a = MK[k];
  if (!a) return '';
  return LANG === 'en' ? a[1] : LANG === 'ru' ? a[2] : a[0];
}
/** @param {string | null} k */
function dinMetin(k) {
  if (k === 's_veri' && DIN.veriN > 0)
    return LANG === 'en'
      ? DIN.veriN + ' suspicious records'
      : LANG === 'ru'
        ? DIN.veriN + ' подозрительных записей'
        : DIN.veriN + ' şüpheli kayıt';
  if (k === 's_yedek' && DIN.yedekYas !== null) {
    var y = DIN.yedekYas;
    if (y < 0) return L3('Yedek bulunamadı', 'No backup found', 'Копия не найдена');
    var g =
      y === 0
        ? L3('bugün', 'today', 'сегодня')
        : y === 1
          ? L3('dün', 'yesterday', 'вчера')
          : LANG === 'en'
            ? y + ' days ago'
            : LANG === 'ru'
              ? y + ' дн. назад'
              : y + ' gün önce';
    return L3('Son yedek: ', 'Last backup: ', 'Последняя копия: ') + g;
  }
  return null;
}
function menuAltYazi() {
  document.querySelectorAll('#drawer [data-mk]').forEach(function (e) {
    var k = e.getAttribute('data-mk');
    var d = dinMetin(k);
    e.textContent = d !== null ? d : mt(k);
  });
}
/** @param {HTMLElement} b */
function satirYap(b) {
  if (b.classList.contains('mn-satir')) return;
  // Simge çizgisel SVG'ye çevrilmiş olabilir (ikon sistemi): ilk öğe <svg class="ik"> ise onu simge say
  var m = /^\s*(<svg\b[\s\S]*?<\/svg>)\s*([\s\S]*)$/.exec(b.innerHTML) || /^\s*(\S+)\s+([\s\S]*)$/.exec(b.innerHTML);
  if (!m) return;
  // Metin zaten çevrilmiş halde okunmuş olabilir (EN/RU): Türkçe asla döndür ki dil değişince çeviri katmanı doğru çevirsin
  try {
    if (typeof txKur === 'function' && !TX.built) txKur();
    m[2] = m[2].replace(/(^|>)([^<>]+)(?=<|$)/g, function (a, p, t) {
      var k = TX.rev && TX.rev.get(txNorm(t.trim()));
      return k ? p + t.replace(t.trim(), k) : a;
    });
  } catch (e) {}
  var oc = b.getAttribute('onclick') || '',
    key = null;
  SATIR.forEach(function (s) {
    if (oc.indexOf(s[0]) > -1) key = s[1];
  });
  b.classList.add('mn-satir');
  b.innerHTML =
    '<span class="mn-ik">' +
    m[1] +
    '</span><span class="mn-tx"><span class="mn-l">' +
    m[2] +
    '</span>' +
    (key ? '<small class="mn-s" data-mk="' + key + '"></small>' : '') +
    '</span><span class="mn-ok">›</span>';
}
/** @param {string} id @param {HTMLElement} item */
function baslikHazirla(item, id) {
  var t = item.querySelector('.acc-title');
  if (!t || t.querySelector('.mn-bt')) return;
  var ic = t.querySelector('.acc-icon');
  var wrap = document.createElement('span');
  wrap.className = 'mn-bt';
  var row = document.createElement('span');
  row.className = 'mn-bt-r';
  [].slice.call(t.childNodes).forEach(function (n) {
    if (n !== ic) row.appendChild(n);
  });
  var s = document.createElement('small');
  s.className = 'mn-alt';
  s.setAttribute('data-mk', ACCALT[id] || '');
  wrap.appendChild(row);
  wrap.appendChild(s);
  t.appendChild(wrap);
}
function duzenle() {
  var body = document.querySelector('#drawer .drawer-body');
  if (!body || body.getAttribute('data-mn')) return;
  body.setAttribute('data-mn', '1');
  /** @param {string} id */
  var $ = function (id) {
    return document.getElementById(id);
  };
  var hizli = body.querySelector('.drawer-hizli');
  if (!hizli) return;
  var ayrac = hizli.nextElementSibling;
  if (ayrac && ayrac.style && /height:1px/.test(ayrac.getAttribute('style') || '')) ayrac.remove();
  /** @param {string} k */
  function lbl(k) {
    var d = document.createElement('div');
    d.className = 'mn-grup';
    d.innerHTML = '<span data-mk="' + k + '"></span>';
    return d;
  }
  var hizli2 = document.createElement('div');
  hizli2.className = 'drawer-hizli';
  hizli2.style.cssText = 'padding:8px 12px 4px;';
  ['drawerBtnKayitTaslak', 'drawerBtnYarisma'].forEach(function (id) {
    var b = $(id);
    if (b) hizli2.appendChild(b);
  });
  // Tehlikeli işlemler bölümü
  var teh = document.createElement('div');
  teh.className = 'acc-item';
  teh.id = 'acc-tehlike-item';
  teh.innerHTML =
    '<div class="acc-head" onclick="yonetimSayfaAc(tehlikeSayfaAc)"><div class="acc-title"><span class="acc-icon">⚠️</span> <span data-mk="t_tehlike"></span></div><span class="acc-arrow" id="arr-acc-tehlike">›</span></div><div class="acc-body" id="acc-tehlike"></div>';
  var tb = teh.querySelector('#acc-tehlike');
  [].slice.call(document.querySelectorAll('#acc-veri .btn-danger')).forEach(function (b) {
    tb.appendChild(b);
  });
  /** @param {string} id */
  var par = function (id) {
    var e = $(id);
    return e ? e.parentElement : null;
  };
  var sira = [
    lbl('g_gunluk'),
    hizli,
    lbl('g_yonetim'),
    hizli2,
    $('acc-yonetim-item'),
    par('acc-guvenlik'),
    par('acc-yedek'),
    $('acc-birlestir-item'),
    par('acc-veri'),
    teh,
    lbl('g_uygulama'),
    par('acc-tema'),
    par('acc-excel'),
    par('acc-pwa')
  ];
  sira.forEach(function (e) {
    if (e) body.appendChild(e);
  });
  // Günlük: Kayıt Formu ve Yarışma yönetim grubuna taşındı; 3 düğme kaldı
  Object.keys(ACCALT).forEach(function (id) {
    var p = par(id);
    if (p) baslikHazirla(p, id);
  });
  teh.querySelectorAll('.acc-title').forEach(function (t) {});
  [].slice.call(document.querySelectorAll('#acc-yonetim>.btn,#acc-veri>.btn,#acc-tehlike>.btn')).forEach(satirYap);
  // Rozet yerleri
  var vr = document.querySelector('#acc-veri'),
    vt = vr && vr.parentElement.querySelector('.mn-bt-r');
  if (vt) {
    var c = document.createElement('span');
    c.className = 'mn-roz';
    c.id = 'mn-veri-roz';
    c.style.display = 'none';
    vt.appendChild(c);
  }
  var yt = document.querySelector('#acc-yedek').parentElement.querySelector('.mn-bt-r');
  if (yt) {
    var n = document.createElement('span');
    n.className = 'mn-nokta';
    n.id = 'mn-yedek-nokta';
    n.style.display = 'none';
    yt.appendChild(n);
  }
  menuAltYazi();
}
function menuRozetle() {
  try {
    var r = veriKontrolHesapla(),
      K = [
        'manuelGeri',
        'manuelHak',
        'ozelDusmeyen',
        'ozelDusumEksik',
        'tekrarKayit',
        'tekrarDonem',
        'hakSifir',
        'cakisma',
        'zincirFark',
        'ilkOdemeGun',
        'tasinmisDonuk',
        'egTutar',
        'ayniAd',
        'kayitsizOdeme',
        'odemesizKayit'
      ];
    var n = 0;
    K.forEach(function (k) {
      n += ((r && r[k]) || []).length;
    });
    DIN.veriN = n;
    var c = document.getElementById('mn-veri-roz');
    if (c) {
      c.textContent = n;
      c.style.display = n > 0 ? 'inline-flex' : 'none';
    }
  } catch (e) {}
  try {
    var bitti = function () {
      var G = (typeof _YD !== 'undefined' && _YD.gunler) || null;
      if (!G) return;
      var bugun = bugunTarih(),
        yas = -1;
      for (var i = 0; i < 28; i++) {
        var d = new Date(bugun + 'T12:00:00');
        d.setDate(d.getDate() - i);
        var g =
          d.getFullYear() +
          '-' +
          String(d.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(d.getDate()).padStart(2, '0');
        var l = G[g];
        if (
          l &&
          l.some(function (x) {
            return x.durum === 'ok' && !x.eski;
          })
        ) {
          yas = i;
          break;
        }
      }
      DIN.yedekYas = yas;
      var nk = document.getElementById('mn-yedek-nokta');
      if (nk) {
        nk.style.display = 'inline-block';
        nk.className = 'mn-nokta ' + (yas >= 0 && yas <= 1 ? 'ok' : yas === 2 ? 'uy' : 'hata');
      }
      menuAltYazi();
    };
    if (typeof _YD !== 'undefined' && _YD.zaman) {
      bitti();
    }
    var p = yedekDurumYukle();
    if (p && p.then) p.then(bitti);
    else setTimeout(bitti, 1500);
  } catch (e) {}
  menuAltYazi();
}
// Yalnız menüde tek bölüm açık kalır; açılan bölüm görünür alana kayar
// Onay Ayarları ve Veri Kontrolü ekranları kapanınca hamburger menüye dönülür (şimdiye dek ana ekrana dönüyordu)
// Parametreler: kart başlığında güncel değer önizlemesi
function onizle() {
  var pg = document.getElementById('pg-egitmen-panel');
  if (!pg) return;
  var bugun = bugunTarih(),
    L = LC(),
    sa = L3('sa', 'h', 'ч');
  var para = function (n) {
    return (n || 0).toLocaleString(L) + ' ₺';
  };
  /** @type {[string, () => string][]} */
  var eslem = [
    [
      'x_pratik_yok_baslik',
      function () {
        var n = ((GIDER_AYARLARI && GIDER_AYARLARI.pratikIptalTarihleri) || []).length;
        return n ? String(n) : '';
      }
    ]
  ];
  pg.querySelectorAll('.kart-acc-baslik').forEach(function (h) {
    if (h.querySelector('.mn-onz')) return;
    var tx = (h.textContent || '').trim();
    eslem.forEach(function (e) {
      var ad = t(e[0]);
      if (ad && ad !== e[0] && tx.indexOf(ad) > -1) {
        var v = '';
        try {
          v = e[1]();
        } catch (x) {}
        if (v) {
          var s = document.createElement('span');
          s.className = 'mn-onz';
          s.textContent = v;
          h.appendChild(s);
        }
      }
    });
  });
  pg.querySelectorAll('.kart-acc-baslik').forEach(function (h) {
    if (h.querySelector('.ka-ad')) return; /* ad metnini tek parça kutuya al: sığmazsa punto küçülür, soldan başlar */
    var _nodes = [].filter.call(h.childNodes, function (n) {
      return n.nodeType === 3 && n.textContent.trim();
    });
    if (!_nodes.length) return;
    var sp = document.createElement('span');
    sp.className = 'ka-ad tek-satir-sigdir';
    sp.textContent = _nodes
      .map(function (n) {
        return n.textContent;
      })
      .join('')
      .trim();
    _nodes[0].parentNode.insertBefore(sp, _nodes[0]);
    _nodes.forEach(function (n) {
      n.parentNode.removeChild(n);
    });
  });
}

export function baslat() {
  sarmala(
    'accToggle',
    (/** @type {Function} */ _acc) =>
      function (/** @type {string} */ id) {
        var b = document.getElementById(id),
          ac = b && !b.classList.contains('open') && b.closest('#drawer');
        if (ac) {
          document.querySelectorAll('#drawer .acc-body.open').forEach(function (x) {
            if (x.id !== id) {
              x.classList.remove('open');
              var a = document.getElementById('arr-' + x.id);
              if (a) a.classList.remove('open');
            }
          });
        }
        _acc(id);
        if (ac)
          setTimeout(function () {
            try {
              b.parentElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            } catch (e) {}
          }, 30);
      }
  );
  sarmala(
    'drawerAc',
    (/** @type {Function} */ _da) =>
      function () {
        _da.apply(this, arguments);
        try {
          duzenle();
          menuAltYazi();
          setTimeout(menuRozetle, 80);
        } catch (e) {}
      }
  );
  sarmala(
    'yonetimSayfaAc',
    (/** @type {Function} */ _ys) =>
      function (/** @type {Function} */ fn) {
        _ys.apply(this, arguments);
        try {
          var ov = document.getElementById('veri-kontrol');
          if (ov && (fn === onayAyarAc || fn === veriKontrolAc)) {
            var mo = new MutationObserver(function () {
              if (!document.body.contains(ov)) {
                mo.disconnect();
                if (!document.querySelector('.overlay.open')) drawerAc();
              }
            });
            mo.observe(document.body, { childList: true });
          }
        } catch (e) {}
      }
  );
  sarmala(
    'renderEgitmenPanel',
    (/** @type {Function} */ _rep) =>
      async function () {
        var r = await _rep.apply(this, arguments);
        try {
          onizle();
        } catch (e) {}
        return r;
      }
  );
}
