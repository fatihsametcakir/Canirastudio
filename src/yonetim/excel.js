import { ikOlay } from './islem-kaydi-yazma.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, ayLabel } from '../cekirdek/tarih.js';
import { LANG, LC } from '../dil/ceviri.js';
import { txCevir } from '../dil/otomatik-ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { ozelGelirKalemleri, ozelPaketEksikTutar, ozelPaketOdenen } from '../hesap/ozel-ders.js';
import { ozelDersOgrencileri } from '../ozel-ders/ozel-ogrenciler.js';
import { sifreliOnayAc } from './sifreli-onay.js';

// ── EXCEL EXPORT ───────────────────────────────────────
const TX_EXCEL = {
  en: {
    Ad: 'First Name',
    Soyad: 'Last Name',
    Telefon: 'Phone',
    Durum: 'Status',
    Cinsiyet: 'Gender',
    Aktif: 'Active',
    Pasif: 'Inactive',
    Kadın: 'Female',
    Erkek: 'Male',
    Gün: 'Day',
    Ay: 'Month',
    Tarih: 'Date',
    Not: 'Note',
    Saat: 'Hours',
    Sınıf: 'Class',
    Öğrenci: 'Student',
    Detay: 'Details',
    Yöntem: 'Method',
    'Kapsanan Aylar': 'Covered Months',
    'Kayıtlı Sınıflar': 'Enrolled Classes',
    'Paket (₺)': 'Package (₺)',
    'Tutar (₺)': 'Amount (₺)',
    'Ödenen (₺)': 'Paid (₺)',
    Öğrenciler: 'Students',
    Sınıflar: 'Classes',
    Ödemeler: 'Payments',
    'Özel Dersler': 'Private Lessons',
    'Gelir Özeti': 'Income Summary'
  },
  ru: {
    Ad: 'Имя',
    Soyad: 'Фамилия',
    Telefon: 'Телефон',
    Durum: 'Статус',
    Cinsiyet: 'Пол',
    Aktif: 'Активен',
    Pasif: 'Неактивен',
    Kadın: 'Женский',
    Erkek: 'Мужской',
    Gün: 'День',
    Ay: 'Месяц',
    Tarih: 'Дата',
    Not: 'Заметка',
    Saat: 'Часы',
    Sınıf: 'Класс',
    Öğrenci: 'Ученик',
    Detay: 'Детали',
    Yöntem: 'Способ',
    'Kapsanan Aylar': 'Охваченные месяцы',
    'Kayıtlı Sınıflar': 'Классы',
    'Paket (₺)': 'Пакет (₺)',
    'Tutar (₺)': 'Сумма (₺)',
    'Ödenen (₺)': 'Оплачено (₺)',
    Öğrenciler: 'Ученики',
    Sınıflar: 'Классы',
    Ödemeler: 'Платежи',
    'Özel Dersler': 'Частные уроки',
    'Gelir Özeti': 'Сводка доходов'
  }
};
export function excelIndir() {
  sifreliOnayAc('Excel indirme', 'Devam etmek için şifrenizi girmeniz gerekmektedir.', () => excelIndirGercek(), {
    ikon: '📊',
    btn: 'Excel İndir',
    satirlar: [
      { t: 'Dosya öğrenci, ödeme ve gelir bilgilerini içerir. Güvenli bir yerde saklayın, kimseyle paylaşmayın.' }
    ]
  });
}
function excelIndirGercek() {
  ikOlay('excel');
  const btn = document.getElementById('excel-indir-btn');
  if (btn) {
    btn.textContent = '⏳ Hazırlanıyor...';
    btn.disabled = true;
  }

  try {
    // Excel başlıkları ve sayfa adları seçili dilde yazılsın
    var _xj = XLSX.utils.json_to_sheet,
      _xb = XLSX.utils.book_append_sheet;
    /** @param {unknown} v */
    const xc = v => {
      if (typeof v !== 'string' || LANG === 'tr') return v;
      const m = TX_EXCEL[LANG] && TX_EXCEL[LANG][v];
      return m !== undefined ? m : txCevir(v);
    };
    XLSX.utils.json_to_sheet = function (/** @type {any[]} */ rows, /** @type {unknown} */ o) {
      return _xj.call(
        this,
        rows.map(r => {
          const n = {};
          Object.keys(r).forEach(k => {
            n[xc(k)] = xc(r[k]);
          });
          return n;
        }),
        o
      );
    };
    XLSX.utils.book_append_sheet = function (
      /** @type {unknown} */ wb,
      /** @type {unknown} */ ws,
      /** @type {unknown} */ name
    ) {
      return _xb.call(this, wb, ws, String(xc(name)).slice(0, 31));
    };
    const wb = XLSX.utils.book_new();
    const tarihStr = simdikiZaman().toLocaleDateString(LC()).replace(/\./g, '-');

    // ── 1. Öğrenciler ──────────────────────────────────
    const ogRows = S.ogrenciler
      .map(og => {
        const siniflar = S.siniflar
          .filter(s => (s.kayitlar || []).some(k => k.ogrenciId === og.id))
          .map(s => s.ad)
          .join(', ');
        const toplamOdeme = S.odemeler
          .filter(o => o.ogrenciId === og.id)
          .reduce((t, o) => t + (o.tutar || 0) - ((o.iade && o.iade.tutar) || 0), 0);
        return {
          Ad: og.ad,
          Soyad: og.soyad || '',
          Cinsiyet: og.cinsiyet === 'e' ? 'Erkek' : 'Kadın',
          Telefon: og.tel || '',
          Durum: (og.durum || 'aktif') === 'aktif' ? 'Aktif' : 'Pasif',
          'Kayıtlı Sınıflar': siniflar || '—',
          'Toplam Ödeme (₺)': toplamOdeme,
          Not: og.not || ''
        };
      })
      .sort((a, b) => a['Ad'].localeCompare(b['Ad'], 'tr'));
    const wsOg = XLSX.utils.json_to_sheet(ogRows);
    wsOg['!cols'] = [
      { wch: 14 },
      { wch: 14 },
      { wch: 8 },
      { wch: 16 },
      { wch: 8 },
      { wch: 28 },
      { wch: 16 },
      { wch: 30 }
    ];
    XLSX.utils.book_append_sheet(wb, wsOg, 'Öğrenciler');

    // ── 2. Sınıflar ────────────────────────────────────
    const siRows = [];
    [...S.siniflar]
      .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
      .forEach(si => {
        const kayitlar = si.kayitlar || [];
        if (!kayitlar.length) {
          siRows.push({
            Sınıf: si.ad,
            Gün: si.gun,
            Saat: si.saat,
            'Paket (₺)': si.paket || 0,
            'Tek Ders (₺)': si.tekders || 0,
            Öğrenci: '—',
            'Kayıt Türü': '',
            'Bitiş Tarihi': ''
          });
        } else {
          kayitlar.forEach(k => {
            const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
            const h = hesaplaKayit(k.ogrenciId, si.id);
            siRows.push({
              Sınıf: si.ad,
              Gün: si.gun,
              Saat: si.saat,
              'Paket (₺)': si.paket || 0,
              'Tek Ders (₺)': si.tekders || 0,
              Öğrenci: og ? og.ad + ' ' + (og.soyad || '') : '—',
              'Kayıt Türü': k.tip === 'paket' ? '4 Haftalık Paket' : 'Tek Ders',
              'Kalan Ders (toplam)': k.tip !== 'paket' ? '' : h ? h.hak : k.hak,
              'Paket Dersi':
                k.tip !== 'paket'
                  ? ''
                  : h
                    ? Math.max(0, h.hak - /** @type {number} */ (/** @type {any} */ (h.manuel) > 0 ? h.manuel : 0))
                    : k.hak,
              'Manuel Hak': k.tip !== 'paket' ? '' : h && /** @type {number} */ (h.manuel) > 0 ? h.manuel : 0,
              'Bitiş Tarihi': k.tip !== 'paket' ? '' : h ? h.bitisTarih : k.bitisTarih
            });
          });
        }
      });
    const wsSi = XLSX.utils.json_to_sheet(siRows);
    wsSi['!cols'] = [
      { wch: 22 },
      { wch: 12 },
      { wch: 8 },
      { wch: 12 },
      { wch: 12 },
      { wch: 20 },
      { wch: 18 },
      { wch: 12 },
      { wch: 14 }
    ];
    XLSX.utils.book_append_sheet(wb, wsSi, 'Sınıflar');

    // ── 3. Ödemeler ────────────────────────────────────
    const odRows = [...S.odemeler]
      .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''))
      .map(od => {
        const og = S.ogrenciler.find(o => o.id === od.ogrenciId);
        const si = S.siniflar.find(s => s.id === od.sinifId);
        return {
          Tarih: od.tarih || '',
          Öğrenci: og ? og.ad + ' ' + (og.soyad || '') : '—',
          Sınıf: si ? si.ad : '—',
          'Tutar (₺)': od.tutar || 0,
          Yöntem: od.yontem || '',
          'Kapsanan Aylar': (od.aylar || []).map(a => ayLabel(a)).join(', '),
          Not: od.not || ''
        };
      });
    const wsOd = XLSX.utils.json_to_sheet(odRows);
    wsOd['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 22 }, { wch: 12 }, { wch: 12 }, { wch: 30 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, wsOd, 'Ödemeler');

    // ── 4. Aylık Gelir ─────────────────────────────────
    const ayMap = {};
    S.odemeler.forEach(od => {
      const si = S.siniflar.find(s => s.id === od.sinifId);
      const odK2 = od.tarih
        ? ayKey(new Date(od.tarih + 'T00:00:00').getFullYear(), new Date(od.tarih + 'T00:00:00').getMonth() + 1)
        : null;
      if (odK2) {
        if (!ayMap[odK2]) ayMap[odK2] = { toplam: 0, adet: 0, siniflar: {} };
        ayMap[odK2].toplam += od.tutar || 0;
        ayMap[odK2].adet++;
        const sAd = si ? si.ad : 'Diğer';
        ayMap[odK2].siniflar[sAd] = (ayMap[odK2].siniflar[sAd] || 0) + (od.tutar || 0);
      }
    });
    ozelGelirKalemleri().forEach(p => {
      if (!p.tarih) return;
      const d = new Date(p.tarih + 'T00:00:00');
      const k = ayKey(d.getFullYear(), d.getMonth() + 1);
      const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
      if (!ayMap[k]) ayMap[k] = { toplam: 0, adet: 0, siniflar: {} };
      ayMap[k].toplam += p.tutar || 0;
      ayMap[k].adet++;
      const label = 'Özel Ders' + (og ? ' (' + og.ad + ')' : '');
      ayMap[k].siniflar[label] = (ayMap[k].siniflar[label] || 0) + (p.tutar || 0);
    });
    const gelirRows = Object.entries(ayMap)
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([k, v]) => ({
        Ay: ayLabel(k),
        'Toplam Gelir (₺)': v.toplam,
        'Ödeme Adedi': v.adet,
        Detay: Object.entries(v.siniflar)
          .map(([s, t]) => s + ': ' + t.toLocaleString(LC()) + ' ₺')
          .join(' | ')
      }));
    const wsGelir = XLSX.utils.json_to_sheet(gelirRows);
    wsGelir['!cols'] = [{ wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 60 }];
    XLSX.utils.book_append_sheet(wb, wsGelir, 'Aylık Gelir');

    // ── 5. Özel Dersler ────────────────────────────────
    const ozelRows = [];
    ozelDersOgrencileri().forEach(og => {
      const paketler = S.ozelPaketler
        .filter(p => p.ogrenciId === og.id)
        .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
      if (!paketler.length) {
        ozelRows.push({
          Öğrenci: og.ad + ' ' + (og.soyad || ''),
          Telefon: og.tel || '',
          'Toplam Saat': '',
          'Yapılan Saat': '',
          'Kalan Saat': '',
          'Tutar (₺)': '',
          'Ödenen (₺)': '',
          'Kalan Ödeme (₺)': '',
          'Ödeme Tarihi': '',
          Durum: ''
        });
      } else {
        paketler.forEach(p => {
          const kalan = Math.round((p.toplamSaat - p.yapilanSaat) * 10) / 10;
          ozelRows.push({
            Öğrenci: og.ad + ' ' + (og.soyad || ''),
            Telefon: og.tel || '',
            'Toplam Saat': p.toplamSaat,
            'Yapılan Saat': p.yapilanSaat,
            'Kalan Saat': kalan,
            'Tutar (₺)': p.tutar || 0,
            'Ödenen (₺)': ozelPaketOdenen(p),
            'Kalan Ödeme (₺)': ozelPaketEksikTutar(p),
            'Ödeme Tarihi': p.tarih || '',
            Durum: kalan <= 0 ? 'Tamamlandı' : 'Aktif'
          });
        });
      }
    });
    const wsOzel = XLSX.utils.json_to_sheet(ozelRows);
    wsOzel['!cols'] = [
      { wch: 18 },
      { wch: 14 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 14 },
      { wch: 12 }
    ];
    XLSX.utils.book_append_sheet(wb, wsOzel, 'Özel Dersler');

    // İndir
    XLSX.writeFile(wb, `dans-studio-${tarihStr}.xlsx`);
  } catch (e) {
    alert('Excel oluşturulurken hata: ' + e.message);
  } finally {
    try {
      if (typeof _xj === 'function') XLSX.utils.json_to_sheet = _xj;
      if (typeof _xb === 'function') XLSX.utils.book_append_sheet = _xb;
    } catch (e) {}
    if (btn) {
      btn.innerHTML = '<span>📥</span> Excel İndir (.xlsx)';
      btn.disabled = false;
    }
  }
}
