import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, formatDate } from '../cekirdek/tarih.js';
import { LC, t } from '../dil/ceviri.js';
import { ayHesapla } from '../hesap/ay-hesabi.js';
import { odemelerIadeToplami } from '../hesap/iade.js';
import { ozelGelirKalemleri } from '../hesap/ozel-ders.js';
import { ayBilgiHazirla } from '../hesap/sinif-geliri.js';

// Gelir trendinde grup/özel ders gelirini eğitmene göre kategorize eder.
// Çift eğitmenli dersler tek eğitmene bölünmez, ikisi birlikte tek bir "ortak" kategori olur.
function egitmenKategoriKey(idler) {
  const temiz = [...new Set((idler || []).filter(Boolean))];
  if (!temiz.length) return 'atanmamis';
  if (temiz.length === 1) return temiz[0];
  return temiz.slice().sort().join('+');
}
// Eğitmen başına belirgin şekilde ayrışan renkler — aralarında ton (hue) farkı en az ~40° olacak
// şekilde seçildi, ayrıca grafikteki Net Gelir çizgisinin rengi olan cyan (#22d3ee) bilerek dışarıda
// bırakıldı ki hiçbir eğitmenin rengi net çizgisiyle karışmasın.
const EGITMEN_RENK_PALET = ['#f87171', '#fbbf24', '#4ade80', '#818cf8', '#fb7185', '#a3e635', '#60a5fa', '#e879f9'];
/** @param {string} key */
function kategoriBilgisi(key) {
  if (key === 'atanmamis') return { ad: 'Atanmamış', renk: '#6b7280' };
  if (key.includes('+')) {
    const idler = key.split('+');
    const adlar = idler
      .map(id => {
        const e = S.egitmenler.find(x => x.id === id);
        return e ? e.ad : '?';
      })
      .join(' + ');
    // Çift eğitmenli dersler için yeni bir düz renk seçmek yerine, karışıklığı önlemek amacıyla
    // ilgili iki eğitmenin kendi renklerinden çapraz çizgili bir desen oluşturuluyor — böylece
    // hem "ikisi birlikte" anlamı görsel olarak taşınıyor hem de başka bir renkle çakışma riski kalmıyor.
    const renkler = idler.map(id => {
      const idx = S.egitmenler.findIndex(x => x.id === id);
      return EGITMEN_RENK_PALET[idx >= 0 ? idx % EGITMEN_RENK_PALET.length : 0];
    });
    return { ad: adlar, renk: null, desenRenkleri: renkler, patternId: 'pat_' + key.replace(/[^a-zA-Z0-9]/g, '_') };
  }
  const idx = S.egitmenler.findIndex(x => x.id === key);
  const e = idx >= 0 ? S.egitmenler[idx] : null;
  return { ad: e ? e.ad : '?', renk: EGITMEN_RENK_PALET[idx >= 0 ? idx % EGITMEN_RENK_PALET.length : 0] };
}
export function renderGelirTrend() {
  const el = document.getElementById('gelir-trend-content2') || document.getElementById('gelir-trend-content');
  if (!el) return;

  // Son 12 aya ait geliri hesapla
  const simdi = simdikiZaman();
  const aylar = [];
  const _ayB = ayBilgiHazirla();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(simdi.getFullYear(), simdi.getMonth() - i - 12 * (GT_OFS || 0), 1);
    const key = ayKey(d.getFullYear(), d.getMonth() + 1);
    const label = d.toLocaleDateString(LC(), { month: 'long' });
    const yil = d.getFullYear();
    const ayBasStr = key + '-01';

    const odemelerBuAy = S.odemeler.filter(o => {
      const t = o.tarih;
      if (!t) return false;
      return ayKey(new Date(t + 'T00:00:00').getFullYear(), new Date(t + 'T00:00:00').getMonth() + 1) === key;
    });
    const paketlerBuAy = ozelGelirKalemleri().filter(p => {
      if (!p.tarih) return false;
      const pd = new Date(p.tarih + 'T00:00:00');
      return ayKey(pd.getFullYear(), pd.getMonth() + 1) === key;
    });

    // Eğitmen + ders türüne göre kırılım
    const kategoriler = {};
    /** @param {string} k @param {string} tip @param {SayiYaziOlabilir} tutar */
    const kategoriyeEkle = (k, tip, tutar) => {
      if (!kategoriler[k]) kategoriler[k] = { grup: 0, ozel: 0 };
      kategoriler[k][tip] += tutar;
    };
    const hs = ayHesapla(key, _ayB);
    hs.siniflar.forEach(d => {
      if (d.sinifGelir !== 0)
        kategoriyeEkle(egitmenKategoriKey([d.si.egitmenId, d.si.egitmen2Id]), 'grup', d.sinifGelir);
    });
    paketlerBuAy.forEach(p => {
      const k = egitmenKategoriKey(p.egitmenIds || []);
      kategoriyeEkle(k, 'ozel', p.tutar || 0);
    });

    // Bu ay YAPILAN iadeler gelirden düşer (ilgili eğitmen kategorisine eksi olarak yazılır)
    const iadelerBuAy = S.odemeler.filter(o => {
      const t = o.iade && o.iade.tarih;
      if (!t) return false;
      const d = new Date(t + 'T00:00:00');
      return ayKey(d.getFullYear(), d.getMonth() + 1) === key;
    });
    // (iade, iade edildiği ayın sınıf gelirinden zaten düşüldü)
    const grup = hs.grupGelir;
    const ozel = hs.ozelGelir;
    const net = hs.net;
    // İade satırları (aynı öğrenci + sınıf + gün birleştirilir)
    const iadeSatirMap = {};
    iadelerBuAy.forEach(o => {
      const anahtar = o.ogrenciId + '|' + o.sinifId + '|' + /** @type {Iade} */ (o.iade).tarih;
      if (!iadeSatirMap[anahtar]) {
        const og = S.ogrenciler.find(x => x.id === o.ogrenciId),
          si = S.siniflar.find(x => x.id === o.sinifId);
        iadeSatirMap[anahtar] = {
          tarih: /** @type {Iade} */ (o.iade).tarih,
          ogrenci: og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : '(silinmiş öğrenci)',
          sinif: si ? si.ad : '(silinmiş sınıf)',
          tutar: 0,
          ders: 0
        };
      }
      iadeSatirMap[anahtar].tutar += /** @type {Iade} */ (o.iade).tutar || 0;
      iadeSatirMap[anahtar].ders += /** @type {Iade} */ (o.iade).ders || 0;
    });
    const iadeSatirlari = Object.values(iadeSatirMap).sort((a, b) => b.tarih.localeCompare(a.tarih));
    aylar.push({
      key,
      label,
      yil,
      toplam: grup + ozel,
      grup,
      ozel,
      net: Math.max(0, net),
      kategoriler,
      iadeler: iadeSatirlari,
      iadeToplam: odemelerIadeToplami(iadelerBuAy)
    });
  }

  // Tüm kategori key'lerini topla, sabit bir sıraya diz: eğitmenler (S.egitmenler sırasıyla), sonra ikili dersler, sonra atanmamış
  const tumKategoriler = new Set();
  aylar.forEach(a => Object.keys(a.kategoriler).forEach(k => tumKategoriler.add(k)));
  const tekliSira = S.egitmenler.map(e => e.id).filter(id => tumKategoriler.has(id));
  const ikiliSira = [...tumKategoriler]
    .filter(k => k !== 'atanmamis' && k.includes('+'))
    .sort((a, b) => kategoriBilgisi(a).ad.localeCompare(kategoriBilgisi(b).ad, 'tr'));
  const kategoriSirasi = [...tekliSira, ...ikiliSira, ...(tumKategoriler.has('atanmamis') ? ['atanmamis'] : [])];

  // Sadece toplamı 0'dan büyük olan kategori+tür kombinasyonları için lejant girdisi
  const segmentler = [];
  kategoriSirasi.forEach(k => {
    const bilgi = kategoriBilgisi(k);
    ['grup', 'ozel'].forEach(tip => {
      const toplamBu = aylar.reduce((s, a) => s + ((a.kategoriler[k] || {})[tip] || 0), 0);
      if (toplamBu > 0)
        segmentler.push({
          key: k,
          tip,
          ad: bilgi.ad,
          renk: bilgi.renk,
          desenRenkleri: bilgi.desenRenkleri,
          patternId: bilgi.patternId
        });
    });
  });

  // Çift eğitmenli kategoriler için çapraz çizgili SVG pattern tanımları (her biri sadece bir kez)
  let patternDefs = '';
  const tanimlananPatternler = new Set();
  segmentler
    .filter(s => s.patternId && !tanimlananPatternler.has(s.patternId))
    .forEach(s => {
      tanimlananPatternler.add(s.patternId);
      const [c1, c2] = s.desenRenkleri;
      patternDefs += `<pattern id="${s.patternId}" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
      <rect width="7" height="7" fill="${c1}"/>
      <rect width="3.5" height="7" fill="${c2}"/>
    </pattern>`;
    });

  const maxVal = Math.max(...aylar.map(a => a.toplam), 1);
  const minVal = 0;

  // Yığın (stacked) bar + net gelir çizgisi
  // Ay adı kısaltılmaz: sütun, en uzun ay adı (сентябрь, September) yanındakine değmeyecek kadar geniş; yıl alt satırda
  const W = Math.max(300, aylar.length * 60);
  const H = 150;
  const PAD = { top: 14, right: 16, bottom: 36, left: 46 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const slot = cW / aylar.length;
  const barW = Math.max(6, slot * 0.6);

  /** @param {number} i */
  const xCenter = i => PAD.left + slot * i + slot / 2;
  /** @param {number} v */
  const yPos = v => PAD.top + cH - ((v - minVal) / (maxVal - minVal)) * cH;

  const netPts = aylar.map((a, i) => `${xCenter(i).toFixed(1)},${yPos(a.net).toFixed(1)}`).join(' ');

  // Y grid lines (4 adet)
  let gridLines = '';
  for (let g = 0; g <= 3; g++) {
    const val = Math.round((maxVal / 3) * g);
    const y = yPos(val);
    const label = val >= 1000 ? (val / 1000).toFixed(val % 1000 === 0 ? 0 : 1) + 'K' : val;
    gridLines += `<line x1="${PAD.left}" y1="${y}" x2="${W - PAD.right}" y2="${y}" stroke="var(--border2)" stroke-dasharray="3,3"/>
    <text x="${PAD.left - 6}" y="${y + 4}" text-anchor="end" font-size="9" fill="var(--text2)">${label}</text>`;
  }

  // Yığın barlar + toplam etiketleri + x label
  let barsSvg = '',
    toplamLabels = '',
    xlabels = '',
    netDots = '';
  const buAyKey = ayKey(simdi.getFullYear(), simdi.getMonth() + 1);
  aylar.forEach((a, i) => {
    const x = xCenter(i) - barW / 2;
    const isThis = a.key === buAyKey;
    let yCursor = PAD.top + cH;
    kategoriSirasi.forEach(k => {
      const bilgi = kategoriBilgisi(k);
      ['grup', 'ozel'].forEach(tip => {
        const val = (a.kategoriler[k] || {})[tip] || 0;
        if (val <= 0) return;
        const hgt = (val / maxVal) * cH;
        const yTop = yCursor - hgt;
        const dolgu = bilgi.renk || `url(#${bilgi.patternId})`;
        barsSvg += `<rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${hgt.toFixed(1)}" fill="${dolgu}" opacity="${tip === 'ozel' ? 0.55 : 0.95}" rx="2"/>`;
        yCursor = yTop;
      });
    });
    if (a.toplam > 0) {
      const lbl = a.toplam >= 1000 ? (a.toplam / 1000).toFixed(1) + 'K' : a.toplam;
      toplamLabels += `<text x="${xCenter(i).toFixed(1)}" y="${(yPos(a.toplam) - 6).toFixed(1)}" text-anchor="middle" font-size="9" fill="var(--text2)">${lbl}</text>`;
    }
    const netR = isThis ? 5 : 3.5;
    netDots += `<circle cx="${xCenter(i).toFixed(1)}" cy="${yPos(a.net).toFixed(1)}" r="${netR}" fill="var(--cyan)" stroke="var(--bg)" stroke-width="2"/>`;
    {
      xlabels += `<text x="${xCenter(i).toFixed(1)}" y="${H - PAD.bottom + 14}" text-anchor="middle" font-size="9" fill="${isThis ? 'var(--cyan)' : 'var(--text2)'}" font-weight="${isThis ? '600' : '400'}">${a.label}<tspan x="${xCenter(i).toFixed(1)}" dy="11">${a.yil}</tspan></text>`;
    }
  });

  // Toplam ve ortalama
  const toplamToplam = aylar.reduce((s, a) => s + a.toplam, 0);
  const aylikOrtalama = Math.round(toplamToplam / aylar.filter(a => a.toplam > 0).length) || 0;
  const toplamNet = aylar.reduce((s, a) => s + (a.net || 0), 0);
  const aylikOrtalamaNet = Math.round(toplamNet / aylar.filter(a => a.toplam > 0).length) || 0;
  const buAy = aylar.find(a => a.key === buAyKey);

  const legendHtml =
    segmentler
      .map(s => {
        const swatchBg = s.renk
          ? `background:${s.renk};`
          : `background:linear-gradient(135deg,${s.desenRenkleri[0]} 50%,${s.desenRenkleri[1]} 50%);`;
        return `<span style="display:flex;align-items:center;gap:4px;color:var(--text2);"><span style="display:inline-block;width:10px;height:10px;${swatchBg}opacity:${s.tip === 'ozel' ? 0.55 : 0.95};border-radius:2px;"></span>${s.ad} · ${s.tip === 'grup' ? t('grup') : t('x_ozel')}</span>`;
      })
      .join('') +
    `<span style="display:flex;align-items:center;gap:4px;color:var(--text2);"><span style="display:inline-block;width:16px;height:2px;background:var(--cyan);border-radius:1px;"></span>${t('net_gelir')}</span>`;

  let html = `
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 8px;margin-bottom:12px;">
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('bu_ay_brut')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--text);">${(buAy?.toplam || 0).toLocaleString(LC())} ₺</div>
        ${buAy && buAy.iadeToplam > 0 ? `<div style="font-size:10px;color:var(--amber);margin-top:2px;">↩ −${buAy.iadeToplam.toLocaleString(LC())} ₺ iade düşüldü</div>` : ''}
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('bu_ay_net')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--cyan);">${(buAy?.net || 0).toLocaleString(LC())} ₺</div>
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('aylik_ort')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--text);">${aylikOrtalama.toLocaleString(LC())} ₺</div>
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('aylik_ort_net')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--cyan);">${aylikOrtalamaNet.toLocaleString(LC())} ₺</div>
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('ay_12_top')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--text);">${toplamToplam.toLocaleString(LC())} ₺</div>
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('ay_12_top_net')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--cyan);">${toplamNet.toLocaleString(LC())} ₺</div>
      </div>
    </div>
    <div style="display:flex;gap:10px;margin-bottom:8px;font-size:11px;flex-wrap:wrap;">${legendHtml}</div>
    <div class="gelir-chart-wrap">
      <svg class="gelir-chart-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
        <defs>${patternDefs}</defs>
        ${gridLines}
        ${barsSvg}
        <polyline points="${netPts}" fill="none" stroke="var(--cyan)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${netDots}
        ${toplamLabels}
        ${xlabels}
      </svg>
    </div>
    <div style="font-size:11px;color:var(--text2);margin-top:8px;text-align:center;">${t('son_12_ay_grup_ozel')}</div>`;

  // İade detayı: iadenin YAPILDIĞI aya göre, ay ay (en yeni üstte)
  const iadeAylari = [...aylar].reverse().filter(a => a.iadeler && a.iadeler.length);
  if (iadeAylari.length) {
    html +=
      `<div style="margin-top:16px;"><div style="font-size:13px;font-weight:600;margin-bottom:8px;">${t('x_iade_baslik')}</div>` +
      iadeAylari
        .map(
          a => `<div style="border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;"><span>${a.label} ${a.yil}</span><span style="color:var(--amber);">−${a.iadeToplam.toLocaleString(LC())} ₺</span></div>
        ${a.iadeler.map(x => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--text2);padding:3px 0;"><span>${formatDate(x.tarih)} · ${x.ogrenci} · ${x.sinif} · ${x.ders} ${t('ders')}</span><span style="white-space:nowrap;">−${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
      </div>`
        )
        .join('') +
      `<div style="font-size:11px;color:var(--text3);">${t('x_iade_not')}</div></div>`;
  }

  const _oncekiKap = el.querySelector('.gelir-chart-wrap');
  const _oncekiSl = _oncekiKap ? _oncekiKap.scrollLeft : 0;
  el.innerHTML = html;
  // Güncel ay (en sağdaki sütun) kaydırmadan görünsün; kullanıcı kaydırdıysa konumu korunur
  const _kap = el.querySelector('.gelir-chart-wrap');
  if (_kap) {
    const _git = () => {
      _kap.scrollLeft = _oncekiSl > 0 ? _oncekiSl : _kap.scrollWidth;
    };
    _git();
    requestAnimationFrame(_git);
    setTimeout(_git, 120);
  }
}

export let GT_OFS;

/** @param {number} v */
export function ata_GT_OFS(v) {
  return (GT_OFS = v);
}
