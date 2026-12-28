import { PAGE, S, S_RAW } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { onayAciklama, onayBaslik } from '../onay/onay-ayarlari.js';
import { onayIste } from '../onay/onay-talebi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { goBack } from '../ortak/gezinme.js';
import { confirm_ } from '../ortak/pencere.js';
import { openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { SUBE, listeFarklari, subeVarsayilanId } from './sube.js';
import { renderAll } from '../uygulama/veri-akisi.js';
import { YETKI_SAHIP_MI } from '../yonetim/yetkiler.js';

/* ── STÜDYOLAR ── her şubenin kendi stüdyo listesi (ayarlar/subeler içinde). Kayıt yoksa eski düzen: Stüdyo 1-2-3. */
const STUDYO_VARSAYILAN = [
  { id: 1, ad: 'Stüdyo 1' },
  { id: 2, ad: 'Stüdyo 2' },
  { id: 3, ad: 'Stüdyo 3' }
];
export function studyoSube() {
  return SUBE.liste.find(b => b.id === SUBE.aktif) || SUBE.liste[0] || null;
}
/* Özel ders stüdyoları: şubeden bağımsız, ortak liste (ayarlar/ozelStudyolar). Kayıt yoksa eski Stüdyo 1-2-3 (eski seans kayıtları bozulmasın). */
let OZEL_STUDYO = null;
export function studyoListe() {
  return OZEL_STUDYO && OZEL_STUDYO.length ? OZEL_STUDYO : STUDYO_VARSAYILAN;
}
export async function ozelStudyoYukle() {
  try {
    const d = await db.collection('ayarlar').doc('ozelStudyolar').get();
    OZEL_STUDYO = d.exists && Array.isArray(d.data().liste) ? d.data().liste.filter(x => x && x.ad) : null;
    try {
      renderAll();
    } catch (e) {}
  } catch (e) {
    console.warn('Özel ders stüdyoları yüklenemedi', e);
  }
}
// Ad satırı: salt okunur çubuk + ✎ (düzenle) + ✕ (sil). ✎'ye basınca çubuk düzenlenebilir olur, odak kaybolunca tekrar kilitlenir.
export function adSatirHtml(ad, dizi, i, silFn, ph) {
  const e = String(ad).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return (
    '<div style="display:flex;gap:8px;margin-bottom:8px;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="' +
    e +
    '" placeholder="' +
    ph +
    '" oninput="' +
    dizi +
    '[' +
    i +
    '].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="' +
    silFn +
    '(' +
    i +
    ')" aria-label="Sil">✕</button></div>'
  );
}
export function adSatirDuzenle(btn) {
  const inp = btn.parentNode.querySelector('input');
  if (!inp) return;
  inp.readOnly = false;
  inp.focus();
  try {
    inp.setSelectionRange(inp.value.length, inp.value.length);
  } catch (e) {}
  inp.addEventListener(
    'blur',
    () => {
      inp.readOnly = true;
    },
    { once: true }
  );
}
export function adSatirSonuDuzenle(kapId) {
  const b = document.querySelectorAll('#' + kapId + ' > div > button[aria-label="Düzenle"]');
  if (b.length) adSatirDuzenle(b[b.length - 1]);
}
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
export function studyoAd(id) {
  if (subeStudyoMu(id)) {
    const y = subeStudyoBul(id);
    return y ? y.ad : 'Stüdyo ' + String(id).slice(1);
  }
  const x = studyoListe().find(y => String(y.id) === String(id));
  return x ? x.ad : 'Stüdyo ' + id;
}
const STUDYO_RENKLER = ['#34d399', '#facc15', '#22d3ee', '#f87171', '#a3e635', '#2dd4bf', '#e879f9', '#fde68a']; // takvimdeki cinsiyet/asistan/eğitmen renkleriyle (pembe, mavi, turuncu, mor) karışmasın
export function studyoRenk(id) {
  let i;
  if (subeStudyoMu(id)) {
    i = studyoListe().length + subeStudyolari().findIndex(y => String(y.id) === String(id).slice(1));
  } else i = studyoListe().findIndex(y => String(y.id) === String(id));
  return STUDYO_RENKLER[(i < 0 ? 0 : i) % STUDYO_RENKLER.length];
}
export function studyoKisa(id) {
  const ad = studyoAd(id);
  const m = /^Stüdyo\s*(\d+)$/i.exec(ad);
  if (subeStudyoMu(id)) return m ? 'B' + m[1] : ad.replace(/\s+/g, '').slice(0, 3);
  return m ? 'S' + m[1] : ad.replace(/\s+/g, '').slice(0, 3);
}
/* Şube stüdyoları (Yönetim → Stüdyolar): seansa 'b<id>' olarak yazılır, özel ders stüdyosu sayı kalır */
export function subeStudyolari() {
  const b = studyoSube();
  return b && Array.isArray(b.studyolar) && b.studyolar.length ? b.studyolar : [{ id: 1, ad: 'Stüdyo 1' }];
}
export function subeStudyolariAktif() {
  return subeStudyolari().filter(x => !x.pasif);
}
function subeStudyoMu(id) {
  return /^b\d+$/.test(String(id));
}
function subeStudyoBul(id) {
  const n = String(id).slice(1);
  return subeStudyolari().find(y => String(y.id) === n) || null;
}
export function studyoTumListe() {
  return studyoListe().concat(subeStudyolari().map(x => ({ id: 'b' + x.id, ad: x.ad })));
}
export function studyoSecenekleri(ilkHepsi) {
  const esc = s => String(s).replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const b = studyoSube();
  return (
    (ilkHepsi || '') +
    '<optgroup label="' +
    esc(L3('Özel Ders Stüdyoları', 'Private Lesson Studios', 'Студии частных уроков')) +
    '">' +
    studyoListe()
      .map(x => '<option value="' + x.id + '">' + esc(x.ad) + '</option>')
      .join('') +
    '</optgroup>' +
    '<optgroup label="' +
    esc((b && b.ad ? b.ad + ' ' : '') + L3('Stüdyoları', 'Studios', 'Студии')) +
    '">' +
    subeStudyolariAktif()
      .map(x => '<option value="b' + x.id + '">' + esc(x.ad) + '</option>')
      .join('') +
    '</optgroup>'
  );
}
export function dpStudyoDeger() {
  const v = document.getElementById('dp-studyo').value;
  return subeStudyoMu(v) ? v : parseInt(v);
}
export let STD_TASLAK = [],
  STD_SUBE = null;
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
    if (y && !!e.pasif !== !!y.pasif)
      farklar.push({
        ad: 'Stüdyo',
        eski: e.ad + (e.pasif ? ' (' + L3('pasif', 'inactive', 'неактивна') + ')' : ''),
        yeni:
          y.ad +
          ' (' +
          (y.pasif ? L3('pasife alındı', 'deactivated', 'отключена') : L3('aktif edildi', 'activated', 'включена')) +
          ')'
      });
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

// Başka modüllerden değiştirilebilen değerler
export function ata_OZEL_STUDYO(v) {
  return (OZEL_STUDYO = v);
}
export function ata_ozelStudyoYukle(v) {
  return (ozelStudyoYukle = v);
}
