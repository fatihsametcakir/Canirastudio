// Telefondaki gerçek yazı tipleri; testler yedek yazı tipiyle ölçünce Rusça taşmaları görmüyordu (Fatih 30 Aralık 01:49). Dosyalar yazi-tipi/ (SIL Open Font License).
// standart(): 30 Aralık standardı, Inter + Cormorant Garamond (ortak.js sayfaya kendisi verir). css(): canlıdaki eski düzen, Fraunces + Fraunces'te olmayan Kiril için
// Android'in Noto Serif'i; Inter canlıya alınınca css() ve Fraunces / Noto Serif dosyaları silinir.
const fs = require('fs'), path = require('path'); const K = path.join(__dirname, 'yazi-tipi');
const ARALIK = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF,U+20A0-20AB,U+20AD-20C0', cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' };
const ALT = ['latin', 'latin-ext', 'cyrillic'], KALIN = [400, 500, 600, 700];
const yuz = (aile, dosya, alt, kalin, kok) => `@font-face{font-family:"${aile}";font-weight:${kalin};src:url(${kok ? kok + dosya + '-normal.woff2' : 'data:font/woff2;base64,' + fs.readFileSync(path.join(K, `${dosya}-normal.woff2`)).toString('base64')}) format("woff2");unicode-range:${ARALIK[alt]}}`;
const baslik = kok => ALT.map(a => yuz('Cormorant Garamond', `cormorant-garamond-${a}-600`, a, '400 700', kok));
const standart = kok => ALT.flatMap(a => KALIN.map(w => yuz('Inter', `inter-${a}-${w}`, a, w, kok))).concat(baslik(kok)).join('\n');
const css = () => ['latin', 'latin-ext'].flatMap(a => KALIN.map(w => yuz('Fraunces', `fraunces-${a}-${w}`, a, w))).concat(baslik(), KALIN.map(w => yuz('Fraunces', `noto-serif-cyrillic-${w < 600 ? 400 : 700}`, 'cyrillic', w))).join('\n');
module.exports = async p => {
  if (await p.evaluate(() => [...document.fonts].some(f => /Inter/.test(f.family)))) return; // yeni standart zaten yüklü
  await p.addStyleTag({ content: css() }); await p.evaluate(async () => { await Promise.all([...document.fonts].map(f => f.load().catch(() => {}))); await document.fonts.ready; });
};
module.exports.standart = standart;
