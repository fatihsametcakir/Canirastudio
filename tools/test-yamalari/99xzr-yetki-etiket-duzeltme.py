"""TEST: Yetki listesi etiket düzeltmesi (Fatih 21 Aralık 11:55 'Yap'). Yalnızca arayüz etiketi/liste, hesap/veri DEĞİŞMEZ.
(1) Ders Videoları iki satır karışmasın: 'Ders Videoları (menü)' ve 'Ders videoları ekle/düzenle'; (2) 'Devamsız Öğrenciler' menü değil Yoklama içindeki sekme:
'Yoklama → Devamsız sekmesi' (anahtar 'devamsiz' aynı); (3) 'Öğrenci Birleştirme' (eski özel ders geçiş aracı, menüde yalnız taşınmamış öğrenci varsa görünür) listeden çıktı;
anahtarı ('birlestir') kayıtta varsa kaydederken korunur, kimse yeni görünür/gizli olmaz.
Teknik adı: label accuracy / legacy permission cleanup."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "{k:'videolar',ad:'🎬 Ders Videoları'},", "{k:'videolar',ad:'🎬 Ders Videoları (menü)'},")
    s = _de(s, "{k:'devamsiz',ad:'🚩 Devamsız Öğrenciler'},", "{k:'devamsiz',ad:'🚩 Yoklama → Devamsız sekmesi'},")
    s = _de(s, "{k:'birlestir',ad:'🔗 Öğrenci Birleştirme'},", "")
    s = _de(s, "{k:'video',ad:'🎬 Ders videoları'},", "{k:'video',ad:'🎬 Ders videoları ekle/düzenle'},")
    # Listeden çıkan 'birlestir' kaydederken önceki durumunda kalır
    s = _de(s, "  const gizli=[...kutu.querySelectorAll('input[data-yk]')].filter(c=>!c.checked).map(c=>c.dataset.yk);\n  const yazma=",
               "  const gizli=[...kutu.querySelectorAll('input[data-yk]')].filter(c=>!c.checked).map(c=>c.dataset.yk);\n"
               "  {const _k=(window._kullaniciListesi||[]).find(x=>x.id===id);const _o=(_k&&Array.isArray(_k.gizli))?_k.gizli:YETKI_VARSAYILAN_GIZLI;if(_o.includes('birlestir')&&!gizli.includes('birlestir'))gizli.push('birlestir');}\n"
               "  const yazma=")
    eski = "[`💰 Raporlar ve Yönetim bölümü (rapor sekmesi,"
    yeni = ("[`🎬 Ders Videoları (menü)`,`🎬 Lesson Videos (menu)`,`🎬 Видеоуроки (меню)`],\n"
            "[`🚩 Yoklama → Devamsız sekmesi`,`🚩 Attendance → Absent tab`,`🚩 Посещаемость → вкладка «Отсутствующие»`],\n"
            "[`🎬 Ders videoları ekle/düzenle`,`🎬 Add/edit lesson videos`,`🎬 Добавление/изменение видеоуроков`],\n"
            + eski)
    s = _de(s, eski, yeni)
    return s
