import { CUR_KAYIT, CUR_SINIF, S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { donmaPlan } from '../hesap/dondurma-kurallari.js';
import { ata_ogDetayDondurKayit, ogDetayDondurKayit } from './detay-islemleri.js';
import { ata_toggleDondur, toggleDondur } from './dondurma.js';
import { ata_ogrenciPasifeAlAkis, ogrenciPasifeAlAkis } from './ogrenci-durumu.js';
import { showToast } from '../ortak/bildirim-kutusu.js';

function donukKayitVar(og){return S.siniflar.some(function(si){return (si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(function(k){return k.ogrenciId===og.id&&(k.donduruldu||donmaPlan(og.id,si.id));});});}
let _p;
function pasifDondurEngel(ogId,k){
    var og=S.ogrenciler.find(function(o){return o.id===ogId;});
    if(og&&og.durum==='pasif'&&!(k&&k.donduruldu)){showToast(L3('Pasif öğrenci dondurulamaz. Önce aktife alın.','An inactive student can’t be frozen. Activate first.','Неактивного ученика нельзя заморозить. Сначала активируйте.'),'error');return true;}
    return false;
  }
let _t;
let _d;

export function baslat() {
_p=ogrenciPasifeAlAkis;
ata_ogrenciPasifeAlAkis(function(id){
    var og=S.ogrenciler.find(function(o){return o.id===id;});
    if(og&&donukKayitVar(og)){showToast(L3('Dondurulmuş öğrenci pasife alınamaz. Önce çözün.','A frozen student can’t be made inactive. Unfreeze first.','Замороженного ученика нельзя сделать неактивным. Сначала разморозьте.'),'error');return;}
    return _p.apply(this,arguments);
  });
_t=toggleDondur;
ata_toggleDondur(async function(){
    var si=S.siniflar.find(function(s){return s.id===CUR_SINIF;});var k=si&&si.kayitlar.find(function(x){return x.id===CUR_KAYIT;});
    if(k&&pasifDondurEngel(k.ogrenciId,k))return;
    return _t.apply(this,arguments);
  });
_d=ogDetayDondurKayit;
ata_ogDetayDondurKayit(function(siId,kayitId){
    var si=S.siniflar.find(function(x){return x.id===siId;});var k=si&&si.kayitlar.find(function(x){return x.id===kayitId;});
    if(k&&pasifDondurEngel(k.ogrenciId,k))return;
    return _d.apply(this,arguments);
  });
}
