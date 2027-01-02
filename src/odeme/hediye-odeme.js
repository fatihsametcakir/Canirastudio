/* Ödeme formu: hediye dönem, 1–3 hediye ders, hastalık (raporlu) */
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { bugunTarih, formatDateUzun } from '../cekirdek/tarih.js';
import { OD_TIP } from './form-durumu.js';

/** @param {number} [n] */
export function odThAdetSec(n) {
  const h = document.getElementById('od-th-adet');
  if (!h) return;
  if (n) h.value = String(n);
  const v = h.value || '1';
  document.querySelectorAll('.od-th-kutu').forEach(b => b.classList.toggle('sec', b.dataset.n === v));
}
// ── Hastalık (raporlu) hediye ders ── her 4 derslik pakette 1 kez; paket, ödeme tarihinden önceki (ya da o günkü) son derse göre bulunur
/** @param {string} ogId @param {string} siId @param {string} tarih */
export function hastaPaketi(ogId, siId, tarih) {
  // [ilk ders, son ders] ya da null
  const p = [];
  hesaplaOdemeDersTarihleri(ogId, siId).forEach(x => {
    if (x.od.odTip === 'tekders') return;
    for (let i = 0; i < x.tarihler.length; i += 4) p.push(x.tarihler.slice(i, i + 4));
  });
  p.sort((a, b) => a[0].localeCompare(b[0]));
  const g = p.filter(x => x[0] <= tarih);
  const q = g.length ? g[g.length - 1] : null;
  return q ? [q[0], q[q.length - 1]] : null;
}
/** @param {string} ogId @param {string} siId @param {string} tarih @param {string | null} [haric] */
function hastaDurum(ogId, siId, tarih, haric) {
  // {paket, eski: aynı pakette daha önce verilen}
  const paket = hastaPaketi(ogId, siId, tarih);
  const eski =
    paket &&
    S.odemeler.find(
      o =>
        o.hastalik &&
        o.id !== haric &&
        o.ogrenciId === ogId &&
        o.sinifId === siId &&
        (hastaPaketi(ogId, siId, o.tarih) || [])[0] === paket[0]
    );
  return { paket, eski: eski || null };
}
/** @param {string} ogId @param {string} siId @param {string} tarih @param {string | null} [haric] */
export function hastaEngel(ogId, siId, tarih, haric) {
  const d = hastaDurum(ogId, siId, tarih, haric);
  if (!d.paket)
    return L3(
      'Bu tarihte başlamış bir paketi yok.',
      'No package has started by this date.',
      'К этой дате нет начатого пакета.'
    );
  if (d.eski)
    return (
      L3(
        'Bu pakette hastalık hakkı kullanıldı: ',
        'Sick allowance already used in this package: ',
        'В этом пакете право по болезни использовано: '
      ) + formatDateUzun(d.eski.tarih)
    );
  return '';
}
export function odHastaCiz() {
  const sat = document.getElementById('od-hasta-satir'),
    h = document.getElementById('od-hasta'),
    hed = document.getElementById('od-hediye');
  if (!sat || !h || !hed) return;
  const siId = document.getElementById('od-sinif').value,
    ogId = document.getElementById('od-ogrenci').value,
    si = S.siniflar.find(x => x.id === siId),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  const goster = hed.checked && OD_TIP === 'tekders' && (h.checked || (!!k && k.tip === 'paket'));
  sat.style.display = goster ? 'flex' : 'none';
  if (!goster) h.checked = false;
  const ad = document.getElementById('od-th-adet-satir');
  if (ad) ad.style.display = hed.checked && OD_TIP === 'tekders' && !h.checked ? 'flex' : 'none';
  if (h.checked) odThAdetSec(1);
  if (!goster) return;
  const e = hastaEngel(ogId, siId, document.getElementById('od-tarih').value || bugunTarih(), EDIT_ODEME);
  sat.querySelector('b').textContent = L3('Hastalık (Raporlu)', 'Sick (With Report)', 'Болезнь (со справкой)');
  const n = sat.querySelector('small');
  n.textContent =
    e ||
    L3(
      '1 ders. Her 4 derslik pakette bir kez.',
      '1 lesson. Once per 4-lesson package.',
      '1 урок. Один раз за пакет из 4 уроков.'
    );
  n.classList.toggle('od-hasta-yok', !!e);
}
export let OD_HEDIYE_ONCEKI_TUTAR = '';
// Hediyede açıklama zorunlu: etiket 'Açıklama *' olur (hediye ders, hediye dönem, hastalık)
export function odNotCiz() {
  const l = document.getElementById('od-not-lbl'),
    n = document.getElementById('od-not');
  if (!l || !n) return;
  const h = !!(document.getElementById('od-hediye') || {}).checked,
    e = h ? L3('Açıklama', 'Reason', 'Причина') + ' <span style="color:var(--accent);">*</span>' : t('lbl_not');
  if (h) l.removeAttribute('data-i18n');
  else l.setAttribute('data-i18n', 'lbl_not');
  if (l.__e !== e) {
    l.__e = e;
    l.innerHTML = e;
  }
  const p = h
    ? L3('Hediye nedenini yazın', 'Write the reason for the gift', 'Напишите причину подарка')
    : L3('Ek not...', 'Extra note...', 'Доп. заметка...');
  if (n.placeholder !== p) n.placeholder = p;
  if (!h) n.classList.remove('eksik-alan');
}
export function odHediyeNotEksik() {
  if (!document.getElementById('od-hediye').checked || document.getElementById('od-not').value.trim()) return false;
  const o = EDIT_ODEME && S.odemeler.find(x => x.id === EDIT_ODEME);
  return !(o && o.hediye && !(o.not || '').trim()); // kuraldan önce açıklamasız girilmiş hediye düzenlenebilir
}
export function odHediyeDegisti() {
  odNotCiz();
  const hc = document.getElementById('od-hediye'),
    tu = document.getElementById('od-tutar');
  if (!hc || !tu) return;
  {
    const ad = document.getElementById('od-th-adet-satir');
    if (ad) ad.style.display = hc.checked && OD_TIP === 'tekders' ? 'flex' : 'none';
  }
  odThAdetSec();
  odHastaCiz();
  if (!hc.checked && tu.disabled === false && tu.style.opacity === '') {
    return;
  }
  if (hc.checked) {
    OD_HEDIYE_ONCEKI_TUTAR = tu.value;
    tu.value = '0';
    tu.disabled = true;
    tu.style.opacity = '.6';
  } else {
    tu.disabled = false;
    tu.style.opacity = '';
    const sn = S.siniflar.find(x => x.id === document.getElementById('od-sinif').value);
    tu.value =
      OD_HEDIYE_ONCEKI_TUTAR && OD_HEDIYE_ONCEKI_TUTAR !== '0' ? OD_HEDIYE_ONCEKI_TUTAR : sn ? sn.paket || '' : '';
  }
}
/** @param {string} v */
export function ata_OD_HEDIYE_ONCEKI_TUTAR(v) {
  return (OD_HEDIYE_ONCEKI_TUTAR = v);
}
