/* =========================== match: actors, damage, modes, bots =========================== */
const MODES = { tdm: { n: 'Team deathmatch', s: 'TDM', team: 1, d: 'Two squads. First to the kill limit wins.' }, hp: { n: 'Hardpoint', s: 'HARDPOINT', team: 1, d: 'Hold the marked zone to score. It moves every minute.' }, ffa: { n: 'Free for all', s: 'FFA', team: 0, d: 'Everyone for themselves. First to the kill limit wins.' } };
const DIFF = [{ n: 'Recruit', react: .8, err: .12, turn: 3.2, spread: 3.6, burst: [2, 4], see: .85 }, { n: 'Regular', react: .5, err: .07, turn: 5.5, spread: 2.5, burst: [3, 6], see: 1 }, { n: 'Veteran', react: .3, err: .035, turn: 9, spread: 1.7, burst: [4, 8], see: 1.15 }];
const BOTNAMES = ['Hale', 'Okafor', 'Brandt', 'Novak', 'Reyes', 'Lindqvist', 'Tanaka', 'Moreau', 'Kowalski', 'Adeyemi', 'Varga', 'Castillo', 'Petrov', 'Nakamura', 'Duarte', 'Ferris', 'Ibarra', 'Sato', 'Keane', 'Mbeki', 'Rask', 'Volkov', 'Quint', 'Ortega'];
const BOTGUNS = ['kr16', 'kr16', 'vks47', 'br308', 'mpk9', 'vx45', 'hl60', 'b870', 'sas12', 'm14', 'mpk9', 'kr16'];
const ACT = new Map(); let M = null, ME = null, NOW = 0;
const LIMITS = { tdm: { 1: 15, 2: 25, 4: 45, 6: 65 }, ffa: { 4: 15, 6: 20, 8: 25, 12: 30 }, hp: 150 };

function newActor(id, name, team, bot, lo) {
  return { id, name, team, bot: !!bot, lo: { ...lo }, pos: V3(0, 0, 0), vel: V3(), yaw: 0, pitch: 0, crouch: 0, lean: 0, hp: 100, ar: 0, alive: false, deadT: 0, w: lo.p, k: 0, d: 0, as: 0, sc: 0, hs: 0, streak: 0, best: 0, prot: 0, dmgBy: {}, lastFire: -9, sup: 0, med: 0, healT: 0, blind: 0, buf: [], skin: Math.random() * 5 | 0, zt: 0 };
}
const isEnemy = (a, b) => a !== b && (M.mode === 'ffa' || a.team !== b.team);
const teamMode = () => MODES[M.mode].team;

/* ---------- host: setup ---------- */
// humans: [{id, name, team?, lo}]
function hostCreateMatch(S, humans) {
  const m = { mode: S.mode, size: S.size, diff: S.diff, light: S.light, bots: S.bots !== false, time: S.mode === 'ffa' ? 480 : 600, score: [0, 0], zone: { i: 0, t: 60, hold: -1, cont: 0 }, over: false, lim: S.mode === 'hp' ? LIMITS.hp : LIMITS[S.mode][S.size] || 30, name: S.name || '' };
  const roster = []; let bi = 0; const names = [...BOTNAMES].sort(() => Math.random() - .5);
  if (MODES[S.mode].team) {
    const t = [0, 0]; humans.forEach((h, i) => { const team = h.team ?? (t[0] <= t[1] ? 0 : 1); t[team]++; roster.push({ id: h.id, name: h.name, team, bot: 0, lo: h.lo }) });
    if (m.bots) for (const team of [0, 1]) while (t[team] < S.size) { t[team]++; roster.push({ id: 'b' + (++bi), name: names[bi % names.length], team, bot: 1, lo: botLoadout() }) }
  } else {
    humans.forEach((h, i) => roster.push({ id: h.id, name: h.name, team: i % 2, bot: 0, lo: h.lo }));
    if (m.bots) while (roster.length < S.size) { const i = roster.length; roster.push({ id: 'b' + (++bi), name: names[bi % names.length], team: i % 2, bot: 1, lo: botLoadout() }) }
  }
  m.roster = roster; return m;
}
function botLoadout() { const p = pick(BOTGUNS); return { p, opt: p === 'm14' || p === 'br308' ? 'x3' : 'dot', s: pick(['p9', 'p9', 'r357', 'mp18']), l: 'frag', t: pick(['smoke', 'flash']), g: pick(['vest', 'vest', 'helmet']) } }

/* ---------- everyone: apply a match + roster ---------- */
function applyMatch(m, myId) {
  for (const a of ACT.values()) killSoldierModel(a); ACT.clear(); NADES.splice(0).forEach(n => SCENE.remove(n.m)); SMOKES.length = 0;
  M = { ...m, score: [...m.score], zone: { ...m.zone }, shells: [], recon: [0, 0], t0: NOW, ended: false };
  for (const r of m.roster) addRosterActor(r, myId);
  ME = ACT.get(myId) || null; if (ME) ME.me = true;
  setZoneMesh();
}
function addRosterActor(r, myId) { const a = newActor(r.id, r.name, r.team, r.bot, r.lo); a.k = r.k || 0; a.d = r.d || 0; a.sc = r.sc || 0; a.as = r.as || 0; a.me = r.id === myId; ACT.set(a.id, a); buildSoldier(a); a.model.visible = false; if (r.bot) a.ai = newAI(); return a }
function rosterList() { return [...ACT.values()].map(a => ({ id: a.id, name: a.name, team: a.team, bot: a.bot ? 1 : 0, lo: a.lo, k: a.k, d: a.d, sc: a.sc, as: a.as })) }

/* ---------- host: spawning ---------- */
function chooseSpawn(a) {
  let cands = M.mode === 'ffa' ? [...SPAWNS[0], ...SPAWNS[1], [-20, -24], [20, 24], [0, -28], [0, 28], [-24, 6], [24, -6], [36, -22], [-36, 22]] : SPAWNS[a.team];
  const foes = [...ACT.values()].filter(o => o.alive && isEnemy(a, o));
  const scored = cands.map(([x, z]) => {
    let md = 99, seen = 0; const p = V3(x, 1.6, z);
    for (const f of foes) { const d = Math.hypot(f.pos.x - x, f.pos.z - z); md = Math.min(md, d); if (d < 45 && losClear(headPos(f), p)) seen++ }
    const mates = [...ACT.values()].filter(o => o.alive && o !== a && !isEnemy(a, o) && Math.hypot(o.pos.x - x, o.pos.z - z) < 1.2).length;
    return { x, z, s: Math.min(md, 40) - seen * 30 - mates * 20 + Math.random() * 6 };
  }).sort((p, q) => q.s - p.s);
  const b = scored[0]; return [b.x + rnd(-.6, .6), b.z + rnd(-.6, .6)];
}
function hostSpawn(a) {
  const [x, z] = chooseSpawn(a), yaw = Math.atan2(x, z) + Math.PI * 0 + (x < 0 ? 0 : 0); // face the middle
  const face = Math.atan2(x, z);
  const lo = a.lo; a.ar = lo.g === 'vest' ? 60 : 0;
  NET.bcast({ t: 'spawn', id: a.id, p: [x, 0, z], y: face, hp: 100, ar: a.ar });
}
function onSpawn(m) {
  const a = ACT.get(m.id); if (!a) return;
  a.pos.set(...m.p); a.vel.set(0, 0, 0); a.yaw = m.y; a.pitch = 0; a.hp = m.hp; a.ar = m.ar; a.alive = true; a.deadT = 0; a.prot = 2.2; a.dieT = 0; a.crouch = 0; a.dmgBy = {}; a.healT = 0; a.blind = 0; a.buf = [];
  a.w = a.lo.p; a.med = a.lo.g === 'medkit' ? 2 : 0; a.nl = a.lo.l === 'none' ? 0 : 1; a.nt = a.lo.t === 'none' ? 0 : a.lo.t === 'smoke' ? 1 : 2; a.rpos = a.pos.clone(); a.ryaw = a.yaw;
  if (a.model) { a.model.visible = !a.me; a.model.rotation.set(0, 0, 0) }
  if (a.bot) { a.ai = newAI(); a.bw = botWeapon(a.lo.p) }
  if (a.me) onMeSpawn();
}

/* ---------- host: damage and kills ---------- */
function hostDamage(v, dmg, att, wpn, part, from) {
  if (!M || M.over || !v || !v.alive) return;
  if (v.prot > 0 && att !== v) return;
  if (att && att !== v && !isEnemy(att, v)) return;
  if (part === 'head') { if (v.lo.g === 'helmet') dmg *= .6 }
  else if (v.ar > 0 && part !== 'blast') { const soak = Math.min(v.ar, dmg * .55); v.ar -= soak; dmg -= soak }
  else if (v.ar > 0) { const soak = Math.min(v.ar, dmg * .35); v.ar -= soak; dmg -= soak }
  v.hp -= dmg; v.lastHit = NOW; v.healT = 0; if (att && att !== v) v.dmgBy[att.id] = NOW;
  const f = from || (att ? att.pos : v.pos);
  if (v.bot && att && att !== v) { const ai = v.ai; ai.lastSeen = att.pos.clone(); ai.lastSeenT = NOW; ai.alert = NOW; if (!ai.tgt) ai.turnTo = att.pos.clone() }
  if (v.hp <= 0) { v.hp = 0; hostKill(v, att, wpn, part === 'head') }
  else NET.bcast({ t: 'hp', id: v.id, hp: Math.round(v.hp), ar: Math.round(v.ar), f: [f.x, f.z], a: att && att.id });
}
function hostKill(v, att, wpn, hs) {
  v.alive = false; v.d++; v.streak = 0; v.deadT = 0;
  const ev = { t: 'kill', v: v.id, k: att ? att.id : null, w: wpn, hs: hs ? 1 : 0, as: [] };
  if (att && att !== v) {
    att.k++; att.sc += 100 + (hs ? 25 : 0); if (hs) att.hs++; att.streak++; att.best = Math.max(att.best, att.streak);
    if (teamMode() && M.mode === 'tdm') M.score[att.team]++;
    for (const id in v.dmgBy) { const o = ACT.get(id); if (o && o !== att && NOW - v.dmgBy[id] < 7) { o.as++; o.sc += 40; ev.as.push(id) } }
    if (STREAKS[att.streak]) ev.st = att.streak;
  } else if (att === v) { v.sc = Math.max(0, v.sc - 50) }
  NET.bcast(ev);
  if (ev.st) hostStreak(att, ev.st);
  checkEnd();
}
function hostStreak(a, k) {
  if (k === 3) { M.recon[a.team] = NOW + 20; if (M.mode === 'ffa') a.recon = NOW + 20; NET.bcast({ t: 'recon', id: a.id, team: a.team, u: 20 }) }
  if (k === 5) { a.ar = 100; a.hp = 100; NET.bcast({ t: 'supply', id: a.id, hp: 100, ar: 100 }) }
  if (k === 7) {
    const foes = [...ACT.values()].filter(o => o.alive && isEnemy(a, o)), list = [];
    for (let i = 0; i < 8; i++) { const f = foes.length ? foes[i % foes.length].pos : V3(rnd(-30, 30), 0, rnd(-20, 20)); list.push([f.x + rnd(-5, 5), f.z + rnd(-5, 5), 2.2 + i * .7]) }
    for (const [x, z, d] of list) M.shells.push({ p: V3(x, 0, z), t: d, own: a.id });
    NET.bcast({ t: 'arty', id: a.id, l: list });
  }
}
function explodeAt(p, owner, kind) {
  if (!NET.host) return; const att = ACT.get(owner) || null;
  const R = kind === 'arty' ? 8 : 7, max = kind === 'arty' ? 220 : 160;
  for (const v of ACT.values()) {
    if (!v.alive) continue; const c = V3(v.pos.x, v.pos.y + .9, v.pos.z), d = c.distanceTo(p); if (d > R) continue;
    if (!losClear(V3(p.x, p.y + .35, p.z), c) && !losClear(V3(p.x, p.y + .35, p.z), headPos(v))) continue;
    const dmg = max * Math.pow(1 - d / R, 1.25); if (dmg < 4) continue;
    hostDamage(v, dmg, att, kind === 'arty' ? 'artillery' : 'frag', 'blast', p);
  }
}
function checkEnd() {
  if (M.over) return; let win = null;
  if (M.mode === 'ffa') { const top = [...ACT.values()].sort((a, b) => b.k - a.k)[0]; if (top && top.k >= M.lim) win = top.id }
  else if (M.score[0] >= M.lim) win = 0; else if (M.score[1] >= M.lim) win = 1;
  if (win === null && M.time <= 0) { if (M.mode === 'ffa') win = [...ACT.values()].sort((a, b) => b.k - a.k || b.sc - a.sc)[0].id; else win = M.score[0] === M.score[1] ? -1 : M.score[0] > M.score[1] ? 0 : 1 }
  if (win !== null) { M.over = true; NET.bcast({ t: 'end', win, r: rosterList(), s: M.score }) }
}

/* ---------- host: per-frame match logic ---------- */
let snapT = 0;
function hostTick(dt) {
  if (!M || M.over) return;
  M.time -= dt; if (M.time <= 0) { M.time = 0; checkEnd() }
  for (const a of ACT.values()) {
    if (!a.alive) { a.deadT += dt; if (a.deadT > (a.bot ? 4.5 : 4) && !M.over) { a.deadT = -99; hostSpawn(a) } continue }
    if (a.prot > 0) a.prot -= dt;
    if (a.healing > 0) { const h = Math.min(a.healing, 35 * dt); a.healing -= h; a.hp = Math.min(100, a.hp + h); a.hpDirty = 1 }
    else if (NOW - (a.lastHit || -99) > 6 && a.hp < 100) { a.hp = Math.min(100, a.hp + 22 * dt); a.hpDirty = 1 }
    if (a.hpDirty && (a.hp >= 100 || Math.random() < dt * 4)) { a.hpDirty = 0; NET.bcast({ t: 'hp', id: a.id, hp: Math.round(a.hp), ar: Math.round(a.ar), heal: 1 }) }
    if (a.blind > 0) a.blind -= dt;
    if (a.bot) botTick(a, dt);
  }
  // hardpoint
  if (M.mode === 'hp') {
    const Z = M.zone; Z.t -= dt;
    if (Z.t <= 0) { Z.i = (Z.i + 1) % ZONES.length; Z.t = 60; NET.bcast({ t: 'zone', i: Z.i }) }
    const [zx, zz] = ZONES[Z.i], inz = [0, 0];
    for (const a of ACT.values()) if (a.alive && Math.hypot(a.pos.x - zx, a.pos.z - zz) < 5 && a.pos.y < 3.2) inz[a.team]++;
    Z.cont = inz[0] && inz[1] ? 1 : 0; Z.hold = Z.cont ? -1 : inz[0] ? 0 : inz[1] ? 1 : -1;
    if (Z.hold >= 0) { Z.acc = (Z.acc || 0) + dt; if (Z.acc >= 1) { Z.acc -= 1; M.score[Z.hold]++; for (const a of ACT.values()) if (a.alive && a.team === Z.hold && Math.hypot(a.pos.x - zx, a.pos.z - zz) < 5) { a.sc += 10; a.zt++ } checkEnd() } } else Z.acc = 0;
  }
  // artillery
  for (let i = M.shells.length - 1; i >= 0; i--) { const s = M.shells[i]; s.t -= dt; if (s.t <= 0) { M.shells.splice(i, 1); explodeAt(s.p, s.own, 'arty') } }
  snapT -= dt;
  if (snapT <= 0 && NET.peers.size) { snapT = 1 / 15; NET.snap() }
}
function snapMsg() {
  const a = []; for (const o of ACT.values()) a.push([o.id, +o.pos.x.toFixed(2), +o.pos.y.toFixed(2), +o.pos.z.toFixed(2), +o.yaw.toFixed(3), +o.pitch.toFixed(3), +o.crouch.toFixed(2), o.w, o.alive ? 1 : 0, +o.vel.x.toFixed(1), +o.vel.z.toFixed(1), o.k, o.d, o.sc, o.as]);
  return { t: 'snap', a, s: M.score, tm: Math.round(M.time * 10) / 10, z: [M.zone.i, M.zone.hold, M.zone.cont, Math.round(M.zone.t)] };
}

/* ---------- messages the host handles (from any player, including itself) ---------- */
function hostMsg(from, m) {
  if (!M) return; const a = ACT.get(from);
  switch (m.t) {
    case 'st': if (a && a.alive && from !== ME?.id) { a.pos.set(m.p[0], m.p[1], m.p[2]); a.yaw = m.y; a.pitch = m.pi; a.crouch = m.c; a.w = m.w; a.vel.set(m.v[0], 0, m.v[1]); a.lean = m.l || 0; a.buf.push([NOW, a.pos.clone(), a.yaw, a.pitch, a.crouch]); if (a.buf.length > 20) a.buf.shift() } break;
    case 'hit': { const v = ACT.get(m.v); if (!a || !a.alive || !v) break; const W = GUNS[m.w]; const cap = m.w === 'knife' ? 120 : W ? W.dmg * W.hs * (W.pel || 1) * 1.05 : 0; if (m.d > cap) break; if (a.prot > 0) a.prot = 0; hostDamage(v, m.d, a, m.w, m.p, a.pos); break }
    case 'shot': if (a) { a.lastFire = NOW; a.prot = 0 } NET.relay(m, from); break;
    case 'nade': if (a) { if (m.ty === 'frag') a.nl = 0; else a.nt = Math.max(0, (a.nt || 0) - 1) } NET.relay(m, from); break;
    case 'heal': if (a && a.alive && a.med > 0) { a.med--; a.healing = 70 } break;
    case 'lo': if (a) { a.lo = m.lo; NET.bcast({ t: 'lo', id: a.id, lo: m.lo }) } break;
    case 'chat': NET.bcast({ t: 'chat', n: a ? a.name : '?', tm: a ? a.team : 0, m: String(m.m).slice(0, 80) }); break;
  }
}

/* ---------- messages every player handles ---------- */
function clientMsg(m) {
  switch (m.t) {
    case 'match': startMatchClient(m.m); break;
    case 'roster': { if (!M) break; const ids = new Set(m.r.map(r => r.id)); for (const [id, a] of ACT) if (!ids.has(id)) { killSoldierModel(a); ACT.delete(id) } for (const r of m.r) if (!ACT.has(r.id)) addRosterActor(r, ME?.id); break }
    case 'snap': if (!M || NET.host) break; M.score = m.s; M.time = m.tm; M.zone.i = m.z[0]; M.zone.hold = m.z[1]; M.zone.cont = m.z[2]; M.zone.t = m.z[3];
      for (const r of m.a) { const a = ACT.get(r[0]); if (!a) continue; a.k = r[11]; a.d = r[12]; a.sc = r[13]; a.as = r[14]; if (a.me) continue; const p = V3(r[1], r[2], r[3]); a.pos.copy(p); a.yaw = r[4]; a.pitch = r[5]; a.crouch = r[6]; a.w = r[7]; a.vel.set(r[9], 0, r[10]); if (!r[8] && a.alive) { a.alive = false; a.dieT = 0 } a.buf.push([NOW, p, r[4], r[5], r[6]]); if (a.buf.length > 20) a.buf.shift() } break;
    case 'spawn': onSpawn(m); break;
    case 'hp': { const a = ACT.get(m.id); if (!a) break; const lost = a.hp - m.hp; a.hp = m.hp; a.ar = m.ar; if (a.me && !m.heal && lost > 0) onMeHurt(lost, m.f); if (!a.me && m.a === ME?.id && !m.heal) hitMarker(false); break }
    case 'kill': onKill(m); break;
    case 'shot': onRemoteShot(m); break;
    case 'nade': { const a = ACT.get(m.o); if (m.o === ME?.id) break; spawnNade(m.ty, V3(...m.p), V3(...m.v), m.o, m.id); break }
    case 'zone': if (M) { M.zone.i = m.i; M.zone.t = 60; setZoneMesh(); hudNote('Hardpoint moved', ''); AU.ui(500) } break;
    case 'recon': if (M) { M.recon[m.team] = NOW + m.u; const a = ACT.get(m.id); if (a && M.mode === 'ffa') a.recon = NOW + m.u; if (a && (a.me || (!isEnemy(a, ME || a)))) hudNote('Recon drone up', ''); else hudNote('Enemy recon drone', '') } break;
    case 'supply': { const a = ACT.get(m.id); if (a) { a.hp = m.hp; a.ar = m.ar; if (a.me) onMeSupply() } break }
    case 'arty': { const a = ACT.get(m.id); hudNote(a && a.me ? 'Artillery inbound' : (a && ME && !isEnemy(a, ME) ? 'Friendly artillery' : 'Enemy artillery incoming'), ''); for (const [x, z, d] of m.l) { if (!NET.host) M.shells.push({ p: V3(x, 0, z), t: d, own: m.id, fx: 1 }); ARTY.push({ p: V3(x, 0, z), t: d, w: 0 }) } break }
    case 'lo': { const a = ACT.get(m.id); if (a) a.lo = m.lo; break }
    case 'chat': hudChat(m.n, m.m, m.tm); break;
    case 'end': onEnd(m); break;
  }
}
const ARTY = [];
function tickArty(dt) {
  for (let i = ARTY.length - 1; i >= 0; i--) { const s = ARTY[i]; s.t -= dt; if (!s.w && s.t < 1.4) { s.w = 1; AU.whistle(V3(s.p.x, 30, s.p.z)) } if (s.t <= 0) { ARTY.splice(i, 1); boomFX('frag', V3(s.p.x, .1, s.p.z), CAM.position); shake(Math.max(0, 1 - CAM.position.distanceTo(s.p) / 30) * 1.2) } }
  if (!NET.host && M) for (let i = M.shells.length - 1; i >= 0; i--) { M.shells[i].t -= dt; if (M.shells[i].t <= 0) M.shells.splice(i, 1) }
}

/* ---------- smoke volumes (for sight lines) ---------- */
const SMOKES = [];
function smokeBlocks(a, b) {
  for (const s of SMOKES) {
    if (NOW - s.t0 < 1.2 || NOW > s.t1) continue; const R = 4.2, d = V3().subVectors(b, a), L = d.length(); d.divideScalar(L);
    const c = V3(s.p.x, s.p.y + 1.4, s.p.z), oc = V3().subVectors(c, a), t = clamp(oc.dot(d), 0, L), cl = a.clone().addScaledVector(d, t);
    if (cl.distanceTo(c) < R) return true;
  }
  return false;
}
function nadeExplode(n) {
  n.done = true; SCENE.remove(n.m); const p = n.pos.clone();
  boomFX(n.type, p, CAM.position);
  if (n.type === 'frag') { shake(Math.max(0, 1 - CAM.position.distanceTo(p) / 22)); explodeAt(p, n.owner, 'frag') }
  else if (n.type === 'smoke') { SMOKES.push({ p, t0: NOW, t1: NOW + 16 }); let k = 0; const iv = setInterval(() => { for (let j = 0; j < 3; j++) smokePuff(p, 3.4); if (++k > 9) clearInterval(iv) }, 160) }
  else if (n.type === 'flash') {
    if (ME && ME.alive) { const e = eyePos(), d = e.distanceTo(p); if (d < 22 && losClear(e, V3(p.x, p.y + .2, p.z))) { const look = V3(0, 0, -1).applyQuaternion(CAM.quaternion), face = look.dot(V3().subVectors(p, e).normalize()); const s = Math.max(0, (1 - d / 22)) * (face > .2 ? 1 : face > -.3 ? .55 : .25) * 4.5; if (s > .3) flashMe(s) } }
    if (NET.host) for (const b of ACT.values()) if (b.bot && b.alive) { const e = headPos(b), d = e.distanceTo(p); if (d < 18 && losClear(e, V3(p.x, p.y + .2, p.z))) { const f = V3(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)), dd = V3().subVectors(p, e).setY(0).normalize(); b.blind = Math.max(b.blind, (1 - d / 18) * (f.dot(dd) > .2 ? 4 : 1.8)) } }
  }
}
function tickNades(dt) { for (let i = NADES.length - 1; i >= 0; i--) { const n = NADES[i]; stepNade(n, dt); n.t -= dt; if (n.t <= 0 && !n.done) nadeExplode(n); if (n.done) NADES.splice(i, 1) } }

/* ---------- hitscan: world + actors ---------- */
function hitscan(o, d, maxT, shooter, useR) {
  const w = rayWorld(o, d, maxT); let t = w ? w.t : maxT, act = null, part = null;
  for (const a of ACT.values()) { if (a === shooter || !a.alive) continue; const r = rayActor(o, d, a, t, useR ? (a.rpos || a.pos) : a.pos); if (r) { t = r.t; act = a; part = r.part } }
  return { t, act, part, w: act ? null : w };
}
function falloff(W, d) { const [r1, r2, mn] = W.rng; return d <= r1 ? 1 : d >= r2 ? mn : lerp(1, mn, (d - r1) / (r2 - r1)) }
function partMul(W, part) { return part === 'head' ? W.hs : part === 'legs' ? .85 : 1 }

/* ---------- bots (host only) ---------- */
function newAI() { return { pt: Math.random() * .2, tgt: null, seen: 0, lastSeen: null, lastSeenT: -99, path: null, pi: 0, goal: null, repath: 0, sd: 1, sdT: 0, ex: 0, ey: 0, stuckT: 0, lastP: V3(), nadeCD: 8 + rnd(8), crT: 0, alert: -99, turnTo: null, role: Math.random() } }
function botWeapon(id) { const W = GUNS[id]; return { id, mag: W.mag, rl: 0, next: 0, burst: 0, pause: 0 } }
function perceive(b) {
  const D = DIFF[M.diff], ai = b.ai, eye = headPos(b), fw = V3(-Math.sin(b.yaw), 0, -Math.cos(b.yaw));
  if (b.blind > 0) { ai.tgt = null; return }
  const range = (LIGHT === 'night' ? 46 : 80) * D.see; let best = null, bd = 1e9;
  for (const e of ACT.values()) {
    if (!e.alive || !isEnemy(b, e)) continue; const hp = headPos(e), dv = V3().subVectors(hp, eye), d = dv.length(); if (d > range) continue;
    const dir = dv.clone().setY(0).normalize(), inFov = fw.dot(dir) > .42 || d < 4, heard = NOW - e.lastFire < .9 && d < (e.sup ? 12 : 48);
    if (!inFov && !heard) continue;
    const chest = V3(e.pos.x, e.pos.y + eyeH(e) - .35, e.pos.z), vis = (losClear(eye, hp) || losClear(eye, chest)) && !smokeBlocks(eye, hp);
    if (vis && inFov) { if (d < bd) { bd = d; best = e } }
    else if (heard || (vis && !inFov)) { ai.lastSeen = e.pos.clone(); ai.lastSeenT = NOW; if (!ai.tgt) ai.turnTo = e.pos.clone() }
  }
  if (best) { if (ai.tgt !== best.id) { ai.tgt = best.id; ai.seen = 0; const e = DIFF[M.diff].err; ai.ex = (Math.random() < .5 ? -1 : 1) * e * rnd(1.4, 2.6); ai.ey = rnd(-e, e) * 1.6 } ai.lastSeen = best.pos.clone(); ai.lastSeenT = NOW }
  else ai.tgt = null;
}
function botGoal(b) {
  const ai = b.ai;
  if (M.mode === 'hp' && ai.role < .72) { const [zx, zz] = ZONES[M.zone.i]; return V3(zx + rnd(-3.5, 3.5), 0, zz + rnd(-3.5, 3.5)) }
  if (ai.lastSeen && NOW - ai.lastSeenT < 9) return ai.lastSeen.clone();
  // roam: favour the middle and the enemy side
  for (let k = 0; k < 10; k++) { const c = pick(NAV.cells), p = cellPos(c); const side = M.mode === 'ffa' ? 0 : (b.team === 0 ? 1 : -1); if (Math.random() < .6 && p.x * side < -18) continue; return p }
  return cellPos(pick(NAV.cells));
}
function botTick(b, dt) {
  const D = DIFF[M.diff], ai = b.ai, W = GUNS[b.bw.id], eye = headPos(b);
  ai.pt -= dt; if (ai.pt <= 0) { ai.pt = .15 + Math.random() * .07; perceive(b) }
  const tgt = ai.tgt ? ACT.get(ai.tgt) : null; if (tgt && !tgt.alive) ai.tgt = null;
  let want = V3(), speed = 0, aimYaw = b.yaw, aimPitch = 0, fighting = false;
  // --- movement ---
  if (tgt && ai.tgt) {
    fighting = true; ai.seen += dt; const to = V3().subVectors(tgt.pos, b.pos).setY(0), d = to.length(); to.normalize();
    ai.sdT -= dt; if (ai.sdT <= 0) { ai.sd = Math.random() < .5 ? -1 : 1; ai.sdT = rnd(.5, 1.5); ai.crT = M.diff > 0 && Math.random() < .25 + M.diff * .1 ? rnd(.8, 2) : 0 }
    want.set(-to.z * ai.sd, 0, to.x * ai.sd);
    const ideal = W.cls === 'sg' ? 6 : W.cls === 'smg' ? 12 : W.cls === 'sr' || W.cls === 'dmr' ? 30 : 20;
    if (d > ideal * 1.4) want.addScaledVector(to, 1.2); else if (d < ideal * .4) want.addScaledVector(to, -.8);
    speed = ai.crT > 0 ? 0 : 2.6; ai.path = null;
    const h = headPos(tgt), aim = V3(tgt.pos.x, tgt.pos.y + eyeH(tgt) - (M.diff === 2 && Math.random() < .5 ? .02 : .35), tgt.pos.z);
    const dv = V3().subVectors(aim, eye); aimYaw = Math.atan2(-dv.x, -dv.z) + ai.ex; aimPitch = Math.atan2(dv.y, Math.hypot(dv.x, dv.z)) + ai.ey;
    const k = Math.exp(-dt * (1.6 + M.diff * .9)); ai.ex *= k; ai.ey *= k; if (Math.abs(ai.ex) < D.err * .3) ai.ex = rnd(-1, 1) * D.err * .3;
  } else {
    ai.repath -= dt;
    if (!ai.path || ai.pi >= ai.path.length || ai.repath <= 0) { ai.goal = botGoal(b); ai.path = findPath(b.pos, ai.goal) || []; ai.pi = 0; ai.repath = rnd(5, 9) }
    const wp = ai.path[ai.pi];
    if (wp) { const to = V3(wp.x - b.pos.x, 0, wp.z - b.pos.z), d = to.length(); if (d < .7) ai.pi++; else { want.copy(to).divideScalar(d); speed = NOW - ai.lastSeenT < 9 ? 4.2 : 5.2 } }
    aimYaw = speed ? Math.atan2(-want.x, -want.z) : b.yaw; aimPitch = 0;
    if (ai.turnTo && NOW - ai.alert < 2.5) { const dv = V3().subVectors(ai.turnTo, b.pos); aimYaw = Math.atan2(-dv.x, -dv.z); speed = Math.min(speed, 2.5) } else ai.turnTo = null;
    ai.crT = 0;
    // stuck check
    ai.stuckT += dt; if (ai.stuckT > 1.4) { if (speed && b.pos.distanceTo(ai.lastP) < .35) { ai.path = null; ai.lastSeen = null } ai.stuckT = 0; ai.lastP.copy(b.pos) }
    // grenade at last known position
    ai.nadeCD -= dt;
    if (ai.lastSeen && NOW - ai.lastSeenT < 3 && ai.nadeCD <= 0 && b.nl > 0 && Math.random() < .4) { const d = Math.hypot(ai.lastSeen.x - b.pos.x, ai.lastSeen.z - b.pos.z); if (d > 9 && d < 26) botThrow(b, ai.lastSeen); ai.nadeCD = rnd(12, 22) }
  }
  b.crouch = lerp(b.crouch, ai.crT > 0 ? 1 : 0, Math.min(1, dt * 8)); if (ai.crT > 0) ai.crT -= dt;
  // turn
  const tr = D.turn * (fighting ? 1 : .8) * dt, dy = angDiff(b.yaw, aimYaw); b.yaw += clamp(dy, -tr, tr); b.pitch += clamp(aimPitch - b.pitch, -tr, tr);
  // physics
  if (want.lengthSq() > 0) want.normalize();
  const acc = Math.min(1, dt * 10); b.vel.x = lerp(b.vel.x, want.x * speed, acc); b.vel.z = lerp(b.vel.z, want.z * speed, acc); b.vel.y -= 18 * dt;
  b.ground = moveBody(b.pos, b.vel, dt, .32, lerp(1.75, 1.2, b.crouch));
  b.rpos = b.pos; b.ryaw = b.yaw; b.rpitch = b.pitch;
  // footsteps
  const sp = Math.hypot(b.vel.x, b.vel.z); if (sp > 2.8 && b.ground) { b.stepT = (b.stepT || 0) + dt * sp; if (b.stepT > 1.9) { b.stepT = 0; AU.step(b.pos, sp / 5) } }
  // --- shooting ---
  const bw = b.bw; bw.next -= dt;
  if (bw.rl > 0) { bw.rl -= dt; if (bw.rl <= 0) bw.mag = W.mag; return }
  if (bw.mag <= 0) { bw.rl = W.rle || W.rl * W.mag * .3 || 2.5; return }
  if (!fighting) { if (bw.mag < W.mag * .4 && Math.random() < dt) bw.rl = W.rl; return }
  if (ai.seen < D.react || b.blind > 0) return;
  const err = Math.abs(angDiff(b.yaw, aimYaw)); if (err > .16) return;
  if (bw.pause > 0) { bw.pause -= dt; return }
  if (bw.next > 0) return;
  const dist = tgt.pos.distanceTo(b.pos); if (W.cls === 'sg' && dist > 26) return;
  botFire(b, W, D);
  bw.next = 60 / W.rpm * (W.modes[0] === 'semi' ? rnd(1.2, 2) : 1); bw.mag--;
  if (W.modes[0] === 'auto') { if (--bw.burst <= 0) { bw.burst = Math.round(rnd(...D.burst)) * (dist < 12 ? 2 : 1); bw.pause = rnd(.2, .55) * (dist > 30 ? 1.6 : 1) } }
}
function botFire(b, W, D) {
  const eye = headPos(b), base = V3(-Math.sin(b.yaw) * Math.cos(b.pitch), Math.sin(b.pitch), -Math.cos(b.yaw) * Math.cos(b.pitch));
  const moving = Math.hypot(b.vel.x, b.vel.z) > .5, sp = (moving ? W.sp[0] * .55 : W.sp[1] * 3 + .006) * D.spread, pel = W.pel || 1;
  let end = null;
  for (let i = 0; i < pel; i++) {
    const d = base.clone(); d.x += rnd(-sp, sp); d.y += rnd(-sp, sp) * .7; d.z += rnd(-sp, sp); d.normalize();
    const h = hitscan(eye, d, 250, b, false);
    if (h.act) { const dmg = W.dmg * partMul(W, h.part) * falloff(W, h.t); hostDamage(h.act, dmg, b, b.bw.id, h.part, b.pos) }
    if (i === 0) end = eye.clone().addScaledVector(d, h.t);
  }
  b.lastFire = NOW; b.prot = 0;
  NET.bcast({ t: 'shot', id: b.id, e: [+end.x.toFixed(2), +end.y.toFixed(2), +end.z.toFixed(2)], w: b.bw.id, n: 1 });
}
function botThrow(b, at) {
  const from = headPos(b), dx = at.x - from.x, dz = at.z - from.z, R = Math.hypot(dx, dz), th = .6, v = Math.min(19, Math.sqrt(9.8 * R / Math.sin(2 * th)) * .95);
  const vel = V3(dx / R * v * Math.cos(th), v * Math.sin(th), dz / R * v * Math.cos(th)), id = Math.random().toString(36).slice(2, 9);
  b.nl = 0; NET.bcast({ t: 'nade', id, ty: 'frag', p: [from.x, from.y, from.z], v: [vel.x, vel.y, vel.z], o: b.id });
}

/* ---------- interpolation for remote actors ---------- */
function interpActors(dt) {
  const rt = NOW - .1;
  for (const a of ACT.values()) {
    if (a.me) { a.rpos = a.pos; a.ryaw = a.yaw; a.rpitch = a.pitch; continue }
    if (a.bot && NET.host) continue;
    const B = a.buf; if (!a.alive || B.length < 2) { a.rpos = a.rpos || a.pos.clone(); if (a.alive) a.rpos.copy(a.pos); a.ryaw = a.yaw; a.rpitch = a.pitch; continue }
    let i = B.length - 1; while (i > 0 && B[i - 1][0] > rt) i--;
    const p = B[Math.max(0, i - 1)], q = B[i]; const t = q[0] === p[0] ? 1 : clamp((rt - p[0]) / (q[0] - p[0]), 0, 1);
    if (!a.rpos || a.rpos === a.pos) a.rpos = V3();
    a.rpos.lerpVectors(p[1], q[1], t); a.ryaw = p[2] + angDiff(p[2], q[2]) * t; a.rpitch = lerp(p[3], q[3], t);
    if (a.rpos.distanceTo(a.pos) > 6) a.rpos.copy(a.pos);
  }
}
