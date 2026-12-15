'use strict';
/* =========================== core: utils, save, audio =========================== */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtT = s => { s = Math.max(0, Math.ceil(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') };
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const TOUCH = matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches;

/* ---------- save ---------- */
const DEF = { xp: 0, kills: 0, deaths: 0, matches: 0, wins: 0, best: 0, hs: 0, gk: {},
  lo: { p: 'kr16', opt: 'dot', s: 'p9', l: 'frag', t: 'smoke', g: 'vest' },
  set: { sens: 1, ads: .8, fov: 90, vol: .8, q: TOUCH ? 'low' : 'med', inv: false, fps: false } };
let SAVE = JSON.parse(JSON.stringify(DEF));
try { const s = JSON.parse(localStorage.getItem('sod-save')); if (s) { SAVE = Object.assign(SAVE, s); SAVE.lo = Object.assign({}, DEF.lo, s.lo); SAVE.set = Object.assign({}, DEF.set, s.set) } } catch (e) {}
function persist() { try { localStorage.setItem('sod-save', JSON.stringify(SAVE)); localStorage.setItem('sod-best', String(SAVE.best)) } catch (e) {} }
const RANKS = ['Recruit', 'Private', 'Private First Class', 'Corporal', 'Sergeant', 'Staff Sergeant', 'Sergeant First Class', 'Master Sergeant', 'Warrant Officer', 'Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'Brigadier', 'General'];
const xpNeed = l => 800 + l * 350;
function rankOf(xp) { let l = 0, x = xp; while (x >= xpNeed(l)) { x -= xpNeed(l); l++ } return { l, x, need: xpNeed(l), name: RANKS[Math.min(RANKS.length - 1, Math.floor(l / 2))] } }

/* ---------- audio ---------- */
const AU = {
  ctx: null, master: null, muffle: null, verb: null, noise: null, ok: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = SAVE.set.vol;
    this.muffle = c.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 20000;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(this.muffle).connect(comp).connect(c.destination);
    // generated impulse response: a concrete yard
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (i < 900 ? .3 : 1) } }
    this.verb = c.createConvolver(); this.verb.buffer = ir; this.verbIn = c.createGain(); this.verbIn.gain.value = .32; this.verbIn.connect(this.verb).connect(this.master);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noise = nb;
    this.ok = true; if (c.state === 'suspended') c.resume().catch(() => {});
  },
  vol(v) { if (this.master) this.master.gain.value = v },
  listener(cam) {
    if (!this.ok) return; const L = this.ctx.listener, p = cam.position, f = V3(0, 0, -1).applyQuaternion(cam.quaternion), u = V3(0, 1, 0).applyQuaternion(cam.quaternion), t = this.ctx.currentTime;
    if (L.positionX) { L.positionX.setValueAtTime(p.x, t); L.positionY.setValueAtTime(p.y, t); L.positionZ.setValueAtTime(p.z, t); L.forwardX.setValueAtTime(f.x, t); L.forwardY.setValueAtTime(f.y, t); L.forwardZ.setValueAtTime(f.z, t); L.upX.setValueAtTime(u.x, t); L.upY.setValueAtTime(u.y, t); L.upZ.setValueAtTime(u.z, t) }
    else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z) }
  },
  // output node for a sound at a world position (null = in the player's head)
  out(pos, gain = 1, verb = .5) {
    const c = this.ctx, g = c.createGain(); g.gain.value = gain;
    if (pos) { const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 4; p.rolloffFactor = 1.1; p.maxDistance = 400; if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z } else p.setPosition(pos.x, pos.y, pos.z); g.connect(p).connect(this.master); const s = c.createGain(); s.gain.value = verb; g.connect(s).connect(this.verbIn) }
    else { g.connect(this.master); const s = c.createGain(); s.gain.value = verb * .6; g.connect(s).connect(this.verbIn) }
    return g;
  },
  burst(dst, t, dur, type, freq, q, vol, attack = .001, curve = 'exp', offs = 0) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || .7;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dst); s.start(t, offs || Math.random()); s.stop(t + dur + .05); return f;
  },
  tone(dst, t, dur, type, f0, f1, vol, attack = .002) {
    const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dst); o.start(t); o.stop(t + dur + .05);
  },
  // gunshot: crack + body + low thump, delayed by distance (speed of sound)
  shot(W, pos, dist = 0) {
    if (!this.ok) return; const c = this.ctx, sd = W.snd, far = clamp(dist / 120, 0, 1);
    const t = c.currentTime + (pos ? dist / 343 : 0), o = this.out(pos, pos ? 1.6 : .9, .35 + far * .5);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lerp(16000, 1800, far); lp.connect(o);
    if (sd.sup) { this.burst(lp, t, .09, 'bandpass', 1400, 1, .35 * sd.vol); this.tone(lp, t, .05, 'square', 180, 90, .06); return }
    this.burst(lp, t, .025 + sd.crack * .02, 'highpass', 3200, .5, .9 * sd.vol);
    this.burst(lp, t, sd.body, 'bandpass', sd.f, .9, 1.1 * sd.vol, .0015);
    this.burst(lp, t + .004, sd.body * 1.8, 'lowpass', sd.f * .45, .6, .8 * sd.vol, .004);
    this.tone(lp, t, .12 + sd.body * .4, 'sine', sd.th, sd.th * .5, .9 * sd.vol);
    if (sd.mech) this.burst(o, t + .06, .03, 'highpass', 5000, 2, .08);
  },
  dry(W) { if (!this.ok) return; const o = this.out(null, .5, .1), t = this.ctx.currentTime; this.burst(o, t, .03, 'highpass', 4200, 3, .4) },
  click(pos, f = 3000, v = .25, d = .025, delay = 0) { if (!this.ok) return; const o = this.out(pos, 1, .1); this.burst(o, this.ctx.currentTime + delay, d, 'bandpass', f, 4, v) },
  reload(W, total) { if (!this.ok) return; const k = [[.12, 2200, .3], [.35, 1500, .35], [total * .62, 2600, .4], [total * .85, 1800, .45]]; if (W.cls === 'sg') { for (let i = 0; i < 3; i++) this.click(null, 2000, .3, .04, i * .2) } else for (const [d, f, v] of k) this.click(null, f, v, .03, d) },
  bolt(delay = 0) { this.click(null, 1300, .45, .05, delay); this.click(null, 2400, .4, .04, delay + .18) },
  step(pos, loud = 1) { if (!this.ok) return; const o = this.out(pos, .35 * loud, .05); this.burst(o, this.ctx.currentTime, .07, 'lowpass', 900 + Math.random() * 500, .8, .6) },
  hit(head) { if (!this.ok) return; const o = this.out(null, .55, 0), t = this.ctx.currentTime; if (head) { this.tone(o, t, .18, 'triangle', 2600, 2400, .35); this.tone(o, t, .12, 'sine', 5200, 0, .12) } else this.tone(o, t, .045, 'sine', 1700, 1500, .3) },
  kill() { if (!this.ok) return; const o = this.out(null, .5, 0), t = this.ctx.currentTime; this.tone(o, t, .09, 'sine', 900, 0, .3); this.tone(o, t + .07, .16, 'sine', 1350, 0, .3) },
  boom(pos, dist) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime + dist / 343, o = this.out(pos, 3.2, .7), far = clamp(dist / 120, 0, 1);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = lerp(9000, 900, far); lp.connect(o);
    this.burst(lp, t, 1.6, 'lowpass', 500, .7, 1.4, .003); this.burst(lp, t, .35, 'bandpass', 1800, .6, .9); this.tone(lp, t, .9, 'sine', 70, 28, 1.2);
  },
  pop(pos, f = 600) { if (!this.ok) return; const o = this.out(pos, 1.2, .3); this.burst(o, this.ctx.currentTime, .25, 'bandpass', f, 1, .7) },
  hiss(pos) { if (!this.ok) return; const o = this.out(pos, .9, .2); this.burst(o, this.ctx.currentTime, 3.5, 'highpass', 2500, .4, .35, .2) },
  whiz(pos) { if (!this.ok) return; const o = this.out(pos, .7, 0), t = this.ctx.currentTime; const f = this.burst(o, t, .14, 'bandpass', 3500, 6, .5, .02); f.frequency.exponentialRampToValueAtTime(1200, t + .14) },
  ring(sec) { if (!this.ok) return; const o = this.out(null, .18, 0), t = this.ctx.currentTime; this.tone(o, t, sec, 'sine', 3600, 3400, .5, .01); this.muffle.frequency.cancelScheduledValues(t); this.muffle.frequency.setValueAtTime(380, t); this.muffle.frequency.exponentialRampToValueAtTime(20000, t + sec) },
  whistle(pos) { if (!this.ok) return; const o = this.out(pos, 1.4, .2), t = this.ctx.currentTime; this.tone(o, t, 1.6, 'sine', 1800, 500, .25, .3) },
  ui(f = 900) { if (!this.ok) return; const o = this.out(null, .25, 0); this.tone(o, this.ctx.currentTime, .05, 'sine', f, 0, .3) },
  melee(pos) { if (!this.ok) return; const o = this.out(pos, .8, .1), t = this.ctx.currentTime; const f = this.burst(o, t, .18, 'bandpass', 1800, 2, .4, .03); f.frequency.exponentialRampToValueAtTime(600, t + .18) },
};
