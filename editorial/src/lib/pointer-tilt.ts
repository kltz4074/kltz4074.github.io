import gsap from 'gsap';

const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mouse = matchMedia('(hover: hover) and (pointer: fine)');
const reduced = () => systemMotion.matches || document.documentElement.hasAttribute('data-reduced');

for (const windowElement of document.querySelectorAll<HTMLElement>('[data-tilt]')) {
  const media = windowElement.querySelector<HTMLElement>(':scope > [data-tilt-face]');
  if (!media) continue;
  const rotateX = gsap.quickTo(media, 'rotationX', { duration: .48, ease: 'power3.out' });
  const rotateY = gsap.quickTo(media, 'rotationY', { duration: .48, ease: 'power3.out' });
  const settle = () => {
    rotateX(0);
    rotateY(0);
  };

  windowElement.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !mouse.matches || reduced()) return;
    const area = windowElement.getBoundingClientRect();
    const x = gsap.utils.clamp(-1, 1, (event.clientX - area.left) * 2 / area.width - 1);
    const y = gsap.utils.clamp(-1, 1, (event.clientY - area.top) * 2 / area.height - 1);
    rotateX(-y * 6);
    rotateY(x * 8);
  }, { passive: true });
  windowElement.addEventListener('pointerleave', settle);
  windowElement.addEventListener('pointercancel', settle);
  const reset = () => {
    rotateX(0, 0).pause();
    rotateY(0, 0).pause();
  };
  document.addEventListener('portfolio:motion', () => {
    if (reduced()) reset();
  });
  mouse.addEventListener('change', reset);
  window.addEventListener('pagehide', reset);
}
