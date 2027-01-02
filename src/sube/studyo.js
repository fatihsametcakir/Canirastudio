import { PAGE, S, S_RAW } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { onayIste } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { goBack } from '../ortak/gezinme.js';
import { confirm_ } from '../ortak/pencere.js';
import { STUDYO_VARSAYILAN, studyoListe, studyoSube } from './studyo-verisi.js';
import { adSatirHtml, adSatirSonuDuzenle } from '../ortak/ad-satiri.js';
import { durumAdi, listeFarklari } from '../ortak/liste-farklari.js';
import { onayAciklama, onayBaslik } from '../onay/onay-durumu.js';
import { YETKI_SAHIP_MI } from '../cekirdek/yetki.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';
import { SUBE, subeVarsayilanId } from './sube-verisi.js';

export let OZ_STD_TASLAK = [];
function ozStdYukleTaslak() {
  OZ_STD_TASLAK = studyoListe().map(x => ({ id: x.id, ad: x.ad }));
}
export function ozStdCiz() {
  const el = document.getElementById('oz-std-liste');
  if (!el) return;
  el.innerHTML = OZ_STD_TASLAK.map((x, i) => adSatirHtml(x.ad, 'OZ_STD_TASLAK', i, 'ozStdSil', 'Stüdyo adı')).join('');
}
export function ozStdEkle() {
  const yeni = OZ_STD_TASLAK.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
  OZ_STD_TASLAK.push({ id: yeni, ad: 'Stüdyo ' + yeni });
  ozStdCiz();
  adSatirSonuDuzenle('oz-std-liste');
}
/** @param {number} i */
export function ozStdSil(i) {
  const x = OZ_STD_TASLAK[i];
  if (!x) return;
  if (OZ_STD_TASLAK.length <= 1) {
    showToast('En az bir özel ders stüdyosu olmalı.', 'error');
    return;
  }
  const hamS = typeof S_RAW !== 'undefined' && S_RAW.ozelSeanslar ? S_RAW.ozelSeanslar : S.ozelSeanslar;
  const kullanan = hamS.filter(se => String(se.studyo || 1) === String(x.id)).length;
  if (kullanan) {
    showToast('Bu stüdyoda ' + kullanan + ' özel ders kaydı var, silinemez. Ad değiştirebilirsin.', 'error');
    return;
  }
  OZ_STD_TASLAK.splice(i, 1);
  ozStdCiz();
}
export async function ozStdKaydet() {
  const liste = OZ_STD_TASLAK.map(x => ({ id: Number(x.id), ad: (x.ad || '').trim() })).filter(x => x.ad);
  if (!liste.length) {
    showToast('En az bir stüdyo adı gerekli.', 'error');
    return;
  }
  if (new Set(liste.map(x => x.ad.toLocaleLowerCase('tr-TR'))).size !== liste.length) {
    showToast('Aynı isimde iki stüdyo olamaz.', 'error');
    return;
  }
  const farklar = listeFarklari(studyoListe(), liste, 'Özel ders stüdyosu');
  if (!farklar.length) {
    showToast(t('onay_degisiklik_yok'), 'error');
    return;
  }
  confirm_(onayBaslik('ozel_studyo_ayar'), onayAciklama('ozel_studyo_ayar'), () =>
    onayIste('ozel_studyo_ayar', 'ozel', t('onay_i_ozel_studyo_ayar'), [], farklar, { liste })
  );
}
export let /** @type {any[]} */ STD_TASLAK = [],
  /** @type {any} */ STD_SUBE = null;
export function studyoSayfaAc() {
  if (typeof YETKI_SAHIP_MI !== 'undefined' && !YETKI_SAHIP_MI) {
    showToast('Stüdyoları yalnızca işletme sahibi yönetebilir.', 'error');
    return;
  }
  STD_SUBE = (studyoSube() || {}).id || 'ana';
  studyoTaslakYukle();
  ozStdYukleTaslak();
  openRaporSayfa('studyolar', 'studyo_yonetimi', studyoSayfaCiz);
}
/** @param {string} id */
export function studyoSubeSec(id) {
  STD_SUBE = id;
  studyoTaslakYukle();
  studyoSayfaCiz();
}
function studyoTaslakYukle() {
  const b = SUBE.liste.find(x => x.id === STD_SUBE);
  STD_TASLAK = (b && Array.isArray(b.studyolar) && b.studyolar.length ? b.studyolar : [{ id: 1, ad: 'Stüdyo 1' }]).map(
    x => ({ id: x.id, ad: x.ad, ...(x.pasif ? { pasif: true } : {}) })
  );
}
export function studyoSayfaCiz() {
  ozStdCiz();
  const sel = document.getElementById('std-sube-sel');
  const cok = SUBE.liste.length >= 2;
  sel.style.display = cok ? '' : 'none';
  if (cok) {
    sel.innerHTML = SUBE.liste
      .map(b => '<option value="' + b.id + '">' + String(b.ad).replace(/</g, '&lt;') + '</option>')
      .join('');
    sel.value = STD_SUBE;
  }
  document.getElementById('std-liste').innerHTML = STD_TASLAK.map((x, i) =>
    adSatirHtml(x.ad, 'STD_TASLAK', i, 'studyoSil', 'Stüdyo adı')
  ).join('');
}
export function studyoEkleSatir() {
  const yeni = STD_TASLAK.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
  STD_TASLAK.push({ id: yeni, ad: 'Stüdyo ' + yeni });
  studyoSayfaCiz();
  adSatirSonuDuzenle('std-liste');
}
/** @param {number} i */
export function studyoSil(i) {
  const x = STD_TASLAK[i];
  if (!x) return;
  if (STD_TASLAK.length <= 1) {
    showToast('En az bir stüdyo olmalı.', 'error');
    return;
  }
  const hamS = typeof S_RAW !== 'undefined' && S_RAW.ozelSeanslar ? S_RAW.ozelSeanslar : S.ozelSeanslar;
  const kullanan = hamS.filter(
    se =>
      String(se.studyo) === 'b' + x.id &&
      (!se.subeId || se.subeId === STD_SUBE || ((!STD_SUBE || STD_SUBE === subeVarsayilanId()) && !se.subeId))
  ).length;
  if (kullanan) {
    showToast(
      L3(
        'Bu stüdyoda ' + kullanan + ' özel ders kaydı var, silinemez. Ad değiştirebilirsin.',
        'This studio has ' + kullanan + ' private lesson records and cannot be deleted. You can rename it.',
        'В этой студии ' + kullanan + ' записей частных уроков, удалить нельзя. Можно переименовать.'
      ),
      'error'
    );
    return;
  }
  STD_TASLAK.splice(i, 1);
  studyoSayfaCiz();
}
export async function studyoKaydet() {
  const liste = STD_TASLAK.map(x => ({
    id: Number(x.id),
    ad: (x.ad || '').trim(),
    ...(x.pasif ? { pasif: true } : {})
  })).filter(x => x.ad);
  if (!liste.length) {
    showToast('En az bir stüdyo adı gerekli.', 'error');
    return;
  }
  if (new Set(liste.map(x => x.ad.toLocaleLowerCase('tr-TR'))).size !== liste.length) {
    showToast('Aynı isimde iki stüdyo olamaz.', 'error');
    return;
  }
  let yeni = SUBE.liste.length ? SUBE.liste.map(b => ({ ...b })) : [{ id: 'ana', ad: 'Kadıköy' }];
  const b = yeni.find(x => x.id === STD_SUBE) || yeni[0];
  const eskiB = SUBE.liste.find(x => x.id === b.id);
  const farklar = listeFarklari((eskiB && eskiB.studyolar) || STUDYO_VARSAYILAN, liste, 'Stüdyo');
  ((eskiB && eskiB.studyolar) || []).forEach(e => {
    const y = liste.find(z => String(z.id) === String(e.id));
    if (y && !!e.pasif !== !!y.pasif) farklar.push({ ad: 'Stüdyo · ' + y.ad, eski: durumAdi(e), yeni: durumAdi(y) });
  });
  if (!liste.some(x => !x.pasif)) {
    showToast(
      L3(
        'En az bir aktif stüdyo olmalı.',
        'At least one studio must stay active.',
        'Должна остаться хотя бы одна активная студия.'
      ),
      'error'
    );
    return;
  }
  if (!farklar.length) {
    showToast(t('onay_degisiklik_yok'), 'error');
    return;
  }
  confirm_(onayBaslik('studyo_ayar'), onayAciklama('studyo_ayar'), async () => {
    if (
      (await onayIste('studyo_ayar', b.id, b.ad, [], farklar, { subeId: b.id, studyolar: liste })) &&
      PAGE === 'studyolar'
    )
      goBack();
  });
}
