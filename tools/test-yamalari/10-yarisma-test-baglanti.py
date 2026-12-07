# test.html: Jack & Jill düğmesi canlı yarisma.html yerine yarisma-test.html'i açar (yalnızca test).
def uygula(s):
    e = "window.open('./yarisma.html','_blank');"
    assert s.count(e) == 1
    return s.replace(e, "window.open('./yarisma-test.html','_blank');")
