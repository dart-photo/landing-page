import * as THREE from 'three';

export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const isDark = () => document.documentElement.dataset.theme === 'dark';

interface Options {
  fov: number;
  shadows?: boolean;
  /** Kích thước canvas theo px CSS. */
  onSize: (w: number, h: number) => void;
  /** Trả về false khi cảnh đã đứng yên, vòng lặp sẽ dừng tới lần `wake()` sau. */
  onFrame: (dt: number, time: number) => boolean | void;
  onTheme?: (dark: boolean) => void;
}

/** Khung chung cho các cảnh 3D: chỉ vẽ khi đang nhìn thấy, vẽ một khung tĩnh khi máy bật giảm chuyển động. */
export function createStage(canvas: HTMLCanvasElement, o: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = !!o.shadows;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(o.fov, 1, 0.1, 100);
  let visible = false, paused = false, raf = 0, last = 0, clock = 0;

  const draw = () => renderer.render(scene, camera);
  const loop = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    const go = o.onFrame(dt, clock);
    draw();
    raf = go === false ? 0 : requestAnimationFrame(loop);
  };
  const wake = () => {
    const run = visible && !paused && !document.hidden && !calm.matches;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!run) { cancelAnimationFrame(raf); raf = 0; if (visible) draw(); }
  };
  const start = () => {
    new ResizeObserver(() => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      o.onSize(w, h);
      camera.updateProjectionMatrix();
      draw();
    }).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
    const theme = () => { o.onTheme?.(isDark()); draw(); };
    addEventListener('themechange', theme);
    theme();
  };
  return { renderer, scene, camera, draw, wake, start, setPaused: (p: boolean) => { paused = p; wake(); } };
}
