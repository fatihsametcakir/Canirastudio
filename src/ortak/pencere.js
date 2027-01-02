import { PAGE } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { showToast, toastGoster } from './bildirim-kutusu.js';
import { MENU_SAYFALAR, goBack, menuSayfaAc } from './gezinme.js';
import { YAZMA_MODAL, YAZMA_RED_MESAJ, yazabilir } from '../cekirdek/yetki.js';
import { _DRAWER_FLAG, _MODAL_DRAWER, ata__DRAWER_FLAG, ata__SAYFA_DRAWER, drawerAc } from './yan-menu.js';

let CONFIRM_CB = null;
/** @param {string} id */
export function openModal(id) {
  const gk = YAZMA_MODAL[id];
  if (gk && !yazabilir(gk)) {
    toastGoster('🔒 ' + YAZMA_RED_MESAJ);
    return;
  }
  const drawerKok = Date.now() - _DRAWER_FLAG < 4000;
  if (MENU_SAYFALAR[id]) {
    menuSayfaAc(MENU_SAYFALAR[id]);
    if (drawerKok) {
      ata__SAYFA_DRAWER(true);
      ata__DRAWER_FLAG(0);
    }
    return;
  }
  if (drawerKok) {
    _MODAL_DRAWER.add(id);
    ata__DRAWER_FLAG(0);
  }
  document.getElementById(id).classList.add('open');
}
// ── Uygulama içi uyarı/onay/giriş pencereleri (tarayıcının alert/confirm/prompt'unun yerine) ──
let _UYARI_KUYRUK = [],
  _UYARI_ACIK = false;
/** @param {unknown} o */
export function uyariPencere(o) {
  return new Promise(res => {
    _UYARI_KUYRUK.push({ o, res });
    if (!_UYARI_ACIK) _uyariSiradaki();
  });
}
function _uyariSiradaki() {
  const it = _UYARI_KUYRUK.shift();
  if (!it) {
    _UYARI_ACIK = false;
    return;
  }
  _UYARI_ACIK = true;
  const o = it.o,
    ov = document.getElementById('m-uyari');
  const b = document.getElementById('uyari-baslik'),
    m = document.getElementById('uyari-mesaj'),
    g = document.getElementById('uyari-girdi'),
    ip = document.getElementById('uyari-iptal'),
    ta = document.getElementById('uyari-tamam');
  b.textContent = o.baslik || 'Uyarı';
  m.textContent = o.mesaj || '';
  g.style.display = o.girdi ? 'block' : 'none';
  g.value = '';
  g.type = o.sifre ? 'password' : 'text';
  g.placeholder = o.yerTutucu || '';
  ip.style.display = o.iptal || o.girdi ? 'block' : 'none';
  ip.textContent = 'İptal';
  ta.textContent = o.tamam || (o.iptal || o.girdi ? 'Onayla' : 'Tamam');
  /** @param {boolean | null} v */
  const bitir = v => {
    ov.classList.remove('open');
    ta.onclick = ip.onclick = null;
    it.res(v);
    setTimeout(_uyariSiradaki, 120);
  };
  ta.onclick = () => bitir(o.girdi ? g.value.trim() : true);
  ip.onclick = () => bitir(o.girdi ? null : false);
  g.onkeydown = e => {
    if (e.key === 'Enter') ta.click();
  };
  ov.classList.add('open');
  if (o.girdi) setTimeout(() => g.focus(), 80);
}
/** @param {string} mesaj @param {string} baslik */
export const onayAsync = (mesaj, baslik) =>
  uyariPencere({ baslik: baslik || 'Emin misiniz?', mesaj, iptal: true, tamam: 'Evet' });
/** @param {string} mesaj @param {string} yerTutucu @param {string} baslik */
export const girdiAsync = (mesaj, yerTutucu, baslik) =>
  uyariPencere({ baslik: baslik || 'Bilgi gir', mesaj, girdi: true, yerTutucu });
/** @param {string} title @param {string} desc @param {boolean} [aciklamaAlani] @param {string} [okMetin] @param {any} [tarihEtiketi] @param {Function} cb */
export function confirm_(title, desc, cb, aciklamaAlani, okMetin, tarihEtiketi) {
  CONFIRM_CB = cb;
  {
    const _ta = document.getElementById('confirm-tarih-alan');
    if (_ta) {
      _ta.style.display = tarihEtiketi ? 'block' : 'none';
      if (tarihEtiketi) {
        document.getElementById('confirm-tarih-etiket').textContent = tarihEtiketi;
        document.getElementById('confirm-tarih').value = bugunTarih();
      }
    }
  }
  {
    const _ok = document.getElementById('confirm-ok');
    if (_ok) _ok.textContent = okMetin || 'Onayla';
  }
  const _not = document.getElementById('confirm-not');
  if (_not) {
    _not.value = '';
    _not.style.display = aciklamaAlani ? 'block' : 'none';
  }
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-desc').textContent = desc;
  document.getElementById('confirm-ok').onclick = () => {
    const _n = aciklamaAlani ? ((document.getElementById('confirm-not') || {}).value || '').trim() : '';
    let _tr;
    if (tarihEtiketi) {
      _tr = document.getElementById('confirm-tarih').value;
      if (!_tr) {
        showToast('Lütfen bir tarih seç', 'error');
        return;
      }
    }
    CONFIRM_CB && CONFIRM_CB(_n, _tr);
    closeModal('m-confirm');
  };
  // Drawer açıksa geçici olarak arkaya al
  const drawer = document.getElementById('drawer');
  if (drawer.classList.contains('open')) drawer.style.zIndex = '1';
  openModal('m-confirm');
}
/** Bir pencere kapanınca çalışacak işler
 * @type {((id: string) => void)[]} */
export const PENCERE_KAPANINCA = [];
/** @param {string} id */
export function closeModal(id) {
  if (MENU_SAYFALAR[id]) {
    if (PAGE === MENU_SAYFALAR[id].pg) goBack();
    return;
  }
  const el = document.getElementById(id);
  el.classList.remove('open');
  if (id === 'm-demo-sec') el.style.display = 'none';
  document.body.style.overflow = '';
  // Son Ödemeler arkada açıksa: kaydırma kilidini koru, listeyi yenile (arama/filtre aynen kalır)
  PENCERE_KAPANINCA.forEach(is => is(id));
  // Drawer z-index'ini geri ver
  if (id === 'm-confirm') {
    const drawer = document.getElementById('drawer');
    drawer.style.zIndex = '';
  }
  if (_MODAL_DRAWER.delete(id) && !document.querySelector('.overlay.open')) drawerAc();
}

export function baslat() {
  window.alert = function (m) {
    m = String(m == null ? '' : m);
    if (/^(hata|.*hatas)/i.test(m) && window.hataKaydet) window.hataKaydet('Hata penceresi', m, '');
    uyariPencere({ baslik: /^(hata|.*hatas)/i.test(m) ? '⚠ Hata' : 'Uyarı', mesaj: m });
  };
}
