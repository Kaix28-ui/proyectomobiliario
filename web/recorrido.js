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
  let filtered = null;
  let lastReading = 0;
  const wrapAngle = angle => ((angle + 180) % 360 + 360) % 360 - 180;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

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
    filtered = null;
    lastReading = 0;
    listening = false;
    motion.textContent = 'Activar giro del celular';
    motion.setAttribute('aria-pressed', 'false');
  }

  function orient(event) {
    if (!listening || !viewer || !dialog.open ||
        ![event.alpha, event.beta, event.gamma].every(Number.isFinite)) return;
    const rad = Math.PI / 180;
    const [a,b,g] = [event.alpha, event.beta, event.gamma].map(value => value * rad);
    // Direccion de la camara trasera en coordenadas del mundo.
    const east = -Math.cos(a)*Math.sin(g) - Math.sin(a)*Math.sin(b)*Math.cos(g);
    const north = -Math.sin(a)*Math.sin(g) + Math.cos(a)*Math.sin(b)*Math.cos(g);
    const horizontal = Math.hypot(east, north);
    const yaw = Math.atan2(east, north) / rad;
    const pitch = Math.asin(clamp(-Math.cos(b)*Math.cos(g), -1, 1)) / rad;
    const now = performance.now();
    if (!reference) {
      if (horizontal < 0.42) {
        status.textContent = 'Sostén el celular frente a ti, casi vertical, para calibrar.';
        return;
      }
      reference = { sensorYaw: yaw, sensorPitch: pitch, viewYaw: viewer.getYaw(), viewPitch: viewer.getPitch() };
      filtered = { yaw: reference.viewYaw, pitch: reference.viewPitch };
      lastReading = now;
      clearTimeout(timeout);
      status.textContent = 'Giro activo. Mueve el celular suavemente. Desactívalo para arrastrar.';
      motion.textContent = 'Desactivar giro';
      motion.setAttribute('aria-pressed','true');
      return;
    }
    const dt = clamp(now - lastReading, 8, 100);
    lastReading = now;
    const weight = 1 - Math.exp(-dt / 95);
    // Cerca de los polos no existe un rumbo horizontal fiable.
    // Invertir el eje horizontal respecto a la version anterior para la prueba en el celular.
    const targetYaw = horizontal < 0.26 ? filtered.yaw : wrapAngle(reference.viewYaw - wrapAngle(yaw - reference.sensorYaw));
    const targetPitch = clamp(reference.viewPitch + pitch - reference.sensorPitch, -85, 85);
    const dy = wrapAngle(targetYaw - filtered.yaw);
    const dp = targetPitch - filtered.pitch;
    if (Math.abs(dy) > 0.25) filtered.yaw = wrapAngle(filtered.yaw + dy * weight);
    if (Math.abs(dp) > 0.25) filtered.pitch += dp * weight;
    viewer.lookAt(filtered.pitch, filtered.yaw, viewer.getHfov(), 0);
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
      status.textContent = 'Sostén el celular frente a ti, casi vertical, y muévelo ligeramente.';
      window.addEventListener('deviceorientation', orient);
      timeout = setTimeout(() => {
        stopMotion();
        status.textContent = 'No se pudo calibrar el sensor. Sostén el celular vertical y vuelve a activar el giro, o arrastra para mirar.';
      },8000);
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
      type:'equirectangular', panorama:'assets/360/'+place+'.jpg?v=2.0', autoLoad:true,
      pitch:-4, yaw:({sala:-90,cocina:90}[place] || 0), hfov:86, minHfov:44, maxHfov:105, showFullscreenCtrl:false,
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
