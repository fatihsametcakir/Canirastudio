import { LANG } from '../dil/ceviri.js';
import { ata_yoklamaAlBaslat, yoklamaAlBaslat } from './yoklama-al.js';

let L=function(tr,en,ru){return (typeof LANG!=='undefined'&&LANG==='en')?en:(LANG==='ru'?ru:tr);};
let _y;

export function baslat() {
_y=yoklamaAlBaslat;
if(_y)ata_yoklamaAlBaslat(function(){
  var r=_y.apply(this,arguments);
  try{var l=document.getElementById('yal-liste');if(l&&!document.getElementById('yal-ust')){
    var cb=function(){return [].slice.call(l.querySelectorAll('.yal-cb'));};
    if(!cb().length)return r;
    var u=document.createElement('div');u.className='yal-ust';u.id='yal-ust';
    u.innerHTML='<div class="yal-say"></div><button type="button"></button>';
    l.parentNode.insertBefore(u,l);
    var say=u.firstChild,btn=u.lastChild;
    var guncelle=function(){var a=cb(),n=a.filter(function(x){return x.checked;}).length;
      say.textContent=n+' / '+a.length+' '+L('geldi','present','пришли');
      btn.textContent=(n===a.length)?L('Hiçbiri','None','Никто'):L('Hepsi geldi','All present','Все пришли');};
    btn.onclick=function(){var a=cb(),hepsi=a.every(function(x){return x.checked;});a.forEach(function(x){x.checked=!hepsi;});guncelle();};
    l.addEventListener('change',guncelle);guncelle();
  }}catch(e){}
  return r;});
}
