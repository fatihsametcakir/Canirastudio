"""Özel Dersler takvimi ve Aylık Gelir Trendi grafiğinin gri zeminini kaldırır (Fatih 13 Aralık; yalnızca görünüm, test'te onay bekler)."""
CSS = """<style id="gri-zemin-kaldir">
/* Özel Dersler takvimi + Aylık Gelir Trendi grafiği: gri zemin yok, yalnızca ince çerçeve kalır */
:root:root:root #ozel-takvim-blok .yatay-kaydirma-alani{--ot-zemin:transparent;background:transparent!important}
:root:root:root[data-acik="1"] #ozel-takvim-blok .yatay-kaydirma-alani{--ot-zemin:transparent;background:transparent!important}
:root:root:root #ozel-takvim-blok .ot-kose,:root:root:root #ozel-takvim-blok .ot-saat-label{background:var(--bg)!important}
:root:root:root #pg-gelir-trend .gelir-chart-wrap,:root:root:root[data-acik="1"] #pg-gelir-trend .gelir-chart-wrap{background:transparent!important}
</style>
"""
def uygula(s):
    assert 'id="gri-zemin-kaldir"' not in s
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
