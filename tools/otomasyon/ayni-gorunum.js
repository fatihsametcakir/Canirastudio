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
async function gez(b, dosya, hizli, al) {
  const p = await sayfaAc(b, dosya); await p.clock.setFixedTime(new Date('2026-12-28T09:00:00Z')).catch(() => {});
  await p.evaluate(() => { _poll = () => {}; }); await p.evaluate(veriKur);
  const sayfalar = await p.evaluate(() => [...document.querySelectorAll('.page')].map(x => x.id.replace('pg-', ''))), modaller = await p.evaluate(() => [...document.querySelectorAll('.overlay[id]')].map(x => x.id).sort());
  const temizle = () => p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(x => x.classList.remove('open')); try { drawerKapat(); } catch (e) { } });
  const cag = f => p.evaluate(k => { try { (0, eval)(k); } catch (e) { return String(e.message); } }, f);
  for (const [dil, tema] of hizli === 'ru' ? [['ru', 'white']] : hizli ? [['tr', 'varsayilan']] : [['tr', 'varsayilan'], ['ru', 'white']]) {
    await cag(`LANG='${dil}';applyLang();temaUygula('${tema}');renderAll()`);
    // Yazı sığdırma / dokunma alanı betikleri gecikmeli çalışır: ekran durulana kadar beklenir (art arda iki ölçüm aynı)
    const E = async ad => { let son = '', v; for (let i = 0; i < 14; i++) { await p.waitForTimeout(i ? 180 : 120); v = await p.evaluate(cekF); const y = JSON.stringify(v); if (y === son) break; son = y; } await al(`${dil}|${ad}`, v); };
    for (const s of sayfalar) { await temizle(); await cag(`showPage('${s}')`); await E('sayfa ' + s); }
    await temizle(); await cag(`openSinifDetay('s1')`); await E('sınıf detayı'); await cag(`goTo('odemeler');ODEME_ACIK.add('s1');renderOdemeler()`); await E('ödemeler açık');
    await cag(`goTo('ozel')`); await E('özel'); await cag(`ozelSekme('takvim')`); await E('özel takvim'); await cag(`openGiderRaporu()`); await E('gider raporu'); await cag(`openSinifDetaylari()`); await E('sınıf detayları'); await cag(`openAylikGelir()`); await E('aylık gelir'); await cag(`openAylikGelirTrend()`); await E('gelir trendi');
    await cag(`goTo('anasayfa');drawerAc()`); await E('menü'); await temizle();
    for (const [ad, f] of [['öğrenci detayı', `openOgDetay('o1')`], ['kayıt işlem', `CUR_SINIF='s1';openKayitIslem('s1','k1')`], ['yeni ödeme', `openOdemeModal('o1','s1')`], ['ödeme geçmişi', `openOdemeDetay('o1','s1')`], ['öğrenci formu', `openOgrenciModal('o1')`], ['sınıf formu', `openSinifModal('s1')`], ['öğrenci geçmişi', `openOgrenciGecmisi('o1')`], ['sınıf geçmişi', `openSinifGecmisi('s1')`], ['ders iptali', `dersIptalAc('s1')`], ['telafi', `telafiAc('s1')`], ['dondurma', `dondurmaAc('o1','s1')`], ['son ödemeler', `openSonOdemelerModal()`], ['veri kontrolü', `veriKontrolAc()`]]) { await cag(f); await E('pencere: ' + ad); await cag(`document.getElementById('veri-kontrol')&&document.getElementById('veri-kontrol').remove()`); await temizle(); }
    await cag(`showPage('anasayfa')`);
    for (const m of modaller) { await temizle(); await cag(`openModal('${m}')`); await E('boş pencere ' + m); }
    await temizle();
    if (await p.evaluate(() => typeof testEgOnizle === 'function')) {
      await cag(`demoOgrenciSec('o1')`); for (const s of ['bilgiler', 'takvim', 'odemeler', 'yoklama', 'not']) { await cag(`portalTab('${s}')`); await E('portal ' + s); } await cag(`document.getElementById('portal-screen').style.display='none'`);
      await cag(`testEgOnizle()`); for (const s of ['ogrenciler', 'siniflar', 'ozel', 'gelir']) { await cag(`egTab('${s}')`); await E('eğitmen ' + s); } await cag(`document.getElementById('egitmen-screen').style.display='none'`);
      await cag(`document.getElementById('login-screen').style.display='flex'`); for (const s of ['admin', 'ogrenci', 'egitmen', 'asistan']) { await cag(`loginModeSet('${s}')`); await E('giriş ' + s); } await cag(`document.getElementById('login-screen').style.display='none'`);
    }
  }
  await p.context().close();
}
async function kos({ eski = 'test.html', yeni = 'test2.html', hizli = false } = {}) {
  const b = await tarayici(), A = new Map(), H = []; let ekran = 0, oge = 0;
  try {
    await gez(b, eski, hizli, (k, v) => { A.set(k, v); });
    await gez(b, yeni, hizli, (k, v) => {
      ekran++; const a = A.get(k); if (!a) return H.push('  ✗ yalnız yenide: ' + k); const f = [];
      for (const s of new Set([...Object.keys(a), ...Object.keys(v)])) { oge++; const x = a[s], y = v[s]; if (!x || !y) { f.push(s + (x ? ' YOK' : ' FAZLA')); continue; } if (x.join() !== y.join()) { const d = []; for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) d.push(`${x[i]} → ${(y[i] || '').replace(/^[^:]*:/, '')}`); f.push(s + ' { ' + d.slice(0, 4).join(' ; ') + (d.length > 4 ? ` … +${d.length - 4}` : '') + ' }'); } }
      if (f.length) H.push(`  ✗ ${k}: ${f.length} öğe farklı\n      ` + f.slice(0, 4).join('\n      ').slice(0, 900)); A.delete(k);
    });
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${ekran} ekran, ${oge} öğe birebir karşılaştırıldı` };
}
module.exports = { kos };
if (require.main === module) { const a = process.argv.slice(2), h = a.filter(x => x.endsWith('.html')); kos({ eski: h[0], yeni: h[1], hizli: a.includes('--ru') ? 'ru' : a.includes('--hizli') }).then(r => { console.log(r.hatalar.length ? r.hatalar.length + ' ekran farklı\n' + r.hatalar.slice(0, 14).join('\n') : 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); }); }
