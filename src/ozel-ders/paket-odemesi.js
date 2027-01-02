import { S } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';
import { bugunTarih, formatDate, formatDateTamYil } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { LC, t } from '../dil/ceviri.js';
import { ozelPaketEksikTutar, ozelPaketOdemeleri, ozelPaketOdenen } from '../hesap/ozel-ders.js';
import { ONAY_ISLEM, OnayGecersiz } from '../onay/onay-islemleri.js';
import { onayIste } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { onayAsync, openModal } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { fmtSaat } from '../ortak/metin.js';
import { baslikSigdir } from '../ortak/sigdirma.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';

export let _ooSonId;

export function ooYeniId() {
  return 'od' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
export let /** @type {string | null} */ OO_PAKET = null,
  /** @type {string | null} */ OO_EDIT = null;
/** @param {string} paketId */
export function openOzelOdemeModal(paketId) {
  OO_PAKET = paketId;
  OO_EDIT = null;
  ooCiz();
  openModal('m-ozel-odeme');
}
export function ooCiz() {
  const p = S.ozelPaketler.find(x => x.id === OO_PAKET);
  if (!p) return;
  const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
  /** @param {number | SayiYaziOlabilir} n */
  const tl = n => (Number(n) || 0).toLocaleString(LC()) + ' ₺';
  const toplam = Number(p.tutar) || 0,
    odenen = ozelPaketOdenen(p),
    eksik = Math.max(0, toplam - odenen);
  const yuzde = toplam > 0 ? Math.min(100, Math.round((odenen / toplam) * 100)) : 100;
  document.getElementById('m-ozel-odeme-title').textContent =
    '💰 ' +
    (og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : '') +
    ' · ' +
    fmtSaat(p.toplamSaat) +
    ' saatlik paket';
  baslikSigdir(document.getElementById('m-ozel-odeme-title'));
  document.getElementById('oo-ozet').innerHTML = `<div style="display:flex;gap:8px;">
      <div style="flex:1;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:9px 11px;"><div style="font-size:10px;color:var(--text3);text-transform:uppercase;">Paket</div><div style="font-weight:600;">${tl(toplam)}</div></div>
      <div style="flex:1;background:var(--greenbg);border:1px solid #34d39940;border-radius:var(--radius-sm);padding:9px 11px;"><div style="font-size:10px;color:var(--text3);text-transform:uppercase;">Ödenen</div><div style="font-weight:600;color:var(--green);">${tl(odenen)}</div></div>
      <div style="flex:1;background:${eksik > 0 ? 'var(--accentbg)' : 'var(--surface2)'};border:1px solid ${eksik > 0 ? '#ff6b6b50' : 'var(--border)'};border-radius:var(--radius-sm);padding:9px 11px;"><div style="font-size:10px;color:var(--text3);text-transform:uppercase;">Kalan</div><div style="font-weight:600;color:${eksik > 0 ? 'var(--accent)' : 'var(--text2)'};">${tl(eksik)}</div></div>
    </div><div style="height:6px;border-radius:3px;margin-top:10px;background:linear-gradient(90deg,var(--green) ${yuzde}%,var(--accent) ${yuzde}%);"></div>`;
  const liste = [...ozelPaketOdemeleri(p)].sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''));
  const yontemAd = { nakit: 'Nakit', kart: 'Kart', havale: 'Havale/EFT' };
  document.getElementById('oo-liste').innerHTML =
    liste
      .map(
        o => `<div style="display:flex;align-items:center;gap:8px;padding:9px 11px;margin-bottom:6px;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);">
      <div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:600;">${tl(o.tutar)}</div><div style="font-size:11px;color:var(--text3);">${formatDateTamYil(o.tarih)} · ${yontemAd[o.yontem] || o.yontem || ''}</div></div>
      <button class="btn btn-sm btn-ghost" style="padding:4px 9px;" onclick="ooDuzenle('${o.id}')">✎</button>
      <button class="btn btn-sm btn-danger" style="padding:4px 9px;" aria-label="İptal Et" onclick="ooSil('${o.id}')">✕</button></div>`
      )
      .join('') || '<div style="font-size:13px;color:var(--text3);">Henüz ödeme yok.</div>';
  ooFormHazirla();
}
export function ooFormHazirla() {
  const p = S.ozelPaketler.find(x => x.id === OO_PAKET);
  if (!p) return;
  OO_EDIT = null;
  const eksik = ozelPaketEksikTutar(p);
  document.getElementById('oo-tutar').value = eksik > 0 ? eksik : '';
  document.getElementById('oo-tarih').value = bugunTarih();
  document.getElementById('oo-yontem').value = 'nakit';
  document.getElementById('oo-form-baslik').textContent = 'Ödeme ekle';
  document.getElementById('oo-kaydet').textContent = '＋ Ödeme ekle';
  document.getElementById('oo-iptal').style.display = 'none';
}
/** @param {string} id */
export function ooDuzenle(id) {
  const p = S.ozelPaketler.find(x => x.id === OO_PAKET);
  if (!p) return;
  const o = ozelPaketOdemeleri(p).find(x => x.id === id);
  if (!o) return;
  OO_EDIT = id;
  document.getElementById('oo-tutar').value = o.tutar;
  document.getElementById('oo-tarih').value = o.tarih || bugunTarih();
  document.getElementById('oo-yontem').value = o.yontem || 'nakit';
  document.getElementById('oo-form-baslik').textContent = 'Ödemeyi düzenle';
  document.getElementById('oo-kaydet').textContent = '✓ Kaydet';
  document.getElementById('oo-iptal').style.display = '';
}
/** @param {OzelPaket} p @param {OzelOdeme[]} liste */
async function ooYazCekirdek(p, liste) {
  const sirali = [...liste].sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''));
  const temiz = liste.map(o => ({ ...o, id: o.id === 'legacy' ? ooYeniId() : o.id }));
  await db.collection('ozelPaketler').doc(p.id).update({ odemeler: temiz, tarih: sirali[0].tarih });
  alanYaz(p, { odemeler: temiz, tarih: sirali[0].tarih });
  _poll('ozelPaketler');
}
/** @param {OzelPaket} p */
export function ooAdi(p) {
  const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
  return og ? (og.ad + ' ' + (og.soyad || '')).trim() : '?';
}
/** @param {OzelPaket} p */
async function ooYaz(p, liste) {
  setSyncing(true);
  try {
    await ooYazCekirdek(p, liste);
    ooCiz();
    renderAll();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
export async function ooKaydet() {
  const p = S.ozelPaketler.find(x => x.id === OO_PAKET);
  if (!p) return;
  const tutar = parseFloat(document.getElementById('oo-tutar').value);
  const tarih = document.getElementById('oo-tarih').value,
    yontem = document.getElementById('oo-yontem').value;
  if (!(tutar > 0)) {
    alert('Tutar giriniz.');
    return;
  }
  if (!tarih) {
    alert('Ödeme tarihini seçin.');
    return;
  }
  let liste = ozelPaketOdemeleri(p).map(o => ({ ...o }));
  const eskiOdeme = /** @type {OzelOdeme} */ (OO_EDIT ? liste.find(o => o.id === OO_EDIT) : null);
  if (OO_EDIT) liste = liste.map(o => (o.id === OO_EDIT ? { ...o, tarih, tutar, yontem } : o));
  else liste.push({ id: (_ooSonId = ooYeniId()), tarih, tutar, yontem });
  const toplamOdenen = liste.reduce((s, o) => s + (Number(o.tutar) || 0), 0),
    paketTutar = Number(p.tutar) || 0;
  if (
    toplamOdenen > paketTutar &&
    !(await onayAsync(
      'Toplam ödeme (' +
        toplamOdenen.toLocaleString(LC()) +
        ' ₺) paket tutarını (' +
        paketTutar.toLocaleString(LC()) +
        ' ₺) aşıyor. Yine de kaydedilsin mi?',
      'Ödeme tutarı aşıyor'
    ))
  )
    return;
  if (OO_EDIT) {
    // Özel ders ödemesi düzenleme: başka bir yöneticinin onayına gider
    /** @param {unknown} n */
    const tl = n => (Number(n) || 0).toLocaleString(LC()) + ' ₺';
    const farklar = [];
    if ((Number(eskiOdeme.tutar) || 0) !== tutar)
      farklar.push({ ad: t('onay_a_tutar'), eski: tl(eskiOdeme.tutar), yeni: tl(tutar) });
    if ((eskiOdeme.tarih || '') !== tarih)
      farklar.push({
        ad: t('onay_a_tarih'),
        eski: eskiOdeme.tarih ? formatDate(eskiOdeme.tarih) : '—',
        yeni: formatDate(tarih)
      });
    if ((eskiOdeme.yontem || '') !== yontem)
      farklar.push({ ad: t('onay_a_yontem'), eski: eskiOdeme.yontem || '—', yeni: yontem });
    if (!farklar.length) {
      showToast(t('onay_degisiklik_yok'), 'error');
      return;
    }
    const eid = OO_EDIT,
      pid = p.id;
    const ok = await onayIste('ozel_odeme_duzenle', pid + ':' + eid, ooAdi(p), [], farklar, {
      paketId: pid,
      odemeId: eid,
      yeni: { tarih, tutar, yontem },
      farklar
    });
    if (ok) {
      OO_EDIT = null;
      ooCiz();
    }
    return;
  }
  await ooYaz(p, liste);
  if (p.ogrenciId)
    ogrenciOlayEkle(p.ogrenciId, null, null, 'ozel_odeme_eklendi', null, null, {
      ozet: (Number(tutar) || 0).toLocaleString('tr-TR') + ' ₺ · ' + formatDate(tarih) + ' · ' + yontem,
      odemeTarih: tarih,
      paketId: p.id,
      odemeId: _ooSonId
    });
}

export function baslat() {
  ONAY_ISLEM.ozel_odeme = async (a, /** @type {OnayEki} */ ek) => {
    const pd = await db.collection('ozelPaketler').doc(a.paketId).get();
    if (!pd.exists) throw new OnayGecersiz();
    const p = { ...pd.data(), id: a.paketId };
    const mevcut = ozelPaketOdemeleri(p).map(o => ({ ...o }));
    const eski = mevcut.find(o => o.id === a.odemeId);
    if (!eski) throw new OnayGecersiz();
    /** @param {unknown} n */
    const tl = n => (Number(n) || 0).toLocaleString('tr-TR') + ' ₺';
    let liste, olay, extra;
    if (a.sil) {
      liste = mevcut.filter(o => o.id !== a.odemeId);
      if (!liste.length) throw new OnayGecersiz();
      olay = 'ozel_odeme_silindi';
      extra = {
        ozet: tl(eski.tutar) + ' · ' + (eski.tarih ? formatDate(eski.tarih) : '—') + ' · ' + (eski.yontem || '—')
      };
    } else {
      liste = mevcut.map(o => (o.id === a.odemeId ? { ...o, ...a.yeni } : o));
      olay = 'ozel_odeme_duzenlendi';
      extra = { detay: a.farklar || [], paketId: a.paketId, odemeId: a.odemeId };
    }
    await ooYazCekirdek(p, liste);
    if (p.ogrenciId) await ogrenciOlayEkle(p.ogrenciId, null, null, olay, null, null, { ...ek, ...extra });
    const lp = S.ozelPaketler.find(x => x.id === p.id);
    if (lp) alanYaz(lp, { odemeler: p.odemeler, tarih: p.tarih });
  };
  ONAY_ISLEM.ozel_odeme_duzenle = ONAY_ISLEM.ozel_odeme;
  ONAY_ISLEM.ozel_odeme_sil = ONAY_ISLEM.ozel_odeme;
}
