/** Nạp cảnh khi sắp cuộn tới. Không có WebGL thì giữ nguyên phần hình tĩnh. */
export function whenNear(el: Element | null, load: () => Promise<unknown>) {
  if (!el) return;
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    load().catch((err) => console.warn('Không bật được cảnh 3D:', err));
  }, { rootMargin: '300px' });
  io.observe(el);
}
