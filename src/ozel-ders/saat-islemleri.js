import { PAGE, S } from '../cekirdek/durum.js';
import { SAAT_ESIT, simdikiZaman } from '../cekirdek/saat.js';
import { formatDateTamYil } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LANG, t } from '../dil/ceviri.js';
import {
  ozelDusumPlani,
  ozelDusumUygula,
  ozelIadePlani,
  ozelPaketAktifMi,
  ozelPaketKalan,
  ozelPaketTazele
} from '../hesap/ozel-ders.js';
import { ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { dpAktifPaket } from './ders-planlama.js';
import { OZEL_SEKME, renderOzelTakvim } from './haftalik-takvim.js';
import { renderOzel } from './ozel-dersler-ekrani.js';
import { fmtSaat } from './paket-formu.js';
import { seansKisi } from './seans-kisi.js';
import { PORTAL_OG_ID } from '../portal/portal.js';
import { openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { yazabilir } from '../yonetim/yetkiler.js';
import { yonetimSayfaAc } from '../yonetim/yonetim-gezinme.js';

let _ozelKilitSon = 0; // iade+silme sürerken otomatik onarım araya girip saati geri eklemesin
export async function ozelIadeUygula(seans) {
  _ozelKilitSon = Date.now() + 25000;
  const plan = ozelIadePlani(seans);
  for (const d of plan) {
    const p = S.ozelPaketler.find(x => x.id === d.paketId);
    if (!p) continue;
    await ozelPaketTazele(p);
    const yeni = Math.round(Math.max(0, (Number(p.yapilanSaat) || 0) - d.saat) * 10) / 10;
    const toplamS = Number(p.toplamSaat) || 0;
    await db
      .collection('ozelPaketler')
      .doc(p.id)
      .update({ yapilanSaat: yeni, aktif: yeni < toplamS });
    p.yapilanSaat = yeni;
    p.aktif = yeni < toplamS;
  }
  return plan;
}
// Eski kayıtlarda iade miktarı tahmindir; kullanıcıya haber ver
/** @param {OzelSeans} seans */
export function ozelEskiIadeUyarisi(seans, plan) {
  if (Array.isArray(seans.dusumler) || !plan.length) return;
  const toplam = plan.reduce((a, d) => a + d.saat, 0);
  showToast(
    'Eski kayıt: ' +
      fmtSaat(Math.round(toplam * 10) / 10) +
      ' saat geri verildi. Yanlışsa paketi düzenleyip "Yapılan Saat"i düzelt.',
    'success'
  );
}
// Paketlerin kayıtlı "yapılan saat"i ile düşülmüş derslerin toplamını karşılaştırır.
// Kayıtlı saat dersler toplamından FAZLAYSA (çift düşme) tek tek sorup düzeltir.
// Özel paket saatleri denetimi: kayıtlı "yapılan saat" ile takvimde düşülmüş derslerin toplamı arasındaki FARKI olan TÜM paketleri
// tek ekranda listeler (yalnızca gösterir; düzeltme/seçim yok).
function ozelSaatFarklari() {
  const dusulen = {};
  S.ozelSeanslar
    .filter(x => x.dusuldu)
    .forEach(x => {
      if (Array.isArray(x.dusumler))
        x.dusumler.forEach(d => {
          dusulen[d.paketId] = (dusulen[d.paketId] || 0) + (Number(d.saat) || 0);
        });
      else if (x.paketId) dusulen[x.paketId] = (dusulen[x.paketId] || 0) + (Number(x.sure) || 1);
    });
  return S.ozelPaketler
    .map(p => {
      const b = Math.round((dusulen[p.id] || 0) * 100) / 100,
        k = Math.round((Number(p.yapilanSaat) || 0) * 100) / 100;
      return { p, kayitli: k, dusulen: b, fark: Math.round((k - b) * 100) / 100 };
    })
    .filter(x => x.dusulen > 0 && Math.abs(x.fark) > 0.01)
    .sort((a, b) => Math.abs(b.fark) - Math.abs(a.fark));
}
export function ozelSaatDenetimi() {
  yonetimSayfaAc(() => openRaporSayfa('ozel-saat', 'ozel_saat_baslik', renderOzelSaatDenetim));
}
export function renderOzelSaatDenetim() {
  const el = document.getElementById('ozel-saat-content');
  if (!el) return;
  const sy = v => String(Math.round(v * 100) / 100).replace('.', LANG === 'tr' || LANG === 'ru' ? ',' : '.');
  const liste = ozelSaatFarklari();
  if (!liste.length) {
    el.innerHTML =
      '<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">' +
      L3(
        'Tüm paketlerde kayıtlı saat, düşülen derslerle uyumlu.',
        'All packages match: recorded hours equal the lessons deducted.',
        'Во всех пакетах записанные часы совпадают со списанными занятиями.'
      ) +
      '</div></div>';
    return;
  }
  const fazla = liste.filter(x => x.fark > 0).length,
    eksik = liste.length - fazla;
  const ozet = L3(
    liste.length +
      ' pakette fark var · ' +
      fazla +
      ' pakette kayıtlı saat fazla, ' +
      eksik +
      ' pakette eksik. Bu ekran yalnızca gösterir, hiçbir şeyi değiştirmez.',
    liste.length +
      ' packages differ · recorded hours too high in ' +
      fazla +
      ', too low in ' +
      eksik +
      '. This screen only displays; it changes nothing.',
    'Расхождения в ' +
      liste.length +
      ' пакетах · записано больше: ' +
      fazla +
      ', меньше: ' +
      eksik +
      '. Экран только показывает, ничего не меняет.'
  );
  const satir = (e, d, renk) =>
    '<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;font-size:13px;"><span style="color:var(--text3);">' +
    e +
    '</span><span style="font-weight:600;' +
    (renk ? 'color:' + renk + ';' : '') +
    '">' +
    d +
    '</span></div>';
  el.innerHTML =
    '<div style="font-size:12px;color:var(--text3);line-height:1.5;">' +
    ozet +
    '</div>' +
    liste
      .map(x => {
        const p = x.p,
          og = S.ogrenciler.find(o => o.id === p.ogrenciId);
        const ad = og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : '?';
        const eg = (p.egitmenIds || [])
          .map(id => {
            const e = S.egitmenler.find(z => z.id === id);
            return e ? e.ad : null;
          })
          .filter(Boolean)
          .join(' & ');
        const renk = x.fark > 0 ? 'var(--amber)' : 'var(--accent)';
        const farkM = (x.fark > 0 ? '+' : '−') + sy(Math.abs(x.fark)) + ' ' + L3('saat', 'h', 'ч');
        return (
          '<div class="card" style="padding:12px 14px;border-left:3px solid ' +
          renk +
          ';"><div style="font-size:15px;font-weight:700;">' +
          waHtmlEsc(ad) +
          '</div>' +
          '<div style="font-size:12px;color:var(--text3);margin:2px 0 6px;">' +
          L3(
            sy(Number(p.toplamSaat) || 0) + ' saatlik paket',
            sy(Number(p.toplamSaat) || 0) + '-hour package',
            'пакет на ' + sy(Number(p.toplamSaat) || 0) + ' ч'
          ) +
          ' · ' +
          formatDateTamYil(p.tarih) +
          (eg ? ' · ' + waHtmlEsc(eg) : '') +
          '</div>' +
          satir(
            L3('Kayıtlı yapılan', 'Recorded as done', 'Записано как проведено'),
            sy(x.kayitli) + ' ' + L3('saat', 'h', 'ч')
          ) +
          satir(
            L3('Düşülen derslerin toplamı', 'Sum of lessons deducted', 'Сумма списанных занятий'),
            sy(x.dusulen) + ' ' + L3('saat', 'h', 'ч')
          ) +
          satir(
            L3('Fark (kayıtlı − düşülen)', 'Difference (recorded − deducted)', 'Разница (записано − списано)'),
            farkM,
            renk
          ) +
          '</div>'
        );
      })
      .join('');
}
// Kayıtlı bayrak saatlerle uyuşmuyorsa oturum başına bir kez düzeltir ve neyin düzeltildiğini gösterir.
let _ozelAktifOnarildi = false;
export async function ozelPaketAktifOnar() {
  if (_ozelAktifOnarildi || PORTAL_OG_ID || !S.ozelPaketler.length || !yazabilir('ozel')) return;
  _ozelAktifOnarildi = true;
  const bozuklar = S.ozelPaketler.filter(p => !!p.aktif !== ozelPaketAktifMi(p));
  if (!bozuklar.length) return;
  const satirlar = [];
  for (const p of bozuklar) {
    const yeni = ozelPaketAktifMi(p);
    try {
      await db.collection('ozelPaketler').doc(p.id).update({ aktif: yeni });
      p.aktif = yeni;
      const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
      satirlar.push(
        (og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : '?') +
          ' · ' +
          (Number(p.toplamSaat) || 0) +
          ' saatlik paket (' +
          (Number(p.yapilanSaat) || 0) +
          ' saat yapılmış) → ' +
          (yeni ? 'aktif' : 'tamamlandı')
      );
    } catch (e) {}
  }
  if (satirlar.length) {
    _poll('ozelPaketler');
    alert('Özel ders paketlerinde "aktif" durumu saatlerle uyuşmuyordu, düzeltildi:\n\n' + satirlar.join('\n'));
  }
}
// Öğrencinin AKTİF paketlerinin kalan saatini eğitmen bazında toplayıp liste metni üretir.
// Aynı eğitmenin (veya aynı eğitmen grubunun) birden fazla aktif paketi varsa saatler toplanır;
// farklı eğitmenlerin paketleri ayrı ayrı yazılır. Aktif paket yoksa null döner.
export function ozelKalanSaatMetni(paketler) {
  const gruplar = new Map();
  paketler.filter(ozelPaketAktifMi).forEach(p => {
    const ids = [...(p.egitmenIds || [])].sort();
    const adlar = ids
      .map(id => {
        const e = S.egitmenler.find(x => x.id === id);
        return e ? e.ad : null;
      })
      .filter(Boolean);
    const key = ids.join('|');
    const g = gruplar.get(key) || { ad: adlar.join(' & '), saat: 0, top: 0 };
    g.saat += ozelPaketKalan(p);
    g.top += Number(p.toplamSaat) || 0;
    gruplar.set(key, g);
  });
  if (!gruplar.size) return null;
  const liste = [...gruplar.values()].map(g => ({
    ad: g.ad,
    saat: Math.round(g.saat * 10) / 10,
    top: Math.round(g.top * 10) / 10
  }));
  if (liste.length === 1 && !liste[0].ad)
    return fmtSaat(liste[0].saat) + ' / ' + fmtSaat(liste[0].top) + ' ' + t('saat_kaldi');
  return liste
    .map(g => (g.ad || '—') + ': ' + fmtSaat(g.saat) + ' / ' + fmtSaat(g.top) + ' ' + t('saat_kaldi'))
    .join(' · ');
}
// Bir dersin belirli pakete düşen saati (ders listesinde göstermek için)
/** @param {OzelSeans} seans @param {string | undefined} paketId */
export function ozelDersPaketSaati(seans, paketId) {
  if (Array.isArray(seans.dusumler)) {
    const d = seans.dusumler.find(x => x.paketId === paketId);
    return d ? d.saat : 0;
  }
  return seans.sure || 1;
}
// Ders saati geçen takvim seanslarını otomatik olarak paketten düşer
export let OT_ISLENEN = new Set();
// '9:00' gibi tek haneli saatleri '09:00' yapar (ISO tarih ayrıştırması tek haneli saati geçersiz sayabiliyor)
/** @param {string} sa */
export function ozelSaatDuzelt(sa) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(sa || ''));
  return m ? m[1].padStart(2, '0') + ':' + m[2] : String(sa || '');
}
export function otOtoDusKontrol() {
  if (!yazabilir('ozel')) return; // salt okunur kullanıcıda otomatik düşme yapılmaz (yetkili bir kullanıcının ekranı yapar)
  ozelPaketAktifOnar(); // bayrağı bozuk paket varsa oturum başına bir kez düzelt
  ozelPaketTutarlilikOnar(); // düşülen dersler pakete eksik işlendiyse otomatik tamamla
  if (SAAT_ESIT !== true) return; // sunucu saati henüz sorulmadı: düşme geri alınmadığı için telefon saatiyle acele edilmez
  const simdi = simdikiZaman().getTime(); // telefonun saati değil, Türkiye saati (grup dersleriyle aynı)
  S.ozelSeanslar.forEach(s => {
    if (s.dusuldu || !s.tarih || !s.saat) return;
    if (OT_ISLENEN.has(s.id)) return;
    const dt = new Date(s.tarih + 'T' + ozelSaatDuzelt(s.saat) + ':00');
    if (isNaN(dt.getTime()) || dt.getTime() > simdi) return;
    // paketId kayıtlı değilse (o an aktif paket yoktu ya da değişti), o öğrencinin şu anki aktif paketini bul
    let paketId = s.paketId;
    if (!paketId && ogAsistanMi(seansKisi(s.ogrenciId))) {
      // Asistan: paket/ödeme yok; ders saati geçince sadece "yapıldı" işaretlenir
      OT_ISLENEN.add(s.id);
      db.collection('ozelSeanslar')
        .doc(s.id)
        .update({ dusuldu: true })
        .then(() => {
          s.dusuldu = true;
          OT_ISLENEN.delete(s.id);
          if (PAGE === 'ozel' && OZEL_SEKME === 'takvim') renderOzelTakvim();
        })
        .catch(() => OT_ISLENEN.delete(s.id));
      return;
    }
    if (!paketId) {
      const aktifPaket = dpAktifPaket(s.ogrenciId);
      if (!aktifPaket) return; // hâlâ aktif paket yoksa bekletmeye devam et, sonraki kontrolde tekrar denenir
      paketId = aktifPaket.id;
    }
    OT_ISLENEN.add(s.id);
    (async () => {
      try {
        // Başka cihaz/sekme bu dersi zaten düşmüş mü? (çift düşmeyi önler)
        const taze = await db.collection('ozelSeanslar').doc(s.id).get();
        if (taze.exists && taze.data().dusuldu) {
          Object.assign(s, taze.data());
          return;
        }
        let p = S.ozelPaketler.find(x => x.id === paketId);
        if (!p) {
          // kayıtlı paket bulunamadı (silinmiş/değişmiş): öğrencinin aktif paketine düş, yoksa işaretleme ve bekle
          const ap = dpAktifPaket(s.ogrenciId);
          if (!ap) {
            OT_ISLENEN.delete(s.id);
            return;
          }
          p = ap;
          paketId = ap.id;
        }
        if (p) {
          for (const x of S.ozelPaketler.filter(x => x.ogrenciId === s.ogrenciId)) await ozelPaketTazele(x);
          const plan = ozelDusumPlani(/** @type {string} */ (s.ogrenciId), Number(s.sure) || 1, paketId);
          const guncel = {
            dusuldu: true,
            paketId,
            dusumler: plan.dusumler,
            ...(plan.fazla > 0 ? { fazla: plan.fazla } : {})
          };
          // Önce dersi "düşüldü" olarak işaretle, sonra pakete yansıt; paket güncellenemezse işareti geri al
          await db.collection('ozelSeanslar').doc(s.id).update(guncel);
          try {
            await ozelDusumUygula(plan, /** @type {any} */ (null));
          } catch (e) {
            await db.collection('ozelSeanslar').doc(s.id).update({ dusuldu: false });
            throw e;
          }
          Object.assign(s, guncel); // ekran poll'unu beklemeden güncellensin
        }
        _poll('ozelPaketler');
        _poll('ozelSeanslar');
        if (PAGE === 'ozel' && OZEL_SEKME === 'takvim') renderOzelTakvim();
        if (PAGE === 'ozel') renderOzel();
      } catch (e) {}
      OT_ISLENEN.delete(s.id);
    })();
  });
}
// Kendini onaran tutarlılık: "düşüldü" işaretli derslerin (dusumler kaydı olan) paketlere işlediği saat,
// paketteki yapilanSaat'ten fazlaysa eksik kalan saat otomatik tamamlanır (yalnızca artırır, asla azaltmaz).
// Elle yapılan düzeltmeler p.bazSaat ile tutulur, böylece ders toplamıyla çakışmaz.
let _ozelOnarimSuruyor = false;
export async function ozelPaketTutarlilikOnar() {
  if (_ozelOnarimSuruyor || Date.now() < _ozelKilitSon || !yazabilir('ozel') || !S.ozelPaketler.length) return;
  const top = {};
  S.ozelSeanslar
    .filter(x => x.dusuldu && Array.isArray(x.dusumler))
    .forEach(x =>
      /** @type {OzelDusum[]} */ (x.dusumler).forEach(d => {
        top[d.paketId] = (top[d.paketId] || 0) + (Number(d.saat) || 0);
      })
    );
  const adaylar = S.ozelPaketler.filter(
    p =>
      top[p.id] &&
      Math.round(Math.min(Number(p.toplamSaat) || 0, top[p.id] + (Number(p.bazSaat) || 0)) * 10) / 10 -
        (Number(p.yapilanSaat) || 0) >
        0.01
  );
  if (!adaylar.length) return;
  _ozelOnarimSuruyor = true;
  try {
    for (const p of adaylar) {
      await ozelPaketTazele(p);
      const hedef = Math.round(Math.min(Number(p.toplamSaat) || 0, top[p.id] + (Number(p.bazSaat) || 0)) * 10) / 10;
      if (hedef - (Number(p.yapilanSaat) || 0) <= 0.01) continue;
      const toplamS = Number(p.toplamSaat) || 0,
        eskiYapilan = Number(p.yapilanSaat) || 0;
      await db
        .collection('ozelPaketler')
        .doc(p.id)
        .update({ yapilanSaat: hedef, aktif: hedef < toplamS });
      p.yapilanSaat = hedef;
      p.aktif = hedef < toplamS;
      const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
      if (p.ogrenciId)
        await ogrenciOlayEkle(
          p.ogrenciId,
          null,
          null,
          'ozel_paket_esitlendi',
          fmtSaat(eskiYapilan) + '/' + fmtSaat(toplamS),
          fmtSaat(hedef) + '/' + fmtSaat(toplamS),
          { ozet: fmtSaat(eskiYapilan) + ' → ' + fmtSaat(hedef) + ' / ' + fmtSaat(toplamS) + ' (otomatik)' }
        ); // öğrenci geçmişine de yazılır
      showToast(
        (og ? og.ad : 'Paket') + ': paket saati derslerle eşitlendi (' + fmtSaat(hedef) + '/' + fmtSaat(toplamS) + ')',
        'success'
      );
    }
    _poll('ozelPaketler');
    if (PAGE === 'ozel') renderOzel();
  } catch (e) {}
  _ozelOnarimSuruyor = false;
}

// Başka modüllerden değiştirilebilen değerler
/** @param {number} v */
export function ata__ozelKilitSon(v) {
  return (_ozelKilitSon = v);
}
