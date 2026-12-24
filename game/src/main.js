// Embervale — The Lantern Road. Boot, sky and day cycle, third-person movement on
// foot and by sun-cart, interactions, quests and the render loop.
import * as THREE from 'three';
import { buildTerrain, buildRoads, buildNature, buildClouds, heightAt, LANDMARKS, WATER_LEVEL, WORLD_RADIUS } from './world.js';
import { buildLandmarks } from './landmarks.js';
import { buildTraveller, animateTraveller, buildVillagers, buildWildlife, shortestAngle } from './character.js';
import { buildSunCart } from './vehicle.js';
import { buildShards, buildParcelMarker, buildGuideMotes, PARCEL_JOBS, DISCOVERY_LINES } from './quests.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { GameAudio } from './audio.js';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // refreshed a few times a second in the loop
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe0f2, 260, 980);
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 2400);

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Sky dome with a vertical gradient that follows the time of day.
const skyUniforms = {
  topColor: { value: new THREE.Color(0x3d7dc4) },
  horizonColor: { value: new THREE.Color(0xcfe8f7) },
  offset: { value: 60 },
  exponent: { value: 0.75 },
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(1150, 24, 14),
  new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: 'varying vec3 vWorld; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 topColor; uniform vec3 horizonColor; uniform float offset; uniform float exponent; varying vec3 vWorld; void main(){ float h = normalize(vWorld + vec3(0.0, offset, 0.0)).y; gl_FragColor = vec4(mix(horizonColor, topColor, pow(max(h, 0.0), exponent)), 1.0); }',
  }),
);
scene.add(sky);
const sunBall = new THREE.Mesh(
  new THREE.SphereGeometry(34, 18, 14),
  new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }),
);
scene.add(sunBall);
const moonBall = new THREE.Mesh(
  new THREE.SphereGeometry(20, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0xe8eef7, fog: false }),
);
scene.add(moonBall);
const starGeo = new THREE.BufferGeometry();
{
  const starPos = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = Math.random() * Math.PI * 2;
    const e = Math.asin(Math.random() * 0.96 + 0.03);
    starPos[i * 3] = Math.cos(a) * Math.cos(e) * 1080;
    starPos[i * 3 + 1] = Math.sin(e) * 1080;
    starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 1080;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
}
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
scene.add(new THREE.Points(starGeo, starMat));

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6a7d4a, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -165; sun.shadow.camera.right = 165;
sun.shadow.camera.top = 165; sun.shadow.camera.bottom = -165;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 720;
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);

const { water } = buildTerrain(scene);
buildRoads(scene);
buildNature(scene);
const clouds = buildClouds(scene);
const landmarks = buildLandmarks(scene);
const villagers = buildVillagers(scene);
const wildlife = buildWildlife(scene);
const cart = buildSunCart(scene);
const shardField = buildShards(scene);
const parcelMarker = buildParcelMarker(scene);
const guideMotes = buildGuideMotes(scene);
const hero = buildTraveller({ cloak: 0x2f7d7a, tunic: 0xf2e3c2, scarf: 0xc23b2e, hat: 'hood' });
scene.add(hero.root);
const audio = new GameAudio();

const state = {
  started: false, paused: false, mapOpen: false, driving: false,
  player: { x: 12, z: 84, y: 0, vy: 0, heading: Math.PI - 0.25, speed: 0, grounded: true },
  lit: new Set(), discovered: new Set(['village']),
  shards: 0, coins: 12, xp: 0, level: 1, stamina: 1,
  parcelJob: 0, carryingParcel: false, parcelsDone: 0,
  objective: null, waypoint: null, dialogueNpc: null,
  dayPhase: 0.38, elapsed: 0, questStart: null, won: false,
  cart: { x: cart.x, z: cart.z }, heading: Math.PI,
  stepTimer: 0, creakTimer: 0, splashTimer: 0,
};
state.player.y = heightAt(state.player.x, state.player.z);

const hud = createHud(
  () => startGame(),
  () => { audio.unlock(); hud.setMuted(audio.toggleMute()); },
);
const input = createInput(canvas, {
  onPointerDown: () => { if (state.started) audio.unlock(); },
  onKey: (code) => {
    if (code === 'KeyN') { audio.unlock(); hud.setMuted(audio.toggleMute()); }
    if (!state.started && (code === 'Enter' || code === 'Space')) startGame();
  },
});
hud.el('fullmap').addEventListener('click', (event) => {
  const point = hud.fullMapClick(event);
  if (point) {
    state.waypoint = point;
    audio.uiClick();
    hud.toast('⚑ Waypoint set — follow the blue flag on your map');
  }
});

function startGame() {
  if (state.started) return;
  state.started = true;
  state.questStart = performance.now();
  hud.hideStart();
  audio.unlock();
  audio.bell();
  hud.banner('THE LANTERN ROAD', 'Embervale', 'Light the six route lanterns · talk to Mara by the green');
  document.getElementById('status').textContent = 'Embervale started. Light the six route lanterns.';
}

function gainXp(amount, why) {
  state.xp += amount;
  const needed = state.level * 120;
  if (state.xp >= needed) {
    state.xp -= needed;
    state.level += 1;
    hud.toast(`★ Level ${state.level}! ${why || 'The valley knows your name.'}`);
    audio.questDone();
  }
}

// Firework bursts over the beacons when the road is whole again.
const bursts = [];
function firework(x, y, z, color) {
  const count = 130;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const vel = [];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    const a = Math.random() * Math.PI * 2, e = Math.asin(Math.random() * 2 - 1);
    const sp = 13 + Math.random() * 13;
    vel.push([Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp, Math.sin(a) * Math.cos(e) * sp]);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size: 1.5, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(points);
  bursts.push({ points, vel, life: 2.4 });
  audio.fireworks();
}

function lightBeacon(beacon) {
  beacon.lit = true;
  state.lit.add(beacon.id);
  audio.lanternLit();
  firework(beacon.x, beacon.y + 17, beacon.z, 0xffd166);
  gainXp(90, 'A lantern burns again.');
  state.coins += 15;
  const left = 6 - state.lit.size;
  if (left === 0) {
    state.won = true;
    const minutes = state.questStart ? ((performance.now() - state.questStart) / 60000).toFixed(1) : '—';
    hud.banner('THE ROAD IS WHOLE', 'All Six Lanterns Lit', `Embervale glows again · route time ${minutes} min · free-roam: parcels, shards, discoveries`, 9000);
    for (const b of landmarks.beacons.values())
      setTimeout(() => firework(b.x, b.y + 24, b.z, [0xffd166, 0xff8fab, 0x7fd4ff][Math.floor(Math.random() * 3)]), Math.random() * 1600);
    gainXp(200);
    state.coins += 100;
  } else {
    hud.banner('ROUTE LANTERN LIT', beacon.name, `${state.lit.size} of 6 burning · ${left} still dark · +15 coins`, 3800);
  }
}

function nearestBeacon() {
  let best = null, bestDist = Infinity;
  for (const beacon of landmarks.beacons.values()) {
    if (beacon.lit) continue;
    const d = Math.hypot(beacon.x - state.player.x, beacon.z - state.player.z);
    if (d < bestDist) { bestDist = d; best = beacon; }
  }
  return best ? { beacon: best, dist: bestDist } : null;
}
function bearingText(from, to) {
  const angle = Math.atan2(to.x - from.x, -(to.z - from.z));
  const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return names[Math.round(((angle * 180) / Math.PI + 360) % 360 / 45) % 8];
}

function currentObjective() {
  if (state.carryingParcel) {
    const job = PARCEL_JOBS[state.parcelJob % PARCEL_JOBS.length];
    return { x: job.x, z: job.z, label: `Deliver ${job.what} to ${job.to}` };
  }
  const near = nearestBeacon();
  if (near) return { x: near.beacon.x, z: near.beacon.z, label: `Light the ${near.beacon.name} lantern` };
  if (state.shards < 24) return null;
  return null;
}

function updateQuestHud() {
  const objective = currentObjective();
  state.objective = objective;
  const p = state.player;
  if (state.won && !state.carryingParcel) {
    hud.setQuest('✦ The Lantern Road burns bright',
      `Free-roam Embervale · parcels from Amber Market · shards <b>${state.shards}/24</b> · places found <b>${state.discovered.size}/10</b>`,
      1);
    return;
  }
  if (objective) {
    const dist = Math.round(Math.hypot(objective.x - p.x, objective.z - p.z));
    hud.setQuest(objective.label,
      `<b>${dist} m ${bearingText(p, objective)}</b> · lanterns <b>${state.lit.size}/6</b> · shards <b>${state.shards}/24</b> · places <b>${state.discovered.size}/10</b>${state.driving ? ' · driving the sun-cart' : ''}`,
      state.lit.size / 6);
  }
}

function interactTarget() {
  const p = state.player;
  if (state.driving) return { kind: 'exit-cart', prompt: '<b>E</b> Step down from the sun-cart' };
  for (const beacon of landmarks.beacons.values()) {
    if (!beacon.lit && Math.hypot(beacon.x - p.x, beacon.z - p.z) < 10)
      return { kind: 'beacon', beacon, prompt: `<b>E</b> Light the ${beacon.name} route lantern` };
  }
  if (!state.carryingParcel && Math.hypot(parcelMarker.x - p.x, parcelMarker.z - p.z) < 9) {
    const job = PARCEL_JOBS[state.parcelJob % PARCEL_JOBS.length];
    return { kind: 'parcel-pickup', prompt: `<b>E</b> Take parcel: ${job.what} → ${job.to}` };
  }
  if (state.carryingParcel) {
    const job = PARCEL_JOBS[state.parcelJob % PARCEL_JOBS.length];
    if (Math.hypot(job.x - p.x, job.z - p.z) < 10)
      return { kind: 'parcel-deliver', prompt: `<b>E</b> Deliver ${job.what} to ${job.to}` };
  }
  for (const npc of villagers.people) {
    if (Math.hypot(npc.x - p.x, npc.z - p.z) < 8)
      return { kind: 'talk', npc, prompt: `<b>E</b> Talk to ${npc.def.name}` };
  }
  if (Math.hypot(cart.x - p.x, cart.z - p.z) < 9)
    return { kind: 'enter-cart', prompt: '<b>E</b> Drive the sun-cart' };
  return null;
}

function doInteract(target) {
  if (!target) return;
  audio.unlock();
  if (target.kind === 'beacon') lightBeacon(target.beacon);
  else if (target.kind === 'enter-cart') {
    state.driving = true;
    audio.cartCreak(6);
    hud.toast('☀ Sun-cart: W/S drive · A/D steer · E step down');
  } else if (target.kind === 'exit-cart') {
    state.driving = false;
    const exit = cart.exitPosition();
    state.player.x = exit.x; state.player.z = exit.z;
    state.player.y = heightAt(exit.x, exit.z);
    state.player.heading = cart.heading;
    audio.footstep(false);
  } else if (target.kind === 'parcel-pickup') {
    state.carryingParcel = true;
    parcelMarker.setVisible(false);
    const job = PARCEL_JOBS[state.parcelJob % PARCEL_JOBS.length];
    parcelMarker.moveTo(job.x, job.z);
    parcelMarker.setVisible(true);
    audio.uiClick();
    hud.toast(`📦 Parcel taken — deliver to ${job.to} (follow the gold motes)`);
  } else if (target.kind === 'parcel-deliver') {
    const job = PARCEL_JOBS[state.parcelJob % PARCEL_JOBS.length];
    state.carryingParcel = false;
    state.parcelsDone += 1;
    state.parcelJob += 1;
    state.coins += job.reward;
    gainXp(55, 'A parcel delivered.');
    audio.questDone();
    hud.toast(`📦 Delivered to ${job.to} · +${job.reward} coins · ${state.parcelsDone} parcel run${state.parcelsDone === 1 ? '' : 's'} done`);
    parcelMarker.moveTo(84, 24);
    parcelMarker.setVisible(true);
  } else if (target.kind === 'talk') {
    const npc = target.npc;
    state.dialogueNpc = npc;
    hud.showDialogue(npc.def.name, npc.def.lines[npc.lineIndex % npc.def.lines.length]);
    npc.lineIndex += 1;
    audio.talk();
    gainXp(4);
  }
}

function applyColliders(x, z, radius) {
  let px = x, pz = z;
  for (const c of landmarks.colliders) {
    const dx = px - c.x, dz = pz - c.z;
    const d = Math.hypot(dx, dz);
    const min = c.r + radius;
    if (d > 0.001 && d < min) {
      px = c.x + (dx / d) * min;
      pz = c.z + (dz / d) * min;
    }
  }
  const fromCenter = Math.hypot(px, pz);
  if (fromCenter > WORLD_RADIUS) {
    px *= WORLD_RADIUS / fromCenter;
    pz *= WORLD_RADIUS / fromCenter;
  }
  return { x: px, z: pz };
}

const DAY_LENGTH = 300; // five minutes from dawn to dawn
function updateSky(dt) {
  state.dayPhase = (state.dayPhase + dt / DAY_LENGTH) % 1;
  const angle = state.dayPhase * Math.PI * 2 - Math.PI / 2; // sunrise east at phase 0
  const sunDir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0.38).normalize();
  const dayAmount = THREE.MathUtils.clamp(sunDir.y * 2.4 + 0.32, 0, 1);
  const duskAmount = Math.max(0, 1 - Math.abs(sunDir.y) * 3.4);
  const nightAmount = 1 - dayAmount;
  const focus = state.driving ? { x: cart.x, z: cart.z } : state.player;
  sun.position.set(focus.x + sunDir.x * 340, Math.max(38, sunDir.y * 340), focus.z + sunDir.z * 340);
  sun.target.position.set(focus.x, 0, focus.z);
  sun.intensity = 0.25 + dayAmount * 2.5;
  sun.color.setHSL(0.1 - duskAmount * 0.045, 0.72 * duskAmount + 0.18, 0.72);
  hemi.intensity = 0.34 + dayAmount * 0.68;
  const top = new THREE.Color(0x0a1836).lerp(new THREE.Color(0x3d7dc4), dayAmount);
  const horizon = new THREE.Color(0x16263f)
    .lerp(new THREE.Color(0xffb37a), duskAmount * 0.85)
    .lerp(new THREE.Color(0xcfe8f7), dayAmount * (1 - duskAmount * 0.6));
  skyUniforms.topColor.value.copy(top);
  skyUniforms.horizonColor.value.copy(horizon);
  scene.fog.color.copy(horizon);
  scene.fog.near = 240 + dayAmount * 60;
  scene.fog.far = 760 + dayAmount * 280;
  sunBall.position.copy(sunDir).multiplyScalar(1040);
  sunBall.material.color.setHSL(0.11 - duskAmount * 0.05, 0.95, 0.68 + duskAmount * 0.06);
  sunBall.visible = sunDir.y > -0.14;
  moonBall.position.copy(sunDir).multiplyScalar(-1040);
  moonBall.visible = sunDir.y < 0.22;
  starMat.opacity = nightAmount * 0.92;
  water.material.color.setHSL(0.56, 0.66, 0.24 + dayAmount * 0.11);
  clouds.group.children.forEach((cloud) => {
    cloud.children.forEach((puff) => {
      puff.material.color.setHSL(0.08, duskAmount * 0.42, 0.32 + dayAmount * 0.62);
    });
  });
  const clock = dayAmount > 0.82 ? '☀ midday'
    : duskAmount > 0.55 ? (sunDir.x > 0 ? '🌅 sunrise' : '🌇 sunset')
    : dayAmount > 0.4 ? '☀ morning' : '☾ night';
  return { dayAmount, nightAmount, clock };
}

function updatePlayer(dt, t) {
  const p = state.player;
  const axis = input.axis();
  const moving = axis.x !== 0 || axis.z !== 0;
  const ground = heightAt(p.x, p.z);
  const swimming = ground < WATER_LEVEL - 1.1;
  const wantSprint = input.sprint && moving && !swimming;
  if (wantSprint && state.stamina > 0.02) state.stamina = Math.max(0, state.stamina - dt * 0.24);
  else state.stamina = Math.min(1, state.stamina + dt * 0.16);
  const sprinting = wantSprint && state.stamina > 0.02;
  const maxSpeed = swimming ? 4.6 : sprinting ? 13.5 : 7.6;
  // Camera-relative movement: W runs away from the camera, into the view.
  const sin = Math.sin(input.camYaw), cos = Math.cos(input.camYaw);
  const wishX = -sin * axis.z + cos * axis.x;
  const wishZ = -cos * axis.z - sin * axis.x;
  const wishLen = Math.hypot(wishX, wishZ) || 1;
  const accel = p.grounded || swimming ? 42 : 13;
  if (moving) {
    p.heading += shortestAngle(Math.atan2(wishX / wishLen, wishZ / wishLen) - p.heading) * Math.min(1, dt * 11);
    p.speed = Math.min(maxSpeed, p.speed + accel * dt);
  } else {
    p.speed = Math.max(0, p.speed - accel * 1.25 * dt);
  }
  if (p.speed > 0.05) {
    const slope = heightAt(p.x + Math.sin(p.heading) * 2.2, p.z + Math.cos(p.heading) * 2.2) - ground;
    const climbFactor = slope > 1.7 ? 0.34 : slope > 0.9 ? 0.62 : 1;
    const nx = p.x + Math.sin(p.heading) * p.speed * climbFactor * dt;
    const nz = p.z + Math.cos(p.heading) * p.speed * climbFactor * dt;
    const resolved = applyColliders(nx, nz, 0.85);
    p.x = resolved.x; p.z = resolved.z;
  }
  const newGround = heightAt(p.x, p.z);
  if (swimming) {
    p.y += ((WATER_LEVEL - 1.05 + Math.sin(t * 2.1) * 0.16) - p.y) * Math.min(1, dt * 6);
    p.vy = 0; p.grounded = false;
    state.splashTimer -= dt;
    if (p.speed > 2 && state.splashTimer <= 0) { audio.splash(); state.splashTimer = 0.55; }
  } else {
    if (input.consume('Space') && p.grounded) {
      p.vy = 10.5; p.grounded = false;
      audio.jump();
    }
    p.vy -= 27 * dt;
    p.y += p.vy * dt;
    if (p.y <= newGround) {
      if (!p.grounded && p.vy < -7) audio.land();
      p.y = newGround; p.vy = 0; p.grounded = true;
    }
  }
  hero.root.position.set(p.x, p.y, p.z);
  hero.root.rotation.y = p.heading;
  hero.root.visible = true;
  animateTraveller(hero, p.speed, dt, t, swimming);
  state.stepTimer -= dt * Math.max(0.4, p.speed / 5.2);
  if (p.grounded && p.speed > 2.4 && state.stepTimer <= 0) {
    audio.footstep(sprinting);
    state.stepTimer = 0.62;
  }
  return swimming;
}

function updateDriving(dt, t) {
  const axis = input.axis();
  const inWater = shotName === 'cart'
    ? false
    : cart.drive(dt, { forward: axis.z > 0, back: axis.z < 0, left: axis.x < 0, right: axis.x > 0 }, t);
  if (shotName === 'cart') {
    for (const w of cart.wheels) w.wheel.rotation.x += (cart.speed * dt) / w.r;
    cart.sunDisc.rotation.z += dt * 2.4;
    cart.sync(t);
  }
  const seat = cart.seatPosition();
  state.player.x = cart.x; state.player.z = cart.z;
  state.player.heading = cart.heading;
  state.player.speed = Math.abs(cart.speed);
  hero.root.position.copy(seat);
  hero.root.rotation.y = cart.heading;
  hero.legs.L.rotation.x = -1.25; hero.legs.R.rotation.x = -1.25;
  hero.arms.L.rotation.x = -0.95; hero.arms.R.rotation.x = -0.95;
  hero.body.position.y = Math.sin(t * 11) * 0.04 * Math.min(1, Math.abs(cart.speed) / 12);
  state.creakTimer -= dt;
  if (Math.abs(cart.speed) > 3 && state.creakTimer <= 0) {
    audio.cartCreak(Math.abs(cart.speed));
    state.creakTimer = 0.7;
  }
  if (inWater && Math.abs(cart.speed) > 2) {
    state.splashTimer -= dt;
    if (state.splashTimer <= 0) { audio.splash(); state.splashTimer = 0.5; }
  }
  hud.setSpeed(cart.speed * 3.6);
}

function checkDiscoveriesAndShards() {
  const p = state.player;
  for (const lm of LANDMARKS) {
    if (!state.discovered.has(lm.id) && Math.hypot(lm.x - p.x, lm.z - p.z) < lm.padR * 0.92) {
      state.discovered.add(lm.id);
      hud.banner('PLACE DISCOVERED', lm.name, `${DISCOVERY_LINES[lm.id]} · ${state.discovered.size}/10 places`, 4200);
      audio.discovered();
      gainXp(45, 'A new place on your map.');
      state.coins += 8;
    }
  }
  for (const shard of shardField.shards) {
    if (!shard.taken && Math.hypot(shard.x - p.x, shard.z - p.z) < 4.6) {
      shard.taken = true;
      shard.group.visible = false;
      state.shards += 1;
      audio.shard();
      gainXp(30);
      state.coins += 6;
      hud.toast(`◆ Star shard gathered · ${state.shards}/24${state.shards === 24 ? ' — every fallen star found!' : ''}`);
      if (state.shards === 24) firework(p.x, p.y + 16, p.z, 0x7fd4ff);
    }
  }
  if (state.waypoint && Math.hypot(state.waypoint.x - p.x, state.waypoint.z - p.z) < 9) {
    state.waypoint = null;
    hud.toast('⚑ Waypoint reached');
    audio.bell();
  }
}

function updateCamera(dt, t) {
  const focus = state.driving
    ? new THREE.Vector3(cart.x, heightAt(cart.x, cart.z) + 3.4, cart.z)
    : new THREE.Vector3(state.player.x, state.player.y + 3.1, state.player.z);
  if (!state.started) {
    // Slow cinematic orbit over Lantern Village behind the start card.
    const a = t * 0.045;
    camera.position.set(Math.cos(a) * 118, 58 + Math.sin(t * 0.11) * 9, 46 + Math.sin(a) * 118);
    camera.lookAt(0, 14, 30);
    return;
  }
  if (state.driving && Math.abs(cart.speed) > 6 && !input.dragging) {
    const behind = cart.heading + Math.PI;
    input.camYaw += shortestAngle(behind - input.camYaw) * Math.min(1, dt * 1.5);
  }
  const dist = state.driving ? input.camDist + 9 : input.camDist;
  const offset = new THREE.Vector3(
    Math.sin(input.camYaw) * Math.cos(input.camPitch),
    Math.sin(input.camPitch),
    Math.cos(input.camYaw) * Math.cos(input.camPitch),
  ).multiplyScalar(dist);
  const desired = focus.clone().add(offset);
  desired.y = Math.max(desired.y, heightAt(desired.x, desired.z) + 2.4, WATER_LEVEL + 1.6);
  camera.position.lerp(desired, Math.min(1, dt * 7.5));
  camera.lookAt(focus.x, focus.y + 1.1, focus.z);
}

// Screenshot presets: real gameplay states posed for the dossier cover and pages.
function applyShotPreset(name) {
  state.started = true;
  hud.hideStart();
  const light = (id) => {
    const beacon = landmarks.beacons.get(id);
    beacon.lit = true;
    state.lit.add(id);
  };
  if (name === 'cover') {
    state.dayPhase = 0.37;
    state.player.x = 22; state.player.z = 104; state.player.heading = Math.PI - 0.45;
    input.camYaw = 0.5; input.camPitch = 0.32; input.camDist = 33;
    light('village');
    state.discovered = new Set(['village', 'market', 'windmill']);
    state.shards = 3; state.coins = 46; state.level = 2; state.xp = 70;
    cart.place(33, 88, -0.6);
    hud.banner('THE LANTERN ROAD', 'Embervale', 'Six route lanterns · ten landmarks · one valley to cross', 14000);
  } else if (name === 'map') {
    state.dayPhase = 0.45;
    state.player.x = 132; state.player.z = -30; state.player.heading = Math.PI / 2;
    input.camYaw = -1.2; input.camPitch = 0.42; input.camDist = 34;
    light('village'); light('windmill'); light('bridge');
    state.discovered = new Set(['village', 'market', 'windmill', 'grove', 'bridge', 'dock']);
    state.shards = 9; state.coins = 128; state.level = 3; state.xp = 150;
    state.mapOpen = true;
    hud.setMapOpen(true);
    cart.place(118, -22, 1.2);
  } else if (name === 'cart') {
    state.dayPhase = 0.52;
    light('village'); light('windmill');
    state.discovered = new Set(['village', 'market', 'windmill', 'bridge']);
    state.shards = 6; state.coins = 84; state.level = 2; state.xp = 110;
    cart.place(56, 22, 1.32);
    cart.speed = 17;
    state.driving = true;
    state.player.x = cart.x; state.player.z = cart.z; state.player.heading = cart.heading;
    input.camYaw = cart.heading + Math.PI - 0.62; input.camPitch = 0.32; input.camDist = 25;
    hud.toast('☀ Sun-cart on the Lantern Road — Lantern Village to Amber Market', 14000);
  } else if (name === 'night') {
    state.dayPhase = 0.8;
    state.player.x = -234; state.player.z = 260; state.player.heading = -2.35;
    input.camYaw = 0.78; input.camPitch = 0.2; input.camDist = 45;
    for (const id of ['village', 'windmill', 'bridge', 'lighthouse', 'shrine']) light(id);
    state.discovered = new Set(LANDMARKS.map((l) => l.id).slice(0, 9));
    state.shards = 17; state.coins = 210; state.level = 4; state.xp = 190;
    cart.place(-204, 288, 2.2);
    hud.banner('FIVE LANTERNS BURNING', 'Sky Shrine', 'One light left: Ember Castle, far to the north-east', 14000);
  }
  state.player.y = heightAt(state.player.x, state.player.z);
  hero.root.position.set(state.player.x, state.player.y, state.player.z);
  hero.root.rotation.y = state.player.heading;
  camera.position.set(
    state.player.x + Math.sin(input.camYaw) * input.camDist,
    state.player.y + 13,
    state.player.z + Math.cos(input.camYaw) * input.camDist,
  );
}

const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) applyShotPreset(shotName);

const clock = new THREE.Clock();
let hudTimer = 0;
let shadowTimer = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  state.elapsed += dt;

  if (input.consume('KeyM') && state.started) {
    state.mapOpen = !state.mapOpen;
    hud.setMapOpen(state.mapOpen);
    audio.uiClick();
  }
  if ((input.consume('KeyP') || input.consume('Escape')) && state.started) {
    if (state.mapOpen) { state.mapOpen = false; hud.setMapOpen(false); }
    else {
      state.paused = !state.paused;
      hud.setPaused(state.paused);
    }
  }
  const frozen = state.paused || state.mapOpen;
  const skyInfo = updateSky(frozen || !state.started ? 0 : dt);
  water.position.y = WATER_LEVEL + Math.sin(t * 0.85) * 0.07;
  clouds.update(frozen ? 0 : dt);
  landmarks.update(dt, t, skyInfo.nightAmount);
  villagers.update(frozen ? 0 : dt, t, state.player);
  wildlife.update(frozen ? 0 : dt, t, state.player, skyInfo.nightAmount);
  shardField.update(dt, t);
  parcelMarker.update(dt, t);
  audio.update(dt, skyInfo.dayAmount);

  if (state.started && !frozen) {
    if (state.driving) updateDriving(dt, t);
    else { updatePlayer(dt, t); cart.idle(dt, t); hud.setSpeed(null); }
    checkDiscoveriesAndShards();
    const target = interactTarget();
    hud.setPrompt(target ? target.prompt : null);
    if (input.consume('KeyE')) doInteract(target);
    if (state.dialogueNpc && Math.hypot(state.dialogueNpc.x - state.player.x, state.dialogueNpc.z - state.player.z) > 13) {
      state.dialogueNpc = null;
      hud.hideDialogue();
    }
  } else if (!state.started) {
    hero.root.position.set(state.player.x, heightAt(state.player.x, state.player.z), state.player.z);
    hero.root.rotation.y = state.player.heading;
    animateTraveller(hero, 0, dt, t);
    cart.idle(dt, t);
  }

  for (let i = bursts.length - 1; i >= 0; i--) {
    const burst = bursts[i];
    burst.life -= dt;
    const pos = burst.points.geometry.attributes.position;
    for (let j = 0; j < burst.vel.length; j++) {
      burst.vel[j][1] -= 9.5 * dt;
      pos.array[j * 3] += burst.vel[j][0] * dt;
      pos.array[j * 3 + 1] += burst.vel[j][1] * dt;
      pos.array[j * 3 + 2] += burst.vel[j][2] * dt;
    }
    pos.needsUpdate = true;
    burst.points.material.opacity = Math.max(0, burst.life / 2.4);
    if (burst.life <= 0) {
      scene.remove(burst.points);
      burst.points.geometry.dispose();
      bursts.splice(i, 1);
    }
  }

  state.cart = { x: cart.x, z: cart.z };
  state.heading = state.driving ? cart.heading : state.player.heading;
  updateCamera(dt, t);
  guideMotes.update(t, state.player, state.started && !state.mapOpen ? state.objective : null);

  hudTimer -= dt;
  if (hudTimer <= 0) {
    hudTimer = 0.14;
    updateQuestHud();
    hud.setStats({
      shards: state.shards, coins: state.coins, level: state.level,
      stamina: state.stamina, xpFraction: Math.min(1, state.xp / (state.level * 120)),
      clock: skyInfo.clock,
    });
    hud.setCompass(state.heading);
    hud.drawMinimap(state);
    if (state.mapOpen) hud.drawFullMap(state);
  }
  shadowTimer -= dt;
  if (shadowTimer <= 0) { shadowTimer = 0.34; renderer.shadowMap.needsUpdate = true; }
  input.endFrame();
  renderer.render(scene, camera);
});
