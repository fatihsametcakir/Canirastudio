import { db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { ONAY_ISLEM } from '../onay/onay-islemleri.js';
import { onayIste } from '../onay/onay-talebi.js';
import { giderFarkSatirlari, giderFarki } from '../yonetim/islem-kaydi-farki.js';
import {
  GIDER_AYARLARI,
  GIDER_AYARLARI_YUKLENDI,
  giderAyarlariTazele,
  giderAyarlariniOnbellekleYukle,
  giderDocId
} from './gider-verisi.js';

// egitmenler koleksiyonu: {ad, basEgitmen:bool}
// gider_ayarlari dokümanı: {kira, basEgitmenPayPct}
// Sınıf → egitmenId alanı

/** @param {number} kira @param {number} pct @param {any} [grupKiraGecmisi] @param {any} [pratikKiraGecmisi] @param {any} [pratikIptalTarihleri] @param {any} [ozelKiraGecmisi] @param {any} [pratikIptalAciklamalari] @param {any} [ekGiderler] @param {any} [ekGelirler] */
export async function giderAyarlariniKaydet(
  kira,
  pct,
  grupKiraGecmisi,
  pratikKiraGecmisi,
  pratikIptalTarihleri,
  ozelKiraGecmisi,
  pratikIptalAciklamalari,
  ekGiderler,
  ekGelirler
) {
  // Ayarlar henüz başarıyla okunmadıysa kaydetme: boş varsayılanlar mevcut kira geçmişinin üzerine yazılmasın
  if (!GIDER_AYARLARI_YUKLENDI) {
    await giderAyarlariTazele(true);
    if (!GIDER_AYARLARI_YUKLENDI) throw new Error('Gider ayarları yüklenemedi, tekrar deneyin.');
  }
  /** @type {GiderAyarlari} */
  const veri = { kira: parseFloat(kira) || 0, basEgitmenPayPct: parseFloat(pct) || 0 };
  if (grupKiraGecmisi !== undefined) veri.grupKiraGecmisi = grupKiraGecmisi;
  else if (GIDER_AYARLARI.grupKiraGecmisi) veri.grupKiraGecmisi = GIDER_AYARLARI.grupKiraGecmisi;
  if (pratikKiraGecmisi !== undefined) veri.pratikKiraGecmisi = pratikKiraGecmisi;
  else if (GIDER_AYARLARI.pratikKiraGecmisi) veri.pratikKiraGecmisi = GIDER_AYARLARI.pratikKiraGecmisi;
  if (pratikIptalTarihleri !== undefined) veri.pratikIptalTarihleri = pratikIptalTarihleri;
  else if (GIDER_AYARLARI.pratikIptalTarihleri) veri.pratikIptalTarihleri = GIDER_AYARLARI.pratikIptalTarihleri;
  if (ozelKiraGecmisi !== undefined) veri.ozelKiraGecmisi = ozelKiraGecmisi;
  else if (GIDER_AYARLARI.ozelKiraGecmisi) veri.ozelKiraGecmisi = GIDER_AYARLARI.ozelKiraGecmisi;
  if (pratikIptalAciklamalari !== undefined) veri.pratikIptalAciklamalari = pratikIptalAciklamalari;
  else if (GIDER_AYARLARI.pratikIptalAciklamalari)
    veri.pratikIptalAciklamalari = GIDER_AYARLARI.pratikIptalAciklamalari;
  if (GIDER_AYARLARI.egOdemeler) veri.egOdemeler = GIDER_AYARLARI.egOdemeler;
  if (ekGiderler !== undefined) veri.ekGiderler = ekGiderler;
  else if (GIDER_AYARLARI.ekGiderler) veri.ekGiderler = GIDER_AYARLARI.ekGiderler;
  if (ekGelirler !== undefined) veri.ekGelirler = ekGelirler;
  else if (GIDER_AYARLARI.ekGelirler) veri.ekGelirler = GIDER_AYARLARI.ekGelirler;
  if (GIDER_AYARLARI.egOdemeTutarlari) veri.egOdemeTutarlari = GIDER_AYARLARI.egOdemeTutarlari;
  // Kira/gider ayarları doğrudan yazılmaz: değişiklik başka bir yöneticinin onayına gider
  const GA_ALAN = [
    'ekGiderler',
    'ekGelirler',
    'kira',
    'basEgitmenPayPct',
    'grupKiraGecmisi',
    'pratikKiraGecmisi',
    'pratikIptalTarihleri',
    'ozelKiraGecmisi',
    'pratikIptalAciklamalari'
  ];
  const degisen = GA_ALAN.filter(
    k => k in veri && JSON.stringify(GIDER_AYARLARI[k] ?? null) !== JSON.stringify(veri[k] ?? null)
  );
  if (!degisen.length) return;
  const fark = JSON.stringify(giderFarki(GIDER_AYARLARI, veri, degisen)),
    farklar = giderFarkSatirlari({ islem: 'gider_ayar', args: { fark } }) || [];
  const ok = await onayIste(
    'gider_ayar',
    giderDocId() + ':' + degisen.join(','),
    'Kira / Gider ayarları',
    [],
    farklar,
    { docId: giderDocId(), degisen, veri, fark }
  );
  if (!ok) throw new Error(t('onay_zaten'));
  return 'onay';
}

export function baslat() {
  ONAY_ISLEM.gider_ayar = async (a, /** @type {unknown} */ ek) => {
    const ref = db.collection('ayarlar').doc(a.docId);
    const d = await ref.get();
    const yeni = { ...(d.exists ? d.data() : {}) };
    for (const k of a.degisen) yeni[k] = a.veri[k];
    await ref.set(yeni);
    try {
      await giderAyarlariniOnbellekleYukle();
    } catch (e) {}
  };
}
