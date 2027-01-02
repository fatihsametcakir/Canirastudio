import { showToast } from '../ortak/bildirim-kutusu.js';
import { fmtSaat } from '../ortak/metin.js';
import { ozelPaketAktifMi, ozelPaketKalan } from '../hesap/ozel-ders.js';
import { S } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';

// Eski kayıtlarda iade miktarı tahmindir; kullanıcıya haber ver
/** @param {OzelSeans} seans @param {OzelDusum[]} plan */
export function ozelEskiIadeUyarisi(seans, plan) {
  if (Array.isArray(seans.dusumler) || !plan.length) return;
  const toplam = plan.reduce((a, d) => a + d.saat, 0);
  showToast(
    'Eski kayıt: ' +
      fmtSaat(Math.round(toplam * 10) / 10) +
      ' saat geri verildi. Yanlışsa paketi düzenleyip "Yapılan Saat"i düzelt.',
    'success'
  );
}
// Öğrencinin AKTİF paketlerinin kalan saatini eğitmen bazında toplayıp liste metni üretir.
// Aynı eğitmenin (veya aynı eğitmen grubunun) birden fazla aktif paketi varsa saatler toplanır;
// farklı eğitmenlerin paketleri ayrı ayrı yazılır. Aktif paket yoksa null döner.
/** @param {OzelPaket[]} paketler */
export function ozelKalanSaatMetni(paketler) {
  const gruplar = new Map();
  paketler.filter(ozelPaketAktifMi).forEach(p => {
    const ids = [...(p.egitmenIds || [])].sort();
    const adlar = ids
      .map(id => {
        const e = S.egitmenler.find(x => x.id === id);
        return e ? e.ad : null;
      })
      .filter(Boolean);
    const key = ids.join('|');
    const g = gruplar.get(key) || { ad: adlar.join(' & '), saat: 0, top: 0 };
    g.saat += ozelPaketKalan(p);
    g.top += Number(p.toplamSaat) || 0;
    gruplar.set(key, g);
  });
  if (!gruplar.size) return null;
  const liste = [...gruplar.values()].map(g => ({
    ad: g.ad,
    saat: Math.round(g.saat * 10) / 10,
    top: Math.round(g.top * 10) / 10
  }));
  if (liste.length === 1 && !liste[0].ad)
    return fmtSaat(liste[0].saat) + ' / ' + fmtSaat(liste[0].top) + ' ' + t('saat_kaldi');
  return liste
    .map(g => (g.ad || '—') + ': ' + fmtSaat(g.saat) + ' / ' + fmtSaat(g.top) + ' ' + t('saat_kaldi'))
    .join(' · ');
}
// Bir dersin belirli pakete düşen saati (ders listesinde göstermek için)
/** @param {OzelSeans} seans @param {string | undefined} paketId */
export function ozelDersPaketSaati(seans, paketId) {
  if (Array.isArray(seans.dusumler)) {
    const d = seans.dusumler.find(x => x.paketId === paketId);
    return d ? d.saat : 0;
  }
  return seans.sure || 1;
}
