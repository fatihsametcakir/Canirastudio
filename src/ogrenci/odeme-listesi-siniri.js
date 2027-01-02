import { ekraniCiz } from '../cekirdek/cizim.js';

/* Ödemeler: 'Daha Eski Ödemeler' */
export let OG_ODE_LIM = 3;
export function ogOdeDahaFazla() {
  OG_ODE_LIM += 10;
  ekraniCiz('ogrenci-detayi');
}
/** Liste yeniden 3 ödemeyle başlar */
export function odemeSiniriSifirla() {
  OG_ODE_LIM = 3;
}
