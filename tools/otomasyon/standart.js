// Standart denetimi: arayüz kurallarından ÖLÇÜLEBİLEN olanları tarar (CLAUDE.md "Arayüz standartları").
// Kurallar: ok-boyut (genişletme oku 28px yuvarlak çerçeveli), alt-menu-binme (sayfa sonunda öğe alt menünün altında kalmasın),
//           ay-kisaltma (ay adı kısaltılmaz, TR), harf-buyuk (rozet/hap kelimeleri baş harf büyük; TR/EN), ust-uste (düğme/rozet birbirine binmez).
// Mevcut bulgular standart-taban.json'da; YALNIZCA yeni bulgu başarısızlık sayılır. Taban: --tabani-yaz
// Kullanım: node tools/otomasyon/standart.js [test.html] [--tabani-yaz] [--hizli] [--liste]
const fs = require('fs'); const path = require('path');
const { tarayici, sayfaAc } = require('./ortak');
const { veriKur } = require('./duman');
const TABAN = path.join(__dirname, 'standart-taban.json');

function standartTara([dil, kokSel]) {
  const out = []; const W = innerWidth;
  const ad = e => { const a = e.id ? '#' + e.id : (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''); return e.tagName.toLowerCase() + a; };
  const gorunur = e => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || c.opacity === '0') return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const yok = e => e.closest('#splash,#toast-container,svg,script,style,.sw-komsu,.nv-pt') || (e.closest('#drawer') && !document.getElementById('drawer').classList.contains('open'));
  const nav = document.querySelector('.bottom-nav'); const nr = nav && gorunur(nav) ? nav.getBoundingClientRect() : null;
  const sayfaSonu = (document.scrollingElement.scrollTop + innerHeight) >= document.scrollingElement.scrollHeight - 4;
  const kok = document.querySelector(kokSel); if (!kok) return [];
  const hepsi = [...kok.querySelectorAll('*')].filter(e => !yok(e) && gorunur(e));
  // 1) Genişletme okları: yalnızca ok metni taşıyan küçük kutu → 28px, yuvarlak, çerçeveli
  hepsi.forEach(e => {
    const t = (e.textContent || '').trim();
    if (!/^[›⌄˅▾▸▼▶❯>v]$/.test(t) || e.children.length > 1 || e.closest('.bottom-nav')) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    if (r.width > 40) return;
    if (e.parentElement && e.parentElement !== kok && [...e.parentElement.childNodes].some(n => n !== e && ((n.nodeType === 3 && n.textContent.trim()) || (n.nodeType === 1 && (n.textContent || '').trim())))) return; // yazının yanındaki işaret (ör. 'Dağılımı gör ›'), ok düğmesi değil
    const yuvarlak = parseFloat(cs.borderTopLeftRadius) >= r.width / 2 - 1 || /50%/.test(cs.borderTopLeftRadius);
    const cerceve = parseFloat(cs.borderTopWidth) >= 1 && cs.borderTopStyle !== 'none';
    if (Math.abs(r.width - 28) > 1 || Math.abs(r.height - 28) > 1 || !yuvarlak || !cerceve) out.push('ok-boyut:' + ad(e) + ':' + Math.round(r.width) + 'x' + Math.round(r.height) + (yuvarlak ? '' : ',kare') + (cerceve ? '' : ',cercevesiz'));
  });
  // 2) Alt menü: sayfa en altına kaydırılmışken öğe menünün arkasında kalmasın
  if (nr && sayfaSonu) hepsi.forEach(e => {
    if (e.closest('.bottom-nav,#drawer,.overlay,.topbar') || getComputedStyle(e).position === 'fixed') return;
    if (e.children.length && !/^(BUTTON|A)$/.test(e.tagName)) return;
    const r = e.getBoundingClientRect(); if (!(e.textContent || '').trim() && e.tagName !== 'BUTTON') return;
    const kes = Math.min(r.bottom, nr.bottom) - Math.max(r.top, nr.top);
    if (kes > 3 && r.top < nr.top && r.bottom > nr.top + 3) out.push('alt-menu-binme:' + ad(e) + ':' + (e.textContent || '').trim().slice(0, 18));
  });
  // 3) Ay adı kısaltması (TR)
  if (dil === 'tr') {
    const re = /(?:^|\s)\d{1,2}\s(Oca|Şub|Mar|Nis|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)(?=[\s.,)]|$)/;
    hepsi.forEach(e => { if (e.children.length) return; const t = (e.textContent || ''); const m = re.exec(t); if (m) out.push('ay-kisaltma:' + ad(e) + ':' + t.trim().slice(0, 24)); });
  }
  // 4) Rozet/hap: her kelimenin ilk harfi büyük (Rusça hariç)
  if (dil !== 'ru') hepsi.forEach(e => {
    if (!e.matches('.badge,.bil-hap,.sd-hap,.oc-tip')) return;
    const cs = getComputedStyle(e); if (cs.textTransform === 'capitalize' || cs.textTransform === 'uppercase') return;
    const t = (e.textContent || '').trim(); const kotu = t.split(/\s+/).filter(w => /^[a-zçğıöşü]/.test(w) && !/^(ve|ile|&|of|to)$/.test(w));
    if (kotu.length) out.push('harf-buyuk:' + ad(e) + ':' + t.slice(0, 22));
  });
  // 5) Düğme/rozetler birbirine binmesin
  const kutular = hepsi.filter(e => e.matches('button,.btn,.badge,.bil-hap,.sd-hap,.oc-tip') && !e.closest('.bottom-nav,.topbar') && getComputedStyle(e).position !== 'fixed');
  const rs = kutular.map(e => e.getBoundingClientRect());
  for (let i = 0; i < kutular.length; i++) for (let j = i + 1; j < kutular.length; j++) {
    if (kutular[i].contains(kutular[j]) || kutular[j].contains(kutular[i])) continue;
    const a = rs[i], b = rs[j]; const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w > 4 && h > 4) out.push('ust-uste:' + ad(kutular[i]) + '+' + ad(kutular[j]));
  }
  return [...new Set(out)];
}

async function kos({ dosya = 'test.html', tabaniYaz = false, hizli = false } = {}) {
  const b = await tarayici(); const p = await sayfaAc(b, dosya);
  await p.evaluate(veriKur);
  const sayfalar = await p.evaluate(() => [...document.querySelectorAll('.page')].map(x => x.id.replace('pg-', '')));
  const modaller = await p.evaluate(() => [...document.querySelectorAll('.overlay[id]')].map(x => x.id));
  const turlar = hizli ? [['tr', 'varsayilan']] : [['tr', 'varsayilan'], ['en', 'white']];
  const bulgu = new Set();
  const kaydet = (bag, l) => l.forEach(x => bulgu.add(bag + '|' + x));
  const temizle = () => p.evaluate(() => { document.querySelectorAll('.overlay.open,.overlay.show').forEach(x => x.classList.remove('open', 'show')); try { closeDrawer && closeDrawer(); } catch (e) { } });
  let adim = 0;
  for (const [dil, tema] of turlar) {
    await p.evaluate(([d, t]) => { LANG = d; try { applyLang(); } catch (e) { } try { temaUygula(t); } catch (e) { } try { renderAll(); } catch (e) { } }, [dil, tema]);
    const et = `${dil}/${tema === 'white' ? 'acik' : 'koyu'}`;
    for (const sg of sayfalar) {
      await temizle();
      await p.evaluate(id => { try { showPage(id); } catch (e) { } }, sg); await p.waitForTimeout(60); adim++;
      kaydet(`${et}|sayfa:${sg}`, await p.evaluate(standartTara, [dil, '#pg-' + sg]));
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(40);
      kaydet(`${et}|sayfa:${sg}(sonu)`, await p.evaluate(standartTara, [dil, '#pg-' + sg]));
      await p.evaluate(() => window.scrollTo(0, 0));
    }
    await p.evaluate(() => { try { showPage('anasayfa'); } catch (e) { } });
    for (const m of modaller) {
      await temizle();
      await p.evaluate(id => { try { openModal(id); } catch (e) { } }, m); await p.waitForTimeout(40); adim++;
      kaydet(`${et}|pencere:${m}`, await p.evaluate(standartTara, [dil, '#' + m]));
    }
    await temizle();
  }
  await b.close();
  const yeni = [...bulgu].sort();
  const kural = {}; yeni.forEach(k => { const r = k.split('|')[2].split(':')[0]; kural[r] = (kural[r] || 0) + 1; });
  if (tabaniYaz) { fs.writeFileSync(TABAN, JSON.stringify(yeni).replace(/","/g, '",\n"').replace(/^\[/, '[\n').replace(/\]$/, '\n]\n')); return { adim, hatalar: [], bilgi: [], toplam: yeni.length, kural, yeni }; }
  const taban = new Set(fs.existsSync(TABAN) ? JSON.parse(fs.readFileSync(TABAN, 'utf8')) : []);
  const eklenen = yeni.filter(k => !taban.has(k));
  const hatalar = [];
  if (eklenen.length) { hatalar.push(`  ✗ YENİ standart bulgusu: ${eklenen.length}`); eklenen.slice(0, 15).forEach(k => hatalar.push('      ' + k)); if (eklenen.length > 15) hatalar.push(`      … +${eklenen.length - 15} daha`); }
  return { adim, hatalar, bilgi: [], toplam: yeni.length, taban: taban.size, kural, yeni };
}
module.exports = { kos };
if (require.main === module) {
  const a = process.argv.slice(2);
  kos({ dosya: a.find(x => x.endsWith('.html')) || 'test.html', tabaniYaz: a.includes('--tabani-yaz'), hizli: a.includes('--hizli') }).then(r => {
    console.log(`standart [${r.adim} ekran]: ${r.toplam} bulgu (taban ${r.taban == null ? '-' : r.taban}) kurala göre: ${JSON.stringify(r.kural)}`);
    if (a.includes('--liste')) r.yeni.forEach(k => console.log('  ' + k));
    r.hatalar.forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0);
  });
}
