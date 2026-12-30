import { asApi, ata_asApi } from '../asistan-paneli/panel.js';
import { asSifreOzetle } from '../asistan-paneli/asistan-hesaplari.js';
import { S } from '../cekirdek/durum.js';
import { ata__poll, db } from '../cekirdek/veritabani.js';
import { loginModeSet } from '../giris/giris-ekrani.js';
import { ata_portalAc, portalAc } from '../portal/portal.js';
import { ata_TEST_EG_ID, testEgApiKur } from './onizleme.js';
import { ata_portalApiAnonim, portalApiAnonim, srvMsg } from '../ortak/sunucu.js';
import { drawerKapat } from '../ortak/yan-menu.js';
import { ata_fsTumBelgeler, fsTumBelgeler } from '../cekirdek/firestore.js';
import { AS_TOKEN } from '../asistan-paneli/durum.js';
import { ata_egApi, egApi } from '../egitmen-paneli/sunucu.js';
import { EG_TOKEN } from '../egitmen-paneli/durum.js';
import { ata_portalApi, portalApi } from '../portal/portal-sunucu.js';
import { PORTAL_TOKEN } from '../portal/durum.js';

const COL = [
  'asistan_hesaplar',
  'ogrenci_hesaplar',
  'egitmen_hesaplar',
  'sifre_talepleri',
  'portal_oturum',
  'portal_kilit'
];
let D = {};
const yaz = () => {
    try {
      localStorage.setItem('test_sifre', JSON.stringify(D));
    } catch (e) {}
  },
  kop = x => JSON.parse(JSON.stringify(x)),
  no = () => 'y' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const liste = c => Object.keys(D[c]).map(id => ({ ...kop(D[c][id]), id })),
  belge = (c, id) => ({ id, exists: !!D[c][id], data: () => (D[c][id] ? kop(D[c][id]) : {}) });
const dinle = [],
  haber = c =>
    dinle
      .filter(x => x[0] === c)
      .forEach(x =>
        x[1]({ docs: liste(c).map(v => ({ id: v.id, data: () => v, exists: true })), empty: !liste(c).length })
      );
let c0;
let f0;
const s10 = x =>
    String(x || '')
      .replace(/\D/g, '')
      .slice(-10),
  s4 = x =>
    String(x || '')
      .replace(/\D/g, '')
      .slice(-4);
const dogru = async (s, h) => !!h && !!h.hash && (await asSifreOzetle(s, h.tuz)) === h.hash;
const ozet = async s => {
  const tuz = no();
  return { hash: await asSifreOzetle(s, tuz), tuz, iter: 100000 };
};
const kisiler = (tip, tel) =>
  /** @type {{ id: string, ad: string, soyad?: string, tel?: string }[]} */ (
    tip === 'ogrenci' ? S.ogrenciler : S.egitmenler
  ).filter(x => s10(x.tel) === s10(tel) && s10(tel).length === 10);
/** @param {string} tip */
async function giris(tip, ek) {
  if (tip === 'asistan') {
    const h = liste('asistan_hesaplar').find(
      x => x.kullanici === String(ek.kullanici).toLowerCase().replace(/\s+/g, '')
    );
    if (!(await dogru(ek.sifre, h))) throw new Error('Kullanıcı adı veya şifre hatalı.');
    return { ok: true, token: 'L:asistan:' + h.id, ad: h.ad };
  }
  for (const k of kisiler(tip, ek.tel)) {
    const h = D[tip + '_hesaplar'][k.id];
    const ok = h ? await dogru(ek.sifre, h) : ek.sifre === s4(k.tel);
    if (ok) return { ok: true, token: 'L:' + tip + ':' + k.id, ilkGiris: !h || !!h.gecici, ad: k.ad || '' };
  }
  throw new Error(srvMsg('Telefon numarası veya şifre hatalı.'));
}
/** @param {string} tip @param {string} id */
async function sifre(tip, id, ek) {
  const c = tip + '_hesaplar',
    h = D[c][id],
    ilk = !h || !!h.gecici;
  if (String(ek.yeni || '').length < 6) throw new Error(srvMsg('Yeni şifre en az 6 karakter olmalı.'));
  if (ilk) {
    if (h && (await dogru(ek.yeni, h))) throw new Error(srvMsg('Yeni şifre geçici şifreyle aynı olamaz.'));
  } else if (!(await dogru(ek.eski, h))) throw new Error(srvMsg('Mevcut şifre hatalı.'));
  D[c][id] = tip === 'asistan' ? { ...h, ...(await ozet(ek.yeni)), gecici: false } : await ozet(ek.yeni);
  yaz();
  return { ok: true };
}
let a0;
const kim = tk => {
  const m = /^L:(\w+):(.+)$/.exec(tk || '');
  return m ? { tip: m[1], id: m[2] } : null;
};
let as0;
let e0;
let ic = null;
let p0;
// portalda S yalnızca bu öğrenciyi tutar: yönetici verisi arkadan yenilenmesin
let pa;
export function testGirisAc() {
  try {
    drawerKapat(true);
  } catch (e) {}
  const l = document.getElementById('login-screen');
  l.style.display = 'flex';
  document.querySelectorAll('#app,.bottom-nav:not(#portal-nav)').forEach(x => {
    if (!x.closest('#egitmen-screen')) x.style.display = 'none';
  });
  loginModeSet('asistan');
  if (!document.getElementById('test-yonetime-don')) {
    const b = document.createElement('button');
    b.id = 'test-yonetime-don';
    b.className = 'btn btn-ghost';
    b.style.marginTop = '14px';
    b.textContent = '🧪 Yönetime dön';
    b.onclick = () => location.reload();
    l.appendChild(b);
  }
}
function ekle() {
  if (document.getElementById('test-giris')) return;
  const y = document.getElementById('test-onizleme-as');
  if (!y) return;
  const b = document.createElement('button');
  b.id = 'test-giris';
  b.className = 'drawer-btn';
  b.style.cssText = 'flex:1;margin:0;';
  b.innerHTML = '<span class="dh-ik">🧪</span><span class="dh-tx">Giriş ekranı</span>';
  b.onclick = testGirisAc;
  y.appendChild(b);
}

export function baslat() {
  try {
    D = JSON.parse(localStorage.getItem('test_sifre') || '{}');
  } catch (e) {}
  COL.forEach(c => (D[c] = D[c] || {}));
  c0 = db.collection;
  db.collection = function (c) {
    if (!COL.includes(c)) return c0(c);
    return {
      _col: c,
      add: async v => {
        const id = no();
        D[c][id] = kop(v);
        yaz();
        haber(c);
        return { id };
      },
      get: async () => ({ docs: liste(c).map(v => belge(c, v.id)), empty: !liste(c).length }),
      onSnapshot: cb => {
        dinle.push([c, cb]);
        setTimeout(() => haber(c), 0);
        return () => {};
      },
      doc: id => ({
        _col: c,
        _id: id,
        get: async () => belge(c, id),
        set: async v => {
          D[c][id] = kop(v);
          yaz();
          haber(c);
        },
        update: async v => {
          D[c][id] = Object.assign(D[c][id] || {}, kop(v));
          yaz();
          haber(c);
        },
        delete: async () => {
          delete D[c][id];
          yaz();
          haber(c);
        }
      })
    };
  };
  f0 = fsTumBelgeler;
  ata_fsTumBelgeler(async c => (COL.includes(c) ? liste(c) : f0(c)));
  setTimeout(async () => {
    if (!D.asistan_hesaplar.deneme) {
      D.asistan_hesaplar.deneme = {
        ad: 'Deneme Asistan',
        kullanici: 'deneme',
        aktif: true,
        surum: 1,
        ...(await ozet('deneme1'))
      };
      yaz();
    }
  }, 1500);
  a0 = portalApiAnonim;
  ata_portalApiAnonim(async (i, ek) => {
    if (i === 'asistan_giris') return giris('asistan', ek);
    if (i === 'egitmen_giris') return giris('egitmen', ek);
    if (i === 'sifre_talep') {
      const b =
        ek.tip === 'asistan'
          ? liste('asistan_hesaplar').filter(
              x => x.kullanici === String(ek.kimlik).toLowerCase().replace(/\s+/g, '') && x.aktif !== false
            )
          : kisiler(ek.tip, ek.kimlik);
      if (!b.length)
        throw new Error(
          srvMsg(ek.tip === 'asistan' ? 'Bu kullanıcı adı kayıtlı değil.' : 'Bu telefon numarası kayıtlı değil.')
        );
      b.forEach(x => {
        const id = ek.tip + '_' + x.id;
        if ((D.sifre_talepleri[id] || {}).durum === 'bekliyor') return;
        D.sifre_talepleri[id] = {
          tip: ek.tip,
          hedefId: x.id,
          ad: ((x.ad || '') + ' ' + (x.soyad || '')).trim(),
          kimlik: ek.tip === 'asistan' ? '@' + x.kullanici : s10(x.tel),
          durum: 'bekliyor',
          zaman: Date.now()
        };
      });
      yaz();
      haber('sifre_talepleri');
      return { ok: true };
    }
    return a0(i, ek);
  });
  as0 = asApi;
  ata_asApi(async (i, ek) => {
    const k = kim(AS_TOKEN);
    if (!k) return as0(i, ek);
    const h = D.asistan_hesaplar[k.id] || {};
    if (i === 'a_sifre') return sifre('asistan', k.id, ek);
    if (i === 'a_bugun' && h.gecici) return { ilkGiris: true, ad: h.ad };
    const r = await as0(i, ek);
    if (i === 'a_bugun') r.ad = h.ad;
    return r;
  });
  e0 = egApi;
  ata_egApi(async (i, ek) => {
    const k = kim(EG_TOKEN);
    if (!k) return e0(i, ek);
    ata_TEST_EG_ID(k.id);
    if (i === 'e_sifre') return sifre('egitmen', k.id, ek);
    if (!ic) {
      const g = egApi;
      testEgApiKur();
      ic = egApi;
      ata_egApi(g);
    }
    return ic(i, ek);
  });
  p0 = portalApi;
  ata_portalApi(async (i, ek) => {
    if (i === 'giris') return giris('ogrenci', ek);
    const k = kim(PORTAL_TOKEN);
    if (!k) return p0(i, ek);
    if (i === 'sifre') return sifre('ogrenci', k.id, ek);
    if (i === 'veri') {
      const r = { notlarim: [] };
      [
        'siniflar',
        'odemeler',
        'yoklamalar',
        'ozelPaketler',
        'ozelSeanslar',
        'ogrenciGecmisi',
        'tatiller',
        'egitmenler'
      ].forEach(c => (r[c] = S[c] || []));
      r.ogrenciler = S.ogrenciler.filter(o => o.id === k.id);
      return r;
    }
    return p0(i, ek);
  });
  pa = portalAc;
  ata_portalAc(function () {
    if (kim(PORTAL_TOKEN)) ata__poll(() => {});
    return pa.apply(this, arguments);
  });
  window.addEventListener('load', () => {
    setTimeout(ekle, 900);
    setTimeout(ekle, 3200);
  });
}
