import { t } from '../dil/ceviri.js';
import { openModal } from '../ortak/pencere.js';
import { waLink, waReplaceVars } from '../ortak/whatsapp.js';
import { DEVAMSIZ_SECIM, pasifOgrencileriGrupla } from './pasif-ogrenciler.js';
import { telGecerliMi } from '../ortak/whatsapp-dugmesi.js';
import { pasifOgrenciSinifAdlari } from '../ogrenci/eski-sinif-adlari.js';
import { WA_SABLON, WA_VARSAYILAN } from '../ortak/whatsapp-sablonu.js';
import { waHtmlEsc } from '../ortak/metin.js';

// Toplu gönderim: WhatsApp (wa.me) tek seferde tek sohbet açabilir ve mesajı kullanıcı kendisi gönderir;
// bu yüzden seçili öğrenciler sırayla açılır ("sıradaki" akışı).
let WA_KUYRUK = { liste: /** @type {any[]} */ ([]), i: 0, acilan: 0, atlanan: /** @type {string[]} */ ([]) };
export function waKuyrukBaslat() {
  const { tekil } = pasifOgrencileriGrupla();
  const secili = tekil.filter(o => DEVAMSIZ_SECIM.has(o.id));
  if (!secili.length) return;
  const gecerli = secili.filter(o => telGecerliMi(o.tel));
  const gecersiz = secili.filter(o => !telGecerliMi(o.tel)).map(o => (o.ad + ' ' + (o.soyad || '')).trim());
  WA_KUYRUK = {
    liste: gecerli.map(o => ({ id: o.id, ad: o.ad, tel: o.tel, sinif: pasifOgrenciSinifAdlari(o).join(', ') })),
    i: 0,
    acilan: 0,
    atlanan: gecersiz
  };
  document.getElementById('wa-kuyruk-metin').value = WA_SABLON.kampanya || WA_VARSAYILAN.kampanya;
  waKuyrukCiz();
  openModal('m-wa-kuyruk');
}
function waKuyrukMesaj(k) {
  return waReplaceVars(document.getElementById('wa-kuyruk-metin').value, k.ad, k.sinif, '');
}
export function waKuyrukCiz() {
  const q = WA_KUYRUK,
    el = document.getElementById('wa-kuyruk-durum'),
    btn = document.getElementById('wa-kuyruk-ac'),
    atla = document.getElementById('wa-kuyruk-atla');
  const atlananNot = q.atlanan.length
    ? '<div style="font-size:12px;color:var(--amber);margin-top:8px;">' +
      t('wa_kuyruk_numarasiz') +
      ': ' +
      q.atlanan.map(waHtmlEsc).join(', ') +
      '</div>'
    : '';
  if (q.i >= q.liste.length) {
    el.innerHTML =
      '<div style="text-align:center;padding:14px 0;"><div style="font-size:32px;">✓</div><div style="font-size:15px;font-weight:600;margin-top:6px;">' +
      t('wa_kuyruk_bitti') +
      '</div><div style="font-size:13px;color:var(--text2);margin-top:4px;">' +
      q.acilan +
      ' / ' +
      q.liste.length +
      '</div></div>' +
      atlananNot;
    btn.style.display = 'none';
    atla.style.display = 'none';
    return;
  }
  const k = q.liste[q.i];
  btn.style.display = '';
  atla.style.display = '';
  el.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><div style="font-size:12px;color:var(--text3);">' +
    t('wa_kuyruk_siradaki') +
    ' ' +
    (q.i + 1) +
    ' / ' +
    q.liste.length +
    '</div><div style="height:6px;flex:1;margin-left:10px;background:var(--surface2);border-radius:3px;overflow:hidden;"><div style="height:100%;width:' +
    Math.round((q.i / q.liste.length) * 100) +
    '%;background:var(--green);"></div></div></div>' +
    '<div style="font-size:16px;font-weight:600;">' +
    waHtmlEsc(k.ad) +
    '</div>' +
    '<div style="font-size:12px;color:var(--text3);margin:2px 0 8px;">' +
    waHtmlEsc(k.sinif) +
    '</div>' +
    '<div style="font-size:13px;line-height:1.5;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;white-space:pre-wrap;">' +
    waHtmlEsc(waKuyrukMesaj(k)) +
    '</div>' +
    atlananNot;
}
export function waKuyrukAc() {
  const q = WA_KUYRUK;
  if (q.i >= q.liste.length) return;
  const k = q.liste[q.i];
  window.open(waLink(k.tel, waKuyrukMesaj(k)), '_blank');
  q.acilan++;
  q.i++;
  waKuyrukCiz();
}
export function waKuyrukAtla() {
  const q = WA_KUYRUK;
  if (q.i < q.liste.length) {
    q.i++;
    waKuyrukCiz();
  }
}
