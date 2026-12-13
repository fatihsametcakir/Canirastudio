"""Buton 3D/gölge tamamlama (Fatih 13 Aralık): tüm butonlarda aynı yükseltili (elevation) görünüm.
Eski `.b-ok/.b-vz/.b-nt...{box-shadow:none!important}` kuralı modal Kaydet/İptal ve ay gezgini oklarını düzleştiriyordu;
sekme/çip/filtre düğmeleri hiç gölge almıyordu. Segment kapsülü içindeki düğmeler (kayan kapsül) ve alt menü kapsam dışı."""
CSS = """<style id="buton-golge-2">
:root:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay,#og-kart-bilgi,.onay-pop) :is(.btn,.btn.b-ok,.btn.b-no,.btn.b-dk,.btn.b-in,.btn.b-nt,.btn.b-vz,.sg-chip,.tab-btn,.og-bilgi-pil,.drawer-close,#og-cins-row button,#og-siralama-row button):not(.act-seg){box-shadow:inset 0 1px 0 rgba(255,255,255,var(--b3-p)),inset 0 -2px 0 rgba(var(--b3-rgb),var(--b3-a)),0 1px 2px rgba(var(--b3-rgb),var(--b3-1)),0 6px 12px -6px rgba(var(--b3-rgb),var(--b3-2))!important}
:root:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay,#og-kart-bilgi,.onay-pop) :is(.btn,.sg-chip,.tab-btn,.og-bilgi-pil,.drawer-close,#og-cins-row button,#og-siralama-row button):active{box-shadow:inset 0 2px 4px rgba(var(--b3-rgb),.4)!important}
:root:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay,#og-kart-bilgi,.onay-pop) .btn:disabled{box-shadow:none!important}
:root:root .og-bilgi-pil{border-radius:10px!important}
@supports (corner-shape:squircle){:root:root :is(.og-bilgi-pil,.tab-btn,.sg-chip){corner-shape:squircle}}
</style>
"""
def uygula(s):
    assert s.count('</head>') >= 1
    return s.replace('</head>', CSS + '</head>', 1)
