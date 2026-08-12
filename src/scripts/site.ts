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
  const wheelInputWindow = 500;
  let activeScene = 0;
  let transitionLocked = false;
  let wheelSettleTimer = 0;
  let wheelFrame = 0;
  let wheelBlockedUntil = 0;
  let scrollTimer = 0;
  const profileScene = homeScenes[1] ?? null;
  let profileEntryTimer = 0;

  type WheelGesture = {
    from: number;
    to: number;
    direction: 'forward' | 'backward';
    variant: 'juice' | 'layer';
    targetProgress: number;
    renderedProgress: number;
    settling: boolean;
  };

  let wheelGesture: WheelGesture | null = null;

  const wait = (duration: number) => new Promise((resolve) => window.setTimeout(resolve, duration));

  const resetProfileEntry = () => {
    window.clearTimeout(profileEntryTimer);
    profileScene?.classList.remove('is-profile-entering', 'is-profile-entered');
  };

  const playProfileEntry = (immediate = false) => {
    if (!profileScene) return;
    window.clearTimeout(profileEntryTimer);
    profileScene.classList.remove('is-profile-entering', 'is-profile-entered');
    if (immediate || reducedMotion.matches) {
      profileScene.classList.add('is-profile-entered');
      return;
    }
    void profileScene.offsetWidth;
    profileScene.classList.add('is-profile-entering');
    profileEntryTimer = window.setTimeout(() => {
      profileScene.classList.remove('is-profile-entering');
      profileScene.classList.add('is-profile-entered');
    }, 1900);
  };

  const syncPersistentJuice = () => {
    if (!transitionLayer) return;
    const shouldPersist = activeScene === 1;
    transitionLayer.classList.toggle('is-profile-background', shouldPersist);
    if (!shouldPersist) return;
    transitionLayer.dataset.variant = 'juice';
    transitionLayer.dataset.direction = 'forward';
    transitionLayer.style.transition = 'none';
    transitionLayer.style.transform = 'translateY(0)';
  };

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

  const resetTransitionLayer = () => {
    if (!transitionLayer) return;
    transitionLayer.classList.remove('is-running', 'is-interactive', 'is-profile-background');
    transitionLayer.style.removeProperty('transition');
    transitionLayer.style.removeProperty('transform');
    transitionLayer.style.removeProperty('--scene-drag-progress');
    transitionLayer.removeAttribute('data-drag-progress');
    transitionLayer.removeAttribute('data-variant');
    transitionLayer.removeAttribute('data-direction');
    syncPersistentJuice();
  };

  const finishTransition = (from: number, to: number) => {
    homeScenes[from]?.classList.remove('is-scene-leaving');
    homeScenes[to]?.classList.remove('is-scene-entering');
    if (from === 1 && to !== 1) resetProfileEntry();
    resetTransitionLayer();
    homeMain.removeAttribute('data-transitioning');
    transitionLocked = false;
    wheelBlockedUntil = performance.now() + 250;
    window.dispatchEvent(new CustomEvent('kayu:scenechange', { detail: { from, to } }));
  };

  const applyWheelProgress = (gesture: WheelGesture, progress: number) => {
    if (!transitionLayer) return;
    const clamped = Math.max(0, Math.min(1, progress));
    const offset = gesture.variant === 'juice'
      ? gesture.from === 1
        ? clamped * 108
        : (1 - clamped) * 108
      : gesture.direction === 'forward'
        ? (1 - clamped) * 100
        : (-1 + clamped) * 100;
    transitionLayer.style.setProperty('--scene-drag-progress', clamped.toFixed(4));
    transitionLayer.style.transform = `translateY(${offset.toFixed(3)}%)`;
    transitionLayer.dataset.dragProgress = clamped.toFixed(3);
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

  const settleWheelGesture = async (commit: boolean) => {
    const gesture = wheelGesture;
    if (!gesture || gesture.settling) return;
    gesture.settling = true;
    window.clearTimeout(wheelSettleTimer);
    window.cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;

    if (!commit) {
      if (transitionLayer && !reducedMotion.matches) {
        transitionLayer.style.transition = 'transform 500ms cubic-bezier(.22,.78,.18,1)';
        applyWheelProgress(gesture, 0);
        await wait(500);
      }
      homeScenes[gesture.from]?.classList.remove('is-scene-leaving');
      homeScenes[gesture.to]?.classList.remove('is-scene-entering');
      resetTransitionLayer();
      homeMain.removeAttribute('data-transitioning');
      wheelGesture = null;
      transitionLocked = false;
      wheelBlockedUntil = performance.now() + 100;
      return;
    }

    const enteringProfile = gesture.variant === 'juice' && gesture.to === 1;
    if (enteringProfile) {
      jumpToScene(gesture.to);
      setActiveScene(gesture.to);
      playProfileEntry();
      transitionLayer?.classList.add('is-profile-background');
    }

    const settleDuration = enteringProfile ? 560 : 250;
    if (transitionLayer && !reducedMotion.matches) {
      transitionLayer.style.transition = `transform ${settleDuration}ms cubic-bezier(.16,.84,.24,1)`;
      applyWheelProgress(gesture, 1);
      await wait(settleDuration);
    }

    if (!enteringProfile) {
      jumpToScene(gesture.to);
      setActiveScene(gesture.to);
      if (gesture.to === 1) playProfileEntry();
    }

    if (gesture.variant === 'layer' && transitionLayer && !reducedMotion.matches) {
      transitionLayer.style.transition = 'transform 400ms cubic-bezier(.7,0,.2,1)';
      transitionLayer.style.transform = gesture.direction === 'forward'
        ? 'translateY(-108%)'
        : 'translateY(108%)';
      await wait(400);
    }

    wheelGesture = null;
    finishTransition(gesture.from, gesture.to);
  };

  const beginWheelGesture = (delta: number) => {
    const direction = delta > 0 ? 'forward' : 'backward';
    const to = activeScene + (direction === 'forward' ? 1 : -1);
    if (!homeScenes[to]) return null;

    const isJuiceTransition = (activeScene === 0 && to === 1) || (activeScene === 1 && to === 0);
    const gesture: WheelGesture = {
      from: activeScene,
      to,
      direction,
      variant: isJuiceTransition ? 'juice' : 'layer',
      targetProgress: 0,
      renderedProgress: 0,
      settling: false,
    };

    wheelGesture = gesture;
    transitionLocked = true;
    homeMain.dataset.transitioning = 'true';
    homeScenes[gesture.from]?.classList.add('is-scene-leaving');
    homeScenes[gesture.to]?.classList.add('is-scene-entering');

    if (transitionLayer) {
      transitionLayer.classList.remove('is-profile-background');
      transitionLayer.dataset.variant = gesture.variant;
      transitionLayer.dataset.direction = gesture.direction;
      transitionLayer.classList.add('is-interactive');
      transitionLayer.style.transition = 'none';
      applyWheelProgress(gesture, 0);
    }
    return gesture;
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
      if (nextScene === 1) playProfileEntry(true);
      finishTransition(from, nextScene);
      return;
    }

    transitionLayer.classList.remove('is-profile-background');
    transitionLayer.dataset.variant = isJuiceTransition ? 'juice' : 'layer';
    transitionLayer.dataset.direction = direction;
    transitionLayer.classList.add('is-running');

    const enteringProfile = isJuiceTransition && nextScene === 1;
    const leavingProfile = isJuiceTransition && from === 1;
    if (enteringProfile) {
      await wait(540);
      jumpToScene(nextScene);
      setActiveScene(nextScene);
      transitionLayer.classList.add('is-profile-background');
      playProfileEntry();
      await wait(540);
    } else if (leavingProfile) {
      await wait(1080);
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

  homeMain.addEventListener('wheel', (event) => {
    if (root.dataset.layoutMode === 'edit') return;
    if (document.querySelector('dialog[open]') || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (performance.now() < wheelBlockedUntil) return;
    if (transitionLocked && (!wheelGesture || wheelGesture.settling)) return;

    const normalizedDelta = event.deltaMode === WheelEvent.DOM_DELTA_LINE
      ? event.deltaY * 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
        ? event.deltaY * window.innerHeight
        : event.deltaY;
    if (Math.abs(normalizedDelta) < 0.5) return;

    const gesture = wheelGesture ?? beginWheelGesture(normalizedDelta);
    if (!gesture || gesture.settling) return;
    const directionFactor = gesture.direction === 'forward' ? 1 : -1;
    gesture.targetProgress = Math.max(0, Math.min(0.5, gesture.targetProgress + (normalizedDelta * directionFactor) / 900));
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
      if (root.dataset.layoutMode === 'edit') {
        event.preventDefault();
        return;
      }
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
  syncPersistentJuice();
  if (initialIndex === 1) window.requestAnimationFrame(() => playProfileEntry());
  else resetProfileEntry();
}
