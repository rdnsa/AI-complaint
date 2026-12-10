/**
 * Records one page as a crisp MP4 through Chrome's screencast (Playwright's own
 * video is too soft for text), and notes when each step of the story happens so
 * the Remotion composition can place its captions and zooms on them.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

export const RAW = 'demo-video/capture/raw';
// Remotion's own ffmpeg: it has libx264, which the distro build may lack.
const COMPOSITOR = 'demo-video/node_modules/@remotion/compositor-linux-x64-gnu';
const now = () => Date.now() / 1000;

export class Recorder {
  constructor(page, name) {
    this.page = page;
    this.name = name;
    this.dir = `${RAW}/${name}`;
    this.frames = [];
    this.marks = [];
    this.taps = [];
    page.__rec = this;
  }

  async start() {
    rmSync(this.dir, { recursive: true, force: true });
    mkdirSync(`${this.dir}/frames`, { recursive: true });
    this.client = await this.page.context().newCDPSession(this.page);
    this.client.on('Page.screencastFrame', ({ data, sessionId }) => {
      // Receipt time, on the same clock as the marks.
      this.frames.push(now());
      writeFileSync(`${this.dir}/frames/${String(this.frames.length - 1).padStart(6, '0')}.jpg`, Buffer.from(data, 'base64'));
      this.client.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    await this.client.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1, maxWidth: 4000, maxHeight: 4000 });
    await this.page.waitForTimeout(300);
  }

  /** A moment of the story, optionally with the on-screen box (CSS px) of what it is about. */
  async mark(label, locator) {
    const box = locator ? await locator.boundingBox() : null;
    const viewport = this.page.viewportSize();
    this.marks.push({ label, at: now(), ...(box && { box, viewport }) });
    console.log(`  [${this.name}] ${label}`);
  }

  async stop() {
    const end = now();
    await this.client.send('Page.stopScreencast');
    const start = this.frames[0];
    const lines = this.frames.map((t, i) => {
      const next = this.frames[i + 1] ?? end;
      return `file 'frames/${String(i).padStart(6, '0')}.jpg'\nduration ${Math.max(0.001, next - t).toFixed(4)}`;
    });
    lines.push(`file 'frames/${String(this.frames.length - 1).padStart(6, '0')}.jpg'`);
    writeFileSync(`${this.dir}/frames.txt`, lines.join('\n'));
    execFileSync(`${COMPOSITOR}/ffmpeg`, [
      '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${this.dir}/frames.txt`,
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-fps_mode', 'cfr', '-r', '30',
      '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      `${this.dir}.mp4`,
    ], { env: { ...process.env, LD_LIBRARY_PATH: COMPOSITOR } });
    const meta = {
      name: this.name,
      duration: Number((end - start).toFixed(3)),
      viewport: this.page.viewportSize(),
      taps: this.taps.map((t) => Number((t - start).toFixed(3))),
      marks: Object.fromEntries(this.marks.map((m) => [m.label, { t: Number((m.at - start).toFixed(3)), ...(m.box && { box: m.box }) }])),
    };
    writeFileSync(`${this.dir}.json`, JSON.stringify(meta, null, 2));
    rmSync(`${this.dir}/frames`, { recursive: true, force: true });
    console.log(`  [${this.name}] ${this.frames.length} frames, ${meta.duration}s → ${this.dir}.mp4`);
    return meta;
  }
}

/**
 * A visible pointer for the recording, drawn by the page itself: a fingertip on
 * the phone, an arrow on the desktop. Never in the way of a click.
 */
export function pointerScript(kind) {
  const install = () => {
    if (document.getElementById('__demo_pointer')) return;
    const style = document.createElement('style');
    style.textContent = `
      #__demo_pointer { position: fixed; left: 0; top: 0; z-index: 2147483647; pointer-events: none; opacity: 0;
        transition: opacity .25s ease, scale .12s ease; }
      #__demo_pointer.touch { width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%;
        background: rgba(255,255,255,.28); border: 2px solid rgba(255,255,255,.9); box-shadow: 0 6px 24px rgba(0,0,0,.45); }
      #__demo_pointer.touch.down { scale: .78; background: rgba(255,255,255,.5); }
      #__demo_pointer.arrow { width: 26px; height: 26px; margin: -3px 0 0 -5px; filter: drop-shadow(0 3px 6px rgba(0,0,0,.5)); }
      #__demo_pointer.arrow.down { scale: .86; }
      .__demo_ripple { position: fixed; z-index: 2147483646; pointer-events: none; width: 64px; height: 64px; margin: -32px 0 0 -32px;
        border-radius: 50%; border: 3px solid rgba(255,255,255,.85); animation: __demo_ripple .55s ease-out forwards; }
      @keyframes __demo_ripple { from { scale: .3; opacity: 1; } to { scale: 1.5; opacity: 0; } }`;
    document.documentElement.appendChild(style);
    const el = document.createElement('div');
    el.id = '__demo_pointer';
    el.className = kind;
    if (kind === 'arrow') {
      el.innerHTML =
        '<svg viewBox="0 0 26 26" width="26" height="26"><path d="M5 2 L5 21 L10 16.5 L13.5 24 L17 22.5 L13.5 15 L20 15 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    }
    document.documentElement.appendChild(el);
    let hide;
    addEventListener('mousemove', (e) => {
      el.style.translate = `${e.clientX}px ${e.clientY}px`;
      el.style.opacity = '1';
      clearTimeout(hide);
      if (kind === 'touch') hide = setTimeout(() => (el.style.opacity = '0'), 1100);
    }, true);
    addEventListener('mousedown', (e) => {
      el.classList.add('down');
      const ripple = document.createElement('div');
      ripple.className = '__demo_ripple';
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      document.documentElement.appendChild(ripple);
      setTimeout(() => ripple.remove(), 700);
    }, true);
    addEventListener('mouseup', () => el.classList.remove('down'), true);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', install);
  else install();
}

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Moves the pointer along an eased path, at screen speed rather than all at once. */
export async function glide(page, x, y, ms = 520) {
  const from = page.__pointer ?? { x: page.viewportSize().width / 2, y: page.viewportSize().height * 0.7 };
  const steps = Math.max(8, Math.round(ms / 16));
  for (let i = 1; i <= steps; i++) {
    const k = ease(i / steps);
    await page.mouse.move(from.x + (x - from.x) * k, from.y + (y - from.y) * k);
    await page.waitForTimeout(16);
  }
  page.__pointer = { x, y };
}

/** Brings the element into view with a smooth scroll when it is not comfortably visible. */
export async function reveal(locator) {
  await locator.waitFor({ state: 'visible' });
  const moved = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const margin = 90;
    if (r.top >= margin && r.bottom <= innerHeight - margin) return false;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  });
  if (moved) await locator.page().waitForTimeout(900);
}

/** Scrolls the window smoothly by a distance, for a slow pan over a page. */
export async function pan(page, dy, ms = 1400) {
  await page.evaluate(([dy, ms]) => new Promise((done) => {
    const from = scrollY;
    const start = performance.now();
    const step = (now) => {
      const x = Math.min(1, (now - start) / ms);
      const k = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      scrollTo(0, from + dy * k);
      x < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  }), [dy, ms]);
}

/** A visible tap or click on the element: scroll to it, move there, press. */
export async function tap(locator, { pause = 260 } = {}) {
  const page = locator.page();
  await reveal(locator);
  const box = await locator.boundingBox();
  await glide(page, box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(pause);
  page.__rec?.taps.push(now());
  await page.mouse.down();
  await page.waitForTimeout(110);
  await page.mouse.up();
}

/** Types like a person, into the element after tapping it. */
export async function type(locator, text, delay = 42) {
  await tap(locator);
  await locator.page().keyboard.type(text, { delay });
}
