def uygula(s):
    a='<select id="si-gun"><option value="Pazartesi"'
    assert s.count(a)==1
    s=s.replace(a,'<select id="si-gun"><option value="" data-i18n="secin">— Seçin —</option><option value="Pazartesi"')
    b="    document.getElementById('si-saat').value='19:00';\n"
    assert s.count(b)==1
    s=s.replace(b,"    document.getElementById('si-saat').value='';\n    document.getElementById('si-gun').value=''; // yeni sınıfta gün ve saat bilinçli seçilir\n")
    c="if(!document.getElementById('si-saat').value)eksik.push('si-saat');\n   let _msj;"
    assert s.count(c)==1
    s=s.replace(c,"if(!document.getElementById('si-saat').value)eksik.push('si-saat');if(!document.getElementById('si-gun').value)eksik.push('si-gun');\n   let _msj;")
    return s
