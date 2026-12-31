// Açılıştaki taçların önceden çizilen dönüş karelerini üreten sahne (acilis/taclar.js ile aynı kamera, ışık, model). Çalıştırma: tools/tac-film/uret.py
import * as THREE from 'three';
import { tacMalzemeleri, yansimaOrtami } from '../../src/acilis/tac-malzemeleri.js';
import { tacModeli } from '../../src/acilis/tac-modeli.js';
let sd=7;Math.random=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
const W=390,H=150,cv=document.createElement('canvas');document.body.appendChild(cv);
const r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});
r.setPixelRatio(4);r.setSize(W,H,false);r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
const scene=new THREE.Scene();scene.environment=yansimaOrtami(THREE,r);scene.add(new THREE.AmbientLight(0xffffff,.45));
const dl=new THREE.DirectionalLight(0xfff1cf,2.2);dl.position.set(-3,5,6);scene.add(dl);
const cam=new THREE.PerspectiveCamera(25,W/H,.1,50);cam.position.set(0,0,7);
const tac=tacModeli(THREE,tacMalzemeleri(THREE));
const yuva=(kral,x)=>{const t=new THREE.Group(),d=new THREE.Group();t.rotation.order='ZXY';t.rotation.set(.2,0,THREE.MathUtils.degToRad(kral?30:-30));d.add(tac(kral));t.add(d);t.position.set(x,-.1,0);t.scale.setScalar(.88);scene.add(t);return[t,d]};
const K=yuva(true,-1.75),Q=yuva(false,1.75);
const o=document.createElement('canvas');o.width=W*2;o.height=H*2;const c=o.getContext('2d');c.imageSmoothingQuality='high';
window.kare=(kim,aci)=>{K[0].visible=kim!=='q';Q[0].visible=kim!=='k';K[1].rotation.y=-aci;Q[1].rotation.y=aci;r.render(scene,cam);c.clearRect(0,0,W*2,H*2);c.drawImage(cv,0,0,W*2,H*2);return o.toDataURL('image/png')};window.hazir=1;
