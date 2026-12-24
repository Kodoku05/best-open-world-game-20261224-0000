// People and wildlife of Embervale: Wren the route-keeper (you), eight named villagers
// who wander and talk, deer in the meadows, birds over the coast and butterflies.
import * as THREE from 'three';
import { heightAt, mulberry, WATER_LEVEL } from './world.js';

const skin = new THREE.MeshStandardMaterial({ color: 0xf0c8a0, roughness: 0.8 });
function part(geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

// A low-poly traveller with swinging arms and legs, a scarf and a hand lantern.
export function buildTraveller({ cloak = 0x2f7d7a, tunic = 0xf2e3c2, scarf = 0xc23b2e, hair = 0x4c3421, hat = null } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const cloakMat = new THREE.MeshStandardMaterial({ color: cloak, roughness: 0.95, flatShading: true });
  const tunicMat = new THREE.MeshStandardMaterial({ color: tunic, roughness: 0.95 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarf, roughness: 0.95, flatShading: true });
  const hairMat = new THREE.MeshStandardMaterial({ color: hair, roughness: 1, flatShading: true });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x4c3421, roughness: 1 });

  const skirt = part(new THREE.CylinderGeometry(0.52, 0.95, 1.55, 9), cloakMat, 0, 1.18, -0.08);
  body.add(skirt);
  body.add(part(new THREE.CylinderGeometry(0.55, 0.62, 1.15, 9), tunicMat, 0, 2.28, 0));
  body.add(part(new THREE.TorusGeometry(0.56, 0.13, 7, 14), scarfMat, 0, 2.78, 0)).children;
  body.children[body.children.length - 1].rotation.x = Math.PI / 2;
  const scarfTail = part(new THREE.BoxGeometry(0.42, 1.25, 0.13), scarfMat, 0.22, 2.15, -0.58);
  scarfTail.rotation.x = 0.28;
  body.add(scarfTail);
  body.add(part(new THREE.BoxGeometry(0.95, 0.24, 0.95), bootMat, 0, 1.78, 0)); // belt
  body.add(part(new THREE.BoxGeometry(0.62, 0.78, 0.34), new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 1 }), -0.72, 1.85, -0.1)); // satchel
  const head = part(new THREE.SphereGeometry(0.52, 14, 12), skin, 0, 3.38, 0);
  body.add(head);
  const hairCap = part(new THREE.SphereGeometry(0.56, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat, 0, 3.47, -0.04);
  body.add(hairCap);
  if (hat === 'wide') {
    body.add(part(new THREE.CylinderGeometry(1.05, 1.12, 0.13, 14), new THREE.MeshStandardMaterial({ color: 0xe3b84e, roughness: 1 }), 0, 3.78, 0));
    body.add(part(new THREE.CylinderGeometry(0.5, 0.58, 0.55, 12), new THREE.MeshStandardMaterial({ color: 0xe3b84e, roughness: 1 }), 0, 4.05, 0));
  } else if (hat === 'hood') {
    const hood = part(new THREE.ConeGeometry(0.78, 1.35, 10), cloakMat, 0, 3.85, -0.12);
    hood.rotation.x = -0.18;
    body.add(hood);
  }
  for (const sx of [-1, 1]) {
    const eye = part(new THREE.SphereGeometry(0.065, 7, 6), new THREE.MeshStandardMaterial({ color: 0x22242c }), sx * 0.19, 3.42, 0.49);
    body.add(eye);
  }
  const arms = {}, legs = {};
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? -1 : 1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.66, 2.68, 0);
    shoulder.add(part(new THREE.CylinderGeometry(0.19, 0.16, 1.25, 8), cloakMat, 0, -0.58, 0));
    shoulder.add(part(new THREE.SphereGeometry(0.2, 8, 7), skin, 0, -1.28, 0));
    body.add(shoulder);
    arms[side] = shoulder;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.3, 1.45, 0);
    hip.add(part(new THREE.CylinderGeometry(0.22, 0.19, 1.25, 8), new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 1 }), 0, -0.6, 0));
    hip.add(part(new THREE.BoxGeometry(0.36, 0.24, 0.72), bootMat, 0, -1.32, 0.14));
    body.add(hip);
    legs[side] = hip;
  }
  // Hand lantern on the right arm: brass cage, warm flame, real point light.
  const lantern = new THREE.Group();
  lantern.position.set(0, -1.62, 0.18);
  lantern.add(part(new THREE.BoxGeometry(0.52, 0.68, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xffc978, emissive: 0xff9d3c, emissiveIntensity: 2.2 }), 0, 0, 0));
  lantern.add(part(new THREE.ConeGeometry(0.5, 0.42, 4), new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.8 }), 0, 0.56, 0));
  const lanternLight = new THREE.PointLight(0xffb84d, 60, 30, 1.8);
  lantern.add(lanternLight);
  arms.R.add(lantern);
  return { root, body, arms, legs, scarfTail, lanternLight, phase: Math.random() * 6 };
}

export function animateTraveller(person, speed, dt, t, swimming = false) {
  person.phase += dt * (2.2 + speed * 1.55);
  const swing = Math.min(1, speed / 7) * (swimming ? 0.45 : 0.85);
  const s = Math.sin(person.phase);
  person.legs.L.rotation.x = s * swing;
  person.legs.R.rotation.x = -s * swing;
  person.arms.L.rotation.x = -s * swing * 0.8;
  person.arms.R.rotation.x = s * swing * 0.55 - 0.35; // lantern arm stays raised a little
  person.body.position.y = Math.abs(Math.cos(person.phase)) * 0.14 * Math.min(1, speed / 6)
    + Math.sin(t * 1.8) * 0.025;
  person.body.rotation.x = Math.min(0.24, speed * 0.016);
  person.scarfTail.rotation.x = 0.28 + Math.min(0.85, speed * 0.07) + Math.sin(t * 6) * 0.07 * Math.min(1, speed / 5);
  person.lanternLight.intensity = 42 + Math.sin(t * 9) * 7;
}

export const VILLAGERS = [
  { name: 'Mara the Route-Keeper', home: [6, 58], cloak: 0x7a4fa3, scarf: 0xe8b84b, hat: 'hood',
    lines: ['Wren! The six route lanterns have gone dark, and the valley forgets its roads at night.',
      'Light every beacon — village, windmill, bridge, castle, lighthouse and shrine. Follow the gold beams.',
      'The sun-cart by the green is yours. It loves the Lantern Road and hates deep water.'] },
  { name: 'Old Tam, Miller', home: [-186, -138], cloak: 0x8a5a33, scarf: 0x3f7d3a, hat: 'wide',
    lines: ['Mind the sails, keeper. She turns slow but she never stops.',
      'Wheat is gold this year. Light our lantern and the carts will find the hill after dark.'] },
  { name: 'Pippa of the Market', home: [88, 16], cloak: 0xe06a9a, scarf: 0xffffff,
    lines: ['Parcels! Always parcels. Take one from my stall and run it to whoever is waiting.',
      'Star shards fell all over the valley last winter. Twenty-four, they say. I have seen three.'] },
  { name: 'Sergeant Brann', home: [182, -248], cloak: 0x54677f, scarf: 0xc23b2e,
    lines: ['Ember Castle stands watch over the north road, keeper.',
      'Deer in the meadows, gulls on the coast, and not a wolf in the valley. A peaceful posting.'] },
  { name: 'Wick, Lighthouse Keeper', home: [322, 208], cloak: 0xc23b2e, scarf: 0xf2e3c2, hat: 'wide',
    lines: ['My beam sweeps the sea, but the road home needs its lantern too.',
      'Swim if you must — the water is kind — but the cart will not follow you in.'] },
  { name: 'Sister Lume', home: [-248, 226], cloak: 0x2f6f8f, scarf: 0x9fe8ff, hat: 'hood',
    lines: ['The Sky Shrine crystal hums when a keeper is near. Listen — there it goes.',
      'Stand in the stone circle at dusk. The lake turns to hammered gold.'] },
  { name: 'Fenn the Fisher', home: [282, 62], cloak: 0x3f7d3a, scarf: 0xe8862e, hat: 'wide',
    lines: ['Gulls steal my bait, boats rock in the swell, and still I would not trade this dock.',
      'Stonebridge is the only dry way east. Or swim the river — your choice, keeper.'] },
  { name: 'Bram, Bridge Warden', home: [118, -24], cloak: 0x6b4a2f, scarf: 0x2f7d7a,
    lines: ['Toll is one story, payable on crossing. You owe me six by now.',
      'Light the bridge lantern and night carts will bless your name.'] },
];

export function buildVillagers(scene) {
  const group = new THREE.Group();
  group.name = 'villagers-of-embervale';
  const rand = mulberry(2024);
  const people = VILLAGERS.map((def, i) => {
    const person = buildTraveller(def);
    person.root.position.set(def.home[0], heightAt(def.home[0], def.home[1]), def.home[1]);
    group.add(person.root);
    return {
      def, person, x: def.home[0], z: def.home[1], heading: rand() * 6.28,
      tx: def.home[0], tz: def.home[1], wait: rand() * 4, speed: 0, lineIndex: 0, seed: i * 17.3,
    };
  });
  scene.add(group);
  return {
    people,
    update(dt, t, playerPos) {
      for (const npc of people) {
        const dx = npc.tx - npc.x, dz = npc.tz - npc.z;
        const dist = Math.hypot(dx, dz);
        const nearPlayer = Math.hypot(playerPos.x - npc.x, playerPos.z - npc.z) < 9;
        if (nearPlayer) {
          npc.speed = Math.max(0, npc.speed - dt * 6);
          const want = Math.atan2(playerPos.x - npc.x, playerPos.z - npc.z);
          npc.heading += shortestAngle(want - npc.heading) * Math.min(1, dt * 5);
        } else if (dist < 1.2) {
          npc.speed = Math.max(0, npc.speed - dt * 6);
          npc.wait -= dt;
          if (npc.wait <= 0) {
            npc.wait = 2.5 + Math.random() * 5;
            const a = Math.random() * Math.PI * 2, r = 7 + Math.random() * 17;
            npc.tx = npc.def.home[0] + Math.cos(a) * r;
            npc.tz = npc.def.home[1] + Math.sin(a) * r;
          }
        } else {
          const want = Math.atan2(dx, dz);
          npc.heading += shortestAngle(want - npc.heading) * Math.min(1, dt * 3.2);
          npc.speed = Math.min(2.6, npc.speed + dt * 4);
          npc.x += Math.sin(npc.heading) * npc.speed * dt;
          npc.z += Math.cos(npc.heading) * npc.speed * dt;
        }
        npc.person.root.position.set(npc.x, heightAt(npc.x, npc.z), npc.z);
        npc.person.root.rotation.y = npc.heading;
        animateTraveller(npc.person, npc.speed, dt, t + npc.seed);
      }
    },
  };
}
export function shortestAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function buildDeer() {
  const deer = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: 0xa97a4e, roughness: 1, flatShading: true });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf2e3c2, roughness: 1 });
  const body = part(new THREE.SphereGeometry(1.25, 10, 8), coat, 0, 1.85, 0);
  body.scale.set(0.82, 0.78, 1.45);
  deer.add(body);
  deer.add(part(new THREE.SphereGeometry(0.72, 9, 7), cream, 0, 1.7, -1.45));
  const neck = part(new THREE.CylinderGeometry(0.34, 0.48, 1.5, 8), coat, 0, 2.7, 1.45);
  neck.rotation.x = 0.55;
  deer.add(neck);
  deer.add(part(new THREE.SphereGeometry(0.52, 10, 8), coat, 0, 3.5, 1.95));
  deer.add(part(new THREE.ConeGeometry(0.3, 0.85, 7), cream, 0, 3.32, 2.55)).children;
  deer.children[deer.children.length - 1].rotation.x = Math.PI / 2.25;
  for (const sx of [-1, 1]) {
    deer.add(part(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshStandardMaterial({ color: 0x22242c }), sx * 0.34, 3.62, 2.28));
    const ear = part(new THREE.ConeGeometry(0.2, 0.72, 6), coat, sx * 0.55, 3.95, 1.8);
    ear.rotation.z = sx * -0.9;
    deer.add(ear);
    for (let j = 0; j < 3; j++) {
      const tine = part(new THREE.CylinderGeometry(0.05, 0.08, 1.05 - j * 0.2, 5),
        new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 1 }),
        sx * (0.3 + j * 0.24), 4.35 + j * 0.3, 1.72 - j * 0.14);
      tine.rotation.z = sx * -(0.35 + j * 0.3);
      deer.add(tine);
    }
  }
  const legs = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.55, 1.45, sz * 1.05);
    hip.add(part(new THREE.CylinderGeometry(0.17, 0.13, 1.5, 7), coat, 0, -0.72, 0));
    deer.add(hip);
    legs.push(hip);
  }
  return { root: deer, legs, phase: Math.random() * 6 };
}

export function buildWildlife(scene) {
  const group = new THREE.Group();
  group.name = 'deer-birds-and-butterflies';
  const rand = mulberry(555);
  const deerHomes = [[-70, -60], [60, -170], [-150, 60], [150, 150], [-40, 210], [90, 250]];
  const deer = deerHomes.map(([hx, hz], i) => {
    const d = buildDeer();
    group.add(d.root);
    return { ...d, x: hx, z: hz, hx, hz, heading: rand() * 6.28, tx: hx, tz: hz, wait: rand() * 5, speed: 0, seed: i * 9.1 };
  });
  // Birds: two flapping wings and a body, circling the coast and the castle.
  const birds = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 22; i++) {
    const bird = new THREE.Group();
    bird.add(part(new THREE.SphereGeometry(0.42, 8, 6), birdMat, 0, 0, 0));
    const wings = [];
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      const mesh = part(new THREE.BoxGeometry(2.1, 0.08, 0.85), birdMat, sx * 1.05, 0, 0);
      wing.add(mesh);
      bird.add(wing);
      wings.push(wing);
    }
    group.add(bird);
    birds.push({
      root: bird, wings,
      cx: i < 12 ? 330 : 180, cz: i < 12 ? 150 : -250,
      radius: 42 + rand() * 70, height: 46 + rand() * 30,
      angle: rand() * 6.28, speed: 0.1 + rand() * 0.09, seed: rand() * 9,
    });
  }
  // Butterflies over the meadows.
  const butterflies = [];
  const wingColors = [0xffd166, 0xff8fab, 0xc39bff, 0x7fd4ff];
  for (let i = 0; i < 26; i++) {
    const bf = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: wingColors[i % 4], roughness: 0.8, side: THREE.DoubleSide });
    const wings = [];
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.add(part(new THREE.CircleGeometry(0.34, 8), mat, sx * 0.32, 0, 0));
      wing.children[0].rotation.x = -Math.PI / 2;
      bf.add(wing);
      wings.push(wing);
    }
    group.add(bf);
    const hx = (rand() * 2 - 1) * 260, hz = (rand() * 2 - 1) * 260;
    butterflies.push({ root: bf, wings, hx, hz, seed: rand() * 20 });
  }
  // Fireflies that wake at dusk.
  const fireflyCount = 240;
  const ffGeo = new THREE.BufferGeometry();
  const ffPos = new Float32Array(fireflyCount * 3);
  const ffSeed = [];
  for (let i = 0; i < fireflyCount; i++) {
    const x = (rand() * 2 - 1) * 330, z = (rand() * 2 - 1) * 330;
    ffPos[i * 3] = x; ffPos[i * 3 + 1] = Math.max(heightAt(x, z), WATER_LEVEL) + 1.6 + rand() * 3; ffPos[i * 3 + 2] = z;
    ffSeed.push(rand() * 20);
  }
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({ color: 0xffe9a8, size: 0.85, transparent: true, opacity: 0, depthWrite: false });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  group.add(fireflies);
  scene.add(group);
  return {
    update(dt, t, playerPos, nightAmount) {
      for (const d of deer) {
        const playerDist = Math.hypot(playerPos.x - d.x, playerPos.z - d.z);
        const fleeing = playerDist < 17;
        if (fleeing) {
          d.heading = Math.atan2(d.x - playerPos.x, d.z - playerPos.z);
          d.speed = Math.min(11, d.speed + dt * 14);
        } else if (Math.hypot(d.tx - d.x, d.tz - d.z) < 2) {
          d.speed = Math.max(0, d.speed - dt * 5);
          d.wait -= dt;
          if (d.wait <= 0) {
            d.wait = 3 + Math.random() * 6;
            d.tx = d.hx + (Math.random() - 0.5) * 90;
            d.tz = d.hz + (Math.random() - 0.5) * 90;
          }
        } else {
          const want = Math.atan2(d.tx - d.x, d.tz - d.z);
          d.heading += shortestAngle(want - d.heading) * Math.min(1, dt * 2.4);
          d.speed = Math.min(3.4, d.speed + dt * 4);
        }
        d.x += Math.sin(d.heading) * d.speed * dt;
        d.z += Math.cos(d.heading) * d.speed * dt;
        d.phase += dt * (2 + d.speed * 1.5);
        d.root.position.set(d.x, heightAt(d.x, d.z) + Math.abs(Math.sin(d.phase)) * 0.22 * Math.min(1, d.speed / 6), d.z);
        d.root.rotation.y = d.heading;
        d.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(d.phase + (i % 2) * Math.PI) * Math.min(0.8, d.speed * 0.11); });
      }
      for (const bird of birds) {
        bird.angle += bird.speed * dt * (bird.radius > 80 ? 0.75 : 1.15);
        const x = bird.cx + Math.cos(bird.angle) * bird.radius;
        const z = bird.cz + Math.sin(bird.angle) * bird.radius;
        bird.root.position.set(x, bird.height + Math.sin(t * 0.7 + bird.seed) * 3.4, z);
        bird.root.rotation.y = -bird.angle + (bird.speed > 0 ? 0 : Math.PI);
        const flap = Math.sin(t * 9 + bird.seed * 7) * 0.75;
        bird.wings[0].rotation.z = flap;
        bird.wings[1].rotation.z = -flap;
      }
      for (const bf of butterflies) {
        const x = bf.hx + Math.sin(t * 0.32 + bf.seed) * 13 + Math.sin(t * 1.7 + bf.seed * 3) * 2.2;
        const z = bf.hz + Math.cos(t * 0.27 + bf.seed * 2) * 13;
        bf.root.position.set(x, Math.max(heightAt(x, z), WATER_LEVEL) + 1.5 + Math.sin(t * 2.3 + bf.seed) * 0.55, z);
        bf.root.rotation.y = Math.sin(t * 0.5 + bf.seed) * 2;
        const flap = Math.sin(t * 17 + bf.seed * 9) * 1.05;
        bf.wings[0].rotation.z = flap;
        bf.wings[1].rotation.z = -flap;
      }
      ffMat.opacity = nightAmount * (0.55 + Math.sin(t * 2.4) * 0.3);
      const pos = ffGeo.attributes.position;
      for (let i = 0; i < fireflyCount; i += 3) {
        pos.array[i * 3] += Math.sin(t * 0.8 + ffSeed[i]) * dt * 1.3;
        pos.array[i * 3 + 2] += Math.cos(t * 0.66 + ffSeed[i]) * dt * 1.3;
      }
      pos.needsUpdate = true;
    },
  };
}
