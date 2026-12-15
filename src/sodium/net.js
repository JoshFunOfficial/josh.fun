/* =========================== networking: WebRTC peers, Firestore lobbies =========================== */
const NET = {
  online: false, host: true, peers: new Map(), hc: null, code: '', lobby: null, unsub: [], beat: 0,
  toHost(m, unrel) { if (this.host) hostMsg(ME ? ME.id : 'me', m); else if (this.hc) this.raw(this.hc, m, unrel) },
  bcast(m) { if (!this.host) return; for (const p of this.peers.values()) if (p.ready) this.raw(p, m); clientMsg(m) },
  relay(m, from) { for (const [id, p] of this.peers) if (id !== from && p.ready) this.raw(p, m); if (!ME || from !== ME.id) clientMsg(m) },
  sendTo(id, m) { const p = this.peers.get(id); if (p) this.raw(p, m) },
  snap() { const s = JSON.stringify(snapMsg()); for (const p of this.peers.values()) if (p.ready) { const ch = p.s && p.s.readyState === 'open' ? p.s : p.e; if (ch && ch.readyState === 'open' && ch.bufferedAmount < 64000) try { ch.send(s) } catch (e) {} } },
  raw(p, m, unrel) { const ch = unrel && p.s && p.s.readyState === 'open' ? p.s : p.e; if (ch && ch.readyState === 'open') try { ch.send(JSON.stringify(m)) } catch (e) {} },
};
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
const FB = () => { try { return parent !== window && parent.jfNet ? parent.jfNet : null } catch (e) { return null } };
const CODE_CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => CODE_CH[Math.random() * CODE_CH.length | 0]).join('');
function waitIce(pc, ms = 4000) { return new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r() } }) }) }
function onlineState() {
  const f = FB();
  if (!f) return { ok: false, why: location.protocol === 'file:' || !window.parent || parent === window ? 'Online play works on the josh.fun website. Open it there to play with friends.' : 'Online play needs josh.fun accounts, which are not switched on for this site yet.' };
  if (!f.uid) return { ok: false, why: 'Sign in with your josh.fun account to play online.', sign: 1 };
  if (!f.name) return { ok: false, why: 'Pick a josh.fun username first. It is the name other players see.', sign: 1 };
  return { ok: true, f };
}

/* ---------- host side ---------- */
async function hostLobby(S) {
  const { f } = onlineState();
  NET.online = true; NET.host = true; NET.peers.clear();
  for (let tries = 0; tries < 5; tries++) {
    const code = newCode();
    try { if (await f.lobbyExists(code)) continue } catch (e) {}
    await f.lobbyCreate(code, JSON.stringify(lobbyDoc(S, f, 'lobby')));
    NET.code = code; break;
  }
  if (!NET.code) throw new Error('no code');
  NET.lobby = { code: NET.code, S, members: [{ id: f.uid, name: f.name, lo: SAVE.lo, team: 0 }] };
  NET.unsub.push(f.onJoins(NET.code, j => { for (const ch of JSON.parse(j)) if (ch.type === 'added' && !ch.answer) acceptJoin(ch.id, ch).catch(e => console.warn(e)) }, e => console.warn(e)));
  clearInterval(NET.beat); NET.beat = setInterval(() => updateLobbyDoc(), 20000);
  return NET.code;
}
function lobbyDoc(S, f, state) {
  return { host: f.uid, hostName: f.name, name: (S.name || f.name + "'s match").slice(0, 32), mode: S.mode, size: +S.size, pub: !!S.pub, bots: S.bots !== false, n: 1 + [...NET.peers.values()].filter(p => p.ready).length, max: S.mode === 'ffa' ? +S.size : S.size * 2, state };
}
async function updateLobbyDoc() { const f = FB(); if (!f || !NET.host || !NET.code || !NET.lobby) return; try { await f.lobbyUpdate(NET.code, JSON.stringify(lobbyDoc(NET.lobby.S, f, M ? 'play' : 'lobby'))) } catch (e) { console.warn(e) } }
async function acceptJoin(uid, d) {
  const f = FB(); if (!f || NET.peers.has(uid)) return;
  const max = NET.lobby.S.mode === 'ffa' ? NET.lobby.S.size : NET.lobby.S.size * 2; if (NET.peers.size + 1 >= max) return;
  const pc = new RTCPeerConnection({ iceServers: ICE }), p = { id: uid, name: String(d.name || 'Player').slice(0, 20), pc, ready: false };
  NET.peers.set(uid, p);
  pc.ondatachannel = ev => { const ch = ev.channel; if (ch.label === 's') p.s = ch; else { p.e = ch; ch.onopen = () => { p.ready = true } } ch.onmessage = e => { let m; try { m = JSON.parse(e.data) } catch (x) { return } hostPeerMsg(p, m) }; ch.onclose = () => dropPeer(uid) };
  pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) dropPeer(uid) };
  await pc.setRemoteDescription({ type: 'offer', sdp: d.offer });
  await pc.setLocalDescription(await pc.createAnswer()); await waitIce(pc);
  await f.answer(NET.code, uid, pc.localDescription.sdp);
  setTimeout(() => { if (!p.ready && NET.peers.get(uid) === p) dropPeer(uid) }, 20000);
}
function hostPeerMsg(p, m) {
  if (m.t === 'hello') {
    p.ready = true; p.name = String(m.name || p.name).slice(0, 20); p.lo = sanitizeLo(m.lo);
    if (M && !M.over) { joinMidMatch(p) }
    else { NET.lobby.members = NET.lobby.members.filter(x => x.id !== p.id); const c = [0, 0]; for (const x of NET.lobby.members) c[x.team || 0]++; NET.lobby.members.push({ id: p.id, name: p.name, lo: p.lo, team: c[0] <= c[1] ? 0 : 1 }); pushLobby() }
    updateLobbyDoc(); return;
  }
  if (m.t === 'lo' && !M) { const me = NET.lobby.members.find(x => x.id === p.id); if (me) me.lo = sanitizeLo(m.lo); return }
  if (m.t === 'team' && !M) { const me = NET.lobby.members.find(x => x.id === p.id); if (me && MODES[NET.lobby.S.mode].team) { me.team = m.v ? 1 : 0; pushLobby() } return }
  hostMsg(p.id, m);
}
function sanitizeLo(lo) { const d = { ...DEF.lo }; if (!lo) return d; return { p: GUNS[lo.p] && GUNS[lo.p].slot === 1 ? lo.p : d.p, opt: OPTICS[lo.opt] ? lo.opt : d.opt, s: GUNS[lo.s] && GUNS[lo.s].slot === 2 ? lo.s : d.s, l: LETHAL[lo.l] ? lo.l : d.l, t: TACT[lo.t] ? lo.t : d.t, g: GEAR[lo.g] ? lo.g : d.g } }
function pushLobby() { const l = { code: NET.code, S: NET.lobby.S, members: NET.lobby.members.map(x => ({ id: x.id, name: x.name, team: x.team })) }; for (const p of NET.peers.values()) if (p.ready) NET.raw(p, { t: 'lobby', l }); renderLobbyRoom(l) }
function joinMidMatch(p) {
  if (ACT.has(p.id)) { NET.sendTo(p.id, { t: 'match', m: liveMatch() }); return }
  let team = 0;
  if (teamMode()) { const hu = [0, 0]; for (const a of ACT.values()) if (!a.bot) hu[a.team]++; team = hu[0] <= hu[1] ? 0 : 1; const bot = [...ACT.values()].find(a => a.bot && a.team === team); if (bot) { killSoldierModel(bot); ACT.delete(bot.id) } }
  else { const bot = [...ACT.values()].find(a => a.bot); if (bot) { killSoldierModel(bot); ACT.delete(bot.id) } team = ACT.size % 2 }
  const a = addRosterActor({ id: p.id, name: p.name, team, bot: 0, lo: p.lo }, ME.id); a.deadT = 2;
  NET.bcast({ t: 'roster', r: rosterList() }); NET.sendTo(p.id, { t: 'match', m: liveMatch() });
  NET.bcast({ t: 'chat', n: '', m: p.name + ' joined', tm: -1 });
}
function liveMatch() { return { mode: M.mode, size: M.size, diff: M.diff, light: M.light, bots: M.bots, time: M.time, score: M.score, zone: M.zone, over: false, lim: M.lim, name: M.name, roster: rosterList() } }
function dropPeer(id) {
  const p = NET.peers.get(id); if (!p) return; NET.peers.delete(id); try { p.pc.close() } catch (e) {}
  const f = FB(); if (f && NET.code) f.dropJoin(NET.code, id).catch(() => {});
  if (M && ACT.has(id)) {
    const a = ACT.get(id); killSoldierModel(a); ACT.delete(id);
    if (M.bots) { const r = { id: 'b' + Math.random().toString(36).slice(2, 6), name: pick(BOTNAMES), team: a.team, bot: 1, lo: botLoadout() }; const b = addRosterActor(r, ME.id); b.deadT = 3 }
    NET.bcast({ t: 'roster', r: rosterList() }); NET.bcast({ t: 'chat', n: '', m: (p.name || 'A player') + ' left', tm: -1 });
  } else if (NET.lobby) { NET.lobby.members = NET.lobby.members.filter(x => x.id !== id); pushLobby() }
  updateLobbyDoc();
}

/* ---------- guest side ---------- */
async function joinLobby(code) {
  const { f } = onlineState(); code = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const raw = await f.lobbyGet(code); if (!raw) throw new Error('That lobby does not exist. Check the code.');
  const L = JSON.parse(raw); if (L.n >= L.max) throw new Error('That lobby is full.');
  NET.online = true; NET.host = false; NET.code = code;
  const pc = new RTCPeerConnection({ iceServers: ICE }), hc = { pc, ready: false }; NET.hc = hc;
  hc.e = pc.createDataChannel('e', { ordered: true }); hc.s = pc.createDataChannel('s', { ordered: false, maxRetransmits: 0 });
  const onm = e => { let m; try { m = JSON.parse(e.data) } catch (x) { return } guestMsg(m) };
  hc.e.onmessage = onm; hc.s.onmessage = onm;
  const opened = new Promise((res, rej) => { hc.e.onopen = () => { hc.ready = true; res() }; setTimeout(() => rej(new Error('Could not connect to the host. One of your networks may block direct connections.')), 25000) });
  hc.e.onclose = () => hostGone(); pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) hostGone() };
  await pc.setLocalDescription(await pc.createOffer()); await waitIce(pc);
  await f.join(code, f.uid, f.name, pc.localDescription.sdp);
  await new Promise((res, rej) => { let done = false; const u = f.onJoin(code, f.uid, ans => { if (ans && !done) { done = true; u(); pc.setRemoteDescription({ type: 'answer', sdp: ans }).then(res, rej) } }, rej); NET.unsub.push(u); setTimeout(() => { if (!done) rej(new Error('The host did not answer. They may have left.')) }, 20000) });
  await opened;
  NET.raw(hc, { t: 'hello', name: f.name, lo: SAVE.lo });
  return L;
}
function guestMsg(m) {
  if (m.t === 'lobby') { NET.lobby = m.l; renderLobbyRoom(m.l); return }
  clientMsg(m);
}
function hostGone() { if (!NET.online || NET.host || NET.leaving) return; leaveOnline(); toMenu('The host left, so the match ended.') }
function leaveOnline() {
  NET.leaving = true; const f = FB();
  NET.unsub.forEach(u => { try { u() } catch (e) {} }); NET.unsub = []; clearInterval(NET.beat);
  if (NET.host && NET.code && f) f.lobbyDelete(NET.code).catch(() => {});
  if (!NET.host && NET.code && f) f.dropJoin(NET.code, f.uid).catch(() => {});
  for (const p of NET.peers.values()) try { p.pc.close() } catch (e) {}
  if (NET.hc) try { NET.hc.pc.close() } catch (e) {}
  NET.peers.clear(); NET.hc = null; NET.online = false; NET.host = true; NET.code = ''; NET.lobby = null; setTimeout(() => NET.leaving = false, 50);
}
async function listLobbies() {
  const f = FB(), now = Date.now(), fr = new Set(f.friends || []);
  return JSON.parse(await f.lobbyList()).filter(l => l.updated && now - l.updated < 60000 && l.n < l.max).map(l => ({ ...l, fr: fr.has(l.host) })).sort((a, b) => b.fr - a.fr || b.n - a.n);
}
addEventListener('pagehide', () => { if (NET.online) leaveOnline() });
