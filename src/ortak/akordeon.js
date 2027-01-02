// Kartları kapalı/açılır (akordeon) yap — render sonrası çağrılır, açık kalan kartlar yeniden çizimde korunur
export const KART_ACIK = new Set();
const KART_ILK_ACIK = new Set();
/** @param {string} sayfaId */
export function kartAkordeon(sayfaId) {
  const pg = document.getElementById('pg-' + sayfaId);
  if (!pg) return;
  const kartlar = [];
  [...pg.children].forEach(c => {
    if (c.id === 'egitmen-panel-content2' || c.id === 'egitmenler-content' || c.id === 'kayit-admin-content')
      kartlar.push(...c.children);
    else kartlar.push(c);
  });
  kartlar.forEach(k => {
    if (k.tagName !== 'DIV' || k.classList.contains('kart-acc-hazir') || !k.firstElementChild) return;
    const bas = k.firstElementChild;
    const anahtar = sayfaId + '|' + bas.textContent.trim();
    k.classList.add('kart-acc-hazir');
    const govde = document.createElement('div');
    govde.className = 'kart-acc-govde';
    while (bas.nextSibling) govde.appendChild(bas.nextSibling);
    k.appendChild(govde);
    bas.classList.add('kart-acc-baslik');
    try {
      bas.style.setProperty('--kart-renk', getComputedStyle(bas).color);
    } catch (e) {} // ok rengi = kartın başlık rengi
    /** @param {boolean} ac */
    const ayarla = ac => {
      bas.classList.toggle('acik', ac);
      govde.classList.toggle('acik', ac);
    };
    // Eğitmenler sayfasındaki kart ilk gösterimde açık gelir (kullanıcı kapatırsa kapalı kalır)
    if (sayfaId === 'egitmenler' && !KART_ILK_ACIK.has(anahtar)) {
      KART_ILK_ACIK.add(anahtar);
      KART_ACIK.add(anahtar);
    }
    ayarla(KART_ACIK.has(anahtar));
    bas.addEventListener('click', () => {
      const ac = !govde.classList.contains('acik');
      ac ? KART_ACIK.add(anahtar) : KART_ACIK.delete(anahtar);
      ayarla(ac);
    });
  });
}
