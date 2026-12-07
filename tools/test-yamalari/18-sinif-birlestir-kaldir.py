"""Sınıf birleştirme kaldırıldı: sınıf kartındaki "Birleştir" düğmesi, penceresi ve açma/çalıştırma işlevleri.
Sınıf birleştirmek yerine öğrenciler taşınır ve sınıf pasife alınır. Eski bekleyen onay isteği/geçmiş kayıtları bozulmasın diye
`ONAY_ISLEM.sinif_birlestir` ve geçmiş etiketi kalır."""
import re
def uygula(s):
    a = s.index('<!-- BİRLEŞTİR MODAL -->')
    b = s.index('</div></div>', s.index('id="btn-birlestir"', a)) + len('</div></div>')
    s = s[:a] + s[b:]
    a = s.index('function openBirlestirModal(siId){')
    b = s.index('ONAY_ISLEM.sinif_birlestir=')
    s = s[:a] + s[b:]
    k = "  <button class=\"btn btn-ghost btn-sm\" onclick=\"openBirlestirModal('${si.id}')\">⇄ ${t('birlestir')}</button>\n"
    assert k in s
    s = s.replace(k, '')
    s = s.replace("'m-birlestir':'sinif',", '')
    assert 'openBirlestirModal' not in s.replace("'sinifBirlestir','openBirlestirModal',", '')
    return s
