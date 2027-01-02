import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { confirm_, openModal } from '../ortak/pencere.js';
import { ozelIadeUygula } from './saat-islemleri.js';
import { seansYedegi, yedegiGeriYukle } from '../yonetim/geri-alma.js';
import { fmtSaat } from '../ortak/metin.js';
import { ozelDersPaketSaati, ozelEskiIadeUyarisi } from './saat-metni.js';
import { ozelDersBekliyorMu, ozelDersKilitliMi } from './ders-durumu.js';
import { setSyncing } from '../cekirdek/cizim.js';

/** @param {string | undefined} paketId */
export function openPaketDersler(paketId) {
  const p = S.ozelPaketler.find(x => x.id === paketId);
  if (!p) return;
  const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
  document.getElementById('m-paket-dersler-title').textContent =
    '📋 ' + (og ? og.ad + ' ' + (og.soyad || '') : t('dersler'));
  const seanslar = S.ozelSeanslar
    .filter(s => s.paketId === paketId || (Array.isArray(s.dusumler) && s.dusumler.some(d => d.paketId === paketId)))
    .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
  const el = document.getElementById('m-paket-dersler-content');
  if (!seanslar.length) {
    el.innerHTML =
      '<div style="font-size:13px;color:var(--text3);padding:16px 0;text-align:center;">' +
      t('henuz_ders_yok') +
      '</div>';
  } else {
    /** @param {boolean} planli */
    const satir = (s, planli) => {
      const eg = S.egitmenler.find(e => e.id === s.egitmenId);
      return `<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:7px;border-radius:var(--radius-sm);background:${planli ? 'rgba(251,191,36,.10)' : 'rgba(52,211,153,.12)'};border:1px solid ${planli ? '#fbbf2455' : '#34d39955'};border-left:4px solid ${planli ? 'var(--amber)' : 'var(--green)'};">
        <span style="width:26px;height:26px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:${planli ? '13px' : '15px'};font-weight:800;background:${planli ? 'var(--amber)' : 'var(--green)'};color:#0d0d14;">${planli ? '🕐' : '✓'}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:600;">${formatDate(s.tarih)}${s.saat ? ' · ' + s.saat : ''}${planli ? ' <span class="badge badge-amber" style="font-size:10px;">' + t('ders_planli_rozet') + '</span>' : ' <span class="badge badge-green" style="font-size:10px;">' + t('eg_islendi') + '</span>'}</div>
          <div style="font-size:11px;color:var(--text3);">${fmtSaat(ozelDersPaketSaati(s, paketId))} ${t('saat')}${Array.isArray(s.dusumler) && Math.abs(ozelDersPaketSaati(s, paketId) - (s.sure || 1)) > 0.01 ? ' (toplam ' + fmtSaat(s.sure || 1) + ' saatlik ders, kalanı diğer paketten)' : ''}${eg ? ' · ' + eg.ad : ''}${s.kaynak === 'takvim' ? ' · ' + t('takvimden') : ''}</div>
        </div>
        <button class="btn btn-danger btn-sm" style="white-space:nowrap;${ozelDersBekliyorMu(s.id) ? 'opacity:.45;' : ''}" onclick="dersKaydiSil('${s.id}')">${ozelDersBekliyorMu(s.id) ? L3('Onay Bekliyor', 'Awaiting', 'Ждёт') : ozelDersKilitliMi(s) ? L3('İptal Et', 'Cancel', 'Отменить') : t('btn_sil')}</button>
      </div>`;
    };
    const yapilan = seanslar.filter(x => x.dusuldu),
      planli = seanslar
        .filter(x => !x.dusuldu)
        .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || '') || (a.saat || '').localeCompare(b.saat || ''));
    /** @param {string} m @param {string} n @param {string} renk */
    const baslik = (m, n, renk) =>
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;color:' +
      renk +
      ';margin:16px 0 8px;padding:8px 12px;border-radius:var(--radius-sm);background:color-mix(in srgb,' +
      renk +
      ' 14%,transparent);text-transform:uppercase;letter-spacing:.04em;"><span>' +
      m +
      '</span><span style="font-size:13px;white-space:nowrap;">' +
      n +
      '</span></div>';
    /** @param {OzelSeans[]} l */
    const ozet = l =>
      l.length +
      ' ' +
      t('ders') +
      ' · ' +
      fmtSaat(Math.round(l.reduce((a, x) => a + ozelDersPaketSaati(x, paketId), 0) * 10) / 10) +
      ' ' +
      t('eg_saat_kisa');
    el.innerHTML =
      (yapilan.length
        ? baslik('✓ ' + t('ders_yapilan_baslik'), ozet(yapilan), 'var(--green)') +
          yapilan.map(x => satir(x, false)).join('')
        : '') +
      (planli.length
        ? baslik('🕐 ' + t('ders_planli_baslik'), ozet(planli), 'var(--amber)') +
          planli.map(x => satir(x, true)).join('')
        : '');
  }
  openModal('m-paket-dersler');
}
/** @param {string} id */
export async function dersKaydiSil(id) {
  const s = S.ozelSeanslar.find(x => x.id === id);
  if (!s) return;
  const dusulduMu = s.dusuldu;
  confirm_(t('dersi_sil'), dusulduMu ? t('ders_sil_saat_geri') : t('ders_sil_aciklama'), async () => {
    setSyncing(true);
    try {
      const _yedek = seansYedegi(s);
      if (dusulduMu) {
        const iade = await ozelIadeUygula(s); // her pakete tam olarak düşülen saat kadar geri verilir
        _poll('ozelPaketler');
        ozelEskiIadeUyarisi(s, iade);
      }
      await db.collection('ozelSeanslar').doc(id).delete();
      _poll('ozelSeanslar');
      geriAlBildirimi('Ders silindi', () => yedegiGeriYukle(_yedek, () => openPaketDersler(s.paketId)));
    } catch (e) {
      alert('Hata: ' + e.message);
    }
    setSyncing(false);
    setTimeout(() => openPaketDersler(s.paketId), 300);
  });
}
