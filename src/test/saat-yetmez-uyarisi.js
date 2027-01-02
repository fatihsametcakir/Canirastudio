import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelPaketKalan } from '../hesap/ozel-ders.js';
import { ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { fmtSaat } from '../ortak/metin.js';
import { dpKisiId, EDIT_DERS_PLAN } from '../ozel-ders/ders-planlama.js';
import { seansKisi } from '../ozel-ders/seans-kisi.js';

// Ders Planla: kalan paket saati bu dersle birlikte planlı derslere yetmiyorsa ders kaydedilmez (teknik adı: validation rule / guard clause).
// Zaten planlı dersin günü, saati ya da eğitmeni değişirken (süre uzamıyorsa) yalnız uyarır: ders ertelenebilsin.
// Saat ders başlarken düşer; o anda paket yetmezse artan saat sonradan girilen pakete geçmez.
/** @returns {{ metin: string, engel: boolean }} */
function saatUyarisi() {
  const yok = { metin: '', engel: false };
  const ogId = dpKisiId();
  if (!ogId || ogAsistanMi(seansKisi(ogId))) return yok;
  const paketler = S.ozelPaketler.filter(p => p.ogrenciId === ogId && ozelPaketAktifMi(p));
  if (!paketler.length) return yok; // paketi yoksa ders zaten planlanamaz, kendi uyarısı var
  const yuvarla = (/** @type {number} */ n) => Math.round(n * 10) / 10,
    kalan = yuvarla(paketler.reduce((n, p) => n + ozelPaketKalan(p), 0)),
    bu = Number(document.getElementById('dp-sure').value) || 1,
    diger = yuvarla(
      S.ozelSeanslar
        .filter(x => x.ogrenciId === ogId && !x.dusuldu && x.id !== EDIT_DERS_PLAN)
        .reduce((n, x) => n + (Number(x.sure) || 1), 0)
    ),
    eksik = yuvarla(bu + diger - kalan);
  if (eksik <= 0) return yok;
  const duzenlenen = /** @type {any} */ (EDIT_DERS_PLAN),
    eski = duzenlenen && S.ozelSeanslar.find(x => x.id === duzenlenen),
    engel = !(eski && eski.ogrenciId === ogId && bu <= (Number(eski.sure) || 1));
  const k = fmtSaat(kalan),
    b = fmtSaat(yuvarla(bu + diger)),
    e = fmtSaat(eksik);
  const metin =
    (diger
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
function saatUyariCiz() {
  const ust = document.getElementById('dp-paket-uyari');
  if (!ust) return;
  let el = document.getElementById('dp-saat-uyari');
  if (!el) {
    el = document.createElement('div');
    el.id = 'dp-saat-uyari';
    el.style.cssText =
      'display:none;font-size:12px;line-height:1.45;color:var(--su-c);background:color-mix(in srgb,var(--su-c) 12%,transparent);border:1px solid color-mix(in srgb,var(--su-c) 38%,transparent);border-radius:var(--radius-sm);padding:8px 10px;margin-bottom:8px;';
    ust.after(el);
  }
  const { metin: m, engel } = saatUyarisi(),
    g = m ? 'block' : 'none',
    renk = engel ? 'var(--accent)' : 'var(--amber)',
    kaydet = document.getElementById('btn-save-dp'),
    soluk = engel ? '0.45' : '';
  if (el.textContent !== m) el.textContent = m;
  if (el.style.getPropertyValue('--su-c') !== renk) el.style.setProperty('--su-c', renk);
  if (el.style.display !== g) el.style.display = g;
  if (kaydet && kaydet.style.opacity !== soluk) kaydet.style.opacity = soluk;
}
export function baslat() {
  const pencere = document.getElementById('m-ders-planla');
  if (!pencere) return;
  pencere.addEventListener('change', saatUyariCiz); // öğrenci, eğitmen, süre değişince
  // Kaydet'e basılınca o anki verilerle yeniden bakılır
  pencere.addEventListener(
    'click',
    e => {
      if (!e.target.closest('#btn-save-dp')) return;
      saatUyariCiz();
      if (!saatUyarisi().engel) return;
      e.stopPropagation();
      e.preventDefault();
      document.getElementById('dp-saat-uyari').scrollIntoView({ block: 'nearest' }); // nedeni kutuda yazıyor
    },
    true
  );
  new MutationObserver(() => {
    if (pencere.classList.contains('open')) saatUyariCiz();
  }).observe(pencere, { attributes: true, attributeFilter: ['class'] });
}
