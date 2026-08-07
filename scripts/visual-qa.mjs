import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9333;
const BASE = 'http://127.0.0.1:4321/';
const outputDir = join(process.cwd(), 'qa', 'screenshots');
const profile = await mkdtemp(join(tmpdir(), 'kayufish-edge-'));
await mkdir(outputDir, { recursive: true });

const edge = spawn(EDGE, [
  '--headless=new',
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--window-size=1440,1000',
  BASE,
], { windowsHide: true, stdio: 'ignore' });

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getTab() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const tabs = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((response) => response.json());
      const tab = tabs.find((item) => item.type === 'page');
      if (tab) return tab;
    } catch {}
    await pause(200);
  }
  throw new Error('Edge DevTools endpoint did not become ready.');
}

class Cdp {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.waiters = new Map();
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result);
        return;
      }
      const listeners = this.waiters.get(message.method) ?? [];
      this.waiters.delete(message.method);
      listeners.forEach((resolve) => resolve(message.params));
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  wait(method, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const listeners = this.waiters.get(method) ?? [];
      listeners.push(resolve);
      this.waiters.set(method, listeners);
      setTimeout(() => reject(new Error(`Timed out waiting for ${method}`)), timeout);
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }

  async viewport(width, height) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    const loaded = this.wait('Page.loadEventFired');
    await this.send('Page.reload', { ignoreCache: true });
    await loaded;
    await pause(450);
    await this.evaluate('scrollTo(0, 0)');
    await pause(80);
  }

  async screenshot(name) {
    const capture = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    const path = join(outputDir, name);
    await writeFile(path, Buffer.from(capture.data, 'base64'));
    return path;
  }
}

let cdp;
try {
  const tab = await getTab();
  cdp = new Cdp(tab.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.viewport(1440, 1000);

  const results = {};
  results.desktopInitial = await cdp.evaluate(`(() => ({
    width: innerWidth,
    overflow: document.documentElement.scrollWidth > innerWidth,
    nav: document.querySelector('#site-nav')?.dataset.visibility,
    characterLoaded: document.querySelector('.hero__character')?.complete,
    characterNaturalWidth: document.querySelector('.hero__character')?.naturalWidth
  }))()`);
  await cdp.screenshot('home-1440-initial.png');

  results.desktopInteractions = await cdp.evaluate(`(async () => {
    scrollTo(0, 220);
    await new Promise(r => setTimeout(r, 250));
    const nav = document.querySelector('#site-nav');
    const shownAfterScroll = nav?.dataset.visibility;
    document.querySelector('#collapse-nav')?.click();
    const hiddenAfterCollapse = nav?.dataset.visibility;
    document.querySelector('#nav-reveal-sensor')?.click();
    const shownAfterReveal = nav?.dataset.visibility;
    document.querySelector('#open-options')?.click();
    const optionsOpen = document.querySelector('#options-panel')?.open;
    document.querySelector('input[name="theme"][value="dark"]')?.click();
    const theme = document.documentElement.dataset.theme;
    document.querySelector('#close-options')?.click();
    return { shownAfterScroll, hiddenAfterCollapse, shownAfterReveal, optionsOpen, theme };
  })()`);
  await cdp.screenshot('home-1440-scrolled.png');

  await cdp.evaluate(`(() => { try { localStorage.setItem('kayu-theme','light'); } catch {} document.documentElement.dataset.theme='light'; document.querySelector('.bio-section')?.scrollIntoView(); })()`);
  await pause(850);
  results.bioVisual = await cdp.evaluate(`(() => { const el = document.querySelector('.turnaround-stage'); const section = document.querySelector('.bio-section'); return { scrollY, sectionTop: Math.round(section.getBoundingClientRect().top), stageTop: Math.round(el.getBoundingClientRect().top), visible: el.dataset.visible, opacity: getComputedStyle(el).opacity, frontLoaded: document.querySelector('.turnaround-view--front img')?.complete, sideLoaded: document.querySelector('.turnaround-view--side img')?.complete }; })()`);
  await cdp.screenshot('home-bio-1440.png');
  await cdp.evaluate(`scrollBy(0, Math.round(innerHeight * .78))`);
  await pause(500);
  await cdp.screenshot('home-turnaround-1440.png');
  await cdp.evaluate(`document.querySelector('#project')?.scrollIntoView()`);
  await pause(850);
  results.projectVisual = await cdp.evaluate(`(() => { const el = document.querySelector('.project-feature'); return { scrollY, top: Math.round(el.getBoundingClientRect().top), visible: el.dataset.visible, opacity: getComputedStyle(el).opacity }; })()`);
  await cdp.screenshot('home-project-1440.png');
  await cdp.evaluate(`document.querySelector('#blog')?.scrollIntoView()`);
  await pause(850);
  results.blogVisual = await cdp.evaluate(`(() => { const el = document.querySelector('.blog-board'); return { scrollY, top: Math.round(el.getBoundingClientRect().top), visible: el.dataset.visible, opacity: getComputedStyle(el).opacity }; })()`);
  await cdp.screenshot('home-blog-1440.png');

  results.lightboxOpen = await cdp.evaluate(`(async () => {
    const card = document.querySelector('[data-lightbox-post]');
    card?.scrollIntoView({ block: 'center' });
    await new Promise(r => setTimeout(r, 100));
    card?.click();
    await new Promise(r => setTimeout(r, 150));
    return { open: document.querySelector('#post-lightbox')?.open, path: location.pathname };
  })()`);
  await cdp.screenshot('home-lightbox-1440.png');
  results.lightboxClose = await cdp.evaluate(`(async () => {
    history.back();
    await new Promise(r => setTimeout(r, 180));
    return { closedAfterBack: !document.querySelector('#post-lightbox')?.open, homePath: location.pathname };
  })()`);

  await cdp.evaluate(`(() => { try { localStorage.setItem('kayu-theme','light'); } catch {} document.documentElement.dataset.theme='light'; })()`);
  await cdp.viewport(768, 1024);
  results.tablet = await cdp.evaluate(`(() => ({ width: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, navVisible: getComputedStyle(document.querySelector('#site-nav')).transform === 'none' || document.querySelector('#site-nav').getBoundingClientRect().left === 0 }))()`);
  await cdp.screenshot('home-768.png');

  await cdp.viewport(375, 812);
  results.mobile = await cdp.evaluate(`(() => {
    const nav = document.querySelector('#site-nav');
    const targets = [...document.querySelectorAll('.ticket-tab')].map(el => ({ w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }));
    return { width: innerWidth, scrollWidth: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth > innerWidth, navLeft: Math.round(nav.getBoundingClientRect().left), navHeight: Math.round(nav.getBoundingClientRect().height), targets };
  })()`);
  await cdp.screenshot('home-375.png');
  await cdp.evaluate(`(() => { const stage = document.querySelector('.turnaround-stage'); scrollTo(0, Math.round(stage.offsetTop + innerHeight * .62)); })()`);
  await pause(550);
  await cdp.screenshot('home-turnaround-375.png');

  await cdp.viewport(1440, 1000);
  const galleryLoaded = cdp.wait('Page.loadEventFired');
  await cdp.send('Page.navigate', { url: `${BASE}character/` });
  await galleryLoaded;
  await pause(700);
  results.galleryDesktop = await cdp.evaluate(`(() => ({
    width: innerWidth,
    overflow: document.documentElement.scrollWidth > innerWidth,
    depth: document.documentElement.dataset.arkDepth,
    heroLoaded: document.querySelector('.gallery-hero__character')?.complete,
    activeOutfit: document.querySelector('[data-outfit-button][aria-pressed="true"] strong')?.textContent
  }))()`);
  await cdp.screenshot('character-1440.png');
  results.galleryInteraction = await cdp.evaluate(`(async () => {
    document.querySelector('#outfit-viewer')?.scrollIntoView();
    await new Promise(r => setTimeout(r, 650));
    const buttons = [...document.querySelectorAll('[data-outfit-button]')];
    buttons[1]?.click();
    await new Promise(r => setTimeout(r, 420));
    return {
      active: buttons.find(button => button.getAttribute('aria-pressed') === 'true')?.querySelector('strong')?.textContent,
      image: document.querySelector('#outfit-image')?.getAttribute('src'),
      alt: document.querySelector('#outfit-image')?.getAttribute('alt')
    };
  })()`);
  await cdp.screenshot('character-outfits-1440.png');
  await cdp.evaluate(`document.querySelector('.gallery-side')?.scrollIntoView()`);
  await pause(650);
  await cdp.screenshot('character-side-1440.png');

  await cdp.viewport(375, 812);
  results.galleryMobile = await cdp.evaluate(`(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth > innerWidth }))()`);
  await cdp.screenshot('character-375.png');
  await cdp.evaluate(`document.querySelector('#outfit-viewer')?.scrollIntoView()`);
  await pause(550);
  await cdp.screenshot('character-outfits-375.png');

  console.log(JSON.stringify(results, null, 2));
} finally {
  cdp?.socket.close();
  edge.kill();
  await pause(250);
  await rm(profile, { recursive: true, force: true });
}
