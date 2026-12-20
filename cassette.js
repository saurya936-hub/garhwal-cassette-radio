'use strict';
(() => {
  function time(value){
    const secs=Math.max(0,Math.floor(Number(value)||0));
    return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
  }
  window.makeCassettePlayer=({container,motion,status,playButton,seek,elapsed,duration,videoWindow,fallback,onEnded})=>{
    let frame,player,requested=false,ready=false,run=null,deadline=null,track,last=null,autoplay=false,endGuard=false,canEnd=false,base=0,volume=65,waiting=false,issue=null,resumeWhenVisible=false;
    const setNote=(message='',showFallback=false)=>{
      if(status.textContent!==message)status.textContent=message;
      status.hidden=!message;
      if(fallback)fallback.hidden=!showFallback;
    };
    function moving(value){
      container.dataset.playing=String(value);
      motion.setPlaying(value);
      const label=value?'Pause':'Play';
      playButton.setAttribute('aria-label',label);
      playButton.title=label;
    }
    function clearDeadline(){clearTimeout(deadline);deadline=null}
    function arm(){
      if(deadline!==null)return;
      deadline=setTimeout(()=>{
        deadline=null;waiting=false;issue='stall';
        moving(false);
        setNote('YouTube has not started. Try Play inside the video, or open it on YouTube.',true);
      },8500);
    }
    function begin(){waiting=true;issue=null;setNote('Starting YouTube…');arm()}
    function fail(kind,message){
      clearDeadline();waiting=false;issue=kind;moving(false);
      setNote(message,true);
    }
    function timeline(position=0,total=0){
      seek.disabled=!(total>0);
      seek.max=String(total||1);
      seek.value=String(Math.max(0,Math.min(total,position)));
      elapsed.textContent=time(position);duration.textContent=time(total);
    }
    function stop(){
      ready=false;last=null;endGuard=false;canEnd=false;waiting=false;issue=null;
      clearInterval(run);run=null;clearDeadline();resumeWhenVisible=false;
      moving(false);timeline();
    }
    function mostlyVisible(target){
      if(document.hidden)return false;
      const r=target.getBoundingClientRect();
      if(!r.width||!r.height)return false;
      const x=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0));
      const y=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));
      return x*y>=r.width*r.height*.51;
    }
    function startIfVisible(){
      if(resumeWhenVisible&&ready&&mostlyVisible(videoWindow)){
        resumeWhenVisible=false;begin();player.playVideo();
      }
    }
    if(typeof IntersectionObserver==='function'){
      new IntersectionObserver(startIfVisible,{threshold:[.51,1]}).observe(videoWindow);
      document.addEventListener('visibilitychange',startIfVisible);
    }
    function finishTrack(pauseAtBoundary=false){
      if(!track||!canEnd||endGuard)return false;
      endGuard=true;
      if(pauseAtBoundary)player.pauseVideo();
      clearDeadline();waiting=false;issue=null;
      setNote();
      moving(false);
      onEnded?.();
      return true;
    }
    function tick(){
      if(!ready||!player||!track)return;
      const now=Number(player.getCurrentTime())||0, length=Number(player.getDuration())||0;
      const finish=track.embedEnd??track.end;
      timeline(Math.max(0,now-base),Math.max(0,(finish||length)-base));
      if(player.getPlayerState()===1){
        if(last!==null&&now>last+.045)canEnd=true;
        if(finish&&now>=finish&&finishTrack(true))return;
        if(last!==null&&now>last+.045){clearDeadline();waiting=false;issue=null;setNote();moving(true)}
        last=now;
      }else{last=null;moving(false)}
    }
    function connect(){
      if(!frame||player||!window.YT?.Player)return;
      const active=frame;
      player=new window.YT.Player(active,{events:{
        onReady(e){
          if(frame!==active)return;
          player=e.target;ready=true;player.setVolume?.(volume);run=setInterval(tick,260);tick();
          if(resumeWhenVisible){startIfVisible();return;}
          if(autoplay&&mostlyVisible(videoWindow)&&!issue)player.playVideo();
          else if(!issue){clearDeadline();waiting=false;setNote('Press Play inside the cassette.');}
        },
        onStateChange(e){
          if(frame!==active)return;
          if(e.data!==1){last=null;moving(false)}
          if(e.data===3&&!waiting&&!issue)begin();
          if(e.data===2&&canEnd){clearDeadline();waiting=false;issue=null;setNote();}
          if(e.data===0&&canEnd){clearDeadline();waiting=false;}
          if(e.data===0&&finishTrack())return;
          tick();
        },
        onAutoplayBlocked(){
          if(frame===active)fail('blocked','Your browser blocked automatic playback. Press Play inside the video, or open it on YouTube.');
        },
        onError(e){
          if(frame!==active)return;
          stop();
          const code=Number(e.data);
          if(code===101||code===150)fail('unavailable','The uploader does not allow this video to play on other sites.');
          else if(code===100)fail('unavailable','This video is private or no longer available.');
          else if(code===153)fail('unavailable','YouTube could not verify this embedded player.');
          else fail('error','YouTube could not play this video here. Try again or open it on YouTube.');
        }
      }});
    }
    function ensureApi(){
      if(window.YT?.Player){connect();return}
      if(requested)return;
      requested=true;
      window.onYouTubeIframeAPIReady=connect;
      const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';
      script.onerror=()=>{requested=false;script.remove();clearDeadline();if(frame)fail('api','The radio controls could not connect. Try Play inside the video, or open it on YouTube.');};
      document.head.append(script);
    }
    function reset(){
      const previous=player,hadSelection=Boolean(track);player=null;frame=null;track=null;
      container.dataset.loaded='false';
      if(hadSelection)stop();
      try{previous?.destroy()}catch{}
      const idle=document.createElement('span');idle.className='video-idle';idle.setAttribute('aria-hidden','true');idle.textContent='▷';
      videoWindow.replaceChildren(idle);setNote();
    }
    function load(song,attemptPlay,continueQueue=false){
      // A user selection, or a visible automatic transition, can reuse the initialized player.
      if(attemptPlay&&!continueQueue&&ready&&!mostlyVisible(videoWindow))
        videoWindow.scrollIntoView({block:'center',behavior:'instant'});
      if(attemptPlay&&track!==song&&ready&&player?.loadVideoById&&mostlyVisible(videoWindow)){
        track=song;base=song.embedStart??song.start??0;
        last=null;endGuard=false;canEnd=false;autoplay=true;
        resumeWhenVisible=false;clearDeadline();moving(false);timeline();begin();
        frame.title=song.roman+' — YouTube video player';
        const next={videoId:song.embedId||song.id,startSeconds:base};
        const end=song.embedEnd??song.end;
        if(end>base)next.endSeconds=end;
        player.loadVideoById(next);
        return;
      }
      if(track===song&&frame){
        if(issue==='unavailable')return;
        if(issue==='api'){ensureApi();return;}
        if(issue==='blocked'){
          videoWindow.scrollIntoView({block:'center',behavior:'instant'});frame.focus();
          if(ready){begin();player.playVideo();}
          return;
        }
        if(issue!=='error'&&!(issue==='stall'&&!ready)){
          if(ready&&canEnd&&player?.getPlayerState()===1){player.pauseVideo();clearDeadline();waiting=false;moving(false)}
          else if(ready){resumeWhenVisible=false;endGuard=false;begin();player.playVideo();}
          else {autoplay=Boolean(attemptPlay);begin();}
          return;
        }
      }
      reset();track=song;base=song.embedStart??song.start??0;
      container.dataset.loaded='true';moving(false);
      if(attemptPlay&&!continueQueue&&!mostlyVisible(videoWindow))videoWindow.scrollIntoView({block:'center',behavior:'instant'});
      autoplay=Boolean(attemptPlay&&mostlyVisible(videoWindow));
      resumeWhenVisible=Boolean(attemptPlay&&continueQueue&&!autoplay);
      const url=new URL('https://www.youtube-nocookie.com/embed/'+(song.embedId||song.id));
      url.searchParams.set('enablejsapi','1');
      url.searchParams.set('playsinline','1');
      url.searchParams.set('origin',location.origin);
      url.searchParams.set('autoplay',autoplay?'1':'0');
      if(base>0)url.searchParams.set('start',String(base));
      const end=song.embedEnd??song.end;
      if(end>base)url.searchParams.set('end',String(end));
      frame=document.createElement('iframe');frame.title=song.roman+' — YouTube video player';
      frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
      frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src=url.href;videoWindow.replaceChildren(frame);if(autoplay)begin();else setNote(resumeWhenVisible?'Next song is ready. Return to the cassette to start it.':'Press Play inside the cassette.');ensureApi();
    }
    seek.oninput=()=>{
      if(ready&&!seek.disabled){endGuard=false;player.seekTo(base+Number(seek.value),true);}
    };
    return {load,reset,hasLoadedTrack(){return Boolean(track&&frame);},setVolume(value){volume=Math.max(0,Math.min(100,Number(value)||0));if(ready)player?.setVolume?.(volume)}};
  };
})();
