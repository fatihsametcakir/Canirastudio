import { kisiAdi } from './kisi-adi.js';
import { S } from '../cekirdek/durum.js';
import { alanDene, listeDene } from '../cekirdek/havuz.js';
import { bugunTarih, formatDateTamYil } from '../cekirdek/tarih.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { bugunTarihDe, dersSiniri } from '../hesap/ders-saati.js';
import { ogrenciDonukAraliklariniHesapla, tarihDondurulmusMu } from '../hesap/dondurma-kurallari.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import {
  PASIF_ARTI_KURAL_TARIHI,
  ogrenciPasifAraliklari,
  pasifArtiManuel,
  pasifUzunMu
} from '../hesap/pasif-kurallari.js';
import { sinifSonrakiDers } from '../hesap/sinif-gunleri.js';

// Günü geçtiği halde yeni ödemeyle geri gelen manuel dersler (yalnızca RAPOR; hak hesabını değiştirmez).
// İki ücretli paket arasında kalan geçmiş ders günleri manuel derslerin kullanıldığı günlerdir; hesap ise manuelleri hep son paketin arkasına koyar.
/** @param {string} ogId @param {Sinif} si @param {Kayit} k */
export function manuelGeriGelen(ogId, si, k) {
  if (k.tip !== 'paket' || !(/** @type {any} */ (k.manuelHak) > 0 || (k.manuelGecmis || []).length)) return null;
  const dg = hesaplaOdemeDersTarihleri(ogId, si.id).filter(x => x.tarihler && x.tarihler.length);
  if (dg.length < 2) return null;
  const bugun = dersSiniri(si),
    pasifAr = ogrenciPasifAraliklari(ogId, si.id) || [],
    donuk = ogrenciDonukAraliklariniHesapla(ogId, si.id);
  const tatil = new Set([...(S.tatiller || []).map(t => t.tarih), ...(si.iptalTarihleri || [])]);
  let kes = '';
  pasifAr.forEach(a => {
    if (pasifUzunMu(a) && a[1] >= PASIF_ARTI_KURAL_TARIHI && a[1] > kes) kes = a[1];
  });
  // Pasif olduğu günlerde manuel kullanılmış sayılmaz. ogrenciPasifAraliklari yalnız 10 Aralık ve sonrasını verir; burada ESKİ pasif aralıkları da gerekir (Akın, 24 Aralık)
  const tumPasif = pasifAr.map(a => /** @type {Aralik} */ ([a[0], a[1]]));
  {
    let bas = null;
    (S.ogrenciGecmisi || [])
      .filter(e => e.ogrenciId === ogId && (e.olay === 'pasif' || e.olay === 'aktif') && e.tarih)
      .sort((x, y) => x.tarih.localeCompare(y.tarih) || (x.olusturma || 0) - (y.olusturma || 0))
      .forEach(e => {
        if (e.olay === 'pasif') {
          if (bas == null) bas = e.tarih;
        } else if (bas != null) {
          tumPasif.push([bas, e.tarih]);
          bas = null;
        }
      });
  }
  const kalanM = Math.max(0, kes ? pasifArtiManuel(k, kes) : k.manuelHak || 0);
  // Giriş kayıtları: öğrenci geçmişi ya da kayıttaki manuelGecmis (hangisi daha doluysa)
  /** @param {number | string | undefined} z */
  const gun = z => (z ? bugunTarihDe(new Date(z)) : '');
  const a1 = (S.ogrenciGecmisi || [])
    .filter(
      e =>
        e.ogrenciId === ogId &&
        e.sinifId === si.id &&
        e.olay === 'hak_degisti' &&
        /ders hakkı \(manuel\)/.test(e.ozet || '')
    )
    .map(e => ({
      adet: parseInt(e.ozet, 10) || 0,
      tarih: e.tarih || gun(e.olusturma),
      zaman: e.olusturma || 0,
      kim: e.kullanici || ''
    }));
  const a2 = (k.manuelGecmis || []).map(e => ({
    adet: e.adet || 0,
    tarih: e.tarih || gun(e.zaman),
    zaman: e.zaman || 0,
    kim: e.ekleyen || ''
  }));
  const giris = (a1.length >= a2.length ? a1 : a2).sort((x, y) => (x.zaman || 0) - (y.zaman || 0));
  // Boşluğu kapatan ödemeden SONRA elle düşülenler düzeltme sayılır: fazla dersten mahsup edilir
  let kapanis = '';
  for (let i = 1; i < dg.length; i++) {
    const a = dg[i - 1].tarihler,
      b = dg[i].tarihler[0],
      od = dg[i].od;
    if (!od.manuelKural && bugunTarihDe(sinifSonrakiDers(si, new Date(a[a.length - 1] + 'T00:00:00'))) < b) {
      kapanis = od.tarih || '';
      break;
    }
  }
  let duzeltme = 0,
    yeniDuzeltme = 0,
    birim = [];
  // 23 Aralık ve sonrasındaki +/− girişleri TOPLAMIYLA sayılır: önce +3 sonra −8 ile önce −8 sonra +3 aynıdır (Adem Bey, 24 Aralık)
  const yB = kapanis > '2026-12-23' ? kapanis : '2026-12-23',
    yeniG = kapanis ? giris.filter(e => e.tarih >= yB) : [],
    yNet = yeniG.reduce((t, e) => t + e.adet, 0);
  // ödemeden sonra, 23 Aralık'tan önce: aynı GÜN eklenip geri alınan ders de toplamıyla sayılır
  const gunluk = {},
    once = [];
  giris
    .filter(e => !yeniG.includes(e))
    .forEach(e => {
      if (!kapanis || e.tarih < kapanis) {
        once.push(e);
        return;
      }
      if (!gunluk[e.tarih]) once.push((gunluk[e.tarih] = { adet: 0, tarih: e.tarih }));
      gunluk[e.tarih].adet += e.adet;
    });
  once.concat(yNet ? [{ adet: yNet, tarih: yeniG[yeniG.length - 1].tarih }] : []).forEach(e => {
    if (e.adet < 0 && kapanis && e.tarih >= kapanis) {
      duzeltme -= e.adet;
      if (e.tarih >= '2026-12-23') yeniDuzeltme -= e.adet;
      return;
    }
    for (let i = 0; i < e.adet; i++) birim.push(e.tarih || '');
    for (let i = 0; i > e.adet; i--) birim.pop();
  });
  const eff = kalanM + duzeltme;
  if (!(eff > 0)) return null;
  const kayitsiz = Math.max(0, eff - birim.length);
  if (kes) birim = birim.filter(d => d >= kes);
  while (birim.length > eff) birim.shift();
  while (birim.length < eff) birim.unshift('');
  const gunler = [];
  let belirsiz = 0; // belirsiz: veriliş tarihi kayıtlı olmayan manuelle eşleşen gün
  for (let i = 1; i < dg.length && birim.length; i++) {
    const o = dg[i - 1].od;
    if ((o.odTip === 'tekders' && !o.hediye) || dg[i].od.manuelKural) continue; // geldikçe ödeyen: aradaki günler kullanım sayılmaz
    const son = dg[i - 1].tarihler[dg[i - 1].tarihler.length - 1],
      ilk = dg[i].tarihler[0];
    let t = sinifSonrakiDers(si, new Date(son + 'T00:00:00')),
      g = 0;
    while (g++ < 400 && birim.length) {
      const d = bugunTarihDe(t);
      if (d >= ilk || d >= bugun) break;
      if (d >= kes && !tatil.has(d) && !tarihDondurulmusMu(donuk, d) && !tarihDondurulmusMu(tumPasif, d)) {
        const j = birim.findIndex(b => b <= d);
        if (j > -1) {
          if (!birim[j]) belirsiz++;
          birim.splice(j, 1);
          gunler.push(d);
        }
      }
      t = sinifSonrakiDers(si, t);
    }
  }
  if (!gunler.length && !yeniDuzeltme) return null;
  const h = hesaplaKayit(ogId, si.id),
    asil = k.manuelHak;
  let y;
  let fazla = gunler.length - duzeltme;
  // Haksız düşülen, sonradan 1–3 hediye ders olarak geri verildiyse eksik sayılmaz (Akın, 24 Aralık)
  if (fazla < 0)
    fazla = Math.min(
      0,
      fazla +
        dg
          .filter(
            x =>
              x.od.hediye &&
              (x.od.dersSayisiOzel || 4) < 4 &&
              ((x.od.tarih || '') >= '2026-12-23' || gun(x.od.olusturma) >= '2026-12-23')
          )
          .reduce((t, x) => t + x.tarihler.length, 0)
    );
  if (!fazla || (fazla < 0 && !yeniDuzeltme)) return null;
  y = alanDene(k, { manuelHak: Math.max(0, kalanM - fazla) }, () => hesaplaKayit(ogId, si.id));
  const net = x => (x.hak > 0 ? x.hak : -(x.borc || 0));
  if (net(h) <= 0 && net(y) <= -4) return null; // kullanılabilir dersi yok ve −4 gerçek öğrencide olmaz (Fatih'in kuralı): listelenmez (Volkan, 24 Aralık)
  return { h, y, simdi: net(h), olmasi: net(y), gunler, giris, kayitsiz, duzeltme, belirsiz };
}
export function manuelGeriMetin(x) {
  /** @param {SayiYaziOlabilir} n */
  const yaz = (h, n) => {
    const m = h.manuel > 0 ? h.manuel : 0,
      p = Math.max(0, (h.hak || 0) - m);
    const d =
      (p && m) || m
        ? ' (' + p + ' ' + L3('paket', 'package', 'пакет') + ' + ' + m + ' ' + L3('manuel', 'manual', 'вручную') + ')'
        : '';
    return String(n).replace('-', '−') + d;
  };
  const g = {};
  x.giris.forEach((/** @type {DersDusum} */ e) => {
    const a = (e.tarih || '') + '|' + e.kim;
    g[a] = (g[a] || 0) + e.adet;
  });
  const gl = Object.keys(g)
    .filter(a => g[a])
    .map(a => {
      const i = a.indexOf('|'),
        t = a.slice(0, i),
        kim = a.slice(i + 1);
      return (
        (g[a] > 0 ? '+' : '−') +
        Math.abs(g[a]) +
        ' · ' +
        (t ? formatDateTamYil(t) : L3('tarih yok', 'no date', 'без даты')) +
        ' · ' +
        (kisiAdi(kim) || L3('giren kayıtlı değil', 'user not recorded', 'автор не записан'))
      );
    });
  if (x.kayitsiz)
    gl.push(
      x.kayitsiz +
        ' ' +
        L3('manuel dersin giriş kaydı yok', 'manual lessons have no entry record', 'ручных уроков без записи о вводе')
    );
  return (
    L3('Şu an: ', 'Now: ', 'Сейчас: ') +
    yaz(x.h, x.simdi) +
    '\n' +
    L3('Olması gereken: ', 'Should be: ', 'Должно быть: ') +
    yaz(x.y, x.olmasi) +
    '\n' +
    (x.simdi < x.olmasi
      ? L3(
          'ELLE FAZLA DÜŞÜLMÜŞ, eksik: ',
          'REMOVED TOO MANY by hand, missing: ',
          'СНЯТО ЛИШНЕЕ вручную, не хватает: '
        ) +
        (x.olmasi - x.simdi)
      : L3('Fazla görünen: ', 'Shown in excess: ', 'Лишние: ') + (x.simdi - x.olmasi)) +
    '\n' +
    (x.duzeltme ? L3('Elle düşülen: ', 'Removed by hand: ', 'Снято вручную: ') + x.duzeltme + '\n' : '') +
    (x.belirsiz
      ? L3(
          'KESİN DEĞİL: ' +
            x.belirsiz +
            ' manuel dersin veriliş tarihi kayıtlı değil, düşmeden önce öğrencinin geçmişine bakın',
          'NOT CERTAIN: ' +
            x.belirsiz +
            ' manual lessons have no entry date, check the student history before removing',
          'НЕ ТОЧНО: у ' + x.belirsiz + ' ручных уроков нет даты ввода, проверьте историю ученика перед снятием'
        ) + '\n'
      : '') +
    L3('Günü geçen manuel dersler: ', 'Manual lessons already passed: ', 'Прошедшие ручные уроки: ') +
    (x.gunler.length ? x.gunler.map(formatDateTamYil).join(', ') : L3('yok', 'none', 'нет')) +
    '\n' +
    L3('Manuel girişler: ', 'Manual entries: ', 'Ввод вручную: ') +
    gl.join(' ; ')
  );
}
// 4 haftadan uzun pasif kalıp dönen öğrencide 2. ve sonraki ödeme/hediye öncekinin üstüne binmişse kaybolan dersler (yalnızca RAPOR)
/** @param {string} ogId @param {string} siId */
export function donenEksikDersler(ogId, siId) {
  // {simdi,olmasi} ya da null: binen ödemeler geçici olarak öncekine eklenip hak yeniden hesaplanır
  const uz = (ogrenciPasifAraliklari(ogId) || []).filter(
    a => pasifUzunMu(a) && a[1] >= PASIF_ARTI_KURAL_TARIHI && a[1] <= bugunTarih()
  );
  if (!uz.length) return null;
  const don = /** @type {string} */ (
      uz
        .map(a => a[1])
        .sort()
        .pop()
    ),
    grup = [];
  let bindi = false,
    son = '';
  hesaplaOdemeDersTarihleri(ogId, siId)
    .filter(x => x.tarihler.length && (x.od.tarih || '') >= don)
    .forEach(x => {
      const n = x.tarihler.length,
        g = grup[grup.length - 1];
      if (g && x.tarihler[0] <= son) {
        g.n += n;
        g.sil.push(x.od.id);
        bindi = true;
      } else grup.push({ id: x.od.id, n, sil: [] });
      if (x.tarihler[n - 1] > son) son = x.tarihler[n - 1];
    });
  if (!bindi) return null;
  const net = (/** @type {HakSonucu | null} */ h) => (h ? (h.hak > 0 ? h.hak : -(h.borc || 0)) : 0),
    simdi = net(hesaplaKayit(ogId, siId));
  const sil = new Set(grup.flatMap(g => g.sil));
  const olmasi = listeDene(
    'odemeler',
    S.odemeler
      .filter(o => !sil.has(o.id))
      .map(o => {
        const g = grup.find(x => x.id === o.id && x.sil.length);
        return g ? { ...o, dersSayisiOzel: g.n, iade: null } : o;
      }),
    () => net(hesaplaKayit(ogId, siId))
  );
  return olmasi > simdi ? { simdi, olmasi } : null;
}
