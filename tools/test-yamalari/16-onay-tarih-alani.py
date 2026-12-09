"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Onay penceresindeki tarih alanı (Sınıfı Kapat → kapanış tarihi) beyaz/stilsizdi;
diğer formlardaki gibi `.field` standardına (koyu zemin, yuvarlak köşe, ok) alındı. Yalnızca görünüm."""
def uygula(s):
    a = '<div id="confirm-tarih-alan" style="display:none;margin:-8px 0 16px;"><label id="confirm-tarih-etiket" style="display:block;font-size:12px;color:var(--text2);margin-bottom:4px;"></label><input id="confirm-tarih" type="date" style="width:100%;"/></div>'
    b = '<div id="confirm-tarih-alan" class="field" style="display:none;margin:-8px 0 16px;text-align:left;"><label id="confirm-tarih-etiket" class="tek-satir-sigdir" style="white-space:nowrap;"></label><input id="confirm-tarih" type="date"/></div>'
    assert s.count(a) == 1
    s = s.replace(a, b)
    # etiket açılınca tek satıra sığdırılır
    w = "<script>(function(){var c=window.confirm_;if(!c)return;window.confirm_=function(){var r=c.apply(this,arguments);try{setTimeout(function(){if(window.odemeSatirSigdir)odemeSatirSigdir();},30);}catch(e){}return r;};})();</script>\n"
    i = s.rindex('</body>')
    return s[:i] + w + s[i:]
