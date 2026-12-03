/* Import, correct and play along with a local audio file. */
window.KlavierCoach = (() => {
  const byId=id=>document.getElementById(id);
  const file=byId('coachFile'), audio=byId('coachAudio'), controls=byId('coachControls');
  const demo=byId('coachDemo'), estimates=byId('coachEstimates');
  const roll=byId('coachRoll'), keyTest=byId('coachKeyTest'), detected=byId('coachDetectedKeys');
  const panel=byId('coachPanel');
  const down=new Map();
  const keyNames={Semicolon:';',Quote:"'",Backslash:'\\',BracketLeft:'[',BracketRight:']',Comma:','};

  function reportKeys(){
    detected.hidden=!keyTest.checked;
    detected.textContent='Keys received: '+([...down.values()].join(' + ')||'none');
  }
  function clearDetected(){ down.clear(); reportKeys(); }
  keyTest.addEventListener('change',clearDetected);
  window.addEventListener('blur',clearDetected);
  window.addEventListener('keydown',e=>{
    if(!keyTest.checked || !panel.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const focused=document.activeElement;
    if(focused!==keyTest && (focused?.matches('input, select, textarea')||focused?.isContentEditable)) return;
    const label=keyNames[e.code]||(/^Key[A-Z]$/.test(e.code)?e.code.slice(3):'');
    if(label){ down.set(e.code,label); reportKeys(); }
  });
  window.addEventListener('keyup',e=>{if(down.delete(e.code)) reportKeys();});
  const status=byId('coachStatus'), fps=byId('coachBpm'), offset=byId('coachOffset');
  const spacing=byId('coachSpacing'), grid=byId('coachGrid');
  const select=byId('coachCue'), fix=byId('coachChord'), stage=byId('coachStage');
  const target=byId('coachTarget'), score=byId('coachScore');
  const {analyze,chart,chords}=KlavierAnalysis;
  chords.forEach((c,i)=>fix.add(new Option(c.label,i)));
  Object.entries(KLAVIER_SONGS).forEach(([id,song])=>demo.add(new Option(song.title,id)));
  const labels=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  const mod=n=>(n%12+12)%12;
  let result=null,cues=[], points=new Set(), loadId=0,url=null,raf=0;
  let input=null, transpose=0, lastHint='',shown=new Map(), nextIndex=0;
  const rollSteps=new Map();
  const ahead=2.6, chordTolerance=.32, noteGrace=.36;
  function rollGap(i){
    const end=cues[i+1]?.time ?? (Number.isFinite(audio.duration) ? audio.duration : cues[i].time+1);
    return Math.max(.035,Math.min(.33,(end-cues[i].time)/3));
  }
  function cueDeadline(i){
    return cues[i].time+(roll.checked ? 2*rollGap(i)+noteGrace : chordTolerance);
  }
  function advanceExpired(t){
    while(nextIndex<cues.length && cueDeadline(nextIndex)<t) nextIndex++;
  }
  function nextSingle(){
    const i=cues.findIndex((c,n)=>n>=nextIndex && c.chord!==24 && !points.has(n));
    if(i<0) return null;
    const cue=cues[i], step=rollSteps.get(i)||0;
    const pcs=currentNotes(cue);
    return {i,step,pc:pcs[step],pos:inputPositions(pcs)[step],time:cue.time+step*rollGap(i)};
  }
  function cleanDrops(visible){
    shown.forEach((el,i)=>{if(!visible.has(i)){el.remove();shown.delete(i);}});
  }
  function showDrop(id,label,left,progress){
    let el=shown.get(id);
    if(!el){el=document.createElement('span');el.className='coach-drop';stage.append(el);shown.set(id,el);}
    el.textContent=label;
    el.style.left=left+'%';
    el.style.top=Math.max(0,Math.min(1.07,progress))*76+'%';
  }
  function showHint(message){
    if(message!==lastHint){lastHint=message;target.textContent=message;}
  }
  const timeLabel=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')+'.'+Math.floor(t%1*10);

  function setCueOptions(){
    select.replaceChildren(...cues.map((cue,i)=>new Option(cueLabel(i),i)));
    select.disabled=!cues.length; fix.disabled=!cues.length;
    if(cues.length) fix.value=cues[0].chord;
  }
  function cueLabel(i){
    const cue=cues[i];
    return timeLabel(cue.time)+' · '+chords[cue.chord].label+(cue.estimated?' (check)':'');
  }
  function resetTimeline(){
    points.clear(); nextIndex=0; rollSteps.clear();
    shown.forEach(el=>el.remove()); shown.clear();
    render();
  }
  function rebuild(){
    if(!result) return;
    const bpm=Number(fps.value), start=Number(offset.value);
    if(!fps.checkValidity() || !offset.checkValidity()){
      status.textContent='Use 45–220 BPM and a first beat from 0 to 30 seconds.'; return;
    }
    if(start>=result.duration-.12){status.textContent='The first beat must fall before the song ends.';return;}
    audio.pause();
    audio.currentTime=0;
    cues=chart(result,bpm,start,Number(spacing.value));
    setCueOptions(); resetTimeline();
    status.textContent='Estimated '+cues.length+' cues at '+bpm+' BPM. Play the song, or correct the guesses first.';
  }
  function currentNotes(cue){
    return cue===undefined?[]:chords[cue.chord].pcs;
  }
  function inputPositions(pcs){
    if(!pcs.length) return [];
    const start=mod(pcs[0]-transpose);
    return pcs.map(pc=>start+mod(pc-pcs[0]));
  }
  function render(){
    if(!cues.length){
      if(input) input.highlight([]);
      target.textContent='Choose or import a song to see the falling cues.';
      score.textContent='';
      return;
    }
    const t=audio.currentTime;
    advanceExpired(t);
    let due=0;
    for(let i=0;i<nextIndex;i++) if(cues[i].chord!==24) due++;
    score.textContent='Hit '+points.size+' · Missed '+Math.max(0,due-[...points].filter(i=>i<nextIndex).length);

    if(roll.checked){
      const next=nextSingle(), visible=new Set();
      if(next && next.time<t+ahead){
        const id='note:'+next.i+':'+next.step, key=input?input.keyLabel(next.pos):labels[next.pc];
        visible.add(id);
        // Each successive note gets its own arrival time and visual cue.
        const travel=next.step ? Math.max(.16,rollGap(next.i)) : ahead;
        showDrop(id,key,50,Math.min(1,1-(next.time-t)/travel));
      }
      cleanDrops(visible);
      if(input) input.highlight(!audio.paused&&next?[next.pos]:[]);
      showHint(next
        ? chords[cues[next.i].chord].label+' chord · Note '+(next.step+1)+' of 3 · '+labels[next.pc]
          +(input?' · Tap '+input.keyLabel(next.pos):'')
        : (audio.ended?'Song finished.':'No more notes.'));
      return;
    }

    let hinted=-1;
    const visible=new Set();
    for(let i=nextIndex;i<cues.length && cues[i].time<t+ahead;i++){
      const cue=cues[i];
      if(cue.chord===24 || points.has(i)) continue;
      if(hinted===-1) hinted=i;
      visible.add(i);
      showDrop(i,chords[cue.chord].label,(i%3)*33.333+16.666,1-(cue.time-t)/ahead);
    }
    cleanDrops(visible);
    if(hinted===-1) hinted=cues.findIndex((cue,i)=>i>=nextIndex && cue.chord!==24 && !points.has(i));
    const cue=cues[hinted], pcs=currentNotes(cue), positions=inputPositions(pcs);
    if(input) input.highlight(!audio.paused?positions:[]);
    const type=input&&positions.length?' · Hold '+positions.map(pos=>input.keyLabel(pos)).join(' + '):'';
    showHint(cue ? chords[cue.chord].label+' · '+pcs.map(pc=>labels[pc]).join(' · ')+type
      : (audio.ended?'Song finished.':'No more chord cues.'));
  }
  function tick(){
    render();
    if(!audio.paused) raf=requestAnimationFrame(tick);
  }
  function pause(){
    if(!audio.paused) audio.pause();
    if(input) input.highlight([]);
  }

  function clearSource(){
    pause(); result=null; cues=[]; controls.hidden=true; resetTimeline();
    if(url){ URL.revokeObjectURL(url); url=null; audio.removeAttribute('src'); audio.load(); }
  }
  demo.addEventListener('change',()=>{
    if(!demo.value) return;
    ++loadId;
    clearSource(); file.value='';
    const selection=KlavierCoachDemos.make(demo.value,chords);
    url=URL.createObjectURL(selection.audio);
    cues=selection.cues; setCueOptions();
    audio.src=url;
    estimates.hidden=true;
    controls.hidden=false;
    resetTimeline();
    status.textContent=selection.title+' · '+selection.bpm+' BPM · Press play for a two-beat count-in.';
  });
  file.addEventListener('change',async()=>{
    const item=file.files[0];
    if(!item) return;
    const id=++loadId;
    clearSource(); demo.value='';
    if(item.size>32*1024*1024){status.textContent='Choose a file under 32 MB.';return;}
    status.textContent='Reading the audio in your browser…';
    try {
      const decoder=new OfflineAudioContext(1,1,44100);
      const decoded=await decoder.decodeAudioData(await item.arrayBuffer());
      if(id!==loadId) return;
      if(decoded.duration>240 || decoded.duration<2){
        status.textContent='Choose a clip between 2 seconds and 4 minutes.'; return;
      }
      const analysis=await analyze(decoded,p=>{
        if(id===loadId) status.textContent='Estimating chords and tempo… '+p+'%';
      },()=>id!==loadId);
      if(id!==loadId) return;
      result=analysis;
      url=URL.createObjectURL(item);
      audio.src=url;
      fps.value=Math.min(220,Math.max(45,result.bpm));
      offset.value=Math.min(30,result.offset);
      estimates.hidden=false;
      controls.hidden=false;
      rebuild();
    } catch(error){
      if(id===loadId) status.textContent='Could not read this audio. Try a WAV or MP3 file.';
    }
  });
  grid.addEventListener('click',rebuild);
  select.addEventListener('change',()=>{const cue=cues[Number(select.value)];if(cue) fix.value=cue.chord;});
  fix.addEventListener('change',()=>{
    const i=Number(select.value), cue=cues[i];
    if(!cue) return;
    cue.chord=Number(fix.value); cue.estimated=false; rollSteps.delete(i);
    select.options[i].textContent=cueLabel(i);
    render();
  });
  byId('coachSeek').addEventListener('click',()=>{
    const cue=cues[Number(select.value)];
    if(cue) audio.currentTime=Math.max(0,cue.time-.8);
  });
  byId('coachSpeed').addEventListener('change',e=>audio.playbackRate=Number(e.target.value));
  audio.addEventListener('loadedmetadata',()=>audio.playbackRate=Number(byId('coachSpeed').value));
  audio.addEventListener('play',()=>{
    document.dispatchEvent(new Event('klavier:coachstart'));
    cancelAnimationFrame(raf); tick();
  });
  audio.addEventListener('pause',()=>{cancelAnimationFrame(raf);render();});
  audio.addEventListener('ended',()=>{cancelAnimationFrame(raf);render();});
  audio.addEventListener('seeking',resetTimeline);
  panel.addEventListener('toggle',()=>{if(!panel.open){pause();clearDetected();}});
  roll.addEventListener('change',()=>{
    if(!audio.paused) audio.focus();
    resetTimeline();
  });

  return {
    connect(adapter){input=adapter;},
    setTranspose(value){transpose=value;render();},
    pause,
    note(midi,held){
      if(!cues.length || audio.paused || audio.seeking) return;
      const t=audio.currentTime;
      advanceExpired(t);
      if(roll.checked){
        const next=nextSingle();
        if(!next || mod(midi)!==next.pc || t<next.time-noteGrace) return;
        if(next.step===2) points.add(next.i);
        else rollSteps.set(next.i,next.step+1);
        render();
        return;
      }
      const window=chordTolerance;
      const pcs=new Set(held);
      for(let i=Math.max(0,nextIndex-1);i<cues.length && cues[i].time<=t+window;i++){
        if(points.has(i)||Math.abs(cues[i].time-t)>window) continue;
        const required=currentNotes(cues[i]);
        if(required.length && pcs.size===required.length && required.every(pc=>pcs.has(pc))){
          points.add(i); render(); return;
        }
      }
    }
  };
})();
