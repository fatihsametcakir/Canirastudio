import json,re,sys
L=sys.argv[1]
d=json.load(open('/tmp/cr-all-%s.json'%L))
en=set()
for l in open('/usr/share/hunspell/en_US.dic',encoding='utf8',errors='ignore').read().split('\n')[1:]:
    w=l.split('/')[0].strip().lower()
    if w: en.add(w)
def ok(w):
    if w in en: return True
    for suf in ['s','es','ed','ing','ly','er','ers','est','d','ies','ied','ness','ment','ments','al','ions','ion','able']:
        if w.endswith(suf):
            b=w[:-len(suf)]
            if b in en or b+'e' in en or (suf in('ies','ied') and b+'y' in en) or (len(b)>2 and b[-1]==b[-2] and b[:-1] in en): return True
    return False
flag=[]
for t,bag in d:
    if L=='ru' and not re.search('[A-Za-z]{3}',t): continue
    ws=re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşüı]{3,}",t)
    bad=[w for w in ws if not ok(w.lower())]
    if L=='en' and bad or L=='ru' and bad:
        flag.append((t,bad,bag))
for t,b,bag in flag: print(repr(t[:110]),b[:4],bag[:22])
print(len(flag),'/',len(d))
