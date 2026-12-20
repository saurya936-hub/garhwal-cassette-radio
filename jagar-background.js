'use strict';
window.mountJagarBackground=({film,stage,label,sceneControl})=>{
  const clips=[
    {src:'jagar-animation.mp4',poster:'jagar-animation.webp',sound:false},
    {src:'jagar-dev.mp4',poster:'jagar-dev.webp',sound:true}
  ];
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let active=false, open=false, allowSound=false, trackPlaying=false, index=0, volume=.65;
  let attempt;
  function shouldPlay(){return active&&(open||trackPlaying)&&!document.hidden&&!reduced?.matches;}
  function sync(){
    film.muted=!allowSound||!clips[index].sound;
    film.volume=volume*(trackPlaying ? .25 : 1);
    if(!shouldPlay()){
      if(!film.paused)film.pause();
      return;
    }
    if(!film.paused||attempt)return;
    const current=index;
    try{
      const p=film.play();
      if(!p?.catch)return;
      attempt=p;
      p.catch(error=>{
        if(attempt!==p||current!==index||!shouldPlay()||film.muted||error.name!=='NotAllowedError')return;
        film.muted=true;
        return film.play()?.catch(()=>{});
      }).finally(()=>{if(attempt===p)attempt=null;});
    }catch{}
  }
  function show(i){
    index=i;attempt=null;
    const clip=clips[i];
    film.loop=false;
    film.poster=clip.poster;
    film.src=clip.src;
    stage.style?.setProperty('--jagar-poster','url("'+clip.poster+'")');
    sync();
  }
  film.addEventListener('ended',()=>{
    if(active)show((index+1)%clips.length);
  });
  document.addEventListener('visibilitychange',sync);
  reduced?.addEventListener?.('change',sync);
  return {
    enter(fromClick){
      active=open=true;allowSound=Boolean(fromClick);trackPlaying=false;
      stage.dataset.jagar='true';sceneControl.hidden=true;
      label.textContent='Jagar performance';film.hidden=false;show(0);
    },
    leave(){
      if(!active)return;
      active=open=allowSound=trackPlaying=false;attempt=null;sync();
      stage.dataset.jagar='false';stage.style?.removeProperty('--jagar-poster');
      film.hidden=true;sceneControl.hidden=false;
      film.removeAttribute('src');film.load();
    },
    isActive(){return active;},
    startPreview(){if(active){open=allowSound=true;sync();}},
    stopPreview(){open=false;sync();},
    setTrackPlaying(value){if(active){trackPlaying=Boolean(value);sync();}},
    setVolume(value){volume=Math.max(0,Math.min(1,value/100));sync();}
  };
};
