import { ekraniCiz } from '../cekirdek/cizim.js';
import { LANG, LC, t } from '../dil/ceviri.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';
import { EG, EG_TOKEN } from './durum.js';
import { egAd } from './ogrenci-satiri.js';
import { egEsc } from '../ortak/metin.js';
import { egApi, egVeriTazele } from './sunucu.js';

// ── Özel ders: yalnızca planlama ──
/** @param {OzelPaket} p */
export const egKalan = p => (Number(p.toplamSaat) || 0) - (Number(p.yapilanSaat) || 0);
/** @param {string} id */
export function egOgAdi(id) {
  const o = EG.ozelOgrenciler.find(x => x.id === id);
  return o ? egAd(o) : '—';
}
export function egBugun() {
  const d = new Date(Date.now() + new Date().getTimezoneOffset() * -60000);
  return d.toISOString().slice(0, 10);
}
/** @param {string | Tarih | undefined} t */
function egTarihYaz(t) {
  try {
    return new Date(t + 'T00:00:00').toLocaleDateString(LC(), { weekday: 'short', day: 'numeric', month: 'long' });
  } catch (e) {
    return t;
  }
}
/** @param {number} s */
export function egSaatYaz(s) {
  return s % 1 === 0 ? String(s) : Math.floor(s) + (LANG === 'tr' || LANG === 'ru' ? ',5' : '.5');
}
/** @param {HTMLElement} el */
export function egRenderOzel(el) {
  const aktifPaketler = EG.paketler.filter(p => egKalan(p) > 0.0001);
  const bugun = egBugun();
  const gelecek = EG.seanslar
    .filter(x => x.tarih >= bugun)
    .sort((a, b) => (a.tarih + a.saat).localeCompare(b.tarih + b.saat));
  const gecmis = EG.seanslar
    .filter(x => x.tarih < bugun)
    .sort((a, b) => (b.tarih + b.saat).localeCompare(a.tarih + a.saat))
    .slice(0, 15);
  /** @param {boolean} duzenlenebilir */
  const satir = (
    x,
    duzenlenebilir
  ) => `<div class="eg-ogsatir"><div style="flex:1;min-width:0;"><div>${egOgAdi(x.ogrenciId)}</div><div style="font-size:12px;color:var(--text3);">${egTarihYaz(x.tarih)} · ${egEsc(x.saat)} · ${egSaatYaz(x.sure)} ${t('eg_saat_kisa')}</div></div>
    ${x.dusuldu ? '<span class="badge badge-green">' + t('eg_islendi') + '</span>' : duzenlenebilir ? `<button class="btn btn-ghost btn-sm" onclick="egDersForm('${x.id}')">✎</button><button class="btn btn-danger btn-sm" onclick="egDersSil('${x.id}')">🗑</button>` : '<span class="badge badge-gray">' + t('eg_islenmedi') + '</span>'}</div>`;
  el.innerHTML = `
    <button class="btn" style="width:100%;padding:13px;background:var(--cyanbg,rgba(34,211,238,.14));color:var(--cyan);border:1px solid #22d3ee40;margin-bottom:14px;" onclick="egDersForm()" ${aktifPaketler.length ? '' : 'disabled'}>＋ ${t('eg_ders_planla')}</button>
    ${aktifPaketler.length ? '' : '<div style="font-size:12px;color:var(--text3);margin:-6px 0 14px;">' + t('eg_aktif_paket_yok_ogr') + '</div>'}
    <div class="portal-card"><div style="font-weight:600;margin-bottom:6px;">${t('eg_paketlerim')}</div>${
      aktifPaketler.length
        ? aktifPaketler
            .map(
              p =>
                `<div class="eg-ogsatir"><div style="flex:1;">${egOgAdi(p.ogrenciId)}</div><span style="font-size:13px;color:var(--text2);">${egSaatYaz(egKalan(p))} / ${egSaatYaz(p.toplamSaat)} ${t('eg_saat_kaldi')}</span></div>`
            )
            .join('')
        : '<div style="font-size:12px;color:var(--text3);">' + t('eg_aktif_paket_yok') + '</div>'
    }</div>
    <div class="portal-card"><div style="font-weight:600;margin-bottom:6px;">${t('eg_planlanan')}</div>${gelecek.length ? gelecek.map(x => satir(x, true)).join('') : '<div style="font-size:12px;color:var(--text3);">' + t('eg_planlanmis_yok') + '</div>'}</div>
    ${gecmis.length ? `<div class="portal-card"><div style="font-weight:600;margin-bottom:6px;">${t('eg_gecmis')}</div>${gecmis.map(x => satir(x, false)).join('')}</div>` : ''}`;
}
/** @param {string} id */
export function egDersSil(id) {
  confirm_(t('dersi_sil'), t('eg_ders_sil_aciklama'), async () => {
    try {
      await egApi('e_plan_sil', { id });
      await egVeriTazele();
      ekraniCiz('egitmen-paneli');
      toastGoster('✓ ' + t('eg_ders_silindi'));
    } catch (e) {
      alert(e.message);
    }
  });
}

export function baslat() {
  setInterval(() => {
    if (
      EG_TOKEN &&
      !document.hidden &&
      document.getElementById('egitmen-screen').style.display === 'flex' &&
      !document.querySelector('.overlay.open')
    ) {
      egVeriTazele()
        .then(() => ekraniCiz('egitmen-paneli'))
        .catch(() => {});
    }
  }, 60000);
}
