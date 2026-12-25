// Şifremi Unuttum → çanda talep → Onayla/Reddet → geçici şifre → ilk girişte değiştirme (Fatih 25 Aralık 15:47–15:48); uçtan uca, 360px
// Yalnızca yerel sunucusu olan test.html'de çalışır (99zq). Sunucu kuralları: tools/asistan-test.js 6b
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['ru', 'white'], ['en', 'varsayilan']]) for (const tip of ['asistan', 'ogrenci', 'egitmen']) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }), et = `${dil}/${tip}`; await bugunKur(p, '2026-12-25');
      const cek = async a => { if (resim) await p.screenshot({ path: `${resim}_${tip}_${dil}_${a}.png` }); };
      const bekle = ms => p.waitForTimeout(ms), ac = id => p.evaluate(i => document.getElementById(i).classList.contains('open'), id);
      const tara = async (sec, ad) => { const r = await p.evaluate(([s, d]) => { const k = [...document.querySelectorAll(s)].find(x => x.offsetWidth); if (!k) return 'yok'; const t = [...k.querySelectorAll('button,.badge')].filter(x => !/^(TR|EN|RU)$/.test(x.textContent.trim()) && x.offsetWidth > 40 && x.scrollWidth > x.clientWidth + 1).map(x => x.textContent); return (k.getBoundingClientRect().right > 361 ? 'taşma ' : '') + (t.length ? 'kesik ' + t : '') + (d !== 'tr' && /[ğşıİ]/.test(k.innerText.replace(/Ayşe|Işık/g, '')) ? 'Türkçe: ' + k.innerText : ''); }, [sec, dil]); ok(!r, `${et} ${ad}: ${r}`); };
      await p.evaluate(([d, t]) => { _poll = () => {}; LANG = d; applyLang(); temaUygula(t); YETKI_SAHIP_MI = true; YETKI_HAZIR = true; showToast = m => { window.__T = m; };
        S.ogrenciler = [{ id: 'o1', ad: 'Ayşe', soyad: 'Kaya', tel: '05321112233', durum: 'aktif', cinsiyet: 'k' }]; S.egitmenler = [{ id: 'e1', ad: 'Can', basEgitmen: true }, { id: 'e2', ad: 'Sidar', tel: '05551112233' }];
        S.siniflar = [{ id: 's', ad: 'Can & Ira Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', paket: 2000, egitmenId: 'e1', egitmen2Id: 'e2', donemBaslangic: '2026-11-06', kayitlar: [{ ogrenciId: 'o1', tip: 'paket' }] }]; ogrenciOlayEkle = async (...a) => { window.__O = a; return true; };
        const f = fsTumBelgeler; fsTumBelgeler = async c => ['ogrenci_notlar', 'onay_talepleri', 'kayit_basvurulari'].includes(c) ? [] : f(c); testGirisAc(); }, [dil, tema]);
      await bekle(1700);
      const kimlik = { asistan: ['#login-as-kullanici', 'Deneme'], ogrenci: ['#login-tel', '0532 111 22 33'], egitmen: ['#login-eg-tel', '0555 111 22 33'] }[tip], sif = { asistan: '#login-as-sifre', ogrenci: '#login-og-sifre', egitmen: '#login-eg-sifre' }[tip], gir = `#login-${tip}-fields .btn-accent`;
      await p.evaluate(t => loginModeSet(t), tip); await p.fill(kimlik[0], kimlik[1]); await bekle(200); await cek('1giris'); await tara('#login-screen', 'giriş');
      // kayıtlı olmayan ad/numara: uyarı, talep gitmez (Fatih 25 Aralık 16:33)
      await p.click(`#login-${tip}-fields .su-link`); await bekle(200); const say = () => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('test_sifre') || '{}').sifre_talepleri || {}).length);
      for (const y of tip === 'asistan' ? ['asdfgh', 'dene'] : ['0599 999 99 99', tip === 'ogrenci' ? '0555 111 22 33' : '0532 111 22 33']) { await p.fill('#su-kimlik', y); await p.click('#su-gonder'); await bekle(150); ok(/kayıtlı değil|not registered|не зарегистрирован/.test(await p.textContent('#su-hata')) && await say() === 0 && await p.locator('.su-sonuc').count() === 0, `${et} kayıtsız "${y}" talebi gitti`); }
      await tara('#m-sifre-talep .sheet', 'kayıtsız'); await cek('1kayitsiz'); await p.fill('#su-kimlik', '1'); ok(await p.textContent('#su-hata') === '', et + ' uyarı yazınca silinmedi'); await p.click('#m-sifre-talep .btn-ghost'); await bekle(300);
      const talep = async () => { await p.click(`#login-${tip}-fields .su-link`); await bekle(200); ok(await p.inputValue('#su-kimlik') === kimlik[1], et + ' numara taşınmadı'); await tara('#m-sifre-talep .sheet', 'talep penceresi'); await p.click('#su-gonder'); await bekle(200); await tara('#m-sifre-talep .sheet', 'gönderildi'); };
      await talep(); await cek('2talep'); await p.click('#m-sifre-talep .btn-accent');
      ok(await p.evaluate(() => ST_LISTE.length) <= 1 && await p.evaluate(() => { notifBadgeGuncelle(); return new Promise(r => setTimeout(() => r(document.getElementById('notif-badge').textContent), 100)); }) === '1', et + ' çan rozeti');
      // yönetici: reddet, sonra yeniden talep → onayla
      const yon = a => p.evaluate(x => { document.getElementById('login-screen').style.display = x ? 'none' : 'flex'; document.getElementById('app').style.display = x ? 'block' : 'none'; }, a);
      await yon(true); await p.evaluate(() => bildirimlerAcBas()); await bekle(400); ok(await p.locator('.st-kart').count() === 1, et + ' çanda kart'); await cek('3can'); await tara('.st-kart', 'kart');
      await p.click('.st-kart [onclick^="sifreTalepReddet"]'); await bekle(300); await p.click('#confirm-ok'); await bekle(400);
      ok(await p.locator('.st-kart').count() === 0 && await p.evaluate(() => ST_LISTE[0].durum) === 'reddedildi', et + ' reddet');
      await p.evaluate(() => bildirimlerAc('onaygecmis')); await bekle(200); ok(await p.locator('.st-kart').count() === 1, et + ' onay geçmişi');
      await yon(false); await talep(); await p.click('#m-sifre-talep .btn-accent'); await yon(true); await p.evaluate(() => bildirimlerAcBas()); await bekle(400);
      await p.click('.st-kart [onclick^="sifreTalepOnayla"]'); await bekle(300); await tara('#m-asistan .sheet', 'geçici şifre'); await p.fill('#asf-sifre', '123'); await p.click('#st-kaydet'); await bekle(100); ok(await p.evaluate(() => ST_LISTE[0].durum) === 'bekliyor', et + ' kısa şifre kabul edildi');
      await p.fill('#asf-sifre', 'gecici1'); await cek('4gecici'); await p.click('#st-kaydet'); await bekle(700);
      ok(await p.textContent('#st-sifre') === 'gecici1' && await p.evaluate(() => ST_LISTE[0].durum) === 'onaylandi', et + ' onay'); await cek('5hazir'); await tara('#m-asistan .sheet', 'hazır');
      if (tip === 'ogrenci') ok(await p.evaluate(() => __O && __O[3] === 'sifre_gecici'), et + ' geçmiş'); await p.click('#m-asistan .btn-accent');
      ok(!/gecici1/.test(await p.evaluate(() => localStorage.getItem('test_sifre'))), et + ' düz şifre saklandı');
      // geçici şifreyle giriş → değiştirmeden panel yok
      await yon(false); await p.fill(kimlik[0], kimlik[1]); await p.fill(sif, 'gecici1'); await p.click(gir); await bekle(900); ok(await ac('m-kayit-islem'), et + ' şifre penceresi açılmadı'); await cek('6ilk'); await tara('#m-kayit-islem .sheet', 'ilk şifre');
      const ek = { asistan: '#as-icerik', ogrenci: '#portal-icerik', egitmen: '#eg-icerik' }[tip], ic = () => p.evaluate(e => document.querySelector(e).innerText, ek);
      ok(!/Can & Ira/.test(await ic()) && !/t\('/.test(await ic()), et + ' değiştirmeden veri göründü: ' + (await ic()).slice(0, 80));
      const al = { asistan: ['#ass-yeni', '#ass-tekrar', '#ass-kaydet'], ogrenci: ['#ps-yeni', '#ps-tekrar', '#m-kayit-islem-content .btn:last-child'], egitmen: ['#egs-yeni', '#egs-tekrar', '#m-kayit-islem-content .btn:last-child'] }[tip];
      const de = async s => { await p.fill(al[0], s); await p.fill(al[1], s); await p.click(al[2]); await bekle(700); await p.evaluate(() => { const u = document.getElementById('m-uyari'); if (u && u.classList.contains('open')) closeModal('m-uyari'); }); };
      await de('gecici1'); ok(await ac('m-kayit-islem'), et + ' geçici şifrenin aynısı kabul edildi'); await de('benim12'); ok(!await ac('m-kayit-islem'), et + ' yeni şifre kabul edilmedi'); await bekle(400); await cek('7panel');
      ok(/Can & Ira|Ayşe/.test(await ic()), et + ' panel açılmadı: ' + (await ic()).slice(0, 80));
      H.push(...p.hatalar.map(x => `  ✗ ${et} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2], resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); }).catch(e => { console.error(e.message); process.exit(1); });
