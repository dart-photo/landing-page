import * as THREE from 'three';
import { createStage, calm } from './stage';

const SX = 15, SZ = 11;
const bump = (x: number, z: number, cx: number, cz: number, r: number, h: number) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
/** Địa hình minh hoạ, không phải một nơi có thật. */
const height = (x: number, z: number) =>
  bump(x, z, 1.6, -1.8, 1.9, 2.5) + bump(x, z, -2.6, -1.2, 1.7, 1.55) + bump(x, z, 4.6, 0.4, 1.6, 1.3) + bump(x, z, -5, 1.4, 1.8, 0.9) + bump(x, z, 0, 2.4, 1.5, 0.55)
  + 0.16 * Math.sin(x * 1.7 + z * 0.6) * Math.cos(z * 1.4 - x * 0.4) + 0.07 * Math.sin(x * 3.9) * Math.sin(z * 3.3) + 0.12;

const tones = {
  light: { low: 0xdfe8d2, high: 0xffd592, line: 0x597931, pin: 0xff9900, path: 0x0a7a5c },
  dark: { low: 0x07281a, high: 0x1c6b4c, line: 0x00cc99, pin: 0xff9900, path: 0xffc266 },
};

export async function initTerrain(box: HTMLElement) {
  const canvas = box.querySelector('canvas')!;
  const u = { low: { value: new THREE.Color() }, high: { value: new THREE.Color() }, line: { value: new THREE.Color() } };
  const pathMat = new THREE.MeshBasicMaterial(), pinMat = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  const st = createStage(canvas, {
    fov: 30, onSize, onFrame,
    onTheme: (d) => { const t = tones[d ? 'dark' : 'light']; u.low.value.setHex(t.low); u.high.value.setHex(t.high); u.line.value.setHex(t.line); pathMat.color.setHex(t.path); pinMat.color.setHex(t.pin); },
  });
  const land = new THREE.Group(); st.scene.add(land);
  st.scene.add(new THREE.HemisphereLight(0xffffff, 0x88aa88, 2)); const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-3, 6, 4); st.scene.add(key);

  const geo = new THREE.PlaneGeometry(SX, SZ, 170, 124); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  land.add(new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 low, high, line; varying vec3 vP; varying vec3 vN;
      void main(){
        vec3 c = mix(low, high, smoothstep(.1, 2.5, vP.y));
        c *= .8 + .3 * max(dot(normalize(vN), normalize(vec3(-.5, .8, .4))), 0.);
        float h = vP.y * 6.5, w = fwidth(h);
        float thin = 1. - smoothstep(w * .6, w * 1.6, abs(fract(h - .5) - .5));
        c = mix(c, line, thin * .55);
        float edge = 1. - smoothstep(.62, 1., length(vP.xz / vec2(${(SX / 2).toFixed(1)}, ${(SZ / 2).toFixed(1)})));
        gl_FragColor = vec4(c, edge);
        #include <colorspace_fragment>
      }`,
  })));

  const stops: [number, number][] = [[-4.3, 2.4], [-2.5, -0.5], [-0.3, 1.5], [1.5, -1.1], [3.9, 1]];
  const curve = new THREE.CatmullRomCurve3(stops.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const pts = curve.getPoints(150).map((v) => v.setY(height(v.x, v.z) + 0.05));
  const trail = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.TubeGeometry(trail, 400, 0.035, 6); land.add(new THREE.Mesh(tube, pathMat));
  const total = tube.index!.count;

  const drop = new THREE.LatheGeometry(new THREE.SplineCurve([[0, 0], [0.05, 0.12], [0.16, 0.36], [0.24, 0.56], [0.25, 0.68], [0.2, 0.82], [0.1, 0.9], [0, 0.92]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(28), 32);
  const eye = new THREE.SphereGeometry(0.12, 20, 14), white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const pins = stops.map(([x, z]) => { const g = new THREE.Group(); g.add(new THREE.Mesh(drop, pinMat)); const e = new THREE.Mesh(eye, white); e.position.set(0, 0.67, 0.17); g.add(e); g.position.set(x, height(x, z), z); land.add(g); return g; });

  let walked = 0, turn = 0;
  function place(k: number) {
    // Đường đi hiện dần theo nhịp cuộn; ghim rơi xuống khi đường tới nơi.
    walked = k; turn = (k - 0.5) * 0.5;
    land.rotation.y = turn;
    tube.setDrawRange(0, Math.floor((total * Math.min(1, k * 1.5)) / 3) * 3);
    pins.forEach((g, i) => {
      const t = THREE.MathUtils.clamp((k * 1.5 - (i / (pins.length - 1)) * 0.92) * 9, 0, 1), e = 1 - (1 - t) ** 3;
      g.visible = t > 0; g.scale.setScalar(0.4 + 0.6 * e); g.position.y = height(stops[i][0], stops[i][1]) + (1 - e) * 1.6; g.rotation.y = -turn;
    });
  }
  function onFrame(dt: number) {
    const r = box.getBoundingClientRect();
    const goal = THREE.MathUtils.clamp((innerHeight - r.top) / (innerHeight * 0.55 + r.height), 0, 1);
    place(walked + (goal - walked) * Math.min(1, dt * 5));
  }
  function onSize(w: number, h: number) {
    const wide = w > 960, a = w / h;
    const dist = wide ? Math.max(13.5, 25 / a) : Math.max(11.5, 14 / a);
    st.camera.position.set(0, dist * 0.52, dist * 0.86);
    st.camera.lookAt(0, wide ? 2.1 : 0.4, 0);
    if (wide) st.camera.setViewOffset(w, h, w * 0.04, 0, w, h); else st.camera.clearViewOffset();
  }
  place(calm.matches ? 1 : 0);
  st.start();
  box.classList.add('is-3d');
}
