// ── HATA GÜNLÜĞÜ: hataları yakalar, bu cihazda saklar (en başta, hiçbir hata kaçmasın) ──
(function () {
  var KEY = 'hataGunlugu',
    MAX = 100;
  function oku() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '[]');
    } catch (e) {
      return [];
    }
  }
  function yaz(l) {
    try {
      localStorage.setItem(KEY, JSON.stringify(l.slice(0, MAX)));
    } catch (e) {}
  }
  window.hataListeOku = oku;
  window.hataListeYaz = yaz;
  window.hataKaydet = function (tur, mesaj, kaynak, yigin) {
    try {
      mesaj = String(mesaj == null ? '' : mesaj).slice(0, 400);
      if (!mesaj || /ResizeObserver loop|^Script error\.?$/.test(mesaj)) return;
      var l = oku(),
        s = l[0];
      kaynak = kaynak || '';
      if (s && s.m === mesaj && s.k === kaynak) {
        s.n = (s.n || 1) + 1;
        s.z = Date.now();
      } else
        l.unshift({
          z: Date.now(),
          tur: tur,
          m: mesaj,
          k: kaynak,
          y: String(yigin || '').slice(0, 700),
          s: typeof PAGE !== 'undefined' ? PAGE : '',
          n: 1
        });
      yaz(l);
      if (window.hataRozetGuncelle) window.hataRozetGuncelle();
      if (window.hataBulutaYaz) window.hataBulutaYaz(l[0]);
    } catch (e) {}
  };
  // Giriş yapmış yöneticilerin cihazlarındaki hatalar ortak 'hata_log' koleksiyonuna da yazılır (oturum başına en çok 40 yazma, aynı hata en fazla dakikada bir güncellenir)
  var BS = {},
    BSN = 0;
  function ozet(x) {
    var h = 5381;
    for (var i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  window.hataBulutaYaz = function (e) {
    try {
      if (!e || !window.db || typeof AUTH === 'undefined' || !AUTH.idToken || !AUTH.email) return;
      if (typeof PORTAL_OG_ID !== 'undefined' && PORTAL_OG_ID) return;
      var uid = yetkiJwtUid(AUTH.idToken);
      if (!uid) return;
      var _g = new Date(e.z),
        gun =
          _g.getFullYear() +
          '-' +
          String(_g.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(_g.getDate()).padStart(2, '0'); // yerel gün (UTC kayması olmasın)
      var id = uid.slice(0, 8) + '_' + gun + '_' + ozet(e.tur + '|' + e.m + '|' + e.k);
      var now = Date.now(),
        son = BS[id];
      if (!son) {
        if (BSN >= 40) return;
        BSN++;
        BS[id] = { t: now };
        var ad = '';
        try {
          ad = localStorage.getItem('kullanici_ad') || '';
        } catch (x) {}
        if (!ad) ad = String(AUTH.email).split('@')[0];
        var ua = navigator.userAgent || '',
          cihaz = /iPhone|iPad|iPod/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : 'Bilgisayar';
        db.collection('hata_log')
          .doc(id)
          .set({
            z: e.z,
            tur: e.tur,
            m: e.m,
            k: e.k || '',
            y: e.y || '',
            s: e.s || '',
            n: e.n || 1,
            uid: uid,
            kullanici: ad.slice(0, 40),
            cihaz: cihaz
          })
          .catch(function () {});
      } else if (now - son.t > 60000) {
        son.t = now;
        db.collection('hata_log')
          .doc(id)
          .update({ n: e.n || 1, z: e.z })
          .catch(function () {});
      }
    } catch (x) {}
  };
  window.addEventListener('error', function (e) {
    if (e.target && e.target !== window) return; // resim/font yükleme hataları gürültü
    var f = (e.filename || '').split('/').pop();
    hataKaydet('Hata', e.message, f ? f + ':' + e.lineno + ':' + e.colno : '', e.error && e.error.stack);
  });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    hataKaydet('Beklenmeyen', (r && r.message) || r, '', r && r.stack);
  });
  var ce = console.error;
  console.error = function () {
    try {
      hataKaydet(
        'Kayıt',
        Array.prototype.map
          .call(arguments, function (a) {
            if (a && a.message) return a.message;
            if (typeof a === 'object') {
              try {
                return JSON.stringify(a);
              } catch (x) {
                return String(a);
              }
            }
            return String(a);
          })
          .join(' '),
        ''
      );
    } catch (x) {}
    return ce.apply(console, arguments);
  };
})();
