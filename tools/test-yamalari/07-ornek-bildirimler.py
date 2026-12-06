JS = r'''
<script>
/* TEST: örnek (sahte) bildirimler — yalnızca ekranda görünür, veritabanına yazılmaz. Bu dosya silinince kalkar. */
(function(){
var H=3600e3;
function ornekler(c){
  var n=Date.now();
  if(c==='ogrenci_notlar')return [
    {id:'ornek-n1',ad:'Örnek Öğrenci 1',mesaj:'Bu hafta derse gelemeyeceğim, hasta oldum. (örnek bildirim)',tarih:new Date(n-H).toISOString().slice(0,10),olusturma:n-H,okundu:false},
    {id:'ornek-n2',ad:'Örnek Öğrenci 2',mesaj:'Haftaya telafi dersi var mı acaba? (örnek bildirim)',tarih:new Date(n-60*H).toISOString().slice(0,10),olusturma:n-60*H,okundu:true}];
  if(c==='kayit_basvurulari')return [{id:'ornek-k1',durum:'beklemede'}];
  if(c==='onay_talepleri')return [
    {id:'ornek-a1',tip:'genel',islem:'ogrenci_tasi',anahtar:'ornek-a1',hedefAd:'Örnek Öğrenci 1',satirlar:['Salı 19:00 → Perşembe 20:00'],farklar:[],talepEden:'ornek.yonetici@ornek.com',talepZaman:n-2*H,durum:'bekliyor'},
    {id:'ornek-a2',tip:'odeme_duz',ogrenciAd:'Örnek Öğrenci 2',sinifAd:'Cuma 19:00',farklar:[{ad:'Tutar',eski:'3.000 ₺',yeni:'2.500 ₺'}],talepEden:'ornek.yonetici@ornek.com',talepZaman:n-5*H,durum:'bekliyor'},
    {id:'ornek-a3',tip:'genel',islem:'sinif_kapat',anahtar:'ornek-a3',hedefAd:'Pazar 18:00',satirlar:[],farklar:[],talepEden:(typeof onayKendiEposta==='function'?onayKendiEposta():'')||'ben@ornek.com',talepZaman:n-8*H,durum:'bekliyor'},
    {id:'ornek-a4',tip:'odeme_sil',ogrenciAd:'Örnek Öğrenci 3',sinifAd:'Salı 19:00',eski:{tutar:3000},talepEden:'ornek.yonetici@ornek.com',talepZaman:n-70*H,durum:'onaylandi',karar:{kisi:'ornek.yonetici@ornek.com',zaman:n-60*H}},
    {id:'ornek-a5',tip:'genel',islem:'ogrenci_pasif',anahtar:'ornek-a5',hedefAd:'Örnek Öğrenci 1',satirlar:[],farklar:[],talepEden:'ornek.yonetici@ornek.com',talepZaman:n-90*H,durum:'reddedildi',karar:{kisi:'ornek.yonetici@ornek.com',zaman:n-80*H}}];
  return [];
}
var _f=window.fsTumBelgeler;
if(_f)window.fsTumBelgeler=async function(c){var r=await _f.apply(this,arguments);var o=ornekler(c);return o.length?(r||[]).concat(o):r;};
function ogId(i){var o=((typeof S!=='undefined'&&S.ogrenciler)||[])[i];return o?o.id:'ornek-og'+i;}
function olaylar(){var n=Date.now();return [
  {id:'ornek-g1',ogrenciId:ogId(0),olay:'odeme_eklendi',sinifAdi:'Salı 19:00',ozet:'3.000 ₺',kullanici:'ornek.yonetici@ornek.com',olusturma:n-2*H},
  {id:'ornek-g2',ogrenciId:ogId(1),olay:'ozel_odeme_eklendi',ozet:'1.500 ₺',kullanici:'ornek.yonetici@ornek.com',olusturma:n-4*H},
  {id:'ornek-g3',ogrenciId:ogId(2),olay:'ogrenci_eklendi',kullanici:'ornek.yonetici@ornek.com',olusturma:n-5*H},
  {id:'ornek-g4',ogrenciId:ogId(0),olay:'dondur',sinifAdi:'Perşembe 20:00',kullanici:'ornek.yonetici@ornek.com',olusturma:n-30*H},
  {id:'ornek-g5',ogrenciId:ogId(1),olay:'pasif',kullanici:'ornek.yonetici@ornek.com',olusturma:n-50*H}];}
var _bo=window.bildirimOlaylari;
if(_bo)window.bildirimOlaylari=function(tab){var g=_bo.apply(this,arguments)||[];var ol=(typeof BILDIRIM_OLAYLAR!=='undefined'&&BILDIRIM_OLAYLAR[tab])||[];
  return olaylar().filter(function(x){return ol.indexOf(x.olay)>=0;}).concat(g);};
var _bl=window.bildirimOlay;
if(_bl)window.bildirimOlay=function(id){return _bl.apply(this,arguments)||olaylar().filter(function(x){return x.id===id;})[0];};
var _ba=window.bildirimlerAc;
if(_ba)window.bildirimlerAc=function(){try{_NOTIF_N=Math.max(_NOTIF_N,1);_NOTIF_B=Math.max(_NOTIF_B,1);_NOTIF_O=Math.max(_NOTIF_O,2);}catch(e){}return _ba.apply(this,arguments);};
})();
</script>
'''
def uygula(s):
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
