const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Start the clock when the roll comes into view, not when the article loads.
function autoplay(section: HTMLElement, track: HTMLElement, advance: () => void) {
  const toggle = section.querySelector<HTMLButtonElement>('.roll-toggle')!;
  let enabled = !reducedMotion.matches;
  let visible = false;
  let held = false;
  let timer: number | undefined;
  const stop = () => window.clearInterval(timer);
  function schedule() {
    stop();
    if (visible && enabled && !document.hidden && !held) {
      timer = window.setInterval(advance, 3000);
    }
  }
  function setPlaying(play: boolean) {
    enabled = play;
    toggle.dataset.playing = String(play);
    toggle.title = play ? '暂停自动轮播' : '开始自动轮播';
    toggle.setAttribute('aria-label', toggle.title);
    schedule();
  }
  setPlaying(enabled);
  toggle.onclick = () => setPlaying(!enabled);
  const preference = () => setPlaying(!reducedMotion.matches);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  viewport.observe(section);
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', preference);
  section.addEventListener('pointerdown', () => {
    held = true;
    stop();
  });
  function release() {
    if (!held) return;
    held = false;
    schedule();
  }
  section.addEventListener('pointerup', release);
  section.addEventListener('pointercancel', release);
  section.addEventListener('pointerleave', release);
  track.addEventListener('wheel', schedule, { passive: true });
  section.addEventListener('focusin', event => {
    if (event.target instanceof HTMLElement && event.target !== toggle && event.target.matches(':focus-visible')) {
      setPlaying(false);
    }
  });
  return () => {
    stop();
    viewport.disconnect();
    document.removeEventListener('visibilitychange', schedule);
    reducedMotion.removeEventListener('change', preference);
  };
}

// A paragraph ends a roll. Resizing keeps the selected photo in view.
export function mountGalleries(root: HTMLElement) {
  const cleanups: (() => void)[] = [];
  for (const first of root.querySelectorAll<HTMLElement>(':scope > figure.studio-photo')) {
    if (first.parentElement !== root) continue;
    const photos = [first];
    let next = first.nextElementSibling;
    while (next instanceof HTMLElement && next.matches('figure.studio-photo')) {
      photos.push(next);
      next = next.nextElementSibling;
    }
    if (photos.length < 2) continue;
    const section = document.createElement('div');
    section.className = 'photo-roll';
    section.innerHTML = '<canvas width="96" height="56" aria-hidden="true"></canvas>' +
      '<div class="roll-track" tabindex="0" aria-label="左右滑动或使用方向键浏览"></div>' +
      '<div class="roll-controls"><button class="roll-toggle" type="button"></button><div class="roll-dots"></div></div>';
    const track = section.querySelector<HTMLElement>('.roll-track')!;
    const dots = section.querySelector<HTMLElement>('.roll-dots')!;
    const tint = section.querySelector('canvas')!.getContext('2d');
    first.before(section);
    track.append(...photos);
    let stops: number[] = [];
    let current = 0;
    let width = 0;

    // Project only the visible photos into a small, blurred layer behind the rim.
    function paintGlass() {
      if (!tint || !width) return;
      const scale = tint.canvas.width / width;
      tint.clearRect(0, 0, tint.canvas.width, tint.canvas.height);
      const left = track.scrollLeft;
      for (const photo of photos) {
        const x = photo.offsetLeft - left;
        if (x >= width) break;
        if (x + photo.offsetWidth <= 0) continue;
        const image = photo.querySelector('img')!;
        if (image.complete && image.naturalWidth) {
          tint.drawImage(image, x * scale, 0, photo.offsetWidth * scale, tint.canvas.height);
        }
      }
    }
    track.addEventListener('load', paintGlass, true);

    const move = (index: number, wrap = false) => {
      if (index < 0 || index >= stops.length) return;
      track.scrollTo({ left: stops[index],
        behavior: wrap || reducedMotion.matches ? 'instant' : 'smooth' });
    };
    const buttons = photos.map((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', (i + 1) + ' / ' + photos.length);
      dot.onclick = () => move(i);
      return dot;
    });
    dots.append(...buttons);

    const update = () => {
      if (!stops.length) return;
      paintGlass();
      const left = track.scrollLeft;
      const index = stops.reduce((best, stop, i) =>
        Math.abs(left - stop) < Math.abs(left - stops[best]) ? i : best, 0);
      if (buttons[index].getAttribute('aria-pressed') === 'true') return;
      current = index;
      buttons.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === current)));
      if (dots.scrollWidth > dots.clientWidth) {
        const active = buttons[current];
        dots.scrollLeft = active.offsetLeft + (active.offsetWidth - dots.clientWidth) / 2;
      }
    };
    function layout() {
      if (!track.clientWidth || width === track.clientWidth) return;
      width = track.clientWidth;
      const single = width < 540 || photos.length === 2;
      for (const photo of photos) {
        const ratio = Number(photo.dataset.ratio) || 1.333;
        // Equal heights for adjacent photos, with room for at most three across.
        const fraction = single ? 1 : Math.min(1, Math.max(.36, ratio * .48));
        photo.style.width = fraction * 100 + '%';
        photo.style.setProperty('--photo-ratio', String(ratio));
        photo.querySelector('img')!.sizes = Math.ceil(width * fraction) + 'px';
      }
      // Match CSS center snapping, clamping the two ends to the frame.
      const end = track.scrollWidth - width;
      stops = photos.map(photo =>
        Math.max(0, Math.min(end, photo.offsetLeft + (photo.offsetWidth - width) / 2)));
      track.scrollLeft = stops[current];
      update();
    }
    // Touch and trackpads use native scrolling. Start a mouse drag only after
    // moving far enough to distinguish it from a click on an original.
    let start: number | undefined;
    let offset = 0;
    let dragged = false;
    track.ondragstart = () => false;
    track.onpointerdown = event => {
      dragged = false;
      if (event.pointerType === 'mouse' && event.button === 0) {
        start = event.clientX;
        offset = track.scrollLeft;
      }
    };
    track.onpointermove = event => {
      if (start === undefined || !(event.buttons & 1)) return;
      if (!dragged && Math.abs(event.clientX - start) > 6) {
        track.setPointerCapture(event.pointerId);
        track.classList.add('dragging');
        dragged = true;
      }
      if (dragged) track.scrollLeft = offset + start - event.clientX;
    };
    track.onpointerup = track.onpointercancel = () => {
      start = undefined;
      if (dragged) {
        update();
        track.classList.remove('dragging');
        move(current);
      }
    };
    track.addEventListener('click', event => {
      if (dragged && event.detail) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
    track.addEventListener('scroll', update, { passive: true });
    track.addEventListener('keydown', event => {
      if (!['ArrowRight','ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      move(current + (event.key === 'ArrowRight' ? 1 : -1));
    });
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(track);
    const stopPlaying = autoplay(section, track, () => {
      const next = (current + 1) % photos.length;
      move(next, next === 0);
    });
    cleanups.push(() => {
      stopPlaying();
      observer.disconnect();
    });
  }
  return () => cleanups.forEach(cleanup => cleanup());
}
