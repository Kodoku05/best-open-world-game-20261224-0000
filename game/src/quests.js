// Tasks of Embervale: light the six route lanterns, run parcels from Amber Market,
// gather the 24 fallen star shards and discover all ten landmarks.
import * as THREE from 'three';
import { heightAt, WATER_LEVEL } from './world.js';

// Shards hide on rooftops of the route, hilltops, the bridge arch and the shore —
// places a curious route-keeper climbs, swims or drives to.
export const SHARD_SPOTS = [
  [0, 20], [-30, -8], [96, -14], [132, -38], [150, -70], [196, -240],
  [214, -292], [-196, -128], [-224, -186], [-84, -282], [-52, -330], [40, -318],
  [292, 44], [336, 168], [362, 232], [-262, 210], [-292, 268], [-238, 150],
  [44, 282], [74, 330], [-120, 120], [60, 150], [-160, -40], [238, 96],
];

export function buildShards(scene) {
  const group = new THREE.Group();
  group.name = 'fallen-star-shards';
  const shards = SHARD_SPOTS.map(([x, z], i) => {
    const y = Math.max(heightAt(x, z), WATER_LEVEL) + 2.6;
    const shard = new THREE.Group();
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffb84d, emissiveIntensity: 1.9, roughness: 0.2, flatShading: true }),
    );
    crystal.scale.y = 1.8;
    crystal.castShadow = true;
    shard.add(crystal);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.09, 7, 22),
      new THREE.MeshBasicMaterial({ color: 0xffd98f, transparent: true, opacity: 0.75 }),
    );
    halo.rotation.x = Math.PI / 2.4;
    shard.add(halo);
    shard.position.set(x, y, z);
    group.add(shard);
    return { group: shard, crystal, halo, x, z, y, taken: false, seed: i * 1.37 };
  });
  scene.add(group);
  return {
    shards,
    update(dt, t) {
      for (const shard of shards) {
        if (shard.taken) continue;
        shard.group.position.y = shard.y + Math.sin(t * 1.9 + shard.seed) * 0.42;
        shard.crystal.rotation.y = t * 1.7 + shard.seed;
        shard.halo.rotation.z = t * 0.9 + shard.seed;
      }
    },
  };
}

// Parcel runs: pick up at Pippa's stall, deliver to a named villager, earn coins and XP.
export const PARCEL_JOBS = [
  { to: 'Old Tam, Miller', x: -186, z: -138, what: 'a sack of amber spice', reward: 24 },
  { to: 'Wick, Lighthouse Keeper', x: 322, z: 208, what: 'lamp oil and salt pork', reward: 42 },
  { to: 'Sergeant Brann', x: 182, z: -248, what: 'banner cloth and boot nails', reward: 38 },
  { to: 'Sister Lume', x: -248, z: 226, what: 'crystal polish and honey', reward: 36 },
  { to: 'Fenn the Fisher', x: 282, z: 62, what: 'new net twine and hooks', reward: 30 },
  { to: 'Mara the Route-Keeper', x: 6, z: 58, what: 'route maps, freshly inked', reward: 18 },
];

export function buildParcelMarker(scene) {
  const group = new THREE.Group();
  group.name = 'parcel-pickup-marker';
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.15, 1.5),
    new THREE.MeshStandardMaterial({ color: 0xd9b878, roughness: 1 }),
  );
  crate.castShadow = true;
  group.add(crate);
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xc23b2e, roughness: 0.9 });
  const ribbonA = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.2, 0.3), ribbonMat);
  const ribbonB = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 1.56), ribbonMat);
  group.add(ribbonA, ribbonB);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7, 1.6, 26, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd98f, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  beam.position.y = 13;
  group.add(beam);
  const x = 84, z = 24;
  const baseY = heightAt(x, z) + 1.5;
  group.position.set(x, baseY, z);
  scene.add(group);
  return {
    group, x, z,
    setVisible(v) { group.visible = v; },
    moveTo(nx, nz) {
      this.x = nx; this.z = nz;
      group.position.set(nx, heightAt(nx, nz) + 1.5, nz);
    },
    update(dt, t) {
      if (!group.visible) return;
      group.position.y = heightAt(this.x, this.z) + 1.5 + Math.sin(t * 2.2) * 0.3;
      group.rotation.y = t * 0.8;
    },
  };
}

// Golden guide motes that stream from the player toward the current objective.
export function buildGuideMotes(scene) {
  const count = 42;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3).fill(-999);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffd98f, size: 1.05, transparent: true, opacity: 0.85, depthWrite: false,
  }));
  points.name = 'objective-guide-motes';
  scene.add(points);
  return {
    update(t, from, to) {
      if (!to) { pos.fill(-999); geo.attributes.position.needsUpdate = true; return; }
      for (let i = 0; i < count; i++) {
        const f = ((i / count) + (t * 0.045) % 1) % 1;
        const reach = Math.min(1, f * 1.6);
        const x = from.x + (to.x - from.x) * reach * 0.32;
        const z = from.z + (to.z - from.z) * reach * 0.32;
        pos[i * 3] = x + Math.sin(t * 3 + i * 1.7) * 0.8;
        pos[i * 3 + 1] = Math.max(heightAt(x, z), WATER_LEVEL) + 2.2 + Math.sin(f * Math.PI) * 3.2;
        pos[i * 3 + 2] = z + Math.cos(t * 2.6 + i * 1.3) * 0.8;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

export const DISCOVERY_LINES = {
  village: 'Lantern Village — where every road begins',
  market: 'Amber Market — parcels, spice and gossip',
  windmill: 'Windmill Hill — it grinds the valley grain',
  grove: 'Whispering Pines — old trees, older stories',
  castle: 'Ember Castle — banners over the north road',
  bridge: 'Stonebridge — the only dry crossing east',
  dock: 'Gull Dock — boats, nets and salt air',
  lighthouse: 'Gull Lighthouse — its beam finds lost ships',
  shrine: 'Sky Shrine — standing stones above the lake',
  ruins: 'Sunken Ruins — a hall the river remembers',
};
