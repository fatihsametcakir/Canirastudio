import { S } from '../cekirdek/durum.js';
import { LANG } from '../dil/ceviri.js';
import { ozelPaketAktifMi } from '../hesap/ozel-ders.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';
import { waHtmlEsc } from '../ortak/metin.js';

// Aktif öğrenci kartındaki "i" düğmesi: kişi sayısı, dağılım ve sınıf kayıtlarını ayrı ayrı gösterir
const OG_BILGI_METIN = {
  tr: {
    tek: 'Tek ders öğrencileri',
    tekKisi: 'kişinin tek ders kaydı var',
    tekNot: 'Paketsiz, geldikçe ödeyenler. Yukarıdaki dağılımda da sayılırlar.',
    tekYok: 'Tek ders kaydı yok.',
    baslik: 'Aktif kişi sayısı',
    alt: 'Her kişi yalnızca bir kez sayılır',
    dag: 'Bu kişiler nasıl dağılıyor?',
    sadeceSinif: 'sadece grup sınıfına kayıtlı',
    sadeceOzel: 'sadece özel ders alıyor',
    ikisi: 'hem grup hem özel ders',
    diger: 'diğer (sınıfı ve aktif özel paketi yok)',
    grup: 'Grup sınıfları',
    sinifKisi: 'kişi bir sınıfa kayıtlı',
    coklu: 'kişi birden fazla sınıfta',
    coklu_ac: 'Kimler? (dokun)',
    kayit: 'toplam sınıf kaydı',
    kayitNot: 'Aynı kişi her sınıf için ayrı sayılır: {k} kişi, {f} fazladan kayıt yapıyor.',
    kisi: 'KİŞİ',
    kayitEt: 'KAYIT',
    yok: 'Birden fazla sınıfa kayıtlı kimse yok.',
    dondur: 'Dondurulmuş öğrenciler',
    dondurKisi: 'kişinin kaydı dondurulmuş',
    dondurNot: 'Dondurulmuş öğrenciler aktif sayısına dahildir.',
    dondurYok: 'Dondurulmuş kayıt yok.'
  },
  en: {
    tek: 'Drop-in students',
    tekKisi: 'people have a drop-in enrollment',
    tekNot: 'No package, pay as they come. They are also counted in the split above.',
    tekYok: 'No drop-in enrollments.',
    baslik: 'Active people',
    alt: 'Each person is counted once',
    dag: 'How are they split?',
    sadeceSinif: 'in group classes only',
    sadeceOzel: 'private lessons only',
    ikisi: 'both group and private',
    diger: 'other (no class, no active private package)',
    grup: 'Group classes',
    sinifKisi: 'people enrolled in a class',
    coklu: 'people in more than one class',
    coklu_ac: 'Who? (tap)',
    kayit: 'total class enrollments',
    kayitNot: 'The same person is counted once per class: {k} people make {f} extra enrollments.',
    kisi: 'PEOPLE',
    kayitEt: 'ENROLLMENTS',
    yok: 'Nobody is enrolled in more than one class.',
    dondur: 'Frozen students',
    dondurKisi: 'people have a frozen enrollment',
    dondurNot: 'Frozen students are included in the active count.',
    dondurYok: 'No frozen enrollments.'
  },
  ru: {
    tek: 'Разовые занятия',
    tekKisi: 'чел. с разовой записью',
    tekNot: 'Без пакета, платят по факту. Они также входят в распределение выше.',
    tekYok: 'Разовых записей нет.',
    baslik: 'Активных людей',
    alt: 'Каждый человек считается один раз',
    dag: 'Как они распределены?',
    sadeceSinif: 'только групповые занятия',
    sadeceOzel: 'только индивидуальные',
    ikisi: 'и группа, и индивидуальные',
    diger: 'другие (нет группы и активного пакета)',
    grup: 'Групповые занятия',
    sinifKisi: 'человек записаны в группу',
    coklu: 'человек в нескольких группах',
    coklu_ac: 'Кто? (нажмите)',
    kayit: 'всего записей в группы',
    kayitNot: 'Один человек считается за каждую группу: {k} чел. дают {f} лишних записей.',
    kisi: 'ЛЮДИ',
    kayitEt: 'ЗАПИСИ',
    yok: 'Нет записанных в несколько групп.',
    dondur: 'Замороженные ученики',
    dondurKisi: 'чел. с замороженной записью',
    dondurNot: 'Замороженные входят в число активных.',
    dondurYok: 'Замороженных записей нет.'
  }
};
function ogDagilimHesapla() {
  const aktifler = S.ogrenciler.filter(ogSayilanAktifMi);
  const sinifIds = {}; // ogrenciId -> [sınıf adları] (yalnız kapalı olmayan sınıflar)
  S.siniflar.forEach(si => {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || []).forEach(k => {
      sinifIds[k.ogrenciId] = sinifIds[k.ogrenciId] || [];
      if (!sinifIds[k.ogrenciId].includes(si.ad)) sinifIds[k.ogrenciId].push(si.ad);
    });
  });
  const ozelde = new Set(S.ozelPaketler.filter(ozelPaketAktifMi).map(p => p.ogrenciId));
  let kSinif = 0,
    kOzel = 0,
    kIkisi = 0,
    kDiger = 0,
    sinifKisi = 0,
    kayitToplam = 0;
  const coklu = [];
  aktifler.forEach(o => {
    const sl = sinifIds[o.id] || [];
    const g = sl.length > 0,
      oz = ozelde.has(o.id);
    if (g && oz) kIkisi++;
    else if (g) kSinif++;
    else if (oz) kOzel++;
    else kDiger++;
    if (g) {
      sinifKisi++;
      kayitToplam += sl.length;
      if (sl.length > 1) coklu.push({ ad: (o.ad + ' ' + (o.soyad || '')).trim(), siniflar: sl });
    }
  });
  coklu.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  // Dondurulmuş kayıtlar (kapalı olmayan sınıflarda): kişi ve hangi sınıflarda donduğu
  const tekDers = [];
  aktifler.forEach(o => {
    const sl = [];
    S.siniflar.forEach(si => {
      if ((si.durum || 'aktif') === 'pasif') return;
      if ((si.kayitlar || []).some(k => k.ogrenciId === o.id && k.tip !== 'paket')) sl.push(si.ad);
    });
    if (sl.length) tekDers.push({ ad: (o.ad + ' ' + (o.soyad || '')).trim(), siniflar: sl });
  });
  tekDers.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  const dondurulmus = [];
  aktifler.forEach(o => {
    const sl = [];
    S.siniflar.forEach(si => {
      if ((si.durum || 'aktif') === 'pasif') return;
      if ((si.kayitlar || []).some(k => k.ogrenciId === o.id && k.donduruldu)) sl.push(si.ad);
    });
    if (sl.length) dondurulmus.push({ ad: (o.ad + ' ' + (o.soyad || '')).trim(), siniflar: sl });
  });
  dondurulmus.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  return {
    toplam: aktifler.length,
    kSinif,
    kOzel,
    kIkisi,
    kDiger,
    sinifKisi,
    kayitToplam,
    coklu,
    tekDers,
    dondurulmus
  };
}
/** @param {HTMLElement} ov */
function ogbSigdir(ov) {
  const p = ov.querySelector('.ogb'),
    ic = ov.querySelector('.ogb-ic');
  if (!p || !ic) return;
  let z = 1;
  ic.style.zoom = 1;
  while (z > 0.5 && ic.getBoundingClientRect().height > p.clientHeight - 28) {
    z = Math.round((z - 0.03) * 100) / 100;
    ic.style.zoom = z;
  }
}
/** @param {PointerEvent} [ev] */
export function ogKartBilgiAc(ev) {
  if (ev) {
    ev.stopPropagation();
    ev.preventDefault();
  }
  const mevcut = document.getElementById('og-kart-bilgi');
  if (mevcut) {
    mevcut.remove();
    return;
  }
  const T = OG_BILGI_METIN[LANG] || OG_BILGI_METIN.tr;
  const d = ogDagilimHesapla();
  const ov = document.createElement('div');
  ov.id = 'og-kart-bilgi';
  ov.style.cssText =
    'position:fixed;inset:0;z-index:9999;background:rgba(8,8,14,.72);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:max(20px,calc(env(safe-area-inset-top,0px) + 8px)) 20px max(20px,env(safe-area-inset-bottom,0px));';
  ov.onclick = () => ov.remove();
  /** @param {number} sayi @param {string} etiket @param {string} renk */
  const satir = (sayi, etiket, renk) =>
    '<div style="display:flex;align-items:center;gap:10px;padding:5px 10px;margin-bottom:4px;background:var(--surface2);border:1.5px solid color-mix(in srgb,' +
    renk +
    ' 60%,transparent);border-left:4px solid ' +
    renk +
    ';border-radius:var(--radius-sm);">' +
    '<span style="font-family:Inter,sans-serif;font-size:18px;font-weight:600;color:var(--text);min-width:30px;">' +
    sayi +
    '</span>' +
    '<span style="font-size:13.5px;color:var(--text2);line-height:1.3;">' +
    etiket +
    '</span></div>';
  /** @param {string} txt @param {string} renk */
  const etiket = (txt, renk) =>
    '<span style="font-size:9px;font-weight:700;letter-spacing:.08em;padding:2px 6px;border-radius:6px;background:' +
    renk +
    '22;color:' +
    renk +
    ';margin-left:6px;vertical-align:middle;">' +
    txt +
    '</span>';
  let dagilim =
    satir(d.kSinif, T.sadeceSinif, 'var(--purple)') +
    satir(d.kOzel, T.sadeceOzel, 'var(--cyan)') +
    satir(d.kIkisi, T.ikisi, 'var(--amber)');
  if (d.kDiger) dagilim += satir(d.kDiger, T.diger, 'var(--text3)');
  const cokluListe = d.coklu.length
    ? d.coklu
        .map(
          c =>
            '<div style="padding:5px 0;border-top:1px solid var(--border);font-size:12.5px;"><b style="font-weight:600;">' +
            waHtmlEsc(c.ad) +
            '</b><div style="color:var(--text3);font-size:11.5px;">' +
            c.siniflar.map(waHtmlEsc).join(' · ') +
            '</div></div>'
        )
        .join('')
    : '<div style="font-size:12px;color:var(--text3);">' + T.yok + '</div>';
  const tekListe = d.tekDers.length
    ? d.tekDers
        .map(
          c =>
            '<div style="padding:5px 0;border-top:1px solid var(--border);font-size:12.5px;"><b style="font-weight:600;">' +
            waHtmlEsc(c.ad) +
            '</b><div style="color:var(--text3);font-size:11.5px;">' +
            c.siniflar.map(waHtmlEsc).join(' · ') +
            '</div></div>'
        )
        .join('')
    : '<div style="font-size:12px;color:var(--text3);padding:4px 0;">' + T.tekYok + '</div>';
  const dondurListe = d.dondurulmus.length
    ? d.dondurulmus
        .map(
          c =>
            '<div style="padding:5px 0;border-top:1px solid var(--border);font-size:12.5px;"><b style="font-weight:600;">' +
            waHtmlEsc(c.ad) +
            '</b><div style="color:var(--text3);font-size:11.5px;">' +
            c.siniflar.map(waHtmlEsc).join(' · ') +
            '</div></div>'
        )
        .join('')
    : '<div style="font-size:12px;color:var(--text3);">' + T.dondurYok + '</div>';
  ov.innerHTML =
    '<div class="ogb" onclick="event.stopPropagation()" style="background:linear-gradient(160deg,#ff6b6b14,transparent 55%);background-color:var(--surface);border:2px solid #ff6b6bb0;border-radius:var(--radius);padding:14px;width:100%;max-height:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 30px #ff6b6b30;"><div class="ogb-ic">' +
    '<div class="ogb-grid"><div class="ogb-sol">' +
    '<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);">' +
    T.baslik +
    etiket(T.kisi, '#ff6b6b') +
    '</div>' +
    '<div style="font-family:Inter,sans-serif;font-size:42px;font-weight:600;color:var(--text);line-height:1.1;margin:2px 0;">' +
    d.toplam +
    '</div>' +
    '<div style="font-size:11.5px;color:var(--text3);margin-bottom:12px;">' +
    T.alt +
    '</div>' +
    '<div style="font-size:11px;font-weight:600;color:var(--text3);margin-bottom:6px;">' +
    T.dag +
    '</div>' +
    dagilim +
    '</div><div class="ogb-sag"><div class="ogb-hr" style="height:1px;background:var(--border2);margin:14px 0 12px;"></div>' +
    '<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);margin-bottom:8px;">' +
    T.grup +
    '</div>' +
    satir(d.sinifKisi, T.sinifKisi + etiket(T.kisi, '#ff6b6b'), 'var(--purple)') +
    satir(d.coklu.length, T.coklu + etiket(T.kisi, '#ff6b6b'), 'var(--green)') +
    '<details style="margin:0 0 6px 4px;"><summary style="font-size:12px;color:var(--accent);cursor:pointer;padding:2px 0;">' +
    T.coklu_ac +
    '</summary><div style="margin-top:4px;">' +
    cokluListe +
    '</div></details>' +
    satir(d.kayitToplam, T.kayit + etiket(T.kayitEt, '#a78bfa'), 'var(--accent)') +
    '<div style="font-size:11.5px;color:var(--text3);line-height:1.5;">' +
    T.kayitNot.replace('{k}', d.coklu.length).replace('{f}', d.kayitToplam - d.sinifKisi) +
    '</div>' +
    '<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);margin:14px 0 8px;">' +
    T.tek +
    '</div>' +
    satir(d.tekDers.length, T.tekKisi + etiket(T.kisi, '#ff6b6b'), 'var(--amber)') +
    '<details style="margin:0 0 6px 4px;"><summary style="font-size:12px;color:var(--accent);cursor:pointer;padding:2px 0;">' +
    T.coklu_ac +
    '</summary><div style="margin-top:4px;">' +
    tekListe +
    '</div></details>' +
    '<div style="font-size:11.5px;color:var(--text3);line-height:1.5;">' +
    T.tekNot +
    '</div>' +
    '<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);margin:14px 0 8px;">' +
    T.dondur +
    '</div>' +
    satir(d.dondurulmus.length, T.dondurKisi + etiket(T.kisi, '#ff6b6b'), 'var(--cyan)') +
    '<details style="margin:0 0 6px 4px;"><summary style="font-size:12px;color:var(--accent);cursor:pointer;padding:2px 0;">' +
    T.coklu_ac +
    '</summary><div style="margin-top:4px;">' +
    dondurListe +
    '</div></details>' +
    '<div style="font-size:11.5px;color:var(--text3);line-height:1.5;">' +
    T.dondurNot +
    '</div></div></div>' +
    '<button class="btn btn-accent" style="width:100%;margin-top:14px;" onclick="document.getElementById(\'og-kart-bilgi\').remove()">' +
    ({ tr: 'Tamam', en: 'OK', ru: 'ОК' }[LANG] || 'Tamam') +
    '</button></div></div>';
  document.body.appendChild(ov);
  ogbSigdir(ov);
  ov.querySelectorAll('details').forEach(x =>
    x.addEventListener('toggle', () => {
      if (!x.open) return;
      const p = ov.querySelector('.ogb');
      if (!p) return;
      setTimeout(() => {
        const a = x.getBoundingClientRect(),
          b = p.getBoundingClientRect();
        if (a.bottom > b.bottom - 8) p.scrollBy({ top: a.bottom - b.bottom + 12, behavior: 'smooth' });
      }, 30);
    })
  );
}
