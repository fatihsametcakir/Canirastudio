import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayDevamMi, ayKey } from '../cekirdek/tarih.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { egEsc } from '../egitmen-paneli/baglanti.js';
import { ayHesapla } from '../hesap/ay-hesabi.js';
import { EG_BEKLEYEN } from '../hesap/egitmen-odemesi.js';
import { pratikKiraAyToplami } from '../hesap/kira.js';
import { ozelGelirKalemleri, ozelKalemKomisyon, ozelKomisyonAy } from '../hesap/ozel-ders.js';
import { egDonemAraligi, egDonemIndex, egGuncelDonemIndex } from '../hesap/sinif-donemleri.js';
import { ayBilgiHazirla } from '../hesap/sinif-geliri.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { egBekleyenAyKey, egOdenmemisEtiket, egYolDugme } from './egitmen-odemeleri.js';
import { asistanBirikenHtml, egDonemBlokHtml, hesapSatir, pratikHesapNot, zararNotu } from './sinif-detaylari.js';
import { SINIF_GUNLER, saatSiraDegeri } from '../sinif/siniflar-ekrani.js';

export let GIDER_RAPOR_ACIK = new Set();
export let GIDER_AY = null;
let GIDER_DONEM_IDX = {};
export function toggleGiderKart(id) {
  if (GIDER_RAPOR_ACIK.has(id)) GIDER_RAPOR_ACIK.delete(id);
  else GIDER_RAPOR_ACIK.add(id);
  const body = document.getElementById('gr-body-' + id),
    chev = document.getElementById('gr-chev-' + id);
  if (!body || !chev) return;
  const a = GIDER_RAPOR_ACIK.has(id);
  body.classList.toggle('open', a);
  chev.classList.toggle('open', a);
}
// ── GİDER RAPORU ───────────────────────────────────────
// Gider Raporu'nda sınıf bazlı (kira/asistan) hesap için gösterilecek dönem:
// seçili ay güncel aysa sınıfın güncel dönemi, başka bir aysa o ayın son gününü içeren dönem.
function giderSinifDonemIdx(si) {
  if (GIDER_DONEM_IDX[si.id] != null) return GIDER_DONEM_IDX[si.id];
  const simdi = simdikiZaman();
  const guncelAy = simdi.getFullYear() + '-' + String(simdi.getMonth() + 1).padStart(2, '0');
  if (!GIDER_AY || GIDER_AY === guncelAy) return egGuncelDonemIndex(si);
  const [y, m] = GIDER_AY.split('-').map(Number);
  const son = new Date(y, m, 0);
  const str =
    son.getFullYear() +
    '-' +
    String(son.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(son.getDate()).padStart(2, '0');
  // Dönemler 28 gün olduğu için ay sonu çoğu zaman bir SONRAKİ ayda biten dönemin içine düşer
  // (Kasım ve Aralık aynı dönemi gösterirdi). Bu yüzden seçilen ayda BİTEN dönem alınır.
  let i = Math.max(0, egDonemIndex(si, str));
  const ar = egDonemAraligi(si, i);
  if (i > 0 && ar.bitis > son) i--;
  return i;
}
function sinifDonemDegistir(siId, delta) {
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) return;
  const guncel = giderSinifDonemIdx(si);
  GIDER_DONEM_IDX[siId] = Math.max(0, guncel + delta);
  renderGiderRapor();
}
export async function renderGiderRapor() {
  const el = document.getElementById('gider-rapor-content');
  if (!el) return;

  const simdi = simdikiZaman();
  if (!GIDER_AY) GIDER_AY = `${simdi.getFullYear()}-${String(simdi.getMonth() + 1).padStart(2, '0')}`;

  const [yil, ay] = GIDER_AY.split('-').map(Number);
  const ayLabel_ = new Date(yil, ay - 1, 1).toLocaleDateString(LC(), { month: 'long', year: 'numeric' });
  const oncekiAy = `${ay === 1 ? yil - 1 : yil}-${String(ay === 1 ? 12 : ay - 1).padStart(2, '0')}`;
  const sonrakiAy = `${ay === 12 ? yil + 1 : yil}-${String(ay === 12 ? 1 : ay + 1).padStart(2, '0')}`;
  const buAyKey = ayKey(yil, ay);

  const basEgitmenler = S.egitmenler.filter(e => e.basEgitmen);
  const basEgitmen = basEgitmenler[0] || null; // geriye dönük uyumluluk

  // ── Gelir (o ay kasaya giren) ──────
  const _ayB = ayBilgiHazirla();
  const _ah = ayHesapla(buAyKey, _ayB);
  const grupGelir = _ah.grupGelir;
  const ozelGelir = _ah.ozelGelir;
  const toplamGelir = _ah.toplamGelir;
  const _bitti = (() => {
    const s = simdikiZaman();
    return buAyKey < ayKey(s.getFullYear(), s.getMonth() + 1);
  })();
  const _onc = _bitti ? ayHesapla(oncekiAy, _ayB) : null;
  const _oncAd = new Date(ay === 1 ? yil - 1 : yil, (ay === 1 ? 12 : ay - 1) - 1, 1).toLocaleDateString(LC(), {
    month: 'long'
  });
  const _gore = L3(_oncAd + ' ayına göre', 'vs ' + _oncAd, 'к прошлому месяцу');
  const _dSatir = (fark, metin) => {
    const r = fark > 0 ? 'var(--green)' : fark < 0 ? 'var(--accent)' : 'var(--text3)',
      o = fark > 0 ? '↑' : fark < 0 ? '↓' : '=';
    return (
      '<div class="gecen-ay-degisim" style="font-size:11px;font-weight:600;color:' +
      r +
      ';margin-top:2px;white-space:nowrap;text-align:right;">' +
      o +
      ' ' +
      metin +
      ' <span style="font-weight:500;color:var(--text3);">' +
      _gore +
      '</span></div>'
    );
  };
  const _gelirDelta =
    _onc && _onc.toplamGelir > 0
      ? _dSatir(
          toplamGelir - _onc.toplamGelir,
          (() => {
            const y = Math.abs(Math.round(((toplamGelir - _onc.toplamGelir) / _onc.toplamGelir) * 100));
            return LANG === 'tr' ? '%' + y : y + '%';
          })()
        )
      : '';

  // ── Sınıf bazlı hesaplama ─────────────────────────────
  // Asistan varsa:
  //   asistanOdeme = sinifGelir × (asistanPct/100)          → GİDER
  //   basEgitmenKar = sinifGelir − asistanOdeme − kira      → GELİR (gider değil)
  // Baş eğitmen varsa:
  //   basEgitmenKar = sinifGelir − kira                     → GELİR (gider değil)

  const _aktifler = S.siniflar.filter(si => (si.durum || 'aktif') !== 'pasif');
  const sinifDetaylar = _ah.siniflar.map(d => {
    d.idx = Math.max(0, _aktifler.indexOf(d.si));
    return d;
  });
  // Gider Raporu'nda sınıflar gün ve saate göre dizilir (renkler d.idx ile sabit kalır)
  {
    const gi = d => {
      const k = SINIF_GUNLER.indexOf(d.si.gun);
      return k < 0 ? 99 : k;
    };
    sinifDetaylar.sort(
      (a, b) =>
        gi(a) - gi(b) ||
        saatSiraDegeri(a.si.saat) - saatSiraDegeri(b.si.saat) ||
        (a.si.ad || '').localeCompare(b.si.ad || '', 'tr')
    );
  }

  const toplamKira = sinifDetaylar.reduce((s, d) => s + d.kira, 0);
  const toplamPratikKira = _ah.pratik; // bölünen + bölünmeyen toplam
  const toplamAsistanOdeme = sinifDetaylar.reduce((s, d) => s + d.asistanOdeme + d.asistan2Odeme, 0);
  const toplamBasEgitmenKar = sinifDetaylar.reduce((s, d) => s + d.basEgitmenKar, 0);
  // Her baş eğitmen için kendi sınıflarının kârı — artık her sınıfın karPaylari
  // listesi üzerinden dağıtılıyor, böylece iki baş eğitmenli sınıflarda ikisi
  // de kendi payını alıyor (eskiden sadece 1. eğitmen slotuna yazılıyordu).
  const basEgitmenKarMap = {};
  basEgitmenler.forEach(be => {
    basEgitmenKarMap[be.id] = 0;
  });
  let atanamamisKar = 0;
  sinifDetaylar.forEach(d => {
    d.karPaylari.forEach(kp => {
      if (kp.egitmenId && basEgitmenKarMap.hasOwnProperty(kp.egitmenId)) {
        basEgitmenKarMap[kp.egitmenId] += kp.tutar;
      } else {
        // Eğitmeni yok veya baş eğitmen değil — kârı tüm baş eğitmenlere eşit böl
        atanamamisKar += kp.tutar;
      }
    });
  });
  if (basEgitmenler.length > 0) {
    const payBasina = Math.round(atanamamisKar / basEgitmenler.length);
    basEgitmenler.forEach(be => {
      basEgitmenKarMap[be.id] += payBasina;
    });
  }
  // Özel ders gelirini de ilgili baş eğitmenin kârına ekle
  let ozelAtanamamisKar = 0;
  ozelGelirKalemleri().forEach(p => {
    if (!p.tarih) return;
    const d = new Date(p.tarih + 'T00:00:00');
    if (ayKey(d.getFullYear(), d.getMonth() + 1) !== buAyKey) return;
    const atananBas = (p.egitmenIds || []).map(id => basEgitmenler.find(e => e.id === id)).find(Boolean);
    const kom = ozelKalemKomisyon(p);
    if (atananBas && basEgitmenKarMap.hasOwnProperty(atananBas.id)) {
      basEgitmenKarMap[atananBas.id] += p.tutar || 0;
    } else if (kom) {
      ozelAtanamamisKar += kom.studyo; // eğitmenin payı gider; kalan stüdyo kârı
    } else {
      ozelAtanamamisKar += p.tutar || 0;
    }
  });
  const ozelKomGruplari = Object.values(ozelKomisyonAy(buAyKey)).sort((a, b) =>
    (a.egitmen.ad || '').localeCompare(b.egitmen.ad || '', LC())
  );
  const toplamOzelKomisyon = ozelKomGruplari.reduce((s, g) => s + g.pay, 0);
  if (basEgitmenler.length > 0 && ozelAtanamamisKar > 0) {
    const payBasina2 = Math.round(ozelAtanamamisKar / basEgitmenler.length);
    basEgitmenler.forEach(be => {
      basEgitmenKarMap[be.id] += payBasina2;
    });
  }
  // Net kâr = toplam gelir − kiralar − asistan ödemeleri − özel ders stüdyo kirası (tek sefer, paylaşımlı)
  const ozelStudyoKira = _ah.ozelStudyoKira;
  const netKar = _ah.net; // = Toplam Gelir − Toplam Gider

  let html = `
    <div class="gider-ay-nav">
      ${egYolDugme('geri', oncekiAy)}
      <div class="gider-ay-ad">${ayLabel_}</div>
      ${egYolDugme('ileri', sonrakiAy)}
    </div>

    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--greenbg),transparent);border:1px solid #34d39930;margin-bottom:10px;">
      <div style="font-size:11px;color:var(--text2);margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em;">${t('gelir')}</div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">${t('grup_dersler')}</span><span style="font-weight:600;color:${srRenk(grupGelir)};">${grupGelir.toLocaleString(LC())} ₺</span></div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">${t('ozel_dersler')}</span><span style="font-weight:600;color:${srRenk(ozelGelir)};">${ozelGelir.toLocaleString(LC())} ₺</span></div>
      ${(_ah.ekGelir || []).map(x => `<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">➕ ${egEsc(x.ad)}${x.aciklama ? `<span style="display:block;font-size:11px;color:var(--text3);">${egEsc(x.aciklama)}</span>` : ''}</span><span style="font-weight:600;color:${srRenk(x.tutar)};">${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
      <div class="gider-satir" style="border-top:1px solid #34d39940;margin-top:4px;padding-top:8px;">
        <span style="font-weight:700;">${t('toplam_gelir')}</span>
        <span style="display:flex;flex-direction:column;align-items:flex-end;"><span style="font-size:16px;font-weight:700;color:${srRenk(toplamGelir)};">${toplamGelir.toLocaleString(LC())} ₺</span>${_gelirDelta}</span>
      </div>
    </div>

    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--accentbg),transparent);border:1px solid #ff6b6b30;margin-bottom:10px;">
      <div style="font-size:11px;color:var(--text2);margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em;">${t('giderler')}</div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🏠 ${t('toplam_kira')}</span><span style="font-weight:600;color:${srRenk(-toplamKira)};">${toplamKira > 0 ? '−' : ''}${toplamKira.toLocaleString(LC())} ₺</span></div>
      ${true ? `<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🏋️ ${t('x_pratik_kirasi')}</span><span style="font-weight:600;color:${srRenk(-toplamPratikKira)};">${toplamPratikKira > 0 ? '−' : ''}${toplamPratikKira.toLocaleString(LC())} ₺</span></div>` : ''}
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🧑‍🏫 ${t('asistan_odemeleri')}</span><span style="font-weight:600;color:${srRenk(-toplamAsistanOdeme)};">${toplamAsistanOdeme > 0 ? '−' + toplamAsistanOdeme.toLocaleString(LC()) : '0'} ₺</span></div>
      ${true ? `<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🎓 ${t('ozel_egitmen_paylari')}</span><span style="font-weight:600;color:${srRenk(-toplamOzelKomisyon)};">${toplamOzelKomisyon > 0 ? '−' : ''}${toplamOzelKomisyon.toLocaleString(LC())} ₺</span></div>` : ''}
      ${true ? `<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🎓 ${t('ozel_ders_studyo_kirasi')}</span><span style="font-weight:600;color:${srRenk(-ozelStudyoKira)};">${ozelStudyoKira > 0 ? '−' : ''}${ozelStudyoKira.toLocaleString(LC())} ₺</span></div>` : ''}
      ${(_ah.ek || [])
        .filter(x => x.tutar > 0)
        .map(
          x =>
            `<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🧾 ${egEsc(x.ad)}</span><span style="font-weight:600;color:${srRenk(-x.tutar)};">${'−'}${x.tutar.toLocaleString(LC())} ₺</span></div>`
        )
        .join('')}
      <div class="gider-satir" style="border-top:1px solid #ff6b6b40;margin-top:4px;padding-top:8px;">
        <span style="font-weight:700;">${t('toplam_gider')}</span>
        <span style="font-size:16px;font-weight:700;color:${srRenk(-(toplamKira + toplamPratikKira + toplamAsistanOdeme + toplamOzelKomisyon + ozelStudyoKira + _ah.ekToplam))};">${toplamKira + toplamPratikKira + toplamAsistanOdeme + toplamOzelKomisyon + ozelStudyoKira + _ah.ekToplam > 0 ? '−' : ''}${toplamKira + toplamPratikKira + toplamAsistanOdeme + toplamOzelKomisyon + ozelStudyoKira + _ah.ekToplam > 0 ? (toplamKira + toplamPratikKira + toplamAsistanOdeme + toplamOzelKomisyon + ozelStudyoKira + _ah.ekToplam).toLocaleString(LC()) + ' ₺' : '0 ₺'}</span>
      </div>
    </div>

    <div style="box-sizing:border-box;height:44px;overflow:hidden;font-size:10.5px;color:var(--text3);background:var(--surface2);border-radius:8px;padding:6px 10px;margin:-4px 0 10px;line-height:1.4;visibility:${ayDevamMi(buAyKey) ? 'visible' : 'hidden'};">${t('gg_ay_devam_not')}</div>${asistanBirikenHtml()}
    ${ozelKomGruplari
      .map(
        g => `
    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--cyanbg),transparent);border:1px solid #22d3ee30;margin-bottom:10px;">
      <div style="font-size:11px;color:var(--text2);margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em;">🎓 ${t('ozel_dersler')} · ${g.egitmen.ad}</div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">${t('paket_tutari')}</span><span style="font-weight:600;color:${srRenk(g.tutar)};">${g.tutar.toLocaleString(LC())} ₺</span></div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">👤 ${g.egitmen.ad} (%${g.pct})</span><span style="font-weight:600;color:${srRenk(-g.pay)};">−${g.pay.toLocaleString(LC())} ₺</span></div>
      <div class="gider-satir" style="border-top:1px solid #22d3ee40;margin-top:4px;padding-top:8px;"><span style="font-weight:700;">${t('studyo_kari')} (%${Math.round((100 - g.pct) * 100) / 100})</span><span style="font-size:15px;font-weight:700;color:${srRenk(g.studyo)};">${g.studyo.toLocaleString(LC())} ₺</span></div>
    </div>`
      )
      .join('')}

    ${
      basEgitmenler.length > 0
        ? basEgitmenler
            .map(be => {
              const beKar = basEgitmenKarMap[be.id] || 0;
              return `
    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--purplebg),transparent);border:1px solid #a78bfa30;margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:13px;font-weight:600;">⭐ ${be.ad} ${t('kari')}</div>
          <div style="font-size:11px;color:var(--text2);margin-top:2px;">${t('kendi_siniflari')}</div>
        </div>
        <div style="font-size:18px;font-weight:700;color:${srRenk(beKar)};">${beKar.toLocaleString(LC())} ₺</div>
      </div>
    </div>`;
            })
            .join('')
        : ''
    }

    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,${netKar >= 0 ? 'var(--cyanbg)' : 'var(--accentbg)'},transparent);border:1px solid ${netKar >= 0 ? '#22d3ee40' : '#ff6b6b40'};margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div style="flex:1 1 0;min-width:0;">
          <div style="font-size:15px;font-weight:700;">${t('net_kar')}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;"><div style="font-size:22px;font-weight:700;color:${srRenk(netKar)};">${netKar > 0 ? '+' : ''}${netKar.toLocaleString(LC())} ₺</div>${_onc ? _dSatir(netKar - _onc.net, Math.abs(netKar - _onc.net).toLocaleString(LC()) + ' ₺') : ''}</div>
      </div>
      <div class="tek-satir-sigdir" style="font-size:11px;color:var(--text2);margin-top:2px;white-space:nowrap;">${L3('(Toplam Gelir − Toplam Gider)', '(Total Income − Total Expenses)', '(Общий доход − Общие расходы)')}</div>
      ${netKar === 0 ? `<div style="font-size:10.5px;color:var(--amber);margin-top:6px;line-height:1.4;">ℹ️ ${toplamGelir > 0 ? 'Bu ayki gelir giderleri tam karşıladığı için net kâr 0 ₺.' : 'Bu ay henüz gelir kaydı olmadığı için net kâr 0 ₺.'}</div>` : ''}
    </div>`;

  const _sinifBas = html.length;
  // Bu dönemde geliri olmayan ama ödemesi bekleyen sınıflar için ayrı uyarı kartı
  {
    const gorunen = new Set(sinifDetaylar.map(d => d.si.id));
    [...new Set(EG_BEKLEYEN.filter(b => egBekleyenAyKey(b) === GIDER_AY).map(b => b.siId))]
      .filter(id => !gorunen.has(id))
      .forEach(id => {
        const si = S.siniflar.find(x => x.id === id);
        if (!si) return;
        html += `<div class="egitmen-pay-kart eg-kart-uyari" style="margin-bottom:8px;"><div style="font-size:14px;font-weight:600;">${si.ad}</div>${egOdenmemisEtiket(id)}</div>`;
      });
  }
  if (sinifDetaylar.length) {
    html += `<div style="font-size:11px;font-weight:600;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px;">${t('siniftagore')}</div>
    <div style="font-size:11px;color:var(--text3);background:var(--surface2);border-radius:8px;padding:8px 10px;margin-bottom:10px;line-height:1.5;">${t('gg_not_sinif')}</div><div class="gg-baslik-seridi"><span class="gg-bs-sol">Sınıf · Eğitmen</span><span class="gg-bs-sag"><b>${t('gg_alinan_odeme')}</b><i>${ayLabel_}</i></span></div>`;
    sinifDetaylar.forEach(d => {
      const renk = RENK_BAR[d.idx % RENK_BAR.length];
      const karRenk = srRenk(d.basEgitmenKar);
      const isAsistan = d.egitmen && !d.egitmen.basEgitmen;
      const donemFmt = dt => dt.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
      const donemAyEtiketi = (bas, bitis) => {
        const ay1 = bas.toLocaleDateString(LC(), { month: 'long', year: 'numeric' });
        const ay2 = bitis.toLocaleDateString(LC(), { month: 'long', year: 'numeric' });
        return ay1 === ay2 ? ay1 : ay1 + ' – ' + ay2;
      };

      const kartAcik = GIDER_RAPOR_ACIK.has(d.si.id);
      const egBek = EG_BEKLEYEN.some(b => b.siId === d.si.id && egBekleyenAyKey(b) === GIDER_AY);
      html += `<div class="egitmen-pay-kart${egBek ? ' eg-kart-uyari' : ''}" style="border-left:3px solid ${renk};margin-bottom:8px;--grup-renk:${renk};">
        <div class="gr-kart-baslik" onclick="toggleGiderKart('${d.si.id}')" style="display:flex;justify-content:space-between;align-items:center;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <div style="min-width:0;">
              <div style="font-size:14px;font-weight:600;">${d.si.ad}</div>
              ${d.egitmen ? `<div style="font-size:11px;color:var(--text2);margin-top:1px;">${d.egitmen.basEgitmen ? '⭐' : '👤'} ${d.egitmen.ad}${d.egitmen2 ? ` · ${d.egitmen2.basEgitmen ? '⭐' : '👤'} ${d.egitmen2.ad}` : ''}</div>` : ''}
              ${egOdenmemisEtiket(d.si.id)}
            </div>
          </div>
          <span style="display:flex;align-items:center;gap:10px;flex-shrink:0;"><span style="font-size:14px;font-weight:700;color:var(--text);">${d.sinifGelir.toLocaleString(LC())} ₺</span><span class="odeme-sinif-chevron${kartAcik ? ' open' : ''}" id="gr-chev-${d.si.id}" style="flex-shrink:0;">›</span></span>
        </div>
        <div class="gr-kart-body${kartAcik ? ' open' : ''}" id="gr-body-${d.si.id}">
        ${
          false
            ? `
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">👤 ${d.asistanAd} ${t('payi')} (%${d.asistanPct}) · bu ayki derslere göre</span>
          <span style="display:flex;align-items:center;gap:8px;"><span style="color:${srRenk(-d.asistanOdeme)};font-weight:600;">${d.asistanOdeme > 0 ? '−' + d.asistanOdeme.toLocaleString(LC()) + ' ₺' : '0 ₺'}</span></span>
        </div>
        ${false ? `<div style="font-size:10.5px;color:var(--amber);margin:-4px 0 4px;">${t('kira_yetmedi_uyari')}</div>` : ''}`
            : ''
        }

        ${
          false
            ? `
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">👤 ${d.asistan2Ad} payı (%${d.asistan2Pct}) · bu ayki derslere göre</span>
          <span style="display:flex;align-items:center;gap:8px;"><span style="color:${srRenk(-d.asistan2Odeme)};font-weight:600;">${d.asistan2Odeme > 0 ? '−' + d.asistan2Odeme.toLocaleString(LC()) + ' ₺' : '0 ₺'}</span></span>
        </div>
        ${false ? `<div style="font-size:10.5px;color:var(--amber);margin:-4px 0 4px;">Kalan tutar bu payı karşılamadı</div>` : ''}`
            : ''
        }

        ${egDonemBlokHtml(d.si, buAyKey)}
        <div class="hs-kutu"><div class="hs-bas">${(a => L3(a + ' Ayı Kasası', a + ' Cash', 'Касса за ' + a))(new Date(+GIDER_AY.slice(0, 4), +GIDER_AY.slice(5, 7) - 1, 1).toLocaleDateString(LC(), { month: 'long' }))}</div><div class="hs-alt">${L3('Bu ay kasaya giren ve çıkan para', 'Money in and out this month', 'Деньги, поступившие и ушедшие за месяц')}</div>
        ${hesapSatir(L3('Kasaya Giren', 'Money In', 'Поступило'), d.sinifGelir)}
        ${
          d.iade && d.iade.toplam > 0
            ? `
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">↩ İade edilen dersler</span>
          <span style="color:${srRenk(-d.iade.toplam)};font-weight:600;">−${d.iade.toplam.toLocaleString(LC())} ₺</span>
        </div>
        <div style="font-size:10.5px;color:var(--text3);margin:-4px 0 4px;">Gelirden zaten düşüldü: ${d.iade.kalemler.map(x => x.ad + ' −' + x.tutar.toLocaleString(LC()) + ' ₺').join(' · ')}</div>`
            : ''
        }
        ${hesapSatir(t('kira'), -d.kira)}
        ${d.pratikPay > 0 ? hesapSatir(t('x_pratik_kira_payi') + pratikHesapNot(d.si, d.donemAralik.bas, d.donemAralik.bitis, pratikKiraAyToplami(GIDER_AY + '-01'), d.pratikPay), -d.pratikPay) : ''}
        ${(d.bolunenKalemler || []).map(k => hesapSatir(egEsc(k.ad), -k.tutar)).join('')}
        ${!d.ikiBasEgitmen && d.asistanOdeme + d.asistan2Odeme > 0 ? hesapSatir(L3('Eğitmen Ödemeleri', 'Instructor Payments', 'Выплаты преподавателям'), -(d.asistanOdeme + d.asistan2Odeme)) : ''}

        ${
          d.ikiBasEgitmen && d.basEgitmenKar >= 0
            ? d.karPaylari
                .map(
                  kp => `
        <div class="gider-satir" style="font-size:13px;font-weight:700;border-top:1px solid var(--border2);margin-top:4px;padding-top:8px;">
          <span style="color:var(--text2);">⭐ ${kp.ad} ${t('kari')}</span>
          <span style="color:${srRenk(kp.tutar)};">${kp.tutar.toLocaleString(LC())} ₺</span>
        </div>`
                )
                .join('')
            : `
        <div class="gider-satir" style="font-size:13px;font-weight:700;border-top:1px solid var(--border2);margin-top:4px;padding-top:8px;">
          <span style="color:var(--text2);">${isAsistan || d.basEgitmenKar < 0 ? L3('Kasa Farkı', 'Cash Difference', 'Разница по кассе') : '⭐ ' + (d.egitmen?.ad || basEgitmen?.ad || t('bas_egitmen'))} ${isAsistan || d.basEgitmenKar < 0 ? '' : t('kari')}</span>
          <span style="color:${d.basEgitmenKar < 0 && Math.max(d.sinifGelir, d.hakedis || 0) >= d.kira + d.pratikPay + (d.bolunenPay || 0) ? 'var(--text)' : karRenk};">${(d.basEgitmenKar < 0 ? '−' : '') + Math.abs(d.basEgitmenKar).toLocaleString(LC())} ₺</span>
        </div>`
        }
        ${d.basEgitmenKar < 0 ? '<div style="font-size:10.5px;color:var(' + (d.sinifGelir - d.kira - d.pratikPay - (d.bolunenPay || 0) < 0 && (d.hakedis || 0) < d.kira + d.pratikPay + (d.bolunenPay || 0) ? '--sr-neg' : '--text2') + ');margin:2px 0 0;line-height:1.4;">' + zararNotu(d) + '</div>' : ''}
        ${
          d.basEgitmenKar === 0 && !d.ikiBasEgitmen
            ? (() => {
                let neden;
                if (!(d.sinifGelir > 0)) neden = 'Bu dönem bu sınıftan ödeme alınmadığı için gelir 0 ₺; kâr da 0 ₺.';
                else {
                  const kal = [];
                  if (d.kira > 0) kal.push('kira (' + d.kira.toLocaleString(LC()) + ' ₺)');
                  if (d.pratikPay > 0) kal.push('pratik kirası payı (' + d.pratikPay.toLocaleString(LC()) + ' ₺)');
                  (d.bolunenKalemler || []).forEach(k =>
                    kal.push(k.ad + ' payı (' + k.tutar.toLocaleString(LC()) + ' ₺)')
                  );
                  if (isAsistan && d.asistanOdeme > 0)
                    kal.push((d.asistanAd || 'asistan') + ' payı (' + d.asistanOdeme.toLocaleString(LC()) + ' ₺)');
                  if (d.asistan2Odeme > 0)
                    kal.push((d.asistan2Ad || '2. asistan') + ' payı (' + d.asistan2Odeme.toLocaleString(LC()) + ' ₺)');
                  neden =
                    'Gelir (' +
                    d.sinifGelir.toLocaleString(LC()) +
                    ' ₺) ' +
                    (kal.length ? kal.join(' + ') + ' ile' : 'giderlerle') +
                    ' tamamen karşılandığı için geriye kâr kalmadı.';
                }
                return (
                  '<div style="font-size:10.5px;color:var(--amber);margin:2px 0 0;line-height:1.4;">ℹ️ ' +
                  neden +
                  '</div>'
                );
              })()
            : ''
        }
        ${
          d.sinifGelir > 0 &&
          d.kira + d.pratikPay + (d.bolunenPay || 0) === d.sinifGelir &&
          (d.ikiBasEgitmen || !isAsistan)
            ? (() => {
                const gider_ = d.kira + d.pratikPay + (d.bolunenPay || 0);
                const fark_ = gider_ - d.sinifGelir;
                return `<div style="font-size:10.5px;color:var(--text3);margin:2px 0 0;">${t(
                  fark_ > 0 ? 'kira_oncelik_notu' : 'kira_oncelik_notu_esit'
                )
                  .replace('{tutar}', d.sinifGelir.toLocaleString(LC()))
                  .replace('{gider}', gider_.toLocaleString(LC()))
                  .replace('{fark}', fark_.toLocaleString(LC()))}</div>`;
              })()
            : ''
        }
        </div>
        </div>
      </div>`;
    });
  }

  const sinifHtml = html.slice(_sinifBas);
  html = html.slice(0, _sinifBas);
  if (!sinifDetaylar.length && !ozelGelir) {
    html += `<div style="font-size:13px;color:var(--text2);text-align:center;padding:16px 0;">${t('bu_ay_kayit_yok')}</div>`;
  }
  if (S.egitmenler.length === 0) {
    html += `<div style="font-size:12px;color:var(--amber);background:var(--amberbg);border:1px solid #fbbf2430;border-radius:var(--radius-sm);padding:10px 12px;margin-top:8px;">${t('egitmen_eklenmemis_uyari')}</div>`;
  }

  html += `<div style="font-size:11px;color:var(--text3);text-align:center;margin-top:10px;line-height:1.5;">${t('gg_not_rapor')}</div>`;
  el.innerHTML = html;
  try {
    odemeSatirSigdir();
  } catch (_e) {}
  giderRaporSigdir();
  {
    const el2 = document.getElementById('sinif-detaylari-content');
    if (el2)
      el2.innerHTML =
        sinifHtml ||
        `<div style="font-size:13px;color:var(--text2);text-align:center;padding:16px 0;">${t('bu_ay_kayit_yok')}</div>`;
  }
  {
    const el3 = document.getElementById('sinif-detaylari-content');
    if (el3)
      el3.insertAdjacentHTML(
        'afterbegin',
        `<div class="gider-ay-nav">${egYolDugme('geri', oncekiAy)}<div class="gider-ay-ad">${ayLabel_}</div>${egYolDugme('ileri', sonrakiAy)}</div>`
      );
  }
}
// Gider Raporu ekrana sığacak şekilde ölçeklenir (scroll olmasın). Satır sayısı değişirse (özel ders, asistan vb.) otomatik küçülür.
export function srRenk(v) {
  return v > 0 ? 'var(--sr-pos)' : v < 0 ? 'var(--sr-neg)' : 'var(--sr-zero)';
}
function giderRaporSigdir() {
  const el = document.getElementById('gider-rapor-content');
  if (!el) return;
  const uygula = () => {
    el.style.zoom = '';
    const nav = el.querySelector('.gider-ay-nav');
    if (nav) nav.style.zoom = '';
    if (!el.offsetParent) return; // sayfa gizliyken ölçülemez
    const ust = el.getBoundingClientRect().top;
    const alt = parseFloat(getComputedStyle(document.querySelector('.app')).paddingBottom) || 82;
    const musait = window.innerHeight - ust - alt - 4;
    // Ay başlığı (‹ Aralık 2026 ›) ölçekten muaf: ay değişince başlık büyüklüğü/konumu sabit kalır
    const navBlok = nav ? nav.offsetHeight + 24 : 0;
    const h = el.scrollHeight - navBlok,
      m = musait - navBlok;
    const uyg = z => {
      el.style.zoom = z < 1 ? String(z) : '';
      if (nav) nav.style.zoom = z < 1 ? String(Math.round(100 / z) / 100) : '';
    };
    let z = 1;
    if (h > m && h > 0) z = Math.max(0.5, Math.floor((m / h) * 100) / 100);
    uyg(z);
    // Güvenlik: hâlâ sayfa kayıyorsa, kayma bitene kadar %2'şer küçült
    let g = 0;
    while (document.documentElement.scrollHeight > window.innerHeight + 1 && z > 0.5 && g++ < 30) {
      z = Math.round((z - 0.02) * 100) / 100;
      uyg(z);
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(uygula));
  [200, 600, 1200, 2200].forEach(ms => setTimeout(uygula, ms)); // yazı tipleri/veri geç yüklenirse tekrar ölç
}
export function giderAyDegis(ay) {
  GIDER_AY = ay;
  GIDER_DONEM_IDX = {}; // ay değişince sınıf bazlı dönem seçimleri sıfırlanır, seçilen aya göre belirlenir
  renderGiderRapor();
}

export function baslat() {
  window.addEventListener('resize', () => {
    try {
      giderRaporSigdir();
    } catch (e) {}
  });
}
