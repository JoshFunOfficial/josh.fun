/* =========================== local player: input, movement, weapons, view model =========================== */
let CAM;
const KEYS = {}, MOUSE = { l: false, r: false }, P = {
  slots: {}, slot: 1, ads: 0, fired: false, next: 0, rl: null, bolt: 0, pump: 0, equip: 0, kick: 0, recAcc: 0, lastShot: -9, bloom: 0, bob: 0, stepD: 0,
  sprint: false, crouchT: 0, leanT: 0, lean: 0, swayX: 0, swayY: 0, mdx: 0, mdy: 0, knife: 0, throwT: 0, breath: 4, shake: 0, modeI: { 1: 0, 2: 0 }, ground: true, medT: 0, deadCam: 0, landT: 0, nl: 0, nt: 0
};
const eyePos = () => CAM.position.clone();
const curId = () => P.slot === 3 ? 'knife' : P.slots[P.slot].id;
const curW = () => P.slot === 3 ? null : GUNS[P.slots[P.slot].id];
const curOpt = () => { const W = GUNS[P.slot === 1 ? ME.lo.p : ME.lo.s]; return P.slot === 3 || !W ? 'iron' : W.opts.includes(ME.lo.opt) ? ME.lo.opt : W.opts[0] };
const scoped = () => { const o = curOpt(); return P.slot !== 3 && (o === 'x3' || o === 'x8') && P.ads > .82 };
function shake(v) { P.shake = Math.min(1.5, P.shake + v) }
function onMeSpawn() {
  const lo = ME.lo;
  if (!GUNS[lo.p].opts.includes(lo.opt)) lo.opt = GUNS[lo.p].opts[0];
  P.slots = { 1: { id: lo.p, mag: GUNS[lo.p].mag, res: GUNS[lo.p].res }, 2: { id: lo.s, mag: GUNS[lo.s].mag, res: GUNS[lo.s].res } };
  P.slot = 1; P.ads = 0; P.rl = null; P.bolt = P.pump = 0; P.equip = .5; P.recAcc = 0; P.kick = 0; P.bloom = 0; P.knife = 0; P.throwT = 0; P.breath = 4; P.medT = 0;
  P.nl = lo.l === 'none' ? 0 : 1; P.nt = lo.t === 'none' ? 0 : lo.t === 'smoke' ? 1 : 2; P.lean = 0; P.deadCam = 0;
  ME.vel.set(0, 0, 0); setVM(lo.p, lo.opt); hudDead(false); AU.click(null, 1600, .3, .05);
}
function onMeSupply() { for (const s of [1, 2]) { const W = GUNS[P.slots[s].id]; P.slots[s].mag = W.mag; P.slots[s].res = W.res } P.nl = ME.lo.l === 'none' ? 0 : 1; P.nt = ME.lo.t === 'none' ? 0 : ME.lo.t === 'smoke' ? 1 : 2; hudNote('Resupplied', 'armour, ammo, grenades'); AU.reload(GUNS.kr16, 1) }

/* ---------- input ---------- */
const LOCKED = () => document.pointerLockElement === CANVAS;
function bindInput() {
  addEventListener('keydown', e => {
    if (G.st !== 'play') return;
    if (document.activeElement === $('#chatin')) return;
    const k = e.code; if (k === 'Tab') { e.preventDefault(); hudBoard(true); return }
    if ((k === 'Enter' || k === 'KeyT') && NET.online) { e.preventDefault(); openChat(); return }
    if (k === 'Escape') return;
    if (!KEYS[k]) onPress(k); KEYS[k] = true;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(k)) e.preventDefault();
  });
  addEventListener('keyup', e => { KEYS[e.code] = false; if (e.code === 'Tab') hudBoard(false) });
  addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; MOUSE.l = MOUSE.r = false });
  CANVAS.addEventListener('mousedown', e => {
    if (G.st !== 'play') return; if (!LOCKED() && !TOUCH) { lockPointer(); return }
    if (e.button === 0) { MOUSE.l = true; P.fired = false } if (e.button === 2) MOUSE.r = true;
  });
  addEventListener('mouseup', e => { if (e.button === 0) MOUSE.l = false; if (e.button === 2) MOUSE.r = false });
  addEventListener('contextmenu', e => { if (G.st === 'play') e.preventDefault() });
  addEventListener('mousemove', e => { if (G.st === 'play' && LOCKED()) look(e.movementX, e.movementY) });
  addEventListener('wheel', e => { if (G.st === 'play' && LOCKED() && ME && ME.alive) switchTo(P.slot === 1 ? 2 : 1) }, { passive: true });
  document.addEventListener('pointerlockchange', () => { if (G.st === 'play' && !LOCKED() && !TOUCH && !$('#chatin').matches(':focus') && !G.ending) openPause() });
}
function lockPointer() { try { const r = CANVAS.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch(() => CANVAS.requestPointerLock()) } catch (e) { CANVAS.requestPointerLock() } }
function look(dx, dy) {
  if (!ME || !ME.alive) return; const zoom = lerp(1, OPTICS[curOpt()].z, P.ads), s = .0021 * SAVE.set.sens * (P.ads > .5 ? lerp(1, SAVE.set.ads * zoom * 1.15, P.ads) : 1);
  ME.yaw -= dx * s; const dp = dy * s * (SAVE.set.inv ? -1 : 1); ME.pitch = clamp(ME.pitch - dp, -1.45, 1.45);
  if (dp > 0) P.recAcc = Math.max(0, P.recAcc - dp);
  P.mdx += dx; P.mdy += dy;
}
function onPress(k) {
  if (!ME || !ME.alive || M.over) return;
  if (k === 'KeyR') reload();
  else if (k === 'Digit1') switchTo(1); else if (k === 'Digit2') switchTo(2); else if (k === 'Digit3') switchTo(3);
  else if (k === 'KeyV') melee();
  else if (k === 'KeyG') throwNade('frag'); else if (k === 'KeyF') throwNade(ME.lo.t);
  else if (k === 'KeyH') useMed();
  else if (k === 'KeyB') { const W = curW(); if (W && W.modes.length > 1) { P.modeI[P.slot] = (P.modeI[P.slot] + 1) % W.modes.length; AU.click(null, 2600, .3, .02) } }
  else if (k === 'Space') jump();
}

/* ---------- weapons ---------- */
function switchTo(s) {
  if (s === P.slot || P.throwT > 0) return; P.slot = s; P.rl = null; P.equip = s === 2 ? .35 : s === 3 ? .25 : .5; P.ads = Math.min(P.ads, .2); P.bolt = P.pump = 0; P.recAcc = 0;
  ME.w = curId(); setVM(curId(), curOpt()); AU.click(null, 1100, .3, .04); AU.click(null, 2000, .25, .03, .15);
}
function reload() {
  const W = curW(); if (!W || P.rl || P.equip > 0) return; const s = P.slots[P.slot]; if (s.mag >= W.mag || s.res <= 0) return;
  if (W.shell) { P.rl = { shell: 1, t: W.rl + .25, tot: W.rl } } else { const t = s.mag > 0 ? W.rl : (W.rle || W.rl); P.rl = { t, tot: t } }
  P.sprint = false; AU.reload(W, P.rl.tot);
}
function tickReload(dt) {
  if (!P.rl) return; const W = curW(), s = P.slots[P.slot]; P.rl.t -= dt;
  if (P.rl.t > 0) return;
  if (P.rl.shell) { s.mag++; s.res--; AU.click(null, 1500, .35, .05); if (s.mag < W.mag && s.res > 0) P.rl = { shell: 1, t: W.rl, tot: W.rl }; else { P.rl = null; P.pump = .5; AU.click(null, 900, .4, .06, .1); AU.click(null, 1400, .4, .05, .3) } }
  else { const need = Math.min(W.mag - s.mag, s.res); s.mag += need; s.res -= need; P.rl = null }
}
const _fw = V3(), _rt = V3();
function camDir() { return V3(0, 0, -1).applyQuaternion(CAM.quaternion) }
function fire() {
  const W = curW(), s = P.slots[P.slot], id = s.id;
  if (s.mag <= 0) { AU.dry(W); P.fired = true; if (s.res > 0) reload(); return }
  if (P.rl && P.rl.shell) P.rl = null; else if (P.rl) return;
  s.mag--; P.next = NOW + 60 / W.rpm; P.lastShot = NOW; ME.lastFire = NOW; P.sprint = false;
  if (W.modes[0] === 'bolt') P.bolt = 60 / W.rpm; if (W.modes[0] === 'pump') P.pump = 60 / W.rpm;
  const sp = curSpread(W), o = CAM.position.clone(), fw = camDir(), up = V3(0, 1, 0).applyQuaternion(CAM.quaternion), rt = V3(1, 0, 0).applyQuaternion(CAM.quaternion);
  let end = null, hitAny = false;
  for (let i = 0; i < (W.pel || 1); i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * sp, d = fw.clone().addScaledVector(rt, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    const h = hitscan(o, d, 300, ME, true), pt = o.clone().addScaledVector(d, h.t);
    if (h.act) {
      emit('blood', pt, 6, 1.6, .5, .5);
      if (isEnemy(ME, h.act)) { const dmg = W.dmg * partMul(W, h.part) * falloff(W, h.t); NET.toHost({ t: 'hit', v: h.act.id, d: Math.round(dmg * 10) / 10, p: h.part, w: id }); hitAny = h.part === 'head' ? 'h' : hitAny || 'b' }
    } else if (h.w) impact(pt, h.w.n, h.w.ground, h.w.b && h.w.b.m && h.w.b.m.startsWith('cont') ? 'metal' : '');
    if (i === 0) end = pt;
  }
  if (hitAny) { hitMarker(hitAny === 'h'); AU.hit(hitAny === 'h') }
  // tracer from roughly the muzzle
  const mz = o.clone().addScaledVector(fw, .6).addScaledVector(rt, .1 * (1 - P.ads)).addScaledVector(up, -.08 * (1 - P.ads));
  if (Math.random() < .6) tracer(mz, end, W.pel ? .6 : 1);
  AU.shot(W, null, 0); muzzleWorld(mz, W.cls === 'sr' ? 1.4 : 1);
  VM.flashT = .045; VM.flash.material.rotation = Math.random() * 6;
  // recoil
  const k = W.rec[0] * (P.ads > .5 ? .72 : 1) * (ME.crouch > .5 ? .82 : 1) * (1 + P.bloom * .3);
  ME.pitch = Math.min(1.45, ME.pitch + k); P.recAcc += k * .75; ME.yaw += rnd(-1, 1) * W.rec[1] + W.rec[1] * .25;
  P.kick = Math.min(1.6, P.kick + (W.cls === 'sr' || W.cls === 'sg' ? 1.4 : .6)); P.bloom = Math.min(1, P.bloom + .14); shake(W.cls === 'sr' ? .25 : .05);
  NET.toHost({ t: 'shot', id: ME.id, e: [+end.x.toFixed(2), +end.y.toFixed(2), +end.z.toFixed(2)], w: id, n: W.pel ? 1 : 0 });
  if (W.modes[0] === 'bolt') AU.bolt(.35); if (W.modes[0] === 'pump') { AU.click(null, 900, .4, .06, .32); AU.click(null, 1400, .4, .05, .5) }
}
function curSpread(W) {
  const sp = Math.hypot(ME.vel.x, ME.vel.z), base = lerp(W.sp[0], W.sp[1], P.ads), mv = W.mv * Math.min(1.5, sp / 4.4) * (1 - P.ads * .5);
  let s = base + mv + P.bloom * W.sp[0] * .25; if (!P.ground) s += W.sp[0] * 1.2; if (ME.crouch > .5) s *= .78; if (W.pel) s = Math.max(s, W.sp[1] * (P.ads > .5 ? .85 : 1));
  return s;
}
function melee() {
  if (P.knife > 0 || P.throwT > 0) return; P.knife = .55; P.rl = null; AU.melee(null);
  const o = CAM.position.clone(), fw = camDir(); let best = null, bd = 9;
  for (const a of ACT.values()) { if (!a.alive || a === ME) continue; const c = V3((a.rpos || a.pos).x, (a.rpos || a.pos).y + eyeH(a) - .4, (a.rpos || a.pos).z), d = c.distanceTo(o); if (d > 2.3) continue; const dir = V3().subVectors(c, o).normalize(); if (dir.dot(fw) < .75 || !losClear(o, c)) continue; if (d < bd) { bd = d; best = a } }
  if (best && isEnemy(ME, best)) { const f = V3(-Math.sin(best.ryaw ?? best.yaw), 0, -Math.cos(best.ryaw ?? best.yaw)), back = f.dot(V3().subVectors(best.rpos || best.pos, ME.pos).setY(0).normalize()) > .35; NET.toHost({ t: 'hit', v: best.id, d: back ? 120 : 55, p: back ? 'body' : 'body', w: 'knife' }); hitMarker(back); emit('blood', headPos(best).setY(headPos(best).y - .4), 10, 2, .5, .5); AU.hit(back) }
}
function throwNade(type) {
  if (!type || type === 'none' || P.throwT > 0 || P.knife > 0) return; const isL = type === 'frag'; if (isL ? P.nl <= 0 : P.nt <= 0) { AU.dry(); return }
  if (isL) P.nl--; else P.nt--; P.throwT = .5; P.rl = null;
  setTimeout(() => {
    if (!ME || !ME.alive) return; const fw = camDir(), o = CAM.position.clone().addScaledVector(fw, .5), v = fw.clone().multiplyScalar(type === 'frag' ? 15 : 14).add(V3(0, 2.6, 0)).add(V3(ME.vel.x * .6, 0, ME.vel.z * .6));
    const id = Math.random().toString(36).slice(2, 9); spawnNade(type, o, v, ME.id, id); AU.click(null, 700, .3, .1);
    NET.toHost({ t: 'nade', id, ty: type, p: [o.x, o.y, o.z], v: [v.x, v.y, v.z], o: ME.id });
  }, 220);
}
function useMed() { if (ME.lo.g !== 'medkit' || ME.med <= 0 || ME.hp >= 100 || P.medT > 0) return; ME.med--; P.medT = 2; NET.toHost({ t: 'heal' }); AU.click(null, 900, .4, .2); hudNote('Medkit', '+70 health') }
function jump() { if (P.ground && ME.crouch < .5 && !P.rl?.shell) { ME.vel.y = 5.3; P.ground = false; AU.step(null, .7) } }

/* ---------- per-frame player update ---------- */
function updatePlayer(dt) {
  if (!ME) return;
  if (!ME.alive) { updateDeadCam(dt); return }
  const W = curW(), sl = P.slots[P.slot];
  // timers
  P.equip = Math.max(0, P.equip - dt); P.bolt = Math.max(0, P.bolt - dt); P.pump = Math.max(0, P.pump - dt); P.knife = Math.max(0, P.knife - dt); P.throwT = Math.max(0, P.throwT - dt); P.medT = Math.max(0, P.medT - dt);
  P.bloom = Math.max(0, P.bloom - dt * 2.2); P.kick = Math.max(0, P.kick - dt * 9);
  tickReload(dt);
  // movement intent
  const fwd = (KEYS.KeyW || KEYS.ArrowUp ? 1 : 0) - (KEYS.KeyS || KEYS.ArrowDown ? 1 : 0) + TIN.my, str = (KEYS.KeyD || KEYS.ArrowRight ? 1 : 0) - (KEYS.KeyA || KEYS.ArrowLeft ? 1 : 0) + TIN.mx;
  const wantCrouch = KEYS.KeyC || KEYS.ControlLeft || TIN.crouch;
  if (wantCrouch) ME.crouch = Math.min(1, ME.crouch + dt * 6);
  else if (ME.crouch > 0 && !overlapAny(ME.pos.x - .3, ME.pos.y + 1.2, ME.pos.z - .3, ME.pos.x + .3, ME.pos.y + 1.8, ME.pos.z + .3)) ME.crouch = Math.max(0, ME.crouch - dt * 6);
  const adsWant = (MOUSE.r || TIN.ads) && P.slot !== 3 && !P.rl && P.throwT <= 0 && P.knife <= 0 && P.equip <= 0;
  const holdBreath = scoped() && KEYS.ShiftLeft;
  P.sprint = (KEYS.ShiftLeft || KEYS.ShiftRight || TIN.sprint) && fwd > .3 && !adsWant && ME.crouch < .3 && P.ground && !(MOUSE.l && W);
  const adsT = (W ? W.ads : .2) * (ME.lo.g === 'adren' ? .8 : 1);
  P.ads = clamp(P.ads + (adsWant ? 1 : -1) * dt / adsT, 0, 1);
  let speed = 4.4 * (W ? W.spd : 1.08) * (ME.lo.g === 'adren' ? 1.1 : 1);
  if (P.sprint) speed *= 1.5; if (ME.crouch > .5) speed *= .52; speed *= lerp(1, .55, P.ads); if (P.medT > 0) speed *= .7;
  _fw.set(-Math.sin(ME.yaw), 0, -Math.cos(ME.yaw)); _rt.set(Math.cos(ME.yaw), 0, -Math.sin(ME.yaw));
  const wish = V3().addScaledVector(_fw, fwd).addScaledVector(_rt, str); if (wish.lengthSq() > 1) wish.normalize();
  const acc = P.ground ? 11 : 1.8, tv = wish.multiplyScalar(speed);
  ME.vel.x = lerp(ME.vel.x, tv.x, Math.min(1, acc * dt)); ME.vel.z = lerp(ME.vel.z, tv.z, Math.min(1, acc * dt)); ME.vel.y -= 16 * dt;
  const wasG = P.ground, vy = ME.vel.y;
  P.ground = moveBody(ME.pos, ME.vel, dt, .32, lerp(1.75, 1.2, ME.crouch));
  if (P.ground && !wasG && vy < -4) { P.landT = Math.min(1, -vy / 10); AU.step(null, 1.2) }
  // lean
  const lw = (KEYS.KeyE ? 1 : 0) - (KEYS.KeyQ ? 1 : 0); let lmax = 1;
  if (lw) { const side = V3(Math.cos(ME.yaw) * lw, 0, -Math.sin(ME.yaw) * lw), h = rayWorld(V3(ME.pos.x, ME.pos.y + eyeH(ME), ME.pos.z), side, .7); if (h) lmax = clamp((h.t - .25) / .45, 0, 1) }
  P.lean = lerp(P.lean, lw * lmax, Math.min(1, dt * 9)); ME.lean = P.lean;
  // footsteps
  const hs = Math.hypot(ME.vel.x, ME.vel.z);
  if (P.ground && hs > 1) { P.stepD += hs * dt; P.bob += hs * dt * (P.sprint ? 1.9 : 2.2); if (P.stepD > (P.sprint ? 2.4 : 1.9)) { P.stepD = 0; if (ME.crouch < .5) AU.step(null, P.sprint ? .9 : .55) } }
  // firing
  if (W && (MOUSE.l || TIN.fire) && P.equip <= 0 && P.throwT <= 0 && P.knife <= 0 && P.bolt <= 0 && P.pump <= 0 && NOW >= P.next && !P.sprint) {
    const mode = W.modes[P.modeI[P.slot] % W.modes.length];
    if (mode === 'auto' || !P.fired) { fire(); P.fired = true }
  } else if (P.slot === 3 && (MOUSE.l || TIN.fire) && !P.fired) { melee(); P.fired = true }
  if (!MOUSE.l && !TIN.fire) P.fired = false;
  // recoil recovery
  if (P.recAcc > 0) { const r = Math.min(P.recAcc, dt * (NOW - P.lastShot > .12 ? 1.4 : .25)); ME.pitch -= r; P.recAcc -= r }
  // hold breath
  if (holdBreath && P.breath > 0) P.breath -= dt; else P.breath = Math.min(4, P.breath + dt * .6);
  // camera
  const eye = eyeH(ME) - P.landT * .12; P.landT = Math.max(0, P.landT - dt * 3);
  const bobA = P.ground ? Math.min(1, hs / 4.4) * (1 - P.ads * .85) : 0;
  CAM.position.set(ME.pos.x + _rt.x * P.lean * .42, ME.pos.y + eye + Math.abs(Math.sin(P.bob)) * .035 * bobA - Math.abs(P.lean) * .06, ME.pos.z + _rt.z * P.lean * .42);
  let sx = 0, sy = 0; if (scoped()) { const amp = curOpt() === 'x8' ? .0075 : .003, b = holdBreath && P.breath > 0 ? .15 : 1; sx = Math.sin(NOW * .9) * amp * b + Math.sin(NOW * 2.3) * amp * .3 * b; sy = Math.sin(NOW * 1.3) * amp * .7 * b }
  const shk = P.shake * P.shake; P.shake = Math.max(0, P.shake - dt * 1.8);
  CAM.rotation.set(ME.pitch + sy + rnd(-1, 1) * shk * .02, ME.yaw + sx + rnd(-1, 1) * shk * .02, -P.lean * .14 + Math.sin(P.bob * .5) * .004 * bobA);
  // fov
  const hf = SAVE.set.fov * Math.PI / 180, vf = 2 * Math.atan(Math.tan(hf / 2) / CAM.aspect), z = lerp(1, OPTICS[curOpt()].z, P.slot === 3 ? 0 : P.ads), spr = P.sprint ? 1.04 : 1;
  const nf = 2 * Math.atan(Math.tan(vf / 2) * z * spr) * 180 / Math.PI; if (Math.abs(CAM.fov - nf) > .01) { CAM.fov = nf; CAM.updateProjectionMatrix() }
  updateVM(dt, hs);
  // send state
  P.sendT = (P.sendT || 0) - dt;
  if (P.sendT <= 0 && NET.online && !NET.host) { P.sendT = 1 / 20; NET.toHost({ t: 'st', p: [+ME.pos.x.toFixed(2), +ME.pos.y.toFixed(2), +ME.pos.z.toFixed(2)], y: +ME.yaw.toFixed(3), pi: +ME.pitch.toFixed(3), c: +ME.crouch.toFixed(2), w: ME.w, v: [+ME.vel.x.toFixed(1), +ME.vel.z.toFixed(1)], l: +P.lean.toFixed(2) }, true) }
}

/* ---------- view model animation ---------- */
function updateVM(dt, hs) {
  if (!VM.gun) return; const g = VM.gun, W = curW(), id = curId();
  const sc = scoped(); VM.root.visible = !sc; $('#scope').hidden = !sc; if (sc) drawScope(curOpt());
  P.swayX = lerp(P.swayX, clamp(-P.mdx * .0009, -.05, .05), Math.min(1, dt * 10)); P.swayY = lerp(P.swayY, clamp(P.mdy * .0009, -.05, .05), Math.min(1, dt * 10)); P.mdx = P.mdy = 0;
  const a = P.ads, bob = P.ground ? Math.min(1, hs / 4.4) : 0, sp = P.sprint ? 1 : 0;
  P.spr = lerp(P.spr || 0, sp, Math.min(1, dt * 8));
  const pos = V3().lerpVectors(VM.base, VM.adsP, a);
  pos.x += Math.sin(P.bob) * .012 * bob * (1 - a * .9) + P.swayX * (1 - a * .7) + P.spr * .05;
  pos.y += Math.abs(Math.cos(P.bob)) * .012 * bob * (1 - a * .9) - P.swayY * (1 - a * .7) - P.spr * .04 + Math.sin(NOW * 1.6) * .002 * (1 - a);
  pos.z += P.kick * (W && W.slot === 2 ? .035 : .05) * (1 - a * .4);
  let rx = P.kick * .07 * (1 - a * .5) - P.swayY * 1.2, ry = P.swayX * 1.5 + P.spr * .9, rz = -P.spr * .35 + P.lean * .1;
  // equip / reload / throw / knife / bolt / pump poses
  if (P.equip > 0) { const t = P.equip / .5; pos.y -= t * t * .25; rx -= t * .6 }
  if (P.rl) { const t = P.rl.shell ? .5 : 1 - P.rl.t / P.rl.tot, k = Math.sin(clamp(t, 0, 1) * Math.PI); pos.y -= k * .06; rx += k * .22; rz += k * .5; pos.x -= k * .02; const mg = g.getObjectByName('mag'); if (mg) mg.position.y = .02 - (t > .2 && t < .65 ? Math.sin((t - .2) / .45 * Math.PI) * .25 : 0) }
  else { const mg = g.getObjectByName('mag'); if (mg) mg.position.y = .02 }
  if (P.throwT > 0) { const t = 1 - P.throwT / .5, k = Math.sin(t * Math.PI); pos.y -= k * .2; rx -= k * .5 }
  if (P.knife > 0) { const t = 1 - P.knife / .55, k = Math.sin(Math.min(1, t * 1.8) * Math.PI); if (id === 'knife') { pos.x -= k * .14; pos.z -= k * .2; ry += k * 1.2; rz += k * .6 } else { pos.y -= k * .1; pos.z -= k * .12; rx -= k * .4 } }
  if (P.bolt > 0) { const b = g.getObjectByName('bolt'), t = 1 - P.bolt / (60 / W.rpm), k = t > .2 && t < .8 ? Math.sin((t - .2) / .6 * Math.PI) : 0; if (b) b.position.z = .1 - .05 + k * .09; rz += k * .25; pos.y -= k * .02 }
  if (P.pump > 0) { const pm = g.getObjectByName('pump'), t = 1 - P.pump / (W.shell ? 60 / W.rpm : .5), k = Math.sin(clamp(t * 1.4 - .15, 0, 1) * Math.PI); if (pm) pm.userData.z0 ??= pm.position.z, pm.position.z = pm.userData.z0 + k * .09 }
  if (P.medT > 0) { pos.y -= .12; rx -= .3 }
  g.position.copy(pos); g.rotation.set(rx, ry, rz);
  // muzzle flash on the view model
  if (VM.flashT > 0) { VM.flashT -= dt; g.updateMatrixWorld(true); const m = g.localToWorld(g.userData.muzzle.clone()); VM.flash.position.copy(m); VM.flash.visible = true; VM.light.position.copy(m); VM.light.intensity = 6 } else { VM.flash.visible = false; VM.light.intensity = 0 }
  VM.cam.fov = lerp(60, 44, a * (sc ? 0 : 1)); VM.cam.aspect = CAM.aspect; VM.cam.updateProjectionMatrix();
}
let scopeKind = '';
function drawScope(k) {
  if (scopeKind === k) return; scopeKind = k; const el = $('#scope');
  const ret = k === 'x8' ? '<line x1="0" y1="500" x2="460" y2="500"/><line x1="540" y1="500" x2="1000" y2="500"/><line x1="500" y1="540" x2="500" y2="1000"/><line x1="500" y1="0" x2="500" y2="460"/><line x1="460" y1="500" x2="540" y2="500" stroke-width="1"/><line x1="500" y1="460" x2="500" y2="540" stroke-width="1"/>' + [1, 2, 3, 4].map(i => `<line x1="${494}" y1="${500 + i * 14}" x2="506" y2="${500 + i * 14}" stroke-width="1"/>`).join('')
    : '<path d="M500 520 L482 556 M500 520 L518 556" stroke-width="2.4" fill="none"/><line x1="500" y1="520" x2="500" y2="640" stroke-width="2.4"/><circle cx="500" cy="500" r="2.6" fill="#ff3b1d" stroke="none"/>';
  el.innerHTML = `<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%"><defs><mask id="sm"><rect width="1000" height="1000" fill="#fff"/><circle cx="500" cy="500" r="330" fill="#000"/></mask><radialGradient id="sg"><stop offset=".82" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient></defs><circle cx="500" cy="500" r="331" fill="url(#sg)"/><rect x="-2000" y="-2000" width="5000" height="5000" fill="#050505" mask="url(#sm)"/><g stroke="#0a0a0a" stroke-width="2">${ret}</g></svg>`;
}

/* ---------- death camera ---------- */
let KILLER = null;
function updateDeadCam(dt) {
  P.deadCam += dt; const t = Math.min(1, P.deadCam / .6);
  const base = V3(ME.pos.x, ME.pos.y + lerp(eyeH(ME), .35, t * t), ME.pos.z); CAM.position.copy(base);
  if (KILLER && KILLER.model && P.deadCam > .9) { const tp = headPos(KILLER), m = new THREE.Matrix4().lookAt(CAM.position, tp, V3(0, 1, 0)), q = new THREE.Quaternion().setFromRotationMatrix(m); CAM.quaternion.slerp(q, Math.min(1, dt * 3)) }
  else CAM.rotation.set(ME.pitch * (1 - t) + t * .2, ME.yaw, t * .5);
  VM.root.visible = false; $('#scope').hidden = true;
}
