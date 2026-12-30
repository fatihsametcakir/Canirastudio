import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { S } from '../cekirdek/durum.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { SINIF_GUNLER, saatSiraDegeri } from '../sinif/siniflar-ekrani.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { ogrenciAdet } from '../ortak/metin.js';
import { ddDers, dersDusPlan, dersDusYaz } from './ders-dusme-kaydi.js';
import { YAZMA_RED_MESAJ, yazabilir } from './yetkiler.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';

/* Ders düşme (99zc): fazla ders yalnızca buradan düşülür. Ödemenin ders sayısını azaltır. */
export let DD = {
  liste: /** @type {any[]} */ ([]),
  acik: new Set(),
  sec: /** @type {any} */ (null),
  n: 1,
  mesgul: false
};
/** @param {any} og */
export function ddAd(og) {
  return ((og.ad || '') + ' ' + (og.soyad || '')).trim();
}
/** @param {number} n */
function tlDd(n) {
  return Number(n).toLocaleString(LC()) + ' ₺';
}
function ddTur(p) {
  var u = p.n - p.man - p.hed;
  return [
    u ? u + ' ' + L3('paket', 'paid', 'платных') : '',
    p.hed ? p.hed + ' ' + L3('hediye', 'gift', 'подарочных') : '',
    p.man ? p.man + ' ' + L3('manuel', 'manual', 'ручных') : ''
  ]
    .filter(Boolean)
    .join(' + ');
}
export function dersDusAc() {
  DD.acik.clear();
  openRaporSayfa('ders-dus', 'ders_dus_baslik', renderDersDus);
}
function renderDersDus() {
  var el = document.getElementById('ders-dus-content');
  if (!el) return;
  var l = [];
  S.siniflar.forEach(function (si) {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || []).forEach(function (k) {
      if (k.tip !== 'paket') return;
      var og = S.ogrenciler.find(function (o) {
        return o.id === k.ogrenciId;
      });
      if (!og || (og.durum || 'aktif') !== 'aktif') return;
      var h = hesaplaKayit(og.id, si.id);
      if (h && h.hak >= 1) l.push({ og: og, si: si, hak: h.hak, donuk: !!k.donduruldu });
    });
  });
  l.sort(function (a, b) {
    return b.hak - a.hak || ddAd(a.og).localeCompare(ddAd(b.og), 'tr');
  });
  DD.liste = l;
  if (!document.getElementById('dd-ara') || el.dataset.dil !== LANG) {
    el.dataset.dil = LANG;
    el.innerHTML =
      '<div class="dd-not">' +
      L3(
        'Fazla dersi olan öğrenciyi seçin. Ders eklemek için Ödeme Ekle’den hediye ders girin.',
        'Pick the student with extra lessons. To add lessons, enter gift lessons in Add Payment.',
        'Выберите ученика с лишними уроками. Чтобы добавить уроки, внесите подарочные через оплату.'
      ) +
      '</div>' +
      '<div class="search-wrap"><input id="dd-ara" type="text" autocomplete="off" placeholder="' +
      L3('İsim / telefon ara', 'Search name / phone', 'Поиск по имени / телефону') +
      '" oninput="ddListe();toggleClear(\'dd-ara-clear\',this.value)"/><button type="button" class="search-clear" id="dd-ara-clear" aria-label="✕" onclick="document.getElementById(\'dd-ara\').value=\'\';toggleClear(\'dd-ara-clear\',\'\');ddListe()">✕</button><span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;pointer-events:none;">🔍</span></div><div id="dd-liste"></div>';
  }
  ddListe();
}
/** @param {string} x */
function ddNorm(x) {
  return String(x || '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
export function ddListe() {
  var el = document.getElementById('dd-liste');
  if (!el) return;
  var q = ddNorm(document.getElementById('dd-ara').value).trim(),
    r = q.replace(/\D/g, '');
  var l = DD.liste.filter(function (x) {
    return (
      !q ||
      ddNorm(ddAd(x.og)).indexOf(q) >= 0 ||
      (r.length >= 3 &&
        String(x.og.tel || '')
          .replace(/\D/g, '')
          .indexOf(r) >= 0)
    );
  });
  if (!l.length) {
    el.innerHTML =
      '<div class="empty" style="padding:28px 0;"><div class="empty-icon">📋</div><div class="empty-text">' +
      L3('Dersi olan öğrenci bulunamadı', 'No student with lessons found', 'Ученики с уроками не найдены') +
      '</div></div>';
    return;
  }
  // Açık sınıflar güne, saate göre; aramada eşleşen sınıflar kendiliğinden açılır
  var gun = function (si) {
    var g = SINIF_GUNLER.indexOf(si.gun);
    return g < 0 ? 99 : g;
  };
  var sn = S.siniflar
    .filter(function (si) {
      return l.some(function (x) {
        return x.si.id === si.id;
      });
    })
    .sort(function (a, b) {
      return (
        gun(a) - gun(b) || saatSiraDegeri(a.saat) - saatSiraDegeri(b.saat) || String(a.ad).localeCompare(b.ad, 'tr')
      );
    });
  el.innerHTML = sn
    .map(function (si) {
      var og = l.filter(function (x) {
          return x.si.id === si.id;
        }),
        acik = !!q || DD.acik.has(si.id);
      return (
        '<div class="dd-grup" style="--k:' +
        RENK_BAR[S.siniflar.indexOf(si) % RENK_BAR.length] +
        ';"><div class="dd-bas" role="button" onclick="ddGrup(\'' +
        si.id +
        '\')"><span class="dd-orta dd-ad">' +
        waHtmlEsc(si.ad) +
        '</span><span class="dd-adet">' +
        ogrenciAdet(og.length) +
        '</span><span class="dd-ok" style="transform:rotate(' +
        (acik ? 90 : 0) +
        'deg);">›</span></div>' +
        (acik
          ? '<div class="dd-ic">' +
            og
              .map(function (x) {
                var c = x.og.cinsiyet;
                return (
                  '<button type="button" class="dd-satir" onclick="dersDusSec(\'' +
                  si.id +
                  "','" +
                  x.og.id +
                  '\')"><span class="dd-orta"><span class="dd-ad og-ad-r ' +
                  (c === 'e' ? 'og-ad-e' : c === 'k' ? 'og-ad-k' : '') +
                  '" style="display:block;">' +
                  waHtmlEsc(ddAd(x.og)) +
                  '</span>' +
                  (x.donuk ? '<span class="dd-alt" style="display:block;">' + t('donduruldu') + '</span>' : '') +
                  '</span><span class="badge badge-cyan">' +
                  ddDers(x.hak) +
                  '</span><span class="dd-ok">›</span></button>'
                );
              })
              .join('') +
            '</div>'
          : '') +
        '</div>'
      );
    })
    .join('');
}
export function ddGrup(id) {
  if (!DD.acik.delete(id)) DD.acik.add(id);
  ddListe();
}
/** @param {string} siId @param {string} ogId */
export function dersDusSec(siId, ogId) {
  if (!yazabilir('odeme')) {
    showToast(YAZMA_RED_MESAJ, 'error');
    return;
  }
  DD.sec = [siId, ogId];
  DD.n = 1;
  var og = S.ogrenciler.find(function (o) {
      return o.id === ogId;
    }),
    si = S.siniflar.find(function (x) {
      return x.id === siId;
    });
  if (!og || !si) return;
  document.getElementById('dd-baslik').textContent = ddAd(og);
  document.getElementById('dd-icerik').innerHTML =
    '<div class="dd-et">' +
    waHtmlEsc(si.ad) +
    '</div>' +
    '<div class="dd-kutu"><div class="dd-et" style="text-align:center;">' +
    L3('Kaç ders düşülsün?', 'How many lessons to remove?', 'Сколько уроков списать?') +
    '</div><div class="dd-say"><button type="button" class="btn btn-ghost" id="dd-az" aria-label="−" onclick="ddAdet(-1)">−</button><b id="dd-n">1</b><button type="button" class="btn btn-ghost" id="dd-cok" aria-label="+" onclick="ddAdet(1)">+</button></div></div>' +
    '<div class="dd-kutu" id="dd-ozet"></div>' +
    '<div class="field" style="margin-top:8px;"><label for="dd-neden">' +
    L3('Neden', 'Reason', 'Причина') +
    '</label><input id="dd-neden" type="text" maxlength="120" autocomplete="off" placeholder="' +
    L3('Örn. fazla ders yazılmış', 'E.g. extra lesson was entered', 'Напр. записан лишний урок') +
    '"/></div>' +
    '<button class="btn btn-accent" id="dd-kaydet" style="width:100%;padding:13px;margin-top:8px;" onclick="dersDusKaydet()"></button>';
  ddAdet(0);
  openModal('m-ders-dus');
}
/** @param {number} d */
export function ddAdet(d) {
  var s = DD.sec,
    h = hesaplaKayit(s[1], s[0]),
    mx = (h && h.hak) || 0;
  DD.n = Math.max(1, Math.min(mx, DD.n + d));
  var p = dersDusPlan(s[0], s[1], DD.n),
    b = function (x, hak) {
      return ddDers(hak) + (hak > 0 ? ' · ' + bitisKisa(x.bitisTarih) : '');
    };
  document.getElementById('dd-n').textContent = DD.n;
  document.getElementById('dd-az').disabled = DD.n <= 1;
  document.getElementById('dd-cok').disabled = DD.n >= mx;
  document.getElementById('dd-ozet').innerHTML =
    p && p.uygun
      ? '<div class="dd-fark"><span>' +
        L3('Şu an', 'Now', 'Сейчас') +
        '</span><b>' +
        b(p.once, p.once.hak) +
        '</b></div><div class="dd-fark"><span>' +
        L3('Yeni', 'After', 'Станет') +
        '</span><b style="color:var(--amber);">' +
        b(p.sonra, /** @type {HakSonucu} */ (p.sonra).hak || 0) +
        '</b></div>' +
        '<div class="dd-fark"><span>' +
        L3('Düşecek ders', 'Removed from', 'Спишется') +
        '</span><b>' +
        ddTur(p) +
        '</b></div>' +
        (p.ucret
          ? '<div class="dd-et" style="margin:6px 0 0;line-height:1.45;">' +
            L3(
              'Düşülen dersin ücreti (' + tlDd(p.ucret) + ') bugünün dönemine, eğitmen hak edişine yazılır.',
              'The fee for the removed lessons (' +
                tlDd(p.ucret) +
                ') is credited to the instructor for today’s period.',
              'Оплата списанных уроков (' + tlDd(p.ucret) + ') засчитывается педагогу в текущем периоде.'
            ) +
            '</div>'
          : '')
      : '<div class="dd-fark"><span>' +
        L3('Bu sayıda ders düşülemiyor.', 'This many lessons cannot be removed.', 'Столько уроков списать нельзя.') +
        '</span></div>';
  var k = document.getElementById('dd-kaydet');
  k.disabled = !(p && p.uygun);
  k.textContent = L3(
    DD.n + ' Ders Düş',
    'Remove ' + DD.n + ' Lesson' + (DD.n > 1 ? 's' : ''),
    'Списать уроков: ' + DD.n
  );
}
export function dersDusKaydet() {
  var s = DD.sec,
    neden = document.getElementById('dd-neden').value.trim();
  if (!neden) {
    showToast(L3('Neden yazın', 'Enter a reason', 'Укажите причину'), 'error');
    document.getElementById('dd-neden').focus();
    return;
  }
  var p = /** @type {any} */ (dersDusPlan(s[0], s[1], DD.n));
  if (!p || !p.uygun) return;
  var og = S.ogrenciler.find(function (o) {
    return o.id === s[1];
  });
  confirm_(
    L3('Ders Düşülsün mü?', 'Remove Lessons?', 'Списать уроки?'),
    ddAd(og) +
      ' · ' +
      /** @type {Sinif} */ (p.si).ad +
      '\n' +
      ddDers(p.once.hak) +
      ' → ' +
      ddDers(/** @type {HakSonucu} */ (p.sonra).hak || 0),
    async function () {
      if (DD.mesgul) return;
      DD.mesgul = true;
      setSyncing(true);
      try {
        await dersDusYaz(s[0], s[1], p.n, neden);
        closeModal('m-ders-dus');
        renderAll();
        renderDersDus();
        showToast(L3('Ders düşüldü ✓', 'Lessons removed ✓', 'Уроки списаны ✓'), 'success');
      } catch (e) {
        showToast(L3('Düşülemedi: ', 'Not removed: ', 'Не удалось: ') + e.message, 'error');
      }
      setSyncing(false);
      DD.mesgul = false;
    },
    false,
    L3('Ders Düş', 'Remove', 'Списать')
  );
}
