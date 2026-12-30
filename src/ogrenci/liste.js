import { _ogSiraArr, ata__ogSiraArr } from '../ortak/gezinme.js';
import { __kartUste } from '../ekran/acilir-kart.js';
import {
  OG_EGITMEN,
  OG_SINIF,
  ogFiltreKutulari,
  ogListedeMi,
  ogOzelDurum,
  ogOzetYaz,
  ogSinifUygun
} from './liste-suzgeci.js';
import { OG_AD_TERS, OG_CINSIYET, OG_FILTER, OG_GRUPLU, OG_SIRALAMA } from '../odeme/odeme-formu.js';
import { S } from '../cekirdek/durum.js';
import { ogAcikKayitlar, ogDonukMu } from './ogrenci-bilgi.js';
import { L3, t } from '../dil/ceviri.js';
import { bosCta, ogrenciAdet } from '../ortak/metin.js';
import { SINIF_GUNLER, saatSiraDegeri } from '../sinif/siniflar-ekrani.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { OG_DANS } from './dans-suzgeci.js';

export let _ogGrupAcik;
export function toggleOgGrupByIdx(gi) {
  const ad = _ogSiraArr[gi];
  if (ad === undefined) return;
  if (!_ogGrupAcik) _ogGrupAcik = new Set();
  if (_ogGrupAcik.has(ad)) _ogGrupAcik.delete(ad);
  else _ogGrupAcik.add(ad);
  renderOgrenciler();
  ogGrupUsteAl(gi, ad); // açılan grubun başlığı ekranın üstüne gelir (alttaki grup açılınca da)
}
function ogGrupUsteAl(gi, ad) {
  try {
    if (!_ogGrupAcik.has(ad) || !__kartUste) return;
    const h = document.querySelector('#ogrenci-list [onclick="toggleOgGrupByIdx(' + gi + ')"]');
    if (h) __kartUste(h);
  } catch (e) {}
}
export function renderOgrenciler() {
  const el = document.getElementById('ogrenci-list');
  ogFiltreKutulari();
  // Filtre düğmelerindeki adetler (asistanlar listede görünmediği için sayılmaz)
  {
    const _ar = ((document.getElementById('og-arama') || {}).value || '').toLowerCase().trim();
    const _secim = OG_EGITMEN !== 'hepsi' || OG_SINIF !== 'hepsi' || OG_DANS !== 'hepsi';
    const _uygun = o => {
      // listeyle aynı süzgeçler (durum düğmesi hariç)
      if (OG_CINSIYET !== 'hepsi' && o.cinsiyet !== OG_CINSIYET) return false;
      if (_ar && !(o.ad + ' ' + (o.soyad || '') + ' ' + (o.tel || '')).toLowerCase().includes(_ar)) return false;
      if (
        _secim &&
        !(
          S.siniflar.some(si => ogSinifUygun(si) && (si.kayitlar || []).some(k => k.ogrenciId === o.id)) ||
          (OG_SINIF === 'hepsi' &&
            OG_DANS === 'hepsi' &&
            OG_EGITMEN !== 'hepsi' &&
            S.ozelPaketler.some(p => p.ogrenciId === o.id && (p.egitmenIds || []).includes(OG_EGITMEN)))
        )
      )
        return false;
      return true;
    };
    const sayilan = S.ogrenciler.filter(o => !o.asistan && _uygun(o));
    const adet = {
      aktif: sayilan.filter(o => ogListedeMi(o, 'aktif')).length,
      pasif: sayilan.filter(o => ogListedeMi(o, 'pasif')).length,
      dondu: sayilan.filter(ogDonukMu).length,
      hepsi: sayilan.length
    };
    const ad = {
      aktif: t('og_seg_aktif'),
      pasif: t('og_seg_pasif'),
      dondu: t('og_seg_dondu'),
      hepsi: t('tumu') || 'Tümü'
    };
    document.querySelectorAll('#og-seg-durum button').forEach(b => {
      const k = b.dataset.k;
      b.innerHTML = ad[k] + ' <span class="n">' + adet[k] + '</span>';
      b.classList.toggle('act', OG_FILTER === k);
      b.setAttribute('aria-pressed', OG_FILTER === k ? 'true' : 'false');
    });
    const cad = { hepsi: t('filter_hepsi'), k: t('ot_kadin'), e: t('ot_erkek') };
    document.querySelectorAll('#og-cins-row button[data-c]').forEach(b => {
      const c = b.dataset.c;
      b.textContent = cad[c];
      b.classList.toggle('act', OG_CINSIYET === c);
      b.setAttribute('aria-pressed', OG_CINSIYET === c ? 'true' : 'false');
    });
    const gl = document.getElementById('lbl-tumunugoster');
    if (gl) gl.textContent = OG_GRUPLU ? t('siniftagore') : t('duzliste');
    const tl = document.getElementById('og-ozet-temizle');
    if (tl) tl.textContent = t('temizle_btn');
  }
  const aramaEl = document.getElementById('og-arama');
  const arama = (aramaEl ? aramaEl.value : '').toLowerCase().trim();
  let liste = S.ogrenciler;
  liste = liste.filter(o => ogListedeMi(o, OG_FILTER));
  if (OG_CINSIYET !== 'hepsi') liste = liste.filter(o => o.cinsiyet === OG_CINSIYET);
  if (!arama) liste = liste.filter(o => !o.asistan); // asistanlar yalnız aramada görünür (aktif/pasif/tümü listelerinde yok)
  if (arama)
    liste = liste.filter(o => (o.ad + ' ' + (o.soyad || '') + ' ' + (o.tel || '')).toLowerCase().includes(arama));
  if (OG_EGITMEN !== 'hepsi' || OG_SINIF !== 'hepsi' || OG_DANS !== 'hepsi') {
    // eğitmen / sınıf / dans türü seçimi: yalnız o sınıflardaki (eğitmen seçiliyse özel dersi de olan) öğrenciler
    liste = liste.filter(
      o =>
        S.siniflar.some(si => ogSinifUygun(si) && (si.kayitlar || []).some(k => k.ogrenciId === o.id)) ||
        (OG_SINIF === 'hepsi' &&
          OG_DANS === 'hepsi' &&
          OG_EGITMEN !== 'hepsi' &&
          S.ozelPaketler.some(p => p.ogrenciId === o.id && (p.egitmenIds || []).includes(OG_EGITMEN)))
    );
  }
  ogOzetYaz(liste.length);
  if (!liste.length) {
    el.innerHTML =
      '<div class="empty"><div class="empty-icon">♟</div><div class="empty-text">' +
      (arama
        ? t('no_result')
        : OG_FILTER === 'pasif'
          ? t('empty_ogrenci_pasif')
          : OG_FILTER === 'dondu'
            ? 'Dondurulmuş öğrenci yok'
            : t('empty_ogrenci')) +
      '</div>' +
      (!arama && OG_FILTER !== 'pasif' && !S.ogrenciler.length
        ? bosCta('İlk öğrenciyi ekle', 'openOgrenciModal()')
        : '') +
      '</div>';
    return;
  }
  function siniflari(id) {
    return S.siniflar.filter(s => ogSinifUygun(s) && (s.kayitlar || []).some(k => k.ogrenciId === id)).map(s => s.ad);
  }
  const gruplar = {};
  const sinifsizlar = [];
  const ozelOgr = [];
  const asistanlar = [];
  // Özel ders kartına girer mi (paketi biten aktif öğrenci de, 'Paketi Bitti' etiketiyle); sınıf gruplarına yalnız öğrencinin kendi durumu süzgece uyuyorsa girer
  const ozelde = og => OG_FILTER !== 'dondu' && !!ogOzelDurum(og);
  // Aktif'te karttaki sayı yalnız süren paketler: Özel Dersler → 'Öğrenciler N' ile aynı
  const ozelSay = arr => (OG_FILTER === 'aktif' ? arr.filter(o => ogOzelDurum(o) === 'aktif') : arr).length;
  const grupta = og =>
    OG_FILTER === 'hepsi' ||
    OG_FILTER === 'dondu' ||
    ((og.durum || 'aktif') === 'pasif' ? 'pasif' : 'aktif') === OG_FILTER;
  liste.forEach(og => {
    if (og.asistan) {
      if (arama) asistanlar.push(og);
      return;
    } // asistanlar listeyi kalabalıklaştırmaz; yalnız aramada görünür
    let adlar = siniflari(og.id);
    if (OG_GRUPLU && OG_FILTER === 'dondu') {
      const _d = adlar.filter(ad => ogAcikKayitlar(og.id).some(x => x.k.donduruldu && x.si.ad === ad));
      if (_d.length) adlar = _d;
    }
    if (ozelde(og)) ozelOgr.push(og);
    if (!adlar.length) {
      if (!ozelde(og)) sinifsizlar.push(og);
    } else if (grupta(og))
      adlar.forEach(ad => {
        if (!gruplar[ad]) gruplar[ad] = [];
        if (!gruplar[ad].find(x => x.id === og.id)) gruplar[ad].push(og);
      });
  });
  Object.values(gruplar).forEach(g =>
    g.sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'))
  );
  sinifsizlar.sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'));
  const bitti = o => ((o.durum || 'aktif') === 'aktif' && ogOzelDurum(o) === 'pasif' ? 1 : 0); // paketi bitenler altta
  ozelOgr.sort((a, b) => bitti(a) - bitti(b) || (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'));
  asistanlar.sort((a, b) => (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr'));
  function row(og, sn, goster, num, renk, kapsam) {
    const ozelSatir = kapsam === 'ozel';
    const p = og.durum === 'pasif';
    const snKisa = sn ? sn.split(',')[0].trim() : '';
    const snSpan =
      goster && snKisa
        ? '<div style="font-size:10px;color:var(--text3);font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;">' +
          snKisa +
          (sinifKapaliMi(snKisa) ? ' 🔒 ' + t('kapali_sinif_etiket') : '') +
          '</div>'
        : '';
    const pasifBadge = p
      ? '<span class="badge badge-gray" style="font-size:9px;padding:1px 5px;">' + t('filter_pasif') + '</span>'
      : '';
    const _ak = p || ozelSatir ? [] : ogAcikKayitlar(og.id);
    // Özel ders paketi bitmiş aktif öğrenci: özel ders kartında etiketli
    const paketiBitti =
      !p &&
      ogOzelDurum(og) === 'pasif' &&
      (ozelSatir || !S.siniflar.some(si => (si.kayitlar || []).some(k => k.ogrenciId === og.id)));
    const ozelRozet =
      (ozelSatir && ogAcikKayitlar(og.id).length
        ? '<span class="badge badge-green og-grup-roz" style="font-size:9px;padding:1px 5px;flex:none;white-space:nowrap;">' +
          L3('Grup Dersi', 'Group Class', 'В группе') +
          '</span>'
        : '') +
      (paketiBitti
        ? '<span class="badge badge-gray" style="font-size:9px;padding:1px 5px;flex:none;white-space:nowrap;">' +
          L3('Paketi Bitti', 'No Package', 'Нет пакета') +
          '</span>'
        : '');
    const ikiRozet = paketiBitti && ozelRozet.includes('og-grup-roz'); // iki etiket yan yana adı kısaltıyordu: adın altında
    const _buSinif = !goster && sn; // sınıf grubunun içindeki satır: yalnızca O sınıftaki kayda bakılır
    const donuk = _ak.some(x => x.k.donduruldu && (!_buSinif || x.si.ad === sn));
    const karma = donuk && !_buSinif && _ak.some(x => !x.k.donduruldu); // düz liste: bir sınıfı donuk, bir sınıfı açık
    const donduIcon =
      (donuk ? ' <span title="' + t('donduruldu') + '">🥶</span>' : '') +
      (karma
        ? `<button type="button" class="donuk-i" aria-label="${L3('Dondurma bilgisi', 'Freeze details', 'О заморозке')}" onclick="event.stopPropagation();donukBilgiAc('${og.id}')">i</button>`
        : '');
    const notIcon = (og.not ? ' 📝' : '') + donduIcon;
    // Dondur / Çöz: yalnızca aktif öğrencide ve açık sınıf kaydı varsa; birden çok sınıfta sınıf seçici (ogDetayDondur)
    let dondurDugme = '';
    if (!p && !ozelSatir) {
      const _kk = S.siniflar
        .filter(x => (x.durum || 'aktif') !== 'pasif')
        .map(x => (x.kayitlar || []).find(k => k.ogrenciId === og.id))
        .filter(Boolean);
      if (_kk.length) {
        const _hd = _kk.every(k => k.donduruldu);
        const _tt = _hd ? L3('Çöz', 'Unfreeze', 'Разморозить') : L3('Dondur', 'Freeze', 'Заморозить');
        dondurDugme = `<button class="btn ${_hd ? 'btn-green' : 'btn-cyan'} btn-sm" style="padding:4px 8px;font-size:11px;min-width:46px;height:25px;box-sizing:border-box;" title="${_tt}" aria-label="${_tt}" onclick="ogDetayDondur('${og.id}')">${_hd ? '▶' : '🥶'}</button>`;
      }
    }
    return `<div class="student-item${p ? ' pasif' : ''}${renk ? ' og-satir' : ''}"${renk ? ` style="--sr:${renk};"` : ''}>
      <div class="student-info" onclick="openOgDetay('${og.id}',null${kapsam ? ",'" + kapsam + "'" : ''})">
        <div class="student-name${karma ? ' donuk-karma' : ''}"${ozelRozet ? ' style="display:flex;align-items:center;gap:5px;"' : ''}><span class="og-hap og-hap-${og.cinsiyet === 'e' ? 'e' : og.cinsiyet === 'k' ? 'k' : 'yok'}"${ozelRozet ? ' style="min-width:0;"' : ''}>${og.ad} ${og.soyad || ''}</span>${pasifBadge}${ikiRozet ? '' : ozelRozet}${notIcon}</div>${ikiRozet ? `<div class="og-iki-roz" style="display:flex;align-items:center;gap:5px;margin-top:3px;">${ozelRozet}</div>` : ''}${snSpan}
      </div>
      <div class="student-actions">
        ${dondurDugme}
        <button class="btn ${p ? 'btn-amber' : 'btn-green'} btn-sm" style="padding:4px 8px;font-size:11px;min-width:46px;height:25px;box-sizing:border-box;" onclick="toggleOgrenciDurum('${og.id}')">${p ? t('filter_pasif') : t('filter_aktif')}</button>
      </div>
    </div>`;
  }
  // Kapalı (pasif) sınıfların grupları ayrılır: farklı görünür ve listenin en altına gider
  const sinifKapaliMi = ad => {
    const ss = S.siniflar.filter(x => x.ad === ad);
    return ss.length > 0 && ss.every(x => x.durum === 'pasif');
  };
  const gunSaatAnahtar = ad => {
    // aynı adlı sınıflar varsa en erken gün/saat; günü olmayanlar sona
    let best = [99, 0];
    S.siniflar
      .filter(x => x.ad === ad)
      .forEach(x => {
        const g = SINIF_GUNLER.indexOf(/** @type {string} */ (x.gun)),
          k = [g < 0 ? 99 : g, saatSiraDegeri(x.saat)];
        if (k[0] < best[0] || (k[0] === best[0] && k[1] < best[1]) || (best[0] === 99 && k[0] === 99)) best = k;
      });
    return best;
  };
  const siraTum = Object.keys(gruplar).sort((a, b) => {
    const x = gunSaatAnahtar(a),
      y = gunSaatAnahtar(b);
    return x[0] - y[0] || x[1] - y[1] || a.localeCompare(b, 'tr');
  });
  const sira = siraTum.filter(ad => !sinifKapaliMi(ad));
  const siraKapali = siraTum.filter(ad => sinifKapaliMi(ad));
  let html = '';
  if (!OG_GRUPLU) {
    const pasifZ = og => {
      // pasife alınma zamanı: kayıtlı alan, yoksa geçmiş günlüğündeki son 'pasif' olayı
      if (og.pasifTarih) return og.pasifTarih;
      let m = 0;
      (S.ogrenciGecmisi || []).forEach(e => {
        if (e.ogrenciId === og.id && e.olay === 'pasif' && (e.olusturma || 0) > m)
          m = /** @type {number} */ (e.olusturma);
      });
      return m;
    };
    const tumListe = [...liste].sort((a, b) => {
      if (OG_SIRALAMA === 'pasif') {
        const pa = a.durum === 'pasif' ? 1 : 0,
          pb = b.durum === 'pasif' ? 1 : 0;
        if (pa !== pb) return pb - pa;
        const d = pasifZ(b) - pasifZ(a);
        if (d) return d;
      }
      if (OG_SIRALAMA === 'son') return (b._ct || 0) - (a._ct || 0); // en son eklenen en üstte (Firestore oluşturma zamanı)
      if (OG_SIRALAMA === 'ilk') return (a._ct || 0) - (b._ct || 0); // ilk eklenen en üstte
      const c = (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr');
      return OG_AD_TERS ? -c : c;
    });
    const rowTum = (og, i, kapsam) => {
      // Satır rengi: öğrencinin ilk (aktif öncelikli) sınıfının rengi; sınıfsızsa mor/gri
      const ss = S.siniflar.filter(x => (x.kayitlar || []).some(k => k.ogrenciId === og.id));
      const si0 = ss.find(x => x.durum !== 'pasif') || ss[0];
      const renk = si0 ? RENK_BAR[S.siniflar.indexOf(si0) % RENK_BAR.length] : 'var(--text3)';
      return row(og, kapsam === 'ozel' ? '' : siniflari(og.id).join(', '), true, i + 1, renk, kapsam);
    };
    // Bölümler: üstte grup sınıfı öğrencileri, altta özel ders öğrencileri, en altta sınıfsız/diğer (sıralama her bölümde aynen uygulanır)
    const bGrup = [],
      bOzel = [],
      bDiger = [];
    tumListe.forEach(og => {
      if (ozelde(og)) bOzel.push(og);
      if (siniflari(og.id).length) {
        if (grupta(og)) bGrup.push(og);
      } else if (!ozelde(og)) bDiger.push(og);
    });
    const bolum = (baslik, renk, arr, kapsam) =>
      arr.length
        ? '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;margin:10px 0 6px;font-size:13px;font-weight:600;border-radius:var(--radius-sm);background:color-mix(in srgb,' +
          renk +
          ' 14%,var(--surface2));border-left:3px solid ' +
          renk +
          ';"><span>' +
          baslik +
          '</span><span style="font-size:12px;color:var(--text2);font-weight:400;">' +
          ogrenciAdet(kapsam === 'ozel' ? ozelSay(arr) : arr.length) +
          '</span></div><div class="card" style="padding:8px 6px;">' +
          arr.map((og, i) => rowTum(og, i, kapsam)).join('') +
          '</div>'
        : '';
    html =
      bolum(t('x_grup_ogr'), 'var(--cyan)', bGrup, 'grup') +
      bolum(
        L3('Özel Ders Öğrencileri', 'Private Lesson Students', 'Ученики частных уроков'),
        'var(--purple)',
        bOzel,
        'ozel'
      ) +
      bolum(t('sinifsiz'), 'var(--text3)', bDiger);
  } else {
    ata__ogSiraArr([
      ...sira,
      ...(ozelOgr.length ? ['__sadeceozel__'] : []),
      ...(sinifsizlar.length ? ['__sinifsiz__'] : []),
      ...(asistanlar.length ? ['__asistan__'] : []),
      ...siraKapali
    ]);
    if (!_ogGrupAcik) _ogGrupAcik = new Set();
    sira.forEach((ad, gi) => {
      const acik = _ogGrupAcik.has(ad);
      const sayi = gruplar[ad].length;
      const grupSi = S.siniflar.find(s => s.ad === ad);
      const grupRenk = grupSi ? RENK_BAR[S.siniflar.indexOf(grupSi) % RENK_BAR.length] : 'var(--border2)';
      html +=
        '<div style="margin-bottom:6px;">' +
        '<div class="og-grup-bas" onclick="toggleOgGrupByIdx(' +
        gi +
        ')" style="--sr:' +
        grupRenk +
        ';display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:linear-gradient(90deg,color-mix(in srgb,' +
        grupRenk +
        ' 17%,var(--surface2)),color-mix(in srgb,' +
        grupRenk +
        ' 5%,var(--surface2)) 85%);border-radius:var(--radius-sm);cursor:pointer;border:1px solid color-mix(in srgb,' +
        grupRenk +
        ' 22%,var(--border2));border-left:3px solid ' +
        grupRenk +
        ';">' +
        '<div style="font-size:13px;font-weight:600;">' +
        ad +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text2);font-weight:400;">' +
        ogrenciAdet(sayi) +
        '</span><span class="chev-btn" style="--kart-renk:' +
        grupRenk +
        ';transform:' +
        (acik ? 'rotate(90deg)' : 'rotate(0deg)') +
        ';">›</span></div>' +
        '</div>' +
        (acik
          ? '<div class="card og-grup-liste" style="--sr:' +
            grupRenk +
            ';padding:0 16px;margin-top:4px;border-radius:var(--radius-sm);">' +
            gruplar[ad].map((og, i) => row(og, ad, false, i + 1, '', 'grup')).join('') +
            '</div>'
          : '') +
        '</div>';
    });
    if (ozelOgr.length) {
      const soIdx = sira.length;
      const soAcik = _ogGrupAcik.has('__sadeceozel__');
      html +=
        '<div style="margin-bottom:6px;">' +
        '<div class="og-grup-bas" onclick="toggleOgGrupByIdx(' +
        soIdx +
        ')" style="--sr:var(--purple);display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--purplebg);border-radius:var(--radius-sm);cursor:pointer;border:1px solid #a78bfa30;border-left:3px solid var(--purple);">' +
        '<div style="font-size:13px;font-weight:600;color:var(--purple);">✦ ' +
        L3('Özel Ders Öğrencileri', 'Private Lesson Students', 'Ученики частных уроков') +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text2);font-weight:400;">' +
        ogrenciAdet(ozelSay(ozelOgr)) +
        '</span><span class="chev-btn" style="--kart-renk:var(--purple);transform:' +
        (soAcik ? 'rotate(90deg)' : 'rotate(0deg)') +
        ';">›</span></div>' +
        '</div>' +
        (soAcik
          ? '<div class="card" style="padding:0 16px;margin-top:4px;">' +
            ozelOgr.map((og, i) => row(og, '', false, i + 1, 'var(--purple)', 'ozel')).join('') +
            '</div>'
          : '') +
        '</div>';
    }
    if (sinifsizlar.length) {
      const sfIdx = sira.length + (ozelOgr.length ? 1 : 0);
      const sfAcik = _ogGrupAcik.has('__sinifsiz__');
      html +=
        '<div style="margin-bottom:6px;">' +
        '<div onclick="toggleOgGrupByIdx(' +
        sfIdx +
        ')" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--surface2);border-radius:var(--radius-sm);cursor:pointer;border:1px solid var(--border2);border-left:3px solid var(--text3);">' +
        '<div style="font-size:13px;font-weight:600;">' +
        t('sinifsiz') +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text2);font-weight:400;">' +
        ogrenciAdet(sinifsizlar.length) +
        '</span><span class="chev-btn" style="--kart-renk:var(--text3);transform:' +
        (sfAcik ? 'rotate(90deg)' : 'rotate(0deg)') +
        ';">›</span></div>' +
        '</div>' +
        (sfAcik
          ? '<div class="card" style="padding:0 16px;margin-top:4px;">' +
            sinifsizlar.map((og, i) => row(og, '', false, i + 1)).join('') +
            '</div>'
          : '') +
        '</div>';
    }
    if (asistanlar.length) {
      const asIdx = sira.length + (ozelOgr.length ? 1 : 0) + (sinifsizlar.length ? 1 : 0);
      const asAcik = _ogGrupAcik.has('__asistan__');
      html +=
        '<div style="margin-bottom:6px;">' +
        '<div onclick="toggleOgGrupByIdx(' +
        asIdx +
        ')" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--bg3,#ffffff0a);border-radius:var(--radius-sm);cursor:pointer;border:1px solid var(--border);border-left:3px solid var(--text3);">' +
        '<div style="font-size:13px;font-weight:600;">🤝 ' +
        t('asistanlar') +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text2);font-weight:400;">' +
        asistanlar.length +
        '</span><span class="chev-btn" style="--kart-renk:var(--text3);transform:' +
        (asAcik ? 'rotate(90deg)' : 'rotate(0deg)') +
        ';">›</span></div>' +
        '</div>' +
        (asAcik
          ? '<div class="card" style="padding:0 16px;margin-top:4px;">' +
            asistanlar.map((og, i) => row(og, '', false, i + 1)).join('') +
            '</div>'
          : '') +
        '</div>';
    }
    if (siraKapali.length) {
      html +=
        '<div style="margin:18px 2px 8px;font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;">🔒 ' +
        t('pasif_siniflar') +
        '</div>';
      const kapBaz =
        sira.length + (ozelOgr.length ? 1 : 0) + (sinifsizlar.length ? 1 : 0) + (asistanlar.length ? 1 : 0);
      siraKapali.forEach((ad, ki) => {
        const acik = _ogGrupAcik.has(ad);
        html +=
          '<div style="margin-bottom:6px;opacity:.7;">' +
          '<div onclick="toggleOgGrupByIdx(' +
          (kapBaz + ki) +
          ')" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:transparent;border:1px dashed var(--border2);border-radius:var(--radius-sm);cursor:pointer;">' +
          '<div style="font-size:13px;font-weight:600;color:var(--text3);">🔒 ' +
          ad +
          ' <span class="badge badge-gray" style="font-size:9px;padding:1px 6px;margin-left:4px;">' +
          t('kapali_sinif_etiket') +
          '</span></div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text3);font-weight:400;">' +
          ogrenciAdet(gruplar[ad].length) +
          '</span><span class="chev-btn" style="--kart-renk:var(--text3);' +
          (acik ? 'transform:rotate(90deg);' : '') +
          '">›</span></div>' +
          '</div>' +
          (acik
            ? '<div class="card" style="padding:0 16px;margin-top:4px;border-radius:var(--radius-sm);">' +
              gruplar[ad].map((og, i) => row(og, ad, false, i + 1, '', 'grup')).join('') +
              '</div>'
            : '') +
          '</div>';
      });
    }
  }
  if (OG_GRUPLU && html) html = '<div class="og-gruplar-kutu">' + html + '</div>'; // sınıf grupları tek altın çerçevede
  el.innerHTML = html;
}
