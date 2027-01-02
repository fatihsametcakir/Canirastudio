import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelPaketEksikTutar, ozelPaketKalan, ozelPaketSilinebilir } from '../hesap/ozel-ders.js';
import { bosCta, fmtSaat } from '../ortak/metin.js';
import { ozelAktifOgrenciSayisi } from '../ogrenci/ozel-ders-kapsami.js';
import { ozelDersOgrencileri } from './ozel-ogrenciler.js';
import { OZEL_SEKME } from './durum.js';
import { ozelKalanSaatMetni } from './saat-metni.js';

export let OG_PAKET_ACIK = new Set();
/** @param {string} id */
export function togglePaketAcik(id) {
  if (OG_PAKET_ACIK.has(id)) OG_PAKET_ACIK.delete(id);
  else OG_PAKET_ACIK.add(id);
  renderOzel();
}
export let OZEL_OG_ACIK = new Set();
/** @param {string} id */
export function toggleOzelOgAcik(id) {
  if (OZEL_OG_ACIK.has(id)) OZEL_OG_ACIK.delete(id);
  else OZEL_OG_ACIK.add(id);
  renderOzel();
}
// Her öğrenciye ayrı renk: kayıt sırasına (ilk paket tarihine) göre dağıtılır, böylece hiçbir iki öğrenci aynı rengi almaz.
// Yeni öğrenci eklenince mevcutların rengi değişmez; ilk 14 renk elle seçilmiş, sonrası altın açıyla üretilir.
const OZEL_OG_PALET = [
  '#ff6b6b',
  '#fbbf24',
  '#34d399',
  '#22d3ee',
  '#a78bfa',
  '#f472b6',
  '#fb923c',
  '#60a5fa',
  '#a3e635',
  '#e879f9',
  '#2dd4bf',
  '#818cf8',
  '#f87171',
  '#facc15'
];
/** @param {number} sira */
function ozelOgRenk(sira) {
  if (sira < OZEL_OG_PALET.length) return OZEL_OG_PALET[sira];
  return 'hsl(' + Math.round((sira * 137.508) % 360) + ',72%,64%)';
}
export let OZEL_ARA = '';
let OZEL_OG_EG = 'hepsi';
/** @param {Ogrenci} og */
function ozelOgEgitmenIds(og) {
  const pk = S.ozelPaketler.filter(p => p.ogrenciId === og.id);
  const akt = pk.filter(p => ozelPaketKalan(p) > 0.0001);
  const ids = [];
  (akt.length ? akt : pk).forEach(p =>
    (p.egitmenIds || []).forEach(id => {
      if (!ids.includes(id)) ids.push(id);
    })
  );
  return ids;
}
/** @param {Ogrenci} og */
function ozelOgEgitmenAdlari(og) {
  return ozelOgEgitmenIds(og)
    .map(id => (S.egitmenler.find(e => e.id === id) || /** @type {Partial<Egitmen>} */ ({})).ad)
    .filter(Boolean)
    .join(', ');
}
/** @param {string} v */
export function ozelOgEgitmenSec(v) {
  OZEL_OG_EG = v;
  renderOzel();
}
function ozelOgEgitmenSelKur() {
  const kutu = document.getElementById('ozel-og-eg-kutu'),
    es = document.getElementById('ozel-og-egitmen-sel');
  if (!kutu || !es) return;
  if (OZEL_OG_EG !== 'hepsi' && !S.egitmenler.some(e => e.id === OZEL_OG_EG)) OZEL_OG_EG = 'hepsi';
  const goster = OZEL_SEKME === 'liste' && S.egitmenler.length >= 2;
  kutu.style.display = goster ? '' : 'none';
  if (!goster) return;
  es.innerHTML =
    '<option value="hepsi">' +
    L3('Tüm eğitmenler', 'All instructors', 'Все преподаватели') +
    '</option>' +
    [...S.egitmenler]
      .sort((a, b) => (a.ad || '').localeCompare(b.ad || '', 'tr'))
      .map(e => `<option value="${e.id}">${e.ad}</option>`)
      .join('');
  es.value = OZEL_OG_EG;
}
export function renderOzel() {
  const el = document.getElementById('ozel-list');
  const liste = ozelDersOgrencileri();
  ozelOgEgitmenSelKur();
  const say = document.getElementById('ozsek-sayi'),
    n = String(ozelAktifOgrenciSayisi(OZEL_OG_EG));
  if (say && say.textContent !== n) say.textContent = n; // sekmede aktif öğrenci sayısı, seçili eğitmene göre
  if (!liste.length) {
    el.innerHTML =
      '<div class="empty"><div class="empty-icon">✦</div><div class="empty-text">' +
      t('ozel_bos') +
      '<br>' +
      t('ozel_bos_alt') +
      '</div>' +
      bosCta('İlk özel ders öğrencisini ekle', 'ozelEkleBaslat()') +
      '</div>';
    return;
  }
  // Kayıt sırası: her öğrencinin ilk özel paketinin oluşturulma tarihine göre (en eski önce)
  // reduce kullanılıyor (Math.min(...array) yerine) — çok sayıda paket kaydı olsa bile çökme riski olmasın
  /** @param {Ogrenci} og */
  const ilkPaketZamani = og => {
    const paketleri = S.ozelPaketler.filter(p => p.ogrenciId === og.id);
    if (!paketleri.length) return Infinity;
    return paketleri.reduce((min, p) => Math.min(min, p.olusturma || 0), Infinity);
  };
  const siraliHepsi = [...liste].sort((a, b) =>
    ((a.ad || '') + ' ' + (a.soyad || '')).localeCompare((b.ad || '') + ' ' + (b.soyad || ''), 'tr')
  );
  // Aktif (saati kalan) paketi olanlar üstte; olmayanlar ayrı bir başlıkla en altta
  /** @param {Ogrenci} og */
  const aktifPaketliMi = og => S.ozelPaketler.some(p => p.ogrenciId === og.id && ozelPaketAktifMi(p));
  const araQ = OZEL_ARA.trim().toLocaleLowerCase('tr'),
    araRakam = araQ.replace(/\D/g, '');
  /** @param {Ogrenci} og */
  const aramaUyar = og =>
    !araQ ||
    ((og.ad || '') + ' ' + (og.soyad || '')).toLocaleLowerCase('tr').includes(araQ) ||
    (araRakam.length >= 3 &&
      String(og.tel || '')
        .replace(/\D/g, '')
        .includes(araRakam));
  /** @param {Ogrenci} og */
  const ogEksikMi = og => S.ozelPaketler.some(p => p.ogrenciId === og.id && ozelPaketEksikTutar(p) > 0);
  const siraTaban = siraliHepsi
    .filter(aramaUyar)
    .filter(og => OZEL_OG_EG === 'hepsi' || ozelOgEgitmenIds(og).includes(OZEL_OG_EG));
  const sirali = [
    ...siraTaban.filter(ogEksikMi),
    ...siraTaban.filter(og => !ogEksikMi(og) && aktifPaketliMi(og)),
    ...siraTaban.filter(og => !ogEksikMi(og) && !aktifPaketliMi(og))
  ];
  if (!sirali.length) {
    el.innerHTML = '<div class="empty"><div class="empty-text">' + t('ogrenci_bulunamadi') + '</div></div>';
    return;
  }
  const aktifSayisi = sirali.findIndex(og => !ogEksikMi(og) && !aktifPaketliMi(og));
  const eksikOgSayi = sirali.filter(og =>
    S.ozelPaketler.some(p => p.ogrenciId === og.id && ozelPaketEksikTutar(p) > 0)
  ).length;
  const eksikGenel = S.ozelPaketler.reduce((s, p) => s + ozelPaketEksikTutar(p), 0);
  const eksikBand = eksikOgSayi
    ? `<div class="tek-satir-sigdir" style="display:flex;align-items:center;gap:8px;padding:10px 14px;margin-bottom:10px;border-radius:var(--radius-sm);background:var(--accentbg);border:1px solid #ff6b6b50;color:var(--accent);font-size:13px;font-weight:600;">⚠ ${t(
        'x_eksik_band'
      )
        .replace('{n}', eksikOgSayi)
        .replace('{t}', eksikGenel.toLocaleString(LC()) + ' ₺')}</div>`
    : '';
  el.innerHTML =
    eksikBand +
    sirali
      .map((og, ozelSira) => {
        const baslik =
          ozelSira === aktifSayisi && aktifSayisi < sirali.length
            ? '<div style="font-size:12px;font-weight:600;color:var(--text2);margin:18px 2px 8px;text-transform:uppercase;letter-spacing:.04em;">' +
              t('ozel_aktif_paketsiz') +
              ' (' +
              (sirali.length - aktifSayisi) +
              ')</div>'
            : '';
        return (
          baslik +
          (() => {
            // Bir öğrencinin verisinde beklenmedik bir sorun olsa bile diğer öğrencilerin
            // görünmesini engellemesin diye her kart kendi try/catch'i içinde üretiliyor
            try {
              // Sıra: başlamış ama bitmemiş paket üstte, hiç başlamamış paket sonra, bitmiş paketler en altta; her grupta yeni olan üstte
              /** @param {OzelPaket} p */
              const _pSira = p => (ozelPaketKalan(p) <= 0.0001 ? 2 : (Number(p.yapilanSaat) || 0) > 0 ? 0 : 1);
              const paketler = S.ozelPaketler
                .filter(p => p.ogrenciId === og.id)
                .sort((a, b) => _pSira(a) - _pSira(b) || (b.olusturma || 0) - (a.olusturma || 0));
              const aktifPaket = paketler.find(ozelPaketAktifMi);
              const ogAcik = OZEL_OG_ACIK.has(og.id);
              const ozetMetin =
                ozelKalanSaatMetni(paketler) || (paketler.length ? t('aktif_paket_yok') : t('henuz_paket_yok'));
              const eksikPaketler = paketler.filter(p => ozelPaketEksikTutar(p) > 0);
              const eksikToplam = eksikPaketler.reduce((s, p) => s + ozelPaketEksikTutar(p), 0);
              const eksikPaketTutar = eksikPaketler.reduce((s, p) => s + (Number(p.tutar) || 0), 0);
              const eksikYuzde =
                eksikPaketTutar > 0 ? Math.round(((eksikPaketTutar - eksikToplam) / eksikPaketTutar) * 100) : 100;
              const eksikSatir =
                eksikToplam > 0
                  ? `<div style="font-size:11px;color:var(--accent);font-weight:600;margin-top:2px;">⚠ Kalan ödeme: ${eksikToplam.toLocaleString(LC())} ₺</div>`
                  : '';
              const eksikBar =
                eksikToplam > 0
                  ? `<div style="height:5px;border-radius:3px;margin-top:9px;background:linear-gradient(90deg,var(--green) ${eksikYuzde}%,var(--accent) ${eksikYuzde}%);"></div>`
                  : '';
              const paketHTML = paketler.length
                ? paketler
                    .map(p => {
                      const kalan = Math.round((p.toplamSaat - p.yapilanSaat) * 10) / 10;
                      const pct = Math.min(100, Math.round((p.yapilanSaat / p.toplamSaat) * 100));
                      const bitti = kalan <= 0;
                      const acik = OG_PAKET_ACIK.has(p.id);
                      const pEksik = ozelPaketEksikTutar(p),
                        pToplam = Number(p.tutar) || 0,
                        pYuzde = pToplam > 0 ? Math.round(((pToplam - pEksik) / pToplam) * 100) : 100;
                      return `<div class="ozel-paket${!bitti ? ' aktif-paket' : ' bitti'}" onclick="togglePaketAcik('${p.id}')">
        <div class="ozel-paket-header">
          <div><span class="ozel-paket-toplam">${(p.tutar || 0).toLocaleString(LC())} ₺</span><span style="font-size:11px;color:var(--text2);margin-left:8px;">${fmtSaat(p.toplamSaat)} ${t('saatlik_paket')}</span></div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${pEksik > 0 ? `<span class="badge badge-red" style="cursor:pointer;" onclick="event.stopPropagation();openOzelOdemeModal('${p.id}')">${t('kalan_tl').replace('{n}', pEksik.toLocaleString(LC()))}</span>` : ''}
            <span class="badge ${bitti ? 'badge-gray' : kalan <= 1 ? 'badge-amber' : 'badge-cyan'}">${bitti ? t('tamamlandi') : fmtSaat(kalan) + ' ' + t('saat_kaldi')}</span>
            <span class="chev-btn" style="transition:transform .15s;transform:rotate(${acik ? 90 : 0}deg);">›</span>
          </div>
        </div>
        ${pEksik > 0 ? `<div style="height:4px;border-radius:2px;margin-top:8px;background:linear-gradient(90deg,var(--green) ${pYuzde}%,var(--accent) ${pYuzde}%);"></div>` : ''}
        ${
          acik
            ? `
        <div class="ozel-paket-tarih">${formatDate(p.tarih)} · ${fmtSaat(p.yapilanSaat)}/${fmtSaat(p.toplamSaat)} ${t('saat_yapildi')}</div>
        <div class="saat-bar"><div class="saat-bar-fill${bitti ? ' bitti-renk' : kalan <= 1 ? ' az' : ''}" style="width:${pct}%"></div></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;column-gap:8px;row-gap:4px;margin-top:8px;">
          <button class="btn pk-btn btn-sm" style="background:#a78bfa22;color:var(--purple);border:1px solid #a78bfa50;" onclick="event.stopPropagation();openPaketDersler('${p.id}')">📋 ${t('dersler')}</button>
          <button class="btn pk-btn btn-accent btn-sm${bitti ? ' dondur-kapali' : ''}" onclick="event.stopPropagation();openOzelSaatModal('${p.id}')">－ ${t('saat_dus_ekle')}</button>
          <button class="btn pk-btn btn-sm" style="background:var(--greenbg);color:var(--green);border:1px solid #34d39950;" onclick="event.stopPropagation();openOzelOdemeModal('${p.id}')">💰 Ödemeler</button>
          <button class="btn pk-btn btn-cyan btn-sm${bitti ? ' dondur-kapali' : ''}" onclick="event.stopPropagation();openOzelPaketModal('${og.id}','${p.id}')">✎ ${t('btn_duzenle_kisa')}</button>
          <button class="btn pk-btn btn-sm" onclick="event.stopPropagation();openOzelHareket('${p.id}')">📜 ${L3('Hareketler', 'Activity', 'Движение')}</button>
          <div style="display:flex;"><button class="btn pk-btn btn-danger btn-sm${ozelPaketSilinebilir(p) ? '' : ' dondur-kapali'}" style="flex:1;" onclick="event.stopPropagation();silOzelPaket('${p.id}')">✕ ${L3('İptal Et', 'Cancel', 'Отменить')}</button></div>
        </div>`
            : ''
        }
      </div>`;
                    })
                    .join('')
                : `<div style="font-size:13px;color:var(--text3);padding:8px 0;">${t('henuz_paket_yok')}</div>`;
              return `<div class="ozel-og-kart" style="--og-renk:${ozelOgRenk(siraliHepsi.indexOf(og))};">
      <div class="ozel-og-header" onclick="toggleOzelOgAcik('${og.id}')" style="cursor:pointer;">
        <div style="flex:1;min-width:0;">
          <div class="ozel-og-isim" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${og.ad} ${og.soyad || ''}</div>
          ${(() => {
            const _ea =
              S.egitmenler.length >= 2
                ? ozelOgEgitmenAdlari(og)
                    .split(', ')
                    .filter(n => n && (ogAcik || !ozetMetin.includes(n)))
                    .join(', ')
                : '';
            if (!_ea)
              return !ogAcik ? `<div style="font-size:11px;color:var(--text2);margin-top:2px;">${ozetMetin}</div>` : '';
            return `<div style="font-size:11px;color:var(--text2);margin-top:2px;display:flex;gap:4px;min-width:0;">${!ogAcik ? `<span style="flex:0 1 auto;white-space:nowrap;">${ozetMetin}</span><span style="flex:none;">·</span>` : ''}<span style="flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${_ea}</span></div>`;
          })()}
          ${eksikSatir}
        </div>
        <button class="btn btn-cyan btn-sm" style="flex:none;padding:5px 9px;font-size:12px;white-space:nowrap;margin-right:6px;" onclick="event.stopPropagation();openOzelPaketModal('${og.id}')">＋ ${t('btn_yeni_paket').replace(/^[+＋]\s*/, '')}</button>
        <span class="chev-btn" style="--kart-renk:var(--og-renk);transform:rotate(${ogAcik ? 90 : 0}deg);">›</span>
      </div>
      ${eksikBar}
      ${
        ogAcik
          ? `
      ${paketler.length ? '<div style="font-size:11px;color:var(--text2);margin:10px 0 4px;">' + t('paket_hint') + '</div>' : '<div style="margin-top:10px;"></div>'}
      ${paketHTML}
      `
          : ''
      }
    </div>`;
            } catch (e) {
              console.warn('Özel ders kartı render hatası:', og.id, og.ad, e);
              return `<div class="ozel-og-kart" style="border-color:#ff6b6b50;"><div style="font-size:13px;color:var(--accent);">⚠ ${og.ad} ${og.soyad || ''} — ${t('kart_render_hata')}</div></div>`;
            }
          })()
        );
      })
      .join('');
}
