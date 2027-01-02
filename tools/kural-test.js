// İşlem Kayıtları uçtan uca (GitHub'da kural-test.yml): firestore.rules + canlı sayfa (index.html) + functions/index.js, GERÇEK Firestore benzeticisinde. Canlı veriye dokunmaz.
const { chromium } = require('playwright'), path = require('path'), crypto = require('crypto'), Module = require('module');
const EMU = 'http://' + (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'), KOK = '/v1/projects/canirinastudio/databases/(default)/documents';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('yalnız benzeticide çalışır'); // canlıya asla bağlanmasın
const H = []; let n = 0;
const esit = (a, x, y) => { n++; const ok = JSON.stringify(x) === JSON.stringify(y); console.log((ok ? '✓ ' : '✗ ') + a + (ok ? '' : `: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`)); if (!ok) H.push(a); };
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const jeton = (uid, email) => { const s = Math.floor(Date.now() / 1000); return b64({ alg: 'none', typ: 'JWT' }) + '.' + b64({ sub: uid, user_id: uid, email, aud: 'canirinastudio', iss: 'https://securetoken.google.com/canirinastudio', iat: s, exp: s + 3600, auth_time: s, firebase: { sign_in_provider: 'password', identities: {} } }) + '.'; };
const istek = async (tok, yol, m = 'GET', govde) => { const r = await fetch(EMU + yol, { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, ...(govde ? { body: JSON.stringify(govde) } : {}) }); return { s: r.status, v: await r.json().catch(() => null) }; };
const SAHIP = 'fatihsametcakir@gmail.com';
// Sunucu fonksiyonunun kendisi (yalnız HTTP sarmalayıcısı atlanır)
const asilYukle = Module._load; Module._load = function (r, ...a) { if (r === 'firebase-functions/v2/https') return { onRequest: (o, h) => h }; return asilYukle.call(this, r, ...a); };
process.env.GCLOUD_PROJECT = 'canirinastudio';
const { portal } = require('../functions/index.js'), adm = require('../functions/node_modules/firebase-admin').firestore();
const cagir = async g => { let kod = 200, v; const res = { status(k) { kod = k; return this; }, json(x) { v = x; return this; } }; await portal({ method: 'POST', body: g, ip: '1.1.1.1', headers: {} }, res); return { kod, v }; };
const loglar = async () => (await adm.collection('islem_kayitlari').get()).docs.map(d => ({ id: d.id, ...d.data() }));
(async () => {
  const br = new Date(Date.now() + 108e5).toISOString().slice(0, 10), gun = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'][new Date(br + 'T00:00:00Z').getUTCDay()], yarin = new Date(Date.now() + 108e5 + 864e5).toISOString().slice(0, 10);
  const koy = (k, id, v) => adm.collection(k).doc(id).set(v);
  await koy('yoneticiler', 'uS', { email: SAHIP, ad: 'Fatih' }); await koy('yoneticiler', 'uM', { email: 'sidar@x.com', ad: 'Sidar' }); await koy('yoneticiler', 'uR', { email: 'okur@x.com', yazma: [] }); await koy('yoneticiler', 'uK', { email: 'kapali@x.com', kapali: true }); await koy('yoneticiler', 'uI', { email: 'izinli@x.com', islemKayit: true });
  await koy('ogrenciler', 'o1', { ad: 'Ada', soyad: 'Kaya', durum: 'aktif', tel: '5551112233' }); await koy('egitmenler', 'e1', { ad: 'Can', tel: '5550001122' });
  await koy('siniflar', 's1', { ad: 'Deneme', gun, saat: '20:00', durum: 'aktif', egitmenId: 'e1', kayitlar: [{ id: 'k', ogrenciId: 'o1', tip: 'paket' }] }); await koy('odemeler', 'p1', { ogrenciId: 'o1', sinifId: 's1', tutar: 1000, tarih: br }); await koy('ogrenci_hesaplar', 'o1', { hash: 'x' });
  await koy('ozelPaketler', 'op', { ogrenciId: 'o1', egitmenIds: ['e1'], toplamSaat: 10, yapilanSaat: 0, tarih: br });
  const b = await chromium.launch(), hatalar = [];
  const sayfa = async (uid, email) => {
    const p = await (await b.newContext({ viewport: { width: 360, height: 780 }, locale: 'tr-TR' })).newPage(); p.on('pageerror', e => hatalar.push(e.message));
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS' };
    await p.route('**/*', async r => {
      const q = r.request(), u = q.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
      if (!u.startsWith('https://firestore.googleapis.com/')) return r.abort(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const y = await fetch(EMU + u.slice('https://firestore.googleapis.com'.length), { method: q.method(), headers: { 'content-type': 'application/json', ...(q.headers().authorization ? { authorization: q.headers().authorization } : {}) }, ...(q.postData() ? { body: q.postData() } : {}) });
      return r.fulfill({ status: y.status, headers: { ...cors, 'content-type': 'application/json' }, body: await y.text() });
    });
    await p.goto('file://' + path.resolve(__dirname, '..', process.argv[2] || 'index.html')); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
    await p.evaluate(async ([t, e]) => {
      ['splash', 'login-screen'].forEach(i => { const x = document.getElementById(i); if (x) x.style.display = 'none'; }); document.getElementById('app').style.display = 'block';
      Object.assign(AUTH, { idToken: t, exp: Date.now() + 36e5, email: null }); for (const k of ['ogrenciler', 'siniflar', 'egitmenler', 'odemeler', 'ogrenciGecmisi']) { S[k] = await fsTumBelgeler(k); S_RAW[k] = S[k]; } IK.dokunus = Date.now(); renderAll = () => {}; await yetkiYukle(); }, [jeton(uid, email), email]);
    return p;
  };
  const sonLog = async f => { const l = (await loglar()).filter(f); return l.map(x => ({ kisi: x.kisi, konu: x.konu, t: JSON.parse(x.deg).map(d => d.c + ':' + d.t).join(), saat: Object.keys(x.s).join() + ':' + (Math.abs(x.s[x.konu].toMillis() - Date.now()) < 6e4) })); };
  const dene = (p, f, a) => p.evaluate(async ([k, a]) => { IK.dokunus = Date.now(); try { const r = await eval('(' + k + ')')(a); return r === undefined ? 'oldu' : r; } catch (e) { return 'HATA ' + String(e.message || e).slice(0, 90); } }, [f.toString(), a]);
  const p = await sayfa('uS', SAHIP);
  // Sahip: ekle, düzenle, sil, toplu; her birinde veri + kayıt birlikte
  const id = await dene(p, async t => (await db.collection('odemeler').add({ ogrenciId: 'o1', sinifId: 's1', tutar: 17500, tarih: t })).id, br);
  esit('sahip ekler', [(await adm.collection('odemeler').doc(id).get()).data().tutar, await sonLog(x => x.deg.includes(id))], [17500, [{ kisi: SAHIP, konu: 'odeme', t: 'odemeler:e', saat: 'odeme:true' }]]);
  esit('sahip düzenler', [await dene(p, async i => { await db.collection('odemeler').doc(i).update({ tutar: 18000 }); }, id), (await adm.collection('odemeler').doc(id).get()).data().tutar], ['oldu', 18000]);
  esit('eski → yeni', JSON.parse((await loglar()).find(x => x.deg.includes('18000')).deg)[0].a, [['tutar', 17500, 18000]]);
  esit('sahip siler', [await dene(p, async i => { await db.collection('odemeler').doc(i).delete(); }, id), (await adm.collection('odemeler').doc(id).get()).exists, (await sonLog(x => x.deg.includes(id))).length], ['oldu', false, 3]);
  esit('numarasıyla ekleme, ikincisi reddedilir', [await dene(p, async () => { const g = async () => (await fsFetch(FS_API + '/odemeler?documentId=tekrar&key=' + FS_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: objToFields({ ogrenciId: 'o1', tutar: 5 }) }) })).json(); const a = await g(), c = await g(); return [a.name.split('/').pop(), c.error.status]; }), (await loglar()).filter(x => x.deg.includes('tekrar')).length], [['tekrar', 'ALREADY_EXISTS'], 1]);
  esit('pasife alma', [await dene(p, async () => { await ogrenciPasifeAlYap('o1', null); }), (await adm.collection('ogrenciler').doc('o1').get()).data().durum], ['oldu', 'pasif']);
  esit('aktife alma', [await dene(p, async () => { let f; confirm_ = (a, c, g) => { f = g; }; aktifHakUyari = () => {}; await toggleOgrenciDurum('o1'); await f(); }), (await adm.collection('ogrenciler').doc('o1').get()).data().durum], ['oldu', 'aktif']);
  esit('sınıf düzenleme', [await dene(p, async () => { await db.collection('siniflar').doc('s1').update({ paket: 2000 }); }), (await adm.collection('siniflar').doc('s1').get()).data().paket], ['oldu', 2000]);
  esit('ayar (belge yokken set)', [await dene(p, async () => { await db.collection('ayarlar').doc('giderAyarlari').set({ kira: 100 }); }), (await adm.collection('ayarlar').doc('giderAyarlari').get()).data()], ['oldu', { kira: 100 }]);
  // Diğer yöneticiler
  const m = await sayfa('uM', 'Sidar@x.com');
  const mid = await dene(m, async t => (await db.collection('odemeler').add({ ogrenciId: 'o1', sinifId: 's1', tutar: 900, tarih: t })).id, br);
  esit('yönetici ekler (e-postası büyük harfli)', await sonLog(x => x.deg.includes(mid)), [{ kisi: 'sidar@x.com', konu: 'odeme', t: 'odemeler:e', saat: 'odeme:true' }]);
  esit('yönetici 60 belgeyi toplu yazar', [await dene(m, async () => { await db.atomik([...Array(60)].map((_, i) => ({ col: 'ogrenciGecmisi', add: { ogrenciId: 'o1', olay: 'deneme', n: i } })).concat([{ col: 'ogrenciler', id: 'o1', update: { ad: 'Ada' } }, { col: 'odemeler', id: mid0(), update: { tutar: 901 } }])); function mid0() { return 'p1'; } }), (await adm.collection('odemeler').doc('p1').get()).data().tutar], ['oldu', 901]);
  esit('yönetici şifre sıfırlar (eski halini okuyamaz)', [await dene(m, async () => { await db.collection('ogrenci_hesaplar').doc('o1').delete(); }), (await adm.collection('ogrenci_hesaplar').doc('o1').get()).exists, (await sonLog(x => x.konu === 'yetki')).length], ['oldu', false, 1]);
  esit('izinsiz yönetici kayıtları okuyamaz', String(await dene(m, async t => (await ikDepo.getir('odeme', null, t, t)).length, br)).slice(0, 4), 'HATA');
  const i = await sayfa('uI', 'izinli@x.com'); esit('izinli yönetici okur', await dene(i, async t => (await ikDepo.getir('odeme', null, t, t)).length > 3, br), true);
  esit('menü: sahip ve izinli görür, diğeri görmez', await Promise.all([p, i, m].map(x => x.evaluate(() => document.getElementById('drawerBtnIslem').style.display !== 'none'))), [true, true, false]);
  // Yazma yetkisi olmayan: ne veri ne kayıt
  const r = await sayfa('uR', 'okur@x.com'), once = (await loglar()).length;
  // (arayüz engeli değil, veritabanı kuralı denenir)
  esit('salt okunur yazamaz, kayıt da düşmez', [String(await dene(r, async () => { await db.collection('odemeler').doc('p1').update({ tutar: 1 }); })).slice(0, 4), (await adm.collection('odemeler').doc('p1').get()).data().tutar, (await loglar()).length - once], ['HATA', 901, 0]);
  // Kayıt değiştirilemez, silinemez, uydurulamaz
  const T = jeton('uS', SAHIP), k0 = (await loglar())[0], yol = KOK + '/islem_kayitlari/' + k0.id, f = (o, sunucu = true) => istek(T, KOK + ':commit', 'POST', { writes: [{ update: { name: KOK.slice(4) + '/islem_kayitlari/z' + Math.random(), fields: { konu: { stringValue: 'odeme' }, zaman: { integerValue: '1' }, kisi: { stringValue: SAHIP }, is: { stringValue: 'a' }, deg: { stringValue: '[]' }, ...o } }, ...(sunucu ? { updateTransforms: [{ fieldPath: 's.odeme', setToServerValue: 'REQUEST_TIME' }] } : {}) }] });
  esit('sahip bile silemez/değiştiremez', [(await istek(T, yol, 'DELETE')).s, (await istek(T, yol + '?updateMask.fieldPaths=deg', 'PATCH', { fields: { deg: { stringValue: '[]' } } })).s], [403, 403]);
  esit('uydurma kişi, saat ve alan', [(await f({})).s, (await f({ kisi: { stringValue: 'sidar@x.com' } })).s, (await f({ s: { mapValue: { fields: { odeme: { timestampValue: '2026-01-01T00:00:00Z' } } } } }, false)).s, (await f({ baska: { stringValue: 'x' } })).s], [200, 403, 403, 403]);
  esit('girişsiz ve erişimi kapalı', [(await istek(jeton('uK', 'kapali@x.com'), KOK + '/islem_kayitlari')).s, (await fetch(EMU + KOK + '/islem_kayitlari')).status], [403, 403]);
  // Sunucu: eğitmen, asistan, öğrenci
  const tuz = 't', ozet = s => crypto.pbkdf2Sync(s, tuz, 100000, 32, 'sha256').toString('hex'); await koy('asistan_hesaplar', 'a1', { ad: 'Deniz', kullanici: 'deniz', hash: ozet('gizli123'), tuz, iter: 100000, aktif: true, surum: 1 });
  let c = await cagir({ islem: 'asistan_giris', kullanici: 'deniz', sifre: 'gizli123' }); esit('asistan girer', c.kod, 200); const at = c.v.token;
  c = await cagir({ islem: 'a_kaydet', token: at, sinifId: 's1', gelenler: ['o1'] }); esit('asistan yoklama', [c.kod, c.v.ekle], [200, 1]);
  c = await cagir({ islem: 'egitmen_giris', tel: '5550001122', sifre: '1122' }); esit('eğitmen girer', c.kod, 200); const et = c.v.token;
  c = await cagir({ islem: 'e_sifre', token: et, yeni: 'yenisifre' }); esit('eğitmen şifre', c.kod, 200);
  c = await cagir({ islem: 'e_planla', token: et, ogrenciId: 'o1', tarih: yarin, saat: '15:00', sure: 1, studyo: 1 }); esit('eğitmen planlar', c.kod, 200); const sid = c.v.id;
  c = await cagir({ islem: 'e_plan_duzenle', token: et, id: sid, tarih: yarin, saat: '16:00', sure: 1, studyo: 1 }); esit('eğitmen düzenler', c.kod, 200);
  // Kalan paket saati yetmiyorsa eğitmen de planlayamaz, uzatamaz; erteleyebilir; yeni paketle açılır
  await koy('ogrenciler', 'o9', { ad: 'Ece', soyad: 'Ak', durum: 'aktif', tel: '5551119999' }); await koy('ozelPaketler', 'k1', { ogrenciId: 'o9', egitmenIds: ['e1'], toplamSaat: 10, yapilanSaat: 9, tarih: br }); await koy('ozelSeanslar', 'd1', { ogrenciId: 'o9', egitmenId: 'e1', tarih: br, saat: '01:00', sure: 2, dusuldu: true });
  const pl = (saat, sure) => cagir({ islem: 'e_planla', token: et, ogrenciId: 'o9', tarih: yarin, saat, sure, studyo: 2 }), du = (id, saat, sure) => cagir({ islem: 'e_plan_duzenle', token: et, id, tarih: yarin, saat, sure, studyo: 2 }), SON = ' Önce yönetimin yeni paket girmesi gerekir.';
  c = await pl('18:00', 2); esit('eğitmen: 1 saati kalana 2 saat', [c.kod, c.v.hata], [409, 'Pakette 1 saat kaldı, bu ders 2 saat.' + SON]);
  c = await pl('18:00', 1); esit('eğitmen: tam yeten', c.kod, 200); const s9 = c.v.id;
  c = await pl('20:00', 0.5); esit('eğitmen: diğer planlı ders sayılır', [c.kod, c.v.hata], [409, 'Pakette 1 saat kaldı, bu dersle birlikte planlı dersler 1.5 saat.' + SON]);
  esit('eğitmen: uzatamaz, erteler', [(await du(s9, '18:00', 2)).kod, (await du(s9, '19:00', 1)).kod], [409, 200]);
  await koy('ozelPaketler', 'k2', { ogrenciId: 'o9', egitmenIds: ['e1'], toplamSaat: 10, yapilanSaat: 0, tarih: br }); esit('eğitmen: yeni paketle açılır', (await du(s9, '19:00', 2)).kod, 200);
  for (const [k, i] of [['ozelSeanslar', s9], ['ozelSeanslar', 'd1'], ['ozelPaketler', 'k1'], ['ozelPaketler', 'k2'], ['ogrenciler', 'o9']]) await adm.collection(k).doc(i).delete(); for (const l of (await adm.collection('islem_kayitlari').get()).docs) if (l.data().deg.includes(s9)) await l.ref.delete();
  c = await cagir({ islem: 'e_plan_sil', token: et, id: sid }); esit('eğitmen siler', [c.kod, (await adm.collection('ozelSeanslar').doc(sid).get()).exists], [200, false]);
  // Hepsi sahibin ekranında
  const ekran = k => dene(p, async k => { islemKayitAc(); ikKonuAc(k); await new Promise(r => setTimeout(r, 900)); return [...document.querySelectorAll('#ik-liste .ik-kart')].map(c => c.querySelector('.ik-ust b').textContent + ' | ' + c.querySelector('.ik-alt').textContent); }, k);
  esit('ekran: giriş', await ekran('giris'), ['Şifre Değiştirildi | Can (Eğitmen)', 'Giriş Yapıldı | Can (Eğitmen)', 'Giriş Yapıldı | Deniz (Asistan)']);
  esit('ekran: özel ders', await ekran('ozel'), ['Özel Ders Silindi | Can (Eğitmen)', 'Özel Ders Değişti | Can (Eğitmen)', 'Özel Ders Planlandı | Can (Eğitmen)']);
  const y = await ekran('yoklama'); esit('ekran: yoklama', [y.length, / \| Deniz \(Asistan\)$/.test(y[0])], [1, true]);
  const og = await ekran('ogrenci'); esit('ekran: öğrenci', [og.some(x => x.startsWith('Mevcut Dersiyle Aktife Alındı | Siz') || x.startsWith('0 Dersle Aktife Alındı | Siz') || x.startsWith('Aktife Alındı | Siz')), og.some(x => /Pasife Alındı \| Siz/.test(x))], [true, true]);
  // Sürüm kontrolü (özel ders saati iki kez düşmesin): okunduğundan beri değişen belge varsa toplu yazmanın hiçbiri olmaz
  esit('sürümü eskiyen toplu yazma reddedilir', [await dene(m, async () => {
    const ad = 'projects/' + FS_PROJECT + '/databases/(default)/documents/ozelPaketler/op', oku = async () => (await (await fsFetch(FS_API + '/ozelPaketler/op?key=' + FS_KEY)).json()).updateTime;
    const yaz = async (z, saat) => { const r = await fsFetch('https://firestore.googleapis.com/v1/projects/' + FS_PROJECT + '/databases/(default)/documents:commit?key=' + FS_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{ update: { name: ad, fields: objToFields({ yapilanSaat: saat }) }, updateMask: { fieldPaths: ['yapilanSaat'] }, currentDocument: { updateTime: z } }, { update: { name: ad.replace('ozelPaketler/op', 'ozelSeanslar/surum' + saat), fields: objToFields({ ogrenciId: 'o1' }) }, currentDocument: { exists: false } }] }) }); return r.ok ? 'oldu' : (await r.json()).error.status; };
    const z = await oku(); return [await yaz(z, 1), await yaz(z, 2), await yaz(await oku(), 3)];
  }), (await adm.collection('ozelPaketler').doc('op').get()).data().yapilanSaat, (await adm.collection('ozelSeanslar').doc('surum1').get()).exists, (await adm.collection('ozelSeanslar').doc('surum2').get()).exists], [['oldu', 'FAILED_PRECONDITION', 'oldu'], 3, true, false]);
  esit('sayfa hatası yok', hatalar, []);
  await b.close(); console.log(`\n${n} denetim, ${H.length} hata`); process.exit(H.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
