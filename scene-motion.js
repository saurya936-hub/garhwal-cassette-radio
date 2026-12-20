'use strict';
(() => {
  const scenes = [
    ['Hill bus window', 0], ['Cassette deck', 1], ['Terraced fields at dawn', 2],
    ['Garhwali village window', 3], ['Mountain road waterfall', 5]
  ];
  window.mountSceneMotion = ({film, next, stage, label, prefix = '', key, initialAsset, idleAnimation = false}) => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = navigator.connection;
    let scene = Math.max(0, scenes.findIndex(([,asset])=>asset===initialAsset)), playing = false, source;
    let intro = Boolean(idleAnimation);
    if(initialAsset==null && key)try { scene = Number(localStorage.getItem(key)) || 0; } catch {}
    const canAnimate = () => !reduced.matches && !connection?.saveData;
    const active = () => (playing || intro) && !document.hidden && canAnimate() && Boolean(source);
    function sync() {
      if (!active()) {
        film.pause();
        return;
      }
      if (film.ended && !intro) { advance(); return; }
      if (film.paused) {
        try { film.play()?.catch(() => {}); } catch {}
      }
    }
    function draw() {
      scene = ((scene % scenes.length) + scenes.length) % scenes.length;
      const [name, asset] = scenes[scene], base = prefix + 'scene-' + asset;
      const poster = base + '.webp';
      if (label) label.textContent = name;
      if (stage) stage.style.backgroundImage = 'url(' + poster + ')';
      if (film.poster !== new URL(poster, document.baseURI).href) film.poster = poster;
      film.hidden = false;
      const phone = asset === 5 && innerWidth / innerHeight < .85;
      const high = asset === 5 && innerWidth >= 960 && innerWidth * devicePixelRatio >= 2560 &&
        (!connection?.effectiveType || connection.effectiveType === '4g');
      const newSource = canAnimate() ? base + (phone ? '-phone' : high ? '-4k' : '') + '.mp4' : '';
      if (newSource !== source) {
        film.pause();
        source = newSource;
        if (source) film.src = source;
        else film.removeAttribute('src');
        film.load();
      }
      if(initialAsset==null && key)try { localStorage.setItem(key, String((scene + 1) % scenes.length)); } catch {}
      sync();
    }
    function advance() { scene++; draw(); }
    next.addEventListener('click', advance);
    // Let the video clock decide: buffering, pausing and background tabs never shorten the shot.
    film.loop = intro;
    film.defaultPlaybackRate = film.playbackRate = 1;
    film.addEventListener('ended', () => {
      if (film.ended && active() && !intro) advance();
    });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener?.('change', draw);
    connection?.addEventListener?.('change', draw);
    draw();
    return {showCurrent:draw,setPlaying(value) { intro=false; film.loop=false; playing=Boolean(value); sync(); }};
  };
})();
