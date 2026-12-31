#!/usr/bin/env node
/* Modüler kaynağı (src/) derler
 *   node tools/derle.js            test sayfası: test.html + test-parca/ (caniratest veritabanı)
 *   node tools/derle.js --canli    canlı sayfa: index.html + canli-parca/ (canirinastudio). Elle değil, tools/canli-uret.py çağırır (düzen 'moduler')
 * Önkoşul: cd tools && npm i --no-save esbuild acorn
 *
 * src/giris-test.js  → modüller (import/export)      → test-parca/uygulama.<özet>.js
 * src/stil/index.css → konularına göre stil dosyaları → test-parca/stil.<özet>.css  (açılış ekranının stili ayrıca sayfanın içinde)
 * src/html/sayfa.html → ekran ve pencere parçaları     → test.html
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const bul = ad => { try { return require(path.join(__dirname, 'node_modules', ad)); } catch (e) { return require(ad); } };
const esbuild = bul('esbuild'), acorn = bul('acorn');
const KOK = path.resolve(__dirname, '..'), SRC = path.join(KOK, 'src');
const ozet = t => crypto.createHash('md5').update(t).digest('hex').slice(0, 8);
const YERINE = path.join(SRC, 'test/yerine');
const oku = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const dosyalar = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? dosyalar(path.join(d, x.name)) : [path.join(d, x.name)]);
const TEST_IZI = /🧪|TEST ORTAMI|proje:\s*["']caniratest|test-ortami-sunucu|AIzaSyBRiPIk/; // canlıda bulunamaz
const KUCULT = { minifyWhitespace: true, minifySyntax: true, charset: 'utf8', legalComments: 'none', target: 'esnext', logLevel: 'error' };

/* Köprü: HTML içindeki onclick="…" gibi yazılar işlevleri adıyla (window üzerinden) bulur. Her modülün dışa verdiği (export) adlar
 * derleme sırasında window'a canlı bağ (getter/setter) olarak açılır; kaynakta elle liste tutulmaz. */
const KOPRU = 'function __kopru(o){for(const a in o)Object.defineProperty(window,a,{configurable:true,enumerable:true,get:o[a][0],set:o[a][1]||function(){throw new TypeError(a+" sabittir")}})}';
const desen = p => p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(x => desen(x.value || x.argument)) : p.type === 'ArrayPattern' ? p.elements.filter(Boolean).flatMap(desen) : [];
function kopruEkle(yol) {
  const metin = fs.readFileSync(yol, 'utf8'), ad = [];
  for (const n0 of acorn.parse(metin, { ecmaVersion: 'latest', sourceType: 'module' }).body) {
    const n = n0.type === 'ExportNamedDeclaration' && n0.declaration; if (!n) continue; // dışa verilmeyen ad modüle özeldir
    if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') { if (!/^ata_|^baslat$/.test(n.id.name)) ad.push([n.id.name, n.type === 'FunctionDeclaration']); }
    else if (n.type === 'VariableDeclaration') n.declarations.flatMap(d => desen(d.id)).forEach(a => ad.push([a, n.kind !== 'const']));
  }
  return ad.length ? metin + `\n;__kopru({${ad.map(([a, yazilir]) => `${a}:[()=>${a}${yazilir ? `,v=>{${a}=v}` : ''}]`).join(',')}});\n` : metin;
}

// Tek satırlık onay bekleyen değişiklikler (src/test/yerine/degisim.json: yol → [eski, yeni]); yalnız testte
function degisimUygula(ortam, yol, metin) {
  const d = path.join(YERINE, 'degisim.json'), l = ortam === 'test' && fs.existsSync(d) && JSON.parse(fs.readFileSync(d, 'utf8'))[path.relative(SRC, yol).replace(/\\/g, '/')];
  for (const [a, b] of l || []) { if (metin.split(a).length !== 2) throw new Error('degisim.json: yeri bulunamadı: ' + a.slice(0, 80)); metin = metin.replace(a, () => b); }
  return metin;
}

async function betikDerle(ortam) {
  const giris = ortam === 'canli' ? 'giris.js' : 'giris-test.js';
  const r = await esbuild.build({
    ...KUCULT, entryPoints: [path.join(SRC, giris)], bundle: true, write: false, format: 'iife', metafile: true, banner: { js: KOPRU }, absWorkingDir: KOK,
    plugins: [{ name: 'ortam-ve-kopru', setup(b) {
      b.onResolve({ filter: /^ortam-ayari$/ }, () => ({ path: path.join(SRC, 'ortam', ortam + '.js') }));
      // ONAY BEKLEYEN modül değişiklikleri: src/test/yerine/<yol> varsa TESTTE asıl modülün yerine geçer (module override); onaylanınca asıl yerine taşınır
      if (ortam === 'test') b.onResolve({ filter: /^\.\.?\// }, a => { const y = path.relative(SRC, path.resolve(a.resolveDir, a.path)), t = path.join(YERINE, y); return !y.startsWith('test') && fs.existsSync(t) ? { path: t } : undefined; });
      b.onLoad({ filter: /\.js$/ }, a => /^(giris[\w-]*|uygulama)\.js$|^ortam[\\/]/.test(path.relative(SRC, a.path)) ? undefined : { contents: degisimUygula(ortam, a.path, kopruEkle(a.path)), loader: 'js' });
    } }],
  });
  // Hiçbir modül dışarıda kalmamalı: yalnız düğmeden çağrılan bir modül unutulursa o düğme çalışmaz
  const giren = new Set(Object.keys(r.metafile.inputs).map(x => path.resolve(KOK, x)));
  const disarida = dosyalar(SRC).filter(f => f.endsWith('.js') && !giren.has(f) && !/^(ortam|acilis)[\\/]|^test[\\/]depo-ayrimi|^giris[\w-]*\.js$/.test(path.relative(SRC, f)) && !(ortam === 'canli' ? /^test[\\/]/.test(path.relative(SRC, f)) : fs.existsSync(path.join(YERINE, path.relative(SRC, f)))));
  if (disarida.length) throw new Error('Hiçbir yerden içe alınmayan modül: ' + disarida.map(f => path.relative(SRC, f)).join(', '));
  // sarmala('X') ile genişletilen her işlev gerçekten dışa verilmiş olmalı: ad değişirse ek sessizce kaybolmasın
  const saran = [], cikti = r.outputFiles[0].text;
  for (const f of giren) if (f.startsWith(SRC)) { const k = fs.readFileSync(f, 'utf8'); for (const m of k.matchAll(/\bsarmala\('([\w$]+)'/g)) if (!f.endsWith('ekler.js')) saran.push([m[1], path.relative(SRC, f)]); }
  const kayip = saran.filter(([a]) => !new RegExp('[{,]' + a.replace(/\$/g, '\\$') + ':\\[\\(\\)=>').test(cikti)); if (kayip.length) throw new Error('sarmala ile genişletilen işlev bulunamadı: ' + kayip.map(x => x.join(' ← ')).join(', '));
  return { metin: r.outputFiles[0].text, modul: giren.size };
}

async function stilDerle() {
  const r = await esbuild.build({ ...KUCULT, minifySyntax: false, entryPoints: [path.join(SRC, 'stil', 'index.css')], bundle: true, write: false, external: ['data:*'] });
  const metin = r.outputFiles[0].text;
  // Açılış ekranı stil dosyası inmeden görünsün: onun kuralları sayfanın içine de konur
  const kurallar = []; let i = 0, d = 0, t = 0;
  for (let j = 0; j < metin.length; j++) { const c = metin[j]; if (t) { if (c === '\\') j++; else if (c === t) t = 0; } else if (c === '"' || c === "'") t = c; else if (c === '{') d++; else if (c === '}' && !--d) { kurallar.push(metin.slice(i, j + 1)); i = j + 1; } }
  const kritik = kurallar.filter(k => { const s = k.slice(0, k.indexOf('{')); return /^(:root(\[[^\]]*\])?|html|body|\*|html,body)$/.test(s.trim()) || /#splash|\.sp-|#spr|#spg/.test(/^@(media|supports)/.test(s) ? k : s) || (/^@(-webkit-)?keyframes/.test(s) && new RegExp('\\b' + s.split(/\s+/)[1] + '\\b').test(kurallar.filter(x => /#splash|\.sp-/.test(x.slice(0, x.indexOf('{')))).join(''))); });
  return { metin, kritik: kritik.join('') };
}

async function sayfaDerle(ortam, { betik, stil, kritik, tac }) {
  // Parçalara bölünmüş açılış betiği (içinde import olan) tek betikte birleştirilir; ötekiler olduğu gibi küçültülür
  const kucukBetik = f => { const m = oku(f); return (/^import /m.test(m) ? esbuild.buildSync({ ...KUCULT, entryPoints: [path.join(SRC, f)], bundle: true, write: false, format: 'iife', absWorkingDir: KOK }).outputFiles[0].text : esbuild.transformSync(m, KUCULT).code).trim(); };
  let h = oku('html/sayfa.html');
  h = h.replace(/[ \t]*<!-- @ekle ([\w./-]+) -->/g, (m, f) => oku('html/' + f).trimEnd());
  h = h.replace('<head>', () => '<head>\n' + require('./parca-koruma')(stil.split('/')[0], ortam !== 'test'));
  if (ortam === 'test') h = h.replace('<head>', () => `<head>\n<script>${kucukBetik('test/depo-ayrimi.js')}</script>`).replace('<title>', '<title>[TEST] ').replace('<body>', () => '<body>\n' + oku('test/rozet.html').trim());
  h = h.replace(/<!-- @betik ([\w./-]+) -->/g, (m, f) => `<script>${kucukBetik(f)}</script>`);
  h = h.replace('@tac', () => tac).replace('<!-- @kritik-stil -->', () => `<style>${kritik}</style>`).replace('<!-- @stil -->', () => `<link rel="stylesheet" href="${stil}">`).replace('<!-- @uygulama -->', () => `<script src="${betik}"></script>`);
  h = h.replace(/<!--(?!\[)[\s\S]*?-->\n?/g, '');
  const kalan = h.match(/@(ekle|betik|stil|uygulama|kritik-stil)\b/); if (kalan) throw new Error('Yerine konmamış: ' + kalan[0]);
  if (ortam === 'canli' && TEST_IZI.test(h)) throw new Error('Canlı sayfada test parçası var');
  if (ortam === 'test' && /canirinastudio(?!\.)/.test(h)) throw new Error('Test sayfasında canlı proje adı geçiyor');
  return h;
}

async function derle({ ortam = 'test', ad = 'test', parca = ad + '-parca' } = {}) {
  const [js, css] = await Promise.all([betikDerle(ortam), stilDerle()]);
  if (ortam === 'test' && js.metin.includes('canirinastudio')) throw new Error('Test betiğinde canlı proje adı geçiyor');
  // Canlıya test aracı girmesin: test veritabanının adı ve 🧪 düğmeleri yalnız src/test/ içindedir
  if (ortam === 'canli' && TEST_IZI.test(js.metin)) throw new Error('Canlı betikte test parçası var');
  // Bir önceki yayının parçaları da kalır: önbellekte eski sayfası duran telefon eksik dosyayla karşılaşmasın
  const klasor = path.join(KOK, parca); fs.mkdirSync(klasor, { recursive: true });
  // Yayındaki sayfa origin/main'dedir (dalda birkaç commit birikebilir): ikisinin de dosyaları korunur
  const git = {}; for (const d of ['HEAD', 'origin/main']) try { git[d] = require('child_process').execFileSync('git', ['show', `${d}:${ad}.html`], { cwd: KOK, maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { }
  const yeni = new Set(), yaz = (f, t, uz) => { const y = `${f}.${ozet(t)}.${uz}`; fs.writeFileSync(path.join(klasor, y), t); yeni.add(y); return `${parca}/${y}`; };
  // Taç filmi: iki resim tek dosyada; adı .js ki servis çalışanı önce önbellekten versin (bir kez iner), içeriği yalnız okunur
  const tac = yaz('tac', JSON.stringify(['kral', 'kralice'].map(a => 'data:image/webp;base64,' + fs.readFileSync(path.join(SRC, 'acilis/tac-film', a + '.webp')).toString('base64'))), 'js');
  const h = await sayfaDerle(ortam, { tac, betik: yaz('uygulama', js.metin, 'js'), stil: yaz('stil', css.metin, 'css'), kritik: css.kritik });
  fs.writeFileSync(path.join(KOK, ad + '.html'), h);
  // Sayfa git'tekiyle aynıysa eski dosyalara dokunulmaz (yeniden derleme fark çıkarmasın)
  if (git.HEAD !== h) fs.readdirSync(klasor).forEach(f => { if (!yeni.has(f) && !Object.values(git).some(t => t.includes(f))) fs.rmSync(path.join(klasor, f)); });
  const kb = t => Math.round(Buffer.byteLength(t) / 1024) + ' KB';
  return `${ad}.html derlendi: ${js.modul} modül; sayfa ${kb(h)} (açılış stili ${kb(css.kritik)}), betik ${kb(js.metin)}, stil ${kb(css.metin)}`;
}
module.exports = { derle, betikDerle, SRC, KOK };
// Fotoğraf alındıktan sonra canlıda (kaynak.html) ya da test yamalarında yapılan düzeltme src/'ye de elle işlenmeli; unutulursa burada görünür.
// İşlendikten sonra: node tools/derle.js --fotograf
function fotograf(guncelle) {
  const yol = path.join(SRC, 'fotograf.json'), y = path.join(KOK, 'tools/test-yamalari');
  const simdi = { kaynak: ozet(fs.readFileSync(path.join(KOK, 'kaynak.html'))), yamalar: ozet(fs.readdirSync(y).filter(f => f.endsWith('.py')).sort().map(f => f + fs.readFileSync(path.join(y, f), 'utf8')).join('')) };
  if (guncelle) { fs.writeFileSync(yol, JSON.stringify(simdi) + '\n'); return ''; }
  const eski = JSON.parse(fs.readFileSync(yol, 'utf8')), f = Object.keys(simdi).filter(k => simdi[k] !== eski[k]);
  return f.length ? `UYARI: fotoğraftan sonra değişti (${f.join(', ')}); düzeltmeyi src/ içine de işle, sonra "node tools/derle.js --fotograf"` : '';
}
module.exports.fotograf = fotograf;
if (require.main === module) derle(process.argv.includes('--canli') ? { ortam: 'canli', ad: 'index', parca: 'canli-parca' } : {}).then(m => { const u = fotograf(process.argv.includes('--fotograf')); console.log(m + (u ? '\n' + u : '')); }).catch(e => { console.error('HATA: ' + (e.message || e)); process.exit(1); });
