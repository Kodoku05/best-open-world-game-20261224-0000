// Embervale HUD: title card, compass, quest tracker, stats, circular minimap,
// full parchment map (M), prompts, banners, dialogue and the start screen.
// The map is painted from the same heightAt() the world is built from, so it matches.
import { LANDMARKS, ROUTES, heightAt, riverX, WATER_LEVEL } from './world.js';

const LANTERN_ROUTE = ['village', 'windmill', 'castle', 'bridge', 'lighthouse', 'shrine'];

function paintValleyBase(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px / size - 0.5) * 960;
      const z = (py / size - 0.5) * 960;
      const h = heightAt(x, z);
      let r, g, b;
      if (h < WATER_LEVEL) { const d = Math.min(1, (WATER_LEVEL - h) / 7); r = 46 - d * 18; g = 118 - d * 34; b = 168 - d * 26; }
      else if (h < WATER_LEVEL + 1.2) { r = 230; g = 207; b = 154; }
      else if (h > 52) { r = 244; g = 247; b = 250; }
      else if (h > 34) { r = 128; g = 124; b = 116; }
      else {
        const forest = (z < -90 || x < -190) && Math.sin(x * 0.045 + 1.2) * Math.sin(z * 0.04) > -0.42;
        const n = 0.5 + 0.5 * Math.sin(x * 0.028 + z * 0.037) * Math.sin(x * 0.011 - z * 0.019);
        if (forest) { r = 42; g = 96; b = 52; }
        else { r = 96 + n * 34; g = 158 + n * 26; b = 72; }
        if (h > 20) { r += 42; g += 18; b -= 6; }
      }
      const i = (py * size + px) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function createHud(onPlay, onMute) {
  const hud = document.getElementById('hud');
  hud.innerHTML = `
    <div id="titleCard" class="panel"><h1>EMBERVALE</h1><p>THE LANTERN ROAD · OPEN WORLD</p></div>
    <div id="compass" class="panel"><div id="compassStrip"></div><div id="compassNeedle"></div></div>
    <div id="quest" class="panel">
      <h2>✦ THE LANTERN ROAD</h2>
      <div class="task" id="questTask">Light the six route lanterns</div>
      <div class="sub" id="questSub"></div>
      <div class="bar"><div class="fill" id="questFill" style="width:0%"></div></div>
    </div>
    <button id="muteBtn" class="panel" title="Sound on/off (N)">♪</button>
    <div id="stats" class="panel">
      <div class="label">WREN · ROUTE-KEEPER · <span id="levelLabel">LEVEL 1</span></div>
      <div class="row"><span>◆ <b id="shardCount">0/24</b> shards</span><span>◉ <b id="coinCount">0</b> coins</span><span id="clockLabel">☀ morning</span></div>
      <div class="label" style="margin-top:7px">STAMINA</div>
      <div class="meter"><i id="staminaFill" style="width:100%"></i></div>
      <div class="label">EXPERIENCE</div>
      <div class="meter"><i id="xpFill" style="width:0%"></i></div>
    </div>
    <div id="minimapWrap" class="panel"><canvas id="minimap" width="372" height="372"></canvas>
      <div id="mapLabel" class="panel">EMBERVALE · M = MAP</div></div>
    <div id="speedo" class="panel"><div class="num" id="speedNum">0</div><div class="unit">SUN-CART · KM/H</div></div>
    <div id="controls" class="panel"><b>WASD</b> move · <b>mouse drag</b> camera · <b>Shift</b> sprint · <b>Space</b> jump · <b>E</b> interact / cart · <b>M</b> map · <b>N</b> sound</div>
    <div id="prompt" class="panel"></div>
    <div id="toast" class="panel"></div>
    <div id="banner"><div class="small" id="bannerSmall"></div><div class="big" id="bannerBig"></div><div class="note" id="bannerNote"></div></div>
    <div id="dialogue" class="panel"><h3 id="dialogueName"></h3><p id="dialogueText"></p><div class="hint">E — NEXT · WALK AWAY TO CLOSE</div></div>
    <div id="mapOverlay"><div id="mapCard" class="panel">
      <h2>MAP OF EMBERVALE</h2>
      <p>The gold dashed line is the Lantern Road · ⌂ village · ♜ castle · ☀ lighthouse · ◆ shrine · click to set a waypoint · M to close</p>
      <canvas id="fullmap" width="760" height="760"></canvas>
    </div></div>
    <div id="pauseCard"><div class="panel"><h2>PAUSED</h2><p>The valley waits for you, keeper.<br>P or Esc to continue · M for the map</p></div></div>
    <div id="startScreen"><div id="startCard" class="panel">
      <div class="kicker">AN OPEN WORLD IN ONE VALLEY</div>
      <h1>EMBERVALE</h1>
      <p class="tag">The six route lanterns have gone dark. Cross the valley on foot or by sun-cart, light them all, and bring the roads home.</p>
      <div class="features">
        <span>🗺 10 landmarks</span><span>🏮 6 lanterns to light</span><span>🛒 drivable sun-cart</span>
        <span>📦 parcel runs</span><span>◆ 24 star shards</span><span>🌅 living day &amp; night</span><span>🦌 deer, birds &amp; villagers</span>
      </div>
      <button id="playBtn">▶ &nbsp;BEGIN THE ROUTE</button>
      <div class="keys"><b>WASD</b> walk · <b>mouse</b> look · <b>E</b> talk / light / drive · <b>M</b> map · <b>Shift</b> sprint · <b>Space</b> jump</div>
    </div></div>`;
  const el = (id) => document.getElementById(id);
  el('playBtn').addEventListener('click', onPlay);
  el('muteBtn').addEventListener('click', onMute);

  // Compass strip: cardinal labels every 22.5 degrees, repeated so it scrolls either way.
  const strip = el('compassStrip');
  const points = ['N', '·', 'NE', '·', 'E', '·', 'SE', '·', 'S', '·', 'SW', '·', 'W', '·', 'NW', '·'];
  strip.innerHTML = Array.from({ length: 48 }, (_, i) =>
    `<span class="compassPoint" style="left:${i * 70}px">${points[i % 16]}</span>`).join('');

  const base = paintValleyBase(480);
  const toPx = (x, size) => (x / 960 + 0.5) * size;

  function drawMap(canvas, state, labelled) {
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(base, 0, 0, size, size);
    // River ribbon over the painted base for a crisp blue line.
    ctx.strokeStyle = 'rgba(70,150,205,0.85)';
    ctx.lineWidth = size * 0.016;
    ctx.beginPath();
    for (let z = -360; z <= 380; z += 14) {
      const px = toPx(riverX(z), size), py = toPx(z, size);
      if (z === -360) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // Roads.
    ctx.strokeStyle = 'rgba(226,199,145,0.95)';
    ctx.lineWidth = Math.max(2, size * 0.007);
    ctx.lineCap = 'round';
    for (const route of ROUTES) {
      ctx.beginPath();
      route.forEach(([x, z], i) => {
        if (i === 0) ctx.moveTo(toPx(x, size), toPx(z, size));
        else ctx.lineTo(toPx(x, size), toPx(z, size));
      });
      ctx.stroke();
    }
    // The Lantern Road itself: dashed gold through the six beacons.
    ctx.strokeStyle = '#ffcf6e';
    ctx.lineWidth = Math.max(2.4, size * 0.008);
    ctx.setLineDash([size * 0.018, size * 0.013]);
    ctx.beginPath();
    LANTERN_ROUTE.forEach((id, i) => {
      const lm = LANDMARKS.find((l) => l.id === id);
      const px = toPx(lm.x + 13, size), py = toPx(lm.z + 9, size);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    // Landmark pins.
    for (const lm of LANDMARKS) {
      const px = toPx(lm.x, size), py = toPx(lm.z, size);
      const found = state.discovered.has(lm.id);
      ctx.beginPath();
      ctx.arc(px, py, labelled ? 13 : 8.5, 0, Math.PI * 2);
      ctx.fillStyle = lm.lantern
        ? (state.lit.has(lm.id) ? '#ffb84d' : 'rgba(40,52,80,0.92)')
        : (found ? 'rgba(255,243,214,0.95)' : 'rgba(90,90,90,0.75)');
      ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#3a2c18'; ctx.stroke();
      ctx.fillStyle = lm.lantern && !state.lit.has(lm.id) ? '#ffd98f' : '#3a2c18';
      ctx.font = `bold ${labelled ? 16 : 12}px Georgia`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lm.icon, px, py + 1);
      if (labelled) {
        ctx.font = 'bold 15px Georgia';
        ctx.fillStyle = 'rgba(20,26,40,0.88)';
        const label = found || lm.lantern ? lm.name : '???';
        const w = ctx.measureText(label).width + 12;
        ctx.fillRect(px - w / 2, py + 15, w, 21);
        ctx.fillStyle = '#ffe9c4';
        ctx.fillText(label, px, py + 26);
      }
    }
    // Objective pulse.
    if (state.objective) {
      const px = toPx(state.objective.x, size), py = toPx(state.objective.z, size);
      const pulse = 12 + Math.sin(performance.now() / 240) * 4;
      ctx.beginPath(); ctx.arc(px, py, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4; ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd166'; ctx.fill();
    }
    if (state.waypoint) {
      const px = toPx(state.waypoint.x, size), py = toPx(state.waypoint.z, size);
      ctx.fillStyle = '#7fd4ff';
      ctx.font = `bold ${labelled ? 24 : 17}px Georgia`;
      ctx.fillText('⚑', px, py);
    }
    // Sun-cart marker.
    ctx.font = `${labelled ? 21 : 15}px Georgia`;
    ctx.fillText('🛒', toPx(state.cart.x, size), toPx(state.cart.z, size));
    // Player arrow.
    const px = toPx(state.player.x, size), py = toPx(state.player.z, size);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(Math.sin(state.heading), -Math.cos(state.heading)) + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, labelled ? -15 : -11);
    ctx.lineTo(labelled ? 9.5 : 7, labelled ? 11 : 8);
    ctx.lineTo(0, labelled ? 5 : 4);
    ctx.lineTo(labelled ? -9.5 : -7, labelled ? 11 : 8);
    ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = '#c23b2e'; ctx.stroke();
    ctx.restore();
    // North arrow.
    ctx.fillStyle = '#fff3d6';
    ctx.font = `bold ${labelled ? 22 : 16}px Georgia`;
    ctx.fillText('N ↑', size - (labelled ? 40 : 30), labelled ? 30 : 24);
  }

  let toastTimer = null, bannerTimer = null;
  return {
    el,
    hideStart() { el('startScreen').style.display = 'none'; },
    showStart() { el('startScreen').style.display = 'flex'; },
    setMuted(muted) { el('muteBtn').textContent = muted ? '✕' : '♪'; },
    setQuest(task, sub, fraction) {
      el('questTask').textContent = task;
      el('questSub').innerHTML = sub;
      el('questFill').style.width = `${Math.round(fraction * 100)}%`;
    },
    setStats({ shards, coins, level, stamina, xpFraction, clock }) {
      el('shardCount').textContent = `${shards}/24`;
      el('coinCount').textContent = coins;
      el('levelLabel').textContent = `LEVEL ${level}`;
      el('staminaFill').style.width = `${Math.round(stamina * 100)}%`;
      el('xpFill').style.width = `${Math.round(xpFraction * 100)}%`;
      el('clockLabel').textContent = clock;
    },
    setCompass(heading) {
      // heading 0 = facing north (-z). Strip scrolls opposite the turn.
      const deg = ((Math.atan2(Math.sin(heading), -Math.cos(heading)) * 180) / Math.PI + 360) % 360;
      // One label slot (70px) per 22.5 degrees; the middle copy sits under the needle.
      strip.style.transform = `translateX(${215 - (16 + deg / 22.5) * 70}px)`;
    },
    setPrompt(html) {
      const prompt = el('prompt');
      if (html) { prompt.innerHTML = html; prompt.style.display = 'block'; }
      else prompt.style.display = 'none';
    },
    toast(text, ms = 3400) {
      const toast = el('toast');
      toast.textContent = text;
      toast.style.display = 'block';
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.style.display = 'none'; }, ms);
    },
    banner(small, big, note, ms = 4200) {
      el('bannerSmall').textContent = small;
      el('bannerBig').textContent = big;
      el('bannerNote').textContent = note;
      el('banner').style.opacity = '1';
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => { el('banner').style.opacity = '0'; }, ms);
    },
    showDialogue(name, text) {
      el('dialogueName').textContent = name;
      el('dialogueText').textContent = text;
      el('dialogue').style.display = 'block';
    },
    hideDialogue() { el('dialogue').style.display = 'none'; },
    setMapOpen(open) { el('mapOverlay').style.display = open ? 'flex' : 'none'; },
    setPaused(paused) { el('pauseCard').style.display = paused ? 'flex' : 'none'; },
    setSpeed(kmh) {
      el('speedo').style.display = kmh === null ? 'none' : 'block';
      if (kmh !== null) el('speedNum').textContent = Math.round(Math.abs(kmh));
    },
    drawMinimap(state) { drawMap(el('minimap'), state, false); },
    drawFullMap(state) { drawMap(el('fullmap'), state, true); },
    fullMapClick(event) {
      const rect = el('fullmap').getBoundingClientRect();
      const fx = (event.clientX - rect.left) / rect.width;
      const fz = (event.clientY - rect.top) / rect.height;
      if (fx < 0 || fx > 1 || fz < 0 || fz > 1) return null;
      return { x: (fx - 0.5) * 960, z: (fz - 0.5) * 960 };
    },
  };
}
