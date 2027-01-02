import { sinifCikarDugme } from './sinif-cikar-kurali.js';
import { OGE_SEC, ogeBtnMetin, ogeOzet, ekSinifSecimiSifirla } from './baska-sinifa-ekle.js';
import { dersHareketHtml, hareketSecimiSifirla } from './ders-hareketleri-ekrani.js';
import { kayitOzet } from './kayit-ozeti.js';
import { OG_ODE_LIM, odemeSiniriSifirla } from './odeme-listesi-siniri.js';
import { ogDonukMu } from './ogrenci-bilgi.js';
import { OG_KAPSAM, ata_OG_KAPSAM, ogKapsamBul, ogOzelOdemeSatirlari } from './ozel-ders-kapsami.js';
import { CUR_OG_DETAY, OG_DETAY_TAB, S, ata_CUR_OG_DETAY, ata_OG_DETAY_TAB } from '../cekirdek/durum.js';
import { bugunTarih, formatDate, otTarihStr } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { saatGeldiMi } from '../hesap/ders-saati.js';
import { ogDonemNoG } from '../hesap/ogrenci-donemleri.js';
import { ozelPaketEksikTutar, ozelPaketOdenen } from '../hesap/ozel-ders.js';
import { sinifGunNo } from '../hesap/sinif-gunleri.js';
import { openModal } from '../ortak/pencere.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { buSubeSecenekHtml, digerSubeSecenekHtml, digerSubeSinifleri } from '../sube/sube-siniflari.js';
import { gunOturumlari } from '../takvim/ders-oturumlari.js';
import { iptalListeHtml } from '../yonetim/iptal-listesi.js';

// ── ÖĞRENCİ DETAY ─────────────────────────────────────
/** @param {string} ogId @param {string | null} [tab] @param {string} [kapsam] */
export function openOgDetay(ogId, tab, kapsam) {
  odemeSiniriSifirla();
  ekSinifSecimiSifirla();
  hareketSecimiSifirla();
  ata_CUR_OG_DETAY(ogId);
  ata_OG_DETAY_TAB(tab || 'odemeler');
  const og = S.ogrenciler.find(o => o.id === ogId);
  ata_OG_KAPSAM(og ? ogKapsamBul(og, kapsam) : '');
  document.getElementById('m-og-detay-title').textContent = L3('Öğrenci Detayı', 'Student details', 'Данные ученика');
  renderOgDetay();
  openModal('m-og-detay');
}
/** @param {string} t */
export function ogDetayTab(t) {
  odemeSiniriSifirla();
  ata_OG_DETAY_TAB(t);
  renderOgDetay();
}
export function renderOgDetay() {
  const el = document.getElementById('m-og-detay-content');
  const og = S.ogrenciler.find(o => o.id === CUR_OG_DETAY);
  if (!og) {
    el.innerHTML = '';
    return;
  }

  const siniflar = S.siniflar.filter(s => (s.kayitlar || []).some(k => k.ogrenciId === og.id));
  const _ozel = OG_KAPSAM === 'ozel',
    _pk = OG_KAPSAM === 'grup' ? [] : S.ozelPaketler.filter(p => p.ogrenciId === og.id);
  const toplamOdeme =
    (_ozel
      ? 0
      : S.odemeler
          .filter(o => o.ogrenciId === og.id)
          .reduce((s, o) => s + (o.tutar || 0) - ((o.iade && o.iade.tutar) || 0), 0)) +
    _pk.reduce((s, p) => s + ozelPaketOdenen(p), 0);
  const _eksik = _pk.reduce((s, p) => s + Math.max(0, ozelPaketEksikTutar(p)), 0); // özel ders paketlerinin ödenmemiş kısmı
  const _etiket =
    _ozel || (!siniflar.length && _pk.length)
      ? L3('Özel Ders', 'Private Lessons', 'Частные уроки')
      : siniflar.map(s => s.ad).join(', ') || t('sinifsiz');
  const _yokSekme = !_ozel && (siniflar.length > 0 || !_pk.length); // sınıfı olmayan özel ders öğrencisinde Yoklama yok
  if ((_ozel && OG_DETAY_TAB === 'siniflar') || (!_yokSekme && OG_DETAY_TAB === 'yoklama'))
    ata_OG_DETAY_TAB('odemeler');

  // Pasife alınma / dondurulma tarihi (öğrenci geçmişinden; pasifte kayıtlı pasifTarih önce gelir)
  /** @param {string | number} ms */
  const _tarihUzun = ms => new Date(ms).toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' });
  /** @param {string} et @param {SayiYaziOlabilir} ms */
  const _satir = (et, ms) => (ms ? `<span class="bil-hap">${et}: ${_tarihUzun(ms)}</span>` : '');
  let _durumSatirlari = '';
  if ((og.durum || 'aktif') === 'pasif') {
    let _pm = og.pasifTarih || 0;
    if (!_pm)
      (S.ogrenciGecmisi || []).forEach(e => {
        if (e.ogrenciId === og.id && e.olay === 'pasif') {
          const x = e.olusturma || (e.tarih ? new Date(e.tarih + 'T00:00:00').getTime() : 0);
          if (x > _pm) _pm = x;
        }
      });
    _durumSatirlari += _satir(L3('Pasife alındı', 'Made inactive', 'Переведён в неактивные'), _pm);
  } else if (!_ozel && ogDonukMu(og)) {
    const _dsi = new Set(
      S.siniflar
        .filter(
          si =>
            (si.durum || 'aktif') !== 'pasif' && (si.kayitlar || []).some(k => k.ogrenciId === og.id && k.donduruldu)
        )
        .map(si => si.id)
    );
    let _dm = 0;
    (S.ogrenciGecmisi || []).forEach(e => {
      if (e.ogrenciId === og.id && e.olay === 'dondur' && e.tarih && (!e.sinifId || _dsi.has(e.sinifId))) {
        const x = new Date(e.tarih + 'T00:00:00').getTime();
        if (x > _dm) _dm = x;
      }
    });
    _durumSatirlari += _satir(L3('Donduruldu', 'Frozen', 'Заморожен'), _dm);
  }
  // İşlem düğmeleri: Pasife Al / Aktife Al + sınıf bazlı Dondur / Çöz
  const _pasifMi = (og.durum || 'aktif') === 'pasif';
  const _acikSin = S.siniflar.filter(
    si => (si.durum || 'aktif') !== 'pasif' && (si.kayitlar || []).some(k => k.ogrenciId === og.id)
  );
  let _eylem = `<button class="btn ${_pasifMi ? 'btn-green' : 'btn-amber'} btn-sm tek-satir-sigdir" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="ogDetayDurumDegistir('${og.id}')">${_pasifMi ? L3('Aktife Al', 'Make Active', 'В активные') : L3('Pasife Al', 'Make Inactive', 'В неактивные')}</button>`;
  if (!_ozel && !_pasifMi && _acikSin.length) {
    const _kk = _acikSin.map(si => (si.kayitlar || []).find(x => x.ogrenciId === og.id)).filter(Boolean);
    const _hepsiDonuk = _kk.length > 0 && _kk.every(x => x.donduruldu);
    _eylem += `<button class="btn ${_hepsiDonuk ? 'btn-green' : 'btn-cyan'} btn-sm" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="ogDetayDondur('${og.id}')">${_hepsiDonuk ? L3('▶ Çöz', '▶ Unfreeze', '▶ Разморозить') : L3('🥶 Dondur', '🥶 Freeze', '🥶 Заморозить')}</button>`;
  }
  let html = `
    <div class="og-ust-kart" style="background:var(--surface2);border-radius:var(--radius-sm);padding:12px;margin-bottom:14px;">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <div class="tek-satir-sigdir" style="flex:0 1 auto;min-width:0;font-size:15px;font-weight:600;line-height:1.3;">${og.ad} ${og.soyad || ''}</div>
            <button class="btn btn-ghost btn-sm" title="${t('btn_duzenle_kisa')}" style="flex:none;width:28px;height:28px;min-height:0;padding:0;border-radius:50%;font-size:13px;line-height:1;" onclick="closeModal('m-og-detay');openOgrenciModal('${og.id}')">✏️</button>
          </div>
          <div class="bil-sutun" style="font-size:12px;"><span class="bil-hap">${og.tel || t('telefon_yok')}</span>
          ${og._ct ? `<span class="bil-hap">${L3('Kayıt tarihi', 'Registered', 'Дата регистрации')}: ${new Date(og._ct).toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' })}</span>` : ''}
          ${_durumSatirlari}</div>
        </div>
        <button class="btn btn-ghost btn-sm" style="flex-shrink:0;" onclick="openOgrenciGecmisi('${og.id}')">📜 ${t('gecmis')}</button>
      </div>
      ${og.not ? `<div style="font-size:13px;color:var(--amber);background:var(--amberbg);border-radius:6px;padding:8px 10px;border:1px solid #fbbf2430;">📝 ${og.not}</div>` : ''}
      <div class="og-eylem-satir" style="display:flex;gap:var(--bosluk,4px);margin-top:8px;">${_eylem}</div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:4px 6px;margin-bottom:4px;">
      <span class="badge badge-green" style="justify-content:center;text-align:center;">${_etiket}</span>
      <span class="badge badge-cyan" style="justify-content:center;text-align:center;">${toplamOdeme.toLocaleString(LC())} ₺ ${t('toplam')}</span>${_eksik > 0 ? `<span class="badge badge-red" style="justify-content:center;text-align:center;">${_eksik.toLocaleString(LC())} ₺ ${L3('Eksik', 'Due', 'Долг')}</span>` : ''}
    </div>
    <div class="detay-tab-row" style="margin-top:14px;">
      <div class="detay-tab${OG_DETAY_TAB === 'odemeler' ? ' active' : ''}" onclick="ogDetayTab('odemeler')">${t('nav_odemeler')}</div>
      <div class="detay-tab${OG_DETAY_TAB === 'hareket' ? ' active' : ''}" onclick="ogDetayTab('hareket')">${L3('Hareketler', 'Activity', 'Движение')}</div>
      ${_ozel ? '' : `<div class="detay-tab${OG_DETAY_TAB === 'siniflar' ? ' active' : ''}" onclick="ogDetayTab('siniflar')">${t('nav_siniflar')}</div>`}
      ${_yokSekme ? `<div class="detay-tab${OG_DETAY_TAB === 'yoklama' ? ' active' : ''}" onclick="ogDetayTab('yoklama')">${L3('Yoklama', 'Attendance', 'Явка')}</div>` : ''}
      <div class="detay-tab${OG_DETAY_TAB === 'qr' ? ' active' : ''}" onclick="ogDetayTab('qr')">${L3('Şifre', 'Password', 'Пароль')}</div>
    </div>`;

  if (OG_DETAY_TAB === 'odemeler') {
    const _oz = OG_KAPSAM === 'grup' ? [] : ogOzelOdemeSatirlari(og.id),
      _grup = S.odemeler.filter(o => o.ogrenciId === og.id).sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
    let odemeler = _ozel ? [] : _grup;
    if (_oz.length)
      odemeler = [...odemeler.map(o => ({ z: o.tarih || '', s: o.olusturma || 0, od: o })), ..._oz]
        .sort((a, b) => b.z.localeCompare(a.z) || b.s - a.s)
        .map((/** @type {any} */ x) => x.od || x);
    if (!odemeler.length) {
      html +=
        '<div class="empty" style="padding:24px 0;"><div class="empty-text">' +
        t('henuz_odeme_kaydi_yok') +
        '</div></div>';
    } else {
      html += odemeler
        .slice(0, OG_ODE_LIM)
        .map(od => {
          if (od.html) return od.html;
          const si = S.siniflar.find(s => s.id === od.sinifId);
          return `<div class="odeme-gecmis-item" style="cursor:pointer;" onclick="closeModal('m-og-detay');openOdemeModal('${og.id}','${od.sinifId}','${od.id}')">
          <div class="bil-ode-ust">
            <span class="bil-tutar">${(od.tutar || 0).toLocaleString(LC())} ₺</span>
            <div class="bil-sag">
              ${si ? `<span class="badge badge-purple bil-sinif tek-satir-sigdir" style="font-size:10px;">${si.ad}</span>` : ''}
              <span class="badge badge-amber">${od.yontem || '—'}</span>
              <span class="chev-btn chev-kucuk chev-duzenle">✎</span>
            </div>
          </div>
          <div class="bil-donemler" style="font-size:12px;"><span class="bil-hap bil-tarih">${formatDate(od.tarih)}</span>${od.aylar && od.aylar.length ? [...new Set(od.aylar.map(a => ogDonemNoG(a, od.ogrenciId, od.sinifId)))].map(d => `<span class="bil-hap bil-donem">${d}</span>`).join('') : ''}</div>
          ${od.not ? `<div style="font-size:11px;color:var(--text3);margin-top:3px;">${od.not}</div>` : ''}
        </div>`;
        })
        .join('');
      if (odemeler.length > OG_ODE_LIM)
        html += `<button class="btn btn-sm" style="width:100%;margin-top:4px;" onclick="ogOdeDahaFazla()">${L3('Daha Fazla Göster', 'Show More', 'Показать ещё')} (${odemeler.length - OG_ODE_LIM})</button>`;
    }
    html += iptalListeHtml(
      (/** @type {GecmisOlay} */ g, /** @type {IptalKaydi} */ i) =>
        g.ogrenciId === og.id && i.tur !== 'ozel_ders' && (!OG_KAPSAM || _ozel === (i.tur !== 'odeme'))
    );
    if (_ozel && _grup.length && !_acikSin.length)
      html += `<button class="btn btn-sm" style="width:100%;margin-top:4px;" onclick="ogDetayHepsi()">${L3('Eski Grup Dersi Ödemeleri', 'Past Group Payments', 'Прошлые оплаты групп')} (${_grup.length})</button>`;
  } else if (OG_DETAY_TAB === 'hareket') {
    html += dersHareketHtml(og.id, false, null, OG_KAPSAM);
  } else if (OG_DETAY_TAB === 'siniflar') {
    const kayitliSiniflar = S.siniflar.filter(s => (s.kayitlar || []).some(k => k.ogrenciId === og.id));
    const kayitliIds = new Set(kayitliSiniflar.map(s => s.id));
    const diger = S.siniflar.filter(s => !kayitliIds.has(s.id) && s.durum !== 'pasif');

    // Kayıtlı sınıflar
    if (kayitliSiniflar.length) {
      html += '<div class="og-sb-baslik" style="margin:14px 0 8px;">' + t('kayitli_siniflar') + '</div>';
      html += kayitliSiniflar
        .map(si => {
          const k = (si.kayitlar || []).find(x => x.ogrenciId === og.id);
          const h = hesaplaKayit(og.id, si.id);
          const gh = h ? h.hak : k?.hak || 0;
          const gb = h ? h.bitisTarih : k?.bitisTarih || '';
          const ogAktif = (og.durum || 'aktif') === 'aktif';
          const tasiSecenek = buSubeSecenekHtml(diger) + digerSubeSecenekHtml();
          const tasiBlok = !ogAktif
            ? `<div class="ki-uyari" style="margin:8px 0 6px;">⚠ Öğrenci pasif. Sınıf taşımak için önce öğrenciyi aktif edin, sonra taşıyın.</div><button class="btn btn-green" style="width:100%;" onclick="toggleOgrenciDurum('${og.id}')">✓ Öğrenciyi Aktife Al</button>`
            : diger.length || digerSubeSinifleri().length
              ? `<div class="field" style="margin:8px 0 6px;"><label>Taşınacak Sınıf</label><select id="ogt-sel-${si.id}" onchange="document.getElementById('ogt-btn-${si.id}').disabled=!this.value"><option value="" selected>Sınıf seçin…</option>${tasiSecenek}</select></div><button class="btn btn-purple" id="ogt-btn-${si.id}" disabled style="width:100%;" onclick="ogDetaySinifTasi('${si.id}')">Bu Sınıfa Taşı →</button>`
              : '';
          return `<div class="og-sinif-kart" style="padding:10px 12px;background:var(--surface2);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);">
          ${(() => {
            let _oz = null;
            try {
              _oz = kayitOzet(og.id, si.id, true);
            } catch (e) {}
            if (!_oz)
              return `<div style="min-width:0;"><div style="font-size:14px;font-weight:600;">${si.ad}</div><div style="font-size:12px;color:var(--text3);">${si.gun} · ${si.saat}</div></div>`;
            return (
              `<div class="cs-ust"><div style="min-width:0;flex:1;font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${si.ad}</div>${_oz.sag}</div>` +
              _oz.alt.replace(
                '<div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;">',
                '<div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;"><span class="bil-hap">' +
                  (si.gun || '') +
                  (si.saat ? ' · ' + si.saat : '') +
                  '</span>'
              )
            );
          })()}
          ${tasiBlok}
          ${sinifCikarDugme(og.id, si.id, `ogDetaySinifSil('${si.id}','${k ? k.id : ''}')`)}
        </div>`;
        })
        .join('');
    } else {
      html += '<div style="font-size:13px;color:var(--text3);padding:12px 0;">' + t('kayitli_sinif_yok') + '</div>';
    }

    // Eklenebilecek sınıflar
    if (diger.length) {
      html += '<div class="og-sb-baslik" style="margin:16px 0 8px;">' + t('baska_sinifa_ekle') + '</div>';
      {
        const _ogA = (og.durum || 'aktif') === 'aktif';
        html += `<div class="og-sinif-kart oge-kart${_ogA ? '' : ' oge-kapali'}" style="padding:10px 12px;background:var(--surface2);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);"><div class="field" style="margin:0 0 6px;" onclick="ogeAc(this)"><select id="oge-sel" class="oge-sel" disabled><option>${ogeOzet()}</option></select></div><button class="btn btn-green" id="oge-btn"${OGE_SEC.length ? '' : ' disabled'} style="width:100%;" onclick="ogDetaySinifEkleSec()">${ogeBtnMetin()}</button></div>`;
      }
    }
  } else if (OG_DETAY_TAB === 'yoklama') {
    if (!siniflar.length) {
      html +=
        '<div class="empty" style="padding:24px 0;"><div class="empty-text">' + t('kayitli_sinif_yok') + '</div></div>';
    } else {
      siniflar.forEach(si => {
        const gunNo = sinifGunNo(si);
        /** @type {{ tarih: Tarih, geldi: boolean, telafi?: boolean }[]} */
        const tarihler = [];
        if (gunNo >= 0) {
          let d = new Date(bugunTarih() + 'T00:00:00');
          while (d.getDay() !== gunNo) d.setDate(d.getDate() - 1);
          let guvenlik = 0;
          while (tarihler.length < 10 && guvenlik < 80) {
            const ts = otTarihStr(d);
            if (!S.tatiller.some(tt => tt.tarih === ts) && !(si.iptalTarihleri || []).includes(ts)) {
              const geldiMi = S.yoklamalar.some(y => y.sinifId === si.id && y.ogrenciId === og.id && y.tarih === ts);
              tarihler.push({ tarih: ts, geldi: geldiMi });
            }
            d.setDate(d.getDate() - 7);
            guvenlik++;
          }
          // Aynı aralıktaki telafi dersleri de listede
          const _enEski = tarihler.length ? tarihler[tarihler.length - 1].tarih : bugunTarih(),
            _bg = bugunTarih();
          [...new Set((si.telafiler || []).map(x => x && x.tarih))]
            .filter(x => x && x >= _enEski && x <= _bg)
            .forEach(ts =>
              gunOturumlari(si, ts)
                .filter(o => o.telafi)
                .forEach(o => {
                  const geldi = S.yoklamalar.some(y => y.sinifId === o.id && y.ogrenciId === og.id && y.tarih === ts);
                  if (geldi || ts < _bg || saatGeldiMi(o.saat)) tarihler.push({ tarih: ts, geldi, telafi: true });
                })
            );
          tarihler.sort((a, b) => b.tarih.localeCompare(a.tarih) || (b.telafi ? 1 : 0) - (a.telafi ? 1 : 0));
        }
        const gelenSayisi = tarihler.filter(x => x.geldi).length;
        html += `<div class="og-cerceve" style="margin-bottom:8px;padding:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <div style="font-size:13px;font-weight:600;">${si.ad}</div>
            <span style="font-size:11px;color:var(--text3);">${gelenSayisi}/${tarihler.length} ${t('katildi_kucuk')}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${tarihler
              .slice()
              .reverse()
              .map(x => {
                const gd = new Date(x.tarih + 'T00:00:00');
                return `<div style="text-align:center;min-width:38px;">
                <div style="width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;background:${x.geldi ? '#34d399' : '#ff6b6b'};color:#0d0d14;">${x.geldi ? '✓' : '✕'}</div>
                <div style="font-size:9px;color:var(--text3);margin-top:2px;">${gd.getDate()}.${gd.getMonth() + 1}</div>${x.telafi ? `<div style="font-size:9px;color:var(--green);">${L3('Telafi', 'Make-up', 'Отраб.')}</div>` : ''}
              </div>`;
              })
              .join('')}
          </div>
        </div>`;
      });
    }
  } else if (OG_DETAY_TAB === 'qr') {
    html += `    <div style="margin-bottom:6px;">
      <div style="font-size:13px;font-weight:600;margin-bottom:4px;">${t('portal_sifresi')}</div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:12px;line-height:1.5;">${t('sifre_sifirla_aciklama')}</div>
      <button class="btn" style="width:100%;padding:12px;background:var(--amberbg);color:var(--amber);border:1px solid #fbbf2440;" onclick="adminSifreSifirla('${og.id}','${og.ad} ${og.soyad || ''}')">🔑 ${t('sifreyi_sifirla')}</button>
    </div>`;
  }
  el.innerHTML = html;
  try {
    odemeSatirSigdir();
  } catch (e) {}
}
