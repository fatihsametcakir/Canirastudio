/* İşlem kaydı: bir kaydın başlığını, rengini ve satırlarını kurar (hangi işlem yapıldı). YENİ KOLEKSİYON buraya eklenir */
import { IK_ALAN, ikEg, ikOg, ikOnayAd, ikSaat, ikSi, ikTar, ikTl, ikYetkiAd, ikYon } from './islem-kaydi-alanlari.js';
import { ikAktifBas, ikAktifSat, ikAyr, ikDonmaSat, ikPasifSat, ikVar } from './islem-kaydi-ayrintisi.js';
import { L3 } from '../dil/ceviri.js';
import { ikIc, ikSatirlar } from './islem-kaydi-farki.js';
import { ikFark } from './islem-kaydi-karsilastirma.js';

export function ikAnlat(l) {
  const r = [],
    yok = {},
    ekle = (
      /** @type {string} */ is,
      o,
      /** @type {{ ad?: string, hap?: string[], renk?: string, sat?: (string[])[] }} */ x
    ) => r.push({ is, ad: '', hap: [], sat: [], ...x, o });
  l.forEach(o => {
    const e = o.t === 'e',
      s = o.t === 's',
      b = o.b || {},
      og = o.og ? ikOg(o.og) : '',
      sd = ikVar(o, 'durum');
    switch (o.c) {
      case '_olay':
        ekle(
          {
            giris: L3('Giriş Yapıldı', 'Signed In', 'Выполнен вход'),
            sifre: L3('Şifre Değiştirildi', 'Password Changed', 'Пароль изменён'),
            yedek_indir: L3('Yedek İndirildi', 'Backup Downloaded', 'Копия скачана'),
            yedek_yukle: L3('Yedekten Geri Yüklendi', 'Restored From Backup', 'Восстановлено из копии'),
            excel: L3("Excel'e Aktarıldı", 'Exported to Excel', 'Экспорт в Excel')
          }[o.id] || o.id,
          o,
          {
            sat: b.tarih ? [[L3('Yedek tarihi', 'Backup date', 'Дата копии'), '', ikTar(b.tarih)]] : [],
            renk: o.id === 'yedek_yukle' ? 'var(--accent)' : ''
          }
        );
        return;
      case 'ogrenciler': {
        // Dondururken seçilen üye türü 'Donduruldu' kartında yazar, ayrı satır olmaz
        if (
          o.t === 'd' &&
          o.a.every((/** @type {(boolean | string | null)[]} */ x) => x[0] === 'okulOgrencisi') &&
          l.some(
            (
              /** @type {{ a: any, b: { ad: string, saat: string }, c: string, d: any, id: string, si: string, t: string, z: number }} */ q
            ) => q.c === 'siniflar' && (q.d || []).some(y => y[0] === o.id && y[1].olay === 'dondur')
          )
        )
          return;
        const pd = sd && sd[2] === 'pasif' && !e && !s ? ikAyr(o, o.id, ['pasif']) : null,
          ak = sd && sd[2] === 'aktif' && !e && !s ? ikAyr(o, o.id, ['aktif']) : null;
        ekle(
          e
            ? L3('Öğrenci Eklendi', 'Student Added', 'Ученик добавлен')
            : s
              ? L3('Öğrenci Silindi', 'Student Deleted', 'Ученик удалён')
              : sd
                ? sd[2] === 'pasif'
                  ? pd && pd.iade > 0
                    ? L3('İadeli Pasife Alındı', 'Made Inactive With Refund', 'Стал неактивным, с возвратом')
                    : pd && (pd.hak || []).some((/** @type {number} */ x) => x[1] > 0)
                      ? L3('İadesiz Pasife Alındı', 'Made Inactive, No Refund', 'Стал неактивным, без возврата')
                      : L3('Pasife Alındı', 'Made Inactive', 'Стал неактивным')
                  : ikAktifBas(ak)
                : L3('Öğrenci Bilgisi Değişti', 'Student Details Changed', 'Данные ученика изменены'),
          o,
          {
            ad: s ? b.ad || '' : og,
            sat: e || s ? [] : (pd ? ikPasifSat(pd) : ikAktifSat(ak)).concat(ikSatirlar(o, ['durum'])),
            renk: s || (sd && sd[2] === 'pasif') ? 'var(--accent)' : ''
          }
        );
        return;
      }
      case 'siniflar': {
        const kay = ikVar(o, 'kayitlar'),
          tel = ikVar(o, 'telafiler'),
          ip = ikVar(o, 'iptalTarihleri'),
          si = b.ad || ikSi(o.si);
        if (kay && kay[3] && !e && !s)
          kay[3].forEach(([x, y]) => {
            const v = y || x,
              f = x && y ? ikFark('kayit', '', x, y) : null;
            if (x && y && !f) return;
            // Başlangıcı ileri tarihli dondurmada 'donduruldu' değişmez, yalnız tarihler yazılır
            const dBas = f && ikVar(f, 'donmaBas'),
              dy = f && (ikVar(f, 'donduruldu') || dBas) ? ikAyr(o, v.ogrenciId, ['dondur', 'coz']) : null,
              dh = f && ikVar(f, 'donduruldu'),
              dn = dh && !!dh[1] !== !!dh[2] ? dh : null, // boş → false gerçek çözülme değildir
              plan = !dn && dBas ? (dBas[2] ? 'var' : 'iptal') : '',
              tp = f && ikVar(f, 'tip'),
              sat = f
                ? ikSatirlar(f, [
                    'hak',
                    'basTarih',
                    'bitisTarih',
                    'donduruldu',
                    'donmaBas',
                    'donmaSon',
                    'manuelGecmis',
                    'paketeGecis',
                    'id'
                  ])
                : [];
            ekle(
              !x
                ? L3('Sınıfa Eklendi', 'Added to Class', 'Добавлен в группу')
                : !y
                  ? L3('Sınıftan Çıkarıldı', 'Removed From Class', 'Убран из группы')
                  : plan
                    ? plan === 'var'
                      ? L3('Dondurma Planlandı', 'Freeze Planned', 'Заморозка запланирована')
                      : L3('Planlı Dondurma İptal Edildi', 'Planned Freeze Cancelled', 'План заморозки отменён')
                    : dn
                      ? dn[2]
                        ? L3('Donduruldu', 'Frozen', 'Заморожен')
                        : dy && dy.oto
                          ? L3('Süresi Doldu, Çözüldü', 'Time Was Up, Unfrozen', 'Срок истёк, разморожен')
                          : L3('Çözüldü', 'Unfrozen', 'Разморожен')
                      : tp
                        ? L3('Kayıt Türü Değişti', 'Enrolment Type Changed', 'Тип записи изменён')
                        : L3('Sınıf Kaydı Değişti', 'Enrolment Changed', 'Запись изменена'),
              o,
              {
                ad: ikOg(v.ogrenciId),
                hap: [si],
                sat:
                  (dn && dn[2]) || plan === 'var'
                    ? ikDonmaSat(y.donmaBas, y.donmaSon, dy).concat(sat)
                    : dn || plan
                      ? ikDonmaSat(x.donmaBas, x.donmaSon, null).concat(sat)
                      : sat,
                renk: !y ? 'var(--accent)' : (dn && dn[2]) || plan === 'var' ? 'var(--cyan)' : ''
              }
            );
          });
        if (tel && tel[3])
          tel[3].forEach(([x, y]) => {
            const v = y || x;
            ekle(
              y
                ? L3('Telafi Dersi Girildi', 'Make-Up Lesson Set', 'Отработка назначена')
                : L3('Telafi Dersi Kaldırıldı', 'Make-Up Lesson Removed', 'Отработка удалена'),
              o,
              { ad: si, hap: [ikTar(v.tarih), v.saat || ''].filter(Boolean), renk: y ? '' : 'var(--accent)' }
            );
          });
        if (ip && ip[3])
          ip[3].forEach(([x, y]) =>
            ekle(
              y
                ? L3('Ders İptal / Tatil', 'Lesson Cancelled / Holiday', 'Отмена / выходной')
                : L3('Ders İptali Kaldırıldı', 'Cancellation Removed', 'Отмена снята'),
              o,
              { ad: si, hap: [ikTar(y || x)], renk: y ? 'var(--accent)' : '' }
            )
          );
        const sat = ikSatirlar(o, ['kayitlar', 'telafiler', 'iptalTarihleri', 'durum']);
        if (e || s || sd || sat.length)
          ekle(
            e
              ? L3('Sınıf Açıldı', 'Class Created', 'Группа создана')
              : s
                ? L3('Sınıf Silindi', 'Class Deleted', 'Группа удалена')
                : sd
                  ? sd[2] === 'pasif'
                    ? L3('Sınıf Kapatıldı', 'Class Closed', 'Группа закрыта')
                    : L3('Sınıf Yeniden Açıldı', 'Class Reopened', 'Группа снова открыта')
                  : L3('Sınıf Düzenlendi', 'Class Edited', 'Группа изменена'),
            o,
            {
              ad: si,
              sat: s ? [] : sat.filter(x => !e || x[0] !== L3(...IK_ALAN.ad)),
              renk: s || (sd && sd[2] === 'pasif') ? 'var(--accent)' : ''
            }
          );
        return;
      }
      case 'tatiller':
        ekle(
          e
            ? L3('Tatil Eklendi', 'Holiday Added', 'Выходной добавлен')
            : s
              ? L3('Tatil Silindi', 'Holiday Removed', 'Выходной удалён')
              : L3('Tatil Değişti', 'Holiday Changed', 'Выходной изменён'),
          o,
          { ad: b.ad || '', hap: b.tarih ? [ikTar(b.tarih)] : [], renk: s ? 'var(--accent)' : '' }
        );
        return;
      case 'odemeler': {
        const ia = ikVar(o, 'iade'),
          dd = ikVar(o, 'dersDusum');
        ekle(
          e
            ? b.hediye
              ? L3('Hediye Ders Girildi', 'Gift Lessons Added', 'Подарочные уроки внесены')
              : L3('Grup Dersi Ödemesi Alındı', 'Group Payment Received', 'Платёж за группу получен')
            : s
              ? L3('Ödeme İptal Edildi', 'Payment Cancelled', 'Платёж отменён')
              : dd
                ? L3('Ders Düşüldü', 'Lessons Removed', 'Уроки списаны')
                : ia
                  ? L3('İade Yapıldı', 'Refund Made', 'Сделан возврат')
                  : L3('Ödeme Düzenlendi', 'Payment Edited', 'Платёж изменён'),
          o,
          {
            ad: og,
            hap: [o.si ? ikSi(o.si) : '', L3('Grup Dersi', 'Group', 'Группа')].filter(Boolean),
            sat: ikSatirlar(o, ['ogrenciId', 'sinifId', 'tip']).filter(
              x => !(e && x[0] === L3(...IK_ALAN.hediye).toString())
            ),
            renk: s ? 'var(--accent)' : e ? 'var(--green)' : ''
          }
        );
        return;
      }
      case 'ozelPaketler': {
        const od = ikVar(o, 'odemeler'),
          ph = [L3('Özel Ders', 'Private', 'Частный')],
          tk = x => [ikTl(x.tutar), x.tarih ? ikTar(x.tarih) : '', ikYon(x.yontem)].filter(Boolean).join(' · ');
        const sat = ikSatirlar(o, ['ogrenciId', 'aktif', e ? 'yapilanSaat' : '', ...(od && !e ? ['tarih'] : [])]);
        if (e || s || sat.length)
          ekle(
            e
              ? L3('Özel Ders Paketi Alındı', 'Private Package Sold', 'Частный пакет оформлен')
              : s
                ? L3('Paket İptal Edildi', 'Package Cancelled', 'Пакет отменён')
                : o.a.every(x => ['yapilanSaat', 'aktif', 'bazSaat'].includes(x[0]))
                  ? L3('Paket Saati Değişti', 'Package Hours Changed', 'Часы пакета изменены')
                  : L3('Paket Düzenlendi', 'Package Edited', 'Пакет изменён'),
            o,
            {
              ad: og,
              hap: ph,
              sat: sat.concat(
                e && od && od[3]
                  ? od[3].map((/** @type {string} */ x) => [L3('Alınan ödeme', 'Paid', 'Оплачено'), '', tk(x[1])])
                  : []
              ),
              renk: s ? 'var(--accent)' : e ? 'var(--green)' : ''
            }
          );
        if (od && od[3] && !e && !s)
          od[3].forEach(([x, y]) =>
            ekle(
              !x
                ? L3('Özel Ders Taksiti Alındı', 'Private Payment Received', 'Платёж за частные получен')
                : !y
                  ? L3('Taksit İptal Edildi', 'Instalment Cancelled', 'Платёж отменён')
                  : L3('Taksit Düzenlendi', 'Instalment Edited', 'Платёж изменён'),
              o,
              {
                ad: og,
                hap: ph,
                sat: x && y ? ikIc('odemeler', '', x, y) : [['', x ? tk(x) : '', y ? tk(y) : '']],
                renk: !y ? 'var(--accent)' : !x ? 'var(--green)' : ''
              }
            )
          );
        return;
      }
      case 'ozelSeanslar': {
        const du = ikVar(o, 'dusuldu');
        ekle(
          e
            ? L3('Özel Ders Planlandı', 'Private Lesson Planned', 'Урок запланирован')
            : s
              ? L3('Özel Ders Silindi', 'Private Lesson Deleted', 'Урок удалён')
              : du && du[2]
                ? L3('Paketten Düşüldü', 'Deducted From Package', 'Списано с пакета')
                : L3('Özel Ders Değişti', 'Private Lesson Changed', 'Урок изменён'),
          o,
          {
            ad: og || (o.a.length ? '' : '—'),
            hap: [
              b.tarih ? ikTar(b.tarih) : '',
              b.saat || '',
              b.sure ? ikSaat(b.sure) + ' ' + L3('Saat', 'Hours', 'ч') : ''
            ].filter(Boolean),
            sat: ikSatirlar(o, e || s ? ['tarih', 'saat', 'sure', 'ogrenciId', 'paketId'] : ['ogrenciId', 'paketId']),
            renk: s ? 'var(--accent)' : ''
          }
        );
        return;
      }
      case 'yoklamalar': {
        const a = (yok[o.si + b.tarih] = yok[o.si + b.tarih] || { o, g: [], c: [] });
        (s ? a.c : a.g).push(og);
        return;
      }
      case 'egitmenler':
        ekle(
          e
            ? L3('Eğitmen Eklendi', 'Instructor Added', 'Преподаватель добавлен')
            : s
              ? L3('Eğitmen Silindi', 'Instructor Deleted', 'Преподаватель удалён')
              : sd
                ? sd[2] === 'pasif'
                  ? L3('Eğitmen Pasife Alındı', 'Instructor Made Inactive', 'Преподаватель деактивирован')
                  : L3('Eğitmen Aktife Alındı', 'Instructor Made Active', 'Преподаватель активирован')
                : L3('Eğitmen Düzenlendi', 'Instructor Edited', 'Преподаватель изменён'),
          o,
          {
            ad: b.ad || ikEg(o.id),
            sat: s ? [] : ikSatirlar(o, e ? ['ad', 'durum'] : ['durum']),
            renk: s ? 'var(--accent)' : ''
          }
        );
        return;
      case 'yoneticiler': {
        const g = ikVar(o, 'gizli'),
          y = ikVar(o, 'yazma'),
          li = (f, /** @type {number} */ i) =>
            ((f && f[3]) || [])
              .map((/** @type {number} */ x) => x[i])
              .filter(Boolean)
              .map(ikYetkiAd)
              .join(', '),
          sat = ikSatirlar(o, e || s ? ['email', 'ad'] : []);
        [
          [li(g, 0), L3('Menü açıldı', 'Menu opened', 'Меню открыто')],
          [li(g, 1), L3('Menü kapatıldı', 'Menu closed', 'Меню закрыто')],
          [li(y, 1), L3('Yazma yetkisi verildi', 'Write access given', 'Право записи дано')],
          [li(y, 0), L3('Yazma yetkisi alındı', 'Write access removed', 'Право записи снято')]
        ].forEach(([v, a]) => v && sat.push([a, '', v]));
        ekle(
          e
            ? L3('Kullanıcı Eklendi', 'User Added', 'Пользователь добавлен')
            : s
              ? L3('Kullanıcı Kaldırıldı', 'User Removed', 'Пользователь удалён')
              : ikVar(o, 'kapali')
                ? L3('Erişim Değişti', 'Access Changed', 'Доступ изменён')
                : L3('Yetki Değişti', 'Permissions Changed', 'Права изменены'),
          o,
          { ad: b.ad || '', sat }
        );
        return;
      }
      case 'ogrenci_hesaplar':
      case 'egitmen_hesaplar':
        ekle(
          s
            ? L3('Şifre Sıfırlandı', 'Password Reset', 'Пароль сброшен')
            : L3('Geçici Şifre Verildi', 'Temporary Password Set', 'Выдан временный пароль'),
          o,
          { ad: o.c === 'ogrenci_hesaplar' ? ikOg(o.id) : ikEg(o.id) }
        );
        return;
      case 'asistan_hesaplar':
        ekle(
          e
            ? L3('Asistan Eklendi', 'Assistant Added', 'Ассистент добавлен')
            : s
              ? L3('Asistan Silindi', 'Assistant Deleted', 'Ассистент удалён')
              : ikVar(o, 'hash')
                ? L3('Asistana Şifre Verildi', 'Assistant Password Set', 'Ассистенту задан пароль')
                : L3('Asistan Hesabı Değişti', 'Assistant Account Changed', 'Аккаунт ассистента изменён'),
          o,
          { ad: b.ad || '', sat: s ? [] : ikSatirlar(o, e ? ['ad'] : []) }
        );
        return;
      case 'ogrenciGecmisi':
      case 'sinifGecmisi':
        ekle(L3('Geçmiş Satırı Silindi', 'History Entry Deleted', 'Запись истории удалена'), o, {
          ad: o.og ? og : o.si ? ikSi(o.si) : '',
          renk: 'var(--accent)'
        });
        return;
      case 'kayit_linkleri':
        ekle(
          s
            ? L3('Kayıt Bağlantısı Silindi', 'Sign-Up Link Deleted', 'Ссылка удалена')
            : L3('Kayıt Bağlantısı Oluşturuldu', 'Sign-Up Link Created', 'Ссылка создана'),
          o,
          {}
        );
        return;
      case 'kayit_basvurulari':
        ekle(
          s
            ? L3('Başvuru Silindi', 'Application Deleted', 'Заявка удалена')
            : sd && sd[2] === 'reddedildi'
              ? L3('Başvuru Reddedildi', 'Application Rejected', 'Заявка отклонена')
              : L3('Başvuru Onaylandı', 'Application Approved', 'Заявка одобрена'),
          o,
          { ad: og, renk: s ? 'var(--accent)' : '' }
        );
        return;
      case 'ogrenci_notlar':
        ekle(L3('Öğrenci Mesajı Silindi', 'Student Message Deleted', 'Сообщение удалено'), o, {
          ad: og,
          hap: b.tarih ? [ikTar(b.tarih)] : [],
          renk: 'var(--accent)'
        });
        return;
      case 'videoSiniflar':
        ekle(
          e
            ? L3('Ders Videosu Eklendi', 'Lesson Video Added', 'Видео добавлено')
            : s
              ? L3('Ders Videosu Silindi', 'Lesson Video Deleted', 'Видео удалено')
              : L3('Ders Videosu Düzenlendi', 'Lesson Video Edited', 'Видео изменено'),
          o,
          { ad: b.ad || '', sat: e || s ? [] : ikSatirlar(o) }
        );
        return;
      case 'ayarlar': {
        const eo = ikVar(o, 'egOdemeler'),
          et = ikVar(o, 'egOdemeTutarlari');
        if (eo && eo[3])
          eo[3].forEach(([x, y, k]) => {
            const [si, i, eg] = String(k).split('|'),
              tu = ((et && et[3]) || []).find((/** @type {(number | string | null)[]} */ z) => z[2] === k);
            ekle(
              y
                ? L3('Eğitmen Ödemesi Yapıldı', 'Instructor Paid', 'Выплата преподавателю')
                : L3('Ödendi İşareti Kaldırıldı', 'Paid Mark Removed', 'Отметка выплаты снята'),
              o,
              {
                ad: ikEg(eg),
                hap: [ikSi(si), +i + 1 + '. ' + L3('Dönem', 'Period', 'Период')],
                sat: tu ? [[L3(...IK_ALAN.tutar), '', ikTl(y ? tu[1] : tu[0])]] : [],
                renk: y ? 'var(--green)' : 'var(--accent)'
              }
            );
          });
        else if (et && et[3])
          et[3].forEach(([x, y, k]) => {
            const [si, i, eg] = String(k).split('|');
            ekle(L3('Eğitmen Tutarı Güncellendi', 'Instructor Amount Updated', 'Сумма обновлена'), o, {
              ad: ikEg(eg),
              hap: [ikSi(si), +i + 1 + '. ' + L3('Dönem', 'Period', 'Период')],
              sat: [[L3(...IK_ALAN.tutar), x ? ikTl(x) : '', ikTl(y)]]
            });
          });
        const kp = o.id === 'onayAyarlari' && ikVar(o, 'kapali'),
          sat = kp
            ? (kp[3] || []).map(([, y, k]) => [
                ikOnayAd(k),
                '',
                y
                  ? L3('Onay kapatıldı', 'Approval off', 'Без подтверждения')
                  : L3('Onay açıldı', 'Approval on', 'С подтверждением')
              ])
            : ikSatirlar(o);
        if (sat.length)
          ekle(
            /^giderAyarlari/.test(o.id)
              ? L3('Kira / Gider Değişti', 'Rent / Expense Changed', 'Аренда / расход изменены')
              : {
                  subeler: L3('Şube / Stüdyo Değişti', 'Branch / Studio Changed', 'Филиал / студия изменены'),
                  ozelStudyolar: L3('Özel Ders Stüdyosu Değişti', 'Private Studio Changed', 'Студия частных изменена'),
                  danslar: L3('Dans Türü Değişti', 'Dance Style Changed', 'Стиль танца изменён'),
                  waSablon: L3('WhatsApp Şablonu Değişti', 'WhatsApp Template Changed', 'Шаблон WhatsApp изменён'),
                  kayitFormu: L3('Kayıt Formu Metni Değişti', 'Sign-Up Form Text Changed', 'Текст формы изменён'),
                  onayAyarlari: L3('Onay Ayarı Değişti', 'Approval Setting Changed', 'Настройка подтверждений'),
                  sahipProfil: L3('Ad Değişti', 'Name Changed', 'Имя изменено')
                }[o.id] || L3('Ayar Değişti', 'Setting Changed', 'Настройка изменена'),
            o,
            { sat: sat.map((/** @type {string[]} */ x) => (x[0] === 'liste' ? ['', x[1], x[2]] : x)) }
          );
        return;
      }
    }
    ekle(L3('Kayıt Değişti', 'Record Changed', 'Запись изменена'), o, { ad: b.ad || og, sat: ikSatirlar(o) });
  });
  Object.values(yok).forEach(({ o, g, c }) =>
    ekle(L3('Yoklama Kaydedildi', 'Attendance Saved', 'Посещаемость сохранена'), o, {
      ad: ikSi(o.si),
      hap: [ikTar((o.b || {}).tarih || '')],
      sat: [
        g.length ? [L3('Geldi', 'Present', 'Был(а)'), '', g.join(', ')] : null,
        c.length ? [L3('Çıkarıldı', 'Removed', 'Убран(а)'), '', c.join(', ')] : null
      ].filter(Boolean)
    })
  );
  return r;
}
