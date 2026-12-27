
/* Ödemeler: 'Daha Eski Ödemeler' */
var OG_ODE_LIM=3;
(function(){
  var _o=window.openOgDetay;window.openOgDetay=function(){OG_ODE_LIM=3;return _o.apply(this,arguments);};
  var _t=window.ogDetayTab;window.ogDetayTab=function(){OG_ODE_LIM=3;return _t.apply(this,arguments);};
})();
function ogOdeDahaFazla(){OG_ODE_LIM+=10;renderOgDetay();}
