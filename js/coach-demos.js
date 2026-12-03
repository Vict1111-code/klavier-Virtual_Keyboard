/* Curated beginner arrangements: timing is in beats, with a two-beat count-in. */
const KlavierCoachDemos = (() => {
  const arrangements={
    twinkle:[[0,0],[4,10],[6,0],[8,10],[10,0],[12,14],[14,0],
             [18,10],[20,0],[22,14],[24,0],[26,10],[28,0],[30,14],
             [32,0],[36,10],[38,0],[40,10],[42,0],[44,14],[46,0]],
    ode:[[0,0],[4,14],[8,0],[12,14],[16,0],[20,14],[24,0],[27,14],[29,0]],
    grace:[[1,0],[7,10],[10,0],[14,0],[19,14]]
  };

  function make(id,chords){
    const song=KLAVIER_SONGS[id], lead=2, beat=60/song.bpm, rate=16000;
    const beats=song.notes.reduce((sum,[,length])=>sum+length,0);
    const samples=new Float32Array(Math.ceil((lead+beats+.35)*beat*rate));

    function tone(midi,start,length,volume,bright=false){
      const first=Math.round(start*beat*rate);
      const count=Math.min(samples.length-first,Math.floor(length*beat*rate));
      const step=2*Math.PI*440*2**((midi-69)/12)/rate;
      for(let i=0;i<count;i++){
        const t=i/rate, tail=(count-i)/rate;
        const envelope=Math.min(1,t/.012,tail/.045)*Math.exp(-t*(bright?2.9:.75));
        const wave=Math.sin(i*step)+(bright?.29:.12)*Math.sin(i*step*2);
        samples[first+i]+=volume*envelope*wave;
      }
    }
    tone(81,0,.11,.085,true);
    tone(81,1,.11,.085,true);
    let at=lead;
    for(const [pitch,length] of song.notes){
      tone(60+pitch,at,length*.93,.21,true);
      at+=length;
    }
    const plan=arrangements[id];
    for(let i=0;i<plan.length;i++){
      const [time,chord]=plan[i], [root,...others]=chords[chord].pcs;
      const length=(plan[i+1]?.[0]??beats)-time;
      tone(36+root,time+lead,length,.085);
      others.forEach(pc=>tone(48+pc,time+lead,length,.057));
    }

    const data=new ArrayBuffer(44+samples.length*2), view=new DataView(data);
    const stamp=(offset,word)=>[...word].forEach((char,i)=>view.setUint8(offset+i,char.charCodeAt(0)));
    stamp(0,'RIFF');view.setUint32(4,data.byteLength-8,true);stamp(8,'WAVE');
    stamp(12,'fmt ');view.setUint32(16,16,true);
    view.setUint16(20,1,true);view.setUint16(22,1,true);
    view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);
    view.setUint16(32,2,true);view.setUint16(34,16,true);stamp(36,'data');
    view.setUint32(40,samples.length*2,true);
    samples.forEach((sample,i)=>view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,sample))*32767),true));
    return {
      title:song.title,bpm:song.bpm,audio:new Blob([data],{type:'audio/wav'}),
      cues:plan.map(([time,chord])=>({time:(time+lead)*beat,chord,estimated:false}))
    };
  }
  return {make};
})();
