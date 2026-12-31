// The wall of text: a handful of rows that travel over a log of any length.
// Rows fall in, a light runs down to the line that matters, and that line catches fire.
// Everything that moves is a transform or an opacity. A click, a key or new text cuts it short.

const clamp = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x
const out = (x: number) => 1 - Math.pow(1 - clamp(x), 4)
const inOut = (x: number) => (x = clamp(x), x < .5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2)
const FALL = 640, RUN = 1400

const kind = (l: string) => /Exception|Error[: ]|\/(ERROR|FATAL)\]|Caused by|^#|Mixin apply/.test(l) ? 'bad' : /^\s*(at |\.\.\. \d)/.test(l) ? 'at' : /\/WARN\]/.test(l) ? 'warn' : ''
const plain = (l: string) => l.length > 400 ? l.slice(0, 400) : l || ' '

export class Wall {
  private rows: HTMLElement[] = []; private shown: number[] = []; private lines: string[] = ['']; private hot = 0; private raf = 0; private done?: () => void
  private h = 22; private n = 0; private started = 0; private quick = false; private sparks?: Sparks
  phase: 'empty' | 'moving' | 'lit' = 'empty'
  constructor(private box: HTMLElement, private track: HTMLElement, private fire: HTMLElement, private hotRow: HTMLElement, private beam: HTMLElement, canvas: HTMLCanvasElement) { this.sparks = new Sparks(canvas) }

  /** Puts a log on the wall. `hot` is the index of the line that proves it, or -1. */
  show(text: string, hot: number, still: boolean, burns = true): Promise<void> {
    this.stop(); this.lines = text.replace(/\r\n?/g, '\n').split('\n'); this.hot = hot; this.quick = still || !burns
    this.h = parseFloat(getComputedStyle(this.box).getPropertyValue('--row')) || 22
    this.n = Math.ceil(innerHeight / this.h) + 4
    while (this.rows.length < this.n) { const r = document.createElement('div'); r.className = 'row'; this.track.append(r); this.rows.push(r) }
    this.rows.forEach((r, i) => { r.hidden = i >= this.n }); this.shown = new Array(this.n).fill(-1)
    this.hotRow.textContent = hot >= 0 ? plain(this.lines[hot].trimStart()) : ''
    this.beam.style.transition = 'none'; this.box.dataset.phase = 'moving'; this.phase = 'moving'
    return new Promise(ok => { this.done = ok; this.started = performance.now(); if (still) this.end(); else { this.draw(0); this.raf = requestAnimationFrame(this.tick) } })
  }
  /** Skips to the end. */
  finish() { if (this.phase === 'moving') this.end() }
  clear() { this.stop(); this.phase = 'empty'; this.box.dataset.phase = 'empty'; this.lines = ['']; this.rows.forEach(r => { r.hidden = true }); this.hotRow.textContent = '' }
  private stop() { cancelAnimationFrame(this.raf); this.sparks?.stop(); const d = this.done; this.done = undefined; d?.() }
  private tick = () => { const t = performance.now() - this.started; if (t >= FALL * .7 + RUN + 30) return this.end(); this.draw(t); this.raf = requestAnimationFrame(this.tick) }
  private end() {
    cancelAnimationFrame(this.raf); this.beam.style.transition = 'opacity .4s ease-out'; this.draw(1e9); this.phase = 'lit'; this.box.dataset.phase = this.hot >= 0 ? 'lit' : 'calm'
    if (this.hot >= 0 && !this.quick) this.sparks?.start(); const d = this.done; this.done = undefined; d?.()
  }
  private draw(t: number) {
    const { n, h, lines } = this, half = innerHeight / 2, target = this.hot >= 0 ? this.hot : Math.min(lines.length - 1, Math.max(0, Math.round(lines.length * .5)))
    // the light starts at most 520 lines above the line that matters: more would only be a blur
    const start = Math.max(Math.min(half / h - 1, target), target - 520), run = inOut((t - FALL * .7) / RUN), at = start + (target - start) * run, ended = t > 1e8
    const first = Math.floor(at - half / h) - 1, light = clamp((t - FALL * .55) / 300) * (ended ? 0 : 1)
    for (let k = 0; k < n; k++) {
      const line = first + k, r = this.rows[((line % n) + n) % n], slot = ((line % n) + n) % n
      if (this.shown[slot] !== line) { this.shown[slot] = line; const l = lines[line]; r.textContent = l === undefined ? '' : plain(l); r.className = 'row ' + (l === undefined ? '' : kind(l)) }
      const y = half + (line - at) * h - h / 2, fall = ended ? 1 : out((t - (n - k) * 11) / (FALL * .8)), d = Math.abs(line - at)
      r.style.transform = `translate3d(0,${(y - (1 - fall) * (half * 1.5 + 80)).toFixed(2)}px,0)`
      const near = Math.exp(-d * d / 14), base = ended ? (line === this.hot ? 0 : .5) : .7
      r.style.opacity = (fall * (base + (1 - base) * near * light)).toFixed(3)
    }
    this.beam.style.opacity = light.toFixed(3)
    this.beam.style.transform = `translate3d(0,${half}px,0)`; this.fire.style.transform = `translate3d(0,${half}px,0)`
  }
  resize() { if (this.phase === 'lit') { this.h = parseFloat(getComputedStyle(this.box).getPropertyValue('--row')) || 22; const need = Math.ceil(innerHeight / this.h) + 4; if (need > this.n) { while (this.rows.length < need) { const r = document.createElement('div'); this.track.append(r); this.rows.push(r) } this.n = need } this.rows.forEach((r, i) => { r.hidden = i >= this.n }); this.shown.fill(-1); this.shown.length = this.n; this.draw(1e9) } }
}

/** Redstone dust: small squares that come off the burning line, slowly, and then no more. */
class Sparks {
  private raf = 0; private bits: { x: number; y: number; vx: number; vy: number; born: number; life: number; s: number }[] = []; private last = 0; private t0 = 0; private due = 0; private seed = 9
  constructor(private c: HTMLCanvasElement) {}
  private r() { this.seed = Math.imul(this.seed ^ (this.seed >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((this.seed ^ (this.seed >>> 13)) >>> 0) / 4294967296 }
  start() { const k = Math.min(devicePixelRatio || 1, 2), b = this.c.getBoundingClientRect(); this.c.width = b.width * k; this.c.height = b.height * k; this.bits = []; this.seed = 9; this.t0 = this.last = performance.now(); this.due = 0; this.raf = requestAnimationFrame(this.tick) }
  stop() { cancelAnimationFrame(this.raf); const g = this.c.getContext('2d'); g?.clearRect(0, 0, this.c.width, this.c.height) }
  private tick = () => {
    const now = performance.now(), dt = Math.min(.05, (now - this.last) / 1000), age = (now - this.t0) / 1000, g = this.c.getContext('2d')!, k = this.c.width / (this.c.clientWidth || 1), w = this.c.clientWidth, h = this.c.clientHeight; this.last = now
    const rate = age < .5 ? 90 : age < 7 ? 13 * (1 - age / 7) + 2 : 0; this.due += rate * dt
    while (this.due >= 1) { this.due--; this.bits.push({ x: Math.pow(this.r(), 1.4) * w * .9, y: h - 14 - this.r() * 8, vx: (this.r() - .4) * 16, vy: -(16 + this.r() * 46), born: now, life: 1100 + this.r() * 1700, s: this.r() < .2 ? 3 : 2 }) }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h)
    this.bits = this.bits.filter(b => now - b.born < b.life)
    for (const b of this.bits) { const a = (now - b.born) / b.life; b.vy *= 1 - .35 * dt; b.x += (b.vx + Math.sin((now - b.born) / 400 + b.vx) * 7) * dt; b.y += b.vy * dt; g.globalAlpha = Math.min(1, (1 - a) * 1.5); g.fillStyle = a < .2 ? '#ffd9b0' : a < .5 ? '#ff7a3c' : '#e0321a'; g.fillRect(b.x, b.y, b.s, b.s) }
    if (age < 7 || this.bits.length) this.raf = requestAnimationFrame(this.tick)
  }
}
