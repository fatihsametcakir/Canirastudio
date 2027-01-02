import { S } from '../cekirdek/durum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';

export function ozelDersOgrencileri() {
  const idSet = new Set(S.ozelPaketler.map(p => p.ogrenciId));
  return S.ogrenciler.filter(o => idSet.has(o.id) && !o.asistan); // asistanlar özel ders listelerinde görünmez
}
/** @param {string} ogrenciId */
export function ozelDersPaketiVarMi(ogrenciId) {
  return S.ozelPaketler.some(p => p.ogrenciId === ogrenciId);
}
/** @param {Ogrenci[]} adayListesi */
function ogrenciEslesirMi(ozel, adayListesi) {
  /** @param {string | undefined} t */
  const normTel = t => (t || '').replace(/\D/g, '');
  const ozelTel = normTel(ozel.tel);
  const ozelAdSoyad = ((ozel.ad || '') + ' ' + (ozel.soyad || '')).trim().toLocaleLowerCase('tr-TR');
  if (ozelTel.length >= 7) {
    const telMatch = adayListesi.find(o => normTel(o.tel) === ozelTel);
    if (telMatch) return telMatch;
  }
  return (
    adayListesi.find(o => ((o.ad || '') + ' ' + (o.soyad || '')).trim().toLocaleLowerCase('tr-TR') === ozelAdSoyad) ||
    null
  );
}
export async function ozelOgrencileriBirlestir() {
  const bekleyenler = S.ozelOgrenciler.filter(o => !o.migrasyonTamamlandi);
  if (!bekleyenler.length) {
    alert(t('birlestirilecek_kalmadi'));
    return;
  }
  const btn = document.getElementById('birlestir-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = t('birlestiriliyor');
  }
  setSyncing(true);
  let eslesen = 0,
    yeniEklenen = 0,
    hataSay = 0;
  const gunlukOgrenciler = [...S.ogrenciler]; // eşleştirme sırasında yeni eklenenleri de aday listesine katmak için
  for (const ozel of bekleyenler) {
    try {
      const eslesme = ogrenciEslesirMi(ozel, gunlukOgrenciler);
      let hedefId;
      if (eslesme) {
        hedefId = eslesme.id;
        eslesen++;
      } else {
        const yeniData = {
          ad: ozel.ad,
          soyad: ozel.soyad || '',
          cinsiyet: ozel.cinsiyet || 'k',
          tel: ozel.tel || '',
          not: ''
        };
        const eklendi = await db.collection('ogrenciler').add(yeniData);
        hedefId = eklendi.id;
        gunlukOgrenciler.push({ id: hedefId, ...yeniData });
        yeniEklenen++;
      }
      const paketler = S.ozelPaketler.filter(p => p.ogrenciId === ozel.id);
      for (const p of paketler) {
        await db.collection('ozelPaketler').doc(p.id).update({ ogrenciId: hedefId });
      }
      const seanslar = S.ozelSeanslar.filter(s => s.ogrenciId === ozel.id);
      for (const s of seanslar) {
        await db.collection('ozelSeanslar').doc(s.id).update({ ogrenciId: hedefId });
      }
      await db
        .collection('ozelOgrenciler')
        .doc(ozel.id)
        .update({ migrasyonTamamlandi: true, migrasyonHedefId: hedefId });
    } catch (e) {
      hataSay++;
    }
  }
  _poll('ogrenciler');
  _poll('ozelPaketler');
  _poll('ozelSeanslar');
  _poll('ozelOgrenciler');
  setSyncing(false);
  if (btn) {
    btn.disabled = false;
    btn.textContent = t('birlestir_btn_metni');
  }
  alert(t('birlestirme_sonuc').replace('{e}', eslesen).replace('{y}', yeniEklenen).replace('{h}', hataSay));
  setTimeout(() => renderAll(), 300);
}
