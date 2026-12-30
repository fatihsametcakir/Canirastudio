/* Ders Düşme: hangi haktan düşüleceğini planlar ve kaydeder */
import { L3, t } from '../dil/ceviri.js';
import { S } from '../cekirdek/durum.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { onayKendiEposta } from '../onay/onay-talebi.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { dersSiniri } from '../hesap/ders-saati.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';

/** @param {number} n */
export function ddDers(n) {
  return n + ' ' + t('ders');
}
// Önce bellekte dener; hak tam n azalmıyorsa uygun:false
/** @param {string} siId @param {string} ogId @param {number} n */
export function dersDusPlan(siId, ogId, n) {
  var p = ddPlan(siId, ogId, n, true);
  return p && !p.uygun ? ddPlan(siId, ogId, n, false) : p;
} // önce ücretli paket dersi, sonra hediye; o sırayla tam tutmazsa sondan
/** @param {string} siId @param {string} ogId @param {boolean} paketOnce @param {number} n */
function ddPlan(siId, ogId, n, paketOnce) {
  var si = /** @type {Sinif} */ (
      S.siniflar.find(function (x) {
        return x.id === siId;
      })
    ),
    k =
      si &&
      (si.kayitlar || []).find(function (x) {
        return x.ogrenciId === ogId;
      });
  if (!k || k.tip !== 'paket') return null;
  var once = hesaplaKayit(ogId, siId);
  n = Math.floor(Number(n));
  if (!once || !(n >= 1) || n > (once.hak || 0)) return null;
  var man = Math.min(n, Math.max(0, once.manuel || 0)),
    kal = n - man,
    bugun = bugunTarih(),
    eskiK = si.kayitlar,
    eskiO = S.odemeler,
    ods = [],
    sonra = null,
    ucret = 0,
    hed = 0;
  var kayitlar = !man
    ? eskiK
    : eskiK.map(function (x) {
        return x !== k
          ? x
          : Object.assign({}, x, {
              manuelHak: (x.manuelHak || 0) - man,
              manuelGecmis: (x.manuelGecmis || []).concat([
                {
                  tur: 'cikar',
                  adet: -man,
                  tarih: bugun,
                  zaman: Date.now(),
                  sinifId: siId,
                  sinifAdi: si.ad,
                  ekleyen: onayKendiEposta() || null
                }
              ])
            });
      });
  try {
    si.kayitlar = kayitlar;
    var sira = hesaplaOdemeDersTarihleri(ogId, siId).slice().reverse();
    if (paketOnce)
      sira = sira
        .filter(function (x) {
          return !x.od.hediye;
        })
        .concat(
          sira.filter(function (x) {
            return x.od.hediye;
          })
        );
    sira.forEach(function (x) {
      if (kal <= 0) return;
      var al = Math.min(
        kal,
        x.tarihler.filter(function (d) {
          return d >= dersSiniri(si);
        }).length
      );
      if (!al) return;
      if (x.od.hediye) hed += al;
      ucret += ((x.od.tutar || 0) * al) / (x.tarihler.length + (x.dusum ? x.dusum.length : 0));
      ods.push({ id: x.od.id, al: al, yeni: x.tarihler.length + ((x.od.iade && x.od.iade.ders) || 0) - al });
      kal -= al;
    });
    S.odemeler = eskiO.map(function (o) {
      var p = ods.find(function (q) {
        return q.id === o.id;
      });
      return p
        ? Object.assign({}, o, {
            dersSayisiOzel: p.yeni,
            dersDusum: (o.dersDusum || []).concat([{ adet: p.al, tarih: bugun }])
          })
        : o;
    });
    sonra = hesaplaKayit(ogId, siId);
  } finally {
    si.kayitlar = eskiK;
    S.odemeler = eskiO;
  }
  return {
    si: si,
    k: k,
    n: n,
    man: man,
    once: once,
    sonra: sonra,
    kayitlar: kayitlar,
    ods: ods,
    hed: hed,
    ucret: Math.round(ucret),
    uygun: kal === 0 && !!sonra && (sonra.hak || 0) === once.hak - n && !(/** @type {number} */ (sonra.borc) > 0)
  };
}
/** @param {string} siId @param {string} ogId */
export async function dersDusYaz(siId, ogId, n, neden) {
  var p = /** @type {any} */ (dersDusPlan(siId, ogId, n));
  if (!p || !p.uygun)
    throw new Error(
      L3(
        'ders sayısı tutmadı, hiçbir şey değiştirilmedi',
        'the count did not match, nothing was changed',
        'число уроков не сошлось, ничего не изменено'
      )
    );
  var geri = [],
    kim = onayKendiEposta() || null;
  try {
    for (var i = 0; i < p.ods.length; i++) {
      var q = p.ods[i],
        o = /** @type {Odeme} */ (
          S.odemeler.find(function (z) {
            return z.id === q.id;
          })
        );
      var ek = {
        dersSayisiOzel: q.yeni,
        dersDusum: (o.dersDusum || []).concat([
          { adet: q.al, tarih: bugunTarih(), zaman: Date.now(), kim: kim, neden: neden }
        ])
      };
      await db.collection('odemeler').doc(q.id).update(ek);
      geri.push([
        q.id,
        { dersSayisiOzel: o.dersSayisiOzel != null ? o.dersSayisiOzel : null, dersDusum: o.dersDusum || null }
      ]);
      q.ek = ek;
    }
    if (p.man) await db.collection('siniflar').doc(siId).update({ kayitlar: p.kayitlar });
  } catch (e) {
    for (var j = 0; j < geri.length; j++) {
      try {
        await db.collection('odemeler').doc(geri[j][0]).update(geri[j][1]);
      } catch (_) {}
    }
    throw e;
  }
  S.odemeler = S.odemeler.map(function (o) {
    var q = p.ods.find(function (z) {
      return z.id === o.id;
    });
    return q ? Object.assign({}, o, q.ek) : o;
  });
  if (p.man) /** @type {Sinif} */ (p.si).kayitlar = p.kayitlar;
  var ok = await ogrenciOlayEkle(
    ogId,
    siId,
    /** @type {Sinif} */ (p.si).ad,
    'ders_dusuldu',
    null,
    null,
    Object.assign(
      {
        dusum: {
          adet: n,
          once: p.once.hak,
          sonra: /** @type {HakSonucu} */ (p.sonra).hak || 0,
          neden: neden,
          paket: n - p.man - p.hed,
          hediye: p.hed
        }
      },
      p.man ? { manuel: { tur: 'cikar', adet: -p.man } } : {}
    )
  );
  if (!ok)
    showToast(
      L3(
        'Ders düşüldü ama geçmişe yazılamadı',
        'Lessons removed but not written to history',
        'Уроки списаны, но не записаны в историю'
      ),
      'error'
    );
  _poll('odemeler');
  _poll('siniflar');
  return p;
}
