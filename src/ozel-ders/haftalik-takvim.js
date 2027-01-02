import { sayfaAcilinca } from '../ortak/gezinme.js';
import { otHucreTikla } from './ders-planlama.js';
import { renderOzel } from './ozel-dersler-ekrani.js';
import { otOtoDusKontrol } from './saat-islemleri.js';
import { seansKisi } from './seans-kisi.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { otTarihStr } from '../cekirdek/tarih.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { egitmenRenk } from '../ortak/renkler.js';
import { OZEL_SEKME, ata_OZEL_SEKME } from './durum.js';
import { PORTAL_OG_ID } from '../portal/durum.js';
import { studyoAd, studyoKisa, studyoRenk, studyoSecenekleri, studyoTumListe } from '../sube/studyo-verisi.js';
import { fmtSaat } from '../ortak/metin.js';

// ── ÖZEL DERS HAFTALIK TAKVİM ──────────────────────────
/** @param {Date} d */
function otGetMonday(d) {
  const x = new Date(d);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}
let OT_WEEK_START;
/** @param {number} dir */
export function otHaftaDegistir(dir) {
  OT_WEEK_START = new Date(OT_WEEK_START.getTime() + dir * 7 * 86400000);
  renderOzelTakvim();
}
let OT_EGITMEN = 'hepsi',
  OT_STUDYO = 'hepsi';
/** @param {string} v */
export function otStudyoSec(v) {
  OT_STUDYO = v;
  renderOzelTakvim();
}
/** @param {string} v */
export function otEgitmenSec(v) {
  OT_EGITMEN = v;
  renderOzelTakvim();
}
/** @param {string} k @param {boolean} [haftaSifirla] */
export function ozelSekme(k, haftaSifirla) {
  ata_OZEL_SEKME(k);
  const tk = k === 'takvim';
  {
    const es = document.getElementById('ot-egitmen-sel');
    if (es) es.style.display = tk ? '' : 'none';
  }
  {
    const k = document.getElementById('ozel-og-eg-kutu');
    if (k && tk) k.style.display = 'none';
  }
  const l = document.getElementById('ozel-list'),
    b = document.getElementById('ozel-takvim-blok');
  if (l) l.style.display = tk ? 'none' : '';
  if (b) b.style.display = tk ? '' : 'none';
  const bl = document.getElementById('ozsek-liste'),
    bt = document.getElementById('ozsek-takvim');
  if (bl) bl.classList.toggle('active', !tk);
  if (bt) bt.classList.toggle('active', tk);
  if (tk) {
    if (haftaSifirla) OT_WEEK_START = otGetMonday(simdikiZaman());
    renderOzelTakvim();
    otBugunuGoster();
  } else renderOzel();
}
// Takvim yatay kaydırılabilir: açılınca bugünün sütunu görünür olsun (Pazartesi başta, Pazar sonda kalır)
let OT_BUGUN_BEKLE = false;
/** @param {Oge} kap */
function otKaydirIpucu(kap) {
  let ip = document.getElementById('ot-kaydir-ipucu');
  if (!ip) {
    ip = document.createElement('div');
    ip.id = 'ot-kaydir-ipucu';
    ip.style.cssText = 'display:none;font-size:11px;color:var(--text3);text-align:center;margin:4px 0;';
    ip.textContent = L3(
      '‹ Önceki günler için sağa kaydır',
      '‹ Swipe right to see earlier days',
      '‹ Проведите вправо, чтобы увидеть предыдущие дни'
    );
    const lb = document.getElementById('ot-hafta-label');
    const sat = lb && lb.parentNode;
    if (sat && sat.parentNode) sat.parentNode.insertBefore(ip, sat.nextSibling);
  }
  if (!kap._ipucuDinle) {
    kap._ipucuDinle = true;
    kap.addEventListener('scroll', () => otKaydirIpucu(kap), { passive: true });
  }
  ip.style.display = 'none'; // ipucu yazısı kaldırıldı (altındaki tablolar yer değiştiriyordu)
}
// 'Bugün' düğmesi: bugünün haftasındaysak takvim yeniden çizilmez, yalnızca bugünün sütununa kaydırılır; başka haftadaysak o haftaya dönülür (yeniden çizim)
export function otBugunGit() {
  const bu = otGetMonday(simdikiZaman());
  const kap = document.querySelector('#ozel-takvim-blok .yatay-kaydirma-alani');
  const h = document.querySelectorAll('#ot-grid .ot-gun-header')[(simdikiZaman().getDay() + 6) % 7];
  if (OZEL_SEKME === 'takvim' && OT_WEEK_START.getTime() === bu.getTime() && kap && h) {
    const x = Math.max(0, h.offsetLeft - 44);
    try {
      kap.scrollTo({ left: x, behavior: 'smooth' });
    } catch (e) {
      kap.scrollLeft = x;
    }
    return;
  }
  ozelSekme('takvim', true);
}
function otBugunuGoster() {
  const kap = document.querySelector('#ozel-takvim-blok .yatay-kaydirma-alani');
  if (!kap) return;
  OT_BUGUN_BEKLE = true;
  const dene = () => {
    const basliklar = document.querySelectorAll('#ot-grid .ot-gun-header');
    if (!basliklar.length) return;
    const idx = (simdikiZaman().getDay() + 6) % 7; // Pzt=0 ... Paz=6
    const h = basliklar[idx];
    if (!h) return;
    kap.scrollLeft = Math.max(0, h.offsetLeft - 44);
    otKaydirIpucu(kap);
  };
  dene();
  requestAnimationFrame(dene);
  [250, 600, 1200].forEach(t => setTimeout(dene, t)); // sayfa geçişi / veri yüklemesi sonrası da bugün solda kalsın
  setTimeout(() => {
    OT_BUGUN_BEKLE = false;
  }, 1300);
}
// Özel ders takvimi blok rengi: kadın pembe, erkek mavi, asistan turuncu (eğitmen rengi sol şeritte gösterilir)
function otCinsiyetRenk(og) {
  if (!og) return '#5c5a78';
  if (og._egitmen) return '#a78bfa';
  if (og.asistan) return '#fb923c';
  if (og.cinsiyet === 'e') return '#60a5fa';
  if (og.cinsiyet === 'k') return '#f472b6';
  return '#9a98b8';
} // sarı/turuncu/kırmızıya yakın tonlar yok (asistan turuncu)
const OT_GUN_ADLARI_MAP = {
  tr: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
};
function OT_GUN_ADLARI_F() {
  return OT_GUN_ADLARI_MAP[LANG] || OT_GUN_ADLARI_MAP.tr;
}
const OT_BASLANGIC = 9,
  OT_BITIS = 22; // 09:00 - 22:00
const OT_TOPLAM_SLOT = (OT_BITIS - OT_BASLANGIC) * 2; // yarım saatlik slot sayısı
/** @param {string | undefined} saatStr */
function otSlotIndex(saatStr) {
  const parts = (saatStr || '').split(':');
  const h = parseInt(parts[0]),
    m = parseInt(parts[1] || '0');
  if (isNaN(h)) return null;
  return Math.round((h * 60 + m - OT_BASLANGIC * 60) / 30);
}
// Uzun isim dar blokta stüdyo rozetinin altına taşmasın: puntoyu küçült, rozetin altından başlat
/** @param {string} ad @param {number} kolon */
function otAdStil(ad, kolon) {
  const k = Math.max(1, kolon || 1),
    enUzunKelime = Math.max(0, ...(ad || '').split(/\s+/).map(x => x.length));
  const u = Math.max((ad || '').length * k, enUzunKelime * k * 1.6);
  if (u <= 9) return '';
  const f = u > 30 ? 6.5 : u > 22 ? 7.5 : 8.5;
  return ` style="font-size:${f}px;padding-top:12px;line-height:1.1;"`;
}
/** @param {number | undefined} sure */
function otSureSlot(sure) {
  return Math.max(1, Math.round((sure || 1) / 0.5));
}
/** @param {number} slotIdx */
function saatFromSlot(slotIdx) {
  const dk = OT_BASLANGIC * 60 + slotIdx * 30;
  return String(Math.floor(dk / 60)).padStart(2, '0') + ':' + String(dk % 60).padStart(2, '0');
}
export let /** @type {any} */ OT_LP_TIMER = null,
  OT_LP_TETIKLENDI = false;
/** @param {string} tarih @param {string} saat */
export function otLpBaslat(tarih, saat) {
  OT_LP_TETIKLENDI = false;
  clearTimeout(OT_LP_TIMER);
  OT_LP_TIMER = setTimeout(() => {
    OT_LP_TETIKLENDI = true;
    if (navigator.vibrate)
      try {
        navigator.vibrate(15);
      } catch (e) {}
    otHucreTikla(tarih, saat);
  }, 480);
}
export function otLpBitir() {
  clearTimeout(OT_LP_TIMER);
}
export function renderOzelTakvim() {
  const gridEl = document.getElementById('ot-grid');
  if (!gridEl) return;
  if (!PORTAL_OG_ID) otOtoDusKontrol();
  const labelEl = document.getElementById('ot-hafta-label');
  const legendEl = document.getElementById('ot-legend');
  const gunler = Array.from({ length: 7 }, (_, i) => new Date(OT_WEEK_START.getTime() + i * 86400000));
  const ilkGun = gunler[0],
    sonGun = gunler[6];
  /** @param {Date} d */
  const gunAy = d => d.toLocaleDateString(LC(), { day: 'numeric', month: 'long' }); // uzun ay adı, dile uygun çekim (ноября)
  labelEl.textContent = `${gunAy(ilkGun)} – ${gunAy(sonGun)}`;

  // Eğitmen seçim kutusu (Tüm eğitmenler / tek eğitmen)
  if (OT_EGITMEN !== 'hepsi' && !S.egitmenler.some(e => e.id === OT_EGITMEN)) OT_EGITMEN = 'hepsi';
  {
    const es = document.getElementById('ot-egitmen-sel');
    if (es) {
      es.innerHTML =
        '<option value="hepsi">' +
        L3('Tüm eğitmenler', 'All instructors', 'Все преподаватели') +
        '</option>' +
        [...S.egitmenler]
          .sort((a, b) => (a.ad || '').localeCompare(b.ad || '', 'tr'))
          .map(e => `<option value="${e.id}">${e.ad}</option>`)
          .join('');
      es.value = OT_EGITMEN;
    }
  }
  {
    const ss = document.getElementById('ot-studyo-sel');
    if (ss) {
      if (OT_STUDYO !== 'hepsi' && !studyoTumListe().some(x => String(x.id) === String(OT_STUDYO))) OT_STUDYO = 'hepsi';
      ss.innerHTML = studyoSecenekleri(
        '<option value="hepsi">' +
          (LANG === 'en'
            ? innerWidth < 420
              ? 'Studios'
              : 'All studios'
            : LANG === 'ru'
              ? innerWidth < 420
                ? 'Студии'
                : 'Все студии'
              : innerWidth < 420
                ? 'Stüdyolar'
                : 'Tüm stüdyolar') +
          '</option>'
      );
      ss.value = String(OT_STUDYO);
    }
  }
  // Renk boncukları: blok rengi cinsiyeti/asistanı gösterir
  legendEl.innerHTML = [
    ['#f472b6', t('ot_kadin')],
    ['#60a5fa', t('ot_erkek')],
    ['#fb923c', t('ot_asistan')],
    ['#a78bfa', t('egitmen') + ' ★']
  ]
    .map(
      x =>
        '<span class="ot-legend-item"><span class="ot-legend-dot" style="background:' +
        x[0] +
        ';color:' +
        x[0] +
        ';"></span>' +
        x[1] +
        '</span>'
    )
    .join('');

  // Başlık satırı
  let html = `<div class="ot-kose">${t('x_saat')}</div>`;
  gunler.forEach((d, i) => {
    const bugun = otTarihStr(d) === otTarihStr(simdikiZaman());
    html += `<div class="ot-gun-header${bugun ? ' ot-bugun' : ''}" style="grid-column:${i + 2};grid-row:1;">${OT_GUN_ADLARI_F()[d.getDay()]}<div class="ot-gun-num" style="${bugun ? 'color:var(--accent);' : ''}">${d.getDate()}</div></div>`;
  });

  // Saat etiketleri (her tam saatte, 2 slot yüksekliğinde)
  for (let saat = OT_BASLANGIC; saat < OT_BITIS; saat++) {
    const slotIdx = (saat - OT_BASLANGIC) * 2;
    html += `<div class="ot-saat-label" style="grid-column:1;grid-row:${slotIdx + 2} / span 2;">${String(saat).padStart(2, '0')}:00</div>`;
  }

  // Arka plan hücreleri (tıklanabilir, yarım saatlik)
  for (let slot = 0; slot < OT_TOPLAM_SLOT; slot++) {
    const saatDk = OT_BASLANGIC * 60 + slot * 30;
    const saatStr = String(Math.floor(saatDk / 60)).padStart(2, '0') + ':' + String(saatDk % 60).padStart(2, '0');
    gunler.forEach((d, i) => {
      const tarih = otTarihStr(d);
      html += `<div class="ot-hucre${slot % 2 === 0 ? ' ot-saat-cizgi' : ''}${tarih === otTarihStr(simdikiZaman()) ? ' ot-bugun' : ''}" style="grid-column:${i + 2};grid-row:${slot + 2};" onclick="otHucreTikla('${tarih}','${saatStr}')"></div>`;
    });
  }

  // Ders blokları — süreye göre dolu, çakışanlar yan yana
  gunler.forEach((d, dayIdx) => {
    const tarih = otTarihStr(d);
    let seanslar = S.ozelSeanslar
      .filter(
        s =>
          s.tarih === tarih &&
          s.saat != null &&
          otSlotIndex(s.saat) !== null &&
          (OT_EGITMEN === 'hepsi' || s.egitmenId === OT_EGITMEN) &&
          (OT_STUDYO === 'hepsi' || String(s.studyo || 1) === String(OT_STUDYO))
      )
      .map(s => ({ ...s, _start: /** @type {number} */ (otSlotIndex(s.saat)), _span: otSureSlot(s.sure) }))
      .filter(s => s._start >= 0 && s._start < OT_TOPLAM_SLOT)
      .sort((a, b) => a._start - b._start);
    // Çakışan dersleri kolonlara ayır (yan yana göstermek için)
    const kolonBitis = [];
    seanslar.forEach(s => {
      let atandi = false;
      for (let k = 0; k < kolonBitis.length; k++) {
        if (kolonBitis[k] <= s._start) {
          /** @type {any} */ (s)._kol = k;
          kolonBitis[k] = s._start + s._span;
          atandi = true;
          break;
        }
      }
      if (!atandi) {
        /** @type {any} */ (s)._kol = kolonBitis.length;
        kolonBitis.push(s._start + s._span);
      }
    });
    const toplamKolon = Math.max(1, kolonBitis.length);
    const REZERV_YUZDE = 28; // hücrenin bir kısmı her zaman boş/tıklanabilir kalsın — yeni ders eklenebilsin diye
    seanslar.forEach(s => {
      const og = seansKisi(s.ogrenciId);
      const genislikYuzde = (100 - REZERV_YUZDE) / toplamKolon;
      const solYuzde = genislikYuzde * /** @type {any} */ (s)._kol;
      const span = Math.min(s._span, OT_TOPLAM_SLOT - s._start);
      const etiket =
        (og ? og.ad + ' ' + (og.soyad || '') : '') +
        ' · ' +
        s.saat +
        ' · ' +
        fmtSaat(s.sure || 1) +
        ' saat · ' +
        studyoAd(s.studyo || 1) +
        (s.dusuldu ? ' · düşüldü' : '');
      const adSoyad = og ? (og.ad + ' ' + (og.soyad || '')).trim() : '';
      html += `<div class="ot-block" style="grid-column:${dayIdx + 2};grid-row:${s._start + 2} / span ${span};left:${solYuzde}%;width:${genislikYuzde}%;background:${otCinsiyetRenk(og)};box-shadow:inset 5px 0 0 ${egitmenRenk(s.egitmenId)};${s.dusuldu ? 'opacity:.55;' : ''}"
        onmousedown="otLpBaslat('${tarih}','${s.saat}')" onmouseup="otLpBitir()" onmouseleave="otLpBitir()"
        ontouchstart="otLpBaslat('${tarih}','${s.saat}')" ontouchend="otLpBitir()" ontouchmove="otLpBitir()"
        onclick="event.stopPropagation();if(!OT_LP_TETIKLENDI)otSeansDetay('${s.id}')"
        title="${etiket} — uzun basarak bu saate yeni ders ekleyebilirsiniz">
        <span class="ot-block-studyo" style="background:${studyoRenk(s.studyo || 1)};color:#0d0d14;box-shadow:0 0 0 1px #0d0d14;">${studyoKisa(s.studyo || 1)}</span><span class="ot-block-adsoyad"${otAdStil(adSoyad, toplamKolon)}>${adSoyad}</span>
      </div>`;
    });
    // Dolu saatlere de yeni ders ekleyebilmek için, boş bırakılan kenar şeride
    // küçük bir "+" ipucu — her benzersiz başlangıç saatinde bir kez
    // "+" butonu dersin süresi boyunca uzar (sonraki başlangıç saatine kadar; üst üste binmesin)
    const baslangiclar = [...new Set(seanslar.map(x => x._start))].sort((a, b) => a - b);
    baslangiclar.forEach((bas, i) => {
      const ayni = seanslar.filter(x => x._start === bas);
      let span = Math.max(...ayni.map(x => x._span));
      const sonraki = baslangiclar[i + 1];
      if (sonraki != null) span = Math.min(span, sonraki - bas);
      span = Math.max(1, Math.min(span, OT_TOPLAM_SLOT - bas));
      html += `<div class="ot-ekle-ipucu" style="grid-column:${dayIdx + 2};grid-row:${bas + 2} / span ${span};margin-left:auto;width:${REZERV_YUZDE}%;" onclick="event.stopPropagation();otHucreTikla('${tarih}','${saatFromSlot(bas)}')" title="Bu saate başka bir ders ekle">+</div>`;
    });
  });

  const _kap0 = document.querySelector('#ozel-takvim-blok .yatay-kaydirma-alani');
  const _sl0 = _kap0 ? _kap0.scrollLeft : 0;
  gridEl.innerHTML = `<div class="ot-grid" style="grid-template-rows:auto repeat(${OT_TOPLAM_SLOT},20px);">${html}</div>`;
  if (_kap0 && _sl0 > 0 && !OT_BUGUN_BEKLE) _kap0.scrollLeft = _sl0; // veri yenilenince kaydırma konumu sıfırlanmasın
}

export function baslat() {
  sayfaAcilinca('ozel', () => ozelSekme('takvim', true));
  OT_WEEK_START = otGetMonday(simdikiZaman());
}
