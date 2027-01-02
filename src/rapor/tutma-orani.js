import { S } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';
import { sinifDonemAraligi } from '../hesap/sinif-donemleri.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';
import { RENK_BAR } from '../ortak/renkler.js';

export let _retKapaliAcik, _retAcik;

// Bırakanların hangi haftada ayrıldığı: kayıt/giriş tarihinden pasife alınma tarihine kadar geçen hafta
export function retKapaliToggle() {
  _retKapaliAcik = !_retKapaliAcik;
  renderRetention();
}
/** @param {string} id */
export function retDetayToggle(id) {
  if (!_retAcik) _retAcik = new Set();
  if (_retAcik.has(id)) _retAcik.delete(id);
  else _retAcik.add(id);
  renderRetention();
}
/** @param {Sinif} si @param {any[]} ayrilanlar */
function retHaftaDetayi(si, ayrilanlar) {
  const gunMs = 86400000;
  /** @param {Tarih} [t] */
  const tarihMs = t => {
    if (!t) return null;
    const d = new Date(String(t).length <= 10 ? t + 'T00:00:00' : t);
    return isNaN(d) ? null : d.getTime();
  };
  const kovalar = {},
    bilinmeyen = [];
  let enSon = 4;
  ayrilanlar.forEach(k => {
    const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
    const ad = og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : 'Silinmiş öğrenci';
    const odL = (S.odemeler || []).filter(o => o.ogrenciId === k.ogrenciId && o.sinifId === si.id);
    // Başlangıç: ilk ödeme tarihi, kayıt başlangıcı ve 'giris' olaylarından en erken olan
    const girisler = (S.ogrenciGecmisi || [])
      .filter(e => e.ogrenciId === k.ogrenciId && e.olay === 'giris' && (!e.sinifId || e.sinifId === si.id))
      .map(e => tarihMs(e.tarih))
      .filter(x => x != null);
    const adaylar = [tarihMs(k.basTarih), ...girisler, ...odL.map(o => tarihMs(o.tarih))].filter(x => x != null);
    const bas = adaylar.length ? Math.min(...adaylar) : null;
    // Ayrılış: pasife alınma kaydı varsa o; yoksa son yoklama günü; o da yoksa son ödenen dönemin bitişi
    let pas = og && og.pasifTarih ? og.pasifTarih : null;
    if (!pas) {
      let m = 0;
      (S.ogrenciGecmisi || []).forEach(e => {
        if (e.ogrenciId === k.ogrenciId && e.olay === 'pasif' && (e.olusturma || 0) > m)
          m = /** @type {number} */ (e.olusturma);
      });
      pas = m || null;
    }
    if (!pas) {
      let m = 0;
      (S.yoklamalar || []).forEach(y => {
        if (y.ogrenciId === k.ogrenciId && y.sinifId === si.id) {
          const x = tarihMs(y.tarih);
          if (x && x > m) m = x;
        }
      });
      pas = m || null;
    }
    if (!pas) {
      let m = 0;
      odL.forEach(o =>
        (o.aylar || []).forEach(a => {
          const de = /^d(\d+)$/.exec(a);
          let x = null;
          if (de) {
            try {
              x = sinifDonemAraligi(si, parseInt(de[1], 10)).bitis.getTime();
            } catch (e) {}
          } else {
            const ay = /^(\d{4})-(\d{2})$/.exec(a);
            if (ay) x = new Date(+ay[1], +ay[2], 0).getTime();
          }
          if (x && x > m) m = x;
        })
      );
      pas = m || null;
    }
    if (!pas) pas = tarihMs(k.bitisTarih); // hiç ödeme/yoklama yoksa kaydın kendi bitiş tarihi
    if (bas == null || pas == null || pas < bas) {
      bilinmeyen.push(ad);
      return;
    }
    const hafta = Math.floor((pas - bas) / (7 * gunMs)) + 1;
    (kovalar[hafta] = kovalar[hafta] || []).push(ad);
    if (hafta > enSon) enSon = hafta;
  });
  /** @param {string} baslik @param {string[]} liste */
  const satir = (
    baslik,
    liste
  ) => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:5px 0;border-top:1px dashed var(--border2);">
      <span style="color:var(--text2);white-space:nowrap;">${baslik}</span>
      <span style="flex:1 1 0;min-width:0;text-align:right;overflow-wrap:anywhere;color:${liste.length ? 'var(--accent)' : 'var(--text3)'};font-weight:${liste.length ? 600 : 400};">${liste.length ? t('reten_kisi_birakti').replace('{n}', liste.length) : t('reten_birakan_yok')}${liste.length ? '<div style="font-size:10px;font-weight:400;color:var(--text3);">' + liste.join(', ') + '</div>' : ''}</span>
    </div>`;
  let h =
    '<div onclick="event.stopPropagation()" style="margin-top:8px;"><div style="font-size:11px;font-weight:600;color:var(--text2);margin-bottom:2px;text-transform:uppercase;letter-spacing:.06em;">Kaçıncı haftada bıraktı</div>';
  for (let n = 1; n <= enSon; n++) h += satir(t('reten_hafta_n').replace('{n}', n), kovalar[n] || []);
  h +=
    '<div style="font-size:10px;color:var(--text3);margin-top:6px;line-height:1.4;">Başlangıç: ilk ödeme/kayıt tarihi. Ayrılış: pasife alınma kaydı yoksa son yoklama, o da yoksa son ödenen dönemin bitişi, o da yoksa kaydın bitiş tarihi esas alınır (tahmini).</div>';
  if (bilinmeyen.length) h += satir('Tarihi bilinmeyen', bilinmeyen);
  return h + '</div>';
}
export function renderRetention() {
  const el = document.getElementById('retention-content');
  if (!el) return;
  if (!S.siniflar.length) {
    el.innerHTML = '<div style="font-size:13px;color:var(--text2);padding:8px 0;">' + t('empty_sinif') + '</div>';
    return;
  }

  // Tüm öğrencileri akif/pasif olarak değerlendir
  // "Bırakmış" = durum==='pasif' veya sınıftan silinmiş
  // Her sınıf için kayıtlı tüm öğrenciler — aktif olanlar devam ediyor, pasifler bırakmış
  const toplamAktif = S.ogrenciler.filter(ogSayilanAktifMi).length;
  const toplamPasif = S.ogrenciler.filter(o => o.durum === 'pasif').length;
  const toplamHepsini = toplamAktif + toplamPasif;
  const genelPct = toplamHepsini ? Math.round((toplamAktif / toplamHepsini) * 100) : 0;
  const genelRenk = genelPct >= 75 ? 'var(--green)' : genelPct >= 50 ? 'var(--amber)' : 'var(--accent)';

  let html = `
    <div class="reten-kart" style="background:var(--surface2);border-radius:var(--radius-sm);padding:12px 14px;margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <div style="font-size:13px;font-weight:600;">${t('genel_tutma_orani')}</div>
        <div style="font-size:16px;font-weight:700;color:${genelRenk};">${genelPct}%</div>
      </div>
      <div class="reten-bar-wrap">
        <div class="reten-bar-fill" style="width:${genelPct}%;background:${genelRenk};"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text2);margin-top:2px;">
        <span>✓ ${toplamAktif} ${t('badge_aktif')}</span>
        <span>✗ ${toplamPasif} ${t('birakmis')}</span>
      </div>
    </div>
    <div style="font-size:11px;font-weight:600;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px;">${t('sinif_bazinda')}</div>`;

  // Başka sınıftan TAŞINARAK gelen ve hâlâ aktif/dondurulmuş öğrenciler sınıf bazlı orana katılmaz (eski sınıftan çıkarken zaten sayılmıyor;
  // yeni sınıfta da "yeni tutulmuş öğrenci" gibi oranı değiştirmesin). Taşıma = aynı anda yazılan 'cikis'(başka sınıf) + 'giris'(bu sınıf).
  const _gec = S.ogrenciGecmisi || [];
  /** @param {string} ogId @param {string} siId */
  const tasinarakGeldi = (ogId, siId) => {
    const gir = _gec.filter(e => e.ogrenciId === ogId && e.olay === 'giris' && e.sinifId === siId && e.olusturma);
    if (!gir.length) return false;
    return _gec.some(
      c =>
        c.ogrenciId === ogId &&
        c.olay === 'cikis' &&
        c.sinifId &&
        c.sinifId !== siId &&
        c.olusturma &&
        gir.some(x => Math.abs(/** @type {number} */ (x.olusturma) - /** @type {number} */ (c.olusturma)) < 120000)
    );
  };
  const sinifRetention = S.siniflar
    .map((si, idx) => {
      if (!(si.kayitlar || []).length) return null;
      // Taşınarak gelen öğrenci, gerçekten pasife alınana kadar orana katılmaz; pasife alınınca bu sınıfta "ayrılmış" sayılır
      const kayitlar = (si.kayitlar || []).filter(k => {
        if (!tasinarakGeldi(k.ogrenciId, si.id)) return true;
        const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
        return !og || og.durum === 'pasif';
      });
      if (!kayitlar.length) return null;
      const renk = RENK_BAR[idx % RENK_BAR.length];

      // Sınıftaki kayıtlı öğrencilerin güncel durumunu bul
      const aktifler = kayitlar.filter(k => {
        const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
        return og && (og.durum || 'aktif') === 'aktif' && !k.donduruldu;
      });
      const dondurulmus = kayitlar.filter(k => {
        const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
        return og && (og.durum || 'aktif') === 'aktif' && k.donduruldu;
      });
      const ayrilanlar = kayitlar.filter(k => {
        const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
        return !og || og.durum === 'pasif';
      });

      const toplam = kayitlar.length;
      const aktifSay = aktifler.length;
      const pct = toplam ? Math.round((aktifSay / toplam) * 100) : 0;
      return { si, renk, aktifler, dondurulmus, ayrilanlar, pct, kapali: si.durum === 'pasif' };
    })
    .filter(Boolean)
    .sort((a, b) => a.kapali - b.kapali || b.pct - a.pct); // kapalı sınıflar en altta

  const kartHtml = ({ si, renk, aktifler, dondurulmus, ayrilanlar, pct, kapali }) => {
    let html = '';
    const aktifSay = aktifler.length;
    const barRenk = kapali ? 'var(--text3)' : pct >= 75 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--accent)';

    const acikMi = _retAcik && _retAcik.has(si.id);
    const detayHtml = acikMi ? retHaftaDetayi(si, ayrilanlar) : '';
    html += `<div class="reten-kart${kapali ? ' reten-kapali' : ''}" onclick="retDetayToggle('${si.id}')" style="--kart-renk:${renk};cursor:pointer;background:var(--surface2);border-radius:var(--radius-sm);padding:12px 14px;margin-bottom:8px;border-left:3px solid ${kapali ? 'var(--text3)' : renk};${kapali ? 'opacity:.55;filter:grayscale(1);' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
        <div style="font-size:13px;font-weight:600;">${kapali ? '🔒 ' : ''}${si.ad}</div>
        <div style="font-size:15px;font-weight:700;color:${barRenk};">${pct}%</div>
      </div>
      <div style="font-size:11px;color:var(--text2);margin-bottom:6px;">${si.gun} · ${si.saat}</div>
      <div class="reten-bar-wrap">
        <div class="reten-bar-fill" style="width:${pct}%;background:${barRenk};"></div>
      </div>
      <div style="display:flex;gap:10px;font-size:11px;color:var(--text2);margin-top:4px;flex-wrap:wrap;">
        <span style="color:var(--green);">✓ ${aktifSay} ${t('devam')}</span>
        ${dondurulmus.length ? `<span style="color:var(--amber);">❄ ${dondurulmus.length} ${t('donduruldu_kucuk')}</span>` : ''}
        ${ayrilanlar.length ? `<span style="color:var(--accent);">✗ ${ayrilanlar.length} ${t('ayrilmis')}</span>` : ''}
        <span class="chev-btn" style="margin-left:auto;transform:rotate(${acikMi ? 90 : 0}deg);">›</span>
      </div>${detayHtml}
    </div>`;
    return html;
  };
  const acikSiniflar = sinifRetention.filter(x => !x.kapali),
    kapaliSiniflar = sinifRetention.filter(x => x.kapali);
  acikSiniflar.forEach(x => {
    html += kartHtml(x);
  });
  if (kapaliSiniflar.length) {
    const kapAcik = !!_retKapaliAcik;
    html += `<div class="reten-kapali-baslik" onclick="retKapaliToggle()" style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;margin:14px 0 8px;padding:10px 14px;border:1.5px solid var(--border2);border-radius:var(--radius-sm);background:var(--surface2);">
      <span style="font-size:13px;font-weight:600;">🔒 ${t('kapali_siniflar')} <span style="color:var(--text3);font-weight:500;">(${kapaliSiniflar.length})</span></span>
      <span class="chev-btn" style="transform:rotate(${kapAcik ? 90 : 0}deg);">›</span>
    </div>`;
    if (kapAcik)
      kapaliSiniflar.forEach(x => {
        html += kartHtml(x);
      });
  }

  el.innerHTML = html;
}
