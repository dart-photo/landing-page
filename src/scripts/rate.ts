import { whenNear } from './near';
import type { Side, createRateScene } from './rate-scene';

const MAX = 10;
const levels: Record<Side, string[]> = {
  tomato: ['Ổn', 'Hài lòng', 'Rất hài lòng', 'Tuyệt vời!'],
  brick: ['Hơi tiếc', 'Chưa ưng', 'Thất vọng', 'Rất thất vọng'],
};
const name = { tomato: 'Cà chua', brick: 'Gạch' };
const levelOf = (n: number) => (n >= 10 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0);

export function initRate(root: HTMLElement) {
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const pads = [...root.querySelectorAll<HTMLButtonElement>('[data-throw]')];
  const pips = [...root.querySelectorAll('.pips i')];
  let side: Side = 'tomato', hits = 0;
  let scene: ReturnType<typeof createRateScene> | null = null;

  function show(say: boolean) {
    root.dataset.side = side;
    root.toggleAttribute('data-empty', hits === 0);
    $('[data-count]').textContent = hits ? `×${hits}` : '';
    $('[data-level]').textContent = hits ? levels[side][levelOf(hits)] : 'Chưa ném gì';
    pips.forEach((p, i) => p.classList.toggle('on', i < hits));
    for (const b of pads) b.classList.toggle('on', hits > 0 && b.dataset.throw === side);
    $<HTMLElement>('[data-reasons]').hidden = !(side === 'brick' && hits);
    $<HTMLButtonElement>('[data-reset]').disabled = hits === 0;
    root.querySelectorAll('.flat svg').forEach((s, i) => s.toggleAttribute('data-on', i < hits));
    root.querySelectorAll('.flat use').forEach((u) => u.setAttribute('href', `#i-${side}`));
    if (say) $('[data-say]').textContent = hits ? `${name[side]}, ${hits} trên ${MAX}: ${levels[side][levelOf(hits)]}` : 'Đã xoá, chọn lại từ đầu';
  }
  function toss(next: Side, say = true) {
    if (next !== side) { scene?.clear(); hits = 0; side = next; }
    if (hits < MAX) { hits++; scene?.drop(side); if (hits === MAX) scene?.celebrate(side); }
    show(say);
  }

  for (const b of pads) b.addEventListener('click', () => {
    toss(b.dataset.throw as Side);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      b.querySelector('svg')?.animate([{ transform: 'none' }, { transform: 'translateY(6px) scale(1.18, .8)' }, { transform: 'translateY(-14px) scale(.92, 1.1) rotate(-6deg)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,.7,.3,1)' });
    }
  });
  $('[data-reset]').addEventListener('click', () => { hits = 0; scene?.clear(); show(true); pads[0].focus(); });
  for (const c of root.querySelectorAll<HTMLButtonElement>('[data-reasons] button')) {
    c.addEventListener('click', () => c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true')));
  }
  show(false);

  whenNear(root, async () => {
    const mod = await import('./rate-scene');
    scene = mod.createRateScene($<HTMLCanvasElement>('canvas'));
    root.classList.add('is-3d');
    for (let i = 0; i < hits; i++) scene.drop(side);
  });
  // Ném sẵn ba quả khi người xem cuộn tới, nếu họ chưa tự bấm.
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (!hits) [250, 650, 1050].forEach((ms, i) => setTimeout(() => { if (hits === i && side === 'tomato') toss('tomato', false); }, ms));
  }, { threshold: 0.45 });
  io.observe($('.rate-stage'));
}
