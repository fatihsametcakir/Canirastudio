"""Asistan panelinde 'Şifre Değiştir' düğmesi (Fatih 25 Aralık 15:44; teknik adı: self-service password change).
Üst çubukta eğitmen panelindekiyle aynı 🔑 daire düğme; pencere: mevcut + yeni + tekrar. Sunucu işlemi `a_sifre` (functions/index.js)."""
import re
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:80])
    return s.replace(eski, yeni)
JS = r"""
function asSifreModal(){
  const alan=(id,ad,ac)=>`<div class="field"><label>${ad}</label><input class="eg-in" id="${id}" type="password" maxlength="60" autocomplete="${ac}"/></div>`;
  document.getElementById('m-kayit-islem-title').textContent=t('sifre_degistir');
  document.getElementById('m-kayit-islem-content').innerHTML=alan('ass-eski',t('mevcut_sifre'),'current-password')+alan('ass-yeni',t('yeni_sifre'),'new-password')+alan('ass-tekrar',t('tekrar'),'new-password')+
    `<div class="as-form-not">${L3('En az 6 karakter. Diğer cihazlardaki oturumların kapanır.','At least 6 characters. You will be signed out on other devices.','Не короче 6 символов. На других устройствах сеансы завершатся.')}</div>
    <div style="display:flex;gap:8px;margin-top:14px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="ass-kaydet" onclick="asSifreKaydet()">${t('btn_kaydet')}</button></div>`;
  openModal('m-kayit-islem');
}
async function asSifreKaydet(){
  const v=id=>document.getElementById(id).value,eski=v('ass-eski'),yeni=v('ass-yeni'),b=document.getElementById('ass-kaydet');
  if(b.disabled)return;
  if(!eski){showToast(L3('Mevcut şifreni yaz','Enter your current password','Введите текущий пароль'),'error');return;}
  if(yeni.length<6){showToast(t('en_az_6_uyari'),'error');return;}
  if(yeni!==v('ass-tekrar')){showToast(t('sifreler_eslesmiyor'),'error');return;}
  b.disabled=true;
  try{await asApi('a_sifre',{eski,yeni});closeModal('m-kayit-islem');toastGoster('✓ '+t('sifre_guncellendi'));}
  catch(e){showToast(e.message||'Hata','error');}
  b.disabled=false;
}
"""
def uygula(s):
    # eğitmen panelindeki anahtar düğmesinin aynısı
    d = re.search(r'<button class="ph-daire" onclick="egSifreModal\(false\)".*?</button>', s).group(0)
    s = _de(s, '<button class="ph-daire ph-cikis" onclick="asistanCikis()"', d.replace('egSifreModal(false)', 'asSifreModal()') + '\n      <button class="ph-daire ph-cikis" onclick="asistanCikis()"')
    s = _de(s, '@media(max-width:380px){:root:root #egitmen-screen .portal-header', '@media(max-width:380px){:root:root #asistan-screen .portal-header .portal-marka .topbar-title{flex-direction:column;align-items:flex-start;gap:0;line-height:1.05;overflow:visible}:root:root #asistan-screen .portal-header .portal-marka .topbar-title span{font-size:13px}}\n@media(max-width:380px){:root:root #egitmen-screen .portal-header')
    return _de(s, 'function asistanBaslat(){', JS.strip() + '\nfunction asistanBaslat(){')
