import { bildirimlerAc } from '../bildirim/bildirimler.js';
import { S } from '../cekirdek/durum.js';
import { kayitYenile } from '../cekirdek/havuz.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { ONAY_ISLEM, OnayGecersiz } from './onay-islemleri.js';
import { onayFarklar, onayOdemeOzet } from './onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { SUBE } from '../sube/sube-verisi.js';
import { IK } from '../yonetim/islem-kaydi-durumu.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';
import { odemeIptalEt } from '../odeme/odeme-iptal-kaydi.js';

/** @param {string} id @param {string} karar */
export async function onayKarar(id, karar) {
  try {
    const x = (await fsTumBelgeler('onay_talepleri')).find(z => z.id === id);
    if (!x || x.durum !== 'bekliyor') {
      bildirimlerAc();
      return;
    }
    const ben = onayKendiEposta(),
      benim = x.talepEden === ben,
      simdi = Date.now();
    if (karar === 'geri') {
      if (!benim) return;
      await db
        .collection('onay_talepleri')
        .doc(id)
        .update({ durum: 'geri_cekildi', karar: { kisi: ben, zaman: simdi } });
      showToast(t('onay_geri_ok'), 'success');
      bildirimlerAc();
      return;
    }
    if (benim) {
      showToast(t('onay_kendi_yasak'), 'error');
      return;
    }
    if (x.tip === 'genel' && x.sube && SUBE.aktif && x.sube !== SUBE.aktif) {
      const b = (SUBE.liste.find(z => z.id === x.sube) || {}).ad || x.sube;
      showToast(t('onay_sube_farkli') + ' ' + b, 'error');
      return;
    }
    setSyncing(true);
    const ek = { talepEden: x.talepEden, onaylayan: ben };
    IK.talep = x.talepEden || '';
    if (karar === 'reddet') {
      await db
        .collection('onay_talepleri')
        .doc(id)
        .update({ durum: 'reddedildi', karar: { kisi: ben, zaman: simdi } });
      if (x.tip !== 'genel')
        await ogrenciOlayEkle(x.ogrenciId, x.sinifId, x.sinifAd, 'odeme_talep_red', null, null, {
          ...ek,
          ozet:
            (x.tip === 'odeme_sil' ? t('onay_silme_talebi') : t('onay_duzenleme_talebi')) +
            ' · ' +
            onayOdemeOzet(x.eski || {})
        });
      showToast(t('onay_red_ok'), 'success');
    } else {
      if (x.tip === 'genel') {
        const h = ONAY_ISLEM[x.islem];
        if (!h) throw new Error('Bilinmeyen işlem: ' + x.islem);
        let gecersiz = false;
        try {
          await h(x.args, ek);
        } catch (e) {
          if (e instanceof OnayGecersiz) gecersiz = true;
          else throw e;
        }
        await db
          .collection('onay_talepleri')
          .doc(id)
          .update({ durum: gecersiz ? 'gecersiz' : 'onaylandi', karar: { kisi: ben, zaman: simdi } });
        if (gecersiz) showToast(t('onay_gecersiz'), 'error');
        else {
          _poll('ogrenciler');
          _poll('siniflar');
          _poll('odemeler');
          renderAll();
          showToast(t('onay_ok_uygulandi'), 'success');
        }
        setSyncing(false);
        bildirimlerAc();
        return;
      }
      // Talepten sonra ödeme değişmiş/silinmişse talep geçersizdir
      const guncel = (await fsTumBelgeler('odemeler')).find(o => o.id === x.odemeId);
      if (!guncel || onayFarklar(x.eski, guncel).length) {
        await db
          .collection('onay_talepleri')
          .doc(id)
          .update({ durum: 'gecersiz', karar: { kisi: ben, zaman: simdi } });
        showToast(t('onay_gecersiz'), 'error');
      } else {
        if (x.tip === 'odeme_sil') {
          await odemeIptalEt({ ...x.eski, id: x.odemeId }, x.sinifAd, ek);
        } else {
          await db.collection('odemeler').doc(x.odemeId).update(x.yeni);
          kayitYenile('odemeler', x.odemeId, { ...x.yeni, id: x.odemeId });
          await ogrenciOlayEkle(
            x.yeni.ogrenciId || x.ogrenciId,
            x.yeni.sinifId || x.sinifId,
            x.sinifAd,
            'odeme_duzenlendi',
            null,
            null,
            { ...ek, odemeId: x.odemeId, detay: x.farklar || [] }
          );
        }
        await db
          .collection('onay_talepleri')
          .doc(id)
          .update({ durum: 'onaylandi', karar: { kisi: ben, zaman: simdi } });
        _poll('odemeler');
        renderAll();
        showToast(t('onay_ok_uygulandi'), 'success');
      }
    }
  } catch (e) {
    showToast('İşlem başarısız: ' + e.message, 'error');
  }
  setSyncing(false);
  bildirimlerAc();
}

// Başka modüllerden değiştirilebilen değerler
/** @param {Function} v */
export function ata_onayKarar(v) {
  return (onayKarar = v);
}
