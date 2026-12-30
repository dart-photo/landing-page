import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createStage, calm } from './stage';

export type Side = 'tomato' | 'brick';
const W = 4.6, D = 2.5, WALL = 0.95; // lòng thùng gỗ
const R = 0.58;

function tomatoModel() {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(R, 48, 32), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const top = Math.max(0, v.y / R), ring = Math.hypot(v.x, v.z) / R;
    const lobe = 1 + 0.045 * Math.cos(Math.atan2(v.z, v.x) * 5) * ring;
    const dip = 0.2 * R * Math.exp(-((ring / 0.36) ** 2)) * top;
    p.setXYZ(i, v.x * lobe * 1.06, v.y * 0.88 - dip, v.z * lobe * 1.06);
  }
  geo.computeVertexNormals();
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xd92a1c, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4c8a2b, roughness: 0.7, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(geo, skin));
  const leaf = new THREE.PlaneGeometry(0.17, 0.44, 2, 6); leaf.translate(0, 0.22, 0);
  const lp = leaf.attributes.position;
  for (let i = 0; i < lp.count; i++) { const y = lp.getY(i) / 0.44; lp.setXYZ(i, lp.getX(i) * Math.sin(Math.min(1, y * 1.1 + 0.18) * Math.PI) * 1.2, lp.getY(i), 0.1 * Math.sin(y * Math.PI) - y * y * 0.16 + Math.abs(lp.getX(i)) * 0.4); }
  leaf.computeVertexNormals(); leaf.rotateX(-Math.PI / 2 + Math.PI);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(leaf, leafMat); m.rotation.order = 'YXZ'; m.rotation.set(Math.PI, (i / 5) * Math.PI * 2, 0); m.position.y = R * 0.74; g.add(m); }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.26, 10), leafMat); stem.position.y = R * 0.86; stem.rotation.z = 0.25; g.add(stem);
  return g;
}

function brickModel() {
  const w = 1.4, h = 0.7, r = 0.06, s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  for (const x of [-0.42, 0, 0.42]) s.holes.push(new THREE.Path().absarc(x, 0, 0.12, 0, Math.PI * 2, true));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 20 });
  geo.translate(0, 0, -0.2); geo.rotateX(-Math.PI / 2);
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xc4502a, roughness: 0.92 })));
  return g;
}

function crate() {
  const g = new THREE.Group(), wood = [0xd9a565, 0xc98f4e, 0xe0b078].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  let n = 0;
  const plank = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.03), wood[n++ % 3]); m.position.set(x, y, z); g.add(m); };
  for (let i = 0; i < 5; i++) plank(W + 0.2, 0.1, 0.46, 0, -0.06, -D / 2 + 0.25 + i * 0.5);
  for (const y of [0.24, 0.7]) { for (const z of [-1, 1]) plank(W + 0.34, 0.36, 0.1, 0, y, z * (D / 2 + 0.06)); for (const x of [-1, 1]) plank(0.1, 0.36, D + 0.1, x * (W / 2 + 0.06), y, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) plank(0.16, 1, 0.16, x * (W / 2 - 0.04), 0.44, z * (D / 2 - 0.04));
  return g;
}

export function createRateScene(canvas: HTMLCanvasElement) {
  const st = createStage(canvas, { fov: 28, shadows: true, onSize, onFrame, onTheme: (d) => { hemi.intensity = d ? 0.5 : 1.1; ground.opacity = d ? 0.45 : 0.2; } });
  const { scene } = st;
  const pmrem = new THREE.PMREMGenerator(st.renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; pmrem.dispose();
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a5a3a, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(-3.5, 8, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 }); scene.add(sun);
  const ground = new THREE.ShadowMaterial({ opacity: 0.2 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), ground); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.12; floor.receiveShadow = true; scene.add(floor);
  const lit = (o: THREE.Object3D) => { o.traverse((m) => { m.castShadow = m.receiveShadow = true; }); return o; };
  scene.add(lit(crate()));
  const model = { tomato: lit(tomatoModel()), brick: lit(brickModel()) };

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -17, 0) });
  world.allowSleep = true;
  world.defaultContactMaterial.friction = 0.45; world.defaultContactMaterial.restitution = 0.22;
  const wall = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => { const b = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(hx, hy, hz)) }); b.position.set(x, y, z); world.addBody(b); };
  wall(0, -0.5, 0, 6, 0.5, 6);
  for (const s of [-1, 1]) { wall(s * (W / 2 + 0.5), 5, 0, 0.5, 6, 4); wall(0, 5, s * (D / 2 + 0.5), 4, 6, 0.5); }

  type Item = { mesh: THREE.Object3D; body: CANNON.Body; out: number };
  let items: Item[] = [];
  const bits = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.09), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 70);
  bits.frustumCulled = false; bits.visible = false; scene.add(bits);
  const vel = Array.from({ length: 70 }, () => new THREE.Vector3()), pos = vel.map(() => new THREE.Vector3());
  let bitLife = 0;
  const dummy = new THREE.Object3D(), color = new THREE.Color();

  function sync() { for (const i of items) { i.mesh.position.copy(i.body.position as unknown as THREE.Vector3); i.mesh.quaternion.copy(i.body.quaternion as unknown as THREE.Quaternion); } }
  function onFrame(dt: number) {
    world.step(1 / 90, dt, 5);
    sync();
    items = items.filter((i) => {
      if (!i.out) return true;
      i.out -= dt * 4.5; i.mesh.scale.setScalar(Math.max(0.001, i.out)); i.mesh.position.y += (1 - i.out) * 0.8;
      if (i.out > 0) return true;
      scene.remove(i.mesh); return false;
    });
    if (bitLife > 0) {
      bitLife -= dt;
      pos.forEach((p, i) => { vel[i].y -= 9 * dt; p.addScaledVector(vel[i], dt); dummy.position.copy(p); dummy.rotation.set(p.x * 6, p.y * 5, i); dummy.scale.setScalar(Math.min(1, bitLife * 1.6)); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix); });
      bits.instanceMatrix.needsUpdate = true; bits.visible = bitLife > 0;
    }
    return bitLife > 0 || items.some((i) => i.out || i.body.sleepState !== CANNON.Body.SLEEPING);
  }
  function onSize(w: number, h: number) {
    const f = Math.tan(THREE.MathUtils.degToRad(14)), dist = Math.max(3.1 / f / (w / h), 3.1 / f);
    st.camera.position.set(0, 0.9 + dist * 0.36, dist * 0.94); st.camera.lookAt(0, 1.75, 0);
  }
  function settle() { for (let i = 0; i < 260; i++) world.step(1 / 90); sync(); st.draw(); }

  st.start();
  return {
    drop(side: Side) {
      const t = side === 'tomato';
      const body = new CANNON.Body({ mass: t ? 1 : 2.2, shape: t ? new CANNON.Sphere(R) : new CANNON.Box(new CANNON.Vec3(0.73, 0.23, 0.38)), angularDamping: 0.35, linearDamping: 0.05, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.4 });
      const x = (Math.random() - 0.5) * (W - 1.9);
      body.position.set(x, 4.6 + (calm.matches ? 0 : Math.random() * 0.4), (Math.random() - 0.5) * 0.8);
      body.velocity.set(-x * 0.5, -5, 0);
      body.angularVelocity.set((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 7);
      if (!t) body.quaternion.setFromEuler(Math.random() * 0.6, Math.random() * 0.8 - 0.4, Math.random() * 0.6);
      world.addBody(body);
      const mesh = model[side].clone(); scene.add(mesh); items.push({ mesh, body, out: 0 });
      if (calm.matches) settle(); else st.wake();
    },
    clear() {
      for (const i of items) { if (!i.out) world.removeBody(i.body); i.out ||= 1; if (calm.matches) scene.remove(i.mesh); }
      if (calm.matches) { items = []; st.draw(); } else st.wake();
    },
    celebrate(side: Side) {
      if (calm.matches) return;
      const tones = side === 'tomato' ? [0x4c8a2b, 0xff5a47, 0xffb03a] : [0xc4502a, 0x8c3a1f, 0xd9b08a];
      pos.forEach((p, i) => { p.set((Math.random() - 0.5) * 3, 1.4, (Math.random() - 0.5) * 1.4); vel[i].set((Math.random() - 0.5) * 5, 3 + Math.random() * 4.5, (Math.random() - 0.3) * 3); bits.setColorAt(i, color.setHex(tones[i % 3])); });
      bits.instanceColor!.needsUpdate = true; bitLife = 1.7; st.wake();
    },
  };
}
