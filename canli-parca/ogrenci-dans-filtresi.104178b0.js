
/* Öğrenciler: dans türü süzgeci (99xzg) */
(function(){
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}
  /* Kayıtlı öğrencisi olan açık sınıfların dans türleri */
  function turler(){
    var kul={};
    S.siniflar.forEach(function(x){
      if((x.durum||'aktif')==='pasif')return;
      if(!(x.kayitlar||[]).length)return;
      kul[dansTuruId(x)]=1;
    });
    return kul;
  }
  window.ogDansGoster=function(){return Object.keys(turler()).length>1;};
  window.setOgDans=function(v){OG_DANS=v;renderOgrenciler();};
  window.ogDansKutu=function(){
    var kutu=document.getElementById('og-dans-kutu'),ds=document.getElementById('og-dans-sel');
    if(!kutu||!ds)return;
    var goster=window.ogDansGoster();
    if(!goster)OG_DANS='hepsi';
    var kul=turler();
    if(OG_DANS!=='hepsi'&&!kul[OG_DANS])OG_DANS='hepsi';
    var html='<option value="hepsi">'+esc(L3('Tüm dans türleri','All dance types','Все типы танца'))+'</option>'+
      dansListe().filter(function(d){return kul[d.id];}).map(function(d){return '<option value="'+esc(d.id)+'">'+esc(dansAdCevir(d.ad))+'</option>';}).join('');
    if(ds.__html!==html){ds.innerHTML=html;ds.__html=html;}
    if(ds.value!==OG_DANS)ds.value=OG_DANS;
    var act=OG_DANS!=='hepsi';
    if(ds.classList.contains('og-durum-act')!==act)ds.classList.toggle('og-durum-act',act);
    var d=goster?'block':'none';
    if(kutu.style.display!==d)kutu.style.display=d;
  };
})();
