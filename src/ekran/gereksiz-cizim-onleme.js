export function baslat() {
  /* Pırpır önlemi: veri yenilemesi ekranı her seferinde baştan çiziyordu (30 sn'de bir, her koleksiyon için); ardından yazı sığdırma gibi betikler düğmeleri yeniden ayarlıyor, bu da yanıp sönme gibi görünüyordu.
   .page içindeki, form alanı (input/textarea/select) içermeyen kapsayıcıda yeni içerik bir öncekiyle AYNIysa ve kapsayıcının çocukları değişmediyse yeniden çizilmez (düğmeler yerinde kalır).
   İçerik farklıysa ya da çocuklar başka kodla değiştirildiyse normal çizilir. */
  try {
    var D = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    if (!D || !D.set || !D.get || !D.configurable) return;
    var son = new WeakMap();
    /** @param {HTMLElement} el @param {string} v */
    function uygun(el, v) {
      return typeof v === 'string' && v.length > 40 && el.closest && el.closest('.page');
    }
    Object.defineProperty(Element.prototype, 'innerHTML', {
      configurable: true,
      enumerable: D.enumerable,
      get: D.get,
      set: function (v) {
        var u = uygun(this, v);
        if (u) {
          var r = son.get(this);
          if (
            r &&
            r.v === v &&
            r.f === this.firstChild &&
            r.l === this.lastChild &&
            r.n === this.childNodes.length &&
            !this.querySelector('input,textarea,select')
          )
            return;
        }
        D.set.call(this, v);
        if (u && !this.querySelector('input,textarea,select'))
          son.set(this, { v: v, f: this.firstChild, l: this.lastChild, n: this.childNodes.length });
      }
    });
  } catch (e) {}
}
