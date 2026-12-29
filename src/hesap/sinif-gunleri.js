import { S } from '../cekirdek/durum.js';
import { bugunTarih, otTarihStr } from '../cekirdek/tarih.js';
import { GUN_MAP } from '../takvim/gunler.js';

// bu aydan kaç ay ileri/geri
// Sınıfın ders günü JS dayOfWeek değeri
// ── SINIF GÜNÜ GEÇMİŞİ ─────────────────────────────────────────────────────
/** @param {Date} d */
export function _gunStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
/** @param {Sinif} si @returns {GunDilimi[] | null} */
export function sinifGunSegmentleri(si) {
  const gec = (si.gunGecmisi || [])
    .filter(x => x && x.gun && x.bitis)
    .slice()
    .sort((a, b) => a.bitis.localeCompare(b.bitis));
  if (!gec.length) return null;
  const gn = /** @param {string} g */ g => {
    const n = sinifGunNo({ gun: g });
    return n >= 0 ? n : 1;
  };
  const segs = gec.map(x => /** @type {GunDilimi} */ ({ gunNo: gn(x.gun), bitis: x.bitis, bas: null }));
  const gsn = sinifGunNo(si);
  segs.push({ gunNo: gsn >= 0 ? gsn : 1, bitis: null, bas: null });
  const pzt = /** @param {Date} d */ d => {
    const x = new Date(d);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return _gunStr(x);
  };
  for (let k = 1; k < segs.length; k++) {
    const pv = segs[k - 1];
    const son = new Date(pv.bitis + 'T00:00:00');
    while (son.getDay() !== pv.gunNo) son.setDate(son.getDate() - 1);
    const c = new Date(pv.bitis + 'T00:00:00');
    c.setDate(c.getDate() + 1);
    while (c.getDay() !== segs[k].gunNo) c.setDate(c.getDate() + 1);
    if (pzt(c) === pzt(son)) c.setDate(c.getDate() + 7); // aynı hafta ikinci ders yapılmaz
    segs[k].bas = c;
  }
  return segs;
}
// tarihStr'den itibaren (dahil) ilk ders günü
/** @param {Sinif} si @param {Tarih} tarihStr @param {number} dersGunu @returns {Date} */
export function sinifIlkDers(si, tarihStr, dersGunu) {
  const p = tarihStr.split('-');
  const d = new Date(+p[0], +p[1] - 1, +p[2]);
  const segs = sinifGunSegmentleri(si);
  if (!segs) {
    const fark = (dersGunu - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + fark);
    return d;
  }
  for (const sg of segs) {
    if (sg.bitis && tarihStr > sg.bitis) continue;
    let c = new Date(d);
    if (sg.bas && c < sg.bas) c = new Date(sg.bas);
    while (c.getDay() !== sg.gunNo) c.setDate(c.getDate() + 1);
    if (!sg.bitis || _gunStr(c) <= sg.bitis) return c;
  }
  return d;
}
// bir ders gününden sonraki ders günü (tatil/iptal bu fonksiyonda yok sayılır)
/** @param {Sinif} si @param {Date} t @returns {Date} */
export function sinifSonrakiDers(si, t) {
  const n = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  n.setDate(n.getDate() + 7);
  const segs = sinifGunSegmentleri(si);
  if (!segs) return n;
  const ts = _gunStr(t);
  const k = segs.findIndex(sg => (!sg.bitis || ts <= sg.bitis) && (!sg.bas || t >= sg.bas));
  if (k < 0) return n;
  const sg = segs[k];
  if (!sg.bitis || _gunStr(n) <= sg.bitis) return n;
  return segs[k + 1] ? new Date(/** @type {Date} */ (segs[k + 1].bas)) : n;
}
// O tarihte sınıfın ders günü (haftanın günü no); ders olmayan boşluk günleri için -1
/** @param {Sinif} si @param {Tarih} tarihStr */
export function sinifGunTarihte(si, tarihStr) {
  const segs = sinifGunSegmentleri(si);
  if (!segs) return sinifGunNo(si);
  const d = new Date(tarihStr + 'T00:00:00');
  for (const sg of segs) {
    if (sg.bitis && tarihStr > sg.bitis) continue;
    if (sg.bas && d < sg.bas) return -1;
    return sg.gunNo;
  }
  return sinifGunNo(si);
}
/** @param {Pick<Sinif, 'gun'>} si */
export function sinifGunNo(si) {
  let g = (si.gun || '').trim();
  if (g.normalize) g = g.normalize('NFC'); // farklı klavye/kaynaklardan gelen Unicode kodlama farklarını eşitle
  g = g.toLowerCase();
  /** @type {Record<string, number>} */
  const esnekMap = {
    pazartesi: 1,
    monday: 1,
    sali: 2,
    salı: 2,
    tuesday: 2,
    carsamba: 3,
    çarşamba: 3,
    wednesday: 3,
    persembe: 4,
    perşembe: 4,
    thursday: 4,
    cuma: 5,
    friday: 5,
    cumartesi: 6,
    saturday: 6,
    pazar: 0,
    sunday: 0
  };
  if (esnekMap.hasOwnProperty(g)) return esnekMap[g];
  return /** @type {Record<string, number>} */ (GUN_MAP)[g] ?? -1;
}
// Bir sınıfın en son N ders tarihini (tatiller hariç), en yeniden eskiye doğru döndürür
/** @param {Sinif} si @param {number} n */
export function sinifSonDersTarihleri(si, n) {
  const gunNo = sinifGunNo(si);
  /** @type {Tarih[]} */
  const tarihler = [];
  if (gunNo < 0) return tarihler;
  let d = new Date(bugunTarih() + 'T00:00:00');
  d.setDate(d.getDate() - 1); // bugünü hariç tut — sadece kesinlikle geçmiş dersleri say
  while (d.getDay() !== gunNo) d.setDate(d.getDate() - 1);
  let guvenlik = 0;
  while (tarihler.length < n && guvenlik < 80) {
    const ts = otTarihStr(d);
    if (!S.tatiller.some(tt => tt.tarih === ts) && !(si.iptalTarihleri || []).includes(ts)) tarihler.push(ts);
    d.setDate(d.getDate() - 7);
    guvenlik++;
  }
  return tarihler;
}
