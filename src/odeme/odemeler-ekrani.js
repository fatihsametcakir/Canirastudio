import { bosCta, fmtSaat, ogrenciAdet } from '../ortak/metin.js';
import { getYaklasanlar, yenHak, yenSay } from '../ana-sayfa/paket-yenileme.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, formatDate } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { odemelerIadeToplami } from '../hesap/iade.js';
import { ozelPaketAktifMi, ozelPaketEksikTutar, ozelPaketOdenen } from '../hesap/ozel-ders.js';
import { ogSiOd } from '../hesap/sinif-donemleri.js';
import { bitisKisa, kalanDersMetni } from '../ortak/kalan-ders-metni.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { ozelDersOgrencileri } from '../ozel-ders/ozel-ogrenciler.js';
import { sinifKalanSira } from '../sinif/sinif-detayi.js';
import { SINIF_GUNLER, saatSiraDegeri } from '../sinif/siniflar-ekrani.js';
import { ozelKalanSaatMetni } from '../ozel-ders/saat-metni.js';
import { waBtnPopup } from '../ortak/whatsapp-dugmesi.js';

export let ODEME_ACIK = new Set(),
  GELIR_ACIK = new Set();
const OZEL_ODEME_OG_ACIK = new Set(); // Ödemeler > Özel Dersler: paket dökümü açık öğrenciler
/** @param {string} id */
export function toggleOzelOdemeOg(id) {
  if (OZEL_ODEME_OG_ACIK.has(id)) OZEL_ODEME_OG_ACIK.delete(id);
  else OZEL_ODEME_OG_ACIK.add(id);
  renderOdemeler();
}
let ODEME_ARAMA = '';
/** @param {string} id */
export function toggleOdemeSinif(id) {
  try {
    setTimeout(odemeSatirSigdir, 30);
  } catch (e) {}
  if (ODEME_ACIK.has(id)) ODEME_ACIK.delete(id);
  else ODEME_ACIK.add(id);
  const body = document.getElementById('odeme-body-' + id),
    chev = document.getElementById('odeme-chev-' + id);
  if (!body || !chev) return;
  const a = ODEME_ACIK.has(id);
  body.classList.toggle('open', a);
  chev.classList.toggle('open', a);
}
/** @param {string} val */
export function odemeAramaDegisti(val) {
  ODEME_ARAMA = val;
  renderOdemeler();
  const inp = document.getElementById('odeme-arama-input');
  if (inp) {
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
  }
}
export function odemeAramaTemizle() {
  ODEME_ARAMA = '';
  renderOdemeler();
}
let ODEME_KAPALI_ACIK = false;
export function toggleOdemeKapali() {
  ODEME_KAPALI_ACIK = !ODEME_KAPALI_ACIK;
  renderOdemeler();
}
export function renderOdemeler() {
  try {
    setTimeout(odemeSatirSigdir, 0);
  } catch (e) {}
  const el = document.getElementById('odeme-content');
  if (!S.siniflar.length && !S.ozelPaketler.length) {
    el.innerHTML =
      '<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">' +
      t('once_sinif_ekle') +
      '</div>' +
      bosCta('Sınıf ekle', 'openSinifModal()') +
      '</div>';
    return;
  }
  const bk = ayKey(simdikiZaman().getFullYear(), simdikiZaman().getMonth() + 1);
  let html = `<div style="display:flex;gap:8px;margin:4px 0 10px;align-items:stretch;">
    <div style="position:relative;flex:1;min-width:0;">
      <div class="search-wrap"><input id="odeme-arama-input" placeholder="${t('ogrenci_ara')}" value="${ODEME_ARAMA.replace(/"/g, '&quot;')}" oninput="odemeAramaDegisti(this.value)" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:11px 38px 11px 38px;color:var(--text);font-size:14px;font-family:inherit;outline:none;"/>${ODEME_ARAMA ? `<button class="search-clear visible" onclick="odemeAramaTemizle()">✕</button>` : ''}</div>
      <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:15px;color:var(--text3);">🔍</span>
    </div>
    <button class="btn btn-accent btn-sm ust-ekle-btn" onclick="openOdemeModal()">＋ ${t('odeme_ekle')}</button>
  </div>
  <div style="display:flex;gap:8px;margin:0 0 12px;"><button class="btn btn-ghost btn-son-odeme" style="flex:1;justify-content:space-between;padding:11px 16px;font-size:14px;" onclick="openSonOdemelerModal()"><span>🕐 ${t('son_odemeler')}</span><span style="font-size:20px;line-height:1;">›</span></button></div>`;
  const aramaKucuk = ODEME_ARAMA.trim().toLocaleLowerCase('tr');
  /** @param {string | undefined} ad @param {string | undefined} soyad */
  const aramaEslesir = (ad, soyad) =>
    !aramaKucuk || (ad + ' ' + (soyad || '')).toLocaleLowerCase('tr').includes(aramaKucuk);
  // Özel dersler grubu
  const ozelListe = ozelDersOgrencileri().filter(og => aramaEslesir(og.ad, og.soyad));
  // Sıra, Özel Dersler sayfasıyla aynı: ödemesi eksik → devam eden → paketi biten; her grupta ada göre (yalnızca gösterim)
  {
    /** @param {Ogrenci} og */
    const _sira = og => {
      const pk = S.ozelPaketler.filter(p => p.ogrenciId === og.id);
      return pk.some(p => ozelPaketEksikTutar(p) > 0) ? 0 : pk.some(ozelPaketAktifMi) ? 1 : 2;
    };
    /** @param {Ogrenci} og */
    const _ad = og => (og.ad || '') + ' ' + (og.soyad || '');
    const _s = ozelListe.map(og => ({ og, k: _sira(og) }));
    _s.sort((x, y) => x.k - y.k || _ad(x.og).localeCompare(_ad(y.og), 'tr'));
    ozelListe.splice(0, ozelListe.length, ..._s.map(x => x.og));
  }
  if (ozelListe.length) {
    const acik = aramaKucuk ? true : ODEME_ACIK.has('_ozel_');
    html += `<div class="odeme-sinif-grup" style="--grup-renk:var(--purple);"><div class="odeme-sinif-baslik" onclick="toggleOdemeSinif('_ozel_')" style="--grup-renk:var(--purple);"><div><div class="odeme-sinif-adi" style="color:var(--purple);">${t('ozel_dersler')}</div><div style="font-size:12px;color:var(--text2);margin-top:2px;">${ogrenciAdet(ozelListe.length)}</div></div><span class="odeme-sinif-chevron${acik ? ' open' : ''}" id="odeme-chev-_ozel_">›</span></div><div class="odeme-sinif-body${acik ? ' open' : ''}" id="odeme-body-_ozel_">`;
    ozelListe.forEach(og => {
      const paketler = S.ozelPaketler
        .filter(p => p.ogrenciId === og.id)
        .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
      const topOzel = paketler.reduce((s, p) => s + ozelPaketOdenen(p), 0);
      const eksikO = paketler.reduce((s, p) => s + ozelPaketEksikTutar(p), 0);
      const aktif = paketler.find(ozelPaketAktifMi);
      const ogAcikO = OZEL_ODEME_OG_ACIK.has(og.id);
      const paketSatirlari = ogAcikO
        ? `<div style="margin-top:9px;display:flex;flex-direction:column;gap:4px;">${
            paketler.length
              ? paketler
                  .map(p => {
                    const od = ozelPaketOdenen(p),
                      ek = ozelPaketEksikTutar(p),
                      tp = Number(p.tutar) || 0;
                    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:var(--radius-sm);background:var(--surface2);border:1px solid var(--border);border-left:3px solid ${ek > 0 ? 'var(--accent)' : 'var(--green)'};">
          <div style="min-width:0;"><div style="font-size:12px;font-weight:600;">${fmtSaat(Number(p.toplamSaat) || 0)} ${t('saatlik_paket')}</div><div style="font-size:11px;color:var(--text3);">${formatDate(p.tarih)}</div></div>
          <div style="text-align:right;flex-shrink:0;"><div style="font-size:12px;font-weight:600;">${od.toLocaleString(LC())} / ${tp.toLocaleString(LC())} ₺</div>${ek > 0 ? `<div style="font-size:11px;color:var(--accent);font-weight:600;">${t('kalan_tl').replace('{n}', ek.toLocaleString(LC()))}</div>` : `<div style="font-size:11px;color:var(--green);">${t('odendi')}</div>`}</div>
        </div>`;
                  })
                  .join('')
              : `<div style="font-size:12px;color:var(--text3);">${t('henuz_paket_yok')}</div>`
          }</div>`
        : '';
      html += `<div class="odeme-card" style="cursor:pointer;" onclick="toggleOzelOdemeOg('${og.id}')"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;"><div style="display:flex;align-items:center;gap:8px;min-width:0;"><div><div style="font-size:13px;font-weight:500;"><span class="og-ad-r og-ad-${og.cinsiyet || ''}">${og.ad} ${og.soyad || ''}</span></div><div style="font-size:11px;color:var(--text2);">${ozelKalanSaatMetni(paketler) || t('aktif_paket_yok')}</div>${eksikO > 0 ? `<div style="font-size:11px;color:var(--accent);font-weight:600;white-space:nowrap;">${L3('Ödeme eksik', 'Payment due', 'Не оплачено')}</div>` : ''}</div></div><div style="text-align:right;flex-shrink:0;"><span class="badge ${aktif ? 'badge-cyan' : 'badge-gray'}">${aktif ? t('filter_aktif') : t('bitti')}</span><div style="font-size:11px;color:var(--text2);margin-top:2px;font-weight:600;">${topOzel.toLocaleString(LC())} ₺</div>${eksikO > 0 ? `<div style="font-size:11px;color:var(--accent);font-weight:600;">Kalan ${eksikO.toLocaleString(LC())} ₺</div>` : ''}</div></div>${paketSatirlari}<div style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap;" onclick="event.stopPropagation()"><button class="btn btn-accent btn-sm" style="flex:1;" onclick="ozelOdemeAl('${og.id}')">＋ ${t('odeme_al')}</button><button class="btn btn-sm" style="flex:1;background:#a78bfa22;color:var(--purple);border:1px solid #a78bfa50;" onclick="ozelPaketleriAc('${og.id}')">📦 Paketler</button>${waBtnPopup(og.tel, og.ad + ' ' + (og.soyad || ''), t('ozel_dersler'))}</div></div>`;
    });
    html += `</div></div>`;
  }
  // Grup sınıfları
  // Kapalı sınıflar en altta ayrı bir başlıkla gösterilir; kapalı sınıf için ödeme beklenmez
  let kapaliBaslikYazildi = false;
  const _yenTum = getYaklasanlar(); // Ana Sayfa 'Paket Yenileme' ile aynı kaynak: paketi bitti / süresi doldu sayıları
  S.siniflar
    .map((si, i) => ({ si, i }))
    .sort((a, b) => {
      /** @param {{ i: number, si: Sinif }} x */
      const gi = x => {
        const k = SINIF_GUNLER.indexOf(/** @type {string} */ (x.si.gun));
        return k < 0 ? 99 : k;
      };
      return (
        ((a.si.durum || 'aktif') === 'pasif') - ((b.si.durum || 'aktif') === 'pasif') ||
        gi(a) - gi(b) ||
        saatSiraDegeri(a.si.saat) - saatSiraDegeri(b.si.saat) ||
        (a.si.ad || '').localeCompare(b.si.ad || '', 'tr')
      );
    })
    .forEach(({ si, i: siIdx }) => {
      const kapali = (si.durum || 'aktif') === 'pasif';
      const grupRenk = RENK_BAR[siIdx % RENK_BAR.length];
      // Kapalı sınıflarda pasif/ayrılmış öğrenciler de listelenir (sınıf geçmişi görünsün); açık sınıflarda sadece aktifler
      const kayitlar = (si.kayitlar || []).filter(k => {
        const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
        return og && (kapali || !!aramaKucuk || (og.durum || 'aktif') === 'aktif') && aramaEslesir(og.ad, og.soyad);
      });
      // Arama yapılırken: öğrenci artık bu sınıfta kayıtlı değilse (taşınmış/çıkarılmış) ama burada ödemesi varsa 'eski kayıt' olarak gösterilir
      if (aramaKucuk)
        S.ogrenciler
          .filter(
            og =>
              aramaEslesir(og.ad, og.soyad) &&
              !(si.kayitlar || []).some(k => k.ogrenciId === og.id) &&
              ogSiOd(og.id, si.id).length
          )
          .forEach(og =>
            kayitlar.push(/** @type {Kayit} */ ({ ogrenciId: og.id, tip: 'paket', _eski: true, id: 'eski_' + og.id }))
          );
      if (!kayitlar.length) return;
      if (kapali && !kapaliBaslikYazildi) {
        kapaliBaslikYazildi = true;
        // Kapalı sınıflar varsayılan olarak katlanmış gelir; başlığa dokununca açılır (arama yapılıyorsa otomatik açık)
        const _kapaliSay = S.siniflar.filter(
          x =>
            (x.durum || 'aktif') === 'pasif' &&
            (x.kayitlar || []).some(k => {
              const o = S.ogrenciler.find(z => z.id === k.ogrenciId);
              return o && aramaEslesir(o.ad, o.soyad);
            })
        ).length;
        html += `<div class="sec-title" onclick="toggleOdemeKapali()" style="margin:18px 0 8px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;user-select:none;"><span>🔒 ${t('pasif_siniflar')} (${_kapaliSay})</span><span style="font-size:18px;line-height:1;transition:transform .2s;transform:rotate(${ODEME_KAPALI_ACIK || aramaKucuk ? '90' : '0'}deg);">›</span></div>`;
      }
      if (kapali && !ODEME_KAPALI_ACIK && !aramaKucuk) return;
      // Bekleyen: dondurulmamış ve bu ay ödemesi olmayan (kapalı sınıfta kimse beklenmez)
      const bek = kapali
        ? 0
        : kayitlar.filter(k => {
            if (k.donduruldu || k._eski) return false;
            const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
            if (!og) return false;
            const buAyOd = ogSiOd(og.id, si.id).some(o => {
              const tr = o.tarih;
              if (!tr) return false;
              return ayKey(new Date(tr + 'T00:00:00').getFullYear(), new Date(tr + 'T00:00:00').getMonth() + 1) === bk;
            });
            if (buAyOd) return false;
            const h = hesaplaKayit(og.id, si.id);
            const gh = h ? h.hak : k.hak;
            return gh <= 0;
          }).length;
      const acik = aramaKucuk ? true : ODEME_ACIK.has(si.id);
      const _ys0 = yenSay(_yenTum.filter(x => x.sinif.id === si.id));
      html += `<div class="odeme-sinif-grup" style="--grup-renk:${grupRenk};"><div class="odeme-sinif-baslik" onclick="toggleOdemeSinif('${si.id}')" style="--grup-renk:${grupRenk};"><div><div class="odeme-sinif-adi">${si.ad}</div><div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">${kapali ? `<span class="badge badge-gray" style="font-size:10px;">${t('kapali_kisa')}</span>` : _ys0.bitti || _ys0.son ? (_ys0.bitti ? `<span class="badge badge-red" style="font-size:10px;">${_ys0.bitti} ${t('paket_bitti_kucuk')}</span>` : '') + (_ys0.son ? `<span class="badge badge-amber" style="font-size:10px;">${_ys0.son} ${t('son_ders_kucuk')}</span>` : '') : '<span class="badge badge-green" style="font-size:10px;">' + t('hepsi_odedi') + '</span>'}</div></div><div style="display:flex;align-items:center;gap:7px;"><span class="odeme-sinif-chevron${acik ? ' open' : ''}" id="odeme-chev-${si.id}">›</span></div></div><div class="odeme-sinif-body${acik ? ' open' : ''}" id="odeme-body-${si.id}">`;
      {
        const _s = sinifKalanSira(kayitlar, si.id);
        kayitlar.splice(0, kayitlar.length, ..._s);
      }
      kayitlar.forEach(k => {
        const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
        if (!og) return;
        const donduruldu = !!k.donduruldu;
        const ods = ogSiOd(og.id, si.id);
        const top = ods.reduce((s, o) => s + (o.tutar || 0), 0) - odemelerIadeToplami(ods);
        const bAy = ods.some(o => {
          const tr = o.tarih;
          if (!tr) return false;
          const d = new Date(tr + 'T00:00:00');
          return ayKey(d.getFullYear(), d.getMonth() + 1) === bk;
        });
        const h = k._eski ? null : hesaplaKayit(og.id, si.id);
        const gh = h ? h.hak : k.hak;
        // Aktif ders hakkı varsa (paket bu ay içinde geçerliyse) "Ödendi" göster
        // Paketi bitmişse bu ay ödemesi olsa da ödeme bekler (kart ve 'Ödeme Al' düğmesi rozetle aynı şeyi söylesin)
        const _y =
          kapali || donduruldu || k._eski ? null : _yenTum.find(x => x.og.id === og.id && x.sinif.id === si.id);
        const odendi = !(_y && yenHak(_y) <= 0) && (bAy || (k.tip === 'paket' && gh > 0));
        const statusBadge = k._eski
          ? '<span class="badge badge-gray">Eski kayıt</span>'
          : donduruldu
            ? `<span class="badge badge-amber">🥶 ${t('donduruldu')}</span>`
            : kapali && !odendi
              ? `<span class="badge badge-gray">${t('kapali_kisa')}</span>`
              : (() => {
                  if (_y && yenHak(_y) <= 0) return `<span class="badge badge-red">${t('paket_bitti')}</span>`;
                  if (_y && yenHak(_y) === 1) return `<span class="badge badge-amber">${t('son_ders_kaldi')}</span>`;
                  return `<span class="badge ${odendi ? 'badge-green' : 'badge-red'}">${odendi ? t('odendi') : t('bekliyor')}</span>`;
                })();
        html += `<div class="odeme-card oc-${k._eski ? 'eski' : donduruldu ? 'dondu' : kapali && !odendi ? 'kapali' : odendi ? 'odendi' : 'bekliyor'}" style="${donduruldu ? 'opacity:.7;' : ''}">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            <div style="min-width:0;flex:1;"><div class="oc-ad" style="font-size:13px;font-weight:500;"><span class="og-ad-r og-ad-${og.cinsiyet || ''}">${og.ad} ${og.soyad || ''}</span></div>
            <div class="bil-satir bil-sar oc-alt" style="font-size:11px;">${k._eski ? '<span class="bil-hap">Bu sınıftan ayrılmış · ödeme geçmişi</span>' : (donduruldu ? '<span class="bil-hap">🥶 ' + t('donduruldu') + '</span>' : '') + (k.tip === 'paket' || donduruldu ? '<span class="bil-hap">' + kalanDersMetni(h, gh) + '</span>' : '') + (!donduruldu && k.tip === 'paket' && h?.bitisTarih ? '<span class="bil-hap">' + bitisKisa(h.bitisTarih) + '</span>' : '')}</div></div>
          </div>
          <div style="text-align:right;flex-shrink:0;"><div class="oc-ust-sag">${k._eski ? '' : `<span class="oc-tip" title="${k.tip === 'paket' ? L3('Paket', 'Package', 'Пакет') : L3('Tek ders', 'Drop-in', 'Разовое')}">${k.tip === 'paket' ? L3('P', 'P', 'П') : L3('T', 'D', 'Р')}</span>`}${statusBadge}</div><div class="oc-top" style="font-size:11px;color:var(--text2);margin-top:2px;font-weight:600;">${top.toLocaleString(LC())} ₺</div></div>
        </div>
        <div class="oc-aksiyon" style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap;">
          ${!donduruldu && !k._eski ? `<button class="btn btn-accent btn-sm" style="flex:1;" onclick="openOdemeModal('${og.id}','${si.id}')">＋ ${t('odeme_al')}</button>` : ''}
          <button class="btn btn-sm" style="flex:1;background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="openOdemeDetay('${og.id}','${si.id}')">${t('gecmis')}</button>
          ${waBtnPopup(og.tel, og.ad + ' ' + (og.soyad || ''), si.ad)}
        </div>
      </div>`;
      });
      html += `</div></div>`;
    });
  if (
    aramaKucuk &&
    !S.siniflar.some(si =>
      (si.kayitlar || []).some(k => {
        const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
        return og && (og.durum || 'aktif') === 'aktif' && aramaEslesir(og.ad, og.soyad);
      })
    ) &&
    !S.odemeler.some(od => {
      const og = S.ogrenciler.find(o => o.id === od.ogrenciId);
      return og && aramaEslesir(og.ad, og.soyad);
    }) &&
    !ozelListe.length
  ) {
    html += `<div class="empty"><div class="empty-icon">🔍</div><div class="empty-text">"${ODEME_ARAMA}" ile eşleşen öğrenci bulunamadı.</div></div>`;
  }
  el.innerHTML = html;
}
