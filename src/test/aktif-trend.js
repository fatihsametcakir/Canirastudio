import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ogKartBilgiAc } from '../ana-sayfa/ogrenci-dagilimi.js';
import { L3, LC } from '../dil/ceviri.js';
import { TRANSLATIONS } from '../dil/sozluk.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';

// AKTİF ÖĞRENCİ TRENDİ (Fatih 31 Aralık 00:54; onay bekliyor, canlıya alınınca src/ana-sayfa/ altına taşınır).
// Yalnız okur, hiçbir kayda ve hesaba dokunmaz. Her ayın son günü kaç kişi aktifti:
//   başlangıç  = ilk ödeme / özel ders / yoklama / sınıfa giriş / kayıt tarihinin en erkeni
//   ara verme  = öğrenci geçmişindeki 'pasif' → 'aktif' günleri; kaydı olmayan eskilerde son paketin bittiği gün
//   bugün      = Aktif Öğrenci kartındaki sayının aynısı
// Pasife alma kayıtları tutulmaya başlamadan önceki aylar 'yaklaşık'tır (≈)
const GUN = 86400000,
  ARA = 56; // iki ödenmiş dönem arasında 8 haftadan uzun boşluk: kayıt yoksa ara vermiş sayılır
/** @param {number} ms @returns {Tarih} */
const gunYaz = ms => {
  const d = new Date(ms);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
/** @param {Tarih} t @param {number} n @returns {Tarih} */
const gunEkle = (t, n) => {
  const d = new Date(t + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return gunYaz(d.getTime());
};
/** @param {any} t @returns {Tarih} */
const temizGun = t => (/^\d{4}-\d{2}-\d{2}/.test(String(t || '')) ? String(t).slice(0, 10) : '');

// Öğrencinin geldiğini gösteren izler: [başlangıç, karşıladığı son günün ertesi]
function trendIzleri() {
  /** @type {Record<string, [Tarih, Tarih][]>} */
  const iz = {};
  /** @param {string | undefined} id @param {any} t @param {number} gun */
  const ekle = (id, t, gun) => {
    const g = temizGun(t);
    if (id && g) (iz[id] = iz[id] || []).push([g, gunEkle(g, gun)]);
  };
  (S.odemeler || []).forEach(o =>
    ekle(
      o.ogrenciId,
      o.tarih,
      7 * (o.dersSayisiOzel || (o.odTip === 'tekders' ? 1 : 4 * Math.max(1, (o.aylar || []).length)))
    )
  );
  (S.ozelPaketler || []).forEach(p => ekle(p.ogrenciId, p.tarih, 28));
  (S.ozelSeanslar || []).forEach(s => ekle(s.ogrenciId, s.tarih, 28));
  (S.yoklamalar || []).forEach(y => ekle(y.ogrenciId, y.tarih, 7));
  Object.values(iz).forEach(l => l.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
  return iz;
}
/** Bir öğrencinin aktif olmadığı aralıklar [ilk gün, yeniden aktif olduğu gün) ve başlangıcı
 * @param {Ogrenci} og @param {[Tarih, Tarih][]} iz @param {GecmisOlay[]} olaylar @param {Tarih[]} girisler @param {Tarih} bugun */
function trendOmru(og, iz, olaylar, girisler, bugun) {
  const aktif = (og.durum || 'aktif') === 'aktif',
    SON = '9999-12-31';
  const adaylar = [...iz.map(x => x[0]), ...girisler, og._ct ? gunYaz(og._ct) : ''].filter(Boolean).sort();
  let bas = adaylar[0] || (aktif ? bugun : SON);
  if (aktif && bas > bugun) bas = bugun;
  /** t gününe kadarki izlerin karşıladığı son gün @param {Tarih} t */
  const izSonu = t => iz.filter(x => x[0] < t).reduce((m, x) => (x[1] > m ? x[1] : m), '');
  /** @type {[Tarih, Tarih][]} */
  const ara = [];
  let acik = /** @type {Tarih | null} */ (null);
  let pasifGordu = false;
  olaylar.forEach(e => {
    if (e.olay === 'pasif') {
      const a = acik,
        d = a && iz.find(x => x[0] > a && x[0] < e.tarih); // aktife alma kaydı eksik: arada yeniden ödemiş
      if (a && d) ara.push([a, d[0]]);
      if (!a || d) acik = e.tarih;
      pasifGordu = true;
    } else if (acik) {
      ara.push([acik, e.tarih]);
      acik = null;
    } else if (!pasifGordu) {
      const s = izSonu(e.tarih); // pasife alınma günü kayıtlı değil
      if (s && s < e.tarih) ara.push([s, e.tarih]);
    }
  });
  if (!aktif) {
    if (!acik) acik = og.pasifTarih ? gunYaz(og.pasifTarih) : izSonu(SON) || bas;
    ara.push([acik > bugun ? bugun : acik, SON]);
  } else if (acik) {
    const a = acik,
      d = iz.find(x => x[0] > a);
    ara.push([a, d && d[0] < bugun ? d[0] : bugun]);
  }
  // Kaydı hiç tutulmamış eski ara vermeler: iki paket arasında uzun boşluk, arada pasif ya da dondurma kaydı yok
  let son = /** @type {Tarih} */ ('');
  iz.forEach(x => {
    const s = son;
    if (
      s &&
      gunEkle(s, ARA) < x[0] &&
      !ara.some(a => a[0] < x[0] && a[1] > s) &&
      !(S.ogrenciGecmisi || []).some(
        e => e.ogrenciId === og.id && /^(dondur|coz)/.test(e.olay) && e.tarih >= bas && e.tarih <= x[0]
      )
    )
      ara.push([s, x[0]]);
    if (x[1] > son) son = x[1];
  });
  return { bas, ara };
}
/** Ay ay aktif öğrenci sayısı; son ay = bugün. En çok 24 ay
 * @returns {{ key: string, gun: Tarih, sayi: number, gelen: number, ayrilan: number, yaklasik: boolean }[]} */
export function aktifTrendHesapla() {
  const simdi = simdikiZaman(),
    bugun = gunYaz(simdi.getTime()),
    iz = trendIzleri();
  /** @type {Record<string, GecmisOlay[]>} */
  const olay = {};
  /** @type {Record<string, Tarih[]>} */
  const giris = {};
  let ilkKayit = Infinity;
  (S.ogrenciGecmisi || []).forEach(e => {
    if (!temizGun(e.tarih)) return;
    if (e.olay === 'giris') (giris[e.ogrenciId] = giris[e.ogrenciId] || []).push(e.tarih);
    if (e.olay !== 'pasif' && e.olay !== 'aktif') return;
    (olay[e.ogrenciId] = olay[e.ogrenciId] || []).push(e);
    if (e.olusturma && e.olusturma < ilkKayit) ilkKayit = e.olusturma;
  });
  Object.values(olay).forEach(l =>
    l.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : (a.olusturma || 0) - (b.olusturma || 0)))
  );
  const kisiler = S.ogrenciler
    .filter(o => !o.asistan)
    .map(o => ({
      simdiAktif: ogSayilanAktifMi(o),
      ...trendOmru(o, iz[o.id] || [], olay[o.id] || [], giris[o.id] || [], bugun)
    }));
  const kesinAy = ilkKayit === Infinity ? '9999-12' : gunYaz(ilkKayit).slice(0, 7);
  const aylar = [];
  /** @type {boolean[] | null} */
  let once = null;
  for (let i = 24; i >= 0; i--) {
    const sonGun = gunYaz(new Date(simdi.getFullYear(), simdi.getMonth() - i + 1, 0, 12).getTime()),
      gun = i ? sonGun : bugun;
    const var1 = kisiler.map(k => (i ? k.bas <= gun && !k.ara.some(a => a[0] <= gun && gun < a[1]) : k.simdiAktif));
    const o = once,
      key = sonGun.slice(0, 7);
    if (o)
      aylar.push({
        key,
        gun,
        sayi: var1.filter(Boolean).length,
        gelen: var1.filter((v, n) => v && !o[n]).length,
        ayrilan: var1.filter((v, n) => !v && o[n]).length,
        yaklasik: !!i && key <= kesinAy
      });
    once = var1;
  }
  const ilk = aylar.findIndex(a => a.sayi > 0);
  return ilk < 0 ? [] : aylar.slice(ilk);
}

/** @param {string} key @param {boolean} [yil] */
const ayAdi = (key, yil) => {
  const d = new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, 1),
    a = d.toLocaleDateString(LC(), { month: 'long' });
  return a.charAt(0).toLocaleUpperCase(LC()) + a.slice(1) + (yil ? ' ' + d.getFullYear() : '');
};
/** @param {ReturnType<typeof aktifTrendHesapla>} L */
function trendCizimi(L) {
  const SL = 64,
    W = Math.max(296, L.length * SL),
    H = 176,
    UST = 26,
    ALT = 40,
    sl = W / L.length;
  const s = L.map(a => a.sayi),
    mx = Math.max(...s),
    mn = Math.max(0, Math.min(...s) - Math.max(2, Math.round((mx - Math.min(...s)) * 0.25)));
  const X = /** @param {number} i */ i => +(sl * i + sl / 2).toFixed(1),
    Y = /** @param {number} v */ v => +(UST + (1 - (v - mn) / Math.max(1, mx - mn)) * (H - UST - ALT)).toFixed(1);
  let c = '';
  L.forEach((a, i) => {
    const b = L[i + 1];
    if (b)
      c += `<line x1="${X(i)}" y1="${Y(a.sayi)}" x2="${X(i + 1)}" y2="${Y(b.sayi)}" stroke="var(--green)" stroke-width="2.5" stroke-linecap="round"${a.yaklasik ? ' stroke-dasharray="2 6"' : ''}/>`;
  });
  L.forEach((a, i) => {
    const son = i === L.length - 1;
    c +=
      `<circle cx="${X(i)}" cy="${Y(a.sayi)}" r="${son ? 5.5 : 4}" fill="${a.yaklasik ? 'var(--surface)' : 'var(--green)'}" stroke="var(--green)" stroke-width="2"/>` +
      `<text x="${X(i)}" y="${Y(a.sayi) - 11}" text-anchor="middle" font-size="${son ? 13 : 12}" font-weight="${son ? 700 : 600}" fill="var(--text)">${a.sayi}</text>` +
      `<text x="${X(i)}" y="${H - 20}" text-anchor="middle" font-size="10.5" fill="var(--text2)" font-weight="${son ? 700 : 400}">${ayAdi(a.key)}<tspan x="${X(i)}" dy="13" font-size="10">${a.key.slice(0, 4)}</tspan></text>`;
  });
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;"><line x1="0" y1="${H - ALT}" x2="${W}" y2="${H - ALT}" stroke="var(--border2)"/>${c}</svg>`;
}
/** @param {string} ad @param {string} deger @param {string} [renk] */
const kutu = (ad, deger, renk) =>
  `<div style="min-width:0;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:7px 8px;text-align:center;"><div style="font-size:10.5px;color:var(--text3);white-space:nowrap;">${ad}</div><div style="font-size:18px;font-weight:700;line-height:1.3;white-space:nowrap;color:${renk || 'var(--text)'};">${deger}</div></div>`;
/** @param {Event} [ev] */
export function aktifTrendAc(ev) {
  if (ev) ev.stopPropagation();
  const eski = document.getElementById('og-kart-bilgi');
  if (eski) eski.remove();
  ogKartBilgiAc(); // aynı pencere (zemin, geri tuşu, dışına dokununca kapanma); içi ekrana gelmeden değişir
  const ov = document.getElementById('og-kart-bilgi'),
    p = /** @type {HTMLElement | null} */ (ov && ov.querySelector('.ogb'));
  if (!p) return;
  const L = aktifTrendHesapla(),
    son = L[L.length - 1],
    ilk = L[0];
  const fark = L.length > 1 ? son.sayi - ilk.sayi : 0,
    enCok = L.reduce((m, a) => (a.sayi >= m.sayi ? a : m), son),
    yak = L.some(a => a.yaklasik);
  const satirlar = [...L]
    .reverse()
    .map(
      (a, i) =>
        `<div class="at-satir" style="display:grid;grid-template-columns:minmax(0,1fr) 56px 56px 44px;align-items:center;gap:4px;padding:6px 10px;font-size:12.5px;${i ? 'border-top:1px solid var(--border);' : ''}"><span style="white-space:nowrap;color:var(--text);">${ayAdi(a.key, true)}</span>` +
        `<span style="text-align:center;color:${a.gelen && a !== ilk ? 'var(--green)' : 'var(--text3)'};">${a.gelen && a !== ilk ? '+' + a.gelen : '–'}</span><span style="text-align:center;color:${a.ayrilan ? 'var(--accent)' : 'var(--text3)'};">${a.ayrilan ? '−' + a.ayrilan : '–'}</span>` +
        `<b style="text-align:right;font-weight:700;color:var(--text);">${a.yaklasik ? '≈' : ''}${a.sayi}</b></div>`
    )
    .join('');
  p.innerHTML =
    `<div style="font-size:16px;font-weight:700;color:var(--text);">${L3('Aktif Öğrenci Trendi', 'Active Student Trend', 'Динамика учеников')}</div>` +
    `<div style="font-size:11.5px;color:var(--text3);margin:2px 0 10px;">${L3('Her ayın son günündeki kişi sayısı, son nokta bugün', 'People on the last day of each month, last point is today', 'Число людей на конец месяца, в конце сегодня')}</div>` +
    (L.length < 2
      ? `<div style="padding:24px 8px;text-align:center;font-size:13px;color:var(--text2);">${L3('Grafik için en az iki aylık kayıt gerekiyor.', 'At least two months of records are needed.', 'Нужны данные минимум за два месяца.')}</div>`
      : `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-bottom:4px;">` +
        kutu(L3('Bugün', 'Today', 'Сегодня'), String(son.sayi)) +
        kutu(
          L3('{n} Ayda', 'In {n} Months', 'За {n} мес.').replace('{n}', String(L.length - 1)),
          (fark > 0 ? '+' : fark < 0 ? '−' : '') + Math.abs(fark),
          fark > 0 ? 'var(--green)' : fark < 0 ? 'var(--accent)' : ''
        ) +
        kutu(L3('En Yüksek', 'Highest', 'Максимум'), String(enCok.sayi)) +
        `</div><div class="at-graf" style="overflow-x:auto;overscroll-behavior-x:contain;border:1px solid var(--border2);border-radius:var(--radius-sm);background:var(--surface2);margin-bottom:4px;">${trendCizimi(L)}</div>` +
        `<div style="border:1px solid var(--border2);border-radius:var(--radius-sm);background:var(--surface2);"><div style="display:grid;grid-template-columns:minmax(0,1fr) 56px 56px 44px;gap:4px;padding:7px 10px 5px;font-size:10.5px;color:var(--text3);border-bottom:1px solid var(--border2);white-space:nowrap;"><span>${L3('Ay', 'Month', 'Месяц')}</span><span style="text-align:center;">${L3('Gelen', 'Joined', 'Пришли')}</span><span style="text-align:center;">${L3('Ayrılan', 'Left', 'Ушли')}</span><span style="text-align:right;">${L3('Aktif', 'Active', 'Актив.')}</span></div>${satirlar}</div>` +
        (yak
          ? `<div style="font-size:11.5px;color:var(--text3);line-height:1.5;margin-top:8px;">${L3('≈ ve kesik çizgi: yaklaşık. O aylarda pasife alma günleri henüz kaydedilmiyordu, sayı ödeme ve ders tarihlerinden hesaplandı. Silinen öğrenciler sayılmaz.', '≈ and dotted line: estimate. Deactivation dates were not recorded yet, so the number comes from payment and lesson dates. Deleted students are not counted.', '≈ и пунктир: приблизительно. Даты ухода тогда ещё не записывались, число рассчитано по оплатам и занятиям. Удалённые ученики не учтены.')}</div>`
          : '')) +
    `<button class="btn btn-accent" style="width:100%;margin-top:12px;" onclick="document.getElementById('og-kart-bilgi').remove()">${L3('Tamam', 'OK', 'ОК')}</button>`;
  p.scrollTop = 0;
  const g = p.querySelector('.at-graf');
  if (g) g.scrollLeft = g.scrollWidth;
}
// Aktif Öğrenci kartı: 'Dağılımı gör ›' yerine 'Detay' + yanında küçük kare grafik düğmesi (Fatih 31 Aralık 01:08).
// 'Detay' kutusu üç dilde de aynı ve en uzun yazıya (Details / Детали) yetecek genişliktedir, yazı küçülmez
export function baslat() {
  TRANSLATIONS.tr.og_dagilim_gor = 'Detay';
  const pil = /** @type {HTMLElement | null} */ (document.querySelector('.stat-card.s1 > .og-bilgi-pil'));
  if (!pil) return;
  const yazi = /** @type {HTMLElement} */ (pil.firstElementChild);
  yazi.textContent = 'Detay';
  if (pil.lastElementChild !== yazi) /** @type {Element} */ (pil.lastElementChild).remove();
  const ORTAK =
    'box-sizing:border-box;height:26px;margin:0;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;';
  pil.style.cssText = ORTAK + 'width:52px;padding:0;font-size:11px;';
  const d = document.createElement('div');
  d.id = 'at-dugmeler';
  d.style.cssText = 'grid-column:2;justify-self:end;display:flex;align-items:center;gap:4px;margin-right:-7px;';
  pil.replaceWith(d);
  d.appendChild(pil);
  d.insertAdjacentHTML(
    'beforeend',
    `<button type="button" class="og-bilgi-pil" id="at-dugme" aria-label="Aktif Öğrenci Trendi" style="${ORTAK}width:26px;padding:0;" onclick="aktifTrendAc(event)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-9M15 6h6v6"/></svg></button>`
  );
}
