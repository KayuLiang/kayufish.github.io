// Height and horizontal flux on a staggered grid. The two outer faces are solid walls.
const cells = 80;
const dt = 1 / 144;
const width = 1600;
const depth = 1112;
// Allow room for the meniscus and its highlights above the top of the viewport.
const rest = -28;
const ease = (x: number) => {
  const p = Math.max(0, Math.min(1, x));
  return p * p * (3 - 2 * p);
};

class JuiceSurface {
  readonly height = new Float64Array(cells);
  readonly flow = new Float64Array(cells + 1);
  level = 0;
  speed = 1.34;

  // Displace liquid locally without adding volume to the tank.
  disturb(x: number, amount: number, radius: number) {
    let sum = 0;
    for (let i = 0; i < cells; i++) {
      const distance = ((i + .5) / cells - x) / radius;
      const change = amount * Math.exp(-.5 * distance * distance);
      this.height[i] += change;
      sum += change;
    }
    for (let i = 0; i < cells; i++) this.height[i] -= sum / cells;
  }

  step(fill: number) {
    // A jet offset from centre reaches the near wall before the far one.
    const added = fill - this.level;
    if (added !== 0) {
      // Start the surge at the beginning of either stroke and let it die at the end.
      const travel = added > 0 ? fill : 1 - fill;
      const jet = Math.exp(-(((travel - .115) / .092) ** 2));
      this.disturb(.39, added * (2260 * jet + 230 * (1 - travel)), .087);
      this.disturb(.66, added * 530 * (1 - travel) ** 2, .068);
      this.level = fill;
    }

    const h = this.height, q = this.flow;
    const courant = this.speed * cells * dt;
    const drag = Math.exp(-1.8 * dt);
    for (let i = 1; i < cells; i++) {
      q[i] = (q[i] + courant * (h[i - 1] - h[i])) * drag;
    }
    // q[0] and q[cells] stay zero. An arriving wave piles up, then reverses.
    for (let i = 0; i < cells; i++) {
      h[i] = (h[i] + courant * (q[i] - q[i + 1])) * drag;
    }
  }
}

type Drop = { node: SVGEllipseElement; x: number; y: number; vx: number; vy: number };

export function createJuice(layer: HTMLElement, profile: HTMLElement, reduced: MediaQueryList) {
  const front = layer.querySelector<SVGPathElement>('#juice-liquid-shape')!;
  const highlight = layer.querySelector<SVGPathElement>('#juice-highlight')!;
  const back = layer.querySelector<SVGPathElement>('#juice-rear')!;
  const spray = layer.querySelector<SVGGElement>('#juice-spray')!;
  const drops: Drop[] = [];
  const wave = new JuiceSurface();
  let frame = 0, time = 0, quietAt = 0;
  let target = 0, origin = 0, start = 0, duration = 0;
  const wet = [0, 0];
  const cell = width / cells;
  const side = (edge: number) => edge ? cells - 1 : 0;
  const heightAt = (index: number) => wave.height[Math.max(0, Math.min(cells - 1, index))];
  const level = () => rest + (depth + 40 - rest) * (1 - wave.level);

  function splash(edge: number, y: number, incoming: number, lift: number) {
    const sign = edge ? -1 : 1;
    const aspect = innerHeight / innerWidth * width / depth;
    for (let i = 0; i < 10; i++) {
      const node = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      const size = [5, 3, 9, 4, 2, 7, 2.5, 3.4, 5, 2][i];
      node.setAttribute('rx', String(size * aspect));
      node.setAttribute('ry', String(size * 1.15));
      spray.append(node);
      drops.push({
        node, x: edge * width + sign * (5 + i * 2), y,
        vx: sign * (98 + i * 63),
        vy: -(Math.min(850, lift * .55) + incoming * (18 + i * 3 % 8) + 380 + (i * 157 % 439)),
      });
    }
  }

  function advance() {
    const p = duration ? (time - start) / duration : 1;
    // Ease the inlet while the first surge rebounds, then top up the glass.
    const progress = origin < .35 && target === 1
      ? .59 * ease(p / .45) + .41 * ease((p - .52) / .48)
      : ease(p);
    const fill = origin + (target - origin) * progress;
    const lift = (fill - wave.level) * depth / dt;
    const left = wave.height[0], right = wave.height[cells - 1];
    wave.step(fill);
    for (let edge = 0; edge < 2; edge++) {
      const peak = wave.height[side(edge)];
      const incoming = edge ? wave.flow[cells - 4] : -wave.flow[4];
      // Momentum at the wall runs up a thin film, which drains after the crest leaves.
      const runUp = Math.max(0, Math.min(118, incoming * 2.55));
      wet[edge] = Math.max(runUp, wet[edge] * .954);
      if ((edge ? right : left) < 42 && peak >= 42 && incoming > 10 && fill > .12) {
        splash(edge, level() - peak - wet[edge], incoming, lift);
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.vy += 11500 * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      if (drop.y > level() - heightAt(Math.floor(drop.x / cell))) {
        // Only a returning drop transfers downward momentum to the surface.
        if (drop.vy > 0) wave.disturb(drop.x / width, -Math.min(6, drop.vy / 400), .016);
        drop.node.remove();
        drops.splice(i, 1);
      }
    }
  }

  function draw() {
    const base = level();
    const line: number[] = [], rear: number[] = [], clip: string[] = [];
    for (let i = 0; i <= cells; i++) {
      const h = (heightAt(i - 1) + heightAt(i)) / 2;
      const film = (16 + wet[0]) * Math.exp(-i * .61) + (16 + wet[1]) * Math.exp((i - cells) * .61);
      const y = base - h - film + 3 * Math.sin(i * .19);
      const far = base - 19 - .77 * h - .57 * film + wave.flow[i] * .45 + 5 * Math.cos(i * .13);
      line.push(y);
      rear.push(far);
      clip.push(`${i * 100 / cells}% ${(y * 100 / depth).toFixed(2)}%`);
    }

    const surface = (points: number[]) => {
      let d = '';
      for (let i = 1; i < cells; i++) {
        const mid = (points[i] + points[i + 1]) / 2;
        d += ` Q${i * cell} ${points[i].toFixed(1)} ${(i + .5) * cell} ${mid.toFixed(1)}`;
      }
      return d + ` L1600 ${points[cells].toFixed(1)}`;
    };
    const rim = surface(line);
    const close = ' H1632 V1180 H-32 Z';
    front.setAttribute('d', `M-32 ${line[0].toFixed(1)} H0${rim}${close}`);
    back.setAttribute('d', `M-32 ${rear[0].toFixed(1)} H0${surface(rear)}${close}`);
    highlight.setAttribute('d', `M0 ${line[0].toFixed(1)}${rim}`);
    const wetArea = `polygon(${clip.join(',')},100% 100%,0 100%)`;
    layer.style.setProperty('--wet-area', wetArea);
    if (layer.classList.contains('is-draining')) {
      // Fade the cards before the submerged hero becomes visible through the water.
      profile.style.clipPath = wetArea;
      profile.style.opacity = ease((wave.level - .78) / .22).toFixed(3);
      layer.style.setProperty('--water-opacity', ease((wave.level - .65) / .18).toFixed(3));
    }
    for (const drop of drops) {
      drop.node.setAttribute('cx', drop.x.toFixed(1));
      drop.node.setAttribute('cy', drop.y.toFixed(1));
    }
  }

  function tick(now: number) {
    frame = 0;
    if (reduced.matches) return stop(target);
    time = Math.max(time, now - 1000);
    while (time + dt * 1000 <= now) {
      time += dt * 1000;
      advance();
    }
    draw();
    if (now < quietAt) frame = requestAnimationFrame(tick);
  }

  function wake(ms: number) {
    const now = performance.now();
    wave.speed = Math.min(1.52, Math.max(1.23, 1.25 * Math.sqrt(1.6 * innerHeight / innerWidth)));
    quietAt = now + ms + 2900;
    if (!frame && !reduced.matches) {
      time = now;
      frame = requestAnimationFrame(tick);
    }
  }

  function stop(fill: number) {
    cancelAnimationFrame(frame);
    frame = duration = wet[0] = wet[1] = 0;
    wave.height.fill(0);
    wave.flow.fill(0);
    origin = target = wave.level = fill;
    drops.length = 0;
    spray.replaceChildren();
    draw();
  }

  function pour(fill: number, ms: number, draining = false) {
    if (!layer.classList.contains('is-pouring')) {
      if (!draining) stop(0);
      layer.classList.toggle('is-draining', draining);
      layer.classList.add('is-pouring');
    }
    origin = wave.level;
    target = fill;
    start = performance.now();
    duration = ms;
    wake(ms);
  }

  function touch(x: number) {
    if (reduced.matches) return;
    // Depress the contact point and displace the juice into two nearby crests.
    const local = heightAt(Math.floor(x * cells));
    const force = Math.max(0, Math.min(1, 1 + local / 145));
    wave.disturb(x, 72 * force, .115);
    wave.disturb(x, -218 * force, .046);
    wake(0);
  }

  // Keep the reflected wave moving when the transition becomes the profile background.
  function settle() {
    if (layer.classList.contains('is-draining')) {
      profile.style.removeProperty('clip-path');
      profile.style.removeProperty('opacity');
      layer.style.removeProperty('--water-opacity');
    }
    layer.classList.remove('is-pouring', 'is-submerging', 'is-draining');
    if (target !== 1 || reduced.matches) stop(1);
  }

  return { pour, touch, settle };
}
