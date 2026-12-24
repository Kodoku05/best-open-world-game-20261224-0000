// Embervale terrain: one hand-shaped valley — rolling meadows, a winding river, a lake,
// a sandy coast, pine forest and a ring of snowy peaks. heightAt() is the single source
// of truth: terrain mesh, roads, characters, cart and camera all stand on it.
import * as THREE from 'three';

export const WORLD_RADIUS = 452;
export const WATER_LEVEL = 2.1;

export const LANDMARKS = [
  { id: 'village', name: 'Lantern Village', icon: '⌂', x: 0, z: 46, pad: 9, padR: 74, lantern: true, blurb: 'Home of the route-keepers' },
  { id: 'market', name: 'Amber Market', icon: '⚖', x: 96, z: 6, pad: 9, padR: 46, lantern: false, blurb: 'Parcels, spice and gossip' },
  { id: 'windmill', name: 'Windmill Hill', icon: '✦', x: -196, z: -156, pad: 27, padR: 52, lantern: true, blurb: 'It grinds the valley grain' },
  { id: 'grove', name: 'Whispering Pines', icon: '♣', x: -84, z: -308, pad: 17, padR: 58, lantern: false, blurb: 'Old trees, older stories' },
  { id: 'castle', name: 'Ember Castle', icon: '♜', x: 196, z: -268, pad: 31, padR: 62, lantern: true, blurb: 'Banners over the north road' },
  { id: 'bridge', name: 'Stonebridge', icon: '⌒', x: 132, z: -38, pad: 7.5, padR: 40, lantern: true, blurb: 'The only dry crossing east' },
  { id: 'dock', name: 'Gull Dock', icon: '⚓', x: 292, z: 74, pad: 5, padR: 44, lantern: false, blurb: 'Boats, nets and salt air' },
  { id: 'lighthouse', name: 'Gull Lighthouse', icon: '☀', x: 336, z: 196, pad: 9, padR: 46, lantern: true, blurb: 'Its beam finds lost ships' },
  { id: 'shrine', name: 'Sky Shrine', icon: '◆', x: -262, z: 238, pad: 23, padR: 54, lantern: true, blurb: 'Standing stones above the lake' },
  { id: 'ruins', name: 'Sunken Ruins', icon: '▦', x: 44, z: 306, pad: 11, padR: 50, lantern: false, blurb: 'A hall the river remembers' },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// The Lantern Road: the route the six beacons guard, plus two branch roads.
export const ROUTES = [
  [[-262, 238], [-170, 170], [-70, 96], [0, 46], [96, 6], [132, -38], [196, -140], [196, -268]],
  [[0, 46], [-96, -52], [-196, -156], [-150, -248], [-84, -308], [40, -330], [196, -268]],
  [[132, -38], [216, 26], [292, 74], [336, 196]],
  [[0, 46], [24, 176], [44, 306]],
];

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const riverX = (z) => 152 + 72 * Math.sin(z * 0.0085) + 26 * Math.sin(z * 0.021);

export function heightAt(x, z) {
  let h = 9
    + 5.2 * Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.009)
    + 3.4 * Math.sin(x * 0.027 + z * 0.019)
    + 1.7 * Math.sin(x * 0.061) * Math.sin(z * 0.053 + 2.0);
  // Western hills and the northern ridge lift the horizon.
  h += 20 * smooth(-140, -400, x) * (0.7 + 0.3 * Math.sin(z * 0.02));
  h += 16 * smooth(-220, -430, z);
  // Ring of peaks closes the valley on every side.
  const edge = Math.max(Math.abs(x), Math.abs(z));
  const ring = smooth(318, 470, edge);
  h += ring * ring * (58 + 22 * Math.sin(Math.atan2(z, x) * 7 + 1.7) + 12 * Math.sin(x * 0.05 + z * 0.04));
  // The river carves its bed below water level, banks easing up either side.
  const rd = Math.abs(x - riverX(z));
  const riverCut = smooth(46, 9, rd);
  if (z > -360 && z < 380) h = h * (1 - riverCut) + (-1.6) * riverCut;
  // Lake in the south-west, sea along the east coast.
  const lakeD = Math.hypot(x + 238, z - 150);
  const lakeCut = smooth(118, 52, lakeD);
  h = h * (1 - lakeCut) + (-2.2) * lakeCut;
  const seaCut = smooth(316, 420, x);
  h = h * (1 - seaCut) + (-5) * seaCut;
  // Flat pads where people built: village green, castle court, shrine terrace...
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < lm.padR) {
      const t = smooth(lm.padR, lm.padR * 0.45, d);
      h = h * (1 - t) + lm.pad * t;
    }
  }
  return h;
}
export const groundY = (x, z) => Math.max(heightAt(x, z), WATER_LEVEL - 0.4);

function terrainColor(x, z, h, slope) {
  const c = new THREE.Color();
  const meadow = new THREE.Color(0x7db85e);
  const lush = new THREE.Color(0x4c8f46);
  const dry = new THREE.Color(0xb5a75e);
  const sand = new THREE.Color(0xe6cf9a);
  const rock = new THREE.Color(0x7d7a72);
  const snow = new THREE.Color(0xf4f7fa);
  const bed = new THREE.Color(0x8a7a52);
  const n = 0.5 + 0.5 * Math.sin(x * 0.09 + z * 0.13) * Math.sin(x * 0.021 - z * 0.047);
  c.copy(meadow).lerp(lush, n * 0.75);
  c.lerp(dry, smooth(16, 34, h) * 0.55);
  if (h < WATER_LEVEL + 1.1) c.lerp(sand, smooth(WATER_LEVEL + 1.1, WATER_LEVEL + 0.1, h));
  if (h < WATER_LEVEL - 0.6) c.lerp(bed, 0.8);
  c.lerp(rock, Math.min(1, slope * 1.5) * smooth(14, 30, h));
  c.lerp(snow, smooth(46, 66, h));
  return c;
}

export function buildTerrain(scene) {
  const size = 980, seg = 152;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const slope = Math.abs(heightAt(x + 4, z) - h) + Math.abs(heightAt(x, z + 4) - h);
    const c = terrainColor(x, z, h, slope / 8);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  terrain.receiveShadow = true;
  terrain.name = 'embervale-terrain';
  scene.add(terrain);

  // Water: one translucent sheet — river, lake and sea share the level.
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(980, 980, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x2e7fb8, transparent: true, opacity: 0.72, roughness: 0.18, metalness: 0.1 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_LEVEL;
  water.name = 'river-lake-and-sea';
  scene.add(water);
  return { terrain, water };
}

// A dirt road ribbon that hugs the terrain along a spline through the route points.
export function buildRoads(scene) {
  const group = new THREE.Group();
  group.name = 'the-lantern-road';
  const roadMat = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 1 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xa8895a, roughness: 1 });
  for (const route of ROUTES) {
    const curve = new THREE.CatmullRomCurve3(route.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const steps = Math.floor(curve.getLength() / 5);
    for (const [width, mat, lift] of [[8.6, edgeMat, 0.14], [7.2, roadMat, 0.22]]) {
      const verts = [], idx = [];
      for (let i = 0; i <= steps; i++) {
        const p = curve.getPoint(i / steps);
        const tan = curve.getTangent(i / steps);
        const nx = -tan.z, nz = tan.x;
        for (const side of [-1, 1]) {
          const x = p.x + nx * side * width / 2, z = p.z + nz * side * width / 2;
          verts.push(x, Math.max(heightAt(x, z), WATER_LEVEL - 0.2) + lift, z);
        }
        if (i < steps) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  scene.add(group);
  return group;
}

// Instanced nature: pines, round trees, rocks, grass tufts and wildflowers.
export function buildNature(scene) {
  const rand = mulberry(20261224);
  const group = new THREE.Group();
  group.name = 'forests-and-meadows';
  const spots = [];
  let guard = 0;
  while (spots.length < 2400 && guard++ < 30000) {
    const x = (rand() * 2 - 1) * 440, z = (rand() * 2 - 1) * 440;
    const h = heightAt(x, z);
    if (h < WATER_LEVEL + 0.8 || h > 44) continue;
    if (LANDMARKS.some((lm) => Math.hypot(x - lm.x, z - lm.z) < lm.padR * 0.62)) continue;
    if (Math.abs(x - riverX(z)) < 15) continue;
    spots.push({ x, z, h, r: rand() });
  }
  const dummy = new THREE.Object3D();
  const pineSpots = spots.filter((s) => s.z < -90 || s.x < -190 || s.r < 0.32).slice(0, 620);
  const roundSpots = spots.filter((s) => !pineSpots.includes(s)).slice(0, 330);

  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.5, 3.2, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 1 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineSpots.length + roundSpots.length);
  const pineGeo = new THREE.ConeGeometry(2.6, 8.5, 8);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
  const pines = new THREE.InstancedMesh(pineGeo, pineMat, pineSpots.length);
  const canopyGeo = new THREE.IcosahedronGeometry(3.1, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, roundSpots.length);
  const color = new THREE.Color();
  pineSpots.forEach((s, i) => {
    const scale = 0.8 + s.r * 0.9;
    dummy.position.set(s.x, s.h + 1.6 * scale, s.z); dummy.scale.setScalar(scale); dummy.rotation.set(0, s.r * 6.28, 0);
    dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.y = s.h + (3.2 + 4.2) * scale; dummy.updateMatrix(); pines.setMatrixAt(i, dummy.matrix);
    pines.setColorAt(i, color.setHSL(0.36 + s.r * 0.05, 0.45, 0.26 + s.r * 0.1));
  });
  roundSpots.forEach((s, i) => {
    const scale = 0.75 + s.r * 0.85;
    dummy.position.set(s.x, s.h + 1.6 * scale, s.z); dummy.scale.setScalar(scale); dummy.rotation.set(0, s.r * 6.28, 0);
    dummy.updateMatrix(); trunks.setMatrixAt(pineSpots.length + i, dummy.matrix);
    dummy.position.y = s.h + 5.6 * scale; dummy.scale.set(scale, scale * 0.86, scale); dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);
    canopies.setColorAt(i, color.setHSL(0.29 + s.r * 0.09, 0.5, 0.3 + s.r * 0.13));
  });
  for (const m of [trunks, pines, canopies]) { m.castShadow = true; m.receiveShadow = true; group.add(m); }

  const rockSpots = spots.slice(0, 260);
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.15, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a877e, roughness: 1, flatShading: true }),
    rockSpots.length,
  );
  rockSpots.forEach((s, i) => {
    dummy.position.set(s.x + 3, s.h + 0.3, s.z - 2);
    dummy.scale.set(0.5 + s.r * 1.6, 0.4 + s.r, 0.5 + s.r * 1.3);
    dummy.rotation.set(s.r * 3, s.r * 6, s.r * 2);
    dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
  });
  rocks.receiveShadow = true; group.add(rocks);

  // Grass tufts and wildflowers as instanced crossed blades / dots of colour.
  const grass = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.55, 1.25, 5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
    1500,
  );
  let gi = 0;
  for (const s of spots) {
    if (gi >= 1500) break;
    dummy.position.set(s.x + (s.r - 0.5) * 14, heightAt(s.x, s.z) + 0.55, s.z + (s.r - 0.5) * 14);
    dummy.scale.setScalar(0.7 + s.r); dummy.rotation.set(0, s.r * 6.28, 0);
    dummy.updateMatrix(); grass.setMatrixAt(gi++, dummy.matrix);
    grass.setColorAt(gi - 1, color.setHSL(0.3 + s.r * 0.06, 0.55, 0.3 + s.r * 0.14));
  }
  grass.count = gi; group.add(grass);

  const flowerGeo = new THREE.SphereGeometry(0.22, 6, 5);
  const flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), 420);
  const petal = [0xffd166, 0xff8fab, 0xffffff, 0xc39bff, 0xff9d5c];
  for (let i = 0; i < 420 && i < spots.length; i++) {
    const s = spots[(i * 5) % spots.length];
    const x = s.x + Math.sin(i * 12.9) * 9, z = s.z + Math.cos(i * 7.7) * 9;
    dummy.position.set(x, heightAt(x, z) + 0.65, z);
    dummy.scale.setScalar(0.8 + (i % 5) * 0.16); dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix(); flowers.setMatrixAt(i, dummy.matrix);
    flowers.setColorAt(i, color.set(petal[i % petal.length]));
  }
  group.add(flowers);
  scene.add(group);
  return group;
}

// Drifting low-poly clouds that throw soft moving shapes over the valley.
export function buildClouds(scene) {
  const rand = mulberry(777);
  const group = new THREE.Group();
  group.name = 'drifting-clouds';
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 26; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 4);
    for (let j = 0; j < puffs; j++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + rand() * 9, 1), mat);
      puff.position.set(j * 9 - puffs * 4.5, rand() * 3, (rand() - 0.5) * 10);
      puff.scale.y = 0.45;
      cloud.add(puff);
    }
    cloud.position.set((rand() * 2 - 1) * 460, 105 + rand() * 45, (rand() * 2 - 1) * 460);
    cloud.userData.speed = 1.1 + rand() * 1.6;
    group.add(cloud);
  }
  scene.add(group);
  return {
    group,
    update(dt) {
      for (const cloud of group.children) {
        cloud.position.x += cloud.userData.speed * dt;
        if (cloud.position.x > 520) cloud.position.x = -520;
      }
    },
  };
}
