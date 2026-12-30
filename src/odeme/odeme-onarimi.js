import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { egGuncelDonemIndex } from '../hesap/sinif-donemleri.js';
import { sinifGelirDonemProrated } from '../hesap/sinif-geliri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { confirm_, openModal } from '../ortak/pencere.js';
import { drawerKapat } from '../uygulama/menu.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';

// ── ÖDEME ONARIMI (tek seferlik) ───────────────────────────────────────
// Sınıftan çıkarılmış ama ödemeleri paketTipi ile işaretlenmemiş öğrenciler:
// bu ödemeler "paket dışı" sayılıp tamamı girildikleri döneme yazılıyor.
// Aday = ödemenin sınıfında artık kaydı olmayan, paketTipi olmayan, tek ders
// olmayan ödeme. Hâlâ kayıtlı öğrencilere dokunulmaz (kayıt tipi belirler).
export function odemeOnarimAdaylari() {
  const adaylar = [];
  S.odemeler.forEach(o => {
    if (o.paketTipi || !o.sinifId || !o.ogrenciId) return;
    if (o.odTip === 'tekders') return;
    const si = S.siniflar.find(x => x.id === o.sinifId);
    if (!si) return;
    if ((si.kayitlar || []).some(k => k.ogrenciId === o.ogrenciId)) return;
    adaylar.push(o);
  });
  return adaylar;
}
// Seçili ödemeler işaretlenirse sınıfın GÜNCEL dönem geliri ne olur? Geçici
// olarak işaretleyip hesaplar, sonra eski haline getirir.
/** @param {string} sinifId */
function odemeOnarimEtki(sinifId, seciliIdSet) {
  const si = S.siniflar.find(x => x.id === sinifId);
  if (!si) return null;
  const idx = egGuncelDonemIndex(si);
  const once = sinifGelirDonemProrated(si, idx);
  const hedefler = S.odemeler.filter(o => o.sinifId === sinifId && seciliIdSet.has(o.id));
  const eskiler = hedefler.map(o => o.paketTipi);
  let sonra = once;
  try {
    hedefler.forEach(o => {
      o.paketTipi = true;
    });
    sonra = sinifGelirDonemProrated(si, idx);
  } finally {
    hedefler.forEach((o, i) => {
      o.paketTipi = eskiler[i];
    });
  }
  return { donem: idx + 1, once, sonra };
}
export function odemeOnarimOnizleme() {
  const secili = new Set([...document.querySelectorAll('.onarim-cb:checked')].map(cb => cb.dataset.id));
  const siniflar = new Set([...document.querySelectorAll('.onarim-cb')].map(cb => cb.dataset.sinif));
  siniflar.forEach(siId => {
    const el = document.getElementById('onarim-etki-' + siId);
    if (!el) return;
    const e = odemeOnarimEtki(siId, secili);
    if (!e) return;
    const fmt = n => n.toLocaleString('tr-TR');
    el.textContent = e.donem + '. dönem geliri: ' + fmt(e.once) + ' ₺ → ' + fmt(e.sonra) + ' ₺';
    el.style.color = e.sonra !== e.once ? 'var(--green)' : 'var(--text3)';
  });
  const btn = document.getElementById('onarim-uygula');
  if (btn) {
    btn.disabled = !secili.size;
    btn.style.opacity = secili.size ? '1' : '.5';
    btn.textContent = secili.size ? 'Seçilenleri İşaretle (' + secili.size + ')' : 'Seçilenleri İşaretle';
  }
}
function odemeOnarimListele() {
  const kutu = document.getElementById('onarim-icerik');
  if (!kutu) return;
  const adaylar = odemeOnarimAdaylari();
  const btn = document.getElementById('onarim-uygula');
  if (!adaylar.length) {
    kutu.innerHTML =
      '<div style="padding:18px 6px;text-align:center;font-size:14px;color:var(--green);">✓ Onarılacak ödeme yok</div>';
    if (btn) {
      btn.disabled = true;
      btn.style.opacity = '.5';
    }
    return;
  }
  const grup = {};
  adaylar.forEach(o => {
    (grup[o.sinifId] = grup[o.sinifId] || []).push(o);
  });
  const fmt = n => (n || 0).toLocaleString('tr-TR');
  kutu.innerHTML = Object.keys(grup)
    .map(siId => {
      const si = S.siniflar.find(x => x.id === siId);
      const satirlar = grup[siId]
        .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''))
        .map(o => {
          const og = S.ogrenciler.find(x => x.id === o.ogrenciId);
          const ad = og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : '(silinmiş öğrenci)';
          const tip = o.odTip === 'aylik' ? 'aylık' : o.odTip || 'eski kayıt';
          return `<label style="display:flex;align-items:center;gap:10px;padding:8px 2px;border-top:1px solid var(--border);font-size:13px;">
        <input type="checkbox" class="onarim-cb" data-id="${o.id}" data-sinif="${siId}" checked onchange="odemeOnarimOnizleme()" style="width:18px;height:18px;flex-shrink:0;"/>
        <span style="flex:1;min-width:0;"><b>${ad}</b><br><span style="color:var(--text3);font-size:12px;">${o.tarih ? formatDate(o.tarih) : 'tarihsiz'} · ${tip}</span></span>
        <span style="font-weight:600;">${fmt(o.tutar)} ₺</span>
      </label>`;
        })
        .join('');
      return `<div style="margin-bottom:14px;">
      <div style="font-size:14px;font-weight:600;">${si ? si.ad : '(silinmiş sınıf)'}</div>
      <div id="onarim-etki-${siId}" style="font-size:12px;margin:2px 0 4px;"></div>
      ${satirlar}
    </div>`;
    })
    .join('');
  odemeOnarimOnizleme();
}
export function odemeOnarimAc() {
  if (typeof drawerKapat === 'function') drawerKapat();
  odemeOnarimListele();
  openModal('m-onarim');
}
export async function odemeOnarimUygula() {
  const secili = [...document.querySelectorAll('.onarim-cb:checked')].map(cb => cb.dataset.id);
  if (!secili.length) return;
  confirm_(
    'Ödemeleri İşaretle',
    secili.length +
      ' ödeme "paket" olarak işaretlenecek ve eğitmen hakedişi ders tarihlerine göre yeniden hesaplanacak. Ödeme tutarları ve tarihleri değişmez.',
    async () => {
      setSyncing(true);
      let ok = 0,
        hata = 0;
      for (const id of secili) {
        try {
          await db.collection('odemeler').doc(id).update({ paketTipi: true });
          const i = S.odemeler.findIndex(o => o.id === id);
          if (i >= 0) S.odemeler[i] = { ...S.odemeler[i], paketTipi: true };
          ok++;
        } catch (e) {
          hata++;
        }
      }
      _poll('odemeler');
      renderAll();
      setSyncing(false);
      showToast(
        hata ? `${ok} ödeme işaretlendi, ${hata} tanesi başarısız oldu` : `${ok} ödeme işaretlendi ✓`,
        hata ? 'error' : 'success'
      );
      odemeOnarimListele();
    }
  );
}
