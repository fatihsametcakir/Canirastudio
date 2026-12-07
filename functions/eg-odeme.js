/**
 * Eğitmen paneli: yönetici uygulamasıyla aynı kurallar (index.html ile eşleşmeli).
 *  - odemeDurumEkle: dönem satırına ödeme durumu. Yönetici "ödendi" işaretlerken tutarı da saklar
 *    (egOdemeler / egOdemeTutarlari, anahtar `sinifId|dönemIdx|eğitmenId`). Sonradan tutar değişirse fark
 *    bir sonraki dönem ödemesinde eklenir/düşülür (index.html: egTutarFarklari / egFarkMetin).
 *  - ozelPayAlirMi: özel ders paketinde komisyonu kim alır (index.html: ozelKalemKomisyon).
 */
const pctOf = (e) => {
  if (!e) return null;
  if (e.basEgitmen) return 100;
  if (e.ozelPayPct === undefined || e.ozelPayPct === null || e.ozelPayPct === '') return null;
  const v = Number(e.ozelPayPct);
  return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : null;
};

// giderDoclari: ilk şube + diğer şubelerin gider ayarları (anahtarlar sınıf id'si içerdiği için birleştirilebilir)
function odemeDurumEkle(siniflar, E, basEgitmen, giderDoclari, bugunStr) {
  const ode = {}, tut = {};
  (giderDoclari || []).forEach((g) => { Object.assign(ode, (g && g.egOdemeler) || {}); Object.assign(tut, (g && g.egOdemeTutarlari) || {}); });
  return (siniflar || []).map((k) => ({
    ...k,
    donemler: (k.donemler || []).map((d) => {
      const r = { ...d };
      if (basEgitmen || !(d.pay > 0)) return r; // baş eğitmenin kâr payı "ödenmez", durum yok
      const a = k.id + '|' + d.i + '|' + E;
      if (ode[a]) {
        r.durum = 'odendi';
        if (tut[a] !== undefined && tut[a] !== null && Number.isFinite(Number(tut[a]))) {
          const odenen = Math.round(Number(tut[a])), fark = Math.round(d.pay) - odenen;
          if (Math.abs(fark) >= 1) { r.odenen = odenen; r.fark = fark; }
        }
      } else if (d.bitis && d.bitis < bugunStr) r.durum = 'bekliyor'; // dönem bitti, ödeme günü geldi
      return r;
    }),
  }));
}

// Yöneticideki gibi: pakette baş eğitmen varsa kâr baş eğitmenindir; yoksa yüzdesi tanımlı İLK eğitmen alır
function ozelPayAlirMi(paket, E, egMap) {
  const egs = (paket.egitmenIds || []).map((i) => egMap[i]).filter(Boolean);
  const ben = egMap[E];
  if (!ben) return false;
  if (ben.basEgitmen) return egs.some((e) => e.id === E);
  if (egs.some((e) => e.basEgitmen)) return false;
  const ilk = egs.find((e) => pctOf(e) !== null);
  return !!ilk && ilk.id === E;
}

module.exports = { odemeDurumEkle, ozelPayAlirMi, pctOf };
