// Duman testi: sahte veriyle her sayfa ve pencere TR/EN/RU × koyu/açık temada açılır (390px).
// Denetler: sayfa hatası (JS istisnası) 0, ekran dışına taşan öğe yok, kutusundan taşan (kırpılan) yazı yok.
// Bilinen/kabul edilmiş bulgular duman-taban.json'dadır; YALNIZCA yeni bulgu başarısızlık sayılır.
// Kullanım: node tools/otomasyon/duman.js [test.html] [--tabani-yaz] [--hizli]
const fs = require('fs'); const path = require('path');
const { tarayici, sayfaAc } = require('./ortak');
const TABAN = path.join(__dirname, 'duman-taban.json');

function veriKur() {
  const gun = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  S.egitmenler = [{ id: 'e1', ad: 'Alfa Baş', bas: true, basEgitmen: true, durum: 'aktif', yuzde: 100, ozelYuzde: 100, ozelPayPct: 100, tel: '5550000001' }, { id: 'e2', ad: 'Beta Asistan', durum: 'aktif', yuzde: 30, ozelYuzde: 50, ozelPayPct: 50, tel: '5550000002' }];
  S.siniflar = [
    { id: 's1', ad: 'Sınıf A', gun: 'Çarşamba', saat: '20:00', egitmenId: 'e1', egitmenId2: 'e2', durum: 'aktif', ucret: 2000, kira: 5000, acilis: gun(-90), donemBas: gun(-90), kapasite: 20, tarih: gun(-90) },
    { id: 's2', ad: 'Sınıf B', gun: 'Perşembe', saat: '19:00', egitmenId: 'e1', durum: 'aktif', ucret: 2000, acilis: gun(-60), donemBas: gun(-60), kapasite: 20, tarih: gun(-60) },
    { id: 's3', ad: 'Eski Sınıf', gun: 'Cumartesi', saat: '14:00', egitmenId: 'e1', durum: 'pasif', ucret: 2000, acilis: gun(-200), kapasite: 20 }];
  S.ogrenciler = []; for (let i = 1; i <= 8; i++) S.ogrenciler.push({ id: 'o' + i, ad: 'Öğrenci' + i, soyad: 'Test', tel: '55500000' + (10 + i), sinifIds: i < 6 ? ['s1'] : ['s2'], sinifId: i < 6 ? 's1' : 's2', durum: i == 7 ? 'pasif' : 'aktif', kayit: gun(-80), olusturma: i, cinsiyet: i % 2 ? 'k' : 'e' });
  S.ogrenciler.push({ id: 'o9', ad: 'Özel', soyad: 'Ders', tel: '5559999999', ozelDers: true, durum: 'aktif' });
  S.siniflar[0].kayitlar = S.ogrenciler.slice(0, 5).map((o, i) => ({ id: 'k' + i, ogrenciId: o.id, tip: 'paket', hak: i - 1, tarih: gun(-80), bitisTarih: gun(i * 3 - 2) }));
  S.siniflar[1].kayitlar = S.ogrenciler.slice(5, 8).map((o, i) => ({ id: 'q' + i, ogrenciId: o.id, tip: 'tek', hak: 2, tarih: gun(-40), bitisTarih: gun(10) }));
  S.odemeler = S.ogrenciler.slice(0, 6).map((o, i) => ({ id: 'd' + i, ogrenciId: o.id, sinifId: 's1', tutar: 2000, tarih: gun(-i * 10), aylar: ['d' + i], olusturma: i, yontem: i % 2 ? 'nakit' : 'havale', odTip: 'aylik', tip: 'grup', zincirDevam: true }));
  S.ozelPaketler = [{ id: 'p1', ogrenciId: 'o9', toplamSaat: 4, yapilanSaat: 1, tutar: 8000, odemeler: [{ id: 'x', tutar: 4000, tarih: gun(-3) }], tarih: gun(-3), olusturma: 1, egitmenId: 'e1', egitmenIds: ['e1'], aktif: true }];
  S.ozelSeanslar = [{ id: 'z1', paketId: 'p1', ogrenciId: 'o9', tarih: gun(1), saat: '18:00', sure: 1, egitmenId: 'e1', studyo: 1 }];
  S.videoSiniflar = [{ id: 'v1', ad: 'Video Sınıfı', playlistId: 'PLx1' }];
  S.tatiller = [{ id: 't1', baslangic: gun(5), bitis: gun(7), tarih: gun(5), ad: 'Tatil' }];
  try { renderAll(); } catch (e) { }
}

// Sayfa içinde: taşma bulgularını toplar
function tasmaTara() {
  const W = innerWidth; const out = [];
  const gorunur = e => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || c.opacity === '0') return false; } const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const kaydirmaIcinde = e => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if ((o === 'auto' || o === 'scroll') && x.scrollWidth > x.clientWidth + 1) return true; } return false; };
  const ad = e => { const a = e.id ? '#' + e.id : (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''); return e.tagName.toLowerCase() + a; };
  if (document.documentElement.scrollWidth > W + 1) out.push('sayfa-yatay-kayiyor:' + document.documentElement.scrollWidth);
  document.querySelectorAll('body *').forEach(e => {
    if (/^(SCRIPT|STYLE|SVG|PATH|CANVAS|NOSCRIPT)$/i.test(e.tagName) || e.closest('svg') || e.closest('#splash,#toast-container')) return;
    if (e.closest('#drawer') && !document.getElementById('drawer').classList.contains('open')) return; // kapalı hamburger menü ekran dışında durur (tasarım gereği)
    if (!gorunur(e)) return;
    const r = e.getBoundingClientRect();
    if ((r.right > W + 1 || r.left < -1) && !kaydirmaIcinde(e) && !e.closest('.sw-komsu,.nv-pt')) {
      const fix = getComputedStyle(e).position === 'fixed';
      if (!fix || r.width < W * 3) out.push('ekran-disi:' + ad(e));
    }
    // yazı kutusundan taşıyor (kırpılıyor): tek satırlık kısa etiketler
    const cs = getComputedStyle(e);
    if (e.children.length === 0 && (e.textContent || '').trim().length && e.scrollWidth > e.clientWidth + 2 && cs.textOverflow !== 'ellipsis' && (cs.overflowX === 'hidden' || cs.overflowX === 'clip') && !kaydirmaIcinde(e)) out.push('yazi-kirpiliyor:' + ad(e) + ':' + (e.textContent || '').trim().slice(0, 24));
  });
  return [...new Set(out)];
}

async function kos({ dosya = 'test.html', tabaniYaz = false, hizli = false } = {}) {
  const b = await tarayici(); const p = await sayfaAc(b, dosya);
  await p.evaluate(veriKur);
  const sayfalar = await p.evaluate(() => [...document.querySelectorAll('.page')].map(x => x.id.replace('pg-', '')));
  const modaller = await p.evaluate(() => [...document.querySelectorAll('.overlay[id]')].map(x => x.id));
  const dillar = hizli ? ['tr'] : ['tr', 'en', 'ru']; const temalar = hizli ? ['varsayilan'] : ['varsayilan', 'white'];
  const bulgu = new Map(); let adim = 0;
  const kaydet = (bag, liste) => liste.forEach(x => { const k = bag + '|' + x; if (!bulgu.has(k)) bulgu.set(k, 1); });
  const temizle = () => p.evaluate(() => { document.querySelectorAll('.overlay.open,.overlay.show').forEach(x => x.classList.remove('open', 'show')); try { closeDrawer && closeDrawer(); } catch (e) { } });
  for (const tema of temalar) for (const dil of dillar) {
    await p.evaluate(([d, t]) => { LANG = d; try { applyLang(); } catch (e) { } try { temaUygula(t); } catch (e) { } try { renderAll(); } catch (e) { } }, [dil, tema]);
    const etiket = `${dil}/${tema === 'white' ? 'acik' : 'koyu'}`;
    for (const sg of sayfalar) {
      await temizle();
      const hata = await p.evaluate(id => { try { showPage(id); return ''; } catch (e) { return String(e.message).slice(0, 80); } }, sg);
      if (hata) kaydet(`${etiket}|sayfa:${sg}`, ['acilamadi:' + hata]);
      await p.waitForTimeout(60); adim++;
      kaydet(`${etiket}|sayfa:${sg}`, await p.evaluate(tasmaTara));
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(30);
      kaydet(`${etiket}|sayfa:${sg}(sayfa-sonu)`, await p.evaluate(tasmaTara));
      await p.evaluate(() => window.scrollTo(0, 0));
    }
    await p.evaluate(() => { try { showPage('anasayfa'); } catch (e) { } });
    for (const m of modaller) {
      await temizle();
      const hata = await p.evaluate(id => { try { openModal(id); return ''; } catch (e) { return String(e.message).slice(0, 80); } }, m);
      if (hata) kaydet(`${etiket}|pencere:${m}`, ['acilamadi:' + hata]);
      await p.waitForTimeout(40); adim++;
      kaydet(`${etiket}|pencere:${m}`, await p.evaluate(tasmaTara));
    }
    await temizle();
  }
  // Öğrenci portalı ve eğitmen paneli (yalnızca test'teki önizleme işlevleriyle; canlıda sunucu girişi gerekir)
  const onizleme = await p.evaluate(() => typeof demoOgrenciSec === 'function' && typeof testEgOnizle === 'function');
  if (onizleme) for (const dil of dillar) {
    await p.evaluate(d => { LANG = d; try { applyLang(); } catch (e) { } }, dil);
    for (const [mod, sekmeler] of [['portal', ['bilgiler', 'takvim', 'odemeler', 'yoklama', 'not']], ['eg', ['ogrenciler', 'siniflar', 'ozel', 'gelir']]]) {
      await p.evaluate(m => { try { if (m === 'portal') demoOgrenciSec('o1'); else testEgOnizle(); } catch (e) { } }, mod);
      for (const sk of sekmeler) {
        await p.evaluate(([m, t]) => { try { m === 'portal' ? portalTab(t) : egTab(t); } catch (e) { } }, [mod, sk]);
        await p.waitForTimeout(150); adim++;
        kaydet(`${dil}|${mod}:${sk}`, await p.evaluate(tasmaTara));
      }
    }
  }
  const sayfaHatalari = [...new Set(p.hatalar)];
  await b.close();
  const yeni = [...bulgu.keys()].sort();
  if (tabaniYaz) { fs.writeFileSync(TABAN, JSON.stringify(yeni, null, 0).replace(/","/g, '",\n"').replace(/^\[/, '[\n').replace(/\]$/, '\n]\n')); return { adim, hatalar: [], bilgi: [`taban yazıldı: ${yeni.length} kayıt`], toplam: yeni.length }; }
  const taban = new Set(fs.existsSync(TABAN) ? JSON.parse(fs.readFileSync(TABAN, 'utf8')) : []);
  const eklenen = yeni.filter(k => !taban.has(k));
  const hatalar = [];
  if (sayfaHatalari.length) hatalar.push(`  ✗ sayfa hatası (JS): ${sayfaHatalari.slice(0, 3).join(' | ')}`);
  if (eklenen.length) { hatalar.push(`  ✗ YENİ taşma/açılma bulgusu: ${eklenen.length}`); eklenen.slice(0, 15).forEach(k => hatalar.push('      ' + k)); if (eklenen.length > 15) hatalar.push(`      … +${eklenen.length - 15} daha`); }
  const bilgi = []; const duzelen = [...taban].filter(k => !bulgu.has(k)); if (duzelen.length) bilgi.push(`  ℹ tabandaki ${duzelen.length} bulgu artık yok (düzelmiş): tabanı yenile: node tools/otomasyon/duman.js --tabani-yaz`);
  return { adim, hatalar, bilgi, toplam: yeni.length, taban: taban.size };
}
module.exports = { kos, veriKur };
if (require.main === module) {
  const a = process.argv.slice(2);
  kos({ dosya: a.find(x => x.endsWith('.html')) || 'test.html', tabaniYaz: a.includes('--tabani-yaz'), hizli: a.includes('--hizli') }).then(r => {
    console.log(`duman [${r.adim} ekran]: ${r.toplam} bulgu (taban ${r.taban == null ? '-' : r.taban}), ${r.hatalar.length ? 'SORUN VAR' : 'yeni sorun yok'}`);
    r.hatalar.concat(r.bilgi).forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0);
  });
}
