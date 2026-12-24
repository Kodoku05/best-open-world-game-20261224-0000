// The built places of Embervale: Lantern Village, Amber Market, Windmill Hill,
// Ember Castle, Stonebridge, Gull Dock and Lighthouse, Sky Shrine, Sunken Ruins —
// plus the six route-lantern beacons the main quest asks you to light.
import * as THREE from 'three';
import { LANDMARKS, landmarkById, heightAt, mulberry, WATER_LEVEL } from './world.js';

const MAT = {
  plaster: new THREE.MeshStandardMaterial({ color: 0xf2e3c2, roughness: 0.95 }),
  plasterPink: new THREE.MeshStandardMaterial({ color: 0xf0cfae, roughness: 0.95 }),
  plasterBlue: new THREE.MeshStandardMaterial({ color: 0xc9d8e2, roughness: 0.95 }),
  timber: new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 1 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x4c3421, roughness: 1 }),
  roofRed: new THREE.MeshStandardMaterial({ color: 0xb4503c, roughness: 0.9, flatShading: true }),
  roofTeal: new THREE.MeshStandardMaterial({ color: 0x2f7d7a, roughness: 0.9, flatShading: true }),
  roofGold: new THREE.MeshStandardMaterial({ color: 0xd99a3d, roughness: 0.9, flatShading: true }),
  stone: new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 1, flatShading: true }),
  stoneDark: new THREE.MeshStandardMaterial({ color: 0x74706a, roughness: 1, flatShading: true }),
  white: new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.85 }),
  red: new THREE.MeshStandardMaterial({ color: 0xc23b2e, roughness: 0.85 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xe8b84b, roughness: 0.45, metalness: 0.55 }),
  windowGlow: new THREE.MeshStandardMaterial({ color: 0xffc978, emissive: 0xff9d3c, emissiveIntensity: 1.5 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 1, flatShading: true }),
};
function box(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cone(r, h, mat, x = 0, y = 0, z = 0, seg = 8) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function prismRoof(w, h, d, mat) {
  // Triangular prism: a house roof with two slopes and gable ends.
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function buildHouse(w, h, d, wallMat, roofMat) {
  const house = new THREE.Group();
  house.add(box(w, h, d, wallMat, 0, h / 2, 0));
  const roof = prismRoof(w * 1.18, h * 0.62, d * 1.14, roofMat);
  roof.position.y = h;
  house.add(roof);
  house.add(box(1.15, 2.15, 0.16, MAT.darkWood, 0, 1.08, d / 2 + 0.06));
  house.add(box(0.12, 0.12, 0.12, MAT.gold, 0.38, 1.05, d / 2 + 0.16));
  for (const sx of [-1, 1]) {
    house.add(box(0.95, 1.05, 0.12, MAT.windowGlow, sx * w * 0.29, h * 0.58, d / 2 + 0.05));
    house.add(box(1.15, 0.14, 0.2, MAT.timber, sx * w * 0.29, h * 0.58 + 0.6, d / 2 + 0.07));
    house.add(box(0.9, 0.95, 0.12, MAT.windowGlow, sx * (w / 2 + 0.05), h * 0.55, 0, Math.PI / 2));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    house.add(box(0.34, h, 0.34, MAT.timber, sx * (w / 2 - 0.1), h / 2, sz * (d / 2 - 0.1)));
  house.add(box(w + 0.1, 0.3, d + 0.1, MAT.timber, 0, h - 0.15, 0));
  const chimney = box(0.8, 1.9, 0.8, MAT.stone, w * 0.28, h + h * 0.5, 0);
  house.add(chimney);
  return house;
}

function lampPost() {
  const g = new THREE.Group();
  g.add(cyl(0.11, 0.16, 3.6, MAT.darkWood, 0, 1.8, 0, 7));
  g.add(box(0.62, 0.78, 0.62, MAT.windowGlow, 0, 3.95, 0));
  g.add(cone(0.62, 0.5, MAT.roofTeal, 0, 4.58, 0, 4));
  return g;
}

function buildVillage(group, colliders) {
  const v = landmarkById('village');
  const rand = mulberry(4242);
  const walls = [MAT.plaster, MAT.plasterPink, MAT.plasterBlue, MAT.plaster];
  const roofs = [MAT.roofRed, MAT.roofTeal, MAT.roofGold, MAT.roofRed];
  const plots = [
    [-30, -22, 0.4], [-14, -34, 0.1], [16, -32, -0.2], [34, -16, -0.6],
    [-38, 8, 1.2], [38, 16, -1.1], [-26, 30, 2.6], [8, 38, 3.0], [30, 34, -2.7], [-6, -46, 0],
  ];
  plots.forEach(([dx, dz, ry], i) => {
    const x = v.x + dx, z = v.z + dz;
    const house = buildHouse(7 + rand() * 3.5, 4.6 + rand() * 2.2, 6.5 + rand() * 3, walls[i % 4], roofs[i % 4]);
    house.position.set(x, heightAt(x, z), z);
    house.rotation.y = ry;
    group.add(house);
    colliders.push({ x, z, r: 6.4 });
  });
  // Village well, notice board, fences, lamp posts and the route-keeper's hall.
  const well = new THREE.Group();
  well.add(cyl(1.7, 1.9, 1.15, MAT.stone, 0, 0.58, 0, 10));
  well.add(cyl(1.35, 1.35, 0.2, new THREE.MeshStandardMaterial({ color: 0x2e7fb8, roughness: 0.2 }), 0, 1.05, 0, 10));
  for (const sx of [-1, 1]) well.add(box(0.24, 3.1, 0.24, MAT.timber, sx * 1.55, 1.55, 0));
  const wellRoof = prismRoof(4.2, 1.5, 3.2, MAT.roofRed); wellRoof.position.y = 3.05; well.add(wellRoof);
  well.position.set(v.x - 8, heightAt(v.x - 8, v.z + 6), v.z + 6);
  group.add(well); colliders.push({ x: v.x - 8, z: v.z + 6, r: 2.4 });
  const hall = buildHouse(15, 8, 11, MAT.plaster, MAT.roofTeal);
  hall.position.set(v.x + 2, heightAt(v.x + 2, v.z - 52), v.z - 52);
  group.add(hall); colliders.push({ x: v.x + 2, z: v.z - 52, r: 10 });
  const board = new THREE.Group();
  board.add(box(3.4, 2.3, 0.22, MAT.timber, 0, 2.1, 0));
  board.add(box(2.9, 1.8, 0.1, MAT.plaster, 0, 2.1, 0.14));
  for (const sx of [-1, 1]) board.add(box(0.26, 3.4, 0.26, MAT.darkWood, sx * 1.5, 1.7, 0));
  const boardRoof = prismRoof(4, 1.1, 1.6, MAT.roofGold); boardRoof.position.y = 3.3; board.add(boardRoof);
  board.position.set(v.x + 11, heightAt(v.x + 11, v.z + 12), v.z + 12);
  board.rotation.y = -0.5;
  group.add(board);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const x = v.x + Math.cos(a) * 24, z = v.z + Math.sin(a) * 24;
    const lamp = lampPost();
    lamp.position.set(x, heightAt(x, z), z);
    group.add(lamp);
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.16) continue; // gaps where the roads leave
    const x = v.x + Math.cos(a) * 52, z = v.z + Math.sin(a) * 52;
    const post = box(0.24, 1.5, 0.24, MAT.timber, x, heightAt(x, z) + 0.75, z);
    const rail = box(6.4, 0.2, 0.16, MAT.timber, x, heightAt(x, z) + 1.12, z, -a);
    group.add(post, rail);
  }
}

function buildMarket(group, colliders) {
  const m = landmarkById('market');
  const awnings = [0xc23b2e, 0x2f7d7a, 0xd99a3d, 0x7a4fa3, 0x3f7d3a, 0xe06a9a];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const x = m.x + Math.cos(a) * 17, z = m.z + Math.sin(a) * 17;
    const stall = new THREE.Group();
    stall.add(box(5.4, 1.15, 3, MAT.timber, 0, 0.85, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      stall.add(box(0.22, 3.5, 0.22, MAT.darkWood, sx * 2.55, 1.75, sz * 1.4));
    const awning = prismRoof(6.4, 1.7, 4.2, new THREE.MeshStandardMaterial({ color: awnings[i], roughness: 0.9, flatShading: true }));
    awning.position.y = 3.45;
    stall.add(awning);
    for (let j = 0; j < 7; j++) {
      const goods = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 7, 6),
        new THREE.MeshStandardMaterial({ color: [0xe8862e, 0xc23b2e, 0x7ab648, 0xe8b84b][j % 4], roughness: 0.8 }),
      );
      goods.position.set(-2 + j * 0.68, 1.72, (j % 2 ? 0.55 : -0.55));
      goods.castShadow = true;
      stall.add(goods);
    }
    stall.add(box(1.15, 1.15, 1.15, MAT.timber, 3.4, 0.58, 1.4, 0.4));
    stall.add(cyl(0.62, 0.72, 1.25, MAT.darkWood, -3.4, 0.63, 1.2, 9));
    stall.position.set(x, heightAt(x, z), z);
    stall.rotation.y = -a + Math.PI / 2;
    group.add(stall);
    colliders.push({ x, z, r: 4.4 });
  }
  // Bunting poles with coloured pennants over the market square.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = m.x + Math.cos(a) * 26, z = m.z + Math.sin(a) * 26;
    group.add(cyl(0.13, 0.18, 7.5, MAT.darkWood, x, heightAt(x, z) + 3.75, z, 7));
    for (let j = 0; j < 4; j++) {
      const flag = cone(0.55, 1.5, new THREE.MeshStandardMaterial({ color: awnings[(i + j) % 6], roughness: 0.9, flatShading: true }),
        x + Math.cos(a + 0.4) * (2 + j * 2.4), heightAt(x, z) + 7.1 - j * 0.28, z + Math.sin(a + 0.4) * (2 + j * 2.4), 4);
      flag.rotation.z = Math.PI;
      group.add(flag);
    }
  }
}

function buildWindmill(group, colliders, animated) {
  const w = landmarkById('windmill');
  const y = heightAt(w.x, w.z);
  const mill = new THREE.Group();
  mill.add(cyl(4.6, 6.4, 17, MAT.plaster, 0, 8.5, 0, 12));
  mill.add(cone(6.2, 5.6, MAT.roofRed, 0, 19.8, 0, 12));
  mill.add(box(1.7, 3.1, 0.24, MAT.darkWood, 0, 1.55, 6.1));
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.6;
    mill.add(box(1.05, 1.35, 0.16, MAT.windowGlow, Math.sin(a) * 5.35, 6 + i * 3.1, Math.cos(a) * 5.35, a));
  }
  const sails = new THREE.Group();
  sails.position.set(0, 15.6, 5.4);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.add(box(0.34, 12.5, 0.2, MAT.timber, 0, 6.25, 0));
    blade.add(box(2.5, 9.6, 0.12, MAT.white, 1.35, 6.9, -0.12));
    for (let j = 0; j < 4; j++) blade.add(box(2.5, 0.24, 0.16, MAT.timber, 1.35, 3.1 + j * 2.5, 0));
    blade.rotation.z = i * Math.PI / 2;
    sails.add(blade);
  }
  sails.add(cyl(0.85, 0.85, 1.4, MAT.darkWood, 0, 0, 0.4, 10)).children;
  sails.children[sails.children.length - 1].rotation.x = Math.PI / 2;
  mill.add(sails);
  mill.position.set(w.x, y, w.z);
  mill.rotation.y = 0.7;
  group.add(mill);
  colliders.push({ x: w.x, z: w.z, r: 7.4 });
  animated.push((dt) => { sails.rotation.z += dt * 0.42; });
  // Wheat field: golden instanced stalks in rows below the mill.
  const rand = mulberry(99);
  const wheat = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.34, 1.9, 5),
    new THREE.MeshStandardMaterial({ color: 0xe3b84e, roughness: 1, flatShading: true }),
    700,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 700; i++) {
    const x = w.x + 34 + (rand() - 0.5) * 86, z = w.z + 46 + (rand() - 0.5) * 64;
    dummy.position.set(x, heightAt(x, z) + 0.9, z);
    dummy.scale.setScalar(0.8 + rand() * 0.6);
    dummy.rotation.set((rand() - 0.5) * 0.24, rand() * 3, (rand() - 0.5) * 0.24);
    dummy.updateMatrix();
    wheat.setMatrixAt(i, dummy.matrix);
  }
  group.add(wheat);
}

function buildCastle(group, colliders, animated) {
  const c = landmarkById('castle');
  const y = heightAt(c.x, c.z);
  const castle = new THREE.Group();
  const keep = box(21, 24, 17, MAT.stone, 0, 12, 0);
  castle.add(keep);
  castle.add(box(23, 2.2, 19, MAT.stoneDark, 0, 24.6, 0));
  for (let i = 0; i < 9; i++) {
    castle.add(box(1.7, 2.4, 1.2, MAT.stoneDark, -10 + i * 2.5, 26.8, 8.9));
    castle.add(box(1.7, 2.4, 1.2, MAT.stoneDark, -10 + i * 2.5, 26.8, -8.9));
  }
  const flags = [];
  for (const [dx, dz, tall] of [[-15, -11, 34], [15, -11, 30], [-15, 11, 30], [15, 11, 36]]) {
    castle.add(cyl(4.4, 5.2, tall, MAT.stone, dx, tall / 2, dz, 12));
    castle.add(cone(5.9, 7.5, MAT.roofTeal, dx, tall + 3.7, dz, 12));
    castle.add(cyl(0.12, 0.12, 5.5, MAT.darkWood, dx, tall + 9.4, dz, 6));
    const flag = box(3.6, 1.5, 0.12, MAT.red, dx + 1.85, tall + 11.1, dz);
    castle.add(flag); flags.push(flag);
    colliders.push({ x: c.x + dx, z: c.z + dz, r: 5.8 });
  }
  for (const [w, d, dx, dz] of [[36, 3.4, 0, -12.5], [36, 3.4, 0, 12.5], [3.4, 22, -16.5, 0], [3.4, 22, 16.5, 0]])
    castle.add(box(w, 11, d, MAT.stoneDark, dx, 5.5, dz));
  castle.add(box(5.2, 8.5, 1, MAT.darkWood, 0, 4.25, 12.6));
  castle.add(box(6.4, 1.4, 1.4, MAT.gold, 0, 9.4, 12.6));
  for (let i = 0; i < 7; i++) {
    castle.add(box(1.25, 2.1, 0.2, MAT.windowGlow, -8.4 + i * 2.8, 15.5, 8.62));
    castle.add(box(1.25, 2.1, 0.2, MAT.windowGlow, -8.4 + i * 2.8, 8.5, 8.62));
  }
  for (const sx of [-1, 1]) {
    const banner = box(2.5, 8.5, 0.16, MAT.red, sx * 6.2, 13.5, 8.75);
    castle.add(banner); flags.push(banner);
    castle.add(box(1.1, 1.1, 0.2, MAT.gold, sx * 6.2, 16.2, 8.8, Math.PI / 4));
  }
  castle.position.set(c.x, y, c.z);
  castle.rotation.y = -0.32;
  group.add(castle);
  colliders.push({ x: c.x, z: c.z, r: 15 });
  animated.push((dt, t) => { flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 2.2 + i * 1.7) * 0.24; }); });
}

function buildBridgeAndDock(group, colliders, animated) {
  const b = landmarkById('bridge');
  const bridge = new THREE.Group();
  // Arched stone deck across the river, parapets and lamp posts.
  for (let i = 0; i < 13; i++) {
    const t = i / 12, x = (t - 0.5) * 56;
    const archY = 6.4 + Math.sin(t * Math.PI) * 3.4;
    const slab = box(5.2, 1.15, 9, MAT.stone, x, archY, 0);
    slab.rotation.z = Math.cos(t * Math.PI) * 0.19;
    bridge.add(slab);
    for (const sz of [-1, 1]) {
      const rail = box(5.2, 1.05, 0.75, MAT.stoneDark, x, archY + 1.05, sz * 4.15);
      rail.rotation.z = slab.rotation.z;
      bridge.add(rail);
    }
  }
  for (const dx of [-19, 0, 19]) bridge.add(cyl(2.6, 3.4, 9.5, MAT.stoneDark, dx, 1.6, 0, 10));
  for (const dx of [-22, 22]) for (const sz of [-1, 1]) {
    const lamp = lampPost();
    lamp.position.set(dx, 7.6, sz * 3.7);
    bridge.add(lamp);
  }
  bridge.position.set(b.x, 0, b.z);
  bridge.rotation.y = 0.16;
  group.add(bridge);

  const d = landmarkById('dock');
  const dock = new THREE.Group();
  for (let i = 0; i < 12; i++) dock.add(box(3.4, 0.42, 15, MAT.timber, i * 3.55, WATER_LEVEL + 1.15, 0));
  for (let i = 0; i < 6; i++) for (const sz of [-1, 1])
    dock.add(cyl(0.34, 0.4, 4.6, MAT.darkWood, i * 7.1, WATER_LEVEL - 0.6, sz * 6.4, 8));
  dock.position.set(d.x + 8, 0, d.z);
  dock.rotation.y = -0.35;
  group.add(dock);
  const boats = [];
  for (const [bx, bz, ry, hullColor] of [[d.x + 34, d.z - 16, 0.5, 0xc23b2e], [d.x + 46, d.z + 14, -0.8, 0x2f7d7a], [d.x + 24, d.z + 30, 1.9, 0xd99a3d]]) {
    const boat = new THREE.Group();
    const hull = box(7.5, 1.7, 3.1, new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.85 }), 0, 0.85, 0);
    boat.add(hull);
    boat.add(cone(1.62, 3.4, hull.material, 5.2, 0.85, 0, 4)).children;
    boat.children[boat.children.length - 1].rotation.z = -Math.PI / 2;
    boat.children[boat.children.length - 1].scale.z = 0.95;
    boat.add(cyl(0.16, 0.2, 8.5, MAT.darkWood, -0.4, 5.4, 0, 7));
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0); sailShape.lineTo(0, 6.8); sailShape.lineTo(4.6, 0.7); sailShape.closePath();
    const sail = new THREE.Mesh(
      new THREE.ExtrudeGeometry(sailShape, { depth: 0.09, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color: 0xf7f0dc, roughness: 0.95, side: THREE.DoubleSide }),
    );
    sail.position.set(-0.25, 2.1, 0);
    sail.castShadow = true;
    boat.add(sail);
    boat.position.set(bx, WATER_LEVEL + 0.15, bz);
    boat.rotation.y = ry;
    group.add(boat);
    boats.push(boat);
  }
  animated.push((dt, t) => {
    boats.forEach((boat, i) => {
      boat.position.y = WATER_LEVEL + 0.15 + Math.sin(t * 1.15 + i * 2.1) * 0.22;
      boat.rotation.z = Math.sin(t * 0.9 + i) * 0.045;
    });
  });
  // Fisher hut and crates at the dock head.
  const hut = buildHouse(7.5, 4.4, 6, MAT.plasterBlue, MAT.roofGold);
  hut.position.set(d.x - 14, heightAt(d.x - 14, d.z - 8), d.z - 8);
  hut.rotation.y = 0.9;
  group.add(hut); colliders.push({ x: d.x - 14, z: d.z - 8, r: 5.6 });
}

function buildLighthouse(group, colliders, animated) {
  const l = landmarkById('lighthouse');
  const y = heightAt(l.x, l.z);
  const tower = new THREE.Group();
  for (let i = 0; i < 5; i++)
    tower.add(cyl(3.9 - i * 0.32, 4.25 - i * 0.32, 5.4, i % 2 ? MAT.red : MAT.white, 0, 2.7 + i * 5.4, 0, 14));
  tower.add(cyl(4.5, 4.5, 0.8, MAT.stoneDark, 0, 27.4, 0, 14));
  const lampRoom = cyl(2.5, 2.5, 3.6, MAT.windowGlow, 0, 29.6, 0, 10);
  tower.add(lampRoom);
  tower.add(cone(3.6, 3.4, MAT.roofTeal, 0, 33.1, 0, 10));
  tower.add(box(1.7, 3.2, 0.26, MAT.darkWood, 0, 1.6, 4.35));
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beams = new THREE.Group();
  beams.position.y = 29.6;
  for (const dir of [0, Math.PI]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 95, 18, 1, true), beamMat);
    beam.position.set(Math.cos(dir) * 47.5, -2.5, Math.sin(dir) * 47.5);
    beam.rotation.z = Math.PI / 2 + 0.05;
    beam.rotation.y = -dir;
    beams.add(beam);
  }
  tower.add(beams);
  tower.position.set(l.x, y, l.z);
  group.add(tower);
  colliders.push({ x: l.x, z: l.z, r: 5.6 });
  animated.push((dt, t, nightAmount) => {
    beams.rotation.y = t * 0.34;
    beamMat.opacity = 0.012 + nightAmount * 0.21;
    lampRoom.material.emissiveIntensity = 1 + nightAmount * 2.4;
  });
  const cottage = buildHouse(8, 4.8, 6.5, MAT.white, MAT.red);
  cottage.position.set(l.x - 16, heightAt(l.x - 16, l.z + 10), l.z + 10);
  cottage.rotation.y = -0.7;
  group.add(cottage); colliders.push({ x: l.x - 16, z: l.z + 10, r: 6 });
}

function buildShrineAndRuins(group, colliders, animated) {
  const s = landmarkById('shrine');
  const y = heightAt(s.x, s.z);
  const shrine = new THREE.Group();
  shrine.add(cyl(13, 14.5, 1.1, MAT.stone, 0, 0.55, 0, 22));
  shrine.add(cyl(8.5, 9.6, 1.1, MAT.stoneDark, 0, 1.55, 0, 22));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const tall = 6.5 + (i % 3) * 1.8;
    const stone = box(2.1, tall, 1.5, MAT.stone, Math.cos(a) * 11, tall / 2 + 0.8, Math.sin(a) * 11, -a);
    stone.rotation.z = Math.sin(i * 4.1) * 0.045;
    shrine.add(stone);
    if (i % 3 === 0) {
      const a2 = ((i + 1) / 9) * Math.PI * 2;
      const lintel = box(7.6, 1.5, 1.7, MAT.stoneDark,
        Math.cos(a + 0.349) * 11, tall + 1.6, Math.sin(a + 0.349) * 11, -(a + 0.349) + Math.PI / 2);
      shrine.add(lintel);
      void a2;
    }
  }
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.5, 0),
    new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x3fa8d8, emissiveIntensity: 1.15, roughness: 0.15, flatShading: true }),
  );
  crystal.position.y = 6.4;
  crystal.scale.y = 1.9;
  shrine.add(crystal);
  const crystalLight = new THREE.PointLight(0x7fd4ff, 260, 62, 1.8);
  crystalLight.position.y = 7;
  shrine.add(crystalLight);
  shrine.position.set(s.x, y, s.z);
  group.add(shrine);
  colliders.push({ x: s.x, z: s.z, r: 4.5 });
  animated.push((dt, t) => {
    crystal.rotation.y = t * 0.55;
    crystal.position.y = 6.4 + Math.sin(t * 1.3) * 0.45;
  });

  const r = landmarkById('ruins');
  const ry = heightAt(r.x, r.z);
  const ruins = new THREE.Group();
  const rand = mulberry(31337);
  for (let i = 0; i < 8; i++) {
    const dx = -21 + i * 6;
    for (const dz of [-11, 11]) {
      const tall = 4 + rand() * 9;
      ruins.add(cyl(1.45, 1.7, tall, MAT.stone, dx, tall / 2, dz, 10));
      ruins.add(box(3.6, 1, 3.6, MAT.stoneDark, dx, tall + 0.5, dz));
      colliders.push({ x: r.x + dx, z: r.z + dz, r: 2.3 });
    }
  }
  ruins.add(box(48, 1.5, 3.4, MAT.stoneDark, 0, 13.6, -11));
  ruins.add(box(30, 1.5, 3.4, MAT.stoneDark, -9, 12.4, 11));
  ruins.add(box(40, 1.1, 26, MAT.stone, 0, 0.55, 0));
  for (let i = 0; i < 12; i++) {
    const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + rand() * 1.5, 0), MAT.stoneDark);
    rubble.position.set((rand() - 0.5) * 44, 0.8, (rand() - 0.5) * 22);
    rubble.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    rubble.castShadow = true; rubble.receiveShadow = true;
    ruins.add(rubble);
    const vine = cone(1.5 + rand(), 3.5 + rand() * 3, MAT.leaf, (rand() - 0.5) * 42, 2.2, (rand() < 0.5 ? -11 : 11));
    ruins.add(vine);
  }
  ruins.position.set(r.x, ry, r.z);
  ruins.rotation.y = 0.42;
  group.add(ruins);

  // Signposts where the roads part: a post, two arms, a carved arrow board.
  for (const [sx, sz, ry2] of [[18, 30, 0.8], [112, -14, -0.5], [-70, -40, 2.4], [214, 8, 1.2], [-120, 130, -2.2]]) {
    const sign = new THREE.Group();
    sign.add(cyl(0.16, 0.22, 4.4, MAT.darkWood, 0, 2.2, 0, 7));
    sign.add(box(3.6, 0.85, 0.16, MAT.timber, 0.9, 3.8, 0));
    sign.add(box(3.2, 0.85, 0.16, MAT.timber, -0.8, 2.85, 0));
    sign.add(cone(0.55, 1.1, MAT.roofGold, 0, 4.85, 0, 4));
    sign.position.set(sx, heightAt(sx, sz), sz);
    sign.rotation.y = ry2;
    group.add(sign);
  }
}

// One route-lantern beacon: stone pillar, iron cage, flame, light and sky beam.
function buildBeacon(lm) {
  const x = lm.x + 13, z = lm.z + 9;
  const y = heightAt(x, z);
  const g = new THREE.Group();
  g.add(cyl(2.3, 3.1, 1.2, MAT.stoneDark, 0, 0.6, 0, 10));
  g.add(cyl(1.05, 1.55, 6.4, MAT.stone, 0, 4.2, 0, 9));
  g.add(box(2.5, 0.55, 2.5, MAT.stoneDark, 0, 7.6, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    g.add(box(0.22, 2.7, 0.22, MAT.darkWood, sx * 1.02, 9.2, sz * 1.02));
  g.add(cone(2.15, 1.7, MAT.roofTeal, 0, 11.4, 0, 4));
  g.add(cone(0.42, 1.15, MAT.gold, 0, 12.8, 0, 6));
  const flameMat = new THREE.MeshStandardMaterial({ color: 0x8a97a8, emissive: 0x223044, emissiveIntensity: 0.4, roughness: 0.3, flatShading: true });
  const flame = new THREE.Mesh(new THREE.OctahedronGeometry(1.12, 0), flameMat);
  flame.position.y = 9.25;
  flame.scale.y = 1.65;
  g.add(flame);
  const light = new THREE.PointLight(0xffb84d, 0, 74, 1.7);
  light.position.y = 9.4;
  g.add(light);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd98f, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 3.4, 150, 14, 1, true), beamMat);
  beam.position.y = 84;
  g.add(beam);
  g.position.set(x, y, z);
  return { id: lm.id, name: lm.name, x, z, y, group: g, flame, flameMat, light, beam, beamMat, lit: false };
}

export function buildLandmarks(scene) {
  const group = new THREE.Group();
  group.name = 'landmarks-of-embervale';
  const colliders = [];
  const animated = [];
  buildVillage(group, colliders);
  buildMarket(group, colliders);
  buildWindmill(group, colliders, animated);
  buildCastle(group, colliders, animated);
  buildBridgeAndDock(group, colliders, animated);
  buildLighthouse(group, colliders, animated);
  buildShrineAndRuins(group, colliders, animated);
  const beacons = new Map();
  for (const lm of LANDMARKS.filter((l) => l.lantern)) {
    const beacon = buildBeacon(lm);
    beacons.set(lm.id, beacon);
    group.add(beacon.group);
    colliders.push({ x: beacon.x, z: beacon.z, r: 3.2 });
  }
  scene.add(group);
  return {
    group, colliders, beacons,
    update(dt, t, nightAmount) {
      for (const fn of animated) fn(dt, t, nightAmount);
      for (const beacon of beacons.values()) {
        const flicker = 0.92 + Math.sin(t * 11 + beacon.x) * 0.08;
        if (beacon.lit) {
          beacon.flameMat.color.set(0xffd98f);
          beacon.flameMat.emissive.set(0xff9d3c);
          beacon.flameMat.emissiveIntensity = 2.6 * flicker;
          beacon.light.visible = true;
          beacon.light.intensity = (340 + nightAmount * 520) * flicker;
          beacon.beamMat.opacity = 0.045 + nightAmount * 0.18;
          beacon.flame.rotation.y = t * 1.8;
          beacon.flame.scale.set(flicker, 1.65 * flicker, flicker);
        } else {
          // An unlit beacon still shows a faint guide-beam so the route reads from afar.
          beacon.beamMat.opacity = 0.028 + Math.sin(t * 1.6 + beacon.z) * 0.014;
          beacon.light.visible = false;
          beacon.light.intensity = 0;
          beacon.flame.rotation.y = t * 0.4;
        }
      }
    },
  };
}
