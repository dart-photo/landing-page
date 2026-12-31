import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createStage, calm } from './stage';

const PX = 100; // 1 đơn vị trong cảnh = 100px tại mặt phẳng của điện thoại
const FOV = 32;

/** Ảnh in vẽ tay bằng canvas: phong cảnh minh hoạ, không phải ảnh khách. */
const scenes: ((c: CanvasRenderingContext2D) => void)[] = [
  (c) => { sky(c, '#ff9a5a', '#ffe0a3'); disc(c, 128, 128, 34, '#fff3c9'); rect(c, 0, 150, '#1f7a8c'); hill(c, 214, 12, 60, '#f0c58a'); for (let i = 0; i < 5; i++) { c.fillStyle = '#ffd99a'; c.fillRect(104 - i * 5, 158 + i * 10, 48 + i * 10, 3); } },
  (c) => { sky(c, '#7cc6d6', '#e6f4e2'); hill(c, 128, 40, 90, '#8fb9a8'); hill(c, 165, 34, 70, '#4f8a6b'); hill(c, 205, 20, 50, '#225c43'); disc(c, 196, 60, 18, '#fff6d8'); },
  (c) => { sky(c, '#152a52', '#e0785f'); [[14, 70], [52, 110], [88, 60], [122, 140], [160, 92], [200, 120]].forEach(([x, h]) => { c.fillStyle = '#0f1f3b'; c.fillRect(x, 232 - h, 32, h); c.fillStyle = '#ffd27a'; for (let y = 242 - h; y < 222; y += 16) for (let k = 5; k < 28; k += 11) if ((x + y + k) % 3) c.fillRect(x + k, y, 5, 7); }); },
  (c) => { sky(c, '#2b1638', '#8a2f3c'); [[50, 70, 26], [124, 110, 34], [200, 64, 24], [84, 172, 18], [186, 164, 22]].forEach(([x, y, r], i) => { c.strokeStyle = '#d99a52'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - r); c.stroke(); c.fillStyle = ['#ffb03a', '#ff6a3d', '#ffd166'][i % 3]; c.beginPath(); c.ellipse(x, y, r, r * 1.15, 0, 0, 7); c.fill(); }); },
  (c) => { sky(c, '#bfe3d0', '#f4f1d8'); for (let i = 0; i < 9; i++) { const x = i * 32, h = 90 + ((i * 53) % 60); c.fillStyle = i % 2 ? '#2f6b4b' : '#4b8f63'; c.beginPath(); c.moveTo(x - 24, 232); c.lineTo(x, 232 - h); c.lineTo(x + 24, 232); c.fill(); } },
  (c) => { sky(c, '#ffd3c4', '#fff1e2'); rect(c, 160, 80, '#6fb7a5'); [0, 1, 2, 3, 4].forEach((i) => { c.save(); c.translate(128, 172); c.rotate((i - 2) * 0.48); c.fillStyle = i % 2 ? '#f27a94' : '#f9a5b7'; c.beginPath(); c.ellipse(0, -46, 20, 52, 0, 0, 7); c.fill(); c.restore(); }); },
];
function sky(c: CanvasRenderingContext2D, a: string, b: string) { const g = c.createLinearGradient(0, 0, 0, 232); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, 256, 232); }
function disc(c: CanvasRenderingContext2D, x: number, y: number, r: number, f: string) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function rect(c: CanvasRenderingContext2D, y: number, h: number, f: string) { c.fillStyle = f; c.fillRect(0, y || 150, 256, h); }
function hill(c: CanvasRenderingContext2D, y: number, amp: number, len: number, f: string) { c.fillStyle = f; c.beginPath(); c.moveTo(0, 232); for (let x = 0; x <= 256; x += 4) c.lineTo(x, y - Math.sin(x / len + y) * amp); c.lineTo(256, 232); c.fill(); }

function printTexture(paint: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = 288; cv.height = 336;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fffdf8'; c.fillRect(0, 0, 288, 336);
  c.save(); c.translate(16, 16); c.beginPath(); c.rect(0, 0, 256, 232); c.clip(); paint(c); c.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Máy chụp lấy liền: thân kem, sọc cam và mint theo màu DartNow. */
function buildCamera() {
  const g = new THREE.Group();
  const mat = (color: number, roughness = 0.45, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.x = rx; g.add(mesh); return mesh;
  };
  const cream = mat(0xfff4df), dark = mat(0x0b2416, 0.5), steel = mat(0xb9c4bd, 0.25, 0.9);
  add(new RoundedBoxGeometry(2.3, 1.15, 1, 5, 0.2), cream, 0, 0.32, 0);
  add(new RoundedBoxGeometry(2.4, 0.72, 1.3, 5, 0.16), dark, 0, -0.52, 0.1);
  add(new THREE.BoxGeometry(1.75, 0.07, 0.04), mat(0x020b06, 0.9), 0, -0.55, 0.74);
  [0xff9900, 0xff5a47, 0x00cc99].forEach((c, i) => add(new THREE.BoxGeometry(0.09, 1.02, 0.02), mat(c), -0.98 + i * 0.1, 0.31, 0.5));
  const lens = (r: number, d: number, m: THREE.Material, z: number) => add(new THREE.CylinderGeometry(r, r, d, 48), m, 0.02, 0.28, z, Math.PI / 2);
  lens(0.52, 0.2, steel, 0.56); lens(0.46, 0.34, dark, 0.64); lens(0.34, 0.36, mat(0x03100a, 0.3), 0.65);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.36, 40, 24, 0, Math.PI * 2, 0, 0.95),
    new THREE.MeshPhysicalMaterial({ color: 0x0d5a4a, roughness: 0.05, metalness: 0.2, clearcoat: 1, iridescence: 0.8 }));
  glass.rotation.x = Math.PI / 2; glass.position.set(0.02, 0.28, 0.62); g.add(glass);
  const flash = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: 0.15, roughness: 0.3 });
  add(new RoundedBoxGeometry(0.46, 0.26, 0.08, 3, 0.05), flash, 0.82, 0.68, 0.5);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 24), mat(0x03100a, 0.2), -0.6, 0.72, 0.5, Math.PI / 2);
  const button = add(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 32), mat(0xff9900, 0.35), 0.7, 0.94, 0);
  const slot = new THREE.Object3D(); slot.position.set(0, -0.6, 0.9); g.add(slot);
  return { g, flash, button, slot };
}

export async function initHero(box: HTMLElement) {
  const canvas = box.querySelector('canvas')!;
  const phone = box.querySelector<HTMLElement>('.stage-phone')!;
  const shoot = box.querySelector<HTMLButtonElement>('[data-shoot]')!;
  const pause = box.querySelector<HTMLButtonElement>('[data-pause]')!;
  const center = new THREE.Vector3();
  let radius = 2.6, size = 1, camBase = new THREE.Vector3(), kick = 0;
  const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 };

  const st = createStage(canvas, { fov: FOV, onSize, onFrame });
  const pmrem = new THREE.PMREMGenerator(st.renderer);
  st.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  st.scene.environmentIntensity = 0.75;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xfff1d6, 1.6); key.position.set(-3, 5, 6); st.scene.add(key);
  const burst = new THREE.PointLight(0xfff0c8, 0, 12); st.scene.add(burst);

  // Mặt nạ vô hình trùng với điện thoại thật, để ảnh bay khuất ra phía sau máy.
  const mask = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ colorWrite: false }));
  mask.renderOrder = -1; st.scene.add(mask);

  const cam = buildCamera(); st.scene.add(cam.g);
  const paper = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.8 });
  const geo = new THREE.BoxGeometry(1, 1.167, 0.02);
  const prints = scenes.map((paint, i) => {
    const front = new THREE.MeshStandardMaterial({ map: printTexture(paint), roughness: 0.55 });
    const m = new THREE.Mesh(geo, [paper, paper, paper, paper, front, paper]);
    st.scene.add(m);
    return { m, t: calm.matches ? 1 : -0.35 - i * 0.16, a: (i / scenes.length) * Math.PI * 2, tilt: ((i * 37) % 10) / 10 - 0.5 };
  });

  const from = new THREE.Vector3(), to = new THREE.Vector3();
  function place(dt: number, time: number) {
    eased.x += (pointer.x - eased.x) * Math.min(1, dt * 4);
    eased.y += (pointer.y - eased.y) * Math.min(1, dt * 4);
    kick = Math.max(0, kick - dt * 3.2);
    cam.g.position.copy(camBase); cam.g.position.y += Math.sin(time * 1.1) * 0.06 + kick * 0.08;
    cam.g.rotation.set(0.12 + eased.y * 0.18 - kick * 0.12, 0.42 + eased.x * 0.3, -0.07);
    cam.button.position.y = 0.94 - kick * 0.07;
    cam.flash.emissiveIntensity = 0.15 + kick ** 2 * 6;
    burst.intensity = kick ** 2 * 40;
    burst.position.copy(cam.g.position).add(from.set(0.8, 0.8, 1.4));
    cam.g.updateMatrixWorld(); cam.slot.getWorldPosition(from);
    for (const p of prints) {
      p.a += dt * 0.16; p.t = Math.min(1, p.t + dt * 0.75);
      const k = p.t <= 0 ? 0 : 1 - (1 - p.t) ** 3, z = Math.sin(p.a);
      to.set(center.x + Math.cos(p.a) * radius, center.y - z * 1.75 + Math.cos(p.a) * 0.55, z * 1.9);
      p.m.visible = p.t > 0;
      p.m.position.lerpVectors(from, to, k);
      p.m.position.y += Math.sin(k * Math.PI) * 0.5;
      p.m.scale.setScalar(size * (0.35 + 0.65 * k));
      p.m.rotation.set(-0.12 + Math.sin(time * 0.7 + p.a) * 0.1 + eased.y * 0.1, Math.cos(p.a) * -0.35 + eased.x * 0.2 + (1 - k) * 2.4, p.tilt * 0.5 + Math.sin(time * 0.5 + p.a * 2) * 0.05);
    }
  }
  function onFrame(dt: number, time: number) { place(dt, time); }

  function onSize(w: number, h: number) {
    st.camera.position.z = h / PX / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const c = canvas.getBoundingClientRect(), r = phone.getBoundingClientRect();
    center.set((r.left + r.width / 2 - c.left - w / 2) / PX, (h / 2 - (r.top + r.height / 2 - c.top)) / PX, 0);
    mask.position.copy(center); mask.scale.set((r.width - 14) / PX, (r.height - 14) / PX, 1);
    const small = w < 520;
    size = small ? 0.72 : 1;
    radius = Math.min(2.75, box.clientWidth / PX / 2 - size * 0.1);
    camBase.set(center.x - r.width / PX / 2 - (small ? -0.12 : 0.05), center.y - r.height / PX / 2 + (small ? 0.75 : 1.15), 1.5);
    cam.g.scale.setScalar(small ? 0.62 : 0.82);
    place(0, 0);
    // Nút thật nằm đúng chỗ máy ảnh 3D để bấm được bằng chuột, chạm và bàn phím.
    const zoom = st.camera.position.z / (st.camera.position.z - camBase.z), side = cam.g.scale.x * zoom * PX;
    Object.assign(shoot.style, {
      width: `${side * 2.5}px`, height: `${side * 2}px`,
      left: `${canvas.offsetLeft + w / 2 + camBase.x * zoom * PX - side * 1.25}px`,
      top: `${canvas.offsetTop + h / 2 - camBase.y * zoom * PX - side}px`,
    });
  }

  const fire = () => {
    kick = 1;
    // Tấm đang khuất nhất phía sau quay lại máy ảnh rồi bay ra.
    const p = prints.filter((x) => x.t >= 1).sort((x, y) => Math.sin(x.a) - Math.sin(y.a))[0];
    if (p) p.t = 0.01;
    if (calm.matches) { kick = 0; if (p) { p.t = 1; p.a += 1; } place(0, 0); st.draw(); }
    else { setPause(false); }
  };
  const setPause = (on: boolean) => {
    st.setPaused(on);
    pause.setAttribute('aria-pressed', String(on));
    pause.setAttribute('aria-label', on ? 'Cho ảnh bay tiếp' : 'Tạm dừng chuyển động');
  };
  shoot.addEventListener('click', fire);
  pause.addEventListener('click', () => setPause(pause.getAttribute('aria-pressed') !== 'true'));
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  }
  st.start();
  box.classList.add('is-3d');
  kick = calm.matches ? 0 : 1;
}
