import { ata_confirm_, confirm_ } from './pencere.js';
import { odemeSatirSigdir } from './sigdirma.js';

export function baslat() {
var c=confirm_;if(!c)return;ata_confirm_(function(){var r=c.apply(this,arguments);try{setTimeout(function(){if(odemeSatirSigdir)odemeSatirSigdir();},30);}catch(e){}return r;});
}
