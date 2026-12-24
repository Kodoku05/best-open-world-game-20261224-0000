// The sun-cart: a brass-and-timber road cart with a striped canopy, spinning wheels,
// a glowing sun-disc motor and dust kicked up behind it. Enter with E, drive with WASD.
import * as THREE from 'three';
import { heightAt, WATER_LEVEL } from './world.js';
import { shortestAngle } from './character.js';

function part(geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function buildSunCart(scene) {
  const root = new THREE.Group();
  root.name = 'the-sun-cart';
  const timber = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.95 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x4c3421, roughness: 1 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe8b84b, roughness: 0.35, metalness: 0.65 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc23b2e, roughness: 0.85, flatShading: true });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf7f0dc, roughness: 0.95, flatShading: true });

  const body = new THREE.Group();
  root.add(body);
  body.add(part(new THREE.BoxGeometry(3.1, 0.5, 5.6), timber, 0, 1.45, 0)); // deck
  for (const sx of [-1, 1]) body.add(part(new THREE.BoxGeometry(0.32, 1.15, 5.6), red, sx * 1.48, 2.15, 0));
  body.add(part(new THREE.BoxGeometry(3.1, 1.15, 0.32), red, 0, 2.15, -2.72));
  body.add(part(new THREE.BoxGeometry(3.1, 0.8, 0.32), red, 0, 1.98, 2.72));
  body.add(part(new THREE.BoxGeometry(2.5, 0.42, 1.15), cream, 0, 2.35, 0.9)); // bench seat
  body.add(part(new THREE.BoxGeometry(2.5, 1.05, 0.3), cream, 0, 2.95, 0.32)); // bench back
  body.add(part(new THREE.BoxGeometry(1.15, 1.15, 1.15), timber, -0.85, 2.3, -1.75)); // cargo crate
  body.add(part(new THREE.CylinderGeometry(0.62, 0.72, 1.3, 10), darkWood, 0.85, 2.35, -1.8)); // barrel
  const parcel = part(new THREE.BoxGeometry(0.95, 0.7, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xd9b878, roughness: 1 }), 0.1, 2.05, -2.1);
  body.add(parcel);
  // Striped canopy on four posts.
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    body.add(part(new THREE.CylinderGeometry(0.13, 0.16, 3.1, 7), darkWood, sx * 1.42, 3.6, sz * 1.55 + 0.55));
  for (let i = 0; i < 6; i++) {
    const stripe = part(new THREE.BoxGeometry(0.68, 0.16, 4.3), i % 2 ? cream : red, -1.7 + i * 0.68, 5.28 + Math.sin((i / 5) * Math.PI) * 0.34, 0.55);
    stripe.rotation.z = Math.cos((i / 5) * Math.PI) * 0.34;
    body.add(stripe);
  }
  // The sun-disc motor at the front, glowing and slowly turning.
  const sunDisc = new THREE.Group();
  sunDisc.position.set(0, 2.5, 3.15);
  sunDisc.add(part(new THREE.CylinderGeometry(1.25, 1.25, 0.34, 18), brass, 0, 0, 0));
  sunDisc.children[0].rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ray = part(new THREE.ConeGeometry(0.3, 1.15, 5), brass, Math.cos(a) * 1.65, Math.sin(a) * 1.65, 0);
    ray.rotation.z = a - Math.PI / 2;
    sunDisc.add(ray);
  }
  const sunCore = part(new THREE.SphereGeometry(0.55, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd98f, emissive: 0xff9d3c, emissiveIntensity: 2.4 }), 0, 0, 0.3);
  sunDisc.add(sunCore);
  body.add(sunDisc);
  const headlamp = new THREE.PointLight(0xffc978, 90, 42, 1.7);
  headlamp.position.set(0, 2.7, 3.8);
  body.add(headlamp);
  // Steering tiller.
  const tiller = part(new THREE.CylinderGeometry(0.11, 0.13, 1.7, 7), darkWood, 0, 2.85, 2.05);
  tiller.rotation.x = 0.7;
  body.add(tiller);
  body.add(part(new THREE.TorusGeometry(0.55, 0.11, 7, 16), brass, 0, 3.42, 1.72)).children;
  body.children[body.children.length - 1].rotation.x = 1.15;

  const wheels = [];
  for (const [sx, sz, r] of [[-1, 1, 1.02], [1, 1, 1.02], [-1, -1, 1.3], [1, -1, 1.3]]) {
    const wheel = new THREE.Group();
    wheel.position.set(sx * 1.78, r, sz * 1.95);
    const tyre = part(new THREE.TorusGeometry(r - 0.16, 0.2, 9, 20), darkWood, 0, 0, 0);
    tyre.rotation.y = Math.PI / 2;
    wheel.add(tyre);
    for (let i = 0; i < 6; i++) {
      const spoke = part(new THREE.BoxGeometry(0.14, (r - 0.18) * 2, 0.14), timber, 0, 0, 0);
      spoke.rotation.x = (i / 6) * Math.PI;
      wheel.add(spoke);
    }
    const hub = part(new THREE.CylinderGeometry(0.34, 0.34, 0.42, 10), brass, 0, 0, 0);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);
    root.add(wheel);
    wheels.push({ wheel, r, front: sz > 0, side: sx });
  }
  // Dust puffs behind the wheels while driving.
  const dustCount = 90;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount * 3).fill(-999);
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xd9c49a, size: 1.5, transparent: true, opacity: 0.5, depthWrite: false,
  }));
  scene.add(dust);
  scene.add(root);

  const cart = {
    root, body, wheels, sunDisc, headlamp,
    x: 16, z: 66, heading: -0.5, speed: 0, steer: 0, dustIndex: 0, dustLife: new Float32Array(dustCount),
    place(x, z, heading) {
      this.x = x; this.z = z; this.heading = heading; this.speed = 0;
      this.sync(0);
    },
    sync(t) {
      const y = heightAt(this.x, this.z);
      root.position.set(this.x, y, this.z);
      root.rotation.y = this.heading;
      // Lean into slopes and corners; bounce gently at speed.
      const ahead = heightAt(this.x + Math.sin(this.heading) * 3, this.z + Math.cos(this.heading) * 3);
      const side = heightAt(this.x + Math.cos(this.heading) * 2, this.z - Math.sin(this.heading) * 2);
      body.rotation.x = THREE.MathUtils.clamp((y - ahead) * 0.09, -0.3, 0.3);
      body.rotation.z = THREE.MathUtils.clamp((side - y) * 0.07, -0.24, 0.24) - this.steer * Math.min(1, Math.abs(this.speed) / 18) * 0.1;
      body.position.y = Math.abs(Math.sin(t * 13)) * 0.05 * Math.min(1, Math.abs(this.speed) / 14);
    },
    drive(dt, input, t) {
      const inWater = heightAt(this.x, this.z) < WATER_LEVEL - 0.5;
      const maxSpeed = inWater ? 4.5 : 24;
      if (input.forward) this.speed += dt * (inWater ? 3.5 : 11);
      else if (input.back) this.speed -= dt * (this.speed > 0.5 ? 20 : 7);
      else this.speed -= this.speed * dt * 0.55;
      this.speed = THREE.MathUtils.clamp(this.speed, -8, maxSpeed);
      const steerTarget = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      this.steer += (steerTarget - this.steer) * Math.min(1, dt * 7);
      if (Math.abs(this.speed) > 0.15)
        this.heading += this.steer * dt * 1.35 * Math.sign(this.speed) * Math.min(1, Math.abs(this.speed) / 7);
      const nx = this.x + Math.sin(this.heading) * this.speed * dt;
      const nz = this.z + Math.cos(this.heading) * this.speed * dt;
      const climb = heightAt(nx, nz) - heightAt(this.x, this.z);
      if (climb < 2.6 && Math.hypot(nx, nz) < 448) { this.x = nx; this.z = nz; }
      else this.speed *= 0.35;
      for (const w of wheels) {
        w.wheel.rotation.x += (this.speed * dt) / w.r;
        if (w.front) w.wheel.rotation.y = this.steer * 0.42;
      }
      sunDisc.rotation.z += dt * (0.6 + Math.abs(this.speed) * 0.22);
      this.sync(t);
      // Dust trail.
      if (Math.abs(this.speed) > 5 && Math.random() < 0.75) {
        const i = this.dustIndex = (this.dustIndex + 1) % dustCount;
        dustPos[i * 3] = this.x - Math.sin(this.heading) * 3.4 + (Math.random() - 0.5) * 2.4;
        dustPos[i * 3 + 1] = heightAt(this.x, this.z) + 0.7;
        dustPos[i * 3 + 2] = this.z - Math.cos(this.heading) * 3.4 + (Math.random() - 0.5) * 2.4;
        this.dustLife[i] = 1;
      }
      for (let i = 0; i < dustCount; i++) {
        if (this.dustLife[i] > 0) {
          this.dustLife[i] -= dt * 0.8;
          dustPos[i * 3 + 1] += dt * 1.6;
          if (this.dustLife[i] <= 0) dustPos[i * 3 + 1] = -999;
        }
      }
      dustGeo.attributes.position.needsUpdate = true;
      return inWater;
    },
    idle(dt, t) {
      sunDisc.rotation.z += dt * 0.6;
      this.sync(t);
    },
    seatPosition() {
      return new THREE.Vector3(
        this.x + Math.sin(this.heading) * 0.9,
        heightAt(this.x, this.z) + 2.15,
        this.z + Math.cos(this.heading) * 0.9,
      );
    },
    exitPosition() {
      const x = this.x + Math.cos(this.heading) * 4.4;
      const z = this.z - Math.sin(this.heading) * 4.4;
      return { x, z };
    },
  };
  cart.place(cart.x, cart.z, cart.heading);
  return cart;
}
export { shortestAngle };
