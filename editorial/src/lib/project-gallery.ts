import './pointer-tilt';

const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = () => systemMotion.matches || document.documentElement.hasAttribute('data-reduced');

for (const gallery of document.querySelectorAll<HTMLElement>('[data-gallery]')) {
  const controls = gallery.querySelector<HTMLElement>('.frame-picker');
  const live = gallery.querySelector<HTMLElement>('[data-frame-status]');
  const link = gallery.querySelector<HTMLAnchorElement>('.project-media')!;
  if (!controls || !live) continue;
  const buttons = [...controls.querySelectorAll('button')];
  const frames = [...gallery.querySelectorAll<HTMLElement>('.project-frame')];
  let current = 0;
  let revision = 0;
  let swap: Promise<void> | undefined;
  let animations: Animation[] = [];
  controls.hidden = false;

  async function select(index: number) {
    const request = ++revision;
    if (index === current) return;
    const incoming = frames[index];
    const image = incoming.querySelector('img')!;
    image.loading = 'eager';
    try {
      await image.decode();
    } catch {
      if (request === revision) live!.textContent = document.documentElement.lang === 'ru' ? 'Кадр не загрузился.' : 'The image could not load.';
      return;
    }
    if (swap) await swap;
    if (request !== revision) return;

    const outgoing = frames[current];
    const forward = index > current;
    buttons[current].setAttribute('aria-pressed', 'false');
    buttons[index].setAttribute('aria-pressed', 'true');
    outgoing.setAttribute('aria-hidden', 'true');
    incoming.hidden = false;
    current = index;
    const ru = document.documentElement.lang === 'ru';
    const description = ru ? `Кадр ${index + 1} из ${frames.length}` : `Image ${index + 1} of ${frames.length}: ${image.alt}`;
    live!.textContent = description;
    if (link.hasAttribute('data-lightbox')) {
      link.href = image.currentSrc || image.src;
      link.setAttribute('aria-label', description);
    }

    function finish() {
      outgoing.hidden = true;
      outgoing.removeAttribute('aria-hidden');
      incoming.classList.remove('frame-incoming');
      animations = [];
      swap = undefined;
    }

    if (reduced()) {
      finish();
      return;
    }

    // Keep a complete frame beneath the incoming mask for the entire transition.
    incoming.classList.add('frame-incoming');
    const mask = forward ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
    const options = { duration: 460, easing: 'cubic-bezier(.65, 0, .35, 1)' };
    animations = [
      incoming.animate([{ clipPath: mask }, { clipPath: 'inset(0)' }], { ...options, fill: 'backwards' }),
      image.animate([{ transform: forward ? 'translateX(3%) scale(1.088)' : 'translateX(-3%) scale(1.088)' }, { transform: 'none' }], options),
    ];
    swap = Promise.allSettled(animations.map(animation => animation.finished)).then(finish);
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => void select(index)));
  controls.addEventListener('keydown', event => {
    const focused = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (focused < 0 || !direction) return;
    event.preventDefault();
    const index = (focused + direction + buttons.length) % buttons.length;
    buttons[index].focus();
    void select(index);
  });
  document.addEventListener('portfolio:motion', () => {
    if (reduced()) animations.forEach(animation => animation.finish());
  });
}
