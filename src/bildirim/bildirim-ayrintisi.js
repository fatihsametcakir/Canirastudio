import { kisiAdi } from '../yonetim/kisi-adi.js';
import { duzenleAdi, duzenleDetay, duzenleNedeni, duzenleTutari, duzenlemeMi } from './bildirim-duzenleme.js';
import { bildirimIptalHaritasi, iptalAdi, iptalTurAdi, iptalTutari } from './bildirim-iptal.js';
import { bildirimBenden } from './bildirim-olaylari.js';
import { S } from '../cekirdek/durum.js';
import { bitisCumle, formatDateTamYil } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { ozelPaketOdemeleri, ozelPaketOdenen } from '../hesap/ozel-ders.js';
import { openOdemeModal } from '../odeme/odeme-formu.js';
import { donmaCozAd } from '../ogrenci/dondurma.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { hakGoster } from '../ortak/hak-metni.js';
import { openModal } from '../ortak/pencere.js';
import { farkSatiri } from '../ortak/fark-satiri.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { fmtSaat } from '../ozel-ders/paket-formu.js';

/** @param {boolean} on */
export function odSaltOkunur(on) {
  const m = document.getElementById('m-odeme');
  if (!m) return;
  m.classList.toggle('od-salt-okunur', !!on);
  const kayit = document.getElementById('btn-save-od'),
    sil = document.getElementById('od-edit-sil-row'),
    iptal = m.querySelector('.form-actions .btn-ghost');
  if (on) {
    m.querySelectorAll('input,select,textarea').forEach(e => {
      e.disabled = true;
    });
    if (kayit) kayit.style.display = 'none';
    if (sil) sil.style.display = 'none';
    if (iptal) iptal.textContent = 'Kapat';
    const bs = document.getElementById('m-odeme-title');
    if (bs) bs.textContent = 'Ödeme Detayı';
  } else {
    if (kayit) kayit.style.display = '';
    if (iptal) iptal.textContent = t('btn_iptal');
  }
}
function bildirimOlay(gid) {
  return (S.ogrenciGecmisi || []).find(x => x.id === gid);
}
/** @param {string} baslik @param {string} html */
function bildirimDetayAc(baslik, html) {
  document.getElementById('m-bld-detay-title').textContent = baslik;
  document.getElementById('m-bld-detay-content').innerHTML = html;
  openModal('m-bld-detay');
}
function bildirimIptalAc(g) {
  const v = (g.iptal && g.iptal.veri) || {},
    og = S.ogrenciler.find(o => o.id === g.ogrenciId),
    ad = og ? (og.ad + ' ' + (og.soyad || '')).trim() : '—';
  const kim = bildirimBenden(g) ? L3('Siz', 'You', 'Вы') : g.kullanici ? kisiAdi(g.kullanici) : '—';
  bildirimDetayAc(
    iptalAdi(g),
    bdHero('✕', 'var(--accent)', '<s>' + iptalTutari(g) + '</s>', waHtmlEsc(ad) + ' · ' + iptalTurAdi(g)) +
      '<div class="bd-kart">' +
      (g.sinifAdi ? bdBilgi('🏫', L3('Sınıf', 'Class', 'Группа'), waHtmlEsc(g.sinifAdi)) : '') +
      bdBilgi('📅', L3('Ödeme Tarihi', 'Payment Date', 'Дата платежа'), v.tarih ? formatDateTamYil(v.tarih) : '—') +
      bdBilgi('📝', L3('İptal Nedeni', 'Reason', 'Причина отмены'), waHtmlEsc((g.iptal && g.iptal.neden) || '—')) +
      bdBilgi(
        '👤',
        L3('İptal Eden', 'Cancelled By', 'Отменил(а)'),
        waHtmlEsc(kim) +
          (g.olusturma
            ? ' · ' +
              new Date(g.olusturma).toLocaleString(LC(), {
                day: 'numeric',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit'
              })
            : '')
      ) +
      '</div>' +
      '<div style="font-size:12.5px;color:var(--text3);margin-top:8px;">' +
      L3('Bu tutar gelire dahil değildir.', 'This amount is not included in income.', 'Эта сумма не входит в доход.') +
      '</div>'
  );
}
/** @param {GecmisOlay} g */
function bildirimDuzenleAc(g) {
  const og = S.ogrenciler.find(o => o.id === g.ogrenciId),
    ad = og ? (og.ad + ' ' + (og.soyad || '')).trim() : '—',
    kisa = k => (k ? kisiAdi(k) : '—');
  const kim = bildirimBenden(g) ? L3('Siz', 'You', 'Вы') : kisa(g.kullanici),
    tt = duzenleTutari(g),
    ned = duzenleNedeni(g);
  bildirimDetayAc(
    duzenleAdi(g),
    bdHero('✎', 'var(--amber)', tt ? waHtmlEsc(tt) : duzenleAdi(g), waHtmlEsc(ad) + ' · ' + iptalTurAdi(g)) +
      '<div class="bd-kart">' +
      duzenleDetay(g)
        .map(d => bdBilgi('✎', waHtmlEsc(d.ad), farkSatiri('', d.eski, d.yeni)))
        .join('') +
      (g.sinifAdi ? bdBilgi('🏫', L3('Sınıf', 'Class', 'Группа'), waHtmlEsc(g.sinifAdi)) : '') +
      (ned ? bdBilgi('📝', L3('Neden', 'Reason', 'Причина'), waHtmlEsc(ned)) : '') +
      bdBilgi(
        '👤',
        L3('Düzenleyen', 'Edited By', 'Изменил(а)'),
        waHtmlEsc(
          g.talepEden && !g.onaysiz
            ? kisa(g.talepEden) + ' · ' + L3('Onaylayan', 'Approved by', 'Одобрил(а)') + ': ' + kim
            : kim
        ) +
          (g.olusturma
            ? ' · ' +
              new Date(g.olusturma).toLocaleString(LC(), {
                day: 'numeric',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit'
              })
            : '')
      ) +
      '</div>'
  );
}
export function bildirimOdemeAc(gid) {
  const g = bildirimOlay(gid);
  if (!g) return;
  if (duzenlemeMi(g)) {
    bildirimDuzenleAc(g);
    return;
  }
  /* iptal kaydı ya da sonradan iptal edilen ödeme: iptal ayrıntısı */
  const ip = g.iptal ? g : bildirimIptalHaritasi().get(g.id);
  if (ip) {
    bildirimIptalAc(ip);
    return;
  }
  if (g.olay === 'ozel_odeme_eklendi') {
    bildirimOzelOdemeAc(g);
    return;
  }
  let od = g.odemeId ? S.odemeler.find(o => o.id === g.odemeId) : null;
  if (!od) {
    od = S.odemeler
      .filter(
        o =>
          o.ogrenciId === g.ogrenciId &&
          (!g.sinifId || o.sinifId === g.sinifId) &&
          (!g.odemeTarih || o.tarih === g.odemeTarih)
      )
      .sort(
        (a, b) => Math.abs((a.olusturma || 0) - (g.olusturma || 0)) - Math.abs((b.olusturma || 0) - (g.olusturma || 0))
      )[0];
  }
  if (!od) {
    showToast('Ödeme kaydı bulunamadı (silinmiş ya da değiştirilmiş olabilir).', 'error');
    return;
  }
  openOdemeModal(od.ogrenciId, od.sinifId, od.id);
  odSaltOkunur(true);
}
/** @param {string} emoji @param {string} renk @param {string} baslik @param {string} alt @param {any} [sag] */
function bdHero(emoji, renk, baslik, alt, sag) {
  return (
    '<div class="bd-hero" style="--bd-c:' +
    renk +
    ';"><div class="bd-emoji">' +
    emoji +
    '</div><div style="flex:1;min-width:0;"><div class="bd-hero-baslik">' +
    baslik +
    '</div><div class="bd-hero-alt">' +
    alt +
    '</div></div>' +
    (sag || '') +
    '</div>'
  );
}
/** @param {string} ikon @param {string} et @param {string} deg */
function bdBilgi(ikon, et, deg) {
  return (
    '<div class="bd-bilgi"><span class="bd-bilgi-ikon">' +
    ikon +
    '</span><div style="min-width:0;flex:1;"><div class="bd-bilgi-et">' +
    et +
    '</div><div class="bd-bilgi-deg">' +
    deg +
    '</div></div></div>'
  );
}
/** @param {GecmisOlay} g */
function bildirimOzelOdemeAc(g) {
  const og = S.ogrenciler.find(o => o.id === g.ogrenciId),
    ad = og ? (og.ad + ' ' + (og.soyad || '')).trim() : '—';
  let paket = g.paketId ? S.ozelPaketler.find(x => x.id === g.paketId) : null,
    od = null;
  if (paket) od = ozelPaketOdemeleri(paket).find(o => o.id === g.odemeId) || null;
  if (!od)
    for (const pk of S.ozelPaketler.filter(x => x.ogrenciId === g.ogrenciId)) {
      const o = ozelPaketOdemeleri(pk).find(x => !g.odemeTarih || x.tarih === g.odemeTarih);
      if (o) {
        paket = pk;
        od = o;
        break;
      }
    }
  if (!od || !paket) {
    showToast('Ödeme kaydı bulunamadı (silinmiş ya da değiştirilmiş olabilir).', 'error');
    return;
  }
  const tl = n => (Number(n) || 0).toLocaleString(LC()) + ' ₺',
    yontemAd = { nakit: '💵 Nakit', kart: '💳 Kart', havale: '🏦 Havale/EFT' };
  const toplam = Number(paket.tutar) || 0,
    odenen = ozelPaketOdenen(paket),
    kalan = Math.max(0, toplam - odenen),
    yuzde = toplam > 0 ? Math.min(100, Math.round((odenen / toplam) * 100)) : 100;
  bildirimDetayAc(
    'Özel Ders Ödemesi',
    bdHero('🎓', 'var(--cyan)', tl(od.tutar), waHtmlEsc(ad) + ' · ' + formatDateTamYil(od.tarih)) +
      '<div class="bd-baslik">Ödeme</div><div class="bd-kart">' +
      bdBilgi('📅', 'Tarih', formatDateTamYil(od.tarih)) +
      bdBilgi('💰', 'Yöntem', yontemAd[od.yontem] || od.yontem || '—') +
      '</div>' +
      '<div class="bd-baslik">Paket</div><div class="bd-kart"><div style="font-size:14px;font-weight:600;">' +
      fmtSaat(paket.toplamSaat) +
      ' saatlik paket · ' +
      tl(toplam) +
      '</div>' +
      '<div class="bd-bar"><div style="width:' +
      yuzde +
      '%;"></div></div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><span style="color:var(--green);font-weight:600;">Ödenen ' +
      tl(odenen) +
      '</span><span style="color:' +
      (kalan > 0 ? 'var(--accent)' : 'var(--text3)') +
      ';font-weight:600;">Kalan ' +
      tl(kalan) +
      '</span></div></div>'
  );
}
export function bildirimOgrenciAc(gid) {
  const g = bildirimOlay(gid);
  if (!g) return;
  const og = S.ogrenciler.find(o => o.id === g.ogrenciId);
  if (!og) {
    showToast('Öğrenci kaydı bulunamadı (silinmiş olabilir).', 'error');
    return;
  }
  const pasif = (og.durum || 'aktif') !== 'aktif';
  const siniflar = S.siniflar.filter(s => (s.kayitlar || []).some(k => k.ogrenciId === og.id));
  const ad = (og.ad + ' ' + (og.soyad || '')).trim();
  const zaman = g.olusturma
    ? new Date(g.olusturma).toLocaleString(LC(), {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';
  const kim = g.kullanici ? kisiAdi(g.kullanici) : '';
  const olay = {
    ogrenci_eklendi: ['🥳', 'Yeni öğrenci eklendi', 'var(--green)'],
    pasif: ['⏸', 'Pasife alındı', 'var(--accent)'],
    dondur: ['🥶', 'Kayıt donduruldu', 'var(--cyan)'],
    coz: ['▶', donmaCozAd(g), 'var(--green)'],
    aktif: ['✅', t('olay_genel_aktif'), 'var(--green)']
  }[g.olay] || ['•', g.olay, 'var(--text3)'];
  const rozet = pasif ? '<span class="badge badge-red">Pasif</span>' : '<span class="badge badge-green">Aktif</span>';
  let sinifHtml;
  if (!siniflar.length) sinifHtml = '<div class="bd-bos">Henüz bir sınıfa eklenmemiş</div>';
  else
    sinifHtml = siniflar
      .map(si => {
        const k = (si.kayitlar || []).find(x => x.ogrenciId === og.id);
        let h = null;
        try {
          h = hesaplaKayit(og.id, si.id);
        } catch (e) {}
        const dnd = !!(k && k.donduruldu),
          paketMi = !!(k && k.tip === 'paket' && h);
        return (
          '<div class="bd-kart bd-sinif"><div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:700;">' +
          waHtmlEsc(si.ad) +
          '</div><div style="font-size:12px;color:var(--text3);">' +
          waHtmlEsc(si.gun || '') +
          (si.saat ? ' · ' + waHtmlEsc(si.saat) : '') +
          '</div></div>' +
          (dnd ? '<span class="badge badge-cyan">🥶 Donduruldu</span>' : '') +
          '<span class="badge ' +
          (paketMi ? 'badge-green' : 'badge-purple') +
          '">' +
          (paketMi ? 'Paket' : 'Tek ders') +
          '</span></div>' +
          (paketMi
            ? '<div class="bd-hak"><span class="bd-hak-sayi">' +
              hakGoster(h, /** @type {HakSonucu} */ (h).hak) +
              '</span><span style="font-size:12.5px;color:var(--text2);"> ders kaldı</span>' +
              (dnd
                ? ''
                : '<div style="font-size:12px;color:var(--text3);margin-top:2px;">' +
                  bitisCumle(/** @type {HakSonucu} */ (h).bitisTarih) +
                  '</div>') +
              '</div>'
            : '') +
          '</div>'
        );
      })
      .join('');
  bildirimDetayAc(
    'Öğrenci Bilgisi',
    bdHero(olay[0], olay[2], olay[1], (zaman || '') + (kim ? ' · ' + waHtmlEsc(kim) : '')) +
      '<div class="bd-kimlik"><div style="flex:1;min-width:0;"><div class="bd-ad">' +
      waHtmlEsc(ad) +
      '</div></div>' +
      rozet +
      '</div>' +
      '<div class="bd-kart">' +
      bdBilgi(
        '📞',
        'Telefon',
        og.tel
          ? '<a href="tel:' +
              waHtmlEsc(og.tel) +
              '" style="color:inherit;text-decoration:none;">' +
              waHtmlEsc(og.tel) +
              '</a>'
          : '<span style="color:var(--text3);font-weight:400;">Girilmemiş</span>'
      ) +
      (og.not ? bdBilgi('📝', 'Not', waHtmlEsc(og.not)) : '') +
      '</div>' +
      '<div class="bd-baslik">Kayıtlı sınıflar</div>' +
      sinifHtml
  );
}
