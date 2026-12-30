import { asistanBaslat, asistanLoginKontrol } from '../asistan-paneli/panel.js';
import { S } from '../cekirdek/durum.js';
import { _paused } from '../cekirdek/veritabani.js';
import { egitmenBaslat, egitmenLoginKontrol } from '../egitmen-paneli/baglanti.js';
import { AKTİF_TEMA, temaUygula } from '../ekran/tema.js';
import { loginKontrol } from '../giris/yonetici-girisi.js';
import { otOtoDusKontrol } from '../ozel-ders/saat-islemleri.js';
import { portalLoginKontrol, portalOturumBaslat } from '../portal/portal-baglanti.js';
import { startListeners } from './veri-akisi.js';
import { urlYoklamaKontrol } from '../yoklama/qr.js';
import { applyLang } from '../dil/dil-degisimi.js';
import { giderAyarlariniOnbellekleYukle } from '../parametre/gider-verisi.js';
import { waSablonYukle } from '../ortak/whatsapp-sablonu.js';
import { PORTAL_OG_ID } from '../portal/durum.js';

export function baslat() {
  // Görünür yükseklik (iOS adres çubuğu / klavye): 1vh yerine --vh kullanılır
  (function () {
    function vhAyarla() {
      try {
        const h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
        document.documentElement.style.setProperty('--vh', h / 100 + 'px');
      } catch (e) {}
    }
    vhAyarla();
    window.addEventListener('resize', vhAyarla);
    window.addEventListener('orientationchange', vhAyarla);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', vhAyarla);
    }
    // Klavye açılınca odaklanan alan pencerenin içinde görünür kalsın
    document.addEventListener('focusin', e => {
      const el = e.target;
      if (!el || !el.closest || !el.matches || !el.matches('input,select,textarea')) return;
      if (!el.closest('.overlay.open')) return;
      setTimeout(() => {
        try {
          el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } catch (_) {}
      }, 350);
    });
  })();
  // Başlangıç
  applyLang();
  giderAyarlariniOnbellekleYukle();
  waSablonYukle();
  temaUygula(AKTİF_TEMA); // Kayıtlı temayı uygula
  // Oturum denetimi hemen yapılır (giriş ekranı görünüp kaybolmasın); veri ve ekran çizimi ise sayfadaki BÜTÜN betikler
  // yüklendikten sonra başlar: yavaş ağda veri erken gelip aşağıda tanımlı işlevler yokken çizim yapılırsa 'x is not defined' oluyordu
  (function () {
    const hazirOlunca = f => {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f);
      else f();
    };
    if (asistanLoginKontrol()) hazirOlunca(asistanBaslat);
    else if (egitmenLoginKontrol()) hazirOlunca(egitmenBaslat);
    else if (portalLoginKontrol())
      hazirOlunca(portalOturumBaslat); // yalnızca kendi verisini sunucudan alır, sonra portalı açar
    else if (loginKontrol()) {
      document.getElementById('loading').style.display = 'flex';
      document.getElementById('app').style.display = 'none';
      const basla = startListeners;
      hazirOlunca(() => {
        basla();
        urlYoklamaKontrol();
      });
    }
  })();
  // Özel ders saat düşme kontrolünü sayfa görünümünden bağımsız, düzenli aralıklarla da çalıştır
  setInterval(() => {
    if (!PORTAL_OG_ID && !_paused && typeof S !== 'undefined' && S.ozelSeanslar) otOtoDusKontrol();
  }, 20000);
}
