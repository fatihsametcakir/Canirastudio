"""TEST: Yetki listesi güncel (Fatih 21 Aralık 02:15, 'önce teste al'). Yalnızca arayüz yetkisi (gizleme), hesap/veri DEĞİŞMEZ.
(1) 'Raporlar' etiketi Yönetim bölümünü de gizlediğini söyler; 'Veri Yönetimi' Tehlikeli İşlemler'i de; (2) yeni satırlar: Kayıt Formu, Öğrenci Mesajları
(eski kayıtlarda yok = görünür, kimse kısıtlanmaz); (3) sınıf yazma yetkisinden eski 'birleştir' ifadesi kalktı.
Teknik adı: permission matrix (access control list) / label accuracy."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

def uygula(s):
    # 1) Yetki listesi
    s = _de(s, "{k:'veri',ad:'🗑 Veri Yönetimi'},", "{k:'veri',ad:'🗑 Veri Yönetimi (Tehlikeli İşlemler dahil)'},{k:'kayitformu',ad:'📝 Kayıt Formu'},{k:'ogrmesaj',ad:'✉️ Öğrenci Mesajları'},")
    s = _de(s, "{k:'gelirgider',ad:'💰 Raporlar (sekme, ana sayfadaki gelir, pasif öğrenci listesi)'},",
               "{k:'gelirgider',ad:'💰 Raporlar ve Yönetim bölümü (rapor sekmesi, ana sayfadaki gelir, pasif öğrenci listesi, Eğitmenler, Parametreler, Şubeler, Stüdyolar)'},")
    s = _de(s, "{k:'sinif',ad:'🎵 Sınıf oluştur/düzenle/birleştir/kapat/sil, tatiller, ders iptali'},", "{k:'sinif',ad:'🎵 Sınıf oluştur/düzenle/kapat/sil, tatiller, ders iptali'},")
    # 2) Gizleme: Kayıt Formu düğmesi + Öğrenci Mesajları düğmesi (kimlikle; seçici onclick'e bağlı değil)
    s = _de(s, "{const yl=document.getElementById('drawerBtnYoklamaLog');if(yl)yl.classList.toggle('yetki-gizli',gizli.has('yoklama'));}",
               "{const yl=document.getElementById('drawerBtnYoklamaLog');if(yl)yl.classList.toggle('yetki-gizli',gizli.has('yoklama'));}\n"
               "  {const kf=document.getElementById('drawerBtnKayitTaslak');if(kf)kf.classList.toggle('yetki-gizli',gizli.has('kayitformu'));}\n"
               "  {const om=document.querySelector('[data-yetki=\"ogrmesaj\"]');if(om)om.classList.toggle('yetki-gizli',gizli.has('ogrmesaj'));}")
    # Öğrenci Mesajları düğmesine işaret ver (data-yetki; kimlik atamak Rusça menü sığdırıcısında pırpır doğuruyordu)
    s = _de(s, "y.removeAttribute('id');y.setAttribute('onclick','yonetimSayfaAc(ogrMesajSayfaAc)');",
               "y.setAttribute('data-yetki','ogrmesaj');y.setAttribute('onclick','yonetimSayfaAc(ogrMesajSayfaAc)');")
    # 3) Çeviriler (TR/EN/RU)
    eski = "[`💰 Raporlar (sekme, ana sayfadaki gelir, pasif öğrenci listesi)`,"
    yeni = ("[`💰 Raporlar ve Yönetim bölümü (rapor sekmesi, ana sayfadaki gelir, pasif öğrenci listesi, Eğitmenler, Parametreler, Şubeler, Stüdyolar)`,"
            "`💰 Reports and Management section (reports tab, income on home page, inactive students list, Instructors, Parameters, Branches, Studios)`,"
            "`💰 Отчёты и раздел «Управление» (вкладка отчётов, доход на главной, список неактивных учеников, преподаватели, параметры, филиалы, студии)`],\n"
            "[`🗑 Veri Yönetimi (Tehlikeli İşlemler dahil)`,`🗑 Data Management (incl. Danger Zone)`,`🗑 Управление данными (включая опасные действия)`],\n"
            "[`📝 Kayıt Formu`,`📝 Registration Form`,`📝 Регистрация`],\n"
            "[`✉️ Öğrenci Mesajları`,`✉️ Student Messages`,`✉️ Сообщения учеников`],\n"
            "[`🎵 Sınıf oluştur/düzenle/kapat/sil, tatiller, ders iptali`,`🎵 Create/edit/close/delete classes, holidays, lesson cancellation`,`🎵 Создание/изменение/закрытие/удаление классов, выходные, отмена уроков`],\n"
            + eski)
    s = _de(s, eski, yeni)
    return s
