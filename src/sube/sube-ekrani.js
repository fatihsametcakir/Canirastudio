import { PAGE } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { onayAciklama, onayBaslik } from '../onay/onay-ayarlari.js';
import { onayIste } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { goBack } from '../ortak/gezinme.js';
import { confirm_ } from '../ortak/pencere.js';
import { openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { adSatirSonuDuzenle } from './studyo.js';
import { SUBE, listeFarklari } from './sube.js';
import { YETKI_SAHIP_MI } from '../yonetim/yetkiler.js';

export let SUBE_TASLAK = [];
export function subeSayfaAc() {
  if (typeof YETKI_SAHIP_MI !== 'undefined' && !YETKI_SAHIP_MI) {
    showToast('Şubeleri yalnızca işletme sahibi yönetebilir.', 'error');
    return;
  }
  SUBE_TASLAK = SUBE.liste.length ? SUBE.liste.map(b => ({ ...b })) : [{ id: 'ana', ad: 'Kadıköy' }];
  openRaporSayfa('subeler', 'sube_yonetimi', subeModalCiz);
}
function subeKayitliMi(b) {
  return SUBE.liste.some(x => x.id === b.id);
}
function subeModalCiz() {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  document.getElementById('sube-liste').innerHTML = SUBE_TASLAK.map((b, i) => {
    const kayitli = subeKayitliMi(b);
    const sag = kayitli
      ? '<button type="button" class="btn btn-ghost sube-pasif-btn' +
        (b.pasif ? ' sp-act' : '') +
        '" onclick="subePasifDegistir(' +
        i +
        ')">' +
        (b.pasif ? L3('Aktif Et', 'Activate', 'Включить') : L3('Pasife Al', 'Deactivate', 'Отключить')) +
        '</button>'
      : '<button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="subeSil(' +
        i +
        ')" aria-label="Sil">✕</button>';
    return (
      '<div class="sube-satir' +
      (b.pasif ? ' sube-pasif' : '') +
      '" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="' +
      esc(b.ad) +
      '" placeholder="Şube adı" oninput="SUBE_TASLAK[' +
      i +
      '].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button>' +
      sag +
      '</div>'
    );
  }).join('');
}
export function subePasifDegistir(i) {
  const b = SUBE_TASLAK[i];
  if (!b) return;
  if (!b.pasif && SUBE_TASLAK.filter(x => !x.pasif).length <= 1) {
    showToast(
      L3(
        'En az bir aktif şube olmalı.',
        'At least one branch must stay active.',
        'Должен остаться хотя бы один активный филиал.'
      ),
      'error'
    );
    return;
  }
  if (b.pasif) delete b.pasif;
  else b.pasif = true;
  subeModalCiz();
}
export function subeEkleSatir() {
  SUBE_TASLAK.push({ id: 's' + Date.now().toString(36), ad: '' });
  subeModalCiz();
  adSatirSonuDuzenle('sube-liste');
}
export function subeSil(i) {
  if (SUBE_TASLAK.length <= 1) {
    showToast('En az bir şube olmalı.', 'error');
    return;
  }
  SUBE_TASLAK.splice(i, 1);
  subeModalCiz();
}
export async function subeKaydet() {
  const liste = SUBE_TASLAK.map(b => ({ ...b, ad: (b.ad || '').trim() })).filter(b => b.ad);
  if (!liste.length) {
    showToast('En az bir şube adı gerekli.', 'error');
    return;
  }
  const farklar = listeFarklari(SUBE.liste, liste, 'Şube');
  liste.forEach(b => {
    const e = SUBE.liste.find(x => x.id === b.id);
    if (e && !!e.pasif !== !!b.pasif)
      farklar.push({
        ad: 'Şube',
        eski: e.ad + (e.pasif ? ' (' + L3('pasif', 'inactive', 'неактивен') + ')' : ''),
        yeni:
          b.ad +
          ' (' +
          (b.pasif ? L3('pasife alındı', 'deactivated', 'отключён') : L3('aktif edildi', 'activated', 'включён')) +
          ')'
      });
  });
  if (!liste.some(b => !b.pasif)) {
    showToast(
      L3(
        'En az bir aktif şube olmalı.',
        'At least one branch must stay active.',
        'Должен остаться хотя бы один активный филиал.'
      ),
      'error'
    );
    return;
  }
  if (!farklar.length) {
    showToast(t('onay_degisiklik_yok'), 'error');
    return;
  }
  confirm_(onayBaslik('sube_ayar'), onayAciklama('sube_ayar'), async () => {
    if ((await onayIste('sube_ayar', 'subeler', t('onay_i_sube_ayar'), [], farklar, { liste })) && PAGE === 'subeler')
      goBack();
  });
}
