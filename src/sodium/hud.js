/* =========================== HUD: feed, notes, radar, board, damage, tags =========================== */
function hudNote(t, s) { const d = document.createElement('div'); d.innerHTML = esc(t) + (s ? '<small>' + esc(s) + '</small>' : ''); $('#notes').append(d); setTimeout(() => d.remove(), 2400); while ($('#notes').children.length > 4) $('#notes').firstChild.remove() }
function hudChat(n, m, tm) { const d = document.createElement('div'); d.innerHTML = (n ? `<b style="color:${tm === 1 ? 'var(--iron)' : tm === 0 ? 'var(--ash)' : 'var(--na2)'}">${esc(n)}</b> ` : '<b>·</b> ') + esc(m); $('#chat').append(d); setTimeout(() => d.remove(), 8000); while ($('#chat').children.length > 6) $('#chat').firstChild.remove() }
const WNAME = id => id === 'knife' ? 'Knife' : id === 'frag' ? 'Frag' : id === 'artillery' ? 'Artillery' : GUNS[id] ? GUNS[id].n : id || '';
function feedName(a) { if (!a) return '<span>?</span>'; const c = M.mode === 'ffa' ? (a.me ? 'me' : 't1') : 't' + a.team + (a.me ? ' me' : ''); return `<span class="${c}">${esc(a.name)}</span>` }
function onKill(m) {
  const v = ACT.get(m.v), k = m.k ? ACT.get(m.k) : null; if (!v) return;
  if (!NET.host || !v.bot) { v.alive = false } v.dieT = 0; v.dieDir = Math.random() < .5 ? 1 : -1; v.dieSide = rnd(-1, 1);
  if (!NET.host) { v.d++; if (k && k !== v) { k.k++ } }
  const d = document.createElement('div'); d.innerHTML = (k && k !== v ? feedName(k) + ` <em>${esc(WNAME(m.w))}</em>${m.hs ? ' <em class="hs">HEADSHOT</em>' : ''} ` : `<em>${k === v ? 'SELF' : 'DOWN'}</em> `) + feedName(v); $('#feed').append(d); setTimeout(() => d.remove(), 6000); while ($('#feed').children.length > 6) $('#feed').firstChild.remove();
  if (k && k.me && v !== k) { hitMarker(true, true); AU.kill(); hudNote(m.hs ? 'Headshot' : 'Eliminated', '+' + (100 + (m.hs ? 25 : 0))); STAT.k++; if (m.hs) STAT.hs++; STAT.streak++; STAT.best = Math.max(STAT.best, STAT.streak); if (m.st) hudNote(STREAKS[m.st].n, STREAKS[m.st].d) }
  if (ME && m.as && m.as.includes(ME.id)) hudNote('Assist', '+40');
  if (v.me) { STAT.d++; STAT.streak = 0; KILLER = k && k !== v ? k : null; hudDead(true, k && k !== v ? `${esc(k.name)} <b>${esc(WNAME(m.w))}</b>${m.hs ? ' · headshot' : ''}` : 'You took yourself out'); VM.root.visible = false; MOUSE.l = MOUSE.r = false; P.rl = null; AU.muffle.frequency.setTargetAtTime(600, AU.ctx.currentTime, .05); setTimeout(() => AU.ok && AU.muffle.frequency.setTargetAtTime(20000, AU.ctx.currentTime, .3), 3500) }
}
const STAT = { k: 0, d: 0, hs: 0, streak: 0, best: 0 };
function hudDead(on, by) { $('#dead').hidden = !on; if (on) { $('#deadby').innerHTML = by || ''; $('#hurt').style.opacity = 0 } }
function hitMarker(head, kill) { const h = $('#hm'); h.className = kill ? 'k' : head ? 'h' : ''; h.style.transition = 'none'; h.style.opacity = 1; h.offsetWidth; h.style.transition = 'opacity .35s'; h.style.opacity = 0 }
function onMeHurt(lost, f) {
  $('#hurt').style.opacity = clamp(1 - ME.hp / 100, .15, .9); shake(Math.min(.5, lost / 60));
  if (f) { const ang = Math.atan2(f[0] - ME.pos.x, f[1] - ME.pos.z), rel = ang - Math.atan2(-Math.sin(ME.yaw), -Math.cos(ME.yaw)); const d = document.createElement('div'); d.className = 'dmg'; d.style.transform = `rotate(${-rel}rad)`; $('#dmgs').append(d); setTimeout(() => d.style.opacity = 0, 500); setTimeout(() => d.remove(), 1200) }
  if (AU.ok) { const o = AU.out(null, .5, 0), t = AU.ctx.currentTime; AU.burst(o, t, .12, 'lowpass', 300, 1, .7) }
}
function flashMe(s) { const el = $('#flash'); el.style.transition = 'none'; el.style.opacity = Math.min(1, s / 2.2 + .3); el.offsetWidth; el.style.transition = `opacity ${s.toFixed(1)}s ease-in`; el.style.opacity = 0; AU.ring(s) }
function onRemoteShot(m) {
  const a = ACT.get(m.id); if (!a || a.me) return; a.lastFire = NOW; a.sup = 0;
  const W = GUNS[m.w]; if (!W) return; const mz = muzzleOf(a), e = V3(...m.e), dist = CAM.position.distanceTo(mz);
  AU.shot(W, mz, dist); if (Math.random() < .7) tracer(mz, e, W.pel ? .6 : 1); muzzleWorld(mz, .8);
  if (!m.n || Math.random() < .5) { const n = V3().subVectors(mz, e).normalize(); emit('spark', e, 3, 2, .2, .8); emit('dust', e, 1, .5, .7, .3) }
  // bullet passing close to me
  if (ME && ME.alive && isEnemy(a, ME)) { const d = V3().subVectors(e, mz), L = d.length(); d.divideScalar(L); const t = clamp(V3().subVectors(CAM.position, mz).dot(d), 0, L), c = mz.clone().addScaledVector(d, t); if (c.distanceTo(CAM.position) < 2.2 && t > 3) AU.whiz(c) }
  if (ME && isEnemy(a, ME)) a.ping = NOW;
}
function onEnd(m) {
  if (!M || M.ended) return; M.over = true; M.ended = true; G.ending = true;
  const meA = ME; let res = 'DRAW', win = false;
  if (M.mode === 'ffa') { const order = m.r.sort((a, b) => b.k - a.k || b.sc - a.sc), pl = order.findIndex(r => r.id === ME.id) + 1; win = pl === 1; res = win ? 'VICTORY' : ordinal(pl) + ' PLACE' }
  else if (m.win === -1) res = 'DRAW'; else { win = m.win === ME.team; res = win ? 'VICTORY' : 'DEFEAT' }
  const mine = m.r.find(r => r.id === ME.id) || { k: STAT.k, d: STAT.d, sc: 0, as: 0 };
  const xp = { 'Score': mine.sc, 'Match bonus': 250, [win ? 'Win bonus' : 'Played']: win ? 500 : 0 }, total = Object.values(xp).reduce((a, b) => a + b, 0);
  const before = rankOf(SAVE.xp); SAVE.xp += total; SAVE.kills += mine.k; SAVE.deaths += mine.d; SAVE.matches++; if (win) SAVE.wins++; SAVE.hs += STAT.hs; SAVE.best = Math.max(SAVE.best, mine.sc); persist();
  const after = rankOf(SAVE.xp);
  setTimeout(() => {
    if (document.pointerLockElement) document.exitPointerLock();
    $('#endt').textContent = res; $('#endt').style.color = win ? 'var(--na2)' : res === 'DEFEAT' ? 'var(--red)' : 'var(--tx)';
    $('#ends').textContent = MODES[M.mode].n.toUpperCase() + (M.mode !== 'ffa' ? ` · ${m.s[0]} – ${m.s[1]}` : '') + ' · DEPOT 9';
    $('#endx').innerHTML = Object.entries(xp).filter(([, v]) => v).map(([k, v]) => `<div>${esc(k)}<b>+${v}</b></div>`).join('') + `<div>Rank<b>${after.l + 1}</b></div>`;
    $('#endb').innerHTML = boardHTML(m.r) + (after.l > before.l ? `<p class="note" style="text-align:center">Promoted to <b>${esc(after.name)}</b>. ${unlocksAt(after.l)}</p>` : '');
    $('#end').hidden = false; $('#hud').hidden = true; $('#endgo').focus();
  }, 1600);
  hudNote(res, ''); AU.ui(win ? 1200 : 400);
}
const ordinal = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'ST' : n % 10 === 2 && n % 100 !== 12 ? 'ND' : n % 10 === 3 && n % 100 !== 13 ? 'RD' : 'TH');
function unlocksAt(l) { const u = Object.values(GUNS).filter(w => w.lvl === l).map(w => w.n); return u.length ? 'Unlocked: ' + u.join(', ') + '.' : '' }
function boardHTML(r) {
  r = r || rosterList(); const row = a => `<tr class="${M.mode === 'ffa' ? '' : a.team ? 'tB' : 'tA'}${ME && a.id === ME.id ? ' me' : ''}${ACT.get(a.id) && !ACT.get(a.id).alive ? ' dead' : ''}"><td>${esc(a.name)}${a.bot ? ' <span style="color:var(--dim);font-size:10px">BOT</span>' : ''}</td><td>${a.sc}</td><td>${a.k}</td><td>${a.d}</td><td>${a.as}</td><td>${(a.k / Math.max(1, a.d)).toFixed(2)}</td></tr>`;
  const head = '<tr><th>Player</th><th>Score</th><th>K</th><th>D</th><th>A</th><th>K/D</th></tr>';
  if (M.mode === 'ffa') return `<table>${head}${r.sort((a, b) => b.k - a.k || b.sc - a.sc).map(row).join('')}</table>`;
  return [0, 1].map(t => `<table><tr><th style="text-align:left;color:${TEAMS[t].c}">${TEAMS[t].n.toUpperCase()} · ${M.score[t]}</th><th>Score</th><th>K</th><th>D</th><th>A</th><th>K/D</th></tr>${r.filter(a => a.team === t).sort((a, b) => b.sc - a.sc).map(row).join('')}</table>`).join('');
}
function hudBoard(on) { const b = $('#board'); if (!on || !M) { b.hidden = true; return } b.innerHTML = `<h3><span>${MODES[M.mode].n.toUpperCase()}</span><span class="mono" style="font-size:13px;color:var(--dim)">DEPOT 9 · ${fmtT(M.time)}${NET.code ? ' · LOBBY ' + NET.code : ''}</span></h3>` + boardHTML(); b.hidden = false }

/* ---------- radar ---------- */
let RADBG = null;
function radarBG() {
  const c = document.createElement('canvas'), S = 4; c.width = (WB.x1 - WB.x0) * S; c.height = (WB.z1 - WB.z0) * S; const q = c.getContext('2d');
  q.fillStyle = 'rgba(255,255,255,.035)'; q.fillRect(0, 0, c.width, c.height);
  for (const b of BOX) { if (b.noCol || b.max.y < .9 || b.min.y > 3) continue; q.fillStyle = b.max.y > 2.4 ? 'rgba(235,230,220,.34)' : 'rgba(235,230,220,.16)'; q.fillRect((b.min.x - WB.x0) * S, (b.min.z - WB.z0) * S, (b.max.x - b.min.x) * S, (b.max.z - b.min.z) * S) }
  for (const cy of CYL) { q.fillStyle = 'rgba(235,230,220,.34)'; q.beginPath(); q.arc((cy.x - WB.x0) * S, (cy.z - WB.z0) * S, cy.r * S, 0, 7); q.fill() }
  RADBG = { c, S };
}
function drawRadar() {
  const cv = $('#radar'), q = cv.getContext('2d'), W = cv.width, R = W / 2, sc = 3.2; if (!RADBG) radarBG();
  q.clearRect(0, 0, W, W); q.save(); q.beginPath(); q.arc(R, R, R - 1, 0, 7); q.clip();
  q.translate(R, R); q.rotate(ME.yaw); q.scale(sc / RADBG.S, sc / RADBG.S); q.translate(-(ME.pos.x - WB.x0) * RADBG.S, -(ME.pos.z - WB.z0) * RADBG.S); q.drawImage(RADBG.c, 0, 0); q.restore();
  q.save(); q.translate(R, R); q.rotate(ME.yaw);
  const dot = (x, z, col, r = 7) => { q.fillStyle = col; q.beginPath(); q.arc((x - ME.pos.x) * sc, (z - ME.pos.z) * sc, r, 0, 7); q.fill() };
  if (M.mode === 'hp') { const [zx, zz] = ZONES[M.zone.i]; q.strokeStyle = M.zone.cont ? '#e5484d' : M.zone.hold < 0 ? '#ff8a1e' : M.zone.hold === ME.team ? '#7fc77a' : '#e5484d'; q.lineWidth = 4; q.beginPath(); q.arc((zx - ME.pos.x) * sc, (zz - ME.pos.z) * sc, 5 * sc, 0, 7); q.stroke() }
  const recon = M.mode === 'ffa' ? (ME.recon || 0) > NOW : M.recon[ME.team] > NOW;
  for (const a of ACT.values()) {
    if (a.me || !a.alive) continue; const p = a.rpos || a.pos;
    if (!isEnemy(ME, a)) dot(p.x, p.z, TEAMS[a.team].c, 7);
    else if (recon || NOW - (a.ping || -9) < 1.6) dot(p.x, p.z, '#e5484d', 7);
  }
  q.restore();
  q.fillStyle = '#fff'; q.beginPath(); q.moveTo(R, R - 11); q.lineTo(R - 7, R + 8); q.lineTo(R + 7, R + 8); q.closePath(); q.fill();
  q.strokeStyle = 'rgba(255,255,255,.08)'; q.lineWidth = 2; q.beginPath(); q.moveTo(R, R); q.lineTo(R - R * .7, R - R * .7); q.moveTo(R, R); q.lineTo(R + R * .7, R - R * .7); q.stroke();
}

/* ---------- name tags (team mates always, enemies under the crosshair) ---------- */
const TAGS = []; let tagWrap;
function drawTags() {
  if (!tagWrap) { tagWrap = document.createElement('div'); tagWrap.style.cssText = 'position:absolute;inset:0;pointer-events:none'; $('#hud').prepend(tagWrap) }
  let n = 0; const w = innerWidth, h = innerHeight, fw = camDir();
  for (const a of ACT.values()) {
    if (a.me || !a.alive || !a.model) continue; const enemy = isEnemy(ME, a), hp = headPos(a).setY(headPos(a).y + .38), d = hp.distanceTo(CAM.position);
    if (enemy) { const dir = V3().subVectors(hp, CAM.position).normalize(); if (dir.dot(fw) < .9993 - Math.min(.004, 1.2 / d / 100) || d > 60 || !losClear(CAM.position, headPos(a))) continue }
    else if (d > 70) continue;
    const s = hp.clone().project(CAM); if (s.z > 1 || s.z < -1) continue;
    let t = TAGS[n]; if (!t) { t = document.createElement('div'); t.style.cssText = 'position:absolute;transform:translate(-50%,-100%);font:600 13px Rajdhani;letter-spacing:.08em;text-shadow:0 1px 3px #000;white-space:nowrap'; tagWrap.append(t); TAGS.push(t) }
    t.hidden = false; t.style.left = ((s.x + 1) / 2 * w) + 'px'; t.style.top = ((1 - s.y) / 2 * h) + 'px'; t.style.color = enemy ? '#ff6b6b' : TEAMS[a.team].c; t.style.opacity = enemy ? 1 : clamp(1.4 - d / 50, .35, 1);
    const txt = (enemy ? '' : '▾ ') + a.name; if (t.textContent !== txt) t.textContent = txt; n++;
  }
  for (let i = n; i < TAGS.length; i++) TAGS[i].hidden = true;
}

/* ---------- per-frame HUD ---------- */
let hudT = 0;
function updateHUD(dt) {
  if (!M || !ME) return;
  hudT -= dt; const slow = hudT <= 0; if (slow) hudT = .1;
  const W = curW(), s = P.slots[P.slot];
  if (slow) {
    $('#hpn').textContent = Math.ceil(ME.hp); $('#hpb').style.width = ME.hp + '%'; $('#hpb').style.background = ME.hp < 35 ? 'var(--red)' : '#ebe6dc';
    $('#arw').hidden = ME.lo.g !== 'vest' && ME.ar <= 0; $('#arb').style.width = Math.min(100, ME.ar / (ME.lo.g === 'vest' ? 60 : 100) * 100) + '%';
    if (ME.alive && $('#hurt').style.opacity > 0) $('#hurt').style.opacity = clamp(1 - ME.hp / 100, 0, .9) * (ME.hp < 60 ? 1 : 0);
    $('#eq').innerHTML = [ME.lo.l !== 'none' ? `<span>G <b>${P.nl}</b> FRAG</span>` : '', ME.lo.t !== 'none' ? `<span>F <b>${P.nt}</b> ${ME.lo.t.toUpperCase()}</span>` : '', ME.lo.g === 'medkit' ? `<span>H <b>${ME.med}</b> MED</span>` : ''].join('');
    if (W) { const low = s.mag <= W.mag * .25; $('#amn').innerHTML = `<span class="${low ? 'low' : ''}">${s.mag}</span><small>/ ${s.res}</small>`; $('#amw').textContent = W.n; $('#amm').textContent = W.modes[P.modeI[P.slot] % W.modes.length].toUpperCase() + ' · ' + OPTICS[curOpt()].n.toUpperCase() }
    else { $('#amn').innerHTML = '<span>—</span>'; $('#amw').textContent = 'Combat knife'; $('#amm').textContent = 'MELEE' }
    const rl = $('#rld'); rl.hidden = !(P.rl || (W && s.mag === 0 && s.res > 0) || (W && s.mag <= W.mag * .25 && !P.rl && s.res > 0)); rl.textContent = P.rl ? 'RELOADING' : s && s.mag === 0 ? (s.res > 0 ? 'PRESS R TO RELOAD' : 'NO AMMO') : 'LOW AMMO · R';
    const ffa = M.mode === 'ffa';
    if (ffa) { const top = [...ACT.values()].sort((a, b) => b.k - a.k)[0]; $('#sa').textContent = ME.k; $('#sb').textContent = top ? top.k : 0 } else { $('#sa').textContent = M.score[0]; $('#sb').textContent = M.score[1] }
    $('#sa').className = ffa ? 'a' : 'a'; $('#smode').textContent = MODES[M.mode].s + ' · ' + M.lim; $('#stime').textContent = fmtT(M.time);
    const z = $('#zone'); z.hidden = M.mode !== 'hp';
    if (M.mode === 'hp') { const Zn = M.zone, [zx, zz] = ZONES[Zn.i], inz = ME.alive && Math.hypot(ME.pos.x - zx, ME.pos.z - zz) < 5; z.textContent = `HARDPOINT ${'ABC'[Zn.i]} · ${Zn.cont ? 'CONTESTED' : Zn.hold < 0 ? 'NEUTRAL' : Zn.hold === ME.team ? 'HELD BY YOU' : 'ENEMY HOLDS'}${inz ? ' · IN ZONE' : ''} · MOVES ${fmtT(Zn.t)}`; z.style.color = Zn.cont || (Zn.hold >= 0 && Zn.hold !== ME.team) ? 'var(--red)' : Zn.hold === ME.team ? 'var(--ok)' : 'var(--na2)' }
    if (!ME.alive) { const a = ME, left = Math.max(0, 4 - a.deadT); $('#deadt').textContent = M.over ? '' : 'Redeploying…' }
    if (!$('#board').hidden) hudBoard(true);
  }
  // crosshair spread
  const sp = W ? curSpread(W) : .02, px = Math.max(3, Math.tan(sp) / Math.tan(CAM.fov * Math.PI / 360) * innerHeight / 2), xh = $('#xh'), hide = P.ads > .6 || P.sprint || !ME.alive || P.slot === 3 && false;
  xh.style.opacity = hide ? 0 : 1; const qs = xh.children; qs[0].style.top = -(px + 9) + 'px'; qs[1].style.top = px + 'px'; qs[2].style.left = -(px + 9) + 'px'; qs[3].style.left = px + 'px';
  if (ME.alive) drawRadar(); drawTags();
}
