"""Alt menü: simge kumlaşması yönlü ve kademeli (kapsüle bakan taraf önce)."""
def uygula(s):
    a=s.index("function dagit(x){")
    b=s.index("function aktifIdx()")
    yeni='''function dagit(x){
  S.items.forEach(function(b,i){
    if(!b._nv)noktalaHazirla(b);
    if(!b._pts)return;
    var xe=x,okIdx=true;if(S.rng){xe=Math.max(S.rng.lo,Math.min(S.rng.hi,x));okIdx=i>=Math.floor(S.rng.lo)&&i<=Math.ceil(S.rng.hi);}
    var sg=xe-i,d=Math.abs(sg),a=(!okIdx||d>=1)?0:1-Math.abs(1-2*d),side=sg>=0?1:-1;
    if(a<.004){if(b._a){b._a=0;b._cv.style.display='none';b._sv.style.opacity='';b._sv.style.webkitMaskImage=b._sv.style.maskImage='';}return;}
    b._a=a;var cv=b._cv,ctx=cv.getContext('2d'),W=cv.width,H=cv.height,sz=b._sv.getBoundingClientRect().width||22,k=sz/RS*DPR,ox=W/2-RS*k/2,oy=H/2-RS*k/2;
    cv.style.display='block';cv.style.opacity='1';b._sv.style.opacity='';
    /* kapsüle bakan taraf önce dağılır: ub = dağılan bölgenin sınırı (-1..1) */
    var P=Math.max(0,Math.min(100,(1-1.5*a)*100)),F=14,m='linear-gradient(to '+(side>0?'right':'left')+',#000 '+Math.max(0,P-F)+'%,transparent '+P+'%)';
    if(P<=0)m='linear-gradient(#000,#000)',b._sv.style.opacity='0';
    if(P>0){b._sv.style.webkitMaskImage=b._sv.style.maskImage=m;}else{b._sv.style.webkitMaskImage=b._sv.style.maskImage='';}
    ctx.clearRect(0,0,W,H);ctx.fillStyle=getComputedStyle(b.querySelector('.nav-icon-wrap')).color;
    var sc=sz*.8*DPR;
    b._pts.forEach(function(p){
      var u=p.x/RS*2-1,c=(side*u+1)/2,q=(1.5*a-(1-c)-p.dl*.3)/.5;
      if(q<=0)return;q=Math.min(1,q);q=1-Math.pow(1-q,1.6);
      ctx.globalAlpha=Math.max(.15,(.45+.55*p.a)*(1-.5*q));
      ctx.beginPath();ctx.arc(ox+p.x*k+p.dx*sc*q,oy+p.y*k+p.dy*sc*q,Math.max(.4,k*.5*(.55+.5*p.a)*(1-.35*q)),0,6.2832);ctx.fill();
    });
    ctx.globalAlpha=1;
  });
}
'''
    return s[:a]+yeni+s[b:]
