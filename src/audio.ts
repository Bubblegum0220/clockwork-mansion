// All audio synthesized with WebAudio - no external files
export class AudioEngine{
  ctx:AudioContext|null=null; master:GainNode|null=null; volume=.7; rainGain:GainNode|null=null
  start(){ if(this.ctx) {this.ctx.resume();return}
    this.ctx=new AudioContext(); this.master=this.ctx.createGain(); this.master.gain.value=this.volume; this.master.connect(this.ctx.destination); this.startRain(); this.startTick()
  }
  setVolume(v:number){this.volume=v; if(this.master&&this.ctx) this.master.gain.setValueAtTime(v,this.ctx.currentTime)}
  private noiseBuffer(){ const c=this.ctx!; const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate); const d=b.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1; return b}
  startRain(){ const c=this.ctx!; const src=c.createBufferSource(); src.buffer=this.noiseBuffer(); src.loop=true
    const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=900
    this.rainGain=c.createGain(); this.rainGain.gain.value=.045; src.connect(f); f.connect(this.rainGain); this.rainGain.connect(this.master!); src.start() }
  startTick(){ const tick=()=>{ if(!this.ctx)return; this.tone(1900,.03,.05,'square'); setTimeout(()=>this.tone(1500,.03,.04,'square'),500); setTimeout(tick,1000)}; tick() }
  tone(freq:number,dur=.2,vol=.2,type:OscillatorType='sine',when=0){ if(!this.ctx||!this.master)return; const c=this.ctx,t=c.currentTime+when; const o=c.createOscillator(),g=c.createGain(); o.type=type;o.frequency.value=freq; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur); o.connect(g);g.connect(this.master); o.start(t);o.stop(t+dur+.05)}
  click(){this.tone(700,.05,.12,'square')}
  success(){[523,659,784,1046].forEach((f,i)=>this.tone(f,.35,.18,'sine',i*.09))}
  fail(){this.tone(160,.25,.15,'sawtooth')}
  thunder(){ if(!this.ctx||!this.master)return; const c=this.ctx; const src=c.createBufferSource(); src.buffer=this.noiseBuffer(); const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.setValueAtTime(400,c.currentTime); f.frequency.exponentialRampToValueAtTime(60,c.currentTime+1.6); const g=c.createGain(); g.gain.setValueAtTime(.5,c.currentTime); g.gain.exponentialRampToValueAtTime(.001,c.currentTime+1.8); src.connect(f);f.connect(g);g.connect(this.master); src.start(); src.stop(c.currentTime+1.9)}
  chime(n=3){for(let i=0;i<n;i++){this.tone(880,1.2,.2,'sine',i*1.1); this.tone(440,1.2,.12,'sine',i*1.1)}}
  musicNote(idx:number){ const scale=[261.6,293.7,329.6,392,440,523.3]; this.tone(scale[(idx-1)%scale.length]||261,.7,.25,'triangle'); this.tone((scale[(idx-1)%scale.length]||261)*2,.5,.08,'sine')}
  creak(){this.tone(90,.4,.1,'sawtooth'); this.tone(130,.3,.06,'sawtooth',.1)}
}
