(() => {
  const get = id => document.getElementById(id);
  const status = text => { get('status').textContent = text; };
  let scene, system, active = false, loaded = false, found = false, ready = false, timer;
  function cleanup() {
    active = false;
    clearTimeout(timer);
    if (system?.controller && system.video?.srcObject) {
      try { system.stop(); } catch { /* La inicialización puede estar incompleta. */ }
    }
    for (const video of get('stage').querySelectorAll('video')) {
      video.srcObject?.getTracks().forEach(track => track.stop());
      video.pause();
    }
    scene?.pause?.();
  }
  function fail(message) {
    cleanup();
    status(message);
    get('intro').hidden = false;
    get('start').textContent = 'Reiniciar visor';
    get('start').onclick = () => location.reload();
  }
  function script(src) {
    return new Promise((resolve,reject) => {
      const tag = document.createElement('script');
      tag.src = src; tag.onload = resolve; tag.onerror = reject; document.head.append(tag);
    });
  }
  function foundStatus() {
    status('Marcador detectado.');
    requestAnimationFrame(() => { if (active && found && loaded) status('Modelo 3D visible.'); });
  }
  async function start() {
    if (active) return;
    if (!isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.WebGL2RenderingContext) {
      status('Tu navegador no es compatible con esta experiencia. Abre el enlace HTTPS en Chrome o vuelve al exterior.');
      return;
    }
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) {
      status('Tu navegador no es compatible con esta experiencia. Vuelve al exterior para explorar la casa.');
      return;
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    active = true; get('intro').hidden = true;
    status('Cargando realidad aumentada...');
    try {
      await script('vendor/ar/aframe-1.6.0.min.js');
      await script('vendor/ar/mindar-image-aframe.prod.js');
      if (!active) return;
      scene = document.createElement('a-scene');
      scene.setAttribute('embedded','');
      scene.setAttribute('renderer','alpha: true; antialias: true; colorManagement: true; maxCanvasWidth: 1280; maxCanvasHeight: 1280');
      scene.setAttribute('vr-mode-ui','enabled: false');
      scene.setAttribute('xr-mode-ui','enabled: false');
      scene.setAttribute('device-orientation-permission-ui','enabled: false');
      scene.setAttribute('mindar-image','imageTargetSrc: assets/ar/marcador.mind; autoStart: false; maxTrack: 1; filterMinCF: 0.001; filterBeta: 0.8; warmupTolerance: 4; missTolerance: 5; uiLoading: no; uiScanning: no; uiError: no');
      scene.innerHTML = '<a-camera position="0 0 0" look-controls="enabled:false" wasd-controls="enabled:false"></a-camera><a-light type="ambient" intensity="1.15"></a-light><a-light type="directional" intensity="1.5" position="-1 2 3"></a-light><a-entity id="anchor" mindar-image-target="targetIndex:0"><a-entity rotation="90 0 0"><a-entity id="house" visible="false"></a-entity></a-entity></a-entity>';
      const house = scene.querySelector('#house'), anchor = scene.querySelector('#anchor');
      house.addEventListener('model-loaded', () => {
        const box = new AFRAME.THREE.Box3().setFromObject(house.getObject3D('mesh').clone(true));
        const size = box.getSize(new AFRAME.THREE.Vector3()), mid = box.getCenter(new AFRAME.THREE.Vector3());
        const k = Math.min(.92 / size.x, .69 / size.z);
        house.object3D.scale.setScalar(k);
        house.object3D.position.set(-mid.x*k,-box.min.y*k,-mid.z*k);
        house.setAttribute('visible',true); loaded = true;
        if (found && active) foundStatus();
      });
      house.addEventListener('model-error', () => fail('No se pudo cargar la maqueta.'));
      anchor.addEventListener('targetFound', () => { if(active){ found=true; foundStatus(); } });
      anchor.addEventListener('targetLost', () => { found=false; if(active) status('Marcador perdido. Vuelve a apuntar hacia la imagen.'); });
      scene.addEventListener('arReady', () => { ready=true; clearTimeout(timer); if(active) status('Apunta la cámara hacia el marcador.'); else cleanup(); });
      scene.addEventListener('arError', () => fail('No se pudo acceder a la cámara. Revisa el permiso de cámara de este sitio.'));
      scene.addEventListener('renderstart', () => {
        if (!active) return;
        system=scene.systems['mindar-image-system'];
        status('Permite el acceso a la cámara.');
        system.start();
        system.video.addEventListener('loadedmetadata', event => {
          if (!active) { event.stopImmediatePropagation(); system.video.srcObject?.getTracks().forEach(t=>t.stop()); return; }
          if(!ready) status('Cargando realidad aumentada...');
          timer=setTimeout(()=>{if(!ready && active) fail('No se pudo iniciar el seguimiento. Vuelve al exterior o reintenta.');},60000);
        },{once:true,capture:true});
      },{once:true});
      get('stage').append(scene);
      house.setAttribute('gltf-model','url(assets/casa-exterior.glb)');
    } catch { fail('Tu navegador no es compatible con esta experiencia o no pudo cargar el visor.'); }
  }
  get('start').onclick=start;
  window.addEventListener('unhandledrejection',()=>{if(active) fail('No se pudo iniciar el seguimiento del marcador.');});
  window.addEventListener('pagehide',cleanup);
  window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && active) fail('Cámara en pausa. Vuelve a activarla para continuar.');});
})();
