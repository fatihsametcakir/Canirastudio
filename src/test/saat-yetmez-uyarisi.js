import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { ozelPaketAktifMi, ozelPaketKalan } from '../hesap/ozel-ders.js';
import { ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { fmtSaat } from '../ortak/metin.js';
import { dpKisiId, EDIT_DERS_PLAN } from '../ozel-ders/ders-planlama.js';
import { seansKisi } from '../ozel-ders/seans-kisi.js';

// Ders Planla: kalan paket saati bu dersle birlikte planlı derslere yetmiyorsa uyarır, kaydı engellemez (teknik adı: soft validation warning).
// Saat ders başlarken düşer; o anda paket yetmezse artan saat sonradan girilen pakete geçmez.
function saatUyariMetni() {
  const ogId = dpKisiId();
  if (!ogId || ogAsistanMi(seansKisi(ogId))) return '';
  const paketler = S.ozelPaketler.filter(p => p.ogrenciId === ogId && ozelPaketAktifMi(p));
  if (!paketler.length) return ''; // paketi yoksa ders zaten planlanamaz, kendi uyarısı var
  const yuvarla = (/** @type {number} */ n) => Math.round(n * 10) / 10,
    kalan = yuvarla(paketler.reduce((n, p) => n + ozelPaketKalan(p), 0)),
    bu = Number(document.getElementById('dp-sure').value) || 1,
    diger = yuvarla(
      S.ozelSeanslar
        .filter(x => x.ogrenciId === ogId && !x.dusuldu && x.id !== EDIT_DERS_PLAN)
        .reduce((n, x) => n + (Number(x.sure) || 1), 0)
    ),
    eksik = yuvarla(bu + diger - kalan);
  if (eksik <= 0) return '';
  const k = fmtSaat(kalan),
    b = fmtSaat(yuvarla(bu + diger)),
    e = fmtSaat(eksik);
  return (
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
    L3(
      `Ders saatinden önce yeni paket girin, yoksa ${e} saat paketten düşmez.`,
      `Add a new package before the lesson starts, otherwise ${e} h will not be deducted.`,
      `Добавьте новый пакет до начала урока, иначе ${e} ч не спишутся.`
    )
  );
}
function saatUyariCiz() {
  const ust = document.getElementById('dp-paket-uyari');
  if (!ust) return;
  let el = document.getElementById('dp-saat-uyari');
  if (!el) {
    el = document.createElement('div');
    el.id = 'dp-saat-uyari';
    el.style.cssText =
      'display:none;font-size:12px;line-height:1.45;color:var(--amber);background:color-mix(in srgb,var(--amber) 12%,transparent);border:1px solid color-mix(in srgb,var(--amber) 38%,transparent);border-radius:var(--radius-sm);padding:8px 10px;margin-bottom:8px;';
    ust.after(el);
  }
  const m = saatUyariMetni(),
    g = m ? 'block' : 'none';
  if (el.textContent !== m) el.textContent = m;
  if (el.style.display !== g) el.style.display = g;
}
export function baslat() {
  const pencere = document.getElementById('m-ders-planla');
  if (!pencere) return;
  pencere.addEventListener('change', saatUyariCiz); // öğrenci, eğitmen, süre değişince
  new MutationObserver(() => {
    if (pencere.classList.contains('open')) saatUyariCiz();
  }).observe(pencere, { attributes: true, attributeFilter: ['class'] });
}
