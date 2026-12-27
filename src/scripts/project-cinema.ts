// Paint the stock and edge codes before the artwork so they bend with every print.
function paintFilm(ctx: CanvasRenderingContext2D, w: number, h: number, rail: number, frame: string, leader: boolean) {
  const pitch = w / Math.round(w / (h * .105));
  const stock = ctx.createImageData(w, h);
  const pixels = stock.data;
  for (let p = 0; p < pixels.length; p += 4) {
    const grain = 14 + (Math.random() + Math.random() - 1) * 29;
    pixels[p] = grain + 2;
    pixels[p + 1] = grain + 1;
    pixels[p + 2] = grain;
    pixels[p + 3] = 255;
  }
  ctx.putImageData(stock, 0, 0);

  ctx.save();
  ctx.fillStyle = 'rgb(4 3 2 / .65)';
  ctx.fillRect(0, 0, w, rail);
  ctx.fillRect(0, h - rail, w, rail);

  ctx.beginPath();
  for (let x = pitch / 2; x < w; x += pitch) {
    for (const y of [rail * .42, h - rail * .42]) {
      ctx.roundRect(x - pitch * .23, y - pitch * .16, pitch * .46, pitch * .32, pitch * .05);
    }
  }
  if (leader) {
    ctx.shadowColor = '#ff9b5099';
    ctx.shadowBlur = pitch * .09;
  }
  ctx.fillStyle = '#cfc3ad';
  ctx.fill();

  ctx.fillStyle = '#df9051';
  ctx.font = `bold ${h * .018}px monospace`;
  ctx.textBaseline = 'middle';
  for (const x of [pitch * .32, w - pitch * 1.6]) {
    ctx.fillText(`KAYU  ${frame}`, x, rail * .8);
    ctx.fillText(`${frame}A`, x, h - rail * .8);
  }
  ctx.restore();
}

function paintLeader(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Only the blank leader has light leaks and illuminated dust.
  for (const [x, y, width] of [[0, .64, .21], [1, .22, .09]]) {
    ctx.save();
    ctx.translate(x * w, y * h);
    ctx.scale(width * w, h * .82);
    const leak = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    leak.addColorStop(0, '#ffab5a');
    leak.addColorStop(.07, '#f56027b0');
    leak.addColorStop(.26, '#b330185e');
    leak.addColorStop(1, '#70140600');
    ctx.globalAlpha = x ? .38 : .85;
    ctx.fillStyle = leak;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // Fine transport scratches and scattered dust catch the projector light.
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.strokeStyle = `rgb(255 235 208 / ${.04 + Math.random() * .15})`;
    ctx.lineWidth = h * .001;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - .5) * h * .006, y - Math.random() * h * .7);
    ctx.stroke();
  }
  for (let i = 0; i < 380; i++) {
    const size = h * (.0008 + Math.random() ** 5 * .003);
    ctx.fillStyle = `rgb(255 240 218 / ${Math.random() * .52})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, size, size * .7);
  }

  ctx.fillStyle = '#f7ead3';
  ctx.font = `bold ${h * .25}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff9b5099';
  ctx.shadowBlur = h * .009;
  const symbol = '∞';
  const metrics = ctx.measureText(symbol);
  ctx.fillText(symbol, w / 2, (h + metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2);
}

// Texture the wings in narrow vertical strips so the artwork follows the curved edges.
function makeScreen(screen: HTMLElement) {
  const image = screen.querySelector('img');
  const character = screen.dataset.kind === 'character';

  const canvas = screen.querySelector('canvas')!;
  const context = canvas.getContext('2d')!;
  const film = document.createElement('canvas');
  const paint = film.getContext('2d')!;
  let bend = Number(screen.style.getPropertyValue('--slot'));

  function draw(slot: number) {
    bend = slot;
    const w = film.width, h = film.height;
    if (canvas.hidden) return;
    context.clearRect(0, 0, w, h);
    if (slot === 0) {
      context.drawImage(film, 0, 0);
      return;
    }

    // Follow one continuous arc from the inner edge out, easing into both resting poses.
    const t = Math.min(1, Math.abs(slot));
    const amount = t * t * (3 - 2 * t);
    const side = Math.sign(slot);
    const warp = side * amount * .105;
    // Bend the complete frame, keeping both film margins and edge codes in view.
    let source = 0;
    for (let x = 0; x < w; x += 2) {
      const end = Math.min(x + 2, w);
      const u = (x + end) / (2 * w);
      const far = side > 0 ? u : 1 - u;
      const arc = 1 - Math.sqrt(1 - .64 * far * far);
      // Compensate for the perspective and vertical offset of the inclined reel.
      const inset = h * amount * (.058 - .075 * far + .59 * arc);
      const shift = h * amount * side * .065 * (far - .12);
      const next = end - warp * end * (1 - end / w);
      context.drawImage(film, source, 0, next - source, h, x, inset + shift, end - x, h - 2 * inset);
      source = next;
    }
  }

  function resize() {
    if (!screen.clientWidth || (image && (!image.complete || !image.naturalWidth))) return;
    const density = Math.max(1.5, Math.min(2, window.devicePixelRatio));
    const w = film.width = canvas.width = Math.round(screen.clientWidth * density);
    const h = film.height = canvas.height = Math.round(screen.clientHeight * density);
    canvas.hidden = false;
    const rail = Math.round(h * .097);
    paintFilm(paint, w, h, rail, screen.dataset.frame!, !image);
    if (!image) {
      paintLeader(paint, w, h);
      draw(bend);
      return;
    }
    // Keep the complete 16:9 print inside the perforations, including its top and bottom UI.
    const innerH = h - 2 * rail;
    const innerW = Math.round(innerH * 16 / 9);
    const scale = Math.max(innerW / image.naturalWidth, innerH / image.naturalHeight);
    const width = character ? Math.min(innerW * .68, innerH * 1.14) : image.naturalWidth * scale;
    const height = width * image.naturalHeight / image.naturalWidth;
    paint.save();
    paint.translate(Math.round((w - innerW) / 2), rail);
    paint.beginPath();
    paint.rect(0, 0, innerW, innerH);
    paint.clip();
    if (character) {
      paint.fillStyle = '#ff780c';
      paint.fillRect(0, 0, innerW, innerH);
    }
    paint.imageSmoothingQuality = 'high';
    const center = character ? innerW * .53 : innerW / 2;
    paint.drawImage(image, center - width / 2, character ? -height * .085 : (innerH - height) / 2, width, height);
    paint.restore();
    image.hidden = true;
    draw(bend);
  }
  image?.addEventListener('load', resize);
  new ResizeObserver(resize).observe(screen);
  return draw;
}

// Screen positions are measured in slides. Recycle the farthest print behind the wings.
export function createCinema(stage: HTMLElement, reduced: MediaQueryList) {
  const screens = Array.from(stage.querySelectorAll<HTMLElement>('.cinema__screen'));
  const captions = Array.from(stage.querySelectorAll<HTMLElement>('.cinema__caption'));
  const current = stage.querySelector<HTMLElement>('.cinema__count b')!;
  const reel = stage.querySelector<HTMLElement>('.cinema__reel')!;
  const count = screens.length;
  const project = screens.map(makeScreen);
  let index = 0;
  let offset = 0;
  let animation = 0;
  let wheelTimer = 0;
  let wheelQuietUntil = 0;
  let drag: { x: number; y: number; id: number; axis?: 'x' | 'y' } | undefined;
  let suppressClick = false;
  const wrap = (n: number) => (n + count) % count;
  const distance = (n: number) => n - count * Math.round(n / count);

  function render(progress: number) {
    offset = progress;
    screens.forEach((screen, i) => {
      const slot = distance(i - index - progress);
      screen.style.setProperty('--slot', String(slot));
      screen.style.setProperty('--distance', String(Math.abs(slot)));
      screen.style.pointerEvents = Math.abs(slot) > 1.3 ? 'none' : '';
      project[i](slot);
    });
  }

  function cue(delay: number) {
    stage.style.setProperty('--cue', `${delay}ms`);
  }

  function show(next: number) {
    const focused = captions[index].contains(document.activeElement) || screens[index] === document.activeElement;
    captions[index].hidden = true;
    index = next;
    current.textContent = String(index + 1).padStart(2, '0');
    cue(40);
    captions[index].hidden = false;
    screens.forEach((screen, i) => {
      const linked = screen instanceof HTMLAnchorElement;
      if (!linked) screen.setAttribute('aria-disabled', String(i === index));
      screen.setAttribute('aria-label', (i !== index ? '切换至' : linked ? '查看' : '') + screen.dataset.title);
      if (i === index) screen.setAttribute('aria-current', 'true');
      else screen.removeAttribute('aria-current');
    });
    if (focused) (captions[index].querySelector('a') ?? screens[index]).focus({ preventScroll: true });
  }

  function turn(from: number, step: number, duration: number) {
    const start = performance.now();
    let changed = false;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = t * t * (3 - 2 * t);
      const progress = from + (step - from) * eased;
      if (step && !changed && Math.abs(progress) >= .56) {
        show(wrap(index + step));
        changed = true;
      }
      render(progress - (changed ? step : 0));
      animation = t < 1 ? requestAnimationFrame(tick) : 0;
    }
    animation = requestAnimationFrame(tick);
  }

  // Start one slot behind the wipe and turn back to the selected print.
  function enter(direction: 'forward' | 'backward') {
    if (reduced.matches) return;
    const from = direction === 'forward' ? 1 : -1;
    render(from);
    turn(from, 0, 740);
  }

  // Finish a scrub or a single step without handing its momentum to the next page.
  function move(step: number) {
    if (animation || drag || document.documentElement.dataset.layoutMode === 'edit') return;
    clearTimeout(wheelTimer);
    if (reduced.matches) {
      if (step) show(wrap(index + step));
      render(0);
      return;
    }
    turn(offset, step, step ? 510 - 180 * Math.abs(offset) : 260);
  }

  function inCenter(event: MouseEvent) {
    const { left, right, top, bottom } = reel.getBoundingClientRect();
    return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
  }

  function wheel(delta: number) {
    const now = performance.now();
    if (animation || drag || now < wheelQuietUntil) {
      wheelQuietUntil = Math.max(wheelQuietUntil, now + 125);
      return;
    }
    clearTimeout(wheelTimer);
    const next = Math.min(.42, Math.max(-.42, offset + delta / 185));
    if (Math.abs(next) >= .32 || reduced.matches) {
      wheelQuietUntil = now + 450;
      move(Math.sign(next));
    } else {
      render(next);
      wheelTimer = window.setTimeout(() => move(Math.abs(offset) >= .14 ? Math.sign(offset) : 0), 120);
    }
  }

  screens.forEach((screen, i) => {
    screen.addEventListener('click', event => {
      if (suppressClick || animation || i !== index) event.preventDefault();
      if (!suppressClick && i !== index) move(Math.sign(distance(i - index)));
    });
  });

  reel.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (!event.isPrimary || event.button !== 0 || animation || document.documentElement.dataset.layoutMode === 'edit') return;
    if (!inCenter(event)) return;
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
    clearTimeout(wheelTimer);
  });
  reel.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = drag.x - event.clientX;
    const dy = drag.y - event.clientY;
    if (!drag.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      suppressClick = true;
      reel.setPointerCapture(event.pointerId);
    }
    const progress = drag.axis === 'x' ? dx / reel.clientWidth : dy / reel.clientHeight;
    if (!reduced.matches) render(Math.min(.85, Math.max(-.85, progress)));
  });
  function release(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    const vertical = drag.axis === 'y';
    const travel = vertical ? drag.y - event.clientY : drag.x - event.clientX;
    const threshold = Math.min(60, (vertical ? reel.clientHeight : reel.clientWidth) * .13);
    const step = event.type === 'pointerup' && drag.axis && Math.abs(travel) > threshold ? Math.sign(travel) : 0;
    drag = undefined;
    if (step || offset) move(step);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  return { move, wheel, cue, enter, inCenter };
}
