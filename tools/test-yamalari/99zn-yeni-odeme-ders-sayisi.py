"""Yeni ödeme/hediyede kaydetmeden önce formun altında tek satır: 'Ders sayısı: −2 → 2 · Bitiş: 20 Ocak' (Fatih 25 Aralık 12:54 'olur'; yalnızca gösterim, hesap DEĞİŞMEZ; teknik adı: impact preview).
Ekstra onay sormaz. Düzenlemedeki kutu (#od-etki) aynen. 99zm'den sonra uygulanır."""
def _de(s, eski, yeni, n=1):
    c = s.count(eski); assert c == n, (c, eski[:90]); return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, '  <div class="form-actions"><button class="btn btn-ghost" onclick="closeModal(\'m-odeme\')"', '  <div id="od-etki-yeni" class="tek-satir-sigdir" style="display:none;"></div>\n  <div class="form-actions"><button class="btn btn-ghost" onclick="closeModal(\'m-odeme\')"')
    s = _de(s, "#od-etki.ayni{--k:var(--green)}\n", "#od-etki.ayni{--k:var(--green)}\n#od-etki-yeni{--k:var(--green);box-sizing:border-box;margin:8px 0 var(--bosluk,4px);padding:9px 12px;font-size:14px;line-height:20px;white-space:nowrap;overflow:hidden;color:var(--text);border:1px solid color-mix(in srgb,var(--k) 40%,transparent);border-left:3px solid var(--k);border-radius:12px;background:color-mix(in srgb,var(--k) 9%,transparent)}\n#od-etki-yeni.eksi{--k:var(--amber)}\n")
    s = _de(s, "function odEtkiSayi(v){", """// Yeni ödeme kaydedilseydi: {once,sonra,bitis} ya da null (paket kaydı değilse / form eksikse). Yalnız bellekte dener
function odemeEtkiYeni(data){
  if(!data||!data.tarih||!data.sinifId||!data.ogrenciId||(data.odTip==='aylik'&&!(data.aylar||[]).length))return null;
  var si=S.siniflar.find(function(x){return x.id===data.sinifId;}),k=si&&(si.kayitlar||[]).find(function(x){return x.ogrenciId===data.ogrenciId;});if(!k||k.tip!=='paket')return null;
  var oku=function(){return hesaplaKayit(data.ogrenciId,data.sinifId);},v=function(h){return h.hak>0?h.hak:-(h.borc||0);},yedek=S.odemeler,a=oku(),b;
  try{S.odemeler=yedek.concat([Object.assign(manuelKuralEkle(Object.assign({},data)),{id:'_dene'})]);b=oku();}finally{S.odemeler=yedek;}
  return a&&b?{once:v(a),sonra:v(b),bitis:b.hak>0?b.bitisTarih:''}:null;
}
function odEtkiYeniGoster(){
  var el=document.getElementById('od-etki-yeni');if(!el)return;var html='',eksi=false;
  try{
    var si=document.getElementById('od-sinif').value,og=document.getElementById('od-ogrenci').value;
    if(!EDIT_ODEME&&si&&og){
      var e=odemeEtkiYeni(odemeFormVeri(si,og,parseFloat(document.getElementById('od-tutar').value)||0));
      if(e){eksi=e.sonra<=0;html=L3('Ders sayısı','Lessons','Уроков')+': <b>'+(e.once<0?'−'+(-e.once):e.once)+' → '+(e.sonra<0?'−'+(-e.sonra):e.sonra)+'</b>'+(e.bitis?' · '+bitisKisa(e.bitis):'');}
    }
  }catch(x){html='';}
  var an=html+eksi;if(el.__h===an)return;el.__h=an;el.classList.toggle('eksi',eksi);el.innerHTML=html;el.style.display=html?'':'none';
}
function odEtkiSayi(v){""")
    s = _de(s, "var planla=function(){if(!EDIT_ODEME&&!(document.getElementById('od-etki')||{}).__h)return;clearTimeout(z);z=setTimeout(odEtkiGoster,30);};", "var planla=function(){clearTimeout(z);z=setTimeout(function(){odEtkiGoster();odEtkiYeniGoster();},30);};")
    s = _de(s, "var r=ac.apply(this,arguments);odEtkiGoster();return r;};", "var r=ac.apply(this,arguments);odEtkiGoster();odEtkiYeniGoster();planla();return r;};")
    return s
