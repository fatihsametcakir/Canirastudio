// ── ANDROID GERİ TUŞU YÖNETİMİ (en başta, en erken kaydolması için) ──
// Geri tuşuna basılınca:
//   1) Açık bir popup/modal varsa onu kapatır (uygulamadan çıkmaz)
//   2) Hamburger menü açıksa onu kapatır (uygulamadan çıkmaz)
//   3) Gelir/Gider rapor sayfasındaysak Gelir/Gider kartlarına döner;
//      diğer sayfalarda Ana Sayfa'ya döner (uygulamadan çıkmaz)
//   4) Ana Sayfa'dayken ve hiçbir şey açık değilken: hiç müdahale edilmez,
//      doğal davranışa bırakılır — yani direkt kapanır. Bu bilerek böyle:
//      uzun uğraşlar sonucunda "çıkmadan önce sor" kısmı güvenilir şekilde
//      çalıştırılamadı, kullanıcı isteğiyle bu davranış kaldırıldı.
//
// GEÇMİŞ TAMPONU (Android Chrome "geçmiş müdahalesi" yüzünden): kullanıcı dokunuşu olmadan eklenen geçmiş
// girdilerini Chrome geri tuşunda ATLAR. Eskiden geri tuşundan sonra (dokunuş yokken) yeni girdi eklendiği için
// ard arda ikinci geri (ör. açılır liste kapandıktan sonra) uygulamayı kapatıyordu. Artık:
//   - Girdi YALNIZCA dokunuştan hemen sonra eklenir (her dokunuşta en çok 1, en fazla GERI_DERINLIK kadar).
//   - Geri tuşu girdi eklemez; bir katman kapatır, tampondaki bir girdiyi tüketir.
//   - Ana Sayfa'da hiçbir şey açık değilken tampon boşaltılır (geri tuşu doğrudan çıkar).
const GERI_DERINLIK = 5;
let GERI_PROG_ZAMAN = 0;
function geriDerinlik() {
  const st = history.state;
  return st && st.app && typeof st.d === 'number' ? st.d : 0;
}
function geriBosta() {
  // Ana Sayfa'da ve hiçbir şey açık değil mi?
  if (typeof PAGE === 'undefined') return true;
  if (document.getElementById('og-kart-bilgi') || document.getElementById('veri-kontrol')) return false;
  if (document.querySelector('.overlay.open')) return false;
  const dr = document.getElementById('drawer');
  if (dr && dr.classList.contains('open')) return false;
  if (typeof VS_LISTE !== 'undefined' && VS_LISTE) return false;
  if (window.CB_ACIK) return false;
  return PAGE === 'anasayfa';
}
function geriTamponBosalt() {
  // programla geri git (dokunuş gerekmez); bu geçiş geri tuşu sayılmaz
  const d = geriDerinlik();
  if (d > 0) {
    GERI_PROG_ZAMAN = Date.now();
    try {
      history.go(-d);
    } catch (e) {}
  }
}
function geriDokunusSonrasi() {
  if (geriDokunusSonrasi.kullanildi) return;
  if (geriBosta()) {
    geriTamponBosalt();
    return;
  }
  const d = geriDerinlik();
  if (d < GERI_DERINLIK) {
    try {
      history.pushState({ app: true, d: d + 1 }, '', location.href);
      geriDokunusSonrasi.kullanildi = true;
    } catch (e) {}
  }
}
// Eski adı korunur: geri tuşu işlendikten sonra çağrılır, artık girdi EKLEMEZ (dokunuşsuz ekleme atlanır);
// Ana Sayfa'ya dönüldüyse tamponu boşaltır ki bir sonraki geri uygulamadan çıksın.
function geriTusuTamponDoldur() {
  setTimeout(function () {
    if (geriBosta()) geriTamponBosalt();
  }, 0);
}
try {
  if (!(history.state && history.state.app)) history.replaceState({ app: true, d: 0 }, '', location.href);
} catch (e) {}
let _geriSonDokunus = 0;
function geriDokunus(e) {
  if (e && e.isTrusted === false) return; // kodla tetiklenen tıklama dokunuş değildir
  const n = Date.now();
  if (n - _geriSonDokunus < 600) return;
  _geriSonDokunus = n;
  geriDokunusSonrasi.kullanildi = false;
  [0, 400, 1200].forEach(function (ms) {
    setTimeout(geriDokunusSonrasi, ms);
  });
}
window.addEventListener('click', geriDokunus, true);
window.addEventListener('touchend', geriDokunus, { capture: true, passive: true }); // click'i engelleyen öğeler için

if ('navigation' in window) {
  navigation.addEventListener('navigate', function (e) {
    if (e.navigationType !== 'traverse') return;
    if (!e.userInitiated && Date.now() - GERI_PROG_ZAMAN < 1500) return; // programla boşaltma, geri tuşu değil
    if (typeof closeModal !== 'function' || typeof PAGE === 'undefined') return;
    if (window.CB_ACIK && typeof cbKapat === 'function') {
      e.intercept({
        handler: function () {
          cbKapat();
          geriTusuTamponDoldur(1);
          return Promise.resolve();
        }
      });
      return;
    } // açık açılır liste
    const acikModal = document.querySelector('.overlay.open');
    const drawer = document.getElementById('drawer');
    const drawerAcik = drawer && drawer.classList.contains('open');
    const ogPop = document.getElementById('og-kart-bilgi') || document.getElementById('veri-kontrol');
    const vsAcik = typeof VS_LISTE !== 'undefined' && VS_LISTE;
    const mudahaleGerekli = vsAcik || ogPop || acikModal || drawerAcik || PAGE !== 'anasayfa';
    if (!mudahaleGerekli) return; // Ana Sayfa'da, hiçbir şey açık değil — doğal davranış: kapanır
    e.intercept({
      handler: function () {
        if (vsAcik) {
          VS_LISTE = '';
          renderVideolar();
        } else if (ogPop) ogPop.remove();
        else if (acikModal) closeModal(acikModal.id);
        else if (drawerAcik) drawerKapat(true);
        else if (_SAYFA_DRAWER)
          goBack(); // menüden açılan sayfa → menüye dön
        else if (PAGE === 'sinif-detay')
          goBack(); // sınıf detayı → Sınıflar
        else if (PAGE === 'bildirimler')
          goBack(); // çan sayfası → önceki ekran
        else if (typeof RAPOR_SAYFA_ID_LISTESI !== 'undefined' && RAPOR_SAYFA_ID_LISTESI.includes(PAGE))
          goBack(); // rapor sayfası → Gelir/Gider kartlarına dön
        else if (PAGE !== 'anasayfa') goTo('anasayfa', document.querySelector('.nav-item'));
        geriTusuTamponDoldur(1);
        return Promise.resolve();
      }
    });
  });
} else {
  // Eski tarayıcılar için yedek yöntem
  let _sonPopstateZamani = 0;
  window.addEventListener('popstate', function () {
    const simdi = Date.now();
    if (simdi - _sonPopstateZamani < 80) return;
    _sonPopstateZamani = simdi;
    if (simdi - GERI_PROG_ZAMAN < 1500) return; // programla boşaltma, geri tuşu değil
    if (window.CB_ACIK && typeof cbKapat === 'function') {
      cbKapat();
      geriTusuTamponDoldur(1);
      return;
    }
    if (typeof closeModal !== 'function' || typeof PAGE === 'undefined') return;
    const ogPop = document.getElementById('og-kart-bilgi') || document.getElementById('veri-kontrol');
    if (typeof VS_LISTE !== 'undefined' && VS_LISTE) {
      VS_LISTE = '';
      renderVideolar();
      geriTusuTamponDoldur(1);
      return;
    }
    if (ogPop) {
      ogPop.remove();
      geriTusuTamponDoldur(1);
      return;
    }
    const acikModal = document.querySelector('.overlay.open');
    if (acikModal) {
      closeModal(acikModal.id);
      geriTusuTamponDoldur(1);
      return;
    }
    const drawer = document.getElementById('drawer');
    if (drawer && drawer.classList.contains('open')) {
      drawerKapat(true);
      geriTusuTamponDoldur(1);
      return;
    }
    if (_SAYFA_DRAWER) {
      goBack();
      geriTusuTamponDoldur(1);
      return;
    }
    if (PAGE === 'sinif-detay') {
      goBack();
      geriTusuTamponDoldur(1);
      return;
    }
    if (PAGE === 'bildirimler') {
      goBack();
      geriTusuTamponDoldur(1);
      return;
    }
    if (typeof RAPOR_SAYFA_ID_LISTESI !== 'undefined' && RAPOR_SAYFA_ID_LISTESI.includes(PAGE)) {
      goBack();
      geriTusuTamponDoldur(1);
      return;
    }
    if (PAGE !== 'anasayfa') {
      goTo('anasayfa', document.querySelector('.nav-item'));
      geriTusuTamponDoldur(1);
      return;
    }
    // Ana Sayfa'da, hiçbir şey açık değil — hiç müdahale etme, doğal kapanış
  });
}
