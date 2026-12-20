'use strict';
window.mountJagarBackground=({film,stage,label,sceneControl})=>{
  const clips=[
    {src:'jagar-dev.mp4',poster:'jagar-dev.webp',sound:true},
    {src:'jagar-animation.mp4',poster:'jagar-animation.webp',sound:false}
  ];
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let index=0;
  let active=false, preview=false, trackPlaying=false, selected=false, loaded=false, volume=.65;
  function sync(){
    film.muted=!clips[index].sound;
    // Keep the source clip’s own sound underneath the selected Jagar.
    film.volume=volume*(trackPlaying&&!preview ? .25 : 1);
    if(!active||document.hidden||reduced?.matches||(!preview&&!trackPlaying)){
      if(!film.paused)film.pause();
      return;
    }
    if(film.paused)try{film.play()?.catch(()=>{});}catch{}
  }
  function show(i){
    index=i;
    const clip=clips[index];
    film.loop=false;
    film.poster=clip.poster;
    film.src=clip.src;
    loaded=true;
    stage.style?.setProperty('--jagar-poster','url("'+clip.poster+'")');
    sync();
  }
  film.addEventListener('ended',()=>{
    if(active&&loaded)show((index+1)%clips.length);
  });
  function enter(fromClick){
    active=true;preview=Boolean(fromClick);trackPlaying=false;selected=false;
    stage.dataset.jagar='true';
    sceneControl.hidden=true;
    label.textContent='Jagar performance';
    film.hidden=false;
    show(0);
  }
  function leave(){
    if(!active)return;
    active=false;preview=false;trackPlaying=false;sync();
    film.hidden=true;
    stage.dataset.jagar='false';
    stage.style?.removeProperty('--jagar-poster');
    sceneControl.hidden=false;
    film.removeAttribute('src');
    loaded=false;
    film.load();
  }
  document.addEventListener('visibilitychange',sync);
  reduced?.addEventListener?.('change',sync);
  return {
    enter,leave,
    isActive(){return active;},
    startPreview(){if(active&&!selected){preview=true;sync();}},
    stopPreview(){if(preview){preview=false;sync();}},
    setTrackPlaying(value){
      if(!active)return;
      // A loading or unavailable track must not cut off the visual preview.
      if(!value&&!selected&&preview)return;
      preview=false;selected=true;
      trackPlaying=Boolean(value);
      sync();
    },
    setVolume(value){volume=Math.max(0,Math.min(1,value/100));sync();}
  };
};
