"""Açılır listelerde (combo box) arama kutusu (Fatih 16 Aralık 21:13; teknik adı: searchable dropdown / type-ahead filter):
8 ya da daha çok seçenekli açılır listede (30 eğitmen, çok sınıf…) listenin en üstünde, uygulamadaki diğer arama çubuklarıyla aynı görünümde (altın çerçeve, 🔍 solda, ✕ sağda)
arama kutusu çıkar; yazdıkça seçenekler süzülür (Türkçe karakter ve büyük-küçük harf duyarsız). Kutu liste kayarken üstte sabit kalır. 7 ve altında değişiklik yok.
Otomatik odak YOK (klavye listeyi örtmesin); kutuya dokunulunca açılır."""
A = "    ov.appendChild(dd);\n    ov.addEventListener('click',function(e){if(e.target===ov)cbKapat();});\n    document.body.appendChild(ov);\n    window.CB_ACIK=true;\n    var r=sel.getBoundingClientRect()"
B = """    if(opts.length>=8){
      var _w=document.createElement('div');_w.className='search-wrap cb-ara';
      _w.innerHTML='<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+(window.L3?L3('Ara...','Search...','Поиск...'):'Ara...')+'"/><button type="button" class="search-clear" aria-label="✕">✕</button><span class="cb-ara-ik">🔍</span>';
      dd.insertBefore(_w,dd.firstChild);
      var _bos=document.createElement('div');_bos.className='cb-ara-bos';_bos.style.display='none';_bos.textContent=(window.L3?L3('Sonuç bulunamadı','No results','Ничего не найдено'):'Sonuç bulunamadı');dd.appendChild(_bos);
      var _in=_w.querySelector('input'),_x=_w.querySelector('.search-clear');
      var _n=function(s){return String(s||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c');};
      var _suz=function(){var q=_n(_in.value.trim()),say=0;dd.querySelectorAll('.cb-op').forEach(function(b){var g=!q||_n(b.textContent).indexOf(q)>=0;b.style.display=g?'':'none';if(g)say++;});_bos.style.display=say?'none':'';_x.classList.toggle('visible',_in.value.length>0);};
      _in.addEventListener('input',_suz);
      _x.addEventListener('click',function(){_in.value='';_suz();});
    }
"""
CSS = """
<style id="cb-ara-css">
#cb-ov .cb-dd .cb-ara{position:sticky;top:0;z-index:2;flex:none;background:var(--surface);padding:0 0 6px;margin-bottom:0}
#cb-ov .cb-dd .cb-ara input{width:100%;box-sizing:border-box;background:var(--surface2);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);padding:10px 36px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;outline:none;-webkit-appearance:none;appearance:none}
#cb-ov .cb-dd .cb-ara input::-webkit-search-cancel-button,#cb-ov .cb-dd .cb-ara input::-webkit-search-decoration{-webkit-appearance:none;display:none}
#cb-ov .cb-dd .cb-ara input:focus{border-color:#f4dc92;box-shadow:0 0 0 3px #d9ac5233}
:root[data-acik="1"] #cb-ov .cb-dd .cb-ara input{border-color:#9a6f1ca0}
#cb-ov .cb-dd .cb-ara .search-clear{right:6px;top:50%;transform:translateY(-62%)}
#cb-ov .cb-dd .cb-ara-ik{position:absolute;left:12px;top:calc(50% - 3px);transform:translateY(-50%);font-size:15px;color:var(--text3);pointer-events:none}
#cb-ov .cb-dd .cb-ara-bos{padding:14px;text-align:center;font-size:13px;color:var(--text3)}
</style>
"""
def uygula(s):
    assert s.count(A)==1
    assert 'id="cb-ara-css"' not in s
    s=s.replace(A,B+A)
    i=s.rindex('</body>')
    return s[:i]+CSS+s[i:]
