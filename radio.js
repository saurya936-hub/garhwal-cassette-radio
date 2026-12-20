'use strict';
const $=id=>document.getElementById(id);
const scenes=mountSceneMotion({film:$('sceneFilm'),stage:$('radioBackdrop'),next:$('sceneChange'),label:$('sceneName'),initialAsset:3,idleAnimation:true});
const jagarBackground=mountJagarBackground({film:$('jagarFilm'),stage:$('radioBackdrop'),label:$('sceneName'),sceneControl:$('sceneChange')});
const rapBackground=mountRapBackground({film:$('rapFilm'),stage:$('radioBackdrop'),label:$('sceneName'),sceneControl:$('sceneChange')});
const motion={setPlaying(value){
  if(jagarBackground.isActive())jagarBackground.setTrackPlaying(value);
  else if(rapBackground.isActive())rapBackground.setTrackPlaying(value);
  else scenes.setPlaying(value);
}};
const player=makeCassettePlayer({container:$('cassette'),motion,status:$('playerNote'),playButton:$('playSong'),seek:$('seek'),elapsed:$('elapsed'),duration:$('duration'),videoWindow:$('videoWindow'),fallback:$('playbackFallback'),onEnded:()=>step(1,true)});
const volumeInput=$('radioVolume'),dial=$('radioDial');
try{volumeInput.value=localStorage.getItem('garhradio-volume')??'65'}catch{}
function syncVolume(){
  const volume=Number(volumeInput.value);
  volumeInput.setAttribute('aria-valuetext',volume+' percent');
  dial.style.setProperty('--dial-arc',(volume*2.7)+'deg');
  dial.style.setProperty('--dial-needle',(-135+volume*2.7)+'deg');
  player.setVolume(volume);
  jagarBackground.setVolume(volume);
  try{localStorage.setItem('garhradio-volume',String(volume))}catch{}
}
volumeInput.oninput=syncVolume;
syncVolume();
const watchLink=t=>{
  if(t.watchUrl)return t.watchUrl;
  const u=new URL('https://www.youtube.com/watch');
  u.searchParams.set('v',t.id);
  if(t.start>0)u.searchParams.set('t',String(t.start)+'s');
  return u.href;
};
const eraOf=t=>{
  const year=t.release_year||t.catalog_year;
  if(year)return year<2010?'classics':year<2020?'2010s':year<2024?'2020s':'recent';
  return {'Cassette-era classics':'classics','2010s favourites':'2010s','2020–2023':'2020s','2024 onward':'recent'}[t.era];
};
const clean=s=>s.normalize('NFC').trim().toLocaleLowerCase();
let current=-1, rows=new Map(), playlist='none', queue='none', activeTracks=[];
function switchPlaylist(next,updateLink=false){
  if(next!=='none'&&next!==queue){
    const selected=activeTracks[current]?.id;
    queue=next;
    activeTracks=next==='jagar'?jagarTracks:next==='rap'?rapTracks:tracks;
    if(current>=0)player.reset();
    let restoreScene=false;
    if(next!=='jagar'&&jagarBackground.isActive()){jagarBackground.leave();restoreScene=true;}
    if(next!=='rap'&&rapBackground.isActive()){rapBackground.leave();restoreScene=true;}
    if(next==='jagar'||next==='rap'){
      scenes.setPlaying(false);
      (next==='jagar'?jagarBackground:rapBackground).enter(updateLink);
    }else if(restoreScene)scenes.showCurrent();
    current=activeTracks.findIndex(t=>t.id===selected);
    $('q').value='';
    $('era').value='all';
  }
  if(next==='none'&&playlist==='jagar')jagarBackground.stopPreview();
  if(next==='jagar'&&playlist!=='jagar'&&updateLink)jagarBackground.startPreview();
  if(next==='none'&&playlist==='rap')rapBackground.stopPreview();
  if(next==='rap'&&playlist!=='rap'&&updateLink)rapBackground.startPreview();
  playlist=next;
  $('playlistHeading').textContent=playlist==='jagar'?'Jagar / जागर':playlist==='songs'?'Song':playlist==='rap'?'Rap / रैप':'Playlists';
  $('playlistContent').hidden=playlist==='none';
  $('jagarNote').hidden=playlist!=='jagar';
  $('rapNote').hidden=playlist!=='rap';
  $('songsPlaylist').setAttribute('aria-pressed',String(playlist==='songs'));
  $('jagarPlaylist').setAttribute('aria-pressed',String(playlist==='jagar'));
  $('rapPlaylist').setAttribute('aria-pressed',String(playlist==='rap'));
  if(updateLink){
    const url=new URL(location.href);
    url.hash=playlist==='jagar'?'jagar':playlist==='songs'?'song':playlist==='rap'?'rap':'';
    history.replaceState(null,'',url.href);
  }
  renderList();
}
function visibleTracks(){
  const q=clean($('q').value),filter=$('era').value;
  return activeTracks.flatMap((t,i)=>{
    const match=clean([t.title,t.roman,t.artist,t.album,t.release_year||t.catalog_year].filter(Boolean).join(' ')).includes(q);
    return match&&(filter==='all'||(filter==='dated'?Boolean(t.release_year):filter===eraOf(t)))?[i]:[];
  });
}
function select(index,play=false,continueQueue=false){
  if(rows.has(current))rows.get(current).removeAttribute('aria-current');
  current=index;
  if(rows.has(current))rows.get(current).setAttribute('aria-current','true');
  const t=activeTracks[current];
  $('title').textContent=t?.title??(queue==='none'?'Ready to play':'कोई गीत नहीं मिला।');
  $('artist').textContent=t?.artist??'';
  $('artist').hidden=!t?.artist;
  $('out').hidden=!t;
  $('playSong').disabled=!t&&queue!=='none';
  if(t) {
    $('out').href=watchLink(t);
    $('playbackFallback').href=$('out').href;
    $('out').setAttribute('aria-label',t.roman+' — Play on YouTube (new tab)');
  } else {
    $('out').removeAttribute('href');
    $('playbackFallback').removeAttribute('href');
  }
  if(play&&t)player.load(t,true,continueQueue);
}
function renderList(){
  const ids=visibleTracks();
  rows=new Map();
  $('tracks').replaceChildren(...(playlist==='none'?[]:ids).map(i=>{
    const t=activeTracks[i], li=document.createElement('li'), link=document.createElement('button'),title=document.createElement('strong'), sub=document.createElement('span');
    link.className='track';link.type='button';
    link.setAttribute('aria-label',t.title+' · '+t.roman+' — Play here');
    title.textContent=t.title;
    sub.textContent=[t.roman===t.title?null:t.roman,t.artist,t.style,t.date_basis==='upload'?'Uploaded '+t.catalog_date:t.date_basis==='recording'?'Recorded '+t.catalog_date:t.release_year||null].filter(Boolean).join(' · ');
    link.append(title,sub);li.append(link);
    link.addEventListener('click',()=>select(i,true));
    rows.set(i,link);
    return li;
  }));
  $('empty').hidden=!!ids.length;
  $('prev').disabled=$('next').disabled=$('shuffle').disabled=ids.length<2;
  const index=ids.includes(current)?current:ids[0]??-1;
  if(current!==-1&&index!==current)player.reset();
  select(index);
}
function step(delta,continueQueue=false){
  const list=visibleTracks(),pos=list.indexOf(current);
  if(list.length>1)select(list[(pos+delta+list.length)%list.length],true,continueQueue);
}
$('q').oninput=renderList;
$('era').onchange=renderList;
$('playSong').onclick=()=>{
  if(queue==='none'){
    queue='songs';
    activeTracks=tracks;
    renderList();
  }
  if(current>=0)player.load(activeTracks[current],true);
};
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('shuffle').onclick=()=>{
  const others=visibleTracks().filter(i=>i!==current);
  if(others.length)select(others[Math.floor(Math.random()*others.length)],true);
};
$('songsPlaylist').onclick=()=>{
  if(playlist==='songs'&&player.hasLoadedTrack()){switchPlaylist('none',true);return;}
  if(queue==='songs'&&player.hasLoadedTrack()){
    // Opening the list during an existing Songs session is a view-only change.
    switchPlaylist('songs',true);
    return;
  }
  toggleAutoplayPlaylist('songs');
};
function toggleAutoplayPlaylist(name){
  if(playlist===name&&player.hasLoadedTrack()){switchPlaylist('none',true);return;}
  const wasSameQueue=queue===name;
  // The button click is the playback gesture; hash navigation never requests play.
  $('q').value='';
  $('era').value='all';
  switchPlaylist(name,true);
  if(!activeTracks.length)return;
  if(wasSameQueue)player.reset(); // Reopening should start track one, not toggle pause.
  select(0,true);
}
$('jagarPlaylist').onclick=()=>toggleAutoplayPlaylist('jagar');
$('rapPlaylist').onclick=()=>toggleAutoplayPlaylist('rap');
const showLinkedPlaylist=()=>switchPlaylist(location.hash==='#jagar'?'jagar':location.hash==='#song'?'songs':location.hash==='#rap'?'rap':'none');
if(typeof window!=='undefined')window.addEventListener('hashchange',showLinkedPlaylist);
showLinkedPlaylist();
