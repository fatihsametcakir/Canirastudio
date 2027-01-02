// Biten pakette saat düş/ekle ve düzenleme yok; iptal mesajı devam eden / biten diye ayrılır (Fatih 29 Aralık 16:00). 360px, TR/EN/RU
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = [], e = JSON.stringify; let n = 0; const es = (a, c, m) => { n++; if (e(a) !== e(c)) H.push(`  ✗ ${m}\n      beklenen ${e(c)}\n      gelen    ${e(a)}`); };
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['en', 'white'], ['ru', 'varsayilan']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-29');
      await p.evaluate(([d, t]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t); window.alert = m => { throw Error(m); };
        const pk = (id, top, yap) => ({ id, ogrenciId: 'a', toplamSaat: top, yapilanSaat: yap, tutar: 5000, tarih: '2026-12-01', yontem: 'nakit', not: '', egitmenIds: ['e'], olusturma: 1, aktif: yap < top, odemeler: [{ id: id + 'x', tarih: '2026-12-01', tutar: 4000, yontem: 'nakit' }] });
        S.ogrenciler = [{ id: 'a', ad: 'Ferda', soyad: '', durum: 'aktif', cinsiyet: 'k' }]; S.egitmenler = [{ id: 'e', ad: 'Can Yiğit', basEgitmen: true }]; S.siniflar = []; S.odemeler = []; S.tatiller = []; S.ozelSeanslar = [];
        S.ozelPaketler = [pk('dev', 5, 4), pk('yeni', 5, 0), pk('bit', 2, 2)]; window.Y = [];
        db.collection = c => ({ add: async v => { Y.push(c); return { id: 'y' }; }, doc: id => ({ get: async () => ({ exists: c !== 'ozelSeanslar' || S.ozelSeanslar.some(x => x.id === id), data: () => ({ ...S.ozelPaketler.find(x => x.id === id) }) }), update: async v => { Y.push(id); Object.assign(S.ozelPaketler.find(x => x.id === id) || {}, v); } }) }); db.atomik = async ops => ops.map(o => { if (o.add) { Y.push(o.col); return o.id || 'y'; } Y.push(o.id); Object.assign(S[o.col].find(x => x.id === o.id) || {}, o.update); return o.id; });
        window.__bld = []; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(a => window.__bld.push(a.textContent.replace(/^[^\p{L}]+/u, '').trim())))).observe(document.getElementById('toast-container'), { childList: true }); // çıkan her bildirim: yavaş bilgisayarda okunmadan silinebilir
        goTo('ozel'); ozelSekme('ogrenciler'); toggleOzelOgAcik('a'); ['dev', 'yeni', 'bit'].forEach(togglePaketAcik);
      }, [dil, tema]); await p.waitForTimeout(700);
      const DEG = { tr: 'Biten pakette saat ve bilgiler değiştirilemez.', en: 'A finished package cannot be changed.', ru: 'Завершённый пакет изменить нельзя.' }[dil];
      const DEV = { tr: 'Devam eden paket iptal edilemez.', en: 'A package in progress cannot be cancelled.', ru: 'Начатый пакет отменить нельзя.' }[dil], BIT = { tr: 'Biten paket iptal edilemez.', en: 'A finished package cannot be cancelled.', ru: 'Завершённый пакет отменить нельзя.' }[dil];
      // Gerçek düğmeye basılır: [bildirim, açılan pencere]
      const bas = async (pid, f) => { const s = `.pk-btn[onclick*="${f}("][onclick*="'${pid}'"]`; await p.evaluate(s => { window.__bld = []; document.getElementById('toast-container')?.replaceChildren(); document.querySelectorAll('.overlay.open').forEach(x => closeModal(x.id)); const x = document.querySelector(s); if (x.disabled) throw Error('kapalı düğme'); x.scrollIntoView({ block: 'center' }); }, s); await p.waitForTimeout(350); await p.locator(s).click(); await p.waitForFunction(() => document.querySelector('.overlay.open') || window.__bld.length, null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(450); const r = await p.evaluate(() => [window.__bld.join(' | '), document.querySelector('.overlay.open')?.id || '']); return r; };
      es(await bas('bit', 'openOzelSaatModal'), [DEG, ''], dil + ' biten saat'); if (resim) await p.screenshot({ path: `${resim}_${dil}.png` });
      es(await bas('bit', 'openOzelPaketModal'), [DEG, ''], dil + ' biten düzenle'); es(await bas('bit', 'silOzelPaket'), [BIT, ''], dil + ' biten iptal'); es(await bas('dev', 'silOzelPaket'), [DEV, ''], dil + ' devam eden iptal');
      // Açık kalanlar: biten pakette ödeme; devam edende saat ve düzenleme; başlamamışta iptal nedeni sorulur
      es(await bas('bit', 'openOzelOdemeModal'), ['', 'm-ozel-odeme'], dil + ' biten ödemeler'); es(await bas('dev', 'openOzelSaatModal'), ['', 'm-ozel-saat'], dil + ' devam saat'); es(await bas('dev', 'openOzelPaketModal'), ['', 'm-ozel-paket'], dil + ' devam düzenle');
      es((await bas('yeni', 'silOzelPaket'))[0], '', dil + ' başlamamış iptal'); 
      // Son saat düşülünce pencere kapanır, uyarı çıkmaz; form açıkken biten paket kaydedilmez
      es(await p.evaluate(async () => {
        const bek = ms => new Promise(r => setTimeout(r, ms)), T = () => document.getElementById('toast-container')?.innerText.trim() || ''; document.querySelectorAll('.overlay.open').forEach(x => closeModal(x.id)); document.getElementById('toast-container')?.replaceChildren(); await bek(300); Y.length = 0;
        openOzelPaketModal('a', 'dev'); await bek(100); const f = S.ozelPaketler.find(x => x.id === 'dev'); f.yapilanSaat = 5; await saveOzelPaket(); const y = Y.length; f.yapilanSaat = 4; closeModal('m-ozel-paket'); document.getElementById('toast-container')?.replaceChildren(); await bek(300);
        openOzelSaatModal('dev'); OS_VAL = -1; await osUygula(); await bek(800); return [y, f.yapilanSaat, document.getElementById('m-ozel-saat').classList.contains('open'), T()];
      }), [0, 5, false, ''], dil + ' son saat');
      H.push(...p.hatalar.map(x => `  ✗ ${dil} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
