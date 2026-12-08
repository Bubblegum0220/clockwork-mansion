import * as THREE from 'three'
import { createDesk, createBookshelf, createGrandfatherClock, createLamp, createWorkbench, createBigClock, createChair, createSafe, createGear, woodMat, wallTex, brassMat, darkMetal, metalMat, paperMat} from './models'
import { AudioEngine} from './audio'

const $=(id:string)=>document.getElementById(id)!
const audio=new AudioEngine()
// ---------- Loading progress (fake but tied to init steps) ----------
let loadPct=0; const setLoad=(p:number)=>{loadPct=p; $('load-fill').style.width=p+'%'; $('load-pct').textContent=p+'%'}

// ---------- State ----------
export interface GameState{ inv:string[]; selected:string|null; flags:Record<string,boolean>; nums:Record<string,number>; docs:string[]; hintStage:Record<string,number>; pos:[number,number,number]; yaw:number; startTime:number; ending:string|null}
const defaultState=():GameState=>({inv:[],selected:null,flags:{},nums:{lampRot:0,valveRot:0},docs:[],hintStage:{},pos:[0,1.7,2.8],yaw:0.12,startTime:Date.now(),ending:null})
let S:GameState=defaultState()
const save=()=>{try{localStorage.setItem('clockwork-save-v1',JSON.stringify(S))}catch{}}
const loadSave=()=>{try{const r=localStorage.getItem('clockwork-save-v1'); if(r){S={...defaultState(),...JSON.parse(r)}; return true}}catch{} return false}
const has=(i:string)=>S.inv.includes(i)
const give=(i:string)=>{if(!has(i)){S.inv.push(i); renderInv(); toast(`を手に入れた`); audio.success(); save()}}
const remove=(i:string)=>{S.inv=S.inv.filter(x=>x!==i); if(S.selected===i)S.selected=null; renderInv()}

const ITEMS:Record<string,{name:string;ico:string;desc:string}>={
brassKey:{name:'真鍮の鍵',ico:'🗝️',desc:'小さな真鍮の鍵。柄に「書斎」と刻まれている。裏側に細い溝がある。'},
screwdriver:{name:'ドライバー',ico:'🪛',desc:'職人のドライバー。先端は少し摩耗している。'},
smallGear:{name:'小歯車',ico:'⚙️',desc:'12枚歯の小歯車。油の匂いがする。'},
fuse:{name:'ヒューズ',ico:'🔌',desc:'ガラス管ヒューズ。フィラメントは切れていない。'},
largeGear:{name:'大歯車',ico:'⚙️',desc:'24枚歯の大歯車。重い。'},
gearUnit:{name:'歯車ユニット',ico:'⚙️',desc:'小歯車と大歯車を組み合わせたユニット。噛み合いが完璧だ。'},
crank:{name:'クランクハンドル',ico:'🎛️',desc:'機械から外れたクランク。塔の扉を開ける形をしている。'},
valve:{name:'バルブハンドル',ico:'☸️',desc:'赤いバルブハンドル。オルゴールの中に隠されていた。'},
weight:{name:'振り子の錘',ico:'🔔',desc:'真鍮製の重い錘。裏に「R.T.」の刻印。'},
truthLetter:{name:'真相の手紙',ico:'✉️',desc:'絵画の裏に隠されていた手紙。真実が書かれている。'},
}
const DOCS:Record<string,{title:string;text:string}>={
letter1:{title:'机上の手紙',text:'「助手へ。私が消えたら、この屋敷の時計をすべて止めてくれ。\nただし塔の時計だけは、午前二時に再び動かすこと。\nそれがこの家との約束だ。\n\n娘の誕生日の引き出しだけは、どうか開けないでほしい。\n……いや、必要なら開けてくれ。誕生日は7月15日、\nあの子が生まれた日だ。 ― 時任零一」'},
poem:{title:'手紙の裏の詩',text:'「赤き夕焼け、青き海\n緑の丘に、黄の月\n本は色の順に眠る」\n\n※本の背には色名の文字も刻まれている。'},
diary:{title:'工房の日誌',text:'「オルゴールの鍵は 3 - 1 - 4。\n音が分からなくても、盤面の数字を見ればよい。\n蒸気管の先に振り子の錘を置いた。熱いからバルブを閉めてから取れ。\n塔の扉はクランクで開く。 ― R.T.」'},
noteTower:{title:'塔のメモ',text:'「すべての時計は職人の死んだ時刻で止まっているのではない。\n塔の時計を『午前二時』に合わせ、振り子に錘を付けよ。\n時計が鳴れば、玄関の仕掛け扉は開く。」'},
truth:{title:'真相の手紙',text:'「真実を記す。私は失踪したのではない。\n娘を事故で失ったあの日、午前二時、私は屋敷の時計をすべて止めた。\n塔の時計が再び午前二時を告げるとき、私は塔の隠し部屋で眠っている。\n起こさないでほしい。ただ、扉を開けて、外の空気を入れてくれ。\nそれで私は成仏できる。 ― 時任零一」'},
}
const HINTS:Record<string,string[]>={
p1:['机の上をよく見て','ランプの光の下を探して','机の上の光る小さな鍵を調べよう'],
p2:['机上の手紙を読み直して（文書ボタン）','娘の誕生日は7月15日','暗証は 0715'],
p3:['手紙裏の詩の色の順','赤→青→緑→黄','その順に本棚の本を選ぼう'],
p4:['ランプは調べるたびに回る','ランプの影を壁に映して','ランプを3回調べて、数字は284'],
p5:['影で見た3桁の数字','金庫は書斎の隅','284 を入力'],
p6:['真鍮の鍵を持っているか確認','インベントリで鍵を選んでから扉','鍵を選択→書斎の東の扉を調べる'],
p7:['工房の入口近くの配電盤','ヒューズを選んで配電盤','ヒューズ選択→配電盤を調べる'],
p8:['作業台の大歯車を拾う','インベントリの「合成」で小＋大','歯車ユニットを工房の機械に取り付ける'],
p9:['工房の日誌の数字','オルゴールの盤面にも数字がある','3 → 1 → 4 の順に押す'],
p10:['蒸気の先に錘がある','バルブハンドルを付けて回す','ハンドル使用後、バルブを3回調べる'],
p11:['すべての手紙が示す時刻','タイトルにもある時刻','塔の時計を 02:00 に合わせる'],
p12:['振り子に錘を取り付ける','錘を選んで振り子を調べる','錘取付→時計始動→南の玄関扉へ'],
}
const PUZZLE_ORDER=['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12']
const PUZZLE_DONE:Record<string,()=>boolean>={
p1:()=>has('brassKey')||!!S.flags.usedKey, p2:()=>has('screwdriver')||!!S.flags.drawerOpen, p3:()=>!!S.flags.booksSolved, p4:()=>!!S.flags.shadowSeen, p5:()=>!!S.flags.safeOpen, p6:()=>!!S.flags.studyDoorOpen, p7:()=>!!S.flags.powerOn, p8:()=>!!S.flags.gearInstalled, p9:()=>!!S.flags.musicSolved, p10:()=>has('weight')||!!S.flags.weightInstalled, p11:()=>!!S.flags.timeSet, p12:()=>!!S.flags.clockStarted,
}
function currentPuzzle(){for(const p of PUZZLE_ORDER) if(!PUZZLE_DONE[p]()) return p; return 'p12'}

// ---------- Three setup ----------
setLoad(10)
const canvas=$('game') as HTMLCanvasElement
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.45
renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x0a0e1a); scene.fog=new THREE.FogExp2(0x0a0e1a,.014)
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,120)
let yaw=S.yaw,pitch=0
const player=new THREE.Vector3(...S.pos)
scene.add(new THREE.AmbientLight(0xffe0b8,.5))
scene.add(new THREE.HemisphereLight(0x8fa8d8,0x332211,.65))
// warm ceiling lights per room (study & tower lit; workshop main light comes with power, lamps still glow)
for(const [lx,lz,li] of [[0,0,26],[30,0,22]] as const){const pl=new THREE.PointLight(0xffb45e,li,20,1.4); pl.position.set(lx,3.6,lz); pl.castShadow=(lx===0); if(pl.castShadow){pl.shadow.mapSize.set(1024,1024)} scene.add(pl)}
const moon=new THREE.DirectionalLight(0x7fa8ff,.5); moon.position.set(-10,20,8); scene.add(moon)

function room(cx:number,cz:number,w:number,d:number,h=4.2){
const g=new THREE.Group()
const floor=new THREE.Mesh(new THREE.PlaneGeometry(w,d),woodMat()); floor.rotation.x=-Math.PI/2; floor.position.set(cx,0,cz); floor.receiveShadow=true; g.add(floor)
const ceil=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({color:0x2a241c,roughness:.9})); ceil.rotation.x=Math.PI/2; ceil.position.set(cx,h,cz); g.add(ceil)
const wallMat=new THREE.MeshStandardMaterial({map:wallTex(),roughness:.92})
const mkWall=(x:number,z:number,ry:number,len:number)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(len,h),wallMat); m.position.set(x,h/2,z); m.rotation.y=ry; m.receiveShadow=true; g.add(m)}
mkWall(cx,cz-d/2,0,w); mkWall(cx,cz+d/2,Math.PI,w)
// side walls are handled by global dividers where needed, still add outer
mkWall(cx-w/2,cz,Math.PI/2,d); mkWall(cx+w/2,cz,-Math.PI/2,d)
// skirting / trim for detail
const rug=new THREE.Mesh(new THREE.PlaneGeometry(w*.5,d*.45),new THREE.MeshStandardMaterial({color:0x5e1f24,roughness:1})); rug.rotation.x=-Math.PI/2; rug.rotation.z=.02; rug.position.set(cx,.01,cz); rug.receiveShadow=true; g.add(rug)
scene.add(g); return g
}
room(0,0,14,10); room(15,0,16,10); room(30,0,14,12,6)
setLoad(30)

// dynamic refs
const dyn:Record<string,THREE.Object3D>={}
function place(obj:THREE.Object3D,x:number,y:number,z:number,ry=0,name=''){obj.position.set(x,y,z);obj.rotation.y=ry;if(name)dyn[name]=obj;scene.add(obj);return obj}
// Study furniture
place(createDesk(),-2,0,-3.4,0,'desk')
place(createBookshelf(),-5.2,0,-4.55,0)
place(createGrandfatherClock(),5.2,0,-4.4,0)
place(createSafe(),5.6,.42,-4.2,0,'safe')
place(createChair(),-1.2,0,-2.2,2.6)
const deskLamp=place(createLamp(),-3.1,.84,-3.9,0,'lamp')
// small key visual
const keyMesh=new THREE.Group(); const kr=new THREE.Mesh(new THREE.TorusGeometry(.05,.014,8,20),brassMat); keyMesh.add(kr); const kb=new THREE.Mesh(new THREE.BoxGeometry(.1,.02,.03),brassMat); kb.position.x=.08; keyMesh.add(kb); keyMesh.position.set(-2,.92,-3.4); keyMesh.rotation.x=-Math.PI/2; scene.add(keyMesh); dyn['key']=keyMesh
// painting
const painting=new THREE.Group(); const pf=new THREE.Mesh(new THREE.BoxGeometry(1.1,.85,.06),brassMat); painting.add(pf); const pc=new THREE.Mesh(new THREE.PlaneGeometry(.95,.7),new THREE.MeshStandardMaterial({color:0x24344d,roughness:.7})); pc.position.z=.04; painting.add(pc); painting.position.set(3,1.9,-4.92); scene.add(painting); dyn['painting']=painting
// shadow number plane (hidden)
const shadowTexC=document.createElement('canvas'); shadowTexC.width=256; shadowTexC.height=128; const sctx=shadowTexC.getContext('2d')!; sctx.fillStyle='rgba(0,0,0,0)'; sctx.fillRect(0,0,256,128); sctx.font='bold 84px serif'; sctx.fillStyle='rgba(10,10,10,0.92)'; sctx.textAlign='center'; sctx.fillText('284',128,92)
const shadowPlane=new THREE.Mesh(new THREE.PlaneGeometry(1.4,.7),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowTexC),transparent:true,opacity:0})); shadowPlane.position.set(-.5,1.8,-4.93); scene.add(shadowPlane)
// doors (pivot at hinge)
function makeDoor(name:string,x:number,z:number){const grp=new THREE.Group(); grp.position.set(x,0,z); const panel=new THREE.Mesh(new THREE.BoxGeometry(.08,2.6,1.6),woodMat()); panel.position.set(0,1.3,.8); panel.castShadow=true; grp.add(panel); const knob=new THREE.Mesh(new THREE.SphereGeometry(.05,12,12),brassMat); knob.position.set(.08,1.1,1.45); grp.add(knob); scene.add(grp); dyn[name]=grp; return grp}
makeDoor('door1',7, -0.8); makeDoor('door2',23,-0.8)
// Workshop
place(createWorkbench(),15,0,-3.6,0)
place(createWorkbench(),11.5,0,3.4,Math.PI)
place(createChair(),14,0,-2.2,-.6)
const lg=createGear(18,.45,metalMat); lg.position.set(15,.98,-3.6); lg.rotation.x=Math.PI/2; scene.add(lg); dyn['largeGear']=lg
// machine with missing gear
const machine=new THREE.Group(); const mbase=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.6,.9),darkMetal); mbase.position.y=.8; mbase.castShadow=true; machine.add(mbase); const mg1=createGear(14,.38,brassMat); mg1.position.set(-.25,1.1,.5); machine.add(mg1); dyn['machineGear']=mg1; machine.position.set(19,0,-3.6); scene.add(machine); dyn['machine']=machine
// tower
const bigClock=place(createBigClock(),36.6,3.4,0,-Math.PI/2,'bigClock')
const towerPend=new THREE.Group(); towerPend.position.set(36.5,2.2,0); const prod=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,1.4,8),brassMat); prod.position.y=-.7; towerPend.add(prod); scene.add(towerPend); dyn['towerPend']=towerPend
// wall clocks (instanced ticks pattern reuses grandfather clones, low count)
for(const [wx,wz,wry] of [[10,4.55,Math.PI],[20,-4.55,0],[26,5.55,Math.PI],[34,-5.55,0]] as const){const c=createGrandfatherClock(); c.scale.setScalar(.62); c.position.set(wx,0,wz); c.rotation.y=wry; scene.add(c)}
// floor lamps in each room (scaled desk-lamp model on a stand pole)
for(const [x,z] of [[3,3],[10,-3],[20,3],[27,-4],[33,4]] as const){const fl=createLamp(); fl.scale.setScalar(3.1); place(fl,x,0,z)}
// steam pipe
const pipe=new THREE.Group(); const pp=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,3.4,14),metalMat); pp.rotation.z=Math.PI/2; pp.position.y=1.6; pipe.add(pp); const valveMesh=new THREE.Mesh(new THREE.TorusGeometry(.18,.035,10,24),new THREE.MeshStandardMaterial({color:0xaa2222,metalness:.6,roughness:.4})); valveMesh.position.set(0,1.6,.2); pipe.add(valveMesh); dyn['valveMesh']=valveMesh; pipe.position.set(20.5,0,3.8); scene.add(pipe)
// exit door in tower south
const exitDoor=makeDoor('exitDoor',30,5.9); exitDoor.rotation.y=Math.PI/2
setLoad(55)

// ---------- Interaction ----------
interface Inter{ id:string; pos:THREE.Vector3; radius:number; prompt:()=>string; action:()=>void; active?:()=>boolean}
const inters:Inter[]=[]
const addInter=(i:Inter)=>inters.push(i)
let toastTimer=0
function toast(msg:string,ms=3200){$('toast').textContent=msg; clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').textContent='',ms) as any; subtitle(msg)}
function subtitle(msg:string){ if(($('set-sub') as HTMLInputElement)?.checked===false) return; const el=$('subtitle'); el.textContent=msg; setTimeout(()=>{if(el.textContent===msg)el.textContent=''},3600)}
function showDoc(id:string){ const d=DOCS[id]; if(!S.docs.includes(id)){S.docs.push(id); save()} openModal(`<h2>${d.title}</h2><div class="doc">${d.text}</div><button onclick="document.getElementById('modal').classList.add('hidden');document.dispatchEvent(new Event('modal-close'))">閉じる</button>`); renderDocs()}
function openModal(html:string){$('modal-box').innerHTML=html; $('modal').classList.remove('hidden'); document.exitPointerLock?.()}
function closeModal(){$('modal').classList.add('hidden')}
document.addEventListener('modal-close',()=>{})
function codeInput(title:string,len:number,answer:string,onOk:()=>void){ openModal(`<h2>${title}</h2><p>文書で確認した数字を入力してください</p><input id="code-in" maxlength="${len}" placeholder="${'0'.repeat(len)}"/><br/><br/><button id="code-ok">開ける</button> <button id="code-cancel">やめる</button>`)
$('code-ok').onclick=()=>{ const v=($('code-in') as HTMLInputElement).value.trim(); if(v===answer){closeModal(); onOk()} else {audio.fail(); toast('カチッ… 違うようだ')}}
$('code-cancel').onclick=()=>closeModal()}

// Inspect viewer
let inspectRenderer:THREE.WebGLRenderer|null=null, inspectScene:THREE.Scene|null=null, inspectObj:THREE.Object3D|null=null, dragX=0, dragging=false
function showInspect(item:string){ const it=ITEMS[item]; $('inspect-title').textContent=it.name; $('inspect-desc').textContent=it.desc; $('inspect').classList.remove('hidden'); document.exitPointerLock?.()
if(!inspectRenderer){ inspectRenderer=new THREE.WebGLRenderer({canvas:$('inspect-canvas') as HTMLCanvasElement,antialias:true}); inspectRenderer.setSize(320,320)}
inspectScene=new THREE.Scene(); inspectScene.add(new THREE.AmbientLight(0xffffff,.8)); const l=new THREE.PointLight(0xffcc88,20); l.position.set(2,2,3); inspectScene.add(l)
inspectObj = item.includes('Gear')||item==='gearUnit'||item==='smallGear'||item==='largeGear'? createGear(14,.9): item==='brassKey'? keyMesh.clone(): new THREE.Mesh(new THREE.BoxGeometry(1,1,1),brassMat)
if(inspectObj instanceof THREE.Mesh && item!=='brassKey' &&!(item.includes('ear'))) inspectObj.scale.setScalar(.8)
inspectObj.position.set(0,0,0); inspectScene.add(inspectObj)
const cam=new THREE.PerspectiveCamera(45,1,.1,10); cam.position.set(0,0,3.2); cam.lookAt(0,0,0)
const loop=()=>{ if($('inspect').classList.contains('hidden'))return; inspectObj!.rotation.y+=dragging?0:.01; inspectRenderer!.render(inspectScene!,cam); requestAnimationFrame(loop)}; loop()
}
const ic=$('inspect-canvas'); ic.addEventListener('pointerdown',e=>{dragging=true;dragX=e.clientX}); addEventListener('pointerup',()=>dragging=false); ic.addEventListener('pointermove',e=>{if(dragging&&inspectObj){inspectObj.rotation.y+=(e.clientX-dragX)*.02; dragX=e.clientX}})
$('inspect-close').onclick=()=>$('inspect').classList.add('hidden')

// --- Puzzle interactables ---
addInter({id:'key',pos:new THREE.Vector3(-2,.9,-3.4),radius:2.2,active:()=>!has('brassKey')&&!S.flags.usedKey,prompt:()=>'調べる：机の上の光る物',action:()=>{give('brassKey'); dyn['key'].visible=false; S.flags.tutorialKey=true}})
addInter({id:'letter',pos:new THREE.Vector3(-1.6,.9,-3.4),radius:2.2,prompt:()=>'読む：机上の手紙',action:()=>showDoc('letter1')})
addInter({id:'poem',pos:new THREE.Vector3(-2.4,.9,-3.2),radius:2.2,prompt:()=>'読む：手紙の裏',action:()=>showDoc('poem')})
addInter({id:'drawer',pos:new THREE.Vector3(-1.3,.6,-3),radius:2.2,prompt:()=>S.flags.drawerOpen?'引き出し（開）':'調べる：鍵付き引き出し',action:()=>{ if(S.flags.drawerOpen){toast('引き出しは空だ');return} codeInput('引き出しの4桁ダイヤル',4,'0715',()=>{S.flags.drawerOpen=true; const d=createDesk(); /* animate real drawer */ const deskDrawer=scene.children; audio.creak(); give('screwdriver'); toast('引き出しが開いた！ ドライバーを手に入れた'); save()})}})
addInter({id:'books',pos:new THREE.Vector3(-5.2,1.2,-4.2),radius:2.4,prompt:()=>'調べる：本棚',action:()=>{ if(S.flags.booksSolved){toast('本棚の隠し棚は空だ');return}
openModal(`<h2>本棚</h2><p>色名の刻まれた本が4冊、少しだけ飛び出している。<br/>押した順：<span id="book-seq"></span></p>${['赤','青','緑','黄'].map(c=>`<button class="seqbtn" data-book="${c}">${c}の本</button>`).join('')}<br/><br/><button id="book-cancel">やめる</button>`)
let seq:string[]=[]; document.querySelectorAll('[data-book]').forEach(b=>{(b as HTMLElement).onclick=()=>{seq.push((b as HTMLElement).dataset.book!); audio.click(); $('book-seq').textContent=seq.join(' → '); if(seq.length===4){ if(seq.join(',')==='赤,青,緑,黄'){S.flags.booksSolved=true; closeModal(); give('smallGear'); toast('カシャン！ 隠し棚から小歯車'); save()} else {audio.fail(); toast('本が元に戻った…順番が違う'); seq=[]; $('book-seq').textContent=''}}}})
$('book-cancel').onclick=()=>closeModal()}})
addInter({id:'lamp',pos:new THREE.Vector3(-3.1,1.2,-3.9),radius:2.2,prompt:()=>'回す：机のランプ',action:()=>{ S.nums.lampRot=(S.nums.lampRot||0)+1; deskLamp.rotation.y+=Math.PI/4; audio.click(); if(S.nums.lampRot>=3){ if(!S.flags.shadowSeen){S.flags.shadowSeen=true; toast('壁に影で数字が浮かんだ： 284'); audio.success()} shadowPlane.material&&( (shadowPlane.material as THREE.MeshBasicMaterial).opacity=1)} else toast(`ランプが回った（${S.nums.lampRot}/3） 影が壁に伸びる…`); save()}})
addInter({id:'safe',pos:new THREE.Vector3(5.6,.6,-4),radius:2.2,prompt:()=>'調べる：金庫',action:()=>{ if(S.flags.safeOpen){toast('金庫は空だ');return} codeInput('金庫の3桁ダイヤル',3,'284',()=>{S.flags.safeOpen=true; audio.creak(); give('fuse'); toast('金庫が開いた！ ヒューズを手に入れた'); save()})}})
addInter({id:'painting',pos:new THREE.Vector3(3,1.8,-4.6),radius:2.4,prompt:()=>'調べる：絵画',action:()=>{ if(has('truthLetter')){toast('絵画の裏はもう空だ');return} if(S.selected==='screwdriver'){ give('truthLetter'); showDoc('truth'); S.flags.truthFound=true; save()} else toast('絵画の裏に何か挟まっている。細い工具があれば外せそうだ')}})
addInter({id:'door1',pos:new THREE.Vector3(7,1.2,0),radius:2.4,prompt:()=>S.flags.studyDoorOpen?'扉（開いている）':'調べる：書斎の扉',action:()=>{ if(S.flags.studyDoorOpen)return; if(S.selected==='brassKey'){S.flags.studyDoorOpen=true; S.flags.usedKey=true; dyn['door1'].rotation.y=-Math.PI/2; audio.creak(); toast('真鍮の鍵で扉が開いた！ 工房へ'); save()} else toast('鍵がかかっている。合う鍵を選んで調べよう')}})
// Workshop
addInter({id:'fusebox',pos:new THREE.Vector3(8.2,1.4,2.5),radius:2.4,prompt:()=>'調べる：配電盤',action:()=>{ if(S.flags.powerOn){toast('配電盤は正常に動いている');return} if(S.selected==='fuse'){S.flags.powerOn=true; remove('fuse'); const wl=new THREE.PointLight(0xffc37a,30,20,1.4); wl.position.set(15,3.4,0); scene.add(wl); audio.success(); toast('バチッ！ 工房に明かりが戻った'); save()} else toast('ヒューズの空きスロットがある')}})
addInter({id:'diary',pos:new THREE.Vector3(15,.95,-3.4),radius:2.2,prompt:()=>'読む：工房の日誌',action:()=>showDoc('diary')})
addInter({id:'largeGear',pos:new THREE.Vector3(15,1,-3.6),radius:2.2,active:()=>!has('largeGear')&&!S.flags.gearInstalled&&!has('gearUnit'),prompt:()=>'拾う：大歯車',action:()=>{give('largeGear'); dyn['largeGear'].visible=false}})
addInter({id:'machine',pos:new THREE.Vector3(19,1,-3.4),radius:2.6,prompt:()=>'調べる：歯車の機械',action:()=>{ if(S.flags.gearInstalled){toast('機械は快調に回っている');return} if(S.selected==='gearUnit'){S.flags.gearInstalled=true; remove('gearUnit'); give('crank'); toast('機械が動き出し、クランクハンドルが排出された！'); audio.success(); save()} else toast('歯車が1組欠けている。合うユニットをはめれば動きそうだ')}})
addInter({id:'music',pos:new THREE.Vector3(11.5,1,3.2),radius:2.4,prompt:()=>'調べる：オルゴール',action:()=>{ if(S.flags.musicSolved){toast('オルゴールは静かに鳴っている');return}
openModal(`<h2>オルゴール</h2><p>数字の付いた音階ボタン。押した順：<span id="mus-seq"></span></p>${[1,2,3,4,5,6].map(n=>`<button class="seqbtn" data-note="${n}">${n}</button>`).join('')}<br/><br/><button id="mus-cancel">やめる</button>`)
let seq:number[]=[]; document.querySelectorAll('[data-note]').forEach(b=>{(b as HTMLElement).onclick=()=>{const n=+(b as HTMLElement).dataset.note!; seq.push(n); audio.musicNote(n); $('mus-seq').textContent=seq.join(' → '); if(seq.length===3){ if(seq.join(',')==='3,1,4'){S.flags.musicSolved=true; closeModal(); give('valve'); toast('オルゴールが開き、バルブハンドルが出てきた！'); save()} else {audio.fail(); seq=[]; $('mus-seq').textContent=''; toast('違う旋律のようだ')}}}})
$('mus-cancel').onclick=()=>closeModal()}})
addInter({id:'valve',pos:new THREE.Vector3(20.5,1.4,3.6),radius:2.6,prompt:()=>'調べる：蒸気バルブ',action:()=>{ if(has('weight')){toast('蒸気は止まっている');return} if(!S.flags.valveAttached){ if(S.selected==='valve'){S.flags.valveAttached=true; remove('valve'); toast('バルブハンドルを取り付けた。回してみよう'); save()} else toast('ハンドルのないバルブ。蒸気で奥が見えない'); return} S.nums.valveRot=(S.nums.valveRot||0)+1; audio.creak(); dyn['valveMesh'].rotation.z+=Math.PI/2; if(S.nums.valveRot>=3){ give('weight'); toast('蒸気が止んだ！ 棚から振り子の錘を手に入れた'); save()} else toast(`バルブを回した（${S.nums.valveRot}/3）`)}})
addInter({id:'door2',pos:new THREE.Vector3(23,1.2,0),radius:2.4,prompt:()=>S.flags.towerOpen?'塔の扉（開）':'調べる：時計塔の扉',action:()=>{ if(S.flags.towerOpen)return; if(S.selected==='crank'){S.flags.towerOpen=true; dyn['door2'].rotation.y=-Math.PI/2; audio.creak(); toast('クランクが回り、塔の扉が開いた！'); save()} else toast('クランク式の錠だ。合うハンドルが必要だ')}})
// Tower
addInter({id:'noteTower',pos:new THREE.Vector3(28,1,3),radius:2.4,prompt:()=>'読む：塔のメモ',action:()=>showDoc('noteTower')})
addInter({id:'clockset',pos:new THREE.Vector3(33.5,1.2,2.5),radius:2.6,prompt:()=>'操作：大時計の設定盤',action:()=>{ let h=S.nums.clockH??11, m=S.nums.clockM??37; const render=()=>{openModal(`<h2>大時計の設定盤</h2><p style="font-size:36px">${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}</p><button id="h-plus">時 +1</button> <button id="m-plus">分 +5</button> <button id="m-minus">分 -5</button><br/><br/><button id="clock-ok">決定</button> <button id="clock-cancel">やめる</button>`); $('h-plus').onclick=()=>{h=(h+1)%24; render()}; $('m-plus').onclick=()=>{m=(m+5)%60; render()}; $('m-minus').onclick=()=>{m=(m+55)%60; render()}; $('clock-cancel').onclick=()=>closeModal(); $('clock-ok').onclick=()=>{S.nums.clockH=h; S.nums.clockM=m; closeModal(); if(h===2&&m===0){S.flags.timeSet=true; const bh=bigClock.getObjectByName('hourHand'); if(bh)bh.rotation.z=-((2%12)/12)*Math.PI*2; const bm=bigClock.getObjectByName('minHand'); if(bm)bm.rotation.z=0; audio.success(); toast('大時計が午前二時に合わされた！ あとは振り子だ');} else toast('歯車が噛み合わない…時刻が違うようだ'); save()}}; render()}})
addInter({id:'pendulum',pos:new THREE.Vector3(35.8,1.2,0),radius:2.6,prompt:()=>'調べる：大時計の振り子',action:()=>{ if(S.flags.clockStarted){toast('振り子は時を刻んでいる');return} if(S.selected==='weight'){ S.flags.weightInstalled=true; remove('weight'); if(S.flags.timeSet){ S.flags.clockStarted=true; audio.chime(3); toast('ボーン…！ 大時計が動き出した！ 玄関の扉が開く音がした');} else toast('錘を取り付けた。あとは時刻を合わせるだけだ'); save()} else toast('錘のない振り子棒がぶら下がっている')}})
addInter({id:'exit',pos:new THREE.Vector3(30,1.2,5.5),radius:2.6,prompt:()=>'調べる：玄関の仕掛け扉',action:()=>{ if(!S.flags.clockStarted){ // also allow if pendulum installed after time set check
if(S.flags.weightInstalled&&S.flags.timeSet){S.flags.clockStarted=true}
else {toast('固く閉ざされている。塔の時計を動かせば開きそうだ'); return}}
showEnding(has('truthLetter'))}})

function showEnding(truth:boolean){ S.ending=truth?'truth':'normal'; S.flags.finished=true; save(); document.exitPointerLock?.()
$('ending-title').textContent=truth?'真相エンディング ― 午前二時の約束':'通常エンディング ― 夜明けの脱出'
$('ending-text').textContent=truth?'扉が開き、朝の光が差し込んだ。塔の隠し部屋で眠る職人のもとへ、あなたはそっと外の空気を届けた。手紙の約束は果たされた。屋敷のすべての時計が、静かに動き始める。':'扉が開き、嵐の過ぎた朝の光に目を細めた。あなたは脱出に成功した。しかし、絵画の裏の真実にはまだ気づいていない。屋敷のどこかで、止まったままの秘密が眠っている。'
const mins=Math.max(1,Math.round((Date.now()-S.startTime)/60000)); $('ending-stats').textContent=`プレイ時間（目安）: 約${mins}分 / 入手した文書: ${S.docs.length}件 / 真相の手紙: ${truth?'発見':'未発見'}`
$('ending').classList.remove('hidden'); audio.chime(2)
}
// restore world from state
function restore(){ if(S.flags.drawerOpen){} if(S.flags.studyDoorOpen)dyn['door1'].rotation.y=-Math.PI/2; if(S.flags.towerOpen)dyn['door2'].rotation.y=-Math.PI/2; if(S.flags.shadowSeen){(shadowPlane.material as THREE.MeshBasicMaterial).opacity=1} if(has('brassKey')||S.flags.usedKey)dyn['key'].visible=false; if(has('largeGear')||has('gearUnit')||S.flags.gearInstalled)dyn['largeGear'].visible=false; if(S.flags.powerOn){const wl=new THREE.PointLight(0xffc37a,30,20,1.4); wl.position.set(15,3.4,0); scene.add(wl)}}

// ---------- Inventory UI ----------
function renderInv(){ const el=$('inventory'); el.innerHTML=''; S.inv.forEach(item=>{ const d=document.createElement('div'); d.className='slot'+(S.selected===item?' selected':''); d.innerHTML=`<div class="ico">${ITEMS[item].ico}</div>${ITEMS[item].name}`; d.title=ITEMS[item].desc; d.onclick=()=>{ S.selected=S.selected===item?null:item; audio.click(); renderInv(); save()}; d.ondblclick=()=>showInspect(item); el.appendChild(d)})
// combine + inspect buttons
if(S.inv.length){ const c=document.createElement('button'); c.textContent='合成'; c.onclick=tryCombine; el.appendChild(c); const ins=document.createElement('button'); ins.textContent='観察'; ins.onclick=()=>{if(S.selected)showInspect(S.selected); else toast('まずアイテムを選んでください')}; el.appendChild(ins)}}
function tryCombine(){ if(has('smallGear')&&has('largeGear')){ remove('smallGear'); remove('largeGear'); give('gearUnit'); toast('小歯車と大歯車を組み合わせた！ 歯車ユニット完成'); save()} else toast('合成できる組み合わせがない（歯車同士など）')}
function renderDocs(){ const el=$('docs-panel'); el.innerHTML='<h3>読んだ文書（クリックで再読）</h3>'+(S.docs.length?S.docs.map(id=>`<p><a href="#" data-doc="${id}" style="color:#fc9">${DOCS[id].title}</a></p>`).join(''):'<p>まだ文書を読んでいません</p>'); el.querySelectorAll('[data-doc]').forEach(a=>{(a as HTMLElement).onclick=e=>{e.preventDefault(); showDoc((a as HTMLElement).dataset.doc!)}})}

// ---------- UI wiring ----------
let started=false, paused=false
function startGame(){ audio.start(); $('title-screen').classList.add('hidden'); $('loading').classList.add('hidden'); $('hud').classList.remove('hidden'); started=true; if(isTouch){ $('mobile-controls').classList.remove('hidden') } else { canvas.requestPointerLock?.() } renderInv(); renderDocs(); restore(); updateObjective()}
$('btn-new').onclick=()=>{ S=defaultState(); localStorage.removeItem('clockwork-save-v1'); startGame()}
$('btn-continue').onclick=()=>{ if(!loadSave()){toast('セーブデータがありません')} startGame()}
$('btn-settings').onclick=()=>$('settings').classList.toggle('hidden')
$('btn-settings-close').onclick=()=>$('settings').classList.add('hidden')
$('btn-pause').onclick=()=>{paused=true; $('pause').classList.remove('hidden'); document.exitPointerLock?.()}
$('btn-resume').onclick=()=>{paused=false; $('pause').classList.add('hidden'); if(!isTouch)canvas.requestPointerLock?.()}
$('btn-save').onclick=()=>{save(); toast('セーブしました')}
$('btn-to-title').onclick=()=>location.reload()
$('btn-full').onclick=()=>{ if(document.fullscreenElement)document.exitFullscreen(); else document.documentElement.requestFullscreen?.()}
$('btn-docs').onclick=()=>{renderDocs(); $('docs-panel').classList.toggle('hidden')}
$('btn-hint').onclick=()=>{ const p=currentPuzzle(); const stage=Math.min(2,(S.hintStage[p]||0)); S.hintStage[p]=Math.min(2,stage+ (S.hintStage[p]!==undefined?1:0)); // first click shows stage0, subsequent advance
const showStage=S.hintStage[p]; $('hint-panel').innerHTML=`<h3>ヒント（${p.toUpperCase()}・段階 ${showStage+1}/3）</h3><p>${HINTS[p][showStage]}</p><p class="small">もう一度押すと次の段階のヒントが出ます</p>`; $('hint-panel').classList.remove('hidden'); save()}
;($('set-vol') as HTMLInputElement).oninput=e=>audio.setVolume(+(e.target as HTMLInputElement).value/100)
document.addEventListener('pointerlockchange',()=>{ /* audio already started on click */})
canvas.addEventListener('click',()=>{ if(performance.now()<suppressClickUntil) return; if(started&&!paused&&!isTouch) canvas.requestPointerLock?.(); if(nearest) nearest.action()})
addEventListener('mousemove',e=>{ if(document.pointerLockElement===canvas){ const sens=+($('set-sens') as HTMLInputElement).value/100; yaw-=e.movementX*.0022*sens; pitch-=(e.movementY*.0022*sens); pitch=Math.max(-1.4,Math.min(1.4,pitch))}})
// ---------- Touch / smartphone controls ----------
const isTouch=(typeof window!=='undefined')&&(('ontouchstart' in window)||(window.matchMedia&&matchMedia('(pointer: coarse)').matches))
let joyX=0, joyY=0, joyId:number|null=null
let suppressClickUntil=0
if(isTouch){ renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)) }
function setupTouch(){
  const joy=$('joystick'), knob=$('joystick-knob')
  const setKnob=(dx:number,dy:number)=>{knob.style.transform=`translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`}
  joy.addEventListener('pointerdown',e=>{joyId=e.pointerId; try{joy.setPointerCapture(e.pointerId)}catch{} moveJoy(e)})
  const moveJoy=(e:PointerEvent)=>{ if(e.pointerId!==joyId)return; const r=joy.getBoundingClientRect(); let dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2); const len=Math.hypot(dx,dy), max=38; if(len>max){dx=dx/len*max; dy=dy/len*max} joyX=dx/max; joyY=dy/max; moved=true; setKnob(dx,dy) }
  joy.addEventListener('pointermove',moveJoy)
  const endJoy=(e:PointerEvent)=>{ if(e.pointerId!==joyId)return; joyId=null; joyX=0; joyY=0; setKnob(0,0) }
  joy.addEventListener('pointerup',endJoy); joy.addEventListener('pointercancel',endJoy)
  $('btn-interact').addEventListener('pointerdown',e=>{e.preventDefault(); if(nearest)nearest.action()})
  // drag on canvas = look, short tap = interact
  let lookId:number|null=null, lx=0, ly=0, lMoved=0, lStart=0
  canvas.addEventListener('pointerdown',e=>{ if(e.pointerType!=='touch')return; lookId=e.pointerId; lx=e.clientX; ly=e.clientY; lMoved=0; lStart=performance.now() })
  canvas.addEventListener('pointermove',e=>{ if(e.pointerType!=='touch'||e.pointerId!==lookId)return; const sens=+($('set-sens') as HTMLInputElement).value/100; const dx=e.clientX-lx, dy=e.clientY-ly; lx=e.clientX; ly=e.clientY; lMoved+=Math.abs(dx)+Math.abs(dy); yaw-=dx*.005*sens; pitch-=(dy*.005*sens); pitch=Math.max(-1.4,Math.min(1.4,pitch)) })
  canvas.addEventListener('pointerup',e=>{ if(e.pointerType!=='touch')return; if(lMoved>14||performance.now()-lStart>350){ suppressClickUntil=performance.now()+450 } lookId=null })
}
setupTouch()
const keys:Record<string,boolean>={}; let moved=false
addEventListener('keydown',e=>{ keys[e.code]=true; if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code))moved=true; if(e.code==='KeyE'&&nearest)nearest.action(); if(e.code==='KeyI')$('inventory').style.outline='2px solid #fc9'; if(e.code==='Escape'){/* browser exits pointerlock automatically */}})
addEventListener('keyup',e=>keys[e.code]=false)
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight)})

// objectives & tutorial
function updateObjective(){ const p=currentPuzzle(); const map:Record<string,string>={p1:'目的：書斎を調べ、鍵を探す',p2:'目的：引き出しを開ける',p3:'目的：本棚の仕掛け',p4:'目的：ランプの影を壁に映す',p5:'目的：金庫を開ける',p6:'目的：書斎の扉を開ける',p7:'目的：工房の電源を入れる',p8:'目的：歯車の機械を直す',p9:'目的：オルゴールを鳴らす',p10:'目的：蒸気の先の物を取る',p11:'目的：塔の時計の時刻を合わせる',p12:'目的：振り子を取り付け、脱出する'}; $('objective').textContent=map[p]||''; $('tutorial').textContent=!moved?isTouch?'チュートリアル：左スティックで移動、画面ドラッグで視点。机に近づいてみよう':'チュートリアル：WASDで移動、マウスで視点。机に近づいてみよう':!S.flags.tutorialKey?isTouch?'チュートリアル：光る物に近づき、「調べる」ボタンで調べよう':'チュートリアル：光る物に近づき、Eキー／クリックで調べよう':p==='p2'?'チュートリアル：文書は「📜文書」からいつでも読み直せます。ヒントも使えます':''
}
// collision / walkable
function canGo(x:number,z:number){ if(z<-4.7||z>5.7) { if(!(x>22&&z<=5.7&&z>=-5.7)) return false} if(x<-6.7||x>36.7)return false; if(z>4.7&&x<22)return false; if(z<-4.7&&x>22&&z<-5.7)return false
// wall x=7
if(x>6.6&&x<7.4&&Math.abs(z)>.85&&!false){ /* crossing zone handled below */}
if(!S.flags.studyDoorOpen && x>6.7) return false; if(S.flags.studyDoorOpen && x>6.7&&x<7.4&&Math.abs(z)>.85) return false
if(!S.flags.towerOpen && x>22.7) return false; if(S.flags.towerOpen && x>22.7&&x<23.4&&Math.abs(z)>.85) return false
return true}
// lightning
let nextBolt=performance.now()+6000, shakeT=0
function lightning(){ const f=$('flash'); f.style.opacity='.55'; audio.thunder(); if(!(($('set-shake') as HTMLInputElement).checked)) shakeT=18; setTimeout(()=>f.style.opacity='0',90); setTimeout(()=>{f.style.opacity='.3'; setTimeout(()=>f.style.opacity='0',70)},180); nextBolt=performance.now()+7000+Math.random()*9000}

let nearest:Inter|null=null, lastSave=0, clockT=new THREE.Clock()
const pendulums:THREE.Object3D[]=[]; scene.traverse(o=>{if(o.name==='pendulum')pendulums.push(o)})
function animate(){ requestAnimationFrame(animate); const dt=Math.min(.05,clockT.getDelta()); const t=clockT.elapsedTime
if(started&&!paused&&!$('modal').classList.contains('hidden')===false){}
if(started&&!paused){
const speed=(keys['ShiftLeft']?5:3.2)*dt; const fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)); const right=new THREE.Vector3(-fwd.z,0,fwd.x)
const mv=new THREE.Vector3(); if(keys['KeyW'])mv.add(fwd); if(keys['KeyS'])mv.sub(fwd); if(keys['KeyD'])mv.add(right); if(keys['KeyA'])mv.sub(right)
   if(joyX||joyY){ mv.add(fwd.clone().multiplyScalar(-joyY)); mv.add(right.clone().multiplyScalar(joyX)) }
if(mv.lengthSq()>0){mv.normalize().multiplyScalar(speed); const nx=player.x+mv.x, nz=player.z+mv.z; if(canGo(nx,player.z))player.x=nx; if(canGo(player.x,nz))player.z=nz}
// nearest interactable in front
nearest=null; let best=1e9; const look=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
for(const it of inters){ if(it.active&&!it.active())continue; const d=player.distanceTo(it.pos); if(d<it.radius){ const to=it.pos.clone().sub(player).normalize(); if(to.dot(look)>.35||d<1.1){ if(d<best){best=d; nearest=it}}}}
$('prompt').textContent=nearest?`[E] ${nearest.prompt()} （選択中：${S.selected?ITEMS[S.selected].name:'なし'}）`:''
updateObjective()
if(performance.now()-lastSave>8000){S.pos=[player.x,player.y,player.z]; S.yaw=yaw; save(); lastSave=performance.now()}
}
// animations: gears, pendulum, machine
dyn['machineGear']&&(dyn['machineGear'].rotation.z+=dt*(S.flags.powerOn?1.2:.05))
pendulums.forEach((p,i)=>{p.rotation.z=Math.sin(t*1.4+i)* (S.flags.clockStarted?.5:.06)})
if(dyn['towerPend']) dyn['towerPend'].rotation.x=0, dyn['towerPend'].rotation.z=0 // tower pend is along x wall; swing in z-plane via rotation.x? keep subtle:
if(dyn['towerPend']) (dyn['towerPend'] as THREE.Group).rotation.x=Math.sin(t*1.4)*(S.flags.clockStarted?.35:.03)
const bh=bigClock.getObjectByName('hourHand'), bm=bigClock.getObjectByName('minHand'); if(S.flags.clockStarted&&bm){bm.rotation.z-=dt*.1; if(bh)bh.rotation.z-=dt*.008}
if(performance.now()>nextBolt&&started) lightning()
let sx=0,sy=0; if(shakeT>0){shakeT--; sx=(Math.random()-.5)*.02; sy=(Math.random()-.5)*.02}
camera.position.set(player.x+sx,1.7+sy+Math.sin(t*1.2)*.012,player.z)
camera.rotation.order='YXZ'; camera.rotation.y=yaw; camera.rotation.x=pitch
renderer.render(scene,camera)
}
setLoad(85); restore(); renderInv()
setTimeout(()=>{setLoad(100); const l=$('loading'); if(l&&!started){l.style.display='none'; $('title-screen').style.display='flex'}},400)
animate()
// Debug / automated test API
;(window as any).__game={ get state(){return S}, give, has, showEnding, setPos:(x:number,z:number)=>{player.x=x;player.z=z}, setYaw:(v:number)=>{yaw=v}, getPos:()=>[player.x,player.z], getYaw:()=>yaw, isTouch:()=>isTouch, currentPuzzle, completeAll:()=>{ // for E2E: grant progression to ending
S.flags={...S.flags,drawerOpen:true,booksSolved:true,shadowSeen:true,safeOpen:true,studyDoorOpen:true,powerOn:true,gearInstalled:true,musicSolved:true,timeSet:true,valveAttached:true,clockStarted:true}; if(!has('truthLetter'))give('truthLetter'); dyn['door1'].rotation.y=-Math.PI/2; dyn['door2'].rotation.y=-Math.PI/2; S.flags.towerOpen=true},
}
