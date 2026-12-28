import { createJuice } from './liquid-surface';
import { createCinema } from './project-cinema';

const root = document.documentElement;
const body = document.body;
const nav = document.querySelector<HTMLElement>('#site-nav');
const navToggle = document.querySelector<HTMLButtonElement>('#nav-toggle');
const mobileNavMenu = document.querySelector<HTMLDetailsElement>('#mobile-nav-menu');

const navHiddenKey = 'kayu-nav-hidden';
const readSession = (key: string) => {
  try { return sessionStorage.getItem(key); } catch { return null; }
};
const writeSession = (key: string, value: string | null) => {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {}
};

function setNavHidden(hidden: boolean) {
  if (!nav || !navToggle) return;
  nav.dataset.visibility = hidden ? 'hidden' : 'shown';
  navToggle.setAttribute('aria-expanded', String(!hidden));
  navToggle.setAttribute('aria-label', hidden ? '展开导航' : '收起导航');
  writeSession(navHiddenKey, hidden ? 'true' : null);
}

if (readSession(navHiddenKey) === 'true') setNavHidden(true);
navToggle?.addEventListener('click', () => {
  setNavHidden(nav?.dataset.visibility === 'shown');
});

const options = document.querySelector<HTMLDialogElement>('#options-panel');
const openOptions = document.querySelector<HTMLButtonElement>('#open-options');
const closeOptions = document.querySelector<HTMLButtonElement>('#close-options');

openOptions?.addEventListener('click', () => {
  mobileNavMenu?.removeAttribute('open');
  options?.showModal();
});
closeOptions?.addEventListener('click', () => options?.close());
options?.addEventListener('click', (event) => {
  if (event.target === options) options.close();
});

const effectiveTheme = root.dataset.theme === 'dark' ? 'dark' : 'light';

document.querySelectorAll<HTMLInputElement>('input[name="theme"]').forEach((radio) => {
  radio.checked = radio.value === effectiveTheme;
  radio.addEventListener('change', () => {
    const value = radio.value === 'dark' ? 'dark' : 'light';
    try { localStorage.setItem('kayu-theme', value); } catch {}
    root.dataset.theme = value;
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

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const projectStage = document.querySelector<HTMLElement>('.cinema');
const cinema = projectStage && createCinema(projectStage, reducedMotion);
const cinemaActive = () => projectStage?.dataset.sceneActive === 'true' &&
  root.dataset.layoutMode !== 'edit' && !homeMain?.hasAttribute('data-transitioning') &&
  !document.querySelector('dialog[open]');

function wheelDelta(event: WheelEvent) {
  const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
  const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 :
    event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1;
  return { horizontal, delta: (horizontal ? event.deltaX : event.deltaY) * unit };
}

if (cinema) {
  window.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.ctrlKey ||
        event.metaKey || !cinemaActive()) return;
    event.preventDefault();
    if (!event.repeat) cinema.move(event.key === 'ArrowRight' ? 1 : -1);
  });
}

if (homeMain && homeScenes.length) {
  body.classList.add('home-scenes-ready');

  const juiceLayer = document.querySelector<HTMLElement>('#profile-juice');
  const profileScene = homeMain.querySelector<HTMLElement>('#about-kayu');
  const profileIndex = profileScene ? homeScenes.indexOf(profileScene) : -1;
  const juice = juiceLayer && profileScene ? createJuice(juiceLayer, profileScene, reducedMotion) : null;
  const wheelInputWindow = 500;
  const sceneWheelTravel = 900;
  let activeScene = 0;
  let transitionLocked = false;
  let wheelSettleTimer = 0;
  let wheelFrame = 0;
  let wheelBlockedUntil = 0;
  let scrollTimer = 0;

  // Touching open water should never intercept the cards or their links.
  profileScene?.addEventListener('pointerdown', (event) => {
    if (activeScene !== profileIndex || transitionLocked || event.button !== 0 || root.dataset.layoutMode === 'edit') return;
    if ((event.target as Element).closest('button, a')) return;
    juice?.touch(event.clientX / window.innerWidth);
  });

  type WheelGesture = {
    from: number;
    to: number;
    direction: 'forward' | 'backward';
    variant: 'juice' | 'layer' | 'stack' | 'fade';
    targetProgress: number;
    renderedProgress: number;
    settling: boolean;
  };

  let wheelGesture: WheelGesture | null = null;

  const sceneVariant = (from: number, to: number): WheelGesture['variant'] => {
    const pair = [homeScenes[from]?.id ?? '', homeScenes[to]?.id ?? ''].sort().join('|');
    if (pair === 'about-kayu|home') return 'juice';
    if (pair === 'blog|project') return 'stack';
    if (pair === 'blog|contact') return 'fade';
    return 'layer';
  };

  const wait = (duration: number) => new Promise((resolve) => window.setTimeout(resolve, duration));

  const setActiveScene = (index: number, updateHash = true) => {
    activeScene = Math.max(0, Math.min(homeScenes.length - 1, index));
    juice?.settle();
    if (homeScenes[activeScene] === projectStage && cinema) {
      if (transitionLayer?.dataset.variant === 'layer') {
        cinema.enter(transitionLayer.dataset.direction === 'backward' ? 'backward' : 'forward');
        cinema.cue(440);
      } else {
        cinema.cue(transitionLocked ? 320 : 130);
      }
    }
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

  const resetTransitionLayer = () => {
    if (!transitionLayer) return;
    // Keep the final frame in place until the destination or rollback is positioned.
    if (transitionLayer.dataset.variant === 'stack') {
      reel?.style.removeProperty('transform');
      homeMain.style.removeProperty('--stack');
    } else if (transitionLayer.dataset.variant === 'fade') {
      homeMain.style.removeProperty('--contact-progress');
    }
    transitionLayer.classList.remove('is-running', 'is-interactive');
    transitionLayer.style.removeProperty('--wipe-transition');
    transitionLayer.style.removeProperty('--scene-drag-progress');
    transitionLayer.removeAttribute('data-drag-progress');
    transitionLayer.removeAttribute('data-variant');
    transitionLayer.removeAttribute('data-direction');
  };

  const blog = homeMain.querySelector<HTMLElement>('#blog');
  const leadPost = blog?.querySelector<HTMLElement>('.lead .blog-board__post') ?? null;
  const reel = projectStage?.querySelector<HTMLElement>('.cinema__reel') ?? null;

  // The same project canvas travels under the actual lead post in both directions.
  // Measure the destination relative to Blog so the scroll itself doesn't move it.
  const drawStack = (from: number, fraction: number) => {
    if (!blog || !reel) return;
    const p = homeScenes[from] === blog ? 1 - fraction : fraction;
    const post = (leadPost ?? blog).getBoundingClientRect();
    const page = blog.getBoundingClientRect();
    const x = post.left - page.left + post.width / 2 - reel.offsetLeft - reel.offsetWidth / 2;
    const fit = Math.min(post.width / reel.offsetWidth, post.height / reel.offsetHeight, 1.1) * .86;
    // A portrait cover can be much taller than the project. Tuck it just
    // below the top edge so it stays in view until the cards overlap.
    const inset = Math.min(post.height / 2, reel.offsetHeight * fit / 2 + page.height * .1);
    const y = post.top - page.top + inset - reel.offsetTop - reel.offsetHeight / 2;
    const lift = Math.sin(Math.PI * p);
    const scale = 1 + (fit - 1) * p - .08 * lift;
    const dy = y * p - page.height * .145 * lift;
    homeMain.scrollTop = blog.offsetTop - page.height * (1 - p) ** 1.35;
    reel.style.transform = `translate(${x * p}px, ${dy}px) rotate(${-5 * lift}deg) scale(${scale})`;
    homeMain.style.setProperty('--stack', String(p));
  };

  type BlogTransition = { from: number; variant: 'stack' | 'fade' };
  const drawBlogTransition = ({ from, variant }: BlogTransition, fraction: number) => {
    if (variant === 'stack') drawStack(from, fraction);
    else if (blog) homeMain.style.setProperty('--contact-progress', String(homeScenes[from] === blog ? fraction : 1 - fraction));
  };

  const playBlogTransition = async (scene: BlogTransition, start = 0, commit = true) => {
    const length = scene.variant === 'stack' ? 920 : 700;
    const duration = commit ? length * (1 - start) : 360;
    const begin = performance.now();
    await new Promise<void>((resolve) => {
      const tick = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - begin) / duration));
        const fraction = commit ? start + (1 - start) * t * t * (3 - 2 * t) : start * (1 - t) ** 3;
        drawBlogTransition(scene, fraction);
        if (t < 1) requestAnimationFrame(tick);
        else resolve();
      };
      tick(begin);
    });
    if (!commit) jumpToScene(scene.from);
  };

  const finishTransition = (from: number, to: number) => {
    homeScenes[from]?.classList.remove('is-scene-leaving');
    homeScenes[to]?.classList.remove('is-scene-entering');
    resetTransitionLayer();
    homeMain.removeAttribute('data-transitioning');
    transitionLocked = false;
    wheelBlockedUntil = performance.now() + 250;
    window.dispatchEvent(new CustomEvent('kayu:scenechange', { detail: { from, to } }));
  };

  const applyWheelProgress = (gesture: WheelGesture, progress: number) => {
    if (!transitionLayer) return;
    const clamped = Math.max(0, Math.min(1, progress));
    transitionLayer.style.setProperty('--scene-drag-progress', clamped.toFixed(4));
    transitionLayer.dataset.dragProgress = clamped.toFixed(3);
    const { from, variant } = gesture;
    if ((variant === 'stack' || variant === 'fade') && !reducedMotion.matches) {
      drawBlogTransition({ from, variant }, clamped / 2);
    }
    if (gesture.variant === 'juice' && !reducedMotion.matches) {
      const draining = gesture.to === 0;
      juice?.pour(draining ? 1 - clamped : clamped, gesture.settling ? (clamped ? 560 : 500) : 0, draining);
    }
  };

  const renderWheelProgress = () => {
    wheelFrame = 0;
    const gesture = wheelGesture;
    if (!gesture || gesture.settling) return;
    gesture.renderedProgress += (gesture.targetProgress - gesture.renderedProgress) * 0.15;
    if (Math.abs(gesture.targetProgress - gesture.renderedProgress) < 0.001) {
      gesture.renderedProgress = gesture.targetProgress;
    }
    applyWheelProgress(gesture, gesture.renderedProgress);
    if (gesture.renderedProgress !== gesture.targetProgress) {
      wheelFrame = window.requestAnimationFrame(renderWheelProgress);
    }
  };

  const requestWheelRender = () => {
    if (!wheelFrame) wheelFrame = window.requestAnimationFrame(renderWheelProgress);
  };

  // Keep the outgoing artwork visible through the rising liquid until the screen fills.
  const submergeHero = async (riseTime: number) => {
    await wait(riseTime);
    juiceLayer?.classList.add('is-submerging');
    await wait(240);
  };

  const settleWheelGesture = async (commit: boolean) => {
    const gesture = wheelGesture;
    if (!gesture || gesture.settling) return;
    gesture.settling = true;
    window.clearTimeout(wheelSettleTimer);
    window.cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;

    const { from, variant } = gesture;
    if (transitionLayer && !reducedMotion.matches) {
      if (variant === 'stack' || variant === 'fade') {
        await playBlogTransition({ from, variant }, gesture.renderedProgress / 2, commit);
      } else if (!commit) {
        if (variant === 'layer') transitionLayer.style.setProperty('--wipe-transition', '--scene-drag-progress 500ms cubic-bezier(.22,.78,.18,1)');
        applyWheelProgress(gesture, 0);
        await wait(500);
      } else {
        if (variant === 'layer') transitionLayer.style.setProperty('--wipe-transition', '--scene-drag-progress 250ms cubic-bezier(.35,0,.48,1)');
        applyWheelProgress(gesture, 1);
        if (variant === 'juice' && gesture.to === 1) await submergeHero(320);
        else await wait(variant === 'juice' ? 560 : 250);
      }
    }

    if (!commit) {
      if (gesture.variant === 'juice') juice?.settle();
      homeScenes[gesture.from]?.classList.remove('is-scene-leaving');
      homeScenes[gesture.to]?.classList.remove('is-scene-entering');
      resetTransitionLayer();
      homeMain.removeAttribute('data-transitioning');
      wheelGesture = null;
      transitionLocked = false;
      wheelBlockedUntil = performance.now() + 100;
      return;
    }

    jumpToScene(gesture.to);
    setActiveScene(gesture.to);

    if (gesture.variant === 'layer' && transitionLayer && !reducedMotion.matches) {
      transitionLayer.style.setProperty('--wipe-transition', '--scene-drag-progress 400ms cubic-bezier(.35,0,.48,1)');
      transitionLayer.style.setProperty('--scene-drag-progress', '2');
      await wait(400);
    }

    wheelGesture = null;
    finishTransition(gesture.from, gesture.to);
  };

  const beginWheelGesture = (delta: number) => {
    const direction = delta > 0 ? 'forward' : 'backward';
    const to = activeScene + (direction === 'forward' ? 1 : -1);
    if (!homeScenes[to]) return null;

    const gesture: WheelGesture = {
      from: activeScene,
      to,
      direction,
      variant: sceneVariant(activeScene, to),
      targetProgress: 0,
      renderedProgress: 0,
      settling: false,
    };

    wheelGesture = gesture;
    transitionLocked = true;
    homeMain.dataset.transitioning = 'true';
    if (gesture.variant === 'juice') {
      homeScenes[gesture.from]?.classList.add('is-scene-leaving');
      homeScenes[gesture.to]?.classList.add('is-scene-entering');
    }

    if (transitionLayer) {
      transitionLayer.dataset.variant = gesture.variant;
      transitionLayer.dataset.direction = gesture.direction;
      transitionLayer.classList.add('is-interactive');
      applyWheelProgress(gesture, 0);
    }
    return gesture;
  };

  const goToScene = async (requestedIndex: number) => {
    const nextScene = Math.max(0, Math.min(homeScenes.length - 1, requestedIndex));
    if (nextScene === activeScene || transitionLocked) return;

    const from = activeScene;
    const direction = nextScene > from ? 'forward' : 'backward';
    const variant = sceneVariant(from, nextScene);
    transitionLocked = true;
    homeMain.dataset.transitioning = 'true';
    if (variant === 'juice') {
      homeScenes[from]?.classList.add('is-scene-leaving');
      homeScenes[nextScene]?.classList.add('is-scene-entering');
    }

    if (reducedMotion.matches || !transitionLayer) {
      jumpToScene(nextScene);
      setActiveScene(nextScene);
      finishTransition(from, nextScene);
      return;
    }

    transitionLayer.dataset.variant = variant;
    transitionLayer.dataset.direction = direction;
    transitionLayer.classList.add('is-running');

    if (variant === 'stack' || variant === 'fade') {
      await playBlogTransition({ from, variant });
      jumpToScene(nextScene);
      setActiveScene(nextScene);
    } else if (variant === 'juice' && nextScene === 1) {
      juice?.pour(1, 980);
      await submergeHero(700);
      jumpToScene(nextScene);
      setActiveScene(nextScene);
      await wait(140);
    } else if (variant === 'juice') {
      juice?.pour(0, 980, true);
      await wait(980);
      jumpToScene(nextScene);
      setActiveScene(nextScene);
    } else {
      await wait(360);
      jumpToScene(nextScene);
      setActiveScene(nextScene);
      await wait(400);
    }
    finishTransition(from, nextScene);
  };

  window.addEventListener('wheel', (event) => {
    if (event.ctrlKey || root.dataset.layoutMode === 'edit' || document.querySelector('dialog[open]')) return;
    const { horizontal, delta: normalizedDelta } = wheelDelta(event);
    const onProject = homeScenes[activeScene] === projectStage;
    if (!onProject && (horizontal || !homeMain.contains(event.target as Node))) return;
    event.preventDefault();
    if (performance.now() < wheelBlockedUntil || Math.abs(normalizedDelta) < .5) return;
    if (transitionLocked && (!wheelGesture || wheelGesture.settling)) return;
    if (!transitionLocked && onProject && cinema?.inCenter(event)) {
      cinema.wheel(normalizedDelta);
      return;
    }
    if (horizontal) return;

    const gesture = wheelGesture ?? beginWheelGesture(normalizedDelta);
    if (!gesture || gesture.settling) return;
    const directionFactor = gesture.direction === 'forward' ? 1 : -1;
    gesture.targetProgress = Math.max(0, Math.min(0.5, gesture.targetProgress + (normalizedDelta * directionFactor) / sceneWheelTravel));
    requestWheelRender();

    window.clearTimeout(wheelSettleTimer);
    if (gesture.targetProgress >= 0.5) {
      void settleWheelGesture(true);
    } else {
      wheelSettleTimer = window.setTimeout(() => { void settleWheelGesture(false); }, wheelInputWindow);
    }
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (root.dataset.layoutMode === 'edit') return;
    if (document.querySelector('dialog[open]')) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, button, summary, [contenteditable="true"]')) return;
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
      if (root.dataset.layoutMode === 'edit') {
        event.preventDefault();
        return;
      }
      const target = Number(link.dataset.sceneTarget);
      if (!Number.isFinite(target)) return;
      event.preventDefault();
      mobileNavMenu?.removeAttribute('open');
      setNavHidden(false);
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
