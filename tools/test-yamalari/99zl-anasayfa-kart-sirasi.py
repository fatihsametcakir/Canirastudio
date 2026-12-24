"""Ana Sayfa: 'Pasife Alma Önerisi' Bekleyen Ödeme'nin hemen altında, Özel Ders · Eksik Ödemeler en altta. Yalnızca yerleşim. (Fatih 24 Aralık 23:58; teknik adı: card ordering / visual hierarchy)"""
def uygula(s):
    oz = s.index("  // Özel ders: ödemesi eksik paketler — ayrı çerçevede"); pa = s.index("  // Pasife alma önerisi: gecikmesi 2+ ders", oz)
    son = "  }catch(e){console.error('Pasife alma önerisi',e);}\n"; assert s.count(son) == 1
    bit = s.index(son, pa) + len(son); pasif = s[pa:bit]
    eski = '<div class="odeme-sinif-grup" style="margin-bottom:8px;overflow:hidden;--grup-renk:var(--accent);">'; assert pasif.count(eski) == 1
    pasif = pasif.replace(eski, eski.replace('margin-bottom:8px', 'margin:10px 0 8px'))
    return s[:oz] + pasif + '\n' + s[oz:pa].rstrip('\n') + '\n' + s[bit:]
