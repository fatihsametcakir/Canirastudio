
/* TEST: grup ödemesinde tutar boş gelir */
(function(){
  var tu=function(){return document.getElementById('od-tutar');};
  var _open=window.openOdemeModal;
  window.openOdemeModal=function(preOg,preSi,editId){var r=_open.apply(this,arguments);if(!editId&&!preOg&&!preSi){var e=tu();if(e)e.value='';}return r;};
  var _sc=window.odSinifChange;
  window.odSinifChange=function(){var e=tu(),cur=e?e.value:'';var r=_sc.apply(this,arguments);e=tu();if(e&&OD_BOS&&!EDIT_ODEME&&!e.disabled)e.value=cur;return r;};
  var _hd=window.odHediyeDegisti;
  window.odHediyeDegisti=function(){var e=tu(),oncekiDisabled=e&&e.disabled,prev=OD_HEDIYE_ONCEKI_TUTAR;var r=_hd.apply(this,arguments);e=tu();
    if(e&&oncekiDisabled&&!e.disabled&&OD_BOS&&!EDIT_ODEME&&!(prev&&prev!=='0'))e.value='';return r;};
})();
