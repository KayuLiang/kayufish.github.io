const root = document.documentElement;
const body = document.body;
const nav = document.querySelector<HTMLElement>('#site-nav');
const collapse = document.querySelector<HTMLButtonElement>('#collapse-nav');
const sensor = document.querySelector<HTMLButtonElement>('#nav-reveal-sensor');

const revealNav = () => {
  if (!nav) return;
  nav.dataset.visibility = 'shown';
  sessionStorage.setItem('kayu-nav-revealed', 'true');
  sessionStorage.removeItem('kayu-nav-hidden');
};

const hideNav = () => {
  if (!nav) return;
  nav.dataset.visibility = 'hidden';
  sessionStorage.setItem('kayu-nav-hidden', 'true');
};

if (nav) {
  const isHome = body.dataset.page === 'home';
  const hasRevealed = sessionStorage.getItem('kayu-nav-revealed') === 'true';
  const manuallyHidden = sessionStorage.getItem('kayu-nav-hidden') === 'true';
  nav.dataset.visibility = !isHome || (hasRevealed && !manuallyHidden) ? 'shown' : 'hidden';

  if (isHome && !hasRevealed) {
    const revealOnIntent = () => {
      if (window.scrollY > 4) revealNav();
    };
    window.addEventListener('scroll', revealOnIntent, { passive: true });
    window.addEventListener('wheel', revealNav, { once: true, passive: true });
    window.addEventListener('touchmove', revealNav, { once: true, passive: true });
  }
}

collapse?.addEventListener('click', hideNav);
sensor?.addEventListener('click', revealNav);

const options = document.querySelector<HTMLDialogElement>('#options-panel');
const openOptions = document.querySelector<HTMLButtonElement>('#open-options');
const closeOptions = document.querySelector<HTMLButtonElement>('#close-options');

openOptions?.addEventListener('click', () => options?.showModal());
closeOptions?.addEventListener('click', () => options?.close());
options?.addEventListener('click', (event) => {
  if (event.target === options) options.close();
});

let savedTheme = 'system';
try {
  savedTheme = localStorage.getItem('kayu-theme') ?? 'system';
} catch {}

document.querySelectorAll<HTMLInputElement>('input[name="theme"]').forEach((radio) => {
  radio.checked = radio.value === savedTheme;
  radio.addEventListener('change', () => {
    const value = radio.value;
    try { localStorage.setItem('kayu-theme', value); } catch {}
    if (value === 'system') delete root.dataset.theme;
    else root.dataset.theme = value;
  });
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      (entry.target as HTMLElement).dataset.visible = 'true';
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll<HTMLElement>('.reveal').forEach((element) => revealObserver.observe(element));

const homeMain = body.dataset.page === 'home'
  ? document.querySelector<HTMLElement>('#main-content')
  : null;
const homeScenes = homeMain
  ? Array.from(homeMain.querySelectorAll<HTMLElement>('[data-home-scene]'))
  : [];
const transitionLayer = document.querySelector<HTMLElement>('#scene-transition');
const sceneLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-scene-target]'));

if (homeMain && homeScenes.length) {
  body.classList.add('home-scenes-ready');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeScene = 0;
  let transitionLocked = false;
  let wheelIntent = 0;
  let wheelReset = 0;
  let wheelBlockedUntil = 0;
  let scrollTimer = 0;

  const wait = (duration: number) => new Promise((resolve) => window.setTimeout(resolve, duration));

  const setActiveScene = (index: number, updateHash = true) => {
    activeScene = Math.max(0, Math.min(homeScenes.length - 1, index));
    root.dataset.homeScene = String(activeScene);
    homeScenes.forEach((scene, sceneIndex) => {
      const isActive = sceneIndex === activeScene;
      scene.dataset.sceneActive = String(isActive);
      scene.setAttribute('aria-hidden', String(!isActive));
      scene.inert = !isActive;
    });
    sceneLinks.forEach((link) => {
      const isActive = Number(link.dataset.sceneTarget) === activeScene;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (updateHash) {
      const id = homeScenes[activeScene]?.id;
      if (id) history.replaceState(history.state, '', activeScene === 0 ? location.pathname : `#${id}`);
    }
  };

  const jumpToScene = (index: number) => {
    const target = homeScenes[index];
    if (!target) return;
    const previousBehavior = homeMain.style.scrollBehavior;
    homeMain.style.scrollBehavior = 'auto';
    homeMain.scrollTop = target.offsetTop;
    homeMain.style.scrollBehavior = previousBehavior;
  };

  const finishTransition = (from: number, to: number) => {
    homeScenes[from]?.classList.remove('is-scene-leaving');
    homeScenes[to]?.classList.remove('is-scene-entering');
    transitionLayer?.classList.remove('is-running');
    transitionLayer?.removeAttribute('data-variant');
    transitionLayer?.removeAttribute('data-direction');
    homeMain.removeAttribute('data-transitioning');
    transitionLocked = false;
    wheelBlockedUntil = performance.now() + 260;
    window.dispatchEvent(new CustomEvent('kayu:scenechange', { detail: { from, to } }));
  };

  const goToScene = async (requestedIndex: number) => {
    const nextScene = Math.max(0, Math.min(homeScenes.length - 1, requestedIndex));
    if (nextScene === activeScene || transitionLocked) return;

    const from = activeScene;
    const direction = nextScene > from ? 'forward' : 'backward';
    const isJuiceTransition = (from === 0 && nextScene === 1) || (from === 1 && nextScene === 0);
    transitionLocked = true;
    homeMain.dataset.transitioning = 'true';
    homeScenes[from]?.classList.add('is-scene-leaving');
    homeScenes[nextScene]?.classList.add('is-scene-entering');

    if (reducedMotion.matches || !transitionLayer) {
      jumpToScene(nextScene);
      setActiveScene(nextScene);
      finishTransition(from, nextScene);
      return;
    }

    transitionLayer.dataset.variant = isJuiceTransition ? 'juice' : 'layer';
    transitionLayer.dataset.direction = direction;
    transitionLayer.classList.add('is-running');

    const midpoint = isJuiceTransition ? 520 : 360;
    const total = isJuiceTransition ? 1080 : 760;
    await wait(midpoint);
    jumpToScene(nextScene);
    setActiveScene(nextScene);
    await wait(total - midpoint);
    finishTransition(from, nextScene);
  };

  homeMain.addEventListener('wheel', (event) => {
    if (document.querySelector('dialog[open]') || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (transitionLocked || performance.now() < wheelBlockedUntil) return;
    wheelIntent += event.deltaY;
    window.clearTimeout(wheelReset);
    wheelReset = window.setTimeout(() => { wheelIntent = 0; }, 160);
    if (Math.abs(wheelIntent) < 24) return;
    const direction = wheelIntent > 0 ? 1 : -1;
    wheelIntent = 0;
    void goToScene(activeScene + direction);
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (document.querySelector('dialog[open]')) return;
    const target = event.target as HTMLElement | null;
    if (target?.matches('input, textarea, select, button, [contenteditable="true"]')) return;
    const forward = ['ArrowDown', 'PageDown', ' '].includes(event.key);
    const backward = ['ArrowUp', 'PageUp'].includes(event.key);
    if (!forward && !backward && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    if (event.key === 'Home') void goToScene(0);
    else if (event.key === 'End') void goToScene(homeScenes.length - 1);
    else void goToScene(activeScene + (forward ? 1 : -1));
  });

  sceneLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = Number(link.dataset.sceneTarget);
      if (!Number.isFinite(target)) return;
      event.preventDefault();
      revealNav();
      void goToScene(target);
    });
  });

  homeMain.addEventListener('scroll', () => {
    const progress = homeMain.scrollTop / Math.max(1, homeMain.clientHeight);
    root.style.setProperty('--home-scene-progress', progress.toFixed(4));
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      if (transitionLocked) return;
      const nearest = Math.round(progress);
      if (nearest !== activeScene) setActiveScene(nearest);
    }, 120);
  }, { passive: true });

  const initialHash = location.hash.slice(1);
  const initialIndex = Math.max(0, homeScenes.findIndex((scene) => scene.id === initialHash));
  jumpToScene(initialIndex);
  setActiveScene(initialIndex, false);
}
