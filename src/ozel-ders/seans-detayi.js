import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { formatDate } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { geriAlBildirimi, showToast } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { fmtSaat } from './paket-formu.js';
import { ozelEskiIadeUyarisi, ozelIadeUygula, ozelSaatDuzelt } from './saat-islemleri.js';
import { seansKisi } from './seans-kisi.js';
import { studyoAd } from '../sube/studyo.js';
import { setSyncing } from '../uygulama/veri-akisi.js';
import { seansYedegi, yedegiGeriYukle } from '../yonetim/geri-alma.js';
import { ozelDersBekliyorMu, ozelDersKilitliMi } from './ozel-ders-iptali.js';

export function otSeansDetay(id) {
  const s = S.ozelSeanslar.find(x => x.id === id);
  if (!s) return;
  const og = seansKisi(s.ogrenciId);
  const eg = S.egitmenler.find(e => e.id === s.egitmenId);
  const durum = s.paketId
    ? s.dusuldu
      ? 'Paketten düşüldü ✓'
      : 'Ders saati henüz geçmedi, düşülmedi'
    : 'Aktif pakete bağlı değil';
  document.getElementById('m-seans-detay-title').textContent = og ? og.ad + ' ' + (og.soyad || '') : 'Ders';
  document.getElementById('m-seans-detay-content').innerHTML = `
    <div class="grad-card gc-cyan" style="margin-bottom:16px;">
      <div style="font-size:14px;color:var(--text2);margin-bottom:4px;">${formatDate(s.tarih)} · ${s.saat}</div>
      <div style="font-size:18px;font-weight:600;font-family:Inter,sans-serif;">${fmtSaat(s.sure || 1)} saat${eg ? ' · ' + eg.ad : ''} · ${studyoAd(s.studyo || 1)}</div>
      <div style="font-size:12px;color:var(--text3);margin-top:6px;">${durum}</div>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-ghost" style="flex:1;${s.dusuldu ? 'opacity:.5;' : ''}" ${s.dusuldu ? 'disabled' : ''} onclick="otSeansDuzenle('${id}')">✎ Düzenle</button>
      <button class="btn btn-danger" style="flex:1;${ozelDersBekliyorMu(id) ? 'opacity:.45;' : ''}" onclick="otSeansSil('${id}')">${ozelDersBekliyorMu(id) ? L3('Onay Bekliyor', 'Awaiting Approval', 'Ждёт подтверждения') : ozelDersKilitliMi(s) ? L3('✕ İptal Et', '✕ Cancel', '✕ Отменить') : '🗑 ' + t('btn_sil')}</button>
    </div>
    ${ozelDersKilitliMi(s) ? '<div style="font-size:11px;color:var(--text3);margin-top:10px;">' + L3('Ders yapılmadıysa iptal edin; başka bir yönetici onaylar.', 'If the lesson did not happen, cancel it; another manager approves.', 'Если урока не было, отмените; подтвердит другой руководитель.') + '</div>' : ''}
    ${s.dusuldu ? '<div style="font-size:11px;color:var(--text3);margin-top:10px;">Paketten düşülmüş dersler düzenlenemez.</div>' : ''}
  `;
  openModal('m-seans-detay');
}
/** @param {OzelSeans | undefined} s */
export function otSeansGecmisMi(s) {
  if (!s || !s.tarih) return false;
  const dt = new Date(s.tarih + 'T' + ozelSaatDuzelt(s.saat || '00:00') + ':00');
  return !isNaN(dt.getTime()) && dt.getTime() <= simdikiZaman().getTime();
}
export function otSeansSil(id) {
  const s = S.ozelSeanslar.find(x => x.id === id);
  if (otSeansGecmisMi(s)) {
    showToast('Geçmiş dersler silinemez', 'error');
    return;
  }
  const mesaj = s && s.dusuldu ? t('ders_sil_saat_geri') : t('ders_sil_aciklama');
  confirm_(t('dersi_sil'), mesaj, async () => {
    setSyncing(true);
    try {
      const _yedek = s ? seansYedegi(s) : [];
      if (s && s.dusuldu) {
        const iade = await ozelIadeUygula(s); // her pakete tam olarak düşülen saat kadar geri verilir
        _poll('ozelPaketler');
        ozelEskiIadeUyarisi(s, iade);
      }
      await db.collection('ozelSeanslar').doc(id).delete();
      if (s && s.ogrenciId)
        ogrenciOlayEkle(s.ogrenciId, null, null, 'ozel_ders_silindi', null, null, {
          ozet:
            (s.tarih ? formatDate(s.tarih) : '—') +
            ' · ' +
            (s.sure || 1) +
            ' saat' +
            (s.dusuldu ? ' (düşülen saat paketlere iade edildi)' : '')
        });
      _poll('ozelSeanslar');
      if (_yedek.length) geriAlBildirimi('Ders silindi', () => yedegiGeriYukle(_yedek));
    } catch (e) {
      alert('Hata: ' + e.message);
    }
    setSyncing(false);
    closeModal('m-seans-detay');
  });
}
