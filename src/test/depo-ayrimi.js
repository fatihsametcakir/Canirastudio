/* TEST ORTAMI: localStorage/sessionStorage anahtarları 'test_' önekiyle ayrılır (canlı uygulamanın oturumuna dokunmaz) */
(function () {
  var P = 'test_';
  ['localStorage', 'sessionStorage'].forEach(function (n) {
    try {
      var S = window[n];
      if (!S) return;
      var g = S.getItem.bind(S),
        s = S.setItem.bind(S),
        r = S.removeItem.bind(S);
      Object.defineProperty(S, 'getItem', {
        value: function (k) {
          return g(P + k);
        }
      });
      Object.defineProperty(S, 'setItem', {
        value: function (k, v) {
          return s(P + k, v);
        }
      });
      Object.defineProperty(S, 'removeItem', {
        value: function (k) {
          return r(P + k);
        }
      });
    } catch (e) {}
  });
})();
