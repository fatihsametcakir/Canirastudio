import { S } from '../cekirdek/durum.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelPaketKalan } from '../hesap/ozel-ders.js';
import { ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { dpEksikGoster, dpEksikTemizle } from '../ortak/form-denetimi.js';
import { fmtSaat } from '../ortak/metin.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { seansKisi } from './seans-kisi.js';
import { egSecilir } from '../yonetim/egitmen-bilgi.js';
import { dpStudyoDeger, studyoAd, studyoSecenekleri } from '../sube/studyo-verisi.js';
import { baslikSigdir } from '../ortak/sigdirma.js';
import { setSyncing } from '../cekirdek/cizim.js';

/** @param {string | undefined} secili */
function dpEgitmenCombo(secili) {
  const el = document.getElementById('dp-ogrenci-eg');
  if (!el) return;
  const seciliEg = (document.getElementById('dp-egitmen-select') || {}).value || ''; // dersi veren eğitmen, ders alan listesinde çıkmaz
  el.innerHTML =
    '<option value="">' +
    t('secin') +
    '</option>' +
    egSecilir([String(secili || '').slice(3)])
      .filter(e => e.id !== seciliEg)
      .map(e => `<option value="eg:${e.id}" ${'eg:' + e.id === secili ? 'selected' : ''}>${e.ad} ★</option>`)
      .join('');
  dpOgrenciKilit();
}
// Ders alan kişi öğrenci listesinden seçildiyse 'Eğitmen ★' pasif olur, eğitmenlerden seçildiyse öğrenci pasif olur
function dpOgrenciKilit() {
  const og = document.getElementById('dp-ogrenci'),
    ge = document.getElementById('dp-ogrenci-eg');
  if (!og || !ge) return;
  og.disabled = !!ge.value;
  ge.disabled = !!og.value; // ikisinden biri seçiliyse diğeri pasif, seçim kalkınca tekrar açılır
  og.style.opacity = ge.value ? '.45' : '';
  ge.style.opacity = og.value ? '.45' : '';
}
export function dpKisiId() {
  return document.getElementById('dp-ogrenci').value || document.getElementById('dp-ogrenci-eg').value;
}
/** @param {unknown} kaynak */
export function dpKisiSecildi(kaynak) {
  // iki combodan biri seçilince diğeri boşalır
  if (kaynak === 'o' && document.getElementById('dp-ogrenci').value)
    document.getElementById('dp-ogrenci-eg').value = '';
  if (kaynak === 'e' && document.getElementById('dp-ogrenci-eg').value)
    document.getElementById('dp-ogrenci').value = '';
  dpOgrenciKilit();
  dpOgrenciChange();
}
// Takvimden ders planlarken seçilebilecek öğrenciler: paketi olanlar + aktif asistanlar (asistan için paket gerekmez)
function dpOgrenciSecenekleri() {
  const ids = new Set(S.ozelPaketler.map(p => p.ogrenciId));
  return S.ogrenciler.filter(o => (o.asistan ? (o.durum || 'aktif') === 'aktif' : ids.has(o.id)));
}
export let /** @type {any} */ DP_TARIH = null,
  EDIT_DERS_PLAN = null;
/** @param {string} tarih @param {string} saat */
export function otHucreTikla(tarih, saat) {
  DP_TARIH = tarih;
  EDIT_DERS_PLAN = null;
  dpEksikTemizle();
  document.getElementById('dp-egitmen-select').innerHTML = ''; // eğitmen boş başlar, dpOgrenciChange seçenekleri kurar
  dpOgrenciListele('');
  dpEgitmenCombo('');
  dpOgrenciChange();
  document.getElementById('dp-paket-uyari').style.display = 'none';
  document.getElementById('dp-saat').value = saat;
  document.getElementById('dp-sure').value = '1';
  dpSaatCiz();
  document.getElementById('dp-studyo').innerHTML = '<option value="">' + t('secin') + '</option>' + studyoSecenekleri();
  document.getElementById('dp-studyo').value = ''; // boş gelir, dersi giren seçer
  const dObj = new Date(tarih + 'T00:00:00');
  document.getElementById('m-ders-planla-title').textContent =
    `Ders Planla — ${dObj.toLocaleDateString(LC(), { weekday: 'long' })} ${dObj.getDate()} ${dObj.toLocaleDateString(LC(), { month: 'long' })}`;
  baslikSigdir(document.getElementById('m-ders-planla-title'));
  openModal('m-ders-planla');
}
/** @param {string | undefined} ogId */
export function dpAktifPaket(ogId) {
  // Saati kalan paketlerden en eskisi (düşme sırasıyla aynı)
  return S.ozelPaketler
    .filter(p => p.ogrenciId === ogId && ozelPaketAktifMi(p))
    .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || '') || (a.olusturma || 0) - (b.olusturma || 0))[0];
}
// Eğitmen seçiliyse öğrenci listesi o eğitmenin öğrencileriyle sınırlanır (aktif paketi o eğitmeni içerenler + asistanlar)
/** @param {string} secili */
function dpOgrenciListele(secili) {
  const el = document.getElementById('dp-ogrenci');
  if (!el) return;
  const egId = (document.getElementById('dp-egitmen-select') || {}).value || '';
  let liste = [...dpOgrenciSecenekleri()];
  if (egId)
    liste = liste.filter(o => {
      if (o.asistan) return true; // asistan her eğitmenden ders alabilir
      const ap = dpAktifPaket(o.id);
      if (ap) return (ap.egitmenIds || []).includes(egId);
      return S.ozelPaketler.some(p => p.ogrenciId === o.id && (p.egitmenIds || []).includes(egId));
    });
  liste.sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'));
  const bosYazi =
    egId && !liste.length
      ? L3('Bu eğitmenin öğrencisi yok', 'No students for this instructor', 'У этого преподавателя нет учеников')
      : t('secin');
  el.innerHTML =
    '<option value="">' +
    bosYazi +
    '</option>' +
    liste.map(o => `<option value="${o.id}">${o.ad} ${o.soyad || ''}${o.asistan ? ' 🤝' : ''}</option>`).join('');
  el.value = liste.some(o => o.id === secili) ? secili : '';
}
export function dpEgitmenSecildi() {
  const egId = document.getElementById('dp-egitmen-select').value;
  dpOgrenciListele(document.getElementById('dp-ogrenci').value); // listede kalmayan öğrenci seçimden düşer
  const ge = document.getElementById('dp-ogrenci-eg');
  if (egId && ge && ge.value === 'eg:' + egId) ge.value = ''; // eğitmen kendi kendine ders veremez
  dpEgitmenCombo(ge ? ge.value : '');
  dpOgrenciChange();
}
function dpOgrenciChange() {
  const ogId = dpKisiId();
  const og = seansKisi(ogId);
  const uyari = document.getElementById('dp-paket-uyari');
  const paket = og ? dpAktifPaket(ogId) : null;
  const asistanMi = ogAsistanMi(og);
  // Asistanın paketi yoktur: eğitmen tüm eğitmenlerden seçilir
  const paketEgitmenler = (
    asistanMi
      ? egSecilir()
      : ((paket && paket.egitmenIds) || []).map(id => S.egitmenler.find(e => e.id === id)).filter(Boolean)
  ).filter(e => 'eg:' + e.id !== ogId); // eğitmen kendi kendine ders veremez
  // Eğitmen seçici: öğrenci seçilince eğitmeni otomatik atanır (tek eğitmen), birden çoksa mevcut seçim korunur
  const sel = document.getElementById('dp-egitmen-select');
  const onceki = sel.value;
  const atanmamis = !!og && !asistanMi && paketEgitmenler.length === 0;
  sel.innerHTML =
    '<option value="">' +
    (atanmamis
      ? L3('— Eğitmen atanmamış —', '— No instructor assigned —', '— Преподаватель не назначен —')
      : t('secin')) +
    '</option>' +
    egSecilir((paket && paket.egitmenIds) || [])
      .filter(e => 'eg:' + e.id !== ogId)
      .map(e => `<option value="${e.id}">${e.ad}</option>`)
      .join('');
  let yeni = onceki;
  if (og && !asistanMi) {
    if (paketEgitmenler.length === 1) yeni = paketEgitmenler[0].id;
    else if (paketEgitmenler.length >= 2) {
      if (!paketEgitmenler.some(e => e.id === onceki)) yeni = '';
    } else yeni = '';
  } else if (og && asistanMi && S.egitmenler.length === 1)
    yeni = S.egitmenler.filter(e => 'eg:' + e.id !== ogId)[0]?.id || '';
  sel.value = [...sel.options].some(o => o.value === yeni) ? yeni : '';
  dpEgitmenCombo(document.getElementById('dp-ogrenci-eg').value); // seçilen eğitmen ders alan listesinden düşer
  const paketVarMi = !!paket || asistanMi;
  uyari.style.display = og && !paket && !asistanMi ? 'block' : 'none';
  const saveBtn = document.getElementById('btn-save-dp');
  if (saveBtn) saveBtn.disabled = !!(og && !paketVarMi);
  dpSaatCiz();
}
// Öğrencinin bütün aktif paketlerinde kalan saat, bu ders ve henüz düşülmemiş diğer planlı dersleriyle karşılaştırılır
/** @param {string} ogId @param {number} sure @param {string | null} haricId @returns {{ kalan: number, diger: number, toplam: number, eksik: number } | null} */
export function ozelSaatDurumu(ogId, sure, haricId) {
  const paketler = S.ozelPaketler.filter(p => p.ogrenciId === ogId && ozelPaketAktifMi(p));
  if (!paketler.length) return null; // paketi yoksa ders zaten planlanamaz, kendi uyarısı var
  const yuvarla = (/** @type {number} */ n) => Math.round(n * 10) / 10,
    kalan = yuvarla(paketler.reduce((n, p) => n + ozelPaketKalan(p), 0)),
    diger = yuvarla(
      S.ozelSeanslar
        .filter(x => x.ogrenciId === ogId && !x.dusuldu && x.id !== haricId)
        .reduce((n, x) => n + (Number(x.sure) || 1), 0)
    ),
    toplam = yuvarla(sure + diger);
  return { kalan, diger, toplam, eksik: yuvarla(toplam - kalan) };
}
// Kalan paket saati bu dersle birlikte planlı derslere yetmiyorsa ders kaydedilmez (teknik adı: validation rule / guard clause).
// Zaten planlı dersin günü, saati ya da eğitmeni değişirken (süre uzamıyorsa) yalnız uyarır: ders ertelenebilsin.
// Saat ders başlarken düşer; o anda paket yetmezse artan saat sonradan girilen pakete geçmez.
/** @returns {{ metin: string, engel: boolean }} */
function dpSaatUyarisi() {
  const yok = { metin: '', engel: false };
  const ogId = dpKisiId();
  if (!ogId || ogAsistanMi(seansKisi(ogId))) return yok;
  const bu = Number(document.getElementById('dp-sure').value) || 1,
    d = ozelSaatDurumu(ogId, bu, EDIT_DERS_PLAN);
  if (!d || d.eksik <= 0) return yok;
  const eski = EDIT_DERS_PLAN ? S.ozelSeanslar.find(x => x.id === EDIT_DERS_PLAN) : null,
    engel = !(eski && eski.ogrenciId === ogId && bu <= (Number(eski.sure) || 1));
  const k = fmtSaat(d.kalan),
    b = fmtSaat(d.toplam),
    e = fmtSaat(d.eksik);
  const metin =
    (d.diger
      ? L3(
          `Pakette ${k} saat kaldı, bu dersle birlikte planlı dersler ${b} saat.`,
          `${k} h left in the package, planned lessons including this one: ${b} h.`,
          `В пакете осталось ${k} ч, запланировано вместе с этим уроком: ${b} ч.`
        )
      : L3(
          `Pakette ${k} saat kaldı, bu ders ${b} saat.`,
          `${k} h left in the package, this lesson is ${b} h.`,
          `В пакете осталось ${k} ч, этот урок: ${b} ч.`
        )) +
    ' ' +
    (engel
      ? L3('Önce yeni paket girin.', 'Add a new package first.', 'Сначала добавьте новый пакет.')
      : L3(
          `Ders saatinden önce yeni paket girin, yoksa ${e} saat paketten düşmez.`,
          `Add a new package before the lesson starts, otherwise ${e} h will not be deducted.`,
          `Добавьте новый пакет до начала урока, иначе ${e} ч не спишутся.`
        ));
  return { metin, engel };
}
/** @returns {boolean} ders kaydedilemez mi */
export function dpSaatCiz() {
  const el = document.getElementById('dp-saat-uyari'),
    kaydet = document.getElementById('btn-save-dp');
  const { metin: m, engel } = dpSaatUyarisi(),
    g = m ? 'block' : 'none',
    renk = engel ? 'var(--accent)' : 'var(--amber)',
    soluk = engel ? '0.45' : '';
  if (el.textContent !== m) el.textContent = m;
  if (el.style.getPropertyValue('--su-c') !== renk) el.style.setProperty('--su-c', renk);
  if (el.style.display !== g) el.style.display = g;
  if (kaydet.style.opacity !== soluk) kaydet.style.opacity = soluk;
  return engel;
}
export async function saveDersPlan() {
  const ogId = dpKisiId();
  const og = seansKisi(ogId);
  const saat = document.getElementById('dp-saat').value;
  const sure = parseFloat(document.getElementById('dp-sure').value);
  const studyo = dpStudyoDeger();
  const eksik = [];
  if (!ogId) eksik.push('dp-ogrenci', 'dp-ogrenci-eg');
  if (!saat) eksik.push('dp-saat');
  if (!studyo) eksik.push('dp-studyo');
  const asistanMi = ogAsistanMi(og);
  const paket = asistanMi ? null : dpAktifPaket(ogId);
  if (ogId && !paket && !asistanMi) {
    dpEksikGoster(['dp-ogrenci'], t('aktif_paket_olmadan_ders_engel'));
    return;
  }
  if (dpSaatCiz()) {
    document.getElementById('dp-saat-uyari').scrollIntoView({ block: 'nearest' }); // nedeni kutuda yazıyor
    return;
  }
  const paketEgitmenler = (
    asistanMi
      ? egSecilir()
      : ((paket && paket.egitmenIds) || []).map(id => S.egitmenler.find(e => e.id === id)).filter(Boolean)
  ).filter(e => 'eg:' + e.id !== ogId); // eğitmen kendi kendine ders veremez
  let egitmenId = null;
  if (paketEgitmenler.length >= 2) {
    egitmenId = document.getElementById('dp-egitmen-select').value;
    if (!egitmenId || !paketEgitmenler.some(e => e.id === egitmenId)) eksik.push('dp-egitmen-select');
  } else if (paketEgitmenler.length === 1) {
    egitmenId = paketEgitmenler[0].id;
  } else {
    egitmenId = null;
  }
  if (eksik.length) {
    dpEksikGoster(eksik);
    return;
  }
  dpEksikTemizle();
  // Aynı gün, aynı stüdyoda saat aralığı çakışan başka ders varsa (hangi eğitmen olursa olsun) kayıt engellenir
  {
    /** @param {string | undefined} x */
    const dk = x => {
      const m = /^(\d{1,2}):(\d{2})/.exec(x || '');
      return m ? +m[1] * 60 + +m[2] : null;
    };
    const bas = /** @type {number} */ (dk(saat)),
      bit = bas + Math.round((sure || 1) * 60);
    const cakisan = S.ozelSeanslar.filter(
      x =>
        x.id !== EDIT_DERS_PLAN &&
        x.tarih === DP_TARIH &&
        x.saat != null &&
        String(x.studyo || 1) === String(studyo) &&
        (() => {
          const b0 = dk(x.saat);
          if (b0 == null) return false;
          const b1 = b0 + Math.round((x.sure || 1) * 60);
          return bas < b1 && b0 < bit;
        })()
    );
    if (cakisan.length) {
      /** @param {number} m */
      const fmtDk = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
      const satirlar = cakisan.map(x => {
        const eg = S.egitmenler.find(e => e.id === x.egitmenId);
        const b0 = /** @type {number} */ (dk(x.saat)),
          b1 = b0 + Math.round((x.sure || 1) * 60);
        return (eg ? eg.ad : 'Eğitmen atanmamış') + ' (' + fmtDk(b0) + '–' + fmtDk(b1) + ')';
      });
      dpEksikGoster(
        ['dp-saat', 'dp-studyo'],
        'Çakışan özel ders var: ' + satirlar.join(', ') + ' · ' + studyoAd(studyo)
      );
      return;
    }
  }
  const btn = document.getElementById('btn-save-dp');
  btn.disabled = true;
  setSyncing(true);
  try {
    if (EDIT_DERS_PLAN) {
      await db
        .collection('ozelSeanslar')
        .doc(EDIT_DERS_PLAN)
        .update({
          ogrenciId: ogId,
          egitmenId,
          paketId: paket ? paket.id : null,
          tarih: DP_TARIH,
          saat,
          sure,
          studyo
        });
      EDIT_DERS_PLAN = null;
    } else {
      await db.collection('ozelSeanslar').add({
        ogrenciId: ogId,
        egitmenId,
        paketId: paket ? paket.id : null,
        tarih: DP_TARIH,
        saat,
        sure,
        studyo,
        dusuldu: false,
        olusturma: Date.now(),
        kaynak: 'takvim'
      });
    }
    closeModal('m-ders-planla');
    _poll('ozelSeanslar');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  btn.disabled = false;
  setSyncing(false);
}
export function otSeansDuzenle(id) {
  const s = S.ozelSeanslar.find(x => x.id === id);
  if (!s) return;
  if (s.dusuldu) {
    alert('Bu ders zaten paketten düşüldü, düzenlenemez. Gerekirse silip yeniden planla.');
    return;
  }
  EDIT_DERS_PLAN = id;
  DP_TARIH = s.tarih;
  dpEksikTemizle();
  const ogSel = document.getElementById('dp-ogrenci');
  ogSel.innerHTML =
    '<option value="">' +
    t('secin') +
    '</option>' +
    [...S.ogrenciler]
      .sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'))
      .map(o => `<option value="${o.id}" ${o.id === s.ogrenciId ? 'selected' : ''}>${o.ad} ${o.soyad || ''}</option>`)
      .join('');
  dpEgitmenCombo(s.ogrenciId);
  document.getElementById('dp-saat').value = s.saat;
  document.getElementById('dp-sure').value = String(s.sure || 1);
  document.getElementById('dp-studyo').innerHTML = studyoSecenekleri();
  document.getElementById('dp-studyo').value = String(s.studyo || 1); // eski dersler Stüdyo 1 sayılır
  document.getElementById('dp-egitmen-select').innerHTML = '';
  dpOgrenciChange();
  const multiSel = document.getElementById('dp-egitmen-select');
  if (multiSel && s.egitmenId && [...multiSel.options].some(o => o.value === s.egitmenId)) multiSel.value = s.egitmenId;
  const dObj = new Date(s.tarih + 'T00:00:00');
  document.getElementById('m-ders-planla-title').textContent =
    `Dersi Düzenle — ${dObj.toLocaleDateString(LC(), { weekday: 'long' })} ${dObj.getDate()} ${dObj.toLocaleDateString(LC(), { month: 'long' })}`;
  baslikSigdir(document.getElementById('m-ders-planla-title'));
  closeModal('m-seans-detay');
  openModal('m-ders-planla');
}
