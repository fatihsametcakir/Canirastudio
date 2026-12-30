// Telefondaki gerçek yazı tipleri; testler yedek yazı tipiyle ölçünce Rusça taşmaları görmüyordu (Fatih 30 Aralık 01:49). Dosyalar yazi-tipi/ (SIL Open Font License).
// standart(): uygulamanın iki yazı tipi, Inter + Cormorant Garamond; ortak.js her sayfaya kendisi verir.
const fs = require('fs'), path = require('path'); const K = path.join(__dirname, 'yazi-tipi');
const ARALIK = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215', 'latin-ext': 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF,U+20A0-20AB,U+20AD-20C0', cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' };
const ALT = ['latin', 'latin-ext', 'cyrillic'], KALIN = [400, 500, 600, 700];
const yuz = (aile, dosya, alt, kalin, kok) => `@font-face{font-family:"${aile}";font-weight:${kalin};src:url(${kok ? kok + dosya + '-normal.woff2' : 'data:font/woff2;base64,' + fs.readFileSync(path.join(K, `${dosya}-normal.woff2`)).toString('base64')}) format("woff2");unicode-range:${ARALIK[alt]}}`;
const baslik = kok => ALT.map(a => yuz('Cormorant Garamond', `cormorant-garamond-${a}-600`, a, '400 700', kok));
const standart = kok => ALT.flatMap(a => KALIN.map(w => yuz('Inter', `inter-${a}-${w}`, a, w, kok))).concat(baslik(kok)).join('\n');
module.exports = { standart };
