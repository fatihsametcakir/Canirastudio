import { ozelSaatDurumu } from '../ozel-ders/ders-planlama.js';
import { srvMsg } from '../ortak/sunucu.js';
import { S } from '../cekirdek/durum.js';
import { alanYaz, kayitCikar, kayitEkle } from '../cekirdek/havuz.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { egTab } from '../egitmen-paneli/panel.js';
import { sinifDonemPayHesapla } from '../hesap/hak-edis.js';
import { egOzelPayPct, ozelGelirKalemleri, ozelPaketAktifMi } from '../hesap/ozel-ders.js';
import { sinifDonemAraligi, sinifGuncelDonemIndex } from '../hesap/sinif-donemleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { demoGiris } from '../portal/portal.js';
import { studyoListe, studyoSube, subeStudyolariAktif } from '../sube/studyo-verisi.js';
import { ata_egApi, egApi, egVeriYerlestir } from '../egitmen-paneli/sunucu.js';
import { drawerKapat } from '../ortak/yan-menu.js';
import { GIDER_AYARLARI } from '../parametre/gider-verisi.js';

/* TEST: portal / eğitmen paneli önizleme düğmeleri */
function testEgVeri() {
  var eg =
    (TEST_EG_ID &&
      (S.egitmenler || []).find(function (e) {
        return e.id === TEST_EG_ID;
      })) ||
    (S.egitmenler || []).find(function (e) {
      return e.durum !== 'pasif' && !e.basEgitmen;
    }) ||
    (S.egitmenler || [])[0];
  if (!eg) return null;
  var sin = (S.siniflar || []).filter(function (s) {
    return s.egitmenId === eg.id || s.egitmen2Id === eg.id;
  });
  var ogS = {};
  var egAd = {};
  (S.egitmenler || []).forEach(function (e) {
    egAd[e.id] = e.ad;
  });
  var siniflar = sin.map(function (s) {
    var ks = s.kayitlar || [];
    ks.forEach(function (k) {
      (ogS[k.ogrenciId] = ogS[k.ogrenciId] || []).push({
        id: s.id,
        ad: s.ad,
        kayitli: true,
        dondu: !!k.donduruldu
      });
    });
    return {
      id: s.id,
      ad: s.ad,
      gun: s.gun,
      saat: s.saat,
      durum: s.durum || 'aktif',
      paket: s.paket,
      tekders: s.tekders,
      egitmenId: s.egitmenId || null,
      egitmen2Id: s.egitmen2Id || null,
      egitmenAdlari: [s.egitmenId, s.egitmen2Id]
        .filter(Boolean)
        .map(function (i) {
          return egAd[i];
        })
        .filter(Boolean),
      ogrenciIdler: ks.map(function (k) {
        return k.ogrenciId;
      }),
      iptalTarihleri: (s.iptalTarihleri || []).slice(),
      telafiler: (s.telafiler || []).map(function (x) {
        return { id: x.id, tarih: x.tarih, saat: x.saat || '', tur: x.tur || 'ayri' };
      })
    };
  });
  var ogr = (S.ogrenciler || [])
    .filter(function (o) {
      return ogS[o.id];
    })
    .map(function (o) {
      return Object.assign({}, o, { siniflar: ogS[o.id] });
    });
  // Sunucudaki egitmenVeri ile aynı süzme: yalnızca bu eğitmenin paketleri/dersleri, ücret alanı yok
  var ogV = function (o) {
    return {
      id: o.id,
      ad: o.ad || '',
      soyad: o.soyad || '',
      cinsiyet: o.cinsiyet || '',
      tel: String(o.tel || '').replace(/\D/g, ''),
      durum: o.durum || 'aktif',
      asistan: !!o.asistan
    };
  };
  var ozP = (S.ozelPaketler || [])
    .filter(function (p) {
      return (
        (p.egitmenIds || []).indexOf(eg.id) >= 0 &&
        (S.ogrenciler || []).some(function (o) {
          return o.id === p.ogrenciId;
        })
      );
    })
    .map(function (p) {
      return {
        id: p.id,
        ogrenciId: p.ogrenciId,
        toplamSaat: p.toplamSaat || 0,
        yapilanSaat: p.yapilanSaat || 0,
        tarih: p.tarih || '',
        aktif: ozelPaketAktifMi(p)
      };
    });
  var ozS = (S.ozelSeanslar || [])
    .filter(function (x) {
      return (
        x.egitmenId === eg.id &&
        (S.ogrenciler || []).some(function (o) {
          return o.id === x.ogrenciId;
        })
      );
    })
    .map(function (x) {
      return {
        id: x.id,
        ogrenciId: x.ogrenciId,
        paketId: x.paketId || null,
        tarih: x.tarih,
        saat: x.saat,
        sure: x.sure || 1,
        dusuldu: !!x.dusuldu,
        studyo: x.studyo || 1
      };
    });
  var ozDolu = (S.ozelSeanslar || [])
    .filter(function (x) {
      return x.egitmenId !== eg.id && x.tarih && x.saat;
    })
    .map(function (x) {
      return { tarih: x.tarih, saat: x.saat, sure: x.sure || 1, studyo: x.studyo || 1 };
    });
  var ozStd = studyoListe()
    .map(function (x) {
      return { id: String(x.id), ad: x.ad, grup: '' };
    })
    .concat(
      subeStudyolariAktif().map(function (x) {
        return { id: 'b' + x.id, ad: x.ad, grup: (studyoSube() || {}).ad || '' };
      })
    );
  var ozIds = {};
  ozP.forEach(function (p) {
    ozIds[p.ogrenciId] = 1;
  });
  ozS.forEach(function (x) {
    ozIds[x.ogrenciId] = 1;
  });
  var ozO = Object.keys(ozIds).map(function (id) {
    return ogV(
      (S.ogrenciler || []).find(function (o) {
        return o.id === id;
      })
    );
  });
  return {
    egitmen: { id: eg.id, ad: eg.ad, basEgitmen: !!eg.basEgitmen },
    siniflar: siniflar,
    ogrenciler: ogr,
    paketler: ozP,
    seanslar: ozS,
    studyolar: ozStd,
    doluSeanslar: ozDolu,
    ozelOgrenciler: ozO,
    gelir: testEgGelir(eg),
    ozelGelir: testEgOzelGelir(eg),
    tatiller: (S.tatiller || []).map(function (t) {
      return { tarih: t.tarih, ad: t.ad || '' };
    })
  };
}
// Eğitmen paneli önizlemesinde sunucu yok: ders planlama/düzenleme/silme istekleri test veritabanına doğrudan yazılır (sunucudaki denetimlerin yerel karşılığı)
let TEST_EG_GERCEK_API = null;
export function testEgApiKur() {
  if (TEST_EG_GERCEK_API) return;
  TEST_EG_GERCEK_API = egApi;
  ata_egApi(async function (islem, ek) {
    ek = ek || {};
    var v = testEgVeri();
    if (!v) throw new Error('Eğitmen yok');
    var egId = v.egitmen.id;
    var dk = function (x) {
      var m = /^(\d{1,2}):(\d{2})/.exec(x || '');
      return m ? +m[1] * 60 + +m[2] : null;
    };
    var cak = function (tarih, saat, sure, haric, studyo) {
      var b0 = /** @type {number} */ (dk(saat)),
        b1 = b0 + Math.round((sure || 1) * 60);
      var sonuc = null;
      (S.ozelSeanslar || []).forEach(function (x) {
        if (x.id === haric || x.tarih !== tarih || x.saat == null) return;
        var c0 = /** @type {number} */ (dk(x.saat)),
          c1 = c0 + Math.round((x.sure || 1) * 60);
        if (!(b0 < c1 && c0 < b1)) return;
        if (String(x.studyo || 1) === String(studyo)) sonuc = 'studyo';
        else if (x.egitmenId === egId && !sonuc) sonuc = 'kendi';
      });
      return sonuc;
    };
    var hata = function (c) {
      return new Error(
        c === 'studyo'
          ? 'Bu saatte seçtiğiniz stüdyo dolu. Başka bir stüdyo ya da saat seçin.'
          : 'Bu saatte başka bir dersiniz var.'
      );
    };
    var yetmez = function (/** @type {string} */ og, /** @type {number} */ sure, /** @type {string | null} */ haric) {
      var d = ozelSaatDurumu(og, sure, haric);
      if (d && d.eksik > 0)
        throw new Error(
          srvMsg(
            'Pakette ' +
              d.kalan +
              ' saat kaldı, bu ' +
              (d.diger ? 'dersle birlikte planlı dersler' : 'ders') +
              ' ' +
              d.toplam +
              ' saat. Önce yönetimin yeni paket girmesi gerekir.'
          )
        );
    };
    if (islem === 'e_veri') return v;
    if (islem === 'e_planla') {
      var paket = (S.ozelPaketler || []).filter(function (p) {
        return p.ogrenciId === ek.ogrenciId && (p.egitmenIds || []).indexOf(egId) >= 0 && ozelPaketAktifMi(p);
      })[0];
      if (!paket) throw new Error('Bu öğrencinin aktif özel ders paketi yok.');
      var c = cak(ek.tarih, ek.saat, ek.sure, null, ek.studyo);
      if (c) throw hata(c);
      yetmez(ek.ogrenciId, ek.sure, null);
      var yeni = {
        ogrenciId: ek.ogrenciId,
        egitmenId: egId,
        paketId: paket.id,
        tarih: ek.tarih,
        saat: ek.saat,
        sure: ek.sure,
        studyo: /^b/.test(String(ek.studyo)) ? String(ek.studyo) : Number(ek.studyo),
        dusuldu: false,
        olusturma: Date.now(),
        kaynak: 'egitmen'
      };
      var r = await db.collection('ozelSeanslar').add(yeni);
      kayitEkle('ozelSeanslar', Object.assign({ id: r.id }, yeni));
      try {
        _poll('ozelSeanslar');
      } catch (e) {}
      return { ok: true };
    }
    if (islem === 'e_plan_duzenle') {
      var sx = S.ozelSeanslar.find(function (x) {
        return x.id === ek.id;
      });
      if (!sx) throw new Error('Ders bulunamadı.');
      var c2 = cak(ek.tarih, ek.saat, ek.sure, ek.id, ek.studyo);
      if (c2) throw hata(c2);
      if (ek.sure > (sx.sure || 1)) yetmez(sx.ogrenciId || '', ek.sure, ek.id);
      var alan = {
        tarih: ek.tarih,
        saat: ek.saat,
        sure: ek.sure,
        studyo: /^b/.test(String(ek.studyo)) ? String(ek.studyo) : Number(ek.studyo)
      };
      await db.collection('ozelSeanslar').doc(ek.id).update(alan);
      alanYaz(sx, alan);
      try {
        _poll('ozelSeanslar');
      } catch (e) {}
      return { ok: true };
    }
    if (islem === 'e_plan_sil') {
      await db.collection('ozelSeanslar').doc(ek.id).delete();
      kayitCikar('ozelSeanslar', x => x.id === ek.id);
      try {
        _poll('ozelSeanslar');
      } catch (e) {}
      return { ok: true };
    }
    return TEST_EG_GERCEK_API(islem, ek);
  });
}
export function testEgOnizle() {
  var v = testEgVeri();
  if (!v) {
    showToast('Eğitmen yok');
    return;
  }
  testEgApiKur();
  egVeriYerlestir(v);
  try {
    drawerKapat(true);
  } catch (e) {}
  document.body.classList.add('portal-modu');
  document.getElementById('egitmen-screen').style.display = 'flex';
  egTab('ogrenciler');
}
// Sunucudaki gelirHesapla + odemeDurumEkle'nin yerel karşılığı (yalnızca test önizlemesi)
function testEgGelir(eg) {
  var aktif = S.siniflar.filter(function (s) {
    return (s.durum || 'aktif') !== 'pasif';
  });
  var ode = (GIDER_AYARLARI && GIDER_AYARLARI.egOdemeler) || {},
    tut = (GIDER_AYARLARI && GIDER_AYARLARI.egOdemeTutarlari) || {};
  var ds = function (x) {
    return (
      x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')
    );
  };
  var bugun = bugunTarih();
  var sin = aktif
    .filter(function (si) {
      return si.egitmenId === eg.id || si.egitmen2Id === eg.id;
    })
    .map(function (si) {
      var g = sinifGuncelDonemIndex(si),
        donemler = [];
      for (var i = Math.max(0, g - 12); i <= g + 3; i++) {
        var d = null;
        try {
          d = sinifDonemPayHesapla(si, i, aktif.length);
        } catch (e) {}
        var al = sinifDonemAraligi(si, i),
          pay = 0;
        if (d) {
          (d.karPaylari || []).forEach(function (k) {
            if (k.egitmenId === eg.id) pay += k.tutar || 0;
          });
          if (d.egitmen && !d.egitmen.basEgitmen && d.egitmen.id === eg.id) pay += d.asistanOdeme || 0;
          if (d.egitmen2 && !d.ikiBasEgitmen && d.egitmen2.id === eg.id) pay += d.asistan2Odeme || 0;
        }
        var r = { i: i, bas: ds(al.bas), bitis: ds(al.bitis), pay: Math.round(pay) };
        if (!eg.basEgitmen && r.pay > 0) {
          var k = si.id + '|' + i + '|' + eg.id;
          if (ode[k]) {
            r.durum = 'odendi';
            if (tut[k] !== undefined && tut[k] !== null) {
              var od = Math.round(+tut[k]),
                f = r.pay - od;
              if (Math.abs(f) >= 1) {
                r.odenen = od;
                r.fark = f;
              }
            }
          } else if (r.bitis < bugun) r.durum = 'bekliyor';
        }
        donemler.push(r);
      }
      return { id: si.id, ad: si.ad, gun: si.gun || '', saat: si.saat || '', guncelIdx: g, donemler: donemler };
    });
  return { siniflar: sin, guncelleme: Date.now() };
}
function testEgOzelGelir(eg) {
  var pct = /** @type {number} */ (egOzelPayPct(eg));
  if (pct === null) return null;
  /** @type {any} */ var m = {};
  ozelGelirKalemleri().forEach(function (p) {
    var egs = (p.egitmenIds || [])
      .map(function (id) {
        return S.egitmenler.find(function (e) {
          return e.id === id;
        });
      })
      .filter(Boolean);
    var al = eg.basEgitmen
      ? egs.some(function (e) {
          return e.id === eg.id;
        })
      : !egs.some(function (e) {
          return e.basEgitmen;
        }) &&
        (
          egs.find(function (e) {
            return egOzelPayPct(e) !== null;
          }) || /** @type {Partial<Egitmen>} */ ({})
        ).id === eg.id;
    if (!al) return;
    var og =
      S.ogrenciler.find(function (o) {
        return o.id === p.ogrenciId;
      }) || /** @type {Partial<Ogrenci>} */ ({});
    var ay = String(p.tarih).slice(0, 7),
      pay = Math.round((p.tutar * pct) / 100),
      g = m[ay] || (m[ay] = { ay: ay, tutar: 0, pay: 0, satirlar: [] });
    g.tutar += p.tutar;
    g.pay += pay;
    g.satirlar.push({
      ogrenci: ((og.ad || '') + ' ' + (og.soyad || '')).trim(),
      tarih: p.tarih,
      tutar: p.tutar,
      pay: pay
    });
  });
  return {
    pct: pct,
    aylar: Object.values(m).sort(function (a, b) {
      return b.ay.localeCompare(a.ay);
    })
  };
}
export function testPortalOnizle() {
  try {
    drawerKapat(true);
  } catch (e) {}
  demoGiris();
}
function ekle() {
  if (document.getElementById('test-onizleme')) return;
  var y = document.getElementById('drawerBtnYarisma');
  if (!y || !y.parentNode) return;
  var d = document.createElement('div');
  d.id = 'test-onizleme';
  d.className = 'drawer-hizli';
  d.style.cssText = 'padding:4px 12px;display:flex;gap:8px;';
  d.innerHTML =
    '<button class="drawer-btn" style="flex:1;margin:0;" onclick="testPortalOnizle()"><span class="dh-ik">🧪</span><span class="dh-tx">Öğrenci portalı</span></button>' +
    '<button class="drawer-btn" style="flex:1;margin:0;" onclick="testEgOnizle()"><span class="dh-ik">🧪</span><span class="dh-tx">Eğitmen paneli</span></button>';
  y.parentNode.parentNode.insertBefore(d, y.parentNode.nextSibling);
}

export let TEST_EG_ID;

export function ata_TEST_EG_ID(v) {
  return (TEST_EG_ID = v);
}

export function baslat() {
  window.addEventListener('load', function () {
    setTimeout(ekle, 800);
    setTimeout(ekle, 3000);
  });
}
