/* İşlem kaydı sözlüğü: her alanın ekrandaki adı ve yazılış biçimi. YENİ VERİTABANI ALANI buraya eklenir */
import { S, S_RAW } from '../cekirdek/durum.js';
import { L3, LC } from '../dil/ceviri.js';
import { formatDate } from '../cekirdek/tarih.js';
import { studyoAd } from '../sube/studyo-verisi.js';

/* ── 3) Kaydı insan diline çevir ── */
/** @param {string} k */
export const ikHam = k => S_RAW[k] || S[k] || [];
/** @param {string} id */
export const ikOg = id => {
  const o = id && ikHam('ogrenciler').find(x => x.id === id);
  return o
    ? (o.ad + ' ' + (o.soyad || '')).trim()
    : id
      ? L3('Silinmiş öğrenci', 'Deleted student', 'Удалённый ученик')
      : '';
};
/** @param {string} id */
export const ikSi = id =>
  (ikHam('siniflar').find((/** @type {Sinif} */ x) => x.id === String(id).split('~')[0]) || {}).ad ||
  L3('Silinmiş sınıf', 'Deleted class', 'Удалённая группа');
/** @param {string} id */
export const ikEg = id => (ikHam('egitmenler').find((/** @type {Egitmen} */ x) => x.id === id) || {}).ad || '—';
export const ikTl = (/** @type {number | undefined} */ v) => (Number(v) || 0).toLocaleString(LC()) + ' ₺',
  ikTar = (/** @type {string} */ v) =>
    /^\d{4}-\d\d-\d\d/.test(v) ? formatDate(String(v).slice(0, 10)) + ' ' + String(v).slice(0, 4) : String(v),
  ikEvet = (/** @type {boolean} */ v) => (v ? L3('Evet', 'Yes', 'Да') : L3('Hayır', 'No', 'Нет')),
  ikSaat = (/** @type {number} */ v) => String(Math.round((Number(v) || 0) * 10) / 10).replace('.', ',');
/** @param {string} v */
export const ikYon = v =>
  ({
    nakit: L3('Nakit', 'Cash', 'Наличные'),
    kart: L3('Kart', 'Card', 'Карта'),
    havale: L3('Havale', 'Bank transfer', 'Перевод')
  })[v] || v;
/** @param {string} v */
const ikDonem = v =>
  /^d\d+$/.test(v) ? L3('Sınıf dönemi', 'Class period', 'Период группы') + ' ' + (+v.slice(1) + 1) : v;
export const IK_ALAN = {
  ad: ['Ad', 'Name', 'Имя'],
  soyad: ['Soyad', 'Surname', 'Фамилия'],
  tel: ['Telefon', 'Phone', 'Телефон'],
  not: ['Not', 'Note', 'Заметка'],
  cinsiyet: [
    'Cinsiyet',
    'Gender',
    'Пол',
    (/** @type {string} */ v) => ({ k: L3('Kadın', 'Female', 'Жен.'), e: L3('Erkek', 'Male', 'Муж.') })[v] || v
  ],
  asistan: ['Asistan', 'Assistant', 'Ассистент', ikEvet],
  sadeceOzelDers: ['Sadece özel ders', 'Private lessons only', 'Только частные уроки', ikEvet],
  okulOgrencisi: [
    'Üye türü',
    'Member type',
    'Тип участника',
    (/** @type {unknown} */ v) => (v ? L3('Öğrenci', 'Student', 'Учащийся') : L3('Standart Üye', 'Standard', 'Обычный'))
  ],
  durum: [
    'Durum',
    'Status',
    'Статус',
    (/** @type {unknown} */ v) =>
      ({
        aktif: L3('Aktif', 'Active', 'Активен'),
        pasif: L3('Pasif', 'Inactive', 'Неактивен'),
        beklemede: L3('Bekliyor', 'Pending', 'Ожидает'),
        onaylandi: L3('Onaylandı', 'Approved', 'Одобрено'),
        reddedildi: L3('Reddedildi', 'Rejected', 'Отклонено')
      })[v] || v
  ],
  tutar: ['Tutar', 'Amount', 'Сумма', ikTl],
  tarih: ['Tarih', 'Date', 'Дата', ikTar],
  yontem: ['Yöntem', 'Method', 'Способ', ikYon],
  aylar: ['Dönem', 'Period', 'Период', ikDonem],
  odTip: [
    'Ödeme türü',
    'Payment type',
    'Тип платежа',
    (/** @type {string} */ v) =>
      v === 'tekders' ? L3('Tek ders', 'Single lesson', 'Разовый урок') : L3('Paket', 'Package', 'Пакет')
  ],
  hediye: ['Hediye', 'Gift', 'Подарок', ikEvet],
  hastalik: ['Hastalık', 'Sick', 'Болезнь', ikEvet],
  dersSayisiOzel: ['Ders adedi', 'Lessons', 'Кол-во уроков'],
  ogrenciId: ['Öğrenci', 'Student', 'Ученик', (/** @type {string} */ v) => ikOg(v)],
  sinifId: ['Sınıf', 'Class', 'Группа', (/** @type {string} */ v) => ikSi(v)],
  toplamSaat: ['Toplam saat', 'Total hours', 'Всего часов', ikSaat],
  yapilanSaat: ['Yapılan saat', 'Hours used', 'Проведено часов', ikSaat],
  egitmenIds: ['Eğitmen', 'Instructor', 'Преподаватель', (/** @type {string} */ v) => ikEg(v)],
  egitmenId: ['Eğitmen', 'Instructor', 'Преподаватель', (/** @type {string} */ v) => ikEg(v)],
  egitmen2Id: ['İkinci eğitmen', '2nd instructor', 'Второй преподаватель', (/** @type {string} */ v) => ikEg(v)],
  asistanPct: ['Pay oranı', 'Share rate', 'Доля', (/** @type {number} */ v) => '%' + v],
  asistan2Pct: ['İkinci pay oranı', '2nd share rate', 'Вторая доля', (/** @type {number} */ v) => '%' + v],
  ozelPayPct: ['Özel ders payı', 'Private lesson share', 'Доля за частные', (/** @type {number} */ v) => '%' + v],
  basEgitmen: ['Baş eğitmen', 'Head instructor', 'Главный преподаватель', ikEvet],
  gun: ['Gün', 'Day', 'День'],
  saat: ['Saat', 'Time', 'Время'],
  sure: ['Süre (saat)', 'Duration (hours)', 'Длительность (ч)', ikSaat],
  studyo: ['Stüdyo', 'Studio', 'Студия', (/** @type {number} */ v) => studyoAd(v)],
  paket: ['Paket ücreti', 'Package price', 'Цена пакета', ikTl],
  tekders: ['Tek ders ücreti', 'Single lesson price', 'Цена урока', ikTl],
  seviye: ['Seviye', 'Level', 'Уровень'],
  dansTuru: ['Dans türü', 'Dance style', 'Стиль танца'],
  donemBaslangic: ['Dönem başlangıcı', 'Period start', 'Начало периода', ikTar],
  acilisTarihi: ['Açılış tarihi', 'Opening date', 'Дата открытия', ikTar],
  kapanisTarihi: ['Kapanış tarihi', 'Closing date', 'Дата закрытия', ikTar],
  donemGunKayma: ['Yeni gündeki ilk ders', 'First lesson on new day', 'Первый урок в новый день', ikTar],
  iptalTarihleri: ['İptal / tatil günü', 'Cancelled / holiday', 'Отмена / выходной', ikTar],
  manuelHak: ['Manuel ders', 'Manual lessons', 'Ручные уроки'],
  tip: [
    'Kayıt türü',
    'Enrolment type',
    'Тип записи',
    (/** @type {unknown} */ v) =>
      v === 'paket'
        ? L3('Paket', 'Package', 'Пакет')
        : v === 'grup'
          ? L3('Grup', 'Group', 'Группа')
          : L3('Tek ders', 'Single lesson', 'Разовый урок')
  ],
  ekGiderler: ['Ek gider', 'Other expense', 'Прочий расход'],
  ekGelirler: ['Ek gelir', 'Other income', 'Прочий доход'],
  grupKiraGecmisi: ['Grup dersleri kirası', 'Group class rent', 'Аренда групп'],
  pratikKiraGecmisi: ['Cumartesi pratik kirası', 'Saturday practice rent', 'Аренда субботней практики'],
  ozelKiraGecmisi: ['Özel ders kirası', 'Private lesson rent', 'Аренда частных уроков'],
  kira: ['Özel ders kirası (eski alan)', 'Private lesson rent (old field)', 'Аренда частных (старое поле)', ikTl],
  basEgitmenPayPct: [
    'Baş eğitmen payı',
    'Head instructor share',
    'Доля главного преподавателя',
    (/** @type {number} */ v) => '%' + v
  ],
  pratikIptalTarihleri: ['Pratik yapılmayan gün', 'No-practice day', 'День без практики', ikTar],
  pratikIptalAciklamalari: ['Pratik açıklaması', 'Practice note', 'Примечание к практике'],
  kullanici: ['Kullanıcı adı', 'Username', 'Имя пользователя'],
  email: ['E-posta', 'Email', 'Эл. почта'],
  kapali: [
    'Erişim',
    'Access',
    'Доступ',
    (/** @type {boolean} */ v) => (v ? L3('Kapalı', 'Closed', 'Закрыт') : L3('Açık', 'Open', 'Открыт'))
  ],
  islemKayit: [
    'İşlem Kayıtları',
    'Activity Log',
    'Журнал действий',
    (/** @type {boolean} */ v) => (v ? L3('Görebilir', 'Can view', 'Видит') : L3('Göremez', 'Cannot view', 'Не видит'))
  ],
  aktif: [
    'Hesap',
    'Account',
    'Аккаунт',
    (/** @type {unknown} */ v) => (v ? L3('Açık', 'Open', 'Открыт') : L3('Kapalı', 'Closed', 'Закрыт'))
  ],
  playlistId: ['Oynatma listesi', 'Playlist', 'Плейлист']
};
export const IK_SESSIZ = [
  'bazSaat',
  'saatGecmis',
  'paketTipi',
  'zincirDevam',
  'zincirBas',
  'sinir4',
  'manuelKural',
  'manuelHavuz',
  'olusturma',
  'dersDusum',
  'dersBas',
  'subeId',
  'subeIds',
  'gunGecmisi',
  'kayitTarihi',
  'pasifTarih',
  'kaynak',
  'dusuldu',
  'dusumler',
  'fazla',
  'migrasyonTamamlandi',
  'migrasyonHedefId',
  'kayitBasvuruId',
  'guncelleyen',
  'zaman',
  'ekleyen',
  'odemeler',
  'kayitlar',
  'telafiler',
  'iptalGiris',
  'iade',
  'gecici',
  'sonGiris',
  'egOdemeler',
  'egOdemeTutarlari',
  'gizli',
  'yazma'
];
export const ikYetkiAd = k => {
  const m = {
    ogrenci: ['Öğrenci', 'Students', 'Ученики'],
    sinif: ['Sınıf', 'Classes', 'Группы'],
    odeme: ['Ödeme', 'Payments', 'Платежи'],
    yoklama: ['Yoklama', 'Attendance', 'Посещаемость'],
    ozel: ['Özel Ders', 'Private', 'Частные'],
    video: ['Ders Videoları', 'Videos', 'Видео'],
    videolar: ['Ders Videoları', 'Videos', 'Видео'],
    ayar: ['Ayarlar', 'Settings', 'Настройки'],
    takvim: ['Takvim', 'Calendar', 'Календарь'],
    devamsiz: ['Devamsız', 'Absentees', 'Пропуски'],
    wasablon: ['WhatsApp Şablonları', 'WhatsApp Templates', 'Шаблоны WhatsApp'],
    yarisma: ['Yarışma', 'Competition', 'Конкурс'],
    tema: ['Tema', 'Theme', 'Тема'],
    guvenlik: ['Güvenlik', 'Security', 'Безопасность'],
    yedek: ['Yedekleme', 'Backup', 'Копии'],
    excel: ['Excel', 'Excel', 'Excel'],
    pwa: ['Uygulamayı Yükle', 'Install App', 'Установка'],
    veri: ['Veri Yönetimi', 'Data Management', 'Данные'],
    kayitformu: ['Kayıt Formu', 'Sign-Up Form', 'Форма записи'],
    ogrmesaj: ['Öğrenci Mesajları', 'Student Messages', 'Сообщения'],
    gelirgider: ['Raporlar ve Yönetim', 'Reports & Management', 'Отчёты и управление'],
    birlestir: ['Birleştirme', 'Merge', 'Объединение'],
    rp_aylik: ['Aylık Gelir', 'Monthly Income', 'Доход за месяц'],
    rp_gider: ['Gider Raporu', 'Expense Report', 'Расходы'],
    rp_sinif: ['Sınıf Detayları', 'Class Details', 'Детали групп'],
    rp_trend: ['Gelir Trendi', 'Income Trend', 'Динамика'],
    rp_tutma: ['Tutma Oranı', 'Retention', 'Удержание'],
    rp_doluluk: ['Haftalık Doluluk', 'Occupancy', 'Загрузка'],
    rp_dans: ['Dans Türü Geliri', 'Income by Style', 'Доход по стилям'],
    rp_pasif: ['Pasif Öğrenciler', 'Inactive Students', 'Неактивные'],
    rp_telek: ['Numarası Eksik', 'Missing Numbers', 'Без номера']
  }[k];
  return m ? L3(...m) : k;
};
/** @param {string} k */
export const ikOnayAd = k => {
  const m = {
    odeme_duzenle: ['Ödeme düzenleme (grup)', 'Payment edit (group)', 'Изменение платежа (группа)'],
    odeme_sil: ['Ödeme iptali (grup)', 'Payment cancellation (group)', 'Отмена платежа (группа)'],
    ozel_odeme_duzenle: ['Özel ders ödemesi düzenleme', 'Private payment edit', 'Изменение платежа (частные)'],
    ozel_odeme_sil: ['Özel ders ödemesi iptali', 'Private payment cancellation', 'Отмена платежа (частные)'],
    ozel_paket_sil: ['Özel ders paketi iptali', 'Private package cancellation', 'Отмена пакета'],
    ogrenci_pasif: ['Pasife alma', 'Making inactive', 'Деактивация'],
    sinif_cikar: ['Sınıftan çıkarma', 'Removing from class', 'Удаление из группы'],
    ogrenci_tasi: ['Öğrenci taşıma', 'Moving a student', 'Перевод ученика'],
    sinif_duzenle: ['Sınıf düzenleme', 'Class edit', 'Изменение группы'],
    sinif_kapat: ['Sınıf kapatma / açma', 'Closing / reopening class', 'Закрытие / открытие группы'],
    gider_ayar: ['Kira / gider', 'Rent / expenses', 'Аренда / расходы'],
    egitmen_duzenle: ['Eğitmen düzenleme', 'Instructor edit', 'Изменение преподавателя'],
    sube_ayar: ['Şube ayarları', 'Branch settings', 'Филиалы'],
    studyo_ayar: ['Stüdyo ayarları', 'Studio settings', 'Студии'],
    ozel_studyo_ayar: ['Özel stüdyo ayarları', 'Private studio settings', 'Частные студии'],
    dans_ayar: ['Dans türü ayarları', 'Dance style settings', 'Стили танца']
  }[k];
  return m ? L3(...m) : k;
};
