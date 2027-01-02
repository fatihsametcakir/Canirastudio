import { S } from '../cekirdek/durum.js';
import { _gunStr, bugunTarih } from '../cekirdek/tarih.js';
import { LC, t } from '../dil/ceviri.js';
import { sinifGunSegmentleri } from '../hesap/sinif-gunleri.js';
import { eksikTemizle } from '../ortak/form-denetimi.js';
import { openModal } from '../ortak/pencere.js';
import { sinifAcilisIpucuGuncelle } from './sinif-acilisi.js';
import { egSecilir } from '../yonetim/egitmen-bilgi.js';

// ── SINIF ──────────────────────────────────────────────
export let EDIT_SINIF = null;
export function openSinifModal(id) {
  EDIT_SINIF = id || null;
  eksikTemizle('m-sinif');
  const egSel = document.getElementById('si-egitmen');
  egSel.innerHTML =
    '<option value="">' +
    t('secin') +
    '</option>' +
    egSecilir((x => (x ? [x.egitmenId, x.egitmen2Id] : []))(id && S.siniflar.find(z => z.id === id)))
      .map(e => `<option value="${e.id}">${e.ad}${e.basEgitmen ? ' ⭐' : ''}</option>`)
      .join('');
  const egSel2 = document.getElementById('si-egitmen2');
  egSel2.innerHTML =
    '<option value="">' +
    t('x_yok') +
    '</option>' +
    egSecilir((x => (x ? [x.egitmenId, x.egitmen2Id] : []))(id && S.siniflar.find(z => z.id === id)))
      .map(e => `<option value="${e.id}">${e.ad}${e.basEgitmen ? ' ⭐' : ''}</option>`)
      .join('');

  const guncelleSinifAlani = () => {
    const seciliId = egSel.value;
    const eg = S.egitmenler.find(e => e.id === seciliId);
    const asistanAlan = document.getElementById('si-asistan-alan');
    if (asistanAlan) asistanAlan.style.display = eg && !eg.basEgitmen ? 'block' : 'none';
  };
  egSel.onchange = guncelleSinifAlani;
  const guncelleSinif2Alani = () => {
    const eg2 = S.egitmenler.find(e => e.id === egSel2.value);
    const asistan2Alan = document.getElementById('si-asistan2-alan');
    // İki eğitmen de baş eğitmense yüzde sorulmaz — kira sonrası kalan otomatik %50-%50 bölünür.
    if (asistan2Alan) asistan2Alan.style.display = eg2 && !eg2.basEgitmen ? 'block' : 'none';
  };
  egSel2.onchange = guncelleSinif2Alani;

  if (id) {
    const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === id));
    document.getElementById('si-ad').value = si.ad;
    document.getElementById('si-gun').value = si.gun;
    document.getElementById('si-saat').value = si.saat;
    document.getElementById('si-paket').value = si.paket || '';
    document.getElementById('si-tekders').value = si.tekders || '';
    document.getElementById('si-asistan-pct').value = si.asistanPct || '';
    egSel.value = si.egitmenId || '';
    document.getElementById('si-asistan2-pct').value = si.asistan2Pct || '';
    egSel2.value = si.egitmen2Id || '';
    document.getElementById('si-donem-baslangic').value = si.donemBaslangic || '';
    document.getElementById('si-acilis').value = si.acilisTarihi || '';
    sinifAcilisIpucuGuncelle(si);
    document.getElementById('m-sinif-title').textContent = t('sinifi_duzenle');
    const legacyBox = document.getElementById('si-legacy-kira-box');
    if (legacyBox) {
      if (si.kira) {
        legacyBox.style.display = 'block';
        document.getElementById('si-legacy-kira-tutar').textContent = si.kira.toLocaleString(LC()) + ' ₺';
      } else legacyBox.style.display = 'none';
    }
  } else {
    ['si-ad', 'si-paket', 'si-tekders', 'si-asistan-pct', 'si-asistan2-pct'].forEach(
      i => (document.getElementById(i).value = '')
    );
    document.getElementById('si-saat').value = '';
    document.getElementById('si-gun').value = ''; // yeni sınıfta gün ve saat bilinçli seçilir
    document.getElementById('si-donem-baslangic').value = ''; // yeni sınıfta açılış ve dönem başlangıcı bilinçli seçilmeli (zorunlu)
    document.getElementById('si-acilis').value = '';
    sinifAcilisIpucuGuncelle(null);
    egSel.value = '';
    egSel2.value = '';
    document.getElementById('m-sinif-title').textContent = t('yeni_sinif');
    const legacyBox = document.getElementById('si-legacy-kira-box');
    if (legacyBox) legacyBox.style.display = 'none';
  }
  kaymaFormKur(id ? S.siniflar.find(s => s.id === id) : null);
  guncelleSinifAlani();
  guncelleSinif2Alani();
  openModal('m-sinif');
}
// 'Yeni Gündeki İlk Ders' alanı: yalnızca düzenlemede; formda gün değiştirilince yeni gündeki ilk ders kendiliğinden yazılır
/** @param {Sinif | null | undefined} si */
function kaymaFormKur(si) {
  const al = document.getElementById('si-kayma-alan'),
    el = document.getElementById('si-kayma'),
    g = document.getElementById('si-gun');
  const son = si ? (si.donemGunKayma || []).slice(-1)[0] || '' : '';
  el.value = son;
  al.style.display = si ? '' : 'none';
  g.onchange = !si
    ? null
    : () => {
        if (!g.value || g.value === si.gun) {
          el.value = son;
          return;
        }
        const sg = /** @type {GunDilimi[]} */ (
          sinifGunSegmentleri(
            /** @type {Sinif} */ ({
              gun: g.value,
              gunGecmisi: [...(si.gunGecmisi || []), { gun: si.gun, bitis: bugunTarih() }]
            })
          )
        );
        el.value = _gunStr(/** @type {Date} */ (sg[sg.length - 1].bas));
      };
}

// Başka modüllerden değiştirilebilen değerler
/** @param {Function} v */
export function ata_openSinifModal(v) {
  return (openSinifModal = v);
}
