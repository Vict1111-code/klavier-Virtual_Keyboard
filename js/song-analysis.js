/* Local tempo and major/minor triad estimates. No network or model calls. */
const KlavierAnalysis = (() => {
  const names = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  const mod = n => (n % 12 + 12) % 12;
  const chords = names.flatMap((name,root) => [4,3].map(third => ({
    label:name+(third===3?'m':''), pcs:[root,mod(root+third),mod(root+7)]
  })));
  chords.push({label:'No chord',pcs:[]});
  const rate=11025, size=4096, hop=512, dt=hop/rate;
  const hann=Float32Array.from({length:size},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(size-1)));

  function spectrum(mono,start,re,im){
    for(let i=0,j=0;i<size;i++){
      re[j]=(mono[start+i]||0)*hann[i]; im[j]=0;
      let bit=size>>1;
      for(;j&bit;bit>>=1) j^=bit;
      j^=bit;
    }
    for(let span=2;span<=size;span*=2){
      const half=span/2, wr=Math.cos(-2*Math.PI/span), wi=Math.sin(-2*Math.PI/span);
      for(let a=0;a<size;a+=span){
        let ur=1,ui=0;
        for(let k=0;k<half;k++){
          const i=a+k,j=i+half,x=ur*re[j]-ui*im[j],y=ur*im[j]+ui*re[j];
          re[j]=re[i]-x; im[j]=im[i]-y; re[i]+=x; im[i]+=y;
          const nr=ur*wr-ui*wi; ui=ur*wi+ui*wr; ur=nr;
        }
      }
    }
  }

  async function analyze(buffer,onProgress=()=>{},isCancelled=()=>false){
    const ratio=buffer.sampleRate/rate;
    const channels=Array.from({length:Math.min(2,buffer.numberOfChannels)},(_,n)=>buffer.getChannelData(n));
    const mono=new Float32Array(Math.floor(buffer.length/ratio));
    for(let i=0;i<mono.length;i++){
      const a=Math.floor(i*ratio),b=Math.max(a+1,Math.floor((i+1)*ratio));
      let s=0;
      for(const channel of channels) for(let j=a;j<b;j++) s+=channel[j];
      mono[i]=s/((b-a)*channels.length);
    }
    const re=new Float64Array(size), im=new Float64Array(size);
    const mag=new Float32Array(465), previous=new Float32Array(mag.length);
    const frames=[], flux=[];
    for(let sample=0;sample<mono.length;sample+=hop){
      spectrum(mono,sample-(size>>1),re,im);
      let change=0,energy=0;
      for(let i=10;i<mag.length;i++){
        const value=Math.hypot(re[i],im[i])/size;
        mag[i]=value; energy+=value;
        const scaled=Math.log1p(value*1000);
        change+=Math.max(0,scaled-previous[i]); previous[i]=scaled;
      }
      flux.push(change);
      const chroma=new Float32Array(12), bass=new Float32Array(12);
      for(let i=19;i<mag.length-1;i++){
        const v=mag[i];
        if(v<.00025 || v<=mag[i-1] || v<mag[i+1]) continue;
        const divisor=mag[i-1]-2*v+mag[i+1];
        const shift=divisor ? Math.max(-.5,Math.min(.5,.5*(mag[i-1]-mag[i+1])/divisor)) : 0;
        const f=(i+shift)*rate/size;
        const midi=Math.round(69+12*Math.log2(f/440));
        const pc=mod(midi), weight=Math.sqrt(v);
        chroma[pc]=Math.max(chroma[pc],weight);
        if(f<260) bass[pc]=Math.max(bass[pc],weight);
      }
      frames.push({chroma,bass,energy});
      if(frames.length%30===0){
        if(isCancelled()) return null;
        onProgress(Math.min(99,Math.round(sample/mono.length*100)));
        await new Promise(resolve=>setTimeout(resolve,0));
      }
    }
    const average=flux.reduce((a,b)=>a+b,0)/Math.max(1,flux.length);
    const onsets=flux.map((v,i)=>i>3?Math.max(0,v-average*1.25):0);
    let best=-1, bestLag=0;
    for(let lag=Math.round(60/170/dt);lag<=Math.round(60/65/dt);lag++){
      let score=0;
      for(let i=lag;i<onsets.length;i++) score+=onsets[i]*onsets[i-lag];
      score=(score/(onsets.length-lag||1))*(1+.1*Math.exp(-((lag-12)**2)/30));
      if(score>best){ best=score; bestLag=lag; }
    }
    const bpm=best>0 ? Math.round(60/(bestLag*dt)) : 100;
    let first=frames.findIndex(f=>f.energy>.012);
    if(first<0) first=0;
    return {frames,bpm,offset:Math.max(0,+(first*dt-.065).toFixed(2)),duration:buffer.duration};
  }

  function chart(result,bpm,offset,beats){
    const interval=60/bpm*beats, cues=[];
    for(let time=offset;time<result.duration-.12;time+=interval){
      const left=Math.max(0,Math.round((time+.08)/dt));
      const right=Math.min(result.frames.length,Math.round((time+interval-.08)/dt));
      const chroma=new Float32Array(12), bass=new Float32Array(12);
      for(let i=left;i<right;i++){
        const frame=result.frames[i];
        for(let n=0;n<12;n++){ chroma[n]+=frame.chroma[n]; bass[n]+=frame.bass[n]; }
      }
      const total=chroma.reduce((a,b)=>a+b,0);
      if(!total){ cues.push({time,chord:24,estimated:true}); continue; }
      const scores=chords.slice(0,24).map(({pcs:[r,t,f]},id)=>({
        id,score:(chroma[r]+chroma[t]+.84*chroma[f]+.27*bass[r])/total
      })).sort((a,b)=>b.score-a.score);
      cues.push({time,chord:scores[0].score>=.46?scores[0].id:24, estimated:scores[0].score-scores[1].score<.07});
    }
    return cues;
  }
  return {analyze,chart,chords};
})();
