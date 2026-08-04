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
