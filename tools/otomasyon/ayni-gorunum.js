// İki sayfa BİREBİR aynı mı? Aynı sahte veriyle her sayfa/pencere/portal/panel sekmesini açar; görünen her öğenin yerini, yazısını ve
// hesaplanmış stillerinin TAMAMINI karşılaştırır. Kullanım: node tools/otomasyon/ayni-gorunum.js [eski.html] [yeni.html] [--hizli]
const { tarayici, sayfaAc } = require('./ortak'); const { veriKur } = require('./duman');
function cek() {
  const o = {}, sec = e => { const y = []; for (let x = e; x && x !== document.body; x = x.parentElement) { if (x.id) { y.unshift('#' + x.id); break; } y.unshift(x.tagName.toLowerCase() + ':' + [...x.parentElement.children].filter(k => !/^(SCRIPT|STYLE|LINK)$/.test(k.tagName) && k.id !== 'toast-container').indexOf(x)); } return y.join('>'); };
  const ek = (e, ps) => { const c = getComputedStyle(e, ps); const d = []; for (let i = 0; i < c.length; i++) if (!c[i].startsWith('--')) d.push(c[i] + ':' + c.getPropertyValue(c[i])); return d; };
  document.querySelectorAll('body *').forEach(e => {
    if (/^(SCRIPT|STYLE|LINK|PATH|G|DEFS|STOP|CIRCLE|LINE|RECT|POLYLINE|POLYGON)$/i.test(e.tagName) || e.closest('#splash,#test-rozet,#drawer:not(.open)')) return;
    const r = e.getBoundingClientRect(); if (!r.width && !r.height) return; if (e.checkVisibility && !e.checkVisibility()) return;
    const yazi = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).filter(Boolean).join('|');
    const st = [[r.x, r.y, r.width, r.height].map(x => Math.round(x * 10) / 10).join(), 'yazı:' + yazi, ...ek(e)];
    for (const ps of ['::before', '::after']) if (getComputedStyle(e, ps).content !== 'none') st.push(...ek(e, ps).map(x => ps + x));
    o[sec(e)] = st;
  });
  return o;
}
const cekF = '(' + cek + ')()';
async function gez(b, dosya, hizli, al, bekle = 420) { // bekle: fark çıkınca sonraki turlarda 1400 (dokunma alanı betiği 1,2 sn'ye kadar gecikebilir)
  const p = await sayfaAc(b, dosya, { hizliDenetim: true }); await p.clock.setFixedTime(new Date('2026-12-28T09:00:00Z')).catch(() => {});
  await p.evaluate(() => { _poll = () => {}; }); await p.evaluate(veriKur);
  const sayfalar = await p.evaluate(() => [...document.querySelectorAll('.page')].map(x => x.id.replace('pg-', ''))), modaller = await p.evaluate(() => [...document.querySelectorAll('.overlay[id]')].map(x => x.id).sort());
  const temizle = () => p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(x => x.classList.remove('open')); try { drawerKapat(); } catch (e) { } });
  const cag = f => p.evaluate(k => { try { (0, eval)(k); } catch (e) { return String(e.message); } }, f);
  for (const [dil, tema] of hizli === 'ru' ? [['ru', 'white']] : hizli ? [['tr', 'varsayilan']] : [['tr', 'varsayilan'], ['ru', 'white']]) {
    await cag(`LANG='${dil}';applyLang();temaUygula('${tema}');renderAll()`);
    // Dokunma alanı betiği son değişiklikten 350 ms sonra çalışır: ilk ölçüm ondan sonra alınır, sonra ekran durulana kadar beklenir (art arda iki ölçüm aynı). Portal/panel yeni açılırken o betik 1,2 sn'ye kadar gecikebilir (ilk: 1400)
    const E = async (ad, ilk = bekle) => { let son = '', v; for (let i = 0; i < 14; i++) { await p.waitForTimeout(i ? 180 : ilk); v = await p.evaluate(cekF); const y = JSON.stringify(v); if (y === son) break; son = y; } await al(`${dil}|${ad}`, v); };
    for (const s of sayfalar) { await temizle(); await cag(`showPage('${s}')`); await E('sayfa ' + s); }
    await temizle(); await cag(`openSinifDetay('s1')`); await E('sınıf detayı'); await cag(`goTo('odemeler');ODEME_ACIK.add('s1');renderOdemeler()`); await E('ödemeler açık');
    await cag(`goTo('ozel')`); await E('özel'); await cag(`ozelSekme('takvim')`); await E('özel takvim'); await cag(`openGiderRaporu()`); await E('gider raporu'); await cag(`openSinifDetaylari()`); await E('sınıf detayları'); await cag(`openAylikGelir()`); await E('aylık gelir'); await cag(`openAylikGelirTrend()`); await E('gelir trendi');
    await cag(`goTo('anasayfa');drawerAc()`); await E('menü'); await temizle();
    for (const [ad, f] of [['öğrenci detayı', `openOgDetay('o1')`], ['kayıt işlem', `CUR_SINIF='s1';openKayitIslem('s1','k1')`], ['yeni ödeme', `openOdemeModal('o1','s1')`], ['ödeme geçmişi', `openOdemeDetay('o1','s1')`], ['öğrenci formu', `openOgrenciModal('o1')`], ['sınıf formu', `openSinifModal('s1')`], ['öğrenci geçmişi', `openOgrenciGecmisi('o1')`], ['sınıf geçmişi', `openSinifGecmisi('s1')`], ['ders iptali', `dersIptalAc('s1')`], ['telafi', `telafiAc('s1')`], ['dondurma', `dondurmaAc('o1','s1')`], ['son ödemeler', `openSonOdemelerModal()`], ['veri kontrolü', `veriKontrolAc()`]]) { await cag(f); await E('pencere: ' + ad); await cag(`document.getElementById('veri-kontrol')&&document.getElementById('veri-kontrol').remove()`); await temizle(); }
    await cag(`showPage('anasayfa')`);
    for (const m of modaller) { await temizle(); await cag(`openModal('${m}')`); await E('boş pencere ' + m); }
    await temizle();
    if (await p.evaluate(() => typeof testEgOnizle === 'function')) {
      await cag(`demoOgrenciSec('o1')`); for (const s of ['bilgiler', 'takvim', 'odemeler', 'yoklama', 'not']) { await cag(`portalTab('${s}')`); await E('portal ' + s, 1400); } await cag(`document.getElementById('portal-screen').style.display='none'`);
      await cag(`testEgOnizle()`); for (const s of ['ogrenciler', 'siniflar', 'ozel', 'gelir']) { await cag(`egTab('${s}')`); await E('eğitmen ' + s, 1400); } await cag(`document.getElementById('egitmen-screen').style.display='none'`);
      await cag(`document.getElementById('login-screen').style.display='flex'`); for (const s of ['admin', 'ogrenci', 'egitmen', 'asistan']) { await cag(`loginModeSet('${s}')`); await E('giriş ' + s, 1400); } await cag(`document.getElementById('login-screen').style.display='none'`);
    }
  }
  await p.context().close();
}
// Yazı sığdırma betikleri zamana bağlı olduğundan aynı sayfa bile iki açılışta birkaç öğede farklı ölçülebilir. Bu yüzden fark çıkarsa iki sayfa da
// yeniden gezilir (en çok 4 tur); bir öğe ancak yeni sayfadaki HİÇBİR ölçümü eski sayfadaki hiçbir ölçüme eşit değilse 'farklı' sayılır.
async function kos({ eski = 'kaynak-test.html', yeni = 'test.html', hizli = false } = {}) {
  const b = await tarayici(), A = new Map(), Y = new Map(); let tur = 0, kalan = [], oge = 0, oynak = 0;
  const ekle = M => (k, v) => { const o = M.get(k) || M.set(k, { n: 0, e: {} }).get(k); o.n++; for (const s in v) { const j = v[s].join('\u0001'); (o.e[s] = o.e[s] || new Map()).set(j, v[s]); } for (const s in o.e) if (!v[s]) o.e[s].set('YOK', null); };
  const farklar = () => { const H = []; oge = 0; for (const k of new Set([...A.keys(), ...Y.keys()])) { const a = A.get(k), y = Y.get(k); if (!a || !y) { H.push([k, ['ekran yalnız ' + (a ? 'eskide' : 'yenide')]]); continue; } const f = [];
      for (const s of new Set([...Object.keys(a.e), ...Object.keys(y.e)])) { oge++; const p = a.e[s] || new Map([['YOK', null]]), q = y.e[s] || new Map([['YOK', null]]); if ([...q.keys()].some(x => p.has(x))) continue;
        const x = [...p.values()].pop(), v = [...q.values()].pop(); if (!x || !v) { f.push(s + (x ? ' YOK' : ' FAZLA')); continue; } const d = []; for (let i = 0; i < Math.max(x.length, v.length); i++) if (x[i] !== v[i]) d.push(x[i] + ' → ' + v[i]); f.push(s + ' { ' + d.slice(0, 4).join(' ; ') + ' }'); }
      if (f.length) H.push([k, f]); } return H; };
  try { do { tur++; await gez(b, eski, hizli, ekle(A), tur > 1 ? 1400 : 420); await gez(b, yeni, hizli, ekle(Y), tur > 1 ? 1400 : 420); kalan = farklar(); if (tur === 1) oynak = kalan.length; } while (kalan.length && tur < 4); } finally { await b.close(); }
  return { hatalar: kalan.map(([k, f]) => `  ✗ ${k}: ${f.length} öğe farklı\n      ` + f.slice(0, 4).join('\n      ').slice(0, 900)), ozet: `${A.size} ekran, ${oge} öğe karşılaştırıldı (${tur} tur${tur > 1 ? `; ilk turda ${oynak} ekranda zamana bağlı oynama` : ''})` };
}
module.exports = { kos };
if (require.main === module) { const a = process.argv.slice(2), h = a.filter(x => x.endsWith('.html')); kos({ eski: h[0], yeni: h[1], hizli: a.includes('--ru') ? 'ru' : a.includes('--hizli') }).then(r => { console.log(r.hatalar.length ? r.hatalar.length + ' ekran farklı\n' + r.hatalar.slice(0, 14).join('\n') : 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); }); }
