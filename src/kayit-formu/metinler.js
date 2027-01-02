import { ekraniCiz } from '../cekirdek/cizim.js';
import { db } from '../cekirdek/veritabani.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { girdiAsync, onayAsync } from '../ortak/pencere.js';
import { _kEsc } from '../ortak/metin.js';

// ── KAYIT FORMU (yönetim) ─────────────────────────────
const KAYIT_VARSAYILAN = {
  surum: 1,
  aydinlatma: {
    baslik: 'Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni',
    metin:
      "Veri sorumlusu: Can & Irina Studio (şahıs işletmesi). Adres: Acıbadem, Fatih Sk. Alkan İş Merkezi No:6 Kat:2 Kısım:26, 34718 Kadıköy/İstanbul. E-posta: gayesidaryigit@gmail.com\n\nİşlenen kişisel veriler: Kimlik bilgileri (ad-soyad, doğum tarihi, cinsiyet); iletişim bilgileri (telefon, e-posta, acil durum iletişim bilgisi); öğrenci 18 yaşından küçükse veli/vasi bilgileri; ders, devam ve ödeme kayıtları; dansa engel olabilecek bir sağlık durumu veya sakatlığa ilişkin öğrencinin kendi beyanı; rıza verilmişse fotoğraf ve video kayıtları; bu formun gönderilmesi sırasında IP adresi, cihaz/tarayıcı bilgileri ve gönderim zamanı.\n\nİşleme amaçları: Kayıt işlemlerinin yapılması ve derslerin organize edilmesi; ders, devam ve ödeme takibi; ders duyurularının ve gerekli bilgilendirmelerin iletilmesi; ders güvenliğinin sağlanması; verilen onayların ispatı ve formun güvenliği; yasal yükümlülüklerin yerine getirilmesi.\n\nHukuki sebepler (KVKK m.5/2 ve m.6): Sözleşmenin kurulması veya ifası; hukuki yükümlülüğün yerine getirilmesi; bir hakkın tesisi, kullanılması veya korunması; meşru menfaat (IP adresi ve cihaz bilgisi, onayların ispatı ve güvenlik amacıyla). Sağlık durumuna ilişkin beyan ile fotoğraf/video paylaşımı için ayrıca açık rıza. Ders duyuruları ve ders/ödeme bilgilendirmeleri kayıt ilişkisinin gereğidir; stüdyo reklam veya kampanya amaçlı ileti göndermez.\n\nToplama yöntemi: Veriler bu kayıt formu ile, sözlü veya yazılı beyanla ve ders/ödeme süreçleri sırasında toplanır.\n\nAktarım: Kişisel veriler, yasal yükümlülükler çerçevesinde yetkili kamu kurum ve kuruluşlarına aktarılabilir. Verilerin saklandığı yazılım ve barındırma hizmetleri (Google / Firebase) yurt dışındaki sunucularda yer alabilir; yurt dışına aktarım KVKK m.9'a uygun şekilde ve gerekli önlemler alınarak yapılır. Veriler bunun dışında üçüncü kişilerle paylaşılmaz.\n\nSaklama süreleri: Kimlik, iletişim, ders ve ödeme kayıtları ile IP/cihaz ve onay kayıtları, öğrencilik ilişkisinin sona ermesinden itibaren 5 yıl saklanır; sağlık durumuna ilişkin beyan öğrencilik sona erince silinir; fotoğraf ve video paylaşımları rıza geri alınana kadar tutulur; onaylanmayan veya reddedilen başvurular 1 yıl saklanır. Süresi dolan veriler en geç 6 ayda bir periyodik olarak silinir, yok edilir veya anonim hale getirilir.\n\nHaklarınız: KVKK m.11 uyarınca verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, aktarılan üçüncü kişileri öğrenme, eksik veya yanlış verilerin düzeltilmesini, silinmesini veya yok edilmesini isteme, itiraz etme ve zarar halinde tazminat talep etme haklarına sahipsiniz. Başvurularınızı gayesidaryigit@gmail.com adresine iletebilirsiniz; başvurular en geç 30 gün içinde sonuçlandırılır."
  },
  rizalar: [
    {
      id: 'iletisim',
      baslik: 'İletişim İzni (Açık Rıza)',
      metin:
        'Ders duyuruları dışındaki tanıtım, kampanya ve etkinlik bilgilendirmelerinin telefon/WhatsApp/e-posta ile tarafıma iletilmesine açık rıza veriyorum. Rızamı dilediğim zaman geri alabileceğimi biliyorum.',
      kutu: 'İletişim izni için açık rıza veriyorum.',
      aktif: false
    },
    {
      id: 'gorsel',
      baslik: 'Fotoğraf ve Video Paylaşımına İlişkin Açık Rıza Beyanı',
      metin:
        'Can & Irina Studio tarafından dersler veya stüdyo etkinlikleri sırasında çekilen, öğrencinin fotoğrafını ve/veya görüntüsünü içeren fotoğraf ve videoların; stüdyonun kendisine ait Instagram hesabı ve diğer sosyal medya hesaplarında, stüdyonun faaliyetlerini, derslerini ve çalışmalarını tanıtmak amacıyla paylaşılmasına ilişkin açık rızamla onay veriyorum.\n\nStüdyo içinde çekilen fotoğraf/video, tanıtım amaçlı kullanılabilir (istemeyen öğrenciler bunu kayıt sırasında belirtebilir).\n\nVerilen açık rıza, stüdyoya yazılı bildirimde bulunularak her zaman geri alınabilir. Geri alma bildirimi sonrasında yeni paylaşım yapılmaz ve stüdyonun kontrolündeki hesaplarda bulunan içeriklerin kaldırılması için işlem yapılır.',
      kutu: 'Fotoğraf ve video paylaşımına açık rıza veriyorum.',
      aktif: true
    }
  ],
  kurallar: {
    baslik: 'Bilgilendirme',
    metin:
      '1. Öğrenci, katılmadığı dersin hakkını kaybeder; telafi dersi verilmez.\n2. Ödenen ücretler hiçbir koşulda iade edilmez.\n3. Derslere kıyafet temizliğine ve kişisel koku konusuna dikkat ederek gelinmelidir.\n4. Derslere zamanında katılım önemlidir; geç kalan öğrenciler dersin akışını bozmamak için eğitmenin yönlendirmesine uymalıdır.\n5. Sağlık durumu, sakatlık veya fiziksel kısıtlama varsa kayıt sırasında stüdyoya bildirilmelidir.\n6. İletişim bilgilerinde (telefon, adres vb.) değişiklik olması durumunda stüdyoya bilgi verilmelidir.\n7. Kayıt, belirtilen dönem/paket için geçerlidir; dondurma veya iptal talepleri yönetime iletilmelidir.'
  },
  veli: {
    metin:
      '18 yaşından küçük öğrencinin velisi/vasisi olduğumu, yukarıdaki aydınlatma metnini ve bilgilendirmeleri okuduğumu ve öğrencinin kaydına izin verdiğimi beyan ederim.'
  }
};
export let KAYIT_DATA = {
  basvurular: /** @type {any[]} */ ([]),
  linkler: /** @type {any[]} */ ([]),
  metin: /** @type {any} */ (null)
};
// ── Form metinleri: çeviri (EN/RU) ──
const KAYIT_CEVIRI_VARSAYILAN = {
  en: {
    ayd_baslik: 'Privacy Notice on the Processing of Personal Data',
    ayd_metin:
      'Data controller: Can & Irina Studio (sole proprietorship). Address: Acıbadem, Fatih Sk. Alkan İş Merkezi No:6 Kat:2 Kısım:26, 34718 Kadıköy/İstanbul. E-mail: gayesidaryigit@gmail.com\n\nPersonal data processed: Identity details (full name, date of birth, gender); contact details (telephone, e-mail, emergency contact); if the student is under 18, parent/guardian details; class, attendance and payment records; the student’s own statement of any health condition or injury that may affect dancing; photographs and videos, where consent has been given; and, when this form is submitted, the IP address, device/browser information and time of submission.\n\nPurposes of processing: Carrying out registration and organising classes; tracking classes, attendance and payments; sending class announcements and necessary notices; ensuring safety in classes; evidencing the consents given and securing the form; and complying with legal obligations.\n\nLegal bases (KVKK Articles 5/2 and 6): Establishment or performance of a contract; compliance with a legal obligation; establishment, exercise or protection of a right; and legitimate interests (for the IP address and device information, to evidence consents and for security). Explicit consent is additionally relied on for the health statement and for sharing photographs/videos. Class announcements and class/payment notices are part of the registration relationship; the studio does not send advertising or promotional messages.\n\nMethod of collection: Data is collected through this registration form, through oral or written statements, and during class and payment processes.\n\nTransfers: Personal data may be transferred to authorised public bodies and institutions where legally required. The software and hosting services that store the data (Google / Firebase) may be located on servers abroad; any transfer abroad is carried out in accordance with Article 9 of the KVKK and with the necessary safeguards. Otherwise, data is not shared with third parties.\n\nRetention periods: Identity, contact, class and payment records, as well as IP/device and consent records, are retained for 5 years after the student relationship ends; the health statement is deleted when the student relationship ends; photographs and videos that have been shared are kept until consent is withdrawn; applications that are not approved or are rejected are kept for 1 year. Data whose retention period has expired is deleted, destroyed or anonymised at periodic intervals of no more than 6 months.\n\nYour rights: Under Article 11 of the KVKK you have the right to learn whether your data is processed, to request information, to learn the purpose of processing and whether it is used accordingly, to learn the third parties to whom it is transferred, to request correction, deletion or destruction of incomplete or inaccurate data, to object, and to claim compensation for damage. You may send your requests to gayesidaryigit@gmail.com; requests are concluded within 30 days at the latest.',
    r_iletisim_baslik: 'Communication Consent (Explicit Consent)',
    r_iletisim_metin:
      'I give my explicit consent to receive promotional, campaign and event information, other than class announcements, by phone/WhatsApp/e-mail. I understand that I may withdraw my consent at any time.',
    r_iletisim_kutu: 'I give my explicit consent to be contacted for these purposes.',
    r_gorsel_baslik: 'Explicit Consent Statement on Sharing Photographs and Videos',
    r_gorsel_metin:
      'I give my explicit consent to photographs and videos showing the student’s photograph and/or image, taken by Can & Irina Studio during classes or studio events, being shared on the studio’s own Instagram account and other social media accounts for the purpose of promoting the studio’s activities, classes and work.\n\nPhotographs/videos taken inside the studio may be used for promotional purposes (students who do not wish this may say so at registration).\n\nThe explicit consent given may be withdrawn at any time by written notice to the studio. After a withdrawal notice, no new content will be shared, and steps will be taken to remove content on accounts under the studio’s control.',
    r_gorsel_kutu: 'I give my explicit consent to the sharing of photographs and videos.',
    kur_baslik: 'Information',
    kur_metin:
      '1. A student who does not attend a class forfeits the right to that class; no make-up class is given.\n2. Fees paid are not refundable under any circumstances.\n3. Students must come to classes with attention to the cleanliness of their clothing and to personal odour.\n4. Punctuality is important; students who arrive late must follow the instructor’s directions so as not to disrupt the flow of the class.\n5. Any health condition, injury or physical limitation must be reported to the studio at the time of registration.\n6. The studio must be informed of any change in contact details (telephone, address, etc.).\n7. Registration is valid for the stated term/package; requests for freezing or cancellation must be submitted to the management.',
    veli_metin:
      'I declare that I am the parent/legal guardian of the student, who is under 18, that I have read the privacy notice and the information above, and that I consent to the student’s registration.'
  },
  ru: {
    ayd_baslik: 'Уведомление об обработке персональных данных',
    ayd_metin:
      'Оператор персональных данных: Can & Irina Studio (индивидуальное предприятие). Адрес: Acıbadem, Fatih Sk. Alkan İş Merkezi No:6 Kat:2 Kısım:26, 34718 Kadıköy/İstanbul. Эл. почта: gayesidaryigit@gmail.com\n\nОбрабатываемые персональные данные: идентификационные данные (фамилия и имя, дата рождения, пол); контактные данные (телефон, адрес электронной почты, контакт для экстренной связи); если ученику нет 18 лет, данные родителя/законного представителя; данные о занятиях, посещаемости и платежах; собственное заявление ученика о состоянии здоровья или травме, которые могут мешать танцам; фотографии и видеозаписи (при наличии согласия); а также при отправке этой формы – IP-адрес, сведения об устройстве и браузере и время отправки.\n\nЦели обработки: оформление регистрации и организация занятий; учёт занятий, посещаемости и платежей; направление объявлений о занятиях и необходимых уведомлений; обеспечение безопасности на занятиях; подтверждение данных согласий и защита формы; исполнение требований законодательства.\n\nПравовые основания (статьи 5/2 и 6 Закона KVKK): заключение или исполнение договора; исполнение юридической обязанности; установление, осуществление или защита права; законные интересы (в отношении IP-адреса и данных об устройстве – для подтверждения согласий и в целях безопасности). Для заявления о состоянии здоровья и для публикации фотографий и видеозаписей дополнительно требуется явное согласие. Объявления о занятиях и уведомления о занятиях и платежах являются частью отношений по регистрации; студия не рассылает рекламных сообщений.\n\nСпособ сбора: данные собираются через эту регистрационную форму, из устных или письменных заявлений, а также в ходе процессов проведения занятий и оплаты.\n\nПередача данных: персональные данные могут передаваться уполномоченным государственным органам в случаях, предусмотренных законом. Программное обеспечение и хостинг, в которых хранятся данные (Google / Firebase), могут находиться на серверах за пределами Турции; передача за границу осуществляется в соответствии со статьёй 9 Закона KVKK и с принятием необходимых мер. В остальных случаях данные третьим лицам не передаются.\n\nСроки хранения: идентификационные и контактные данные, данные о занятиях и платежах, а также записи об IP-адресе, устройстве и согласиях хранятся 5 лет после прекращения отношений с учеником; заявление о состоянии здоровья удаляется по окончании этих отношений; опубликованные фотографии и видео хранятся до отзыва согласия; неодобренные или отклонённые заявки хранятся 1 год. Данные, срок хранения которых истёк, удаляются, уничтожаются или обезличиваются периодически, не реже одного раза в 6 месяцев.\n\nВаши права: в соответствии со статьёй 11 Закона KVKK вы вправе узнать, обрабатываются ли ваши данные, запросить информацию, узнать цель обработки и использование данных по назначению, узнать третьих лиц, которым передаются данные, требовать исправления, удаления или уничтожения неполных или неточных данных, возражать против обработки и требовать возмещения ущерба. Обращения можно направлять на адрес gayesidaryigit@gmail.com; они рассматриваются не позднее чем в течение 30 дней.',
    r_iletisim_baslik: 'Согласие на связь (явное согласие)',
    r_iletisim_metin:
      'Даю явное согласие на получение рекламной информации, информации об акциях и мероприятиях (помимо объявлений о занятиях) по телефону/WhatsApp/электронной почте. Мне известно, что я могу отозвать согласие в любое время.',
    r_iletisim_kutu: 'Даю явное согласие на связь с этой целью.',
    r_gorsel_baslik: 'Явное согласие на публикацию фотографий и видеозаписей',
    r_gorsel_metin:
      'Я даю явное согласие на публикацию фотографий и видеозаписей с моим изображением, сделанных Can & Irina Studio во время занятий или мероприятий студии, на официальной странице студии в Instagram и в других её аккаунтах в социальных сетях в целях продвижения деятельности, занятий и работы студии.\n\nФотографии и видеозаписи, сделанные в студии, могут использоваться в рекламных целях (ученики, не желающие этого, могут сообщить об этом при регистрации).\n\nДанное явное согласие может быть в любой момент отозвано путём письменного уведомления студии. После получения уведомления об отзыве новые публикации не производятся, и принимаются меры для удаления материалов с аккаунтов, находящихся под контролем студии.',
    r_gorsel_kutu: 'Я даю явное согласие на публикацию фотографий и видеозаписей.',
    kur_baslik: 'Информация',
    kur_metin:
      '1. Ученик, не посетивший занятие, теряет право на него; отработка пропущенного занятия не предоставляется.\n2. Уплаченные суммы ни при каких условиях не возвращаются.\n3. На занятия следует приходить, соблюдая чистоту одежды и личную гигиену (в том числе в отношении запаха).\n4. Своевременное посещение занятий важно; опоздавшие ученики должны следовать указаниям преподавателя, чтобы не нарушать ход занятия.\n5. О состоянии здоровья, травмах или физических ограничениях необходимо сообщить студии при регистрации.\n6. В случае изменения контактных данных (телефон, адрес и т. д.) необходимо сообщить об этом студии.\n7. Регистрация действительна на указанный период/пакет; запросы на заморозку или отмену направляются администрации.',
    veli_metin:
      'Заявляю, что являюсь родителем/законным представителем ученика, которому нет 18 лет, что ознакомился(лась) с приведёнными выше уведомлением о персональных данных и информацией и даю согласие на регистрацию ученика.'
  }
};
const KAYIT_DILLER = [
  ['tr', 'Türkçe'],
  ['en', 'English'],
  ['ru', 'Русский']
];
let KAYIT_DIL = 'tr',
  KAYIT_ONAY = {},
  KAYIT_CEVIRI_YUKLU = {};
// Türkçe metnin düz anahtar haritası (alan değerlerinden)
export function kayitTrAnahtar(m) {
  const k = {
    ayd_baslik: m.aydinlatma.baslik,
    ayd_metin: m.aydinlatma.metin,
    kur_baslik: m.kurallar.baslik,
    kur_metin: m.kurallar.metin,
    veli_metin: (m.veli && m.veli.metin) || ''
  };
  (m.rizalar || []).forEach(r => {
    k['r_' + r.id + '_baslik'] = r.baslik;
    k['r_' + r.id + '_metin'] = r.metin;
    k['r_' + r.id + '_kutu'] = r.kutu;
  });
  return k;
}
const KAYIT_ETIKET = {
  ayd_baslik: 'Aydınlatma başlığı',
  ayd_metin: 'Aydınlatma metni',
  kur_baslik: 'Kurallar başlığı',
  kur_metin: 'Kurallar',
  veli_metin: 'Veli/vasi beyanı'
};
/** @param {string} a */
function kayitEtiket(a) {
  if (KAYIT_ETIKET[a]) return KAYIT_ETIKET[a];
  const mm = a.match(/^r_(.+)_(baslik|metin|kutu)$/);
  return mm ? 'Rıza (' + mm[1] + ') ' + { baslik: 'başlığı', metin: 'metni', kutu: 'onay kutusu yazısı' }[mm[2]] : a;
}
/** @param {string} dil @param {unknown} trDeger */
function kayitCeviriDeger(dil, a, trDeger) {
  const st = ((KAYIT_DATA.metinTaslak || KAYIT_DATA.metin || {}).ceviri || {})[dil] || {};
  if (st[a]) return st[a];
  const dv = (KAYIT_CEVIRI_VARSAYILAN[dil] || {})[a],
    dtr = kayitTrAnahtar(KAYIT_VARSAYILAN)[a];
  if (dv && dtr === trDeger) return { m: dv, k: dtr };
  return { m: '', k: '' };
}
export function kayitDilSec(d) {
  KAYIT_DIL = d;
  KAYIT_DILLER.forEach(([k]) => {
    const p = document.getElementById('kf-pane-' + k),
      b = document.getElementById('kf-tab-' + k);
    if (p) p.style.display = k === d ? 'block' : 'none';
    if (b) {
      b.classList.toggle('btn-accent', k === d);
      b.classList.toggle('b-ok', k === d);
      b.classList.toggle('b-nt', k !== d);
    }
  });
} /* b-ok/b-nt: ortak düğme rengi; yalnız btn-accent değişince seçili düğme eski renginde kalıyordu */
/** @param {string} dil */
function kayitCevirePaneHtml(dil, m) {
  const tr = kayitTrAnahtar(m);
  KAYIT_CEVIRI_YUKLU[dil] = {};
  const bolumler = [
    ['Aydınlatma metni', ['ayd_baslik', 'ayd_metin']],
    ...(m.rizalar || []).map(r => [
      'Açık rıza: ' + r.id,
      ['r_' + r.id + '_baslik', 'r_' + r.id + '_metin', 'r_' + r.id + '_kutu']
    ]),
    ['Stüdyo kuralları', ['kur_baslik', 'kur_metin']],
    ['Veli/vasi beyanı', ['veli_metin']]
  ];
  let h = `<div style="font-size:12px;color:var(--text2);margin:6px 0 8px;">Türkçe metni güncelleyince çeviri otomatik yapılmaz. <b>📋 Çeviri için kopyala</b> ile Türkçe metni kopyalayıp Claude'a yapıştırın, size verdiği JSON'u <b>📥 İçe aktar</b> ile buraya yapıştırın. Türkçe metin değiştiğinde çevirisi eski kalan bölümler formda <b>Türkçe</b> gösterilir (yanlış çeviri gösterilmez).</div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;"><button class="btn btn-sm" onclick="kayitCeviriKopyala()">📋 Çeviri için kopyala</button><button class="btn btn-sm" onclick="kayitCeviriIceAktarAc('${dil}')">📥 İçe aktar</button><button class="btn btn-sm" onclick="kayitCeviriGuncelSay('${dil}')">✔ Çeviriyi güncel say</button></div>
  <div id="kf-ice-${dil}" style="display:none;margin-bottom:8px;"><textarea id="kf-ice-ta-${dil}" class="input" rows="5" placeholder='{"en":{"ayd_baslik":"…"},"ru":{…}}'></textarea><button class="btn btn-accent btn-sm" style="margin-top:6px;" onclick="kayitCeviriIceAktar()">Uygula</button></div>`;
  bolumler.forEach(([ad, keys]) => {
    const dur = keys.map((/** @type {string | number} */ a) => {
      const c = kayitCeviriDeger(dil, a, tr[a]);
      KAYIT_CEVIRI_YUKLU[dil][a] = c;
      return !tr[a] || (c.m && c.k === tr[a]) ? 'ok' : c.m ? 'eski' : 'yok';
    });
    const durum = dur.every((/** @type {unknown} */ x) => x === 'ok')
      ? '<span style="color:#34d399;">✔ güncel</span>'
      : dur.includes('eski')
        ? '<span style="color:#fbbf24;">⚠ Türkçe değişti — formda Türkçe gösterilir</span>'
        : '<span style="color:var(--text3);">— çeviri yok, formda Türkçe gösterilir</span>';
    h += `<div style="margin-top:10px;padding:10px;border:1px solid #d9ac5240;border-radius:8px;"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;"><b>${_kEsc(ad)}</b><span>${durum}</span></div>`;
    keys.forEach((/** @type {string} */ a) => {
      const c = KAYIT_CEVIRI_YUKLU[dil][a];
      const satir = a.endsWith('_metin');
      h += `<label style="display:block;font-size:11px;color:var(--text3);margin:8px 0 2px;">${_kEsc(kayitEtiket(a))} — Türkçesi</label><div style="font-size:12px;color:var(--text2);white-space:pre-line;max-height:90px;overflow:auto;background:var(--surface);border-radius:6px;padding:6px 8px;">${_kEsc(tr[a] || '—')}</div>
      <label style="display:block;font-size:11px;color:var(--text3);margin:6px 0 2px;">${_kEsc(kayitEtiket(a))} — ${dil === 'en' ? 'English' : 'Русский'}</label>${satir ? `<textarea id="kc-${dil}-${a}" class="input" rows="6" style="width:100%;resize:vertical;">${_kEsc(c.m)}</textarea>` : `<input id="kc-${dil}-${a}" class="input" value="${_kEsc(c.m)}">`}`;
    });
    h += '</div>';
  });
  return h;
}
/** @param {string} dil */
export function kayitCeviriGuncelSay(dil) {
  KAYIT_ONAY[dil] = true;
  showToast('Kaydettiğinizde ' + dil.toUpperCase() + ' çevirisi güncel sayılacak.');
}
export function kayitMetinAlanlariOku() {
  /** @param {string} id */
  const g = id => {
    const e = document.getElementById(id);
    return e ? e.value.trim() : '';
  };
  const rizalar = KAYIT_VARSAYILAN.rizalar.map((r, i) => ({
    id: r.id,
    baslik: g('kf-r' + i + '-baslik'),
    metin: g('kf-r' + i + '-metin'),
    kutu: g('kf-r' + i + '-kutu'),
    aktif: !!(document.getElementById('kf-r' + i + '-aktif') || {}).checked
  }));
  return {
    aydinlatma: { baslik: g('kf-aydinlatma-baslik'), metin: g('kf-aydinlatma-metin') },
    rizalar,
    kurallar: { baslik: g('kf-kurallar-baslik'), metin: g('kf-kurallar-metin') },
    veli: { metin: g('kf-veli-metin') }
  };
}
export function kayitCeviriKopyala() {
  const m = kayitMetinAlanlariOku(),
    tr = kayitTrAnahtar(m);
  Object.keys(tr).forEach(a => {
    if (!tr[a]) delete tr[a];
  });
  const metin =
    'Aşağıdaki öğrenci kayıt formu metinlerini İngilizce (en) ve Rusça (ru) çevir. Çeviriler kaliteli, doğal ve hukuki metne uygun olsun; anahtar adlarını aynen koru. Yanıtı yalnızca şu biçimde tek bir JSON olarak ver: {"en":{anahtar:çeviri,…},"ru":{anahtar:çeviri,…}}\n\n' +
    JSON.stringify(tr, null, 1);
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(metin).then(
      () => showToast("Kopyalandı. Claude'a yapıştırın."),
      () => girdiAsync('Kopyalayın:', metin, 'Metin')
    );
  else girdiAsync('Kopyalayın:', metin, 'Metin');
}
/** @param {unknown} dil */
export function kayitCeviriIceAktarAc(dil) {
  const e = document.getElementById('kf-ice-' + dil);
  if (e) e.style.display = e.style.display === 'none' ? 'block' : 'none';
}
export function kayitCeviriIceAktar() {
  const ta = document.getElementById('kf-ice-ta-' + KAYIT_DIL);
  let o;
  try {
    let t = (ta.value || '').trim();
    const a = t.indexOf('{'),
      b = t.lastIndexOf('}');
    t = t.slice(a, b + 1);
    o = JSON.parse(t);
  } catch (e) {
    showToast('JSON okunamadı.', 'error');
    return;
  }
  if (!o.en && !o.ru && typeof o === 'object') o = { [KAYIT_DIL]: o };
  let sayi = 0;
  ['en', 'ru'].forEach(d => {
    if (!o[d] || typeof o[d] !== 'object') return;
    Object.keys(o[d]).forEach(a => {
      const e = document.getElementById('kc-' + d + '-' + a);
      if (e && typeof o[d][a] === 'string') {
        e.value = o[d][a];
        sayi++;
      }
    });
    KAYIT_ONAY[d] = true;
  });
  showToast(
    sayi
      ? sayi + ' alan dolduruldu. Gözden geçirip "Metinleri kaydet ve yayınla"ya basın.'
      : 'Eşleşen alan bulunamadı.',
    sayi ? 'success' : 'error'
  );
}
export function kayitMetinHtml() {
  const m =
    KAYIT_DATA.metinTaslak || (KAYIT_DATA.metin ? { ...KAYIT_VARSAYILAN, ...KAYIT_DATA.metin } : KAYIT_VARSAYILAN);
  const ta = (id, et, v, s) =>
    `<label style="display:block;font-size:12px;color:var(--text2);margin:8px 0 3px;">${et}</label>${s ? `<input id="${id}" class="input" value="${_kEsc(v)}">` : `<textarea id="${id}" class="input" rows="6" style="width:100%;resize:vertical;">${_kEsc(v)}</textarea>`}`;
  const rz = (m.rizalar || [])
    .map(
      (r, i) =>
        `<div style="margin-top:10px;padding:10px;border:1px solid #d9ac5240;border-radius:8px;"><b style="font-size:12px;">Açık rıza ${i + 1}</b> <label style="font-size:12px;margin-left:8px;"><input type="checkbox" id="kf-r${i}-aktif" ${r.aktif !== false ? 'checked' : ''}> formda göster</label>${ta('kf-r' + i + '-baslik', 'Başlık', r.baslik, 1)}${ta('kf-r' + i + '-metin', 'Metin', r.metin)}${ta('kf-r' + i + '-kutu', 'Onay kutusu yazısı', r.kutu, 1)}</div>`
    )
    .join('');
  const tr = `<div style="margin-bottom:8px;"><button class="btn btn-sm" onclick="kayitAvukatYukle()">⚖️ Hazır metni yükle</button></div><div style="font-size:12px;color:var(--text2);">Metinler hukuki inceleme sonrası burada güncellenir. Her kayıtta metnin o anki sürümü başvuruyla birlikte saklanır; sonradan değiştirmek eski onayları etkilemez. Mevcut sürüm: <b>${_kEsc(m.surum || 1)}</b>${KAYIT_DATA.metin ? '' : ' (henüz yayınlanmadı – kaydedene kadar form çalışmaz)'}</div>
   ${ta('kf-aydinlatma-baslik', 'Aydınlatma metni başlığı', m.aydinlatma.baslik, 1)}${ta('kf-aydinlatma-metin', 'Aydınlatma metni', m.aydinlatma.metin)}${rz}
   ${ta('kf-kurallar-baslik', 'Stüdyo kuralları başlığı', m.kurallar.baslik, 1)}${ta('kf-kurallar-metin', 'Stüdyo kuralları', m.kurallar.metin)}${ta('kf-veli-metin', 'Veli/vasi beyanı (18 yaş altı)', m.veli.metin)}`;
  const sek = KAYIT_DILLER.map(
    ([k, ad]) =>
      `<button class="btn btn-sm${k === KAYIT_DIL ? ' btn-accent' : ''}" id="kf-tab-${k}" onclick="kayitDilSec('${k}')">${ad}</button>`
  ).join('');
  return `<div style="display:flex;gap:6px;margin-bottom:6px;">${sek}</div>
   <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:8px;border:1px solid #d9ac5240;border-radius:10px;"><span style="font-size:12px;color:var(--text2);">📄 Form belgesi:</span><select id="kf-belge-dil" class="input" style="width:auto;"><option value="tr">Türkçe</option><option value="en">English</option><option value="ru">Русский</option></select><button class="btn btn-sm" onclick="kayitBelgeOnizle()">👁 Önizle</button><button class="btn btn-sm" onclick="kayitBelgePdf()">⬇ PDF</button><button class="btn btn-sm" onclick="kayitBelgeWord()">⬇ Word</button></div>
   <div id="kf-pane-tr" style="display:${KAYIT_DIL === 'tr' ? 'block' : 'none'};">${tr}</div>
   <div id="kf-pane-en" style="display:${KAYIT_DIL === 'en' ? 'block' : 'none'};">${kayitCevirePaneHtml('en', m)}</div>
   <div id="kf-pane-ru" style="display:${KAYIT_DIL === 'ru' ? 'block' : 'none'};">${kayitCevirePaneHtml('ru', m)}</div>
   <div style="margin-top:10px;"><button class="btn btn-accent btn-sm" onclick="kayitMetinKaydet()">Metinleri kaydet ve yayınla</button></div>`;
}
export async function kayitAvukatYukle() {
  if (
    !(await onayAsync(
      'Aydınlatma metni, bilgilendirme maddeleri, veli beyanı ve fotoğraf/video rızası hazır metinle değiştirilir, iletişim izni kutusu kapatılır; İngilizce/Rusça çeviriler hazır metinle gelir. Kaydedene kadar yayınlanmaz.',
      'Hazır metin yüklensin mi?'
    ))
  )
    return;
  const cur =
    KAYIT_DATA.metinTaslak || (KAYIT_DATA.metin ? { ...KAYIT_VARSAYILAN, ...KAYIT_DATA.metin } : KAYIT_VARSAYILAN);
  const riz = (cur.rizalar || []).map(r =>
    r.id === 'gorsel'
      ? { ...r, ...KAYIT_VARSAYILAN.rizalar.find(x => x.id === 'gorsel') }
      : r.id === 'iletisim'
        ? { ...r, aktif: false }
        : r
  );
  KAYIT_DATA.metinTaslak = {
    ...cur,
    aydinlatma: KAYIT_VARSAYILAN.aydinlatma,
    kurallar: KAYIT_VARSAYILAN.kurallar,
    veli: KAYIT_VARSAYILAN.veli,
    rizalar: riz,
    ceviri: {}
  };
  ekraniCiz('kayit-formu');
  showToast('Hazır metin yüklendi. Kontrol edip "Metinleri kaydet ve yayınla"ya basın.');
}
export async function kayitMetinKaydet() {
  const eski = KAYIT_DATA.metin;
  const mm = kayitMetinAlanlariOku(),
    rizalar = mm.rizalar;
  const veri = {
    surum: ((eski && eski.surum) || 0) + 1,
    guncelleme: Date.now(),
    aydinlatma: mm.aydinlatma,
    rizalar,
    kurallar: mm.kurallar,
    veli: mm.veli
  };
  if (!veri.aydinlatma.metin || !veri.kurallar.metin) {
    showToast('Aydınlatma ve kurallar metni boş olamaz.', 'error');
    return;
  }
  if (rizalar.some(r => r.aktif && (!r.metin || !r.kutu))) {
    showToast('Gösterilen rıza metinlerinin yazısı ve kutu metni dolu olmalı.', 'error');
    return;
  }
  // Çeviriler: elle değiştirilen / "güncel say" denen alanın kaynağı yeni Türkçe metin olur; dokunulmayanın kaynağı eski kalır (Türkçe değiştiyse "eski" sayılır)
  const trYeni = kayitTrAnahtar(veri),
    ceviri = {};
  ['en', 'ru'].forEach(d => {
    const c = {};
    Object.keys(trYeni).forEach(a => {
      const e = document.getElementById('kc-' + d + '-' + a);
      if (!e) return;
      const v = e.value.trim();
      if (!v || !trYeni[a]) return;
      const y = (KAYIT_CEVIRI_YUKLU[d] || {})[a] || { m: '', k: '' };
      c[a] = { m: v, k: KAYIT_ONAY[d] || v !== y.m ? trYeni[a] : y.k };
    });
    if (Object.keys(c).length) ceviri[d] = c;
  });
  if (Object.keys(ceviri).length) veri.ceviri = ceviri;
  try {
    await db.collection('ayarlar').doc('kayitFormu').set(veri);
    KAYIT_DATA.metin = veri;
    KAYIT_DATA.metinTaslak = null;
    KAYIT_ONAY = {};
    showToast('Metinler yayınlandı (sürüm ' + veri.surum + ').');
    ekraniCiz('kayit-formu');
  } catch (e) {
    showToast('Kaydedilemedi: ' + (e.message || e), 'error');
  }
}
export function kayitOnizle() {
  window.open(location.origin + location.pathname.replace(/[^/]*$/, '') + 'kayit.html?onizle=1', '_blank');
}
