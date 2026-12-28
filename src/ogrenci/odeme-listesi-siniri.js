import { ata_ogDetayTab, ata_openOgDetay, ogDetayTab, openOgDetay, renderOgDetay } from './ogrenci-detayi.js';

/* Ödemeler: 'Daha Eski Ödemeler' */
export let OG_ODE_LIM=3;
let _o;
let _t;
export function ogOdeDahaFazla(){OG_ODE_LIM+=10;renderOgDetay();}

export function baslat() {
_o=openOgDetay;
ata_openOgDetay(function(){OG_ODE_LIM=3;return _o.apply(this,arguments);});
_t=ogDetayTab;
ata_ogDetayTab(function(){OG_ODE_LIM=3;return _t.apply(this,arguments);});
}
