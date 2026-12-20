'use strict';
window.mountJagarBackground=({film,stage,label,sceneControl})=>{
  let active=false, preview=false, trackPlaying=false, selected=false, loaded=false, volume=.65;
  function sync(){
    film.muted=false;
    // Keep the source clip’s own sound underneath the selected Jagar.
    film.volume=volume*(trackPlaying&&!preview ? .25 : 1);
    if(!active||document.hidden||(!preview&&!trackPlaying)){
      if(!film.paused)film.pause();
      return;
    }
    if(film.paused)try{film.play()?.catch(()=>{});}catch{}
  }
  function enter(fromClick){
    active=true;preview=Boolean(fromClick);trackPlaying=false;selected=false;
    stage.dataset.jagar='true';
    sceneControl.hidden=true;
    label.textContent='Jagar performance';
    film.hidden=false;
    film.poster='jagar-dev.webp';
    if(!loaded){film.src='jagar-dev.mp4';loaded=true;}
    film.loop=true;
    sync();
  }
  function leave(){
    if(!active)return;
    active=false;preview=false;trackPlaying=false;sync();
    film.hidden=true;
    stage.dataset.jagar='false';
    sceneControl.hidden=false;
    film.removeAttribute('src');
    loaded=false;
    film.load();
  }
  document.addEventListener('visibilitychange',sync);
  return {
    enter,leave,
    isActive(){return active;},
    startPreview(){if(active&&!selected){preview=true;sync();}},
    stopPreview(){if(preview){preview=false;sync();}},
    setTrackPlaying(value){
      if(!active)return;
      preview=false;selected=true;
      trackPlaying=Boolean(value);
      sync();
    },
    setVolume(value){volume=Math.max(0,Math.min(1,value/100));sync();}
  };
};
