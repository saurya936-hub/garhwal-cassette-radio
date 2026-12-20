'use strict';
window.mountRapBackground=({film,stage,label,sceneControl})=>{
  const clips=[
    {src:'rap-background-0.mp4',poster:'rap-background-0.webp'},
    {src:'rap-background-1.mp4',poster:'rap-background-1.webp'}
  ];
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let active=false,preview=false,selected=false,playing=false,index=0,loaded=false;
  function sync(){
    if(!active||document.hidden||reduced?.matches||(!preview&&!playing)){
      if(!film.paused)film.pause();
      return;
    }
    if(film.paused)try{film.play()?.catch(()=>{});}catch{}
  }
  function load(i){
    index=i;
    film.muted=true;
    film.loop=false;
    film.poster=clips[i].poster;
    film.src=clips[i].src;
    stage.style.setProperty('--rap-poster','url("'+clips[i].poster+'")');
    loaded=true;
    sync();
  }
  film.addEventListener('ended',()=>{
    if(active&&loaded&&(preview||playing))load((index+1)%clips.length);
  });
  document.addEventListener('visibilitychange',sync);
  reduced?.addEventListener?.('change',sync);
  return {
    enter(fromClick){
      active=true;preview=Boolean(fromClick);selected=false;playing=false;
      stage.dataset.rap='true';sceneControl.hidden=true;
      label.textContent='Rap visuals';film.hidden=false;
      load(0);
    },
    leave(){
      if(!active)return;
      active=false;preview=false;selected=false;playing=false;
      sync();
      stage.dataset.rap='false';stage.style.removeProperty('--rap-poster');
      film.hidden=true;sceneControl.hidden=false;loaded=false;
      film.removeAttribute('src');film.load();
    },
    isActive(){return active;},
    startPreview(){if(active&&!selected){preview=true;sync();}},
    stopPreview(){if(preview){preview=false;sync();}},
    setTrackPlaying(value){
      if(!active)return;
      preview=false;selected=true;playing=Boolean(value);sync();
    }
  };
};
