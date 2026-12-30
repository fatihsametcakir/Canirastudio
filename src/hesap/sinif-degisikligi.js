import { S } from '../cekirdek/durum.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { hesaplaOdemeDersTarihleri } from './odeme-ders-tarihleri.js';
import { donemAnahtarlariniHesapla } from './ogrenci-donemleri.js';
import { sinifBulTum, sinifSubeIdsi } from '../sube/sube-siniflari.js';
import { SUBE } from '../sube/sube-verisi.js';

/**
 * @param {string} ogId
 * @param {string} eskiSiId
 * @param {string} yeniSiId
 * @param {Tarih} degisimTarihStr
 * @param {Tarih} [yeniBas]
 */
export async function ogrenciSinifDegistirOdemeleriBol(ogId, eskiSiId, yeniSiId, degisimTarihStr, yeniBas) {
  const _gunT = bugunTarih() < degisimTarihStr ? bugunTarih() : degisimTarihStr,
    _yb = yeniBas && yeniBas > _gunT ? yeniBas : ''; // _gunT: işlemin yapıldığı gün
  const sonuc = { tasinanTam: 0, bolunen: 0, dokunulmayan: 0 };
  const eskiSi = S.siniflar.find(s => s.id === eskiSiId);
  const yeniSi = sinifBulTum(yeniSiId);
  const subeArasi = SUBE.liste.length >= 2 && !!yeniSi && sinifSubeIdsi(eskiSi) !== sinifSubeIdsi(yeniSi);
  const hedefSube = sinifSubeIdsi(yeniSi);
  const kayit = (eskiSi?.kayitlar || []).find(k => k.ogrenciId === ogId);
  if (!kayit || kayit.tip !== 'paket' || !yeniSi) return sonuc;

  const dagilim = hesaplaOdemeDersTarihleri(ogId, eskiSiId, false);

  for (const { od, tarihler, dusum } of dagilim) {
    const _dn = dusum ? dusum.length : 0;
    if (_dn && !od.paketTipi && !tarihler.length) {
      await db.collection('odemeler').doc(od.id).update({ paketTipi: true });
      const _i = S.odemeler.findIndex(o => o.id === od.id);
      if (_i >= 0) S.odemeler[_i] = { ...S.odemeler[_i], paketTipi: true };
    }
    if (od.iade) {
      sonuc.dokunulmayan++;
      continue;
    } // iade kaydı olan ödemeye dokunulmaz
    if (!tarihler.length) {
      sonuc.dokunulmayan++;
      continue;
    }
    const gecmis = tarihler.filter(d => d < degisimTarihStr);
    const kalan = tarihler.filter(d => d >= degisimTarihStr);
    if (!kalan.length) {
      // Tamamen geçmiş — eski sınıfta/eğitmende kalır. Öğrenci kayıttan
      // çıktıktan sonra da bu ödemenin hakediş hesaplarında sayılmaya devam
      // etmesi için "paket" olduğunu ödeme kaydının üzerine de işaretliyoruz
      // (bkz. hesaplaOdemeDersTarihleri / sinifIlgiliOgrenciIdleri).
      if (!od.paketTipi) {
        await db.collection('odemeler').doc(od.id).update({ paketTipi: true });
        const idx = S.odemeler.findIndex(o => o.id === od.id);
        if (idx >= 0) S.odemeler[idx] = { ...S.odemeler[idx], paketTipi: true };
      }
      sonuc.dokunulmayan++;
      continue;
    }
    if (!gecmis.length && !_dn) {
      // Hiç dersi verilmemiş — tamamı yeni sınıfa. Dönem anahtarları YENİ
      // sınıfın kendi numaralandırmasıyla yeniden hesaplanır. Bu, yeni
      // sınıfın dönem sınırını ortadan kesip birden fazla anahtar üretebilir
      // (örn. 4 ders iki farklı döneme bölünebilir) — bu yüzden gerçek ders
      // sayısını dersSayisiOzel ile AYRICA sabitliyoruz, "dönem sayısı × 4"
      // varsayımına güvenmiyoruz (bkz. hesaplaKayit/hesaplaOdemeDersTarihleri).
      const yeniAylarTam = donemAnahtarlariniHesapla(yeniSi, tarihler);
      const notT =
        (od.not ? od.not + ' — ' : '') +
        `Sınıf değişikliği (${formatDate(_gunT)}): ${eskiSi ? eskiSi.ad : '?'} → ${yeniSi.ad} sınıfından taşındı.`;
      const _tamEk = {
        ...(subeArasi ? { subeId: hedefSube } : {}),
        ...(od.manuelKural ? { zincirBas: _yb || degisimTarihStr } : {}),
        ...(_yb ? { dersBas: _yb } : {})
      };
      await db
        .collection('odemeler')
        .doc(od.id)
        .update({
          sinifId: yeniSiId,
          aylar: yeniAylarTam,
          paketTipi: true,
          dersSayisiOzel: tarihler.length,
          not: notT,
          ..._tamEk
        });
      const idx = S.odemeler.findIndex(o => o.id === od.id);
      if (idx >= 0) {
        if (subeArasi)
          S.odemeler.splice(idx, 1); // başka şubeye geçti: bu şubenin görünümünden çıkar
        else
          S.odemeler[idx] = {
            ...S.odemeler[idx],
            sinifId: yeniSiId,
            aylar: yeniAylarTam,
            paketTipi: true,
            dersSayisiOzel: tarihler.length,
            not: notT,
            ..._tamEk
          };
      }
      sonuc.tasinanTam++;
      continue;
    }
    // Dönem ortasında değişiklik — ödemeyi ders sayısına göre orantılı böl.
    // Her parçanın dönem anahtarı, o parçanın ait olduğu sınıfın (eski/yeni)
    // KENDİ numaralandırmasına göre yeniden hesaplanır. Aynı sebepten (dönem
    // sınırı ortadan kesebilir) her iki parçaya da GERÇEK ders sayısını
    // dersSayisiOzel ile sabitliyoruz.
    const eskiAylar = donemAnahtarlariniHesapla(/** @type {Sinif} */ (eskiSi), gecmis);
    const yeniAylar = donemAnahtarlariniHesapla(yeniSi, kalan);
    const eskiTutar = Math.round(((od.tutar || 0) * (gecmis.length + _dn)) / (tarihler.length + _dn));
    const yeniTutar = (od.tutar || 0) - eskiTutar;
    const not_ =
      (od.not ? od.not + ' — ' : '') +
      `Sınıf değişikliği (${formatDate(_gunT)}): ${gecmis.length} ders eski, ${kalan.length} ders yeni sınıfta. (${eskiSi ? eskiSi.ad : '?'} → ${yeniSi.ad})`;
    await db
      .collection('odemeler')
      .doc(od.id)
      .update({ tutar: eskiTutar, aylar: eskiAylar, not: not_, paketTipi: true, dersSayisiOzel: gecmis.length });
    const eskiIdx = S.odemeler.findIndex(o => o.id === od.id);
    if (eskiIdx >= 0)
      S.odemeler[eskiIdx] = {
        ...S.odemeler[eskiIdx],
        tutar: eskiTutar,
        aylar: eskiAylar,
        not: not_,
        paketTipi: true,
        dersSayisiOzel: gecmis.length
      };
    /** @type {Omit<Odeme, 'id'>} */
    const yeniData = {
      ogrenciId: ogId,
      sinifId: yeniSiId,
      tutar: yeniTutar,
      tarih: _gunT,
      ...(_yb ? { dersBas: _yb } : {}),
      yontem: od.yontem || 'nakit',
      odTip: 'aylik',
      aylar: yeniAylar,
      not: not_,
      olusturma: Date.now(),
      tip: 'grup',
      paketTipi: true,
      dersSayisiOzel: kalan.length
    };
    if (subeArasi) yeniData.subeId = hedefSube; // aksi halde o an seçili şubenin etiketi vurulurdu
    const yeniSonuc = await db.collection('odemeler').add(yeniData);
    if (!subeArasi) S.odemeler.push({ ...yeniData, id: yeniSonuc.id }); // şubeler arası: hedef şube görünümünde yoklama/poll ile gelir
    sonuc.bolunen++;
  }
  return sonuc;
}
