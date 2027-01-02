import { sarmala } from '../cekirdek/ekler.js';
import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';
import { AUTH } from '../cekirdek/oturum.js';
import { db } from '../cekirdek/veritabani.js';
import { buildAyGrid } from '../odeme/donem-secimi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { PORTAL_OG_ID } from '../portal/durum.js';
import { OD_TIP } from '../odeme/form-durumu.js';

/* Tek seferlik: Stüdyo bilgisi olmayan eski özel dersleri veritabanında Stüdyo 1 yapar (yalnızca sahip hesabıyla, bir kez) */

let n = 0,
  bitti = false,
  iv;

/* Buton ve pop-up standardı sınıflayıcı */

const IK = { onay: '?', uyari: '!', bilgi: 'i', hata: '×', sil: '!' };
/** @param {string} t */
const TEMIZ = t => (t || '').trim().replace(/^[^\wÇĞİÖŞÜçğıöşü]+/, '');
const NO = /^(Çıkış|Sil\b|Kalıcı|Reddet|Kaldır|Delete|Remove|Удалить)/i;
const VZ = /^(İptal|Vazgeç|Kapat|Cancel|Close|Отмена|Закрыть)/i;
const OK = /^(Kaydet|Onayla|Evet|Tamam|Ekle|Save|Confirm|Yes|Сохранить|Да)/i;
/** @param {HTMLElement} b */
function butonSinifla(b) {
  if (b.dataset.fix) return;
  const t = TEMIZ(b.textContent);
  let k;
  if (VZ.test(t)) k = 'vz';
  else if (b.classList.contains('btn-danger') || NO.test(t)) k = 'no';
  else if (b.classList.contains('btn-green') || b.classList.contains('btn-accent') || OK.test(t)) k = 'ok';
  else if (b.classList.contains('btn-amber')) k = 'dk';
  else if (b.classList.contains('btn-cyan') || b.classList.contains('btn-purple')) k = 'in';
  else k = 'nt';
  const hedef = 'b-' + k;
  // zaten doğruysa dokunma (gereksiz stil yeniden hesabı ve titreme olmasın)
  if (
    b.classList.contains(hedef) &&
    !['ok', 'no', 'dk', 'in', 'nt', 'vz'].some(x => x !== k && b.classList.contains('b-' + x))
  )
    return;
  ['ok', 'no', 'dk', 'in', 'nt', 'vz'].forEach(x => {
    if (x !== k) b.classList.remove('b-' + x);
  });
  b.classList.add(hedef);
}
function sinifla(kok) {
  (kok && kok.querySelectorAll ? kok : document).querySelectorAll('button.btn,a.btn').forEach(butonSinifla);
}
/** @param {string} tip @param {HTMLElement} sheet @param {HTMLElement} baslikEl */
function cerceve(sheet, tip, baslikEl) {
  sheet.classList.remove('t-onay', 't-uyari', 't-bilgi', 't-hata', 't-sil');
  sheet.classList.add('tip', 't-' + tip);
  if (!sheet.querySelector('.tip-satir')) {
    const s = document.createElement('div');
    s.className = 'tip-satir';
    const ik = document.createElement('div');
    ik.className = 'tip-ikon';
    s.appendChild(ik);
    baslikEl.parentNode.insertBefore(s, baslikEl);
    s.appendChild(baslikEl);
  }
  sheet.querySelector('.tip-ikon').textContent = IK[tip];
}
const YIKICI = /(sil|kaldır|kalıcı|geri alınamaz|sıfırla|temizle|reddet|delete|remove)/i;

export function baslat() {
  iv = setInterval(async function () {
    try {
      if (bitti || ++n > 120) {
        clearInterval(iv);
        return;
      }
      if (localStorage.getItem('studyoMig1') === '1') {
        clearInterval(iv);
        return;
      }
      if (typeof AUTH === 'undefined' || AUTH.email !== 'fatihsametcakir@gmail.com' || PORTAL_OG_ID) return;
      if (!S.ozelSeanslar || !S.ozelSeanslar.length) return;
      bitti = true;
      clearInterval(iv);
      var eksik = S.ozelSeanslar.filter(function (x) {
        return x.studyo == null;
      });
      var ok = 0;
      for (var k = 0; k < eksik.length; k++) {
        await db.collection('ozelSeanslar').doc(eksik[k].id).update({ studyo: 1 });
        ok++;
        alanYaz(eksik[k], { studyo: 1 });
      }
      localStorage.setItem('studyoMig1', '1');
      if (ok && typeof showToast === 'function') showToast(ok + ' eski özel ders Stüdyo 1 olarak güncellendi');
    } catch (e) {
      bitti = false;
    }
  }, 2000);
  // İlk ödeme girilirken ödeme tarihi değişince dönem kartları yenilenir (dönemler ödeme tarihinden başlar)
  document.addEventListener('change', e => {
    if (!e.target || e.target.id !== 'od-tarih') return;
    try {
      if (OD_TIP !== 'aylik') return;
      const ogId = document.getElementById('od-ogrenci').value,
        siId = document.getElementById('od-sinif').value;
      if (ogId && siId) buildAyGrid(ogId, siId, EDIT_ODEME || null, true);
    } catch (_) {}
  });
  // ── iOS ana ekran uygulamasında yukarıdan çekince yenile ──
  // Yalnızca iOS + ana ekrandan açılmış uygulamada çalışır (Android/diğerleri ETKİLENMEZ: hiçbir dinleyici eklenmez).
  // Kaydırmayı engellemez (passive dinleyiciler, preventDefault yok); CSS'te overscroll ayarı yok.
  (function () {
    try {
      const ua = navigator.userAgent || '';
      const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const standalone =
        window.navigator.standalone === true ||
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
      if (!ios || !standalone) return;
      const g = document.createElement('div');
      g.id = 'ptr-gosterge';
      g.innerHTML = '<span>↻</span>';
      document.body.appendChild(g);
      const ESIK = 70;
      let x0 = 0,
        y0 = 0,
        cek = 0,
        aktif = false,
        mesgul = false,
        yatay = false;
      /** @param {HTMLElement} el */
      const engel = el => {
        if (document.querySelector('.overlay.open,.drawer-overlay.open,#veri-kontrol,#og-kart-bilgi,.onay-pop-ov'))
          return true;
        for (; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
          if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return true;
          if (el.scrollHeight > el.clientHeight + 2) {
            const oy = getComputedStyle(el).overflowY;
            if ((oy === 'auto' || oy === 'scroll') && el.scrollTop > 0) return true;
          }
        }
        return false;
      };
      /** @param {number} d */
      const koy = d => {
        g.style.opacity = Math.min(1, d / ESIK);
        g.style.transform = 'translate(-50%,' + (Math.min(d, ESIK * 1.3) - 70) + 'px) rotate(' + d * 3 + 'deg)';
      };
      const bitir = () => {
        g.style.transition = 'transform .25s,opacity .25s';
        g.style.opacity = 0;
        g.style.transform = 'translate(-50%,-70px)';
        g.classList.remove('don');
        mesgul = false;
      };
      document.addEventListener(
        'touchstart',
        e => {
          aktif = false;
          cek = 0;
          yatay = false;
          if (mesgul || e.touches.length !== 1 || (window.scrollY || 0) > 0) return;
          if (engel(e.target)) return;
          x0 = e.touches[0].clientX;
          y0 = e.touches[0].clientY;
          aktif = true;
          g.style.transition = 'none';
        },
        { passive: true }
      );
      document.addEventListener(
        'touchmove',
        e => {
          if (!aktif) return;
          const dy = e.touches[0].clientY - y0,
            dx = e.touches[0].clientX - x0;
          if (yatay || (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10)) {
            yatay = true;
            aktif = false;
            g.style.opacity = 0;
            return;
          }
          if (dy <= 0 || (window.scrollY || 0) > 0) {
            aktif = false;
            g.style.opacity = 0;
            return;
          }
          cek = dy * 0.5;
          koy(cek);
        },
        { passive: true }
      );
      document.addEventListener(
        'touchend',
        () => {
          if (!aktif) return;
          aktif = false;
          if (cek < ESIK * 0.8) {
            bitir();
            return;
          }
          mesgul = true;
          g.style.transition = 'transform .2s';
          g.style.opacity = 1;
          g.style.transform = 'translate(-50%,' + ESIK * 0.5 + 'px)';
          g.classList.add('don');
          setTimeout(() => {
            try {
              location.reload();
            } catch (_) {
              bitir();
            }
          }, 250);
        },
        { passive: true }
      );
      document.addEventListener(
        'touchcancel',
        () => {
          if (aktif) {
            aktif = false;
            bitir();
          }
        },
        { passive: true }
      );
    } catch (e) {}
  })();
  sarmala(
    'confirm_',
    (/** @type {Function} */ _c) =>
      function (
        /** @type {string} */ title,
        /** @type {string} */ desc,
        /** @type {Function} */ cb,
        /** @type {boolean | undefined} */ a,
        /** @type {string | undefined} */ okMetin
      ) {
        _c.apply(this, arguments);
        const sh = document.querySelector('#m-confirm .confirm-sheet'),
          ok = document.getElementById('confirm-ok');
        const sil = YIKICI.test((title || '') + ' ' + (okMetin || ''));
        cerceve(sh, sil ? 'sil' : 'onay', document.getElementById('confirm-title'));
        const ip = sh.querySelector('button[onclick*=closeModal]');
        ip.dataset.fix = 1;
        ok.dataset.fix = 1;
        ip.className = 'btn b-vz';
        ok.className = 'btn ' + (sil ? 'b-no' : 'b-ok');
        ok.style.flex = ip.style.flex = '1';
      }
  );
  sarmala(
    'uyariPencere',
    (/** @type {Function} */ _u) =>
      function (o) {
        const p = _u(o);
        const uygula = () => {
          const sh = document.querySelector('#m-uyari .confirm-sheet');
          if (!sh) return;
          const bel = document.getElementById('uyari-baslik'),
            ta = document.getElementById('uyari-tamam'),
            ip = document.getElementById('uyari-iptal');
          const bs = o.baslik || '';
          let tip = /hata/i.test(bs)
            ? 'hata'
            : o.bilgi || /bilgi/i.test(bs)
              ? 'bilgi'
              : o.iptal || o.girdi
                ? 'onay'
                : 'uyari';
          if (o.tip) tip = o.tip;
          if ((o.iptal || o.girdi) && YIKICI.test(bs + ' ' + (o.mesaj || ''))) tip = 'sil';
          bel.textContent = bel.textContent.replace(/^[^\wÇĞİÖŞÜçğıöşü]+/, '');
          cerceve(sh, tip, bel);
          ip.dataset.fix = 1;
          ta.dataset.fix = 1;
          ip.className = 'btn b-vz';
          ta.className = 'btn ' + { onay: 'b-ok', sil: 'b-no', hata: 'b-no', uyari: 'b-dk', bilgi: 'b-in' }[tip];
          ip.style.flex = ta.style.flex = '1';
          ip.style.padding = ta.style.padding = '13px';
        };
        uygula();
        setTimeout(uygula, 20);
        return p;
      }
  );
  // Yeni eklenen butonlar, çizimden ÖNCE (mikro görev) sınıflanır: eski renkle bir kare bile görünmez (pırpır etmez)
  new MutationObserver(l => {
    l.forEach(r =>
      r.addedNodes.forEach(n => {
        if (n.nodeType !== 1) return;
        if (n.matches && n.matches('button.btn,a.btn')) butonSinifla(n);
        if (n.querySelectorAll) n.querySelectorAll('button.btn,a.btn').forEach(butonSinifla);
      })
    );
  }).observe(document.body, { childList: true, subtree: true });
  sinifla();
}
