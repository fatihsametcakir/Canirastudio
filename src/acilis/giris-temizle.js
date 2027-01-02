// Giriş alanlarına tek dokunuşla temizleme (X) düğmesi
(function () {
  const alanlar = [
    ['login-email', 0],
    ['login-sifre', 1],
    ['login-tel', 0],
    ['login-og-sifre', 1],
    ['login-eg-tel', 0],
    ['login-eg-sifre', 1],
    ['login-as-kullanici', 0],
    ['login-as-sifre', 1]
  ];
  const yenile = [];
  alanlar.forEach(([id, sifre]) => {
    const inp = document.getElementById(id);
    if (!inp) return;
    let kap = inp.parentElement;
    if (!sifre) {
      kap = document.createElement('div');
      kap.style.position = 'relative';
      inp.parentElement.insertBefore(kap, inp);
      kap.appendChild(inp);
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'login-x';
    b.setAttribute('aria-label', 'Temizle');
    b.textContent = '×';
    if (sifre) b.style.right = '44px';
    inp.style.paddingRight = sifre ? '76px' : '40px';
    kap.appendChild(b);
    const g = () => b.classList.toggle('gor', !!inp.value);
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => {
      inp.value = '';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      g();
      inp.focus();
    });
    ['input', 'change', 'focus', 'keyup'].forEach(ev => inp.addEventListener(ev, g));
    yenile.push(g);
  });
  // tarayıcı otomatik doldurması olay üretmeyebilir
  [300, 1200, 2500].forEach(t => setTimeout(() => yenile.forEach(f => f()), t));
})();
