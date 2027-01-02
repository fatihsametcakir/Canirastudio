import { ekraniCiz } from '../../../cekirdek/cizim.js';
import { PAGE, S } from '../../../cekirdek/durum.js';
import { alanYaz, kayitCikar, kayitEkle, listeDene } from '../../../cekirdek/havuz.js';
import { simdikiZaman } from '../../../cekirdek/saat.js';
import { _poll, db } from '../../../cekirdek/veritabani.js';
import { ozelIadePlani, ozelPaketAktifMi } from '../../../hesap/ozel-ders.js';
import { ogAsistanMi } from '../../../ogrenci/ogrenci-bilgi.js';
import { showToast } from '../../../ortak/bildirim-kutusu.js';
import { dpAktifPaket } from '../../../ozel-ders/ders-planlama.js';
import { seansKisi } from '../../../ozel-ders/seans-kisi.js';
import {
  cakismadanYaz,
  dusumHazirla,
  ozelPaketTazele,
  ozelPaketleriOku,
  paketleriIsle
} from '../../../ozel-ders/dusum-kaydi.js';
import { PORTAL_OG_ID } from '../../../portal/durum.js';
import { yazabilir } from '../../../cekirdek/yetki.js';
import { SAAT_ESIT } from '../../../uygulama/saat-esitleme.js';
import { ozelSaatDuzelt } from '../../../ozel-ders/ders-durumu.js';
import { ogrenciOlayKaydi } from '../../../ogrenci/olay-kaydi.js';
import { fmtSaat } from '../../../ortak/metin.js';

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
    alanYaz(p, { yapilanSaat: yeni, aktif: yeni < toplamS });
  }
  return plan;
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
      alanYaz(p, { aktif: yeni });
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
/** @param {OzelSeans} s @param {number} simdi */
function dersZamaniGeldi(s, simdi) {
  if (!s.tarih || !s.saat) return false;
  const z = new Date(s.tarih + 'T' + ozelSaatDuzelt(s.saat) + ':00').getTime();
  return !isNaN(z) && z <= simdi;
}
// Ders saati geçen takvim seanslarını otomatik olarak paketten düşer
export let OT_ISLENEN = new Set();
export function otOtoDusKontrol() {
  if (!yazabilir('ozel')) return; // salt okunur kullanıcıda otomatik düşme yapılmaz (yetkili bir kullanıcının ekranı yapar)
  ozelPaketAktifOnar(); // bayrağı bozuk paket varsa oturum başına bir kez düzelt
  ozelPaketTutarlilikOnar(); // düşülen dersler pakete eksik işlendiyse otomatik tamamla
  if (SAAT_ESIT !== true) return; // sunucu saati henüz sorulmadı: düşme geri alınmadığı için telefon saatiyle acele edilmez
  const simdi = simdikiZaman().getTime(); // telefonun saati değil, Türkiye saati (grup dersleriyle aynı)
  S.ozelSeanslar.forEach(s => {
    if (s.dusuldu || !s.tarih || !s.saat) return;
    if (OT_ISLENEN.has(s.id)) return;
    if (!dersZamaniGeldi(s, simdi)) return;
    // paketId kayıtlı değilse (o an aktif paket yoktu ya da değişti), o öğrencinin şu anki aktif paketini bul
    let paketId = s.paketId;
    if (!paketId && ogAsistanMi(seansKisi(s.ogrenciId))) {
      // Asistan: paket/ödeme yok; ders saati geçince sadece "yapıldı" işaretlenir
      OT_ISLENEN.add(s.id);
      db.collection('ozelSeanslar')
        .doc(s.id)
        .update({ dusuldu: true })
        .then(() => {
          alanYaz(s, { dusuldu: true });
          OT_ISLENEN.delete(s.id);
          if (PAGE === 'ozel') ekraniCiz('ozel-takvim');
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
        const is = await cakismadanYaz(async () => {
          const taze = await db.collection('ozelSeanslar').doc(s.id).get();
          if (!taze.exists) {
            kayitCikar('ozelSeanslar', x => x.id === s.id); // başka telefonda silinmiş: paketten düşmez
            return null;
          }
          const v = taze.data();
          alanYaz(s, { ...v, dusuldu: !!v.dusuldu });
          if (v.dusuldu || !dersZamaniGeldi(s, simdi)) return null; // başka telefon düşmüş ya da dersi ileri almış
          const ogId = /** @type {string} */ (v.ogrenciId),
            okunan = await ozelPaketleriOku(ogId);
          // kayıtlı paket bulunamazsa (silinmiş/değişmiş) öğrencinin aktif paketine düşer; o da yoksa ders bekler
          const p =
            okunan.liste.find(x => x.id === (v.paketId || paketId)) ||
            listeDene('ozelPaketler', okunan.liste, () => dpAktifPaket(ogId));
          if (!p) return null;
          const { plan, ops } = dusumHazirla(okunan, ogId, Number(v.sure) || 1, p.id);
          const guncel = {
            dusuldu: true,
            paketId: p.id,
            dusumler: plan.dusumler,
            ...(plan.fazla > 0 ? { fazla: plan.fazla } : {})
          };
          return {
            guncel,
            ops: [{ col: 'ozelSeanslar', id: s.id, surum: taze.surum, update: guncel }, ...ops]
          };
        });
        if (is) {
          alanYaz(s, is.guncel); // ekran poll'unu beklemeden güncellensin
          paketleriIsle(is.ops);
        }
        _poll('ozelPaketler');
        _poll('ozelSeanslar');
        if (PAGE === 'ozel') ekraniCiz('ozel-takvim');
        if (PAGE === 'ozel') ekraniCiz('ozel-dersler');
      } catch (e) {}
      OT_ISLENEN.delete(s.id);
    })();
  });
}
// Kendini onaran tutarlılık: "düşüldü" işaretli derslerin (dusumler kaydı olan) paketlere işlediği saat,
// paketteki yapilanSaat'ten fazlaysa eksik kalan saat otomatik tamamlanır (yalnızca artırır, asla azaltmaz).
// Elle yapılan düzeltmeler p.bazSaat ile tutulur, böylece ders toplamıyla çakışmaz.
// Ekrandaki ders listesi eski olabilir (başka telefonda iptal edilmiş ders hâlâ görünür); bu yüzden dersler
// veritabanından tek tek yeniden okunur.
/** @param {string} paketId @returns {Promise<number>} */
async function ozelTazeDusulen(paketId) {
  let n = 0;
  const dersler = S.ozelSeanslar.filter(
    x => x.dusuldu && Array.isArray(x.dusumler) && x.dusumler.some(d => d.paketId === paketId)
  );
  for (const s of dersler) {
    const d = await db.collection('ozelSeanslar').doc(s.id).get();
    if (!d.exists) {
      kayitCikar('ozelSeanslar', x => x.id === s.id);
      continue;
    }
    const v = d.data();
    if (v.dusuldu && Array.isArray(v.dusumler))
      v.dusumler.forEach(
        /** @param {OzelDusum} x */ x => {
          if (x.paketId === paketId) n += Number(x.saat) || 0;
        }
      );
  }
  return n;
}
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
      const pd = await db.collection('ozelPaketler').doc(p.id).get();
      if (!pd.exists) continue;
      const v = pd.data();
      alanYaz(p, { yapilanSaat: v.yapilanSaat, toplamSaat: v.toplamSaat, aktif: v.aktif });
      const dusulen = await ozelTazeDusulen(p.id); // paketten SONRA okunur: arada iptal edilen ders sayılmaz
      if (!dusulen) continue;
      const toplamS = Number(v.toplamSaat) || 0,
        eskiYapilan = Number(v.yapilanSaat) || 0,
        hedef = Math.round(Math.min(toplamS, dusulen + (Number(v.bazSaat) || 0)) * 10) / 10;
      if (hedef - eskiYapilan <= 0.01) continue;
      const alan = { yapilanSaat: hedef, aktif: hedef < toplamS },
        /** @type {any[]} */ ops = [{ col: 'ozelPaketler', id: p.id, surum: pd.surum, update: alan }],
        olay =
          p.ogrenciId &&
          ogrenciOlayKaydi(
            p.ogrenciId,
            null,
            null,
            'ozel_paket_esitlendi',
            fmtSaat(eskiYapilan) + '/' + fmtSaat(toplamS),
            fmtSaat(hedef) + '/' + fmtSaat(toplamS),
            { ozet: fmtSaat(eskiYapilan) + ' → ' + fmtSaat(hedef) + ' / ' + fmtSaat(toplamS) + ' (otomatik)' }
          );
      if (olay) ops.push({ col: 'ogrenciGecmisi', add: olay }); // öğrenci geçmişi saatle birlikte yazılır
      // Paket okunduğundan beri değiştiyse veritabanı reddeder; sonraki yenilemede baştan bakılır
      const ids = await db.atomik(ops);
      alanYaz(p, alan);
      if (olay) kayitEkle('ogrenciGecmisi', { ...olay, id: ids[1] });
      const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
      showToast(
        (og ? og.ad : 'Paket') + ': paket saati derslerle eşitlendi (' + fmtSaat(hedef) + '/' + fmtSaat(toplamS) + ')',
        'success'
      );
    }
    _poll('ozelPaketler');
    if (PAGE === 'ozel') ekraniCiz('ozel-dersler');
  } catch (e) {}
  _ozelOnarimSuruyor = false;
}

// Başka modüllerden değiştirilebilen değerler
/** @param {number} v */
export function ata__ozelKilitSon(v) {
  return (_ozelKilitSon = v);
}
