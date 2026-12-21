// Original score, "A Morning on the Hill", 24 bars in 3/4.
// A quiet plucked bass and broken chords under a felt-key melody.
const bars = [
  [48,55,64, 72,76,79,0,76,0], [47,55,62, 74,0,71,0,67,0],
  [45,52,60, 69,72,76,0,74,72], [43,55,59, 71,0,67,0,0,0],
  [41,53,60, 69,0,72,76,77,0], [40,52,60, 76,0,72,0,67,0],
  [38,53,57, 65,69,72,0,74,0], [43,53,59, 71,0,0,0,67,71],
  [48,55,64, 72,76,79,0,81,79], [47,55,62, 74,0,67,0,71,74],
  [45,52,60, 76,0,79,76,72,0], [43,52,60, 67,0,0,0,0,0],
  [41,53,60, 69,72,77,0,76,0], [43,50,59, 74,0,71,0,69,71],
  [48,55,64, 72,0,0,0,0,0], [48,55,64, 0,0,67,0,72,0],
  [41,53,60, 77,0,76,0,72,0], [43,55,59, 74,0,79,0,0,0],
  [40,55,59, 76,0,74,71,67,0], [45,52,60, 69,0,72,0,76,0],
  [38,53,57, 77,0,74,0,69,0], [43,53,59, 71,74,79,0,76,74],
  [48,55,64, 72,0,67,0,64,0], [43,50,59, 62,0,67,0,0,0]
];
let ctx, bus, track, enabled=false;
const key='hku.paper.sound';
function score(){
  // Cache each timbre once. Wrap the last chord's release into the first bar.
  const rate=24000, tick=8000, size=bars.length*6*tick;
  const buffer=ctx.createBuffer(2,size,rate), samples=new Map();
  function note(pitch,start,level,pan){
    if(!pitch)return;
    if(!samples.has(pitch)){
      const low=pitch<52, wave=new Float32Array(rate*(low?3:2));
      const speed=2*Math.PI*440*2**((pitch-69)/12);
      for(let i=0;i<wave.length;i++){
        const t=i/rate, a=t*speed;
        const tone=Math.sin(a)+.28*Math.sin(2.002*a)*Math.exp(-3*t)+.09*Math.sin(3.01*a)*Math.exp(-5*t);
        wave[i]=tone*(1-Math.exp(-t*135))*Math.exp(-(low?1.8:2.7)*t)*Math.min(1,(wave.length-i)/800);
      }
      samples.set(pitch,wave);
    }
    const wave=samples.get(pitch);
    for(let c=0;c<2;c++){
      const out=buffer.getChannelData(c),gain=level*(1+(c?pan:-pan));
      for(let i=0;i<wave.length;i++)out[(i+start)%size]+=wave[i]*gain;
    }
  }
  bars.forEach(([bass,fifth,third,...melody],i)=>{
    const t=i*6*tick;
    note(bass,t,.088,-.14);
    note(fifth,t+tick*2,.041,-.26);
    note(third,t+tick*3,.036,.24);
    note(fifth+12,t+tick*4,.028,-.08);
    melody.forEach((n,j)=>note(n,t+j*tick+120,j%2?.051:.074,.12));
  });
  return buffer;
}
function apply(on){
  if(on&&!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    try{
      ctx=new Audio();
      bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
      track=ctx.createBufferSource();
      track.buffer=score();track.loop=true;track.connect(bus);track.start();
    }catch(error){console.warn('Music unavailable',error);ctx?.close();ctx=null;return false}
  }
  enabled=on;
  if(ctx){
    if(on&&!document.hidden)ctx.resume().catch(()=>{});
    bus.gain.setTargetAtTime(on ? .52 : 0,ctx.currentTime,on ? .16 : .024);
  }
  return enabled;
}
export function startSound(){
  let on=true;
  try{on=localStorage.getItem(key)!=='off'}catch{}
  return apply(on);
}
export function toggleSound(){
  const on=apply(!enabled);
  try{localStorage.setItem(key,on?'on':'off')}catch{}
  return on;
}
export function isSoundOn(){return enabled}
document.addEventListener('visibilitychange',()=>{
  if(!ctx)return;
  if(document.hidden)ctx.suspend().catch(()=>{});
  else if(enabled)ctx.resume().catch(()=>{});
});
export function chime(notes){
  if(!enabled||!ctx)return;
  notes.forEach((hz,i)=>{
    const t=ctx.currentTime+i*.095,o=ctx.createOscillator(),v=ctx.createGain();
    o.frequency.value=hz;
    v.gain.setValueAtTime(0,t);
    v.gain.linearRampToValueAtTime(.064,t+.013);
    v.gain.exponentialRampToValueAtTime(.0001,t+.48);
    o.connect(v).connect(bus);
    o.start(t);o.stop(t+.5);
  });
}
