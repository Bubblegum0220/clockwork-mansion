import * as THREE from 'three'
import { MODEL_FACTORIES } from './models'
const grid=document.getElementById('viewer-grid')!
Object.entries(MODEL_FACTORIES).forEach(([name,fac])=>{
  const wrap=document.createElement('div'); wrap.style.textAlign='center'
  const cv=document.createElement('canvas'); cv.width=260; cv.height=260; wrap.appendChild(cv)
  const label=document.createElement('p'); label.textContent=name; wrap.appendChild(label); grid.appendChild(wrap)
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true}); r.setSize(260,260); r.shadowMap.enabled=true
  const s=new THREE.Scene(); s.background=new THREE.Color(0x222233); s.add(new THREE.AmbientLight(0xffffff,.7))
  const l=new THREE.PointLight(0xffcc88,30); l.position.set(2,3,3); s.add(l)
  const obj=fac(); if(name==='bigClock'){obj.scale.setScalar(.5)} if(name==='lamp'){obj.scale.setScalar(1.6)} obj.position.y=name==='bigClock'?0:-.6; s.add(obj)
  const cam=new THREE.PerspectiveCamera(45,1,.1,20); cam.position.set(1.6,1.4,3.1); cam.lookAt(0,.6,0)
  const loop=()=>{obj.rotation.y+=.012; r.render(s,cam); requestAnimationFrame(loop)}; loop()
})
