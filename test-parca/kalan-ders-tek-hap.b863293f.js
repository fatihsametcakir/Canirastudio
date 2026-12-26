
function manuelKisa(h,parantez){
  const m=h&&h.manuel;if(!(m>0)||h.hak==null)return'';
  const w=({en:['package','manual'],ru:['пакет','вручную']})[LANG]||['paket','manuel'];
  const s=Math.max(0,h.hak-m)+' '+w[0]+' + '+m+' '+w[1];
  return parantez?'('+s+')':s;
}
function bitisKisa(d){
  if(!d)return'—';
  try{const dt=new Date(d+'T00:00:00');return L3('Bitiş','Ends','Окончание')+': '+dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});}catch(e){return d;}
}
function kalanDersMetni(h,gh){
  const mk=manuelKisa(h,true);
  return L3('Kalan ders','Lessons left','Осталось уроков')+': '+hakGoster(h,gh)+(mk?' '+mk:'');
}
