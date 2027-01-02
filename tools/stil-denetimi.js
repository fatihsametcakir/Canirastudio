// Stil zorlaması (teknik adı: CSS !important override) sayısı ARTAMAZ. Yeni kural eskisini zorlayarak değil, doğru yere yazılarak kazanır:
// önce aynı öğeyi yazan kural bulunur ve düzeltilir. Azaldıysa TAVAN aşağı çekilir.
const fs = require('fs'), path = require('path');
const TAVAN = 613, ST = path.join(__dirname, '..', 'src', 'stil');
const dosyalar = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => (x.isDirectory() ? dosyalar(path.join(d, x.name)) : x.name.endsWith('.css') ? [path.join(d, x.name)] : []));
function kos() {
  const say = dosyalar(ST).map(f => [path.relative(ST, f), (fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/!important/g) || []).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), n = say.reduce((t, x) => t + x[1], 0), hatalar = [];
  if (n > TAVAN) hatalar.push(`  ✗ stil zorlaması ${TAVAN} → ${n} oldu (en çok: ${say.slice(0, 5).map(x => x.join(' ')).join(', ')}). Yeni '!important' yazma, var olan kuralı düzelt.`);
  return { hatalar, ozet: `${n} zorlama (tavan ${TAVAN})` + (n < TAVAN ? `; azaldı, TAVAN ${n} yapılabilir` : '') };
}
module.exports = { kos };
if (require.main === module) { const r = kos(); console.log(r.hatalar.length ? r.hatalar.join('\n') : '✓ stil denetimi: ' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); }
