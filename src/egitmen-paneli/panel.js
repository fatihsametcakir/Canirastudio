import { LC, t } from '../dil/ceviri.js';
import { EG, EG_TAB, ata_EG_TAB, egEsc } from './baglanti.js';
import { egRenderGelir } from './gelir.js';
import { egRenderOgrenciler } from './ogrenciler.js';
import { egRenderOzel } from './ozel-dersler.js';
import { egRenderSiniflar } from './siniflar.js';

// Bu dönemki toplam payım (her sınıfın kendi güncel dönemi); veri yoksa null
function egBuDonemPay() {
  const g = EG.gelir;
  if (!g || !(g.siniflar || []).length) return null;
  return g.siniflar.reduce((s, k) => {
    const d = k.donemler.find(x => x.i === k.guncelIdx);
    return s + (d ? d.pay || 0 : 0);
  }, 0);
}
/** @param {string} k */
export function egTab(k) {
  ata_EG_TAB(k);
  ['ogrenciler', 'siniflar', 'ozel', 'gelir'].forEach(x => {
    const b = document.getElementById('egtab-' + x);
    const oncekiAktif = b.classList.contains('active');
    b.classList.toggle('active', x === k);
    if (x === k && !oncekiAktif) {
      b.classList.remove('nav-pop');
      void b.offsetWidth;
      b.classList.add('nav-pop');
    }
  });
  document.getElementById('eg-baslik').textContent = t('merhaba') + ', ' + (EG.egitmen?.ad || '') + '!';
  const altYazi = t(
    { ogrenciler: 'eg_ogrencilerim', siniflar: 'eg_siniflarim', ozel: 'eg_ozel_plan', gelir: 'eg_gelirim' }[k]
  );
  const pay = egBuDonemPay();
  document.getElementById('eg-alt').innerHTML =
    egEsc(altYazi) +
    (pay !== null && k !== 'gelir'
      ? ` · <a href="#" onclick="egTab('gelir');return false;" style="color:var(--green);text-decoration:none;font-weight:600;">💰 ${t('eg_bu_donem_pay')}: ${pay.toLocaleString(LC())} ₺</a>`
      : '');
  try {
    var _en = document.querySelector('#egitmen-screen .bottom-nav');
    if (_en && _en.__nvWarm) _en.__nvWarm();
  } catch (e) {}
  egRender();
}
export function egRender() {
  const el = document.getElementById('eg-icerik');
  if (!el) return;
  try {
    ({ ogrenciler: egRenderOgrenciler, siniflar: egRenderSiniflar, ozel: egRenderOzel, gelir: egRenderGelir })[EG_TAB](
      el
    );
  } catch (e) {
    console.error(e);
    el.innerHTML = '<div class="portal-card" style="text-align:center;">' + t('portal_bolum_yuklenemedi') + '</div>';
  }
}
export function egCins(o) {
  return o.cinsiyet === 'k' ? 'eg-k' : o.cinsiyet === 'e' ? 'eg-e' : '';
}
export function egAvatar(o) {
  return '';
} // Eğitmen panelinde öğrenci isminin solundaki yuvarlak baş harf rozeti kaldırıldı (yönetici paneliyle aynı)
export function egTelHtml(o) {
  const d = String(o.tel || '').replace(/\D/g, '');
  if (!d) return '';
  return `<div style="font-size:12px;margin-top:2px;display:flex;gap:10px;align-items:center;"><a href="tel:+${d}" style="color:var(--cyan);text-decoration:none;">📞 +${d}</a><a href="https://wa.me/${d}" target="_blank" rel="noopener" style="color:var(--green);text-decoration:none;">💬 WhatsApp</a></div>`;
}
export const egAd = o => egEsc((o.ad || '') + ' ' + (o.soyad || '')).trim();
export const egAdSirala = (a, b) =>
  ((a.ad || '') + (a.soyad || '')).localeCompare((b.ad || '') + (b.soyad || ''), 'tr');
export function egDurumRozet(o, kayit) {
  if (o.asistan) return '<span class="badge badge-purple">' + t('eg_asistan') + '</span>';
  if (kayit && kayit.dondu) return '<span class="badge badge-cyan">' + t('donduruldu_kucuk') + '</span>';
  const pasif = o.durum === 'pasif' || (kayit && !kayit.kayitli);
  return pasif
    ? '<span class="badge badge-gray">' + t('eg_pasif') + '</span>'
    : '<span class="badge badge-green">' + t('eg_aktif') + '</span>';
}
export function egPasifMi(o, kayit) {
  return o.durum === 'pasif' || (kayit && !kayit.kayitli);
}
