import { EDIT_ODEME } from '../cekirdek/durum.js';
import {
  OD_BOS, OD_HEDIYE_ONCEKI_TUTAR, ata_odHediyeDegisti, ata_odSinifChange, ata_openOdemeModal, odHediyeDegisti,
  odSinifChange, openOdemeModal,
} from './odeme-formu.js';

/* TEST: grup ödemesinde tutar boş gelir */

let tu=function(){return document.getElementById('od-tutar');};
let _open;
let _sc;
let _hd;

export function baslat() {
_open=openOdemeModal;
ata_openOdemeModal(function(preOg,preSi,editId){var r=_open.apply(this,arguments);if(!editId&&!preOg&&!preSi){var e=tu();if(e)e.value='';}return r;});
_sc=odSinifChange;
ata_odSinifChange(function(){var e=tu(),cur=e?e.value:'';var r=_sc.apply(this,arguments);e=tu();if(e&&OD_BOS&&!EDIT_ODEME&&!e.disabled)e.value=cur;return r;});
_hd=odHediyeDegisti;
ata_odHediyeDegisti(function(){var e=tu(),oncekiDisabled=e&&e.disabled,prev=OD_HEDIYE_ONCEKI_TUTAR;var r=_hd.apply(this,arguments);e=tu();
    if(e&&oncekiDisabled&&!e.disabled&&OD_BOS&&!EDIT_ODEME&&!(prev&&prev!=='0'))e.value='';return r;});
}
