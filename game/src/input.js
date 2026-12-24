// Keyboard and mouse for Embervale: WASD/arrows move, drag (or pointer-lock) orbits
// the camera, wheel zooms, Shift sprints, Space jumps, E interacts, M map, N sound, P pause.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    keys,
    camYaw: 2.65, camPitch: 0.42, camDist: 26,
    dragging: false, lastX: 0, lastY: 0,
    pressed: new Set(),
    axis() {
      const x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const z = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      return { x, z };
    },
    get sprint() { return keys.has('ShiftLeft') || keys.has('ShiftRight'); },
    consume(code) {
      if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
      return false;
    },
    endFrame() { this.pressed.clear(); },
  };
  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) input.pressed.add(event.code);
    keys.add(event.code);
    hooks.onKey?.(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (event) => {
    input.dragging = true;
    input.lastX = event.clientX; input.lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    hooks.onPointerDown?.();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging) return;
    const dx = event.clientX - input.lastX;
    const dy = event.clientY - input.lastY;
    input.lastX = event.clientX; input.lastY = event.clientY;
    input.camYaw -= dx * 0.0052;
    input.camPitch = Math.min(1.25, Math.max(0.06, input.camPitch + dy * 0.0042));
  });
  const endDrag = () => { input.dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    input.camDist = Math.min(64, Math.max(11, input.camDist + Math.sign(event.deltaY) * 4));
  }, { passive: false });
  // Touch: left half is a virtual stick, right half drags the camera.
  let touchMove = null;
  canvas.addEventListener('touchstart', (event) => {
    for (const touch of event.changedTouches) {
      if (touch.clientX < window.innerWidth / 2 && !touchMove)
        touchMove = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', (event) => {
    for (const touch of event.changedTouches) {
      if (touchMove && touch.identifier === touchMove.id) {
        const dx = (touch.clientX - touchMove.x) / 46;
        const dy = (touchMove.y - touch.clientY) / 46;
        keys.delete('KeyW'); keys.delete('KeyS'); keys.delete('KeyA'); keys.delete('KeyD');
        if (dy > 0.35) keys.add('KeyW'); if (dy < -0.35) keys.add('KeyS');
        if (dx > 0.35) keys.add('KeyD'); if (dx < -0.35) keys.add('KeyA');
      }
    }
  }, { passive: true });
  canvas.addEventListener('touchend', () => {
    touchMove = null;
    keys.delete('KeyW'); keys.delete('KeyS'); keys.delete('KeyA'); keys.delete('KeyD');
  });
  return input;
}
