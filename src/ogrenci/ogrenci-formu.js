import { EDIT_OG, S, SEG_CINSIYET, ata_EDIT_OG, ata_SEG_CINSIYET } from '../cekirdek/durum.js';
import { kayitEkle, kayitYenile } from '../cekirdek/havuz.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { OG_UYE, ogUyeCiz } from './uye-turu.js';
import { ogSadeceOzelMi } from './ozel-ders-kapsami.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { eksikGoster, eksikTemizle } from '../ortak/form-denetimi.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { telFormuBirlestir, telFormuDoldur, telNormalizeEt } from '../ortak/telefon.js';
import { openOzelPaketModal } from '../ozel-ders/paket-formu.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { ogrenciOlayEkle } from './olay-kaydi.js';
import { telGecerliMi } from '../ortak/whatsapp-dugmesi.js';

// ── GRUP ÖĞRENCİ ──────────────────────────────────────
/** @param {string} v */
export function setSeg(v) {
  ata_SEG_CINSIYET(v);
  document.getElementById('seg-k').classList.toggle('active', v === 'k');
  document.getElementById('seg-e').classList.toggle('active', v === 'e');
}
/** @param {string} [id] */
export function openOgrenciModal(id) {
  ata_EDIT_OG(id || null);
  ogUyeCiz(id ? S.ogrenciler.find(o => o.id === id) : null);
  eksikTemizle('m-ogrenci');
  if (id) {
    const og = /** @type {Ogrenci} */ (S.ogrenciler.find(o => o.id === id));
    document.getElementById('og-ad').value = og.ad;
    document.getElementById('og-soyad').value = og.soyad || '';
    telFormuDoldur(og.tel || '');
    document.getElementById('og-not').value = og.not || '';
    document.getElementById('og-sadece-ozel').checked = ogSadeceOzelMi(og);
    document.getElementById('og-asistan').checked = !!og.asistan;
    setSeg(og.cinsiyet || 'k');
    document.getElementById('m-ogrenci-title').textContent = t('ogrenci_duzenle');
  } else {
    ['og-ad', 'og-soyad', 'og-not'].forEach(i => (document.getElementById(i).value = ''));
    telFormuDoldur('');
    document.getElementById('og-sadece-ozel').checked = false;
    document.getElementById('og-asistan').checked = false;
    // Cinsiyet seçili olmasın, kullanıcı seçmek zorunda
    ata_SEG_CINSIYET('');
    document.getElementById('seg-k').classList.remove('active');
    document.getElementById('seg-e').classList.remove('active');
    document.getElementById('m-ogrenci-title').textContent = t('yeni_ogrenci');
  }
  openModal('m-ogrenci');
}
// Öğrenci bilgisi düzenlemesinde hangi alanların değiştiğini tespit edip ogrenciGecmisi'ne kaydeder
/** @param {Ogrenci} eski @param {string} ogId */
function ogrenciBilgiDegisiklikleriGunlukle(ogId, eski, yeni) {
  if ('okulOgrencisi' in yeni && yeni.okulOgrencisi !== eski.okulOgrencisi)
    ogrenciOlayEkle(ogId, null, null, 'uye_turu_degisti', null, null, {
      uyeTuru: { eski: eski.okulOgrencisi ?? null, yeni: yeni.okulOgrencisi }
    });
  /** @param {unknown} c */
  const cinsiyetMetni = c => (c === 'e' ? 'Erkek' : c === 'k' ? 'Kadın' : '—');
  const alanlar = [
    { key: 'ad', olay: 'ad_degisti', fmt: v => v || '—' },
    { key: 'soyad', olay: 'soyad_degisti', fmt: (/** @type {string} */ v) => v || '—' },
    { key: 'tel', olay: 'tel_degisti', fmt: v => v || '—' },
    { key: 'cinsiyet', olay: 'cinsiyet_degisti', fmt: cinsiyetMetni }
  ];
  for (const a of alanlar) {
    const eskiDeger = eski[a.key] || '';
    const yeniDeger = yeni[a.key] || '';
    if (String(eskiDeger) === String(yeniDeger)) continue;
    ogrenciOlayEkle(ogId, null, null, a.olay, a.fmt(eskiDeger), a.fmt(yeniDeger));
  }
}
export async function saveOgrenci() {
  const ad = document.getElementById('og-ad').value.trim(),
    so = document.getElementById('og-soyad').value.trim();
  const tel = telFormuBirlestir();
  {
    // Boş zorunlu alanlar: pop-up yok, alanlar kızarıp parlar, altta uyarı çıkar
    const eksik = [];
    if (!ad) eksik.push('og-ad');
    if (!EDIT_OG && !SEG_CINSIYET) eksik.push('seg-k', 'seg-e');
    if (!EDIT_OG && !document.getElementById('og-asistan').checked && !tel) eksik.push('og-tel-numara');
    if (eksik.length) {
      eksikGoster('m-ogrenci', eksik);
      return;
    }
    eksikTemizle('m-ogrenci');
  }
  // Mükerrer kayıt kontrolü (kendisi hariç)
  const adSoyadEsles = S.ogrenciler.find(
    o =>
      o.id !== EDIT_OG &&
      o.ad.toLowerCase() === ad.toLowerCase() &&
      (o.soyad || '').toLowerCase() === (so || '').toLowerCase()
  );
  if (adSoyadEsles) {
    showToast('"' + ad + ' ' + so + '" adında öğrenci zaten var.', 'error');
    return;
  }
  // Yeni öğrenci kaydında telefon zorunlu (asistanlar hariç)
  const asistanMi = document.getElementById('og-asistan').checked;
  if (!EDIT_OG && !asistanMi && !telGecerliMi(tel)) {
    showToast('Telefon numarası zorunludur.', 'error');
    return;
  }
  if (tel) {
    if (tel.startsWith('90') && tel.length !== 12) {
      showToast(
        'Telefon numarası geçersiz: 90 ile başlayan numara 12 haneli olmalı (10 haneli cep numarası girin).',
        'error'
      );
      return;
    }
    // Aynı numara başka bir öğrencide kayıtlı olamaz (biçimden bağımsız karşılaştırılır)
    const telYeni = telNormalizeEt(tel);
    const telEsles = S.ogrenciler.find(o => o.id !== EDIT_OG && o.tel && telNormalizeEt(o.tel) === telYeni);
    if (telEsles) {
      showToast(
        'Bu numara "' +
          telEsles.ad +
          ' ' +
          (telEsles.soyad || '') +
          '" adına kayıtlı. Aynı numarayla ikinci öğrenci eklenemez.',
        'error'
      );
      return;
    }
  }
  const btn = document.getElementById('btn-save-og');
  if (btn.disabled) return; // Çift tıklamayı önle
  btn.disabled = true;
  setSyncing(true);
  /** @type {Partial<Ogrenci> & { ad: string }} */
  const data = {
    ad,
    soyad: so,
    cinsiyet: /** @type {'k' | 'e'} */ (SEG_CINSIYET),
    tel,
    not: document.getElementById('og-not').value.trim(),
    sadeceOzelDers: document.getElementById('og-sadece-ozel').checked,
    asistan: document.getElementById('og-asistan').checked,
    ...(EDIT_OG && OG_UYE !== null ? { okulOgrencisi: OG_UYE } : {})
  };
  try {
    if (EDIT_OG) {
      const eski = S.ogrenciler.find(o => o.id === EDIT_OG);
      await db.collection('ogrenciler').doc(EDIT_OG).update(data);
      kayitYenile('ogrenciler', EDIT_OG, { ...data });
      if (eski) ogrenciBilgiDegisiklikleriGunlukle(EDIT_OG, eski, data);
    } else {
      const result = await db
        .collection('ogrenciler')
        .add({ ...data, durum: 'aktif', kayitTarihi: new Date().toISOString() });
      kayitEkle('ogrenciler', { ...data, durum: 'aktif', id: result.id, _ct: Date.now() });
      ogrenciOlayEkle(result.id, null, null, 'ogrenci_eklendi', null, null, {
        ozet: (data.ad + ' ' + (data.soyad || '')).trim()
      });
      if (OZEL_PAKET_SONRASI_ACILSIN) {
        ata_OZEL_PAKET_SONRASI_ACILSIN(false);
        closeModal('m-ogrenci');
        renderAll();
        setTimeout(() => openOzelPaketModal(result.id), 300);
        btn.disabled = false;
        setSyncing(false);
        return;
      }
    }
    closeModal('m-ogrenci');
    renderAll();
    showToast(EDIT_OG ? 'Öğrenci güncellendi ✓' : 'Öğrenci kaydedildi ✓', 'success');
    _poll('ogrenciler');
  } catch (e) {
    showToast('Kayıt başarısız: ' + e.message, 'error');
  }
  btn.disabled = false;
  setSyncing(false);
}

export let OZEL_PAKET_SONRASI_ACILSIN = false;

// Başka modüllerden değiştirilebilen değerler
/** @param {boolean} v */
export function ata_OZEL_PAKET_SONRASI_ACILSIN(v) {
  return (OZEL_PAKET_SONRASI_ACILSIN = v);
}
