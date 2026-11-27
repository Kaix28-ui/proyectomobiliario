(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const dialog = byId('tour');
  const motion = byId('motion');
  const status = byId('tour-status');
  const audio = byId('ambience');
  const soundButtons = document.querySelectorAll('.ambient');
  let viewer;
  let generation = 0;
  let timeout;
  let reference;
  let listening = false;

  function updateAudio() {
    soundButtons.forEach(button => {
      button.textContent = audio.paused ? 'Activar ambiente' : 'Silenciar ambiente';
      button.setAttribute('aria-pressed', String(!audio.paused));
    });
  }
  audio.volume = 0.35;
  soundButtons.forEach(button => button.addEventListener('click', async () => {
    if (!audio.paused) return audio.pause();
    try { await audio.play(); }
    catch { button.textContent = 'Reintentar audio'; }
  }));
  audio.addEventListener('play', updateAudio);
  audio.addEventListener('pause', updateAudio);
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); });

  function stopMotion() {
    generation++;
    clearTimeout(timeout);
    window.removeEventListener('deviceorientation', orient);
    reference = null;
    listening = false;
    motion.textContent = 'Activar giro del celular';
    motion.setAttribute('aria-pressed', 'false');
  }

  function orient(event) {
    if (!viewer || ![event.alpha, event.beta, event.gamma].every(Number.isFinite)) return;
    const rad = Math.PI / 180;
    const [a,b,g] = [event.alpha, event.beta, event.gamma].map(value => value * rad);
    // Project the rear-facing direction of the display into world coordinates.
    const east = -Math.cos(a)*Math.sin(g) - Math.sin(a)*Math.sin(b)*Math.cos(g);
    const north = -Math.sin(a)*Math.sin(g) + Math.cos(a)*Math.sin(b)*Math.cos(g);
    const yaw = Math.atan2(east,north)/rad;
    const pitch = Math.asin(Math.max(-1, Math.min(1,-Math.cos(b)*Math.cos(g))))/rad;
    if (!reference) {
      reference = { yaw: viewer.getYaw()-yaw, pitch: viewer.getPitch()-pitch };
      clearTimeout(timeout);
      status.textContent = 'Mueve el celular para mirar alrededor.';
      motion.textContent = 'Desactivar giro';
      motion.setAttribute('aria-pressed','true');
    }
    viewer.lookAt(Math.max(-85,Math.min(85,pitch+reference.pitch)),yaw+reference.yaw,viewer.getHfov(),0);
  }

  motion.addEventListener('click', async () => {
    if (listening) {
      stopMotion();
      status.textContent = 'Arrastra para mirar alrededor.';
      return;
    }
    const ticket = ++generation;
    listening = true;
    try {
      if (!window.isSecureContext) throw Error('Abre el enlace con HTTPS para usar el giro.');
      if (!window.DeviceOrientationEvent) throw Error('Este navegador no ofrece el giro.');
      if (typeof DeviceOrientationEvent.requestPermission === 'function' &&
          await DeviceOrientationEvent.requestPermission() !== 'granted') throw Error('Permiso de movimiento denegado.');
      if (ticket !== generation || !dialog.open) return;
      status.textContent = 'Mueve ligeramente el celular.';
      window.addEventListener('deviceorientation', orient);
      timeout = setTimeout(() => {
        stopMotion();
        status.textContent = 'Sin datos del sensor. Puedes arrastrar para mirar alrededor.';
      },3500);
    } catch (error) {
      if (ticket !== generation) return;
      stopMotion();
      status.textContent = error.message + ' Puedes arrastrar para mirar alrededor.';
    }
  });

  byId('open-tour').addEventListener('click', event => {
    const place = event.currentTarget.dataset.place;
    byId('tour-name').textContent = byId('detail-title').textContent + ' · 360°';
    dialog.showModal();
    motion.disabled = true;
    status.textContent = 'Cargando vista…';
    viewer = pannellum.viewer('panorama', {
      type:'equirectangular', panorama:'assets/360/'+place+'.jpg', autoLoad:true,
      pitch:-9, hfov:86, minHfov:44, maxHfov:105, showFullscreenCtrl:false,
      showControls:false, orientationOnByDefault:false, strings:{loadingLabel:'Cargando vista…'}
    });
    viewer.on('load', () => {
      motion.disabled = false;
      status.textContent = 'Arrastra para mirar alrededor.';
    });
    viewer.on('error', () => { status.textContent = 'No se pudo abrir la panorámica. Vuelve al interior e inténtalo otra vez.'; });
  });
  byId('exit-tour').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    stopMotion();
    if (viewer) viewer.destroy();
    viewer = null;
  });
})();
