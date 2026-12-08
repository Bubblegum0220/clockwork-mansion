import * as THREE from 'three'
// Procedural textures via Canvas
function canvasTex(w:number,h:number,draw:(c:CanvasRenderingContext2D,w:number,h:number)=>void,rx=1,ry=1){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d')!;draw(ctx,w,h);
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;return t
}
export const woodTex=()=>canvasTex(256,256,(c,w,h)=>{c.fillStyle='#6b4423';c.fillRect(0,0,w,h);for(let i=0;i<70;i++){c.strokeStyle=`rgba(${30+Math.random()*40},${18+Math.random()*22},8,${.25+Math.random()*.3})`;c.lineWidth=1+Math.random()*3;c.beginPath();const y=Math.random()*h;c.moveTo(0,y);c.bezierCurveTo(w*.3,y+6,w*.6,y-6,w,y);c.stroke()}for(let i=0;i<8;i++){c.fillStyle='rgba(0,0,0,.18)';c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,8,4,0,0,7);c.fill()}},2,2)
export const wallTex=()=>canvasTex(256,256,(c,w,h)=>{c.fillStyle='#3d4458';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,220,150,.07)';for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){c.fillRect(x+((y/32)%2)*16,y,14,2)}for(let i=0;i<500;i++){c.fillStyle=`rgba(0,0,0,${Math.random()*.15})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}},3,2)
export const metalMat=new THREE.MeshStandardMaterial({color:0x8a8f98,metalness:.85,roughness:.38})
export const brassMat=new THREE.MeshStandardMaterial({color:0xc9973f,metalness:.9,roughness:.3})
export const darkMetal=new THREE.MeshStandardMaterial({color:0x3a3d44,metalness:.8,roughness:.5})
export const woodMat=()=>new THREE.MeshStandardMaterial({map:woodTex(),bumpMap:woodTex(),bumpScale:.4,roughness:.82})
export const paperMat=new THREE.MeshStandardMaterial({color:0xefe3c2,roughness:.95})

function bevelBox(w:number,h:number,d:number,mat:THREE.Material){
  // Box with edge trim to avoid plain-box look
  const g=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.castShadow=m.receiveShadow=true;g.add(m)
  const trim=new THREE.Mesh(new THREE.BoxGeometry(w*1.02,Math.min(.06,h*.12),d*1.02),brassMat);trim.position.y=h/2;g.add(trim)
  const trim2=trim.clone();trim2.position.y=-h/2;g.add(trim2);return g
}
export function createDesk(){
  const g=new THREE.Group();const wood=woodMat()
  const top=bevelBox(2.4,.12,1.1,wood);top.position.y=.78;g.add(top)
  for(const sx of[-1,1]){const leg=bevelBox(.9,.72,.95,wood);leg.position.set(sx*.7,.38,0);g.add(leg)}
  // drawer (separate, pivot for sliding) named
  const drawer=new THREE.Group();drawer.name='drawer'
  const db=new THREE.Mesh(new THREE.BoxGeometry(.78,.22,.8),wood);db.castShadow=true;drawer.add(db)
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.06,.015,8,20),brassMat);handle.position.set(0,0,.43);drawer.add(handle)
  drawer.position.set(.7,.55,.1);g.add(drawer)
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.03,12,12),brassMat);knob.position.set(.7,.55,.55);g.add(knob)
  return g
}
export function createBookshelf(){
  const g=new THREE.Group();const wood=woodMat()
  // hollow frame: sides, top, back, shelf boards (books must sit visibly on shelves)
  for(const sx of[-1,1]){const side=new THREE.Mesh(new THREE.BoxGeometry(.08,2.4,.4),wood);side.position.set(sx*1.06,1.2,0);side.castShadow=true;g.add(side)}
  const topB=new THREE.Mesh(new THREE.BoxGeometry(2.2,.08,.4),wood);topB.position.set(0,2.4,0);g.add(topB)
  const backB=new THREE.Mesh(new THREE.BoxGeometry(2.2,2.4,.04),wood);backB.position.set(0,1.2,-.18);g.add(backB)
  for(let s=0;s<4;s++){const sh=new THREE.Mesh(new THREE.BoxGeometry(2.1,.06,.38),wood);sh.position.set(0,.06+s*.62,0);g.add(sh)}
  const colors=[0x8b2323,0x23408b,0x23733a,0xbfa02a,0x5b2a6e,0x7a4a21]
  const bookGeo=new THREE.BoxGeometry(.11,.34,.24)
  const mats=colors.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.8}))
  const inst=new THREE.InstancedMesh(bookGeo,mats[0],1) // placeholder to satisfy instancing pattern
  inst.count=0;g.add(inst)
  let idx=0
  for(let shelf=0;shelf<3;shelf++)for(let i=0;i<13;i++){
    const b=new THREE.Mesh(bookGeo,mats[(idx++)%mats.length]);b.castShadow=true
    b.position.set(-.9+i*.145,.26+shelf*.62,0.02);b.rotation.z=(Math.random()-.5)*.04;g.add(b)
  }
  return g
}
export function gearGeometry(teeth=12,radius=.32,tooth=.09,depth=.09){
  const shape=new THREE.Shape();const inner=radius,outer=radius+tooth
  for(let i=0;i<teeth;i++){const a0=(i/teeth)*Math.PI*2,a1=a0+.18,a2=a0+.32,a3=a0+.5
    const pts: Array<[number,number]> = [[inner,a0],[outer,a1],[outer,a2],[inner,a3]]
    for(const pair of pts){const r=pair[0], a=pair[1]; const x=Math.cos(a)*r,y=Math.sin(a)*r; if(i===0&&a===a0)shape.moveTo(x,y); else shape.lineTo(x,y)}}
  shape.closePath();const hole=new THREE.Path();hole.absarc(0,0,radius*.28,0,Math.PI*2,true);shape.holes.push(hole)
  const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:1});geo.center();return geo
}
export function createGear(teeth=12,r=.32,mat:THREE.Material=brassMat){const m=new THREE.Mesh(gearGeometry(teeth,r),mat);m.castShadow=true;return m}
export function createGrandfatherClock(){
  const g=new THREE.Group();const wood=woodMat();const body=bevelBox(.7,2.2,.4,wood);body.position.y=1.1;g.add(body)
  const face=new THREE.Mesh(new THREE.CylinderGeometry(.26,.26,.05,32),paperMat);face.rotation.x=Math.PI/2;face.position.set(0,1.85,.21);g.add(face)
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.26,.025,10,32),brassMat);ring.position.set(0,1.85,.23);g.add(ring)
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const tick=new THREE.Mesh(new THREE.BoxGeometry(.02,.06,.01),darkMetal);tick.position.set(Math.sin(a)*.2,1.85+Math.cos(a)*.2,.24);tick.rotation.z=-a;g.add(tick)}
  const hour=new THREE.Mesh(new THREE.BoxGeometry(.025,.14,.01),darkMetal);hour.position.set(0,1.9,.25);g.add(hour)
  const min=new THREE.Mesh(new THREE.BoxGeometry(.018,.2,.01),darkMetal);min.rotation.z=-Math.PI/3;min.position.set(.04,1.88,.25);g.add(min)
  // pendulum pivot at top
  const pend=new THREE.Group();pend.name='pendulum';pend.position.set(0,1.45,0)
  const rod=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.8,8),brassMat);rod.position.y=-.4;pend.add(rod)
  const bob=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.03,24),brassMat);bob.rotation.x=Math.PI/2;bob.position.y=-.8;pend.add(bob);g.add(pend)
  const glass=new THREE.Mesh(new THREE.BoxGeometry(.4,.95,.02),new THREE.MeshStandardMaterial({color:0xbfe3ff,transparent:true,opacity:.18,roughness:.1,metalness:.2}));glass.position.set(0,.85,.21);g.add(glass)
  return g
}
export function createLamp(){
  const g=new THREE.Group()
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(.09,.19,.22,20,1,true),new THREE.MeshStandardMaterial({color:0xffb45e,emissive:0xff8c2a,emissiveIntensity:.7,side:THREE.DoubleSide,roughness:.6}))
  shade.position.y=.42;g.add(shade)
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.045,12,12),new THREE.MeshStandardMaterial({color:0xffe6b0,emissive:0xffc766,emissiveIntensity:2}));bulb.position.y=.36;g.add(bulb)
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.02,.03,.3,10),brassMat);stem.position.y=.15;g.add(stem)
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.04,20),brassMat);base.position.y=.02;g.add(base)
  const light=new THREE.PointLight(0xffb45e,18,9,1.8);light.position.y=.45;light.castShadow=false;g.add(light)
  return g
}
export function createWorkbench(){
  const g=new THREE.Group();const wood=woodMat();const top=bevelBox(2.6,.12,1.1,wood);top.position.y=.85;g.add(top)
  for(const sx of[-1,1])for(const sz of[-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.09,.85,.09),wood);leg.position.set(sx*1.15,.42,sz*.45);leg.castShadow=true;g.add(leg)}
  const vice=new THREE.Group();const vb=new THREE.Mesh(new THREE.BoxGeometry(.28,.2,.24),darkMetal);vb.castShadow=true;vice.add(vb);vice.position.set(-.9,1.0,.2);g.add(vice)
  return g
}
export function createBigClock(){
  const g=new THREE.Group()
  const face=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.18,48),paperMat);face.rotation.x=Math.PI/2;g.add(face)
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.5,.09,12,48),brassMat);g.add(ring)
  const ticks=new THREE.InstancedMesh(new THREE.BoxGeometry(.05,.22,.03),darkMetal,12);const d=new THREE.Object3D()
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;d.position.set(Math.sin(a)*1.28,Math.cos(a)*1.28,.11);d.rotation.z=-a;d.updateMatrix();ticks.setMatrixAt(i,d.matrix)}g.add(ticks)
  const hour=new THREE.Group();hour.name='hourHand';const hm=new THREE.Mesh(new THREE.BoxGeometry(.09,.75,.04),darkMetal);hm.position.y=.32;hour.add(hm);hour.position.z=.13;g.add(hour)
  const min=new THREE.Group();min.name='minHand';const mm=new THREE.Mesh(new THREE.BoxGeometry(.06,1.1,.04),darkMetal);mm.position.y=.48;min.add(mm);min.position.z=.15;g.add(min)
  return g
}
export function createChair(){const g=new THREE.Group();const wood=woodMat();const seat=bevelBox(.5,.06,.5,wood);seat.position.y=.46;g.add(seat);const back=bevelBox(.5,.6,.06,wood);back.position.set(0,.82,-.22);g.add(back);for(const sx of[-1,1])for(const sz of[-1,1]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.025,.03,.46,8),wood);l.position.set(sx*.21,.23,sz*.21);g.add(l)}return g}
export function createSafe(){const g=new THREE.Group();const body=bevelBox(.8,.8,.6,darkMetal);g.add(body);const door=new THREE.Group();door.name='safeDoor';door.position.set(-.4,0,.3);const dp=new THREE.Mesh(new THREE.BoxGeometry(.78,.78,.06),metalMat);dp.position.x=.39;dp.castShadow=true;door.add(dp);const dial=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.04,20),brassMat);dial.rotation.x=Math.PI/2;dial.position.set(.39,0,.06);door.add(dial);g.add(door);return g}
export const MODEL_FACTORIES:{[k:string]:()=>THREE.Group}={desk:createDesk,bookshelf:createBookshelf,grandfatherClock:createGrandfatherClock,lamp:createLamp,workbench:createWorkbench,bigClock:createBigClock,chair:createChair,safe:createSafe,gear:()=>{const g=new THREE.Group();g.add(createGear());return g}}
