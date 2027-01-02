import { veriKontrolHesapla } from './veri-denetimleri.js';
import { S } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';
import { formatDateTamYil } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { YAZMA_RED_MESAJ, yazabilir } from '../cekirdek/yetki.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';
import { waHtmlEsc } from '../ortak/metin.js';

// Aynı öğrencinin aynı sınıftaki tekrarlı kayıtlarını TEK kayıtta birleştirir:
// ilk kayıt kalır, manuel haklar toplanır, kayıt yalnızca hepsi dondurulmuşsa dondurulmuş kalır.
// Dondurulmuşken taşınmış öğrencide yeni sınıfa, taşıma gününden geçerli 'dondur' olayı yazar.
// Yalnız o öğrencinin o sınıftaki geçmişine bir satır ekler; ödeme ve sınıf kaydı değişmez.
/** @param {string} ogId @param {string} siId @param {string} tarih */
export function tasinmisDonukDuzelt(ogId, siId, tarih) {
  if (!yazabilir('sinif')) {
    showToast(YAZMA_RED_MESAJ, 'error');
    return;
  }
  const si = S.siniflar.find(x => x.id === siId);
  const o = S.ogrenciler.find(x => x.id === ogId);
  if (!si || !o || !tarih) return;
  const ad = ((o.ad || '') + ' ' + (o.soyad || '')).trim();
  confirm_(
    'Dondurmayı taşıma gününe işle',
    ad +
      ' · ' +
      si.ad +
      '\n' +
      formatDateTamYil(tarih) +
      ' tarihinden itibaren dondurulmuş sayılacak. Bu tarihten beri geçen dersler hakkından düşmeyecek, bitiş tarihi ileri kayacak. Ödemelere ve sınıf kaydına dokunulmaz; öğrenci geçmişine tek satır eklenir.',
    async () => {
      setSyncing(true);
      try {
        if (S.ogrenciGecmisi.some(g => g.ogrenciId === ogId && g.sinifId === siId && g.olay === 'dondur')) {
          showToast('Zaten işlenmiş', 'success');
        } else {
          await ogrenciOlayEkle(ogId, siId, si.ad, 'dondur', null, null, {
            tarih,
            ozet: 'Dondurulmuşken taşındı; dondurma yeni sınıfa taşıma gününden işlendi'
          });
          _poll('ogrenciGecmisi');
          renderAll();
          showToast('Dondurma işlendi ✓', 'success');
        }
      } catch (e) {
        showToast('İşlenemedi: ' + e.message, 'error');
      }
      setSyncing(false);
      veriKontrolAc();
    },
    false,
    'İşle'
  );
}
/** @param {string} siId @param {string} ogId */
export function tekrarKayitBirlestir(siId, ogId) {
  if (!yazabilir('sinif')) {
    showToast(YAZMA_RED_MESAJ, 'error');
    return;
  }
  const si = S.siniflar.find(x => x.id === siId);
  if (!si) return;
  const kl = (si.kayitlar || []).filter(k => k.ogrenciId === ogId);
  if (kl.length < 2) return;
  const o = S.ogrenciler.find(x => x.id === ogId);
  /** @type {Partial<Kayit> & { manuelGecmis?: ManuelKayit[] }} */
  const birlesik = {
    ...kl[0],
    manuelHak: kl.reduce((t, k) => t + (k.manuelHak || 0), 0),
    manuelGecmis: kl.flatMap(k => k.manuelGecmis || []).sort((a, b) => (a.zaman || 0) - (b.zaman || 0))
  };
  if (!(/** @type {any} */ (birlesik.manuelGecmis).length)) delete birlesik.manuelGecmis;
  if (!birlesik.manuelHak) delete birlesik.manuelHak;
  birlesik.donduruldu = kl.every(k => k.donduruldu) ? true : false;
  if (!birlesik.donduruldu) delete birlesik.donduruldu;
  const ozet = kl
    .map(
      (k, i) =>
        i +
        1 +
        '. kayıt: ' +
        (k.tip === 'paket' ? 'paket' : 'tek ders') +
        (k.manuelHak ? ', manuel hak ' + k.manuelHak : '') +
        (k.donduruldu ? ', dondurulmuş' : '')
    )
    .join('\n');
  confirm_(
    'Tekrarlı kaydı birleştir',
    (o ? ((o.ad || '') + ' ' + (o.soyad || '')).trim() : 'Öğrenci') +
      ' · ' +
      si.ad +
      '\n' +
      ozet +
      '\n→ Tek kayıt kalacak: ' +
      (birlesik.manuelHak ? 'manuel hak ' + birlesik.manuelHak : 'manuel hak yok') +
      (birlesik.donduruldu ? ', dondurulmuş' : '') +
      '. Ödemelere dokunulmaz.',
    async () => {
      let yeni = (si.kayitlar || [])
        .filter(k => k.ogrenciId !== ogId || k.id === kl[0].id)
        .map(k => (k.id === kl[0].id ? birlesik : k));
      setSyncing(true);
      try {
        const fresh = await db.collection('siniflar').doc(siId).get();
        const guncel = fresh.exists ? fresh.data().kayitlar || [] : si.kayitlar;
        const g = guncel.filter(k => k.ogrenciId === ogId);
        if (g.length < 2) {
          showToast('Zaten tek kayıt', 'success');
          setSyncing(false);
          return;
        }
        const b2 = {
          ...g[0],
          manuelHak: g.reduce((t, k) => t + (k.manuelHak || 0), 0),
          manuelGecmis: g.flatMap(k => k.manuelGecmis || []).sort((a, b) => (a.zaman || 0) - (b.zaman || 0))
        };
        if (!b2.manuelGecmis.length) delete b2.manuelGecmis;
        if (!b2.manuelHak) delete b2.manuelHak;
        b2.donduruldu = g.every((/** @type {Kayit} */ k) => k.donduruldu);
        if (!b2.donduruldu) delete b2.donduruldu;
        yeni = guncel.filter(k => k.ogrenciId !== ogId || k.id === g[0].id).map(k => (k.id === g[0].id ? b2 : k));
        await db.collection('siniflar').doc(siId).update({ kayitlar: yeni });
        alanYaz(si, { kayitlar: yeni });
        _poll('siniflar');
        ogrenciOlayEkle(ogId, siId, si.ad, 'hak_degisti', null, null, { ozet: 'Tekrarlı sınıf kaydı birleştirildi' });
        showToast('Kayıtlar birleştirildi ✓', 'success');
      } catch (e) {
        showToast('Birleştirilemedi: ' + e.message, 'error');
      }
      setSyncing(false);
      veriKontrolAc();
    }
  );
}
export function veriKontrolAc() {
  const mevcut = document.getElementById('veri-kontrol');
  if (mevcut) mevcut.remove();
  const r = veriKontrolHesapla();
  const bolumler = [
    [
      'donenEksik',
      L3(
        'Pasiften dönen: dersi eksik sayılan',
        'Returned from inactive: missing lessons',
        'Вернулись из неактивных: не хватает уроков'
      ),
      L3(
        '4 haftadan uzun pasif kalıp dönen öğrencide ikinci ödeme ya da hediye, öncekinin arkasına eklenmek yerine üstüne binmiş. Haklar değiştirilmedi, yalnızca rapor.',
        'For students back after 4+ weeks inactive, the second payment or gift overlapped the previous one instead of following it. Nothing was changed, report only.',
        'У вернувшихся после 4+ недель вторая оплата или подарок наложились на предыдущий пакет, а не добавились после него. Ничего не изменено, только отчёт.'
      ),
      'var(--accent)'
    ],
    [
      'manuelListe',
      L3('Manuel dersi olan öğrenciler', 'Students with manual lessons', 'Ученики с ручными уроками'),
      L3(
        'Şu an kullanılmamış manuel dersi olan herkes.',
        'Everyone who still has unused manual lessons.',
        'Все, у кого остались неиспользованные ручные уроки.'
      ),
      'var(--purple)'
    ],
    [
      'hareketFark',
      L3(
        'Ders hareketi tutmayan öğrenciler',
        'Students whose lesson activity does not add up',
        'Ученики, у которых движение уроков не сходится'
      ),
      L3(
        'Hareketlerin toplamı, ekranda görünen ders hakkından farklı. Fark, öğrencinin hareketlerinde Devreden Bakiye olarak yazar. Haklar değiştirilmedi, yalnızca rapor.',
        'The activity total differs from the shown lesson balance. The difference appears as Opening Balance. Nothing was changed; report only.',
        'Сумма операций отличается от показанного остатка. Разница записана как входящий остаток. Ничего не изменено, только отчёт.'
      ),
      'var(--accent)'
    ],
    [
      'manuelGeri',
      L3(
        'Yeni ödemeyle geri gelen manuel dersler',
        'Manual lessons restored by a new payment',
        'Ручные уроки, вернувшиеся с новой оплатой'
      ),
      L3(
        'Paketi bittikten sonra günü geçen manuel dersler, yeni ödeme girilince yeniden kullanılabilir görünüyor. Haklar değiştirilmedi, yalnızca rapor. Elle düştükleriniz hesaba katılır; fazla düşülen varsa ayrıca yazar.',
        'Manual lessons whose dates passed after the package ended show as available again once a new payment is entered. Nothing was changed, report only. Manual corrections are taken into account; over-removals are shown too.',
        'Ручные уроки, прошедшие после окончания пакета, снова доступны после новой оплаты. Ничего не изменено, только отчёт. Ручные исправления учтены; лишние снятия тоже показаны.'
      ),
      'var(--accent)'
    ],
    [
      'manuelHak',
      'Grup dersi: manuel (+) haklar',
      'Manuel hakkı olup hesaba katılmayan öğrenciler (paket tipi değil ya da hiç ödemesi yok).',
      'var(--purple)'
    ],
    [
      'ozelDusmeyen',
      'Özel ders: saati geçmiş ama düşülmemiş',
      'Ders saati geçti, paketten saat düşülmedi (ödeme bu yüzden istenmiyor olabilir).',
      'var(--accent)'
    ],
    [
      'ozelDusumEksik',
      'Özel ders: düşüldü ama paket eksik işlenmiş',
      'Ders "düşüldü" görünüyor ama paketten eksik/hiç saat düşülmemiş.',
      'var(--amber)'
    ],
    [
      'tekrarKayit',
      'Sınıfta tekrarlı öğrenci kaydı',
      'Aynı öğrenci aynı sınıfta birden fazla kez kayıtlı (liste ve sayılarda tek sayılıyor).',
      'var(--accent)'
    ],
    [
      'tekrarDonem',
      'Aynı dönem birden fazla ödemede',
      "Aynı dönem iki ödemede yazılı (hesapta tekrar ders yazılmıyor; kaydı Ödemeler'den düzeltebilirsin).",
      'var(--amber)'
    ],
    [
      'hakSifir',
      'Ödemesi var ama hakkı 0 görünen paket',
      'Ödeme kaydı var ama tarih ya da dönem eksik olduğu için ders sayılmıyor. Paketi normal biten öğrenciler burada gösterilmez.',
      'var(--accent)'
    ],
    [
      'cakisma',
      'Ödeme, önceki paketin son ders gününe denk geliyor',
      'Yeni paketin ilk dersi öncekinin son dersiyle aynı güne düşüyor, o gün iki kez sayılıyor (1 ders eksik görünür). Henüz düzeltilmedi; pasif öğrenciler ve kapalı sınıflar da dahil, düzeltmeden etkilenecek tüm kayıtları gösterir.',
      'var(--amber)'
    ],
    [
      'zincirFark',
      'Eski kuralla hesaplanan ödeme: hak yeni kuraldan farklı',
      '3 Aralık 2026 öncesi girilip sonradan düzenlenmemiş ödemeler eski kuralla hesaplanır (geç ödemede paket önceki paketin bitişinden başlamaz, ders günü çakışırsa o gün bir kez sayılır). Yeni kurala göre hesaplansaydı ders hakkı farklı çıkan öğrenciler burada. Karar sende: fark kadar manuel hak ekleyip çıkarabilir ya da ödeme tarihini düzenleyebilirsin. Henüz hiçbir kayıt değiştirilmedi.',
      'var(--amber)'
    ],
    [
      'ilkOdemeGun',
      'İlk ödemesi sınıf gününden farklı güne girilmiş',
      'İlk paket ödemesinin haftanın günü sınıfın ders gününden farklı. Öğrenci ilk derse ödemeden önce girdiyse o ders pakete sayılmamış olabilir (bilgi amaçlı, kayıtlara dokunulmaz).',
      'var(--amber)'
    ],
    [
      'tasinmisDonuk',
      'Dondurulmuş görünen ama dondurma işlemeyen kayıt',
      'Kayıt "donduruldu" işaretli ama bu sınıfta dondurma olayı yok (dondurulmuşken başka sınıfa taşınmış). Dondurma işlemediği için dersler sayılmaya devam ediyor olabilir. Bilgi amaçlı, kayıtlara dokunulmaz.',
      'var(--cyan)'
    ],
    [
      'egTutar',
      'Eğitmen ödemesi: ödendikten sonra tutarı değişen dönem',
      'Tik atıldığı andaki tutar ile şimdiki hesap farklı (iade, geç gelen ödeme, öğrenci taşıması ya da aktif sınıf sayısı değişimi). Fark bir sonraki dönem ödemesinde düşülür ya da eklenir; Gider Raporu\'ndaki dönem satırından "Not edildi" ile kapatılır.',
      'var(--amber)'
    ],
    ['ayniAd', 'Aynı ad-soyadda birden fazla öğrenci', 'Aynı kişi iki kez açılmış olabilir.', 'var(--purple)'],
    [
      'kayitsizOdeme',
      'Sınıfta kaydı olmayan ödeme',
      'Öğrenci o sınıftan çıkarılmış ama ödemesi duruyor.',
      'var(--cyan)'
    ],
    ['odemesizKayit', 'Ödemesi olmayan paket kaydı', 'Paketli kayıt var ama hiç ödeme girilmemiş.', 'var(--cyan)'],
    [
      'ozelPasif',
      'Pasif ama özel ders paketi süren',
      'Öğrenci pasif durumda ama özel ders paketinde saat var. Derslere devam ediyorsa aktife alın.',
      'var(--amber)'
    ],
    [
      'pasifArti',
      'Pasif öğrenci: artı dersi olan',
      'Pasife alındığı anda ödenmiş dersi (+) kalan pasif öğrenciler. 4 hafta ve daha uzun pasif kalanın hakkı sıfırlanır, listede görünmez. Dersleri pasif süresince donar; aktife alınınca kalan hakla devam eder (bilgi amaçlı).',
      'var(--green)'
    ],
    [
      'pasifHak',
      'Pasif öğrenci: kalan hak ya da gecikmeli',
      '3 aydan fazla süre önce pasife alınmış ve pasife alındığı anda dersi (+) ya da ödemesi gecikmiş (−) olan pasif öğrenciler. Aktife alınınca bu değerden devam eder (bilgi amaçlı).',
      'var(--amber)'
    ]
  ];
  const toplam = bolumler.reduce((n, b) => n + r[b[0]].length, 0);
  const html = bolumler
    .map(b => {
      const l = r[b[0]];
      return (
        '<div style="margin-bottom:10px;border:1.5px solid color-mix(in srgb,' +
        b[3] +
        ' 55%,transparent);border-left:4px solid ' +
        b[3] +
        ';border-radius:var(--radius-sm);background:var(--surface2);padding:8px 10px;">' +
        '<div style="display:flex;align-items:center;gap:8px;"><span style="font-family:Inter,sans-serif;font-size:18px;font-weight:600;color:var(--text);">' +
        l.length +
        '</span><b style="font-size:13px;color:var(--text);font-weight:600;">' +
        b[1] +
        '</b></div>' +
        '<div style="font-size:11.5px;color:var(--text3);margin:2px 0 ' +
        (l.length ? '6' : '0') +
        'px;">' +
        b[2] +
        '</div>' +
        l
          .slice(0, b[0] === 'manuelGeri' ? 1000 : 40)
          .map(
            (
              /** @type {{ ad: string, islem?: string, islemEtiket?: string, not: string, sinif: string, fark?: number }} */ x
            ) =>
              '<div style="padding:4px 0;border-top:1px solid var(--border2);font-size:12.5px;"><b style="font-weight:600;color:var(--text);">' +
              waHtmlEsc(x.ad) +
              '</b>' +
              (x.sinif ? ' <span style="color:var(--text2);">· ' + waHtmlEsc(x.sinif) + '</span>' : '') +
              '<div style="color:var(--text3);font-size:11.5px;white-space:pre-line;overflow-wrap:anywhere;">' +
              waHtmlEsc(x.not) +
              '</div>' +
              (x.islem
                ? '<button class="btn" style="margin-top:4px;padding:4px 12px;font-size:12px;" onclick="' +
                  x.islem +
                  '">' +
                  (x.islemEtiket || 'Birleştir') +
                  '</button>'
                : '') +
              '</div>'
          )
          .join('') +
        (l.length > 40 && b[0] !== 'manuelGeri'
          ? '<div style="font-size:11.5px;color:var(--text3);padding-top:4px;">… ve ' +
            (l.length - 40) +
            ' kayıt daha</div>'
          : '') +
        '</div>'
      );
    })
    .join('');
  const ov = document.createElement('div');
  ov.id = 'veri-kontrol';
  ov.style.cssText =
    'position:fixed;inset:0;z-index:9000;background:rgba(8,8,14,.72);display:flex;align-items:flex-start;justify-content:center;padding:max(16px,calc(env(safe-area-inset-top,0px) + 8px)) 14px max(16px,env(safe-area-inset-bottom,0px));';
  ov.onclick = e => {
    if (e.target === ov) ov.remove();
  };
  ov.innerHTML =
    '<div style="background-color:var(--surface);border:2px solid #d9ac52b0;border-radius:var(--radius);width:100%;max-width:420px;max-height:100%;display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.6);">' +
    '<div style="padding:14px 16px 8px;border-bottom:1px solid #d9ac52a6;"><div style="font-family:Inter,sans-serif;font-size:19px;font-weight:600;color:#d9ac52;">Veri Kontrolü</div>' +
    '<div style="font-size:12px;color:var(--text2);margin-top:2px;">' +
    (toplam
      ? toplam + ' şüpheli kayıt bulundu. Bu ekran yalnızca gösterir, hiçbir veriyi değiştirmez.'
      : 'Şüpheli kayıt bulunamadı.') +
    '</div></div>' +
    '<div style="overflow-y:auto;padding:12px 14px;flex:1;">' +
    html +
    '</div>' +
    '<div style="padding:8px 14px 12px;"><button class="btn" style="width:100%;" onclick="document.getElementById(\'veri-kontrol\').remove()">Kapat</button></div></div>';
  document.body.appendChild(ov);
}
