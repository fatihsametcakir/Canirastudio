// Ödeme düzenleme ve silmenin onaya gönderilmesi
import { ONAY_LISTE, onayFarklar } from '../onay/onay-talebi.js';
import { odEtkiSayi, odemeEtki } from './odeme-etkisi.js';
import { L3, t } from '../dil/ceviri.js';
import { ata__ONAYSIZ, onayGerekliMi } from '../onay/onay-durumu.js';
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { S } from '../cekirdek/durum.js';
import { odemeIptalEt } from './odeme-iptal-kaydi.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';
import { renderAll } from '../cekirdek/cizim.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';
import { showToast } from '../ortak/bildirim-kutusu.js';

/** @param {string} tip */
export async function onayTalepGonder(tip, od, yeni) {
  try {
    const _farklar =
      tip === 'odeme_duzenle'
        ? onayFarklar(od, yeni).concat(
            odemeEtki(od, yeni)
              .filter(x => x.degisti)
              .map(x => ({
                ad: L3('Ders sayısı', 'Lesson count', 'Число уроков') + (x.ad ? ' (' + x.ad + ')' : ''),
                eski: odEtkiSayi(x.once.v),
                yeni: odEtkiSayi(x.sonra.v)
              }))
          )
        : [];
    if (!(await onayGerekliMi(tip))) {
      // onay kapalı: ödeme silme/düzenleme hemen uygulanır
      const ben = onayKendiEposta(),
        ek = { talepEden: ben, onaylayan: ben, onaysiz: true };
      const og0 = S.ogrenciler.find(o => o.id === od.ogrenciId),
        si0 = S.siniflar.find(x => x.id === od.sinifId);
      if (tip === 'odeme_sil') {
        await odemeIptalEt(od, si0 ? si0.ad : '?', ek);
      } else {
        await db.collection('odemeler').doc(od.id).update(yeni);
        const i = S.odemeler.findIndex(o => o.id === od.id);
        if (i >= 0) S.odemeler[i] = { ...S.odemeler[i], ...yeni, id: od.id };
        await ogrenciOlayEkle(
          yeni.ogrenciId || od.ogrenciId,
          yeni.sinifId || od.sinifId,
          si0 ? si0.ad : '?',
          'odeme_duzenlendi',
          null,
          null,
          { ...ek, odemeId: od.id, detay: _farklar }
        );
      }
      _poll('odemeler');
      try {
        renderAll();
      } catch (_) {}
      ata__ONAYSIZ(Date.now());
      return true;
    }
    const mevcut = (await fsTumBelgeler('onay_talepleri')).find(x => x.durum === 'bekliyor' && x.odemeId === od.id);
    if (mevcut) {
      showToast(t('onay_zaten'), 'error');
      return false;
    }
    const og = S.ogrenciler.find(o => o.id === od.ogrenciId),
      si = S.siniflar.find(x => x.id === od.sinifId);
    const kayit = {
      tip,
      odemeId: od.id,
      ogrenciId: od.ogrenciId || null,
      sinifId: od.sinifId || null,
      ogrenciAd: og ? og.ad + ' ' + (og.soyad || '') : '?',
      sinifAd: si ? si.ad : '?',
      eski: JSON.parse(JSON.stringify(od)),
      yeni: yeni ? JSON.parse(JSON.stringify(yeni)) : null,
      farklar: _farklar,
      talepEden: onayKendiEposta(),
      talepZaman: Date.now(),
      durum: 'bekliyor'
    };
    const r = await db.collection('onay_talepleri').add(kayit);
    ONAY_LISTE.push({ ...kayit, id: r.id });
    return true;
  } catch (e) {
    showToast('Talep gönderilemedi: ' + e.message, 'error');
    return false;
  }
}
