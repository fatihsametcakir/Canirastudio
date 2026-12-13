const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();
for(const th of ['white','varsayilan']){
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});const p=await ctx.newPage();
await p.addInitScript((th)=>{try{localStorage.setItem('aktif_tema',th)}catch(e){};const st=window.setTimeout;window.setTimeout=function(f,d){if(d===2200)return 0;return st.apply(this,arguments)};},th);
await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('file:'))return r.continue();if(/fonts\.googleapis/.test(u))return r.fulfill({contentType:'text/css',body:fs.readFileSync('/tmp/claude-0/fonts/fonts.css','utf8')});return r.abort()});
const cdp=await ctx.newCDPSession(p);
await p.goto('file:///home/claude/canirastudio/'+(process.argv[2]||'index')+'.html',{waitUntil:'commit'});
await p.waitForTimeout(4500);
console.log(th,await p.evaluate(()=>!!document.getElementById('splash')));
const r=await cdp.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('/tmp/spt/'+(process.argv[2]||'index')+'_'+th+'.png',Buffer.from(r.data,'base64'));
await ctx.close();}
await b.close()})();
