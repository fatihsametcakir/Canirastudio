// Onay Ayarları dokunma testi (Fatih 20 Aralık 15:13: bir onayı değiştirince sonraki dokunuşlar o düğmeye gidiyordu).
// Her satırın düğmesini onay penceresiyle değiştirir; her değişiklikten sonra HER düğmenin ve Kapat'ın ortasına dokunulduğunda
// dokunuşu kendi düğmesinin aldığını (başka düğmenin görünmez dokunma alanı üstünü kapatmadığını) denetler.
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = [];
  try {
    const p = await sayfaAc(b, dosya);
    await p.evaluate(async () => {
      window.onayAyarYetkili = () => true;
      window.db = { collection: () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => ({ kapali: {} }) }), set: async () => {} }) }) };
      yonetimSayfaAc(window.onayAyarAc); await new Promise(r => setTimeout(r, 1500));
    });
    const n = await p.evaluate(() => document.querySelectorAll('.onay-ayar-btn').length);
    if (n < 5) return { hatalar: ['  ✗ Onay Ayarları satırları bulunamadı (' + n + ')'] };
    const denetle = ad => p.evaluate(() => {
      const ov = document.getElementById('veri-kontrol'), li = document.getElementById('onay-ayar-liste'), kötü = [];
      const hedefler = [...ov.querySelectorAll('.onay-ayar-btn')].map(x => ['d:' + x.dataset.k, x]);
      hedefler.push(['kapat', [...ov.querySelectorAll('button')].find(x => x.textContent.trim() === 'Kapat')]);
      hedefler.forEach(([ad, el]) => {
        el.scrollIntoView({ block: 'nearest' });
        const r = el.getBoundingClientRect(); if (r.height < 2 || r.bottom > innerHeight || r.top < 0) return;
        const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (e !== el && !el.contains(e)) kötü.push(ad + ' → ' + ((e && (e.dataset && e.dataset.k || e.textContent || '').trim().slice(0, 14)) || '?'));
      });
      return kötü;
    });
    for (let i = 0; i < Math.min(n, 4); i++) {
      await p.evaluate(i => { const bt = document.querySelectorAll('.onay-ayar-btn')[i]; bt.scrollIntoView({ block: 'center' }); }, i);
      const r = await p.evaluate(i => { const r = document.querySelectorAll('.onay-ayar-btn')[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, i);
      await p.waitForTimeout(1000); // yanlışlıkla dokunma korumasının süresi
      await p.mouse.click(r[0], r[1]); await p.waitForTimeout(300);
      await p.evaluate(() => { const o = [...document.querySelectorAll('button')].find(x => /^(Onayla|Evet)/i.test(x.textContent.trim())); if (o) o.click(); });
      await p.waitForTimeout(600);
      const k = await denetle(i);
      if (k.length) hatalar.push('  ✗ ' + (i + 1) + '. satır değiştirildikten sonra dokunuş başka düğmeye gidiyor: ' + k.slice(0, 4).join(', '));
    }
    await p.evaluate(() => onayAyarTumu(false)); await p.waitForTimeout(300);
    await p.evaluate(() => { const o = [...document.querySelectorAll('button')].find(x => /^(Onayla|Evet)/i.test(x.textContent.trim())); if (o) o.click(); });
    await p.waitForTimeout(600);
    const k2 = await denetle('tumu'); if (k2.length) hatalar.push('  ✗ "Tümünü Kapat" sonrası dokunuş başka düğmeye gidiyor: ' + k2.slice(0, 4).join(', '));
    if (p.hatalar.length) hatalar.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar, ozet: 'satır değişiminden sonra dokunuşlar kendi düğmesine gidiyor' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : 'tamam'); process.exit(r.hatalar.length ? 1 : 0); });
