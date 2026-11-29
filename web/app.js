(() => {
  'use strict';
  const names = ['Bienvenida', 'Exterior 3D', 'Interior 3D', 'Contacto'];
  const sections = [...document.querySelectorAll('.screen')];
  const steps = [...document.querySelectorAll('.seg')];
  const back = document.getElementById('back');
  const next = document.getElementById('next');
  const interiorModel = document.getElementById('interior-model');
  const toggle = document.getElementById('toggle-hotspots');
  const detailCard = document.getElementById('detail-card');
  const detailTitle = document.getElementById('detail-title');
  const detailText = document.getElementById('detail-text');
  const interiorWrap = document.getElementById('interior-wrap');
  const infoBox = document.getElementById('info-box');
  let index = 0;

  const audio = document.getElementById('ambience');
  const soundButtons = [...document.querySelectorAll('.ambient')];
  const musicKey = 'inmotech.music.enabled';
  let musicEnabled = true;
  let leavingPage = false;
  try { musicEnabled = sessionStorage.getItem(musicKey) !== 'off'; } catch {}
  try { audio.volume = 0.25; } catch {}

  function updateMusicButtons() {
    const playing = !audio.paused && !audio.ended;
    for (const button of soundButtons) {
      button.children[0].textContent = playing ? '🔊' : '🔇';
      button.children[1].textContent = playing ? 'Desactivar música' : 'Activar música';
      button.setAttribute('aria-pressed', String(playing));
    }
  }

  function playMusic() {
    if (index === 0 || !musicEnabled || leavingPage || document.hidden) return;
    // Invoke play directly during the tap. A rejected start leaves the manual control available.
    audio.play().catch(updateMusicButtons);
  }

  for (const button of soundButtons) {
    button.addEventListener('click', () => {
      musicEnabled = audio.paused;
      try { sessionStorage.setItem(musicKey, musicEnabled ? 'on' : 'off'); } catch {}
      if (musicEnabled) playMusic();
      else audio.pause();
      updateMusicButtons();
    });
  }
  for (const event of ['play', 'playing', 'pause', 'ended', 'error']) {
    audio.addEventListener(event, updateMusicButtons);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else playMusic();
  });
  window.addEventListener('pagehide', () => { leavingPage = true; audio.pause(); });
  window.addEventListener('pageshow', event => {
    leavingPage = false;
    if (event.persisted) playMusic();
  });

  const info = {
    lavanderia: ['Lavandería', 'Un camino de piedras conecta la terraza con la lavandería del jardín lateral. Tiene una lavadora frontal, una secadora apilada y una tina de lavado. Mide aproximadamente 2,20 × 2,40 m por fuera.'],
    sala: ['Sala', 'Zona de estar amueblada con sofá, mesa de centro y área para televisión. Acabados y mobiliario de referencia.'],
    cocina: ['Cocina', 'Muebles de madera, cubierta de trabajo, fregadero bajo ventana lateral, horno y refrigerador. Materiales propuestos.'],
    terraza: ['Terraza', 'Espacio exterior cubierto con columnas, conexión al jardín y acceso principal a la vivienda.'],
    habitacion1: ['Habitación principal', 'Dormitorio con cama, armario y ventanas lateral y posterior para iluminación natural.'],
    bano: ['Baño', 'Baño compartido con inodoro, lavamanos, espejo y ducha al fondo, protegida por un tabique opaco.'],
    habitacion2: ['Segunda habitación', 'Dormitorio con cama, armario y ventanas lateral y posterior.']
  };

  function closeDetail() {
    detailCard.hidden = true;
    detailCard.parentElement.classList.remove('has-detail');
    document.querySelectorAll('.hotspot.active').forEach(el => el.classList.remove('active'));
  }

  function selectPlace(place) {
    const entry = info[place];
    if (!entry) return;
    document.getElementById("open-tour").dataset.place = place;
    detailTitle.textContent = entry[0];
    detailText.textContent = entry[1];
    detailCard.hidden = false;
    interiorWrap.classList.add('has-detail');
    // Keep the traditional information panel available for accessibility.
    document.getElementById('info-name').textContent = entry[0];
    document.getElementById('info-desc').textContent = entry[1];
    infoBox.classList.add('show');
    document.querySelectorAll('.info-tab').forEach(btn => {
      const selected = btn.dataset.place === place;
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    interiorModel.querySelectorAll('.hotspot').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.place === place);
    });
  }

  function showPage(i) {
    const previous = index;
    index = Math.max(0, Math.min(3, i));
    sections.forEach((el, n) => el.classList.toggle('active', n === index));
    steps.forEach((el, n) => el.classList.toggle('active', n <= index));
    document.getElementById('step-title').textContent = names[index];
    document.getElementById('step-label').textContent = `Paso ${index + 1} de 4`;
    document.getElementById('counter').textContent = `${index + 1} / 4`;
    back.hidden = index === 0;
    next.textContent = ['Ver maqueta 3D →', 'Explorar interior →', 'Solicitar cotización →', 'Volver al inicio ↻'][index];
    document.getElementById("ambient-controls").hidden = index === 0;
    if (index === 0) {
      audio.pause();
      if (audio.currentTime) audio.currentTime = 0;
    } else if (previous === 0) {
      playMusic();
    }
    updateMusicButtons();
    closeDetail();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  back.addEventListener('click', () => showPage(index - 1));
  next.addEventListener('click', () => showPage(index === 3 ? 0 : index + 1));

  document.querySelectorAll('model-viewer').forEach(viewer => {
    const wrap = viewer.closest('.viewer');
    viewer.addEventListener('load', () => wrap.classList.add('loaded'));
    viewer.addEventListener('error', () => wrap.classList.remove('loaded'));
  });

  function resetViewer(id, orbit) {
    const el = document.getElementById(id);
    if (!el) return;
    el.cameraOrbit = orbit;
    el.fieldOfView = 'auto';
    if (typeof el.jumpCameraToGoal === 'function') el.jumpCameraToGoal();
  }
  document.getElementById('reset-exterior').addEventListener('click', () => resetViewer('exterior-model', '30deg 63deg auto'));
  document.getElementById('reset-interior').addEventListener('click', () => resetViewer('interior-model', '35deg 38deg auto'));

  toggle.addEventListener('click', () => {
    const hidden = interiorModel.classList.toggle('hide-hotspots');
    toggle.textContent = hidden ? 'Mostrar puntos' : 'Ocultar puntos';
    toggle.setAttribute('aria-pressed', String(hidden));
    if (hidden) closeDetail();
  });
  document.getElementById('detail-close').addEventListener('click', closeDetail);

  // model-viewer receives pointer gestures to rotate the house; consume gestures
  // started on an interactive hotspot so taps don't become camera drags.
  interiorModel.querySelectorAll('.hotspot').forEach(btn => {
    btn.addEventListener('pointerdown', e => e.stopPropagation());
    btn.addEventListener('pointerup', e => {
      e.stopPropagation();
      if (e.pointerType === 'touch' || e.pointerType === 'pen') selectPlace(btn.dataset.place);
    });
    btn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      selectPlace(btn.dataset.place);
    });
  });
  document.querySelectorAll('.info-tab').forEach(btn => {
    btn.type = 'button';
    btn.addEventListener('click', () => selectPlace(btn.dataset.place));
  });

  const form = document.getElementById('lead-form');
  const preview = document.getElementById('prepared-message');
  const status = document.getElementById('form-status');
  let message = '';
  function resetMessage() {
    message = '';
    preview.textContent = '';
    preview.classList.remove('show');
    document.getElementById('copy-message').disabled = true;
    document.getElementById('whatsapp-message').disabled = true;
    status.textContent = '';
  }
  form.querySelectorAll('input').forEach(el => el.addEventListener('input', resetMessage));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const name = document.getElementById('lead-name').value.trim();
    const email = document.getElementById('lead-email').value.trim();
    const phone = document.getElementById('lead-phone').value.trim();
    if (!name || !email || !phone) return;
    message = `Hola, deseo información y una cotización de la Casa Modelo A de InmoTech Chiriquí (Boquete Country Club).\n\nNombre: ${name}\nCorreo: ${email}\nTeléfono: ${phone}\n\nMe interesa conocer precios, acabados y posibilidades de construcción.`;
    preview.textContent = message;
    preview.classList.add('show');
    document.getElementById('copy-message').disabled = false;
    document.getElementById('whatsapp-message').disabled = false;
    status.textContent = 'Solicitud preparada. Aún no ha sido enviada.';
  });
  document.getElementById('copy-message').addEventListener('click', async () => {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = 'Mensaje copiado.';
    } catch {
      const ta = document.createElement('textarea');
      ta.value = message; document.body.appendChild(ta); ta.select();
      const copied = document.execCommand('copy'); ta.remove();
      status.textContent = copied ? 'Mensaje copiado.' : 'Selecciona el mensaje para copiarlo.';
    }
  });
  document.getElementById('whatsapp-message').addEventListener('click', () => {
    if (!message) return;
    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
    status.textContent = 'Se abrió WhatsApp. Elige destinatario y confirma el envío.';
  });

  // Si el navegador vuelve atrás sin caché, restaurar también la pantalla exterior.
  document.querySelector('.ar-entry').addEventListener('click', () => {
    history.replaceState(history.state, '', '#exterior');
    audio.pause();
  });
  showPage(location.hash === '#exterior' ? 1 : 0);
})();
