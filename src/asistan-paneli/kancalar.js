import { asRender, asistanSayfaCiz } from './panel.js';
import { LANG, applyLang, ata_applyLang, t } from '../dil/ceviri.js';
import { ata_loginModeSet, loginModeSet } from '../giris/giris-ekrani.js';

/*WRAP-BASLA*/
// Dil değişince ekran yeniden çizilir

let o;

export function baslat() {
o=applyLang;
ata_applyLang(function(){const r=o.apply(this,arguments);try{const lb=document.getElementById('langBtnAs');if(lb)lb.textContent=LANG.toUpperCase();const sc=document.getElementById('asistan-screen');if(sc&&sc.style.display==='flex')asRender();if(document.getElementById('pg-asistanlar')&&document.getElementById('pg-asistanlar').classList.contains('active'))asistanSayfaCiz();}catch(e){}return r;});
// Giriş ekranı: Asistan sekmesi
(function(){const o=loginModeSet;ata_loginModeSet(function(mod){
  o(mod);
  const f=document.getElementById('login-asistan-fields');if(f)f.style.display=mod==='asistan'?'block':'none';
  const b=document.getElementById('lmode-asistan');if(b)b.classList.toggle('active',mod==='asistan');
  if(mod==='asistan')document.getElementById('login-sub-text').textContent=t('as_panel');
});})();
}
