const BUTTONS = [
  ['interact', 'USE', 'Interact'],
  ['light', 'LIGHT', 'Toggle flashlight'],
  ['crouch', 'CROUCH', 'Toggle crouch'],
  ['run', 'RUN', 'Hold to sprint'],
  ['jump', 'JUMP', 'Jump'],
  ['inventory', 'BAG', 'Open inventory'],
  ['journal', 'LOG', 'Open journal'],
  ['pause', 'PAUSE', 'Pause game'],
  ['skip', 'SKIP', 'Skip cinematic']
];

export function createMobileControls(game, app) {
  if (!app) return { update() {} };
  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.setAttribute('aria-label', 'Touch controls');
  root.innerHTML = `
    <div class="touch-look" aria-hidden="true"></div>
    <div class="touch-stick" role="application" aria-label="Movement joystick">
      <span class="touch-stick-ring"></span><span class="touch-stick-knob"></span>
    </div>
    <div class="touch-actions">${BUTTONS.map(([action, label, title]) =>
      `<button type="button" class="touch-button" data-action="${action}" aria-label="${title}" title="${title}">${label}</button>`
    ).join('')}</div>`;
  app.appendChild(root);

  const stick = root.querySelector('.touch-stick');
  const knob = root.querySelector('.touch-stick-knob');
  const look = root.querySelector('.touch-look');
  const keys = new Set();
  const movementCodes = ['KeyA', 'KeyD', 'KeyW', 'KeyS'];
  let stickPointer = null;
  let lookPointer = null;
  let lastLook = null;
  let wasActive = false;

  const setKey = (code, down) => {
    if (down) { game.keys.add(code); keys.add(code); }
    else if (keys.delete(code)) game.keys.delete(code);
  };
  const clearTouchKeys = () => {
    for (const code of movementCodes) {
      if (keys.delete(code)) game.keys.delete(code);
    }
  };
  const resetStick = () => {
    stickPointer = null;
    clearTouchKeys();
    knob.style.transform = 'translate(-50%, -50%)';
  };
  const pointerEnd = (ev) => {
    if (ev.pointerId === stickPointer) resetStick();
    if (ev.pointerId === lookPointer) { lookPointer = null; lastLook = null; }
    if (ev.target?.dataset?.action === 'run' || ev.currentTarget?.dataset?.action === 'run') {
      setKey('ShiftLeft', false);
      ev.currentTarget?.classList.remove('held');
    }
  };
  const updateStick = (ev) => {
    const rect = stick.getBoundingClientRect();
    const radius = Math.max(1, rect.width * 0.38);
    const dx = ev.clientX - (rect.left + rect.width / 2);
    const dy = ev.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, radius / length);
    const x = dx * scale, y = dy * scale;
    knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    const nx = x / radius, ny = y / radius;
    setKey('KeyA', nx < -0.22);
    setKey('KeyD', nx > 0.22);
    setKey('KeyW', ny < -0.22);
    setKey('KeyS', ny > 0.22);
  };

  stick.addEventListener('pointerdown', (ev) => {
    if (!root.classList.contains('active')) return;
    ev.preventDefault();
    game.ensureAudio();
    stickPointer = ev.pointerId;
    try { stick.setPointerCapture(ev.pointerId); } catch {}
    updateStick(ev);
  });
  stick.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== stickPointer) return;
    ev.preventDefault();
    updateStick(ev);
  });
  stick.addEventListener('pointerup', pointerEnd);
  stick.addEventListener('pointercancel', pointerEnd);
  stick.addEventListener('lostpointercapture', pointerEnd);

  look.addEventListener('pointerdown', (ev) => {
    if (!root.classList.contains('active') || root.classList.contains('cinematic')) return;
    ev.preventDefault();
    game.ensureAudio();
    lookPointer = ev.pointerId;
    lastLook = { x: ev.clientX, y: ev.clientY };
    try { look.setPointerCapture(ev.pointerId); } catch {}
  });
  look.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== lookPointer || !lastLook || !game.player) return;
    ev.preventDefault();
    const dx = ev.clientX - lastLook.x, dy = ev.clientY - lastLook.y;
    lastLook = { x: ev.clientX, y: ev.clientY };
    game.player.look(dx, dy);
  });
  look.addEventListener('pointerup', pointerEnd);
  look.addEventListener('pointercancel', pointerEnd);
  look.addEventListener('lostpointercapture', pointerEnd);

  const actions = {
    interact: () => game.onInteract(),
    light: () => game.player?.toggleFlashlight(),
    crouch: () => game.player?.toggleCrouch(),
    jump: () => game.player?.tryJump(),
    inventory: () => game.ui.openInventory(),
    journal: () => game.ui.openJournal('objectives'),
    pause: () => game.pause(),
    skip: () => game.skipCinematic()
  };
  root.querySelectorAll('.touch-button').forEach((button) => {
    button.addEventListener('pointerdown', (ev) => {
      if (!root.classList.contains('active')) return;
      ev.preventDefault();
      ev.stopPropagation();
      game.ensureAudio();
      try { button.setPointerCapture(ev.pointerId); } catch {}
      const action = button.dataset.action;
      if (action === 'run') {
        setKey('ShiftLeft', true);
        button.classList.add('held');
      } else {
        actions[action]?.();
      }
    });
    button.addEventListener('pointerup', pointerEnd);
    button.addEventListener('pointercancel', pointerEnd);
    button.addEventListener('lostpointercapture', pointerEnd);
  });

  const update = () => {
    const modeAllowsControls = game.mode === 'playing' || game.mode === 'cinematic';
    const active = !!game.settings.mobileControls && modeAllowsControls && !game.transitioning &&
      !game.ui.anyOpen() && !game.puzzleUI.active;
    const cinematic = active && game.mode === 'cinematic';
    root.classList.toggle('active', active);
    root.classList.toggle('cinematic', cinematic);
    root.setAttribute('aria-hidden', active ? 'false' : 'true');
    if (!active && wasActive) {
      resetStick();
      if (keys.has('ShiftLeft')) setKey('ShiftLeft', false);
      lookPointer = null; lastLook = null;
    }
    wasActive = active;
  };
  update();
  return { element: root, update };
}
