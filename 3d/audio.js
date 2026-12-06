// Sound and music for the 3D game: everything is synthesised with Web Audio (no files), ported from the 2D game.
export function createAudio(E) {
  const { getP, zone, sky, fires, surface, combatLevel, near } = E;
  let ac = null, master, sfxG, musG, ambG, nbuf, mode = 2, bus = null, busZone = "", nextChord = 0, nextMel = 0, nextDrum = 0, nextBird = 0, nextCri = 0, nextPop = 0, nextTown = 0, combat = 0, rainG, windG, lastFlash = 0, chordI = 0, lastSt = {};
  try { const v = localStorage.getItem("ashen-snd"); if (v != null) mode = Math.max(0, Math.min(2, +v | 0)); } catch (e) {}
  const NOTE = m => 440 * Math.pow(2, (m - 69) / 12);
  const MUS = {
    town: { root: 50, ch: [[0, 7, 15], [-2, 5, 14], [-7, 0, 9], [0, 7, 15]], pent: [0, 2, 5, 7, 9], wave: "sine", mel: "triangle", rate: [1.6, 3.6], vol: 1 },
    wild: { root: 45, ch: [[0, 7, 15], [-4, 3, 12], [-2, 5, 14], [-5, 2, 10]], pent: [0, 3, 5, 7, 10], wave: "triangle", mel: "sine", rate: [2.5, 5.5], vol: .9 },
    marsh: { root: 43, ch: [[0, 7, 15], [-4, 3, 12], [-2, 5, 12], [0, 7, 15]], pent: [0, 3, 5, 7, 10], wave: "sine", mel: "sine", rate: [3.5, 7], vol: .85 },
    inn: { root: 48, ch: [[0, 7, 16], [-3, 4, 12], [-7, 0, 9], [-5, 2, 11]], pent: [0, 2, 4, 7, 9], wave: "triangle", mel: "triangle", rate: [.7, 1.6], vol: 1, lute: true }
  };
  function init() {
    if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = mode ? .7 : 0; master.connect(ac.destination);
    sfxG = ac.createGain(); sfxG.gain.value = .55; sfxG.connect(master); musG = ac.createGain(); musG.gain.value = mode === 2 ? .2 : 0; musG.connect(master); ambG = ac.createGain(); ambG.gain.value = .5; ambG.connect(master);
    nbuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || .7; const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(ambG); s.start(); return g; };
    windG = loop("bandpass", 380, .6); rainG = loop("highpass", 1400, .5);
    setInterval(sched, 250);
  }
  function wake() { init(); if (ac && ac.state === "suspended") ac.resume(); }
  addEventListener("pointerdown", wake, true); addEventListener("keydown", wake, true);
  const ok = () => ac && mode > 0 && ac.state === "running";
  function tone(f, t, dur, type, vol, dest, to, atk) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (atk || .008)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + dur + .05); }
  function noise(t, dur, vol, type, f0, f1, dest, q) { const s = ac.createBufferSource(); s.buffer = nbuf; s.loop = true; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.Q.value = q || .8; const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(dest || sfxG); s.start(t, Math.random()); s.stop(t + dur + .05); }
  const lim = (k, ms) => { const n = performance.now(); if (n - (lastSt[k] || 0) < ms) return false; lastSt[k] = n; return true; };
  const S = {
    hit(crit, v = 1) { if (!ok() || !lim("hit", 45)) return; const t = ac.currentTime; noise(t, .09, .5 * v, "bandpass", 1800, 500, sfxG, 1.2); tone(crit ? 190 : 130, t, .12, "triangle", .35 * v, sfxG, 60); if (crit) tone(1200, t, .09, "square", .08 * v, sfxG, 700); },
    swing() { if (!ok() || !lim("sw", 120)) return; const t = ac.currentTime; noise(t, .16, .22, "bandpass", 600, 2400, sfxG, 1.5); },
    hurt() { if (!ok() || !lim("hurt", 150)) return; const t = ac.currentTime; tone(210, t, .22, "sawtooth", .22, sfxG, 90); noise(t, .12, .3, "lowpass", 900, 200); },
    death(boss) { if (!ok() || !lim("death", 80)) return; const t = ac.currentTime; tone(boss ? 90 : 170, t, boss ? 1 : .35, "sawtooth", boss ? .35 : .2, sfxG, boss ? 30 : 60); noise(t, boss ? .8 : .25, boss ? .5 : .25, "lowpass", 1200, 150); },
    coin() { if (!ok() || !lim("coin", 60)) return; const t = ac.currentTime; tone(1568, t, .09, "square", .1); tone(2093, t + .06, .22, "square", .1); },
    loot() { if (!ok() || !lim("loot", 80)) return; const t = ac.currentTime; tone(660, t, .12, "triangle", .2); tone(990, t + .07, .2, "triangle", .2); },
    levelUp() { if (!ok()) return; const t = ac.currentTime; [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .09, .5, "triangle", .22, sfxG)); },
    potion() { if (!ok()) return; const t = ac.currentTime; for (let i = 0; i < 4; i++) tone(300 + i * 90 + Math.random() * 40, t + i * .06, .09, "sine", .2, sfxG, 700); },
    cast() { if (!ok() || !lim("cast", 100)) return; const t = ac.currentTime; tone(320, t, .3, "sine", .2, sfxG, 880); noise(t, .25, .18, "bandpass", 800, 3000, sfxG, 2); },
    quest() { if (!ok()) return; const t = ac.currentTime; [392, 523, 659].forEach((f, i) => tone(f, t + i * .12, .4, "triangle", .2, sfxG)); },
    step(surf, alt) { if (!ok()) return; const t = ac.currentTime, v = .8 + Math.random() * .4, f = alt ? 1 : .88;
      if (surf === "stone") { noise(t, .06, .16 * v, "bandpass", 2000 * f, 900, sfxG, 1.4); tone(170 * f, t, .06, "triangle", .08 * v, sfxG, 90); }
      else if (surf === "wood") { tone(150 * f, t, .09, "triangle", .16 * v, sfxG, 85); noise(t, .05, .1 * v, "bandpass", 700, 400, sfxG, 1.2); }
      else if (surf === "snow") noise(t, .1, .13 * v, "highpass", 2400 * f, 3800, sfxG, .6);
      else noise(t, .08, .12 * v, "lowpass", 1000 * f, 500, sfxG, .5); }
  };
  function pad(M, t, chord) { if (!musG || !bus) return; chord.forEach((n, k) => { const f = NOTE(M.root + n), o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = 1100; o.type = M.wave; o.frequency.value = f; o.detune.value = (k - 1) * 6; const v = .32 * M.vol; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 2.6); g.gain.setValueAtTime(v, t + 5.2); g.gain.linearRampToValueAtTime(0, t + 8.4); o.connect(fl); fl.connect(g); g.connect(bus); o.start(t); o.stop(t + 8.6); }); }
  function pluck(M, t) { if (!bus) return; const deg = M.pent[Math.floor(Math.random() * M.pent.length)], oct = M.lute ? 12 : [12, 12, 24, 24, 0][Math.floor(Math.random() * 5)], f = NOTE(M.root + deg + oct + 12); tone(f, t, M.lute ? .6 : 1.4, M.mel, .3, bus, null, .01); }
  function sched() {
    if (!ok()) return; const now = ac.currentTime, z = zone();
    if (z !== busZone) { if (bus) { const ob = bus; ob.gain.cancelScheduledValues(now); ob.gain.setValueAtTime(ob.gain.value, now); ob.gain.linearRampToValueAtTime(0, now + 3); setTimeout(() => { try { ob.disconnect(); } catch (e) {} }, 3500); bus = null; } busZone = z; if (z) { bus = ac.createGain(); bus.gain.setValueAtTime(0, now); bus.gain.linearRampToValueAtTime(1, now + 3); bus.connect(musG); nextChord = now + .3; nextMel = now + 2; chordI = 0; } }
    const M = MUS[z]; if (!M || !bus || mode < 2) return;
    if (now + .4 >= nextChord) { pad(M, nextChord, M.ch[chordI % M.ch.length]); chordI++; nextChord += 8; }
    while (nextMel < now + .6) { if (nextMel > now - 1 && Math.random() < (M.lute ? .8 : .65)) pluck(M, Math.max(now, nextMel)); nextMel += M.rate[0] + Math.random() * (M.rate[1] - M.rate[0]); }
    if (combat > .15) while (nextDrum < now + .6) { if (nextDrum > now - .5) { const t = Math.max(now, nextDrum), v = .5 * combat; tone(95, t, .22, "sine", v, bus, 38); if (Math.round((nextDrum * 1.33)) % 2) noise(t, .07, .12 * combat, "bandpass", 3000, 1500, bus); } nextDrum += .75; } else nextDrum = now;
  }
  let lx = null, lz = null, acc = 0, alt = false, gameT = 0;
  function update(dt) {
    const P = getP(); gameT += dt;
    if (!ac || !ok() || !P) { if (ac && windG) { windG.gain.value = 0; rainG.gain.value = 0; } return; }
    const now = ac.currentTime, z = zone(), W = sky.state(), inn = z === "inn", world = !inn, dk = W.dark, rain = world && (W.kind === "rain" || W.kind === "storm") ? Math.min(1, W.rain + W.storm * .5 + .3) : 0;
    { const d = lx == null ? 0 : Math.hypot(P.x - lx, P.z - lz); lx = P.x; lz = P.z; if (d > 6 || P.dead || P.y > .05) acc = 0; else { acc += d; if (acc > 2.1 && P.sp > .5) { acc = 0; alt = !alt; S.step(surface(), alt); } } }
    let c = combatLevel(); combat += (c - combat) * Math.min(1, dt * (c ? 1.2 : .4));
    const wind = world ? .045 + .03 * Math.sin(gameT * .31) + (W.kind === "storm" ? .1 : 0) : 0;
    windG.gain.setTargetAtTime(Math.max(0, wind), now, .5); rainG.gain.setTargetAtTime(rain * (W.kind === "storm" ? .2 : .12), now, 1);
    if (world && dk < .35 && W.kind !== "storm" && !(rain > .3) && now > nextBird) { nextBird = now + 2.5 + Math.random() * 6; const n = 2 + Math.floor(Math.random() * 3), f0 = 2300 + Math.random() * 1400; for (let i = 0; i < n; i++) tone(f0 + i * 120, now + i * .11, .09, "sine", .06, ambG, f0 * 1.35); }
    if (world && dk > .55 && !(rain > .3) && now > nextCri) { nextCri = now + .22; tone(4300, now, .05, "sine", .012, ambG); tone(4300, now + .07, .05, "sine", .012, ambG); }
    if (world && now > nextTown) { nextTown = now + 2; if (z === "town" && Math.hypot(P.x, P.z) < 30 && dk < .6) { nextTown = now + .5 + Math.random() * 1.2; noise(now, .5, .02, "bandpass", 500 + Math.random() * 300, 380, ambG, .8);
      if (Math.hypot(P.x - 11, P.z - 12) < 14 && Math.random() < .25) { tone(1500, now, .25, "sawtooth", .03, ambG, 900); tone(1250, now + .28, .2, "sawtooth", .025, ambG, 800); } else if (Math.random() < .08) { tone(520, now, .06, "square", .02, ambG, 380); tone(480, now + .09, .06, "square", .02, ambG, 350); } } }
    if (now > nextPop) { let nr = 1e9; if (inn) nr = 4; else for (const f of fires) { const d = Math.hypot(P.x - f[0], P.z - f[1]); if (d < nr) nr = d; } if (nr < 22) { nextPop = now + .06 + Math.random() * .35; noise(now, .04, .09 * (1 - nr / 22), "bandpass", 1500 + Math.random() * 2500, 800, ambG, 2); } else nextPop = now + .4; }
    if (W.flash > .9 && lastFlash <= .9 && world) { const t = now + .4 + Math.random() * 1.2; noise(t, 2.8, .7, "lowpass", 160, 40, ambG, .5); noise(t + .3, 1.6, .35, "lowpass", 260, 60, ambG, .5); }
    lastFlash = W.flash;
  }
  const btn = document.createElement("div"); btn.id = "snd"; btn.title = "Sound (J)"; btn.style.cssText = "position:absolute;right:16px;bottom:16px;width:34px;height:34px;border-radius:50%;background:rgba(20,12,7,.8);border:1px solid #8a6a3a;color:#ffe9b0;display:flex;align-items:center;justify-content:center;font-size:17px;cursor:pointer;pointer-events:auto;user-select:none"; E.ui.appendChild(btn);
  const ICON = ["🔇", "🔈", "🔊"]; const show = () => { btn.textContent = ICON[mode]; };
  function cycle() { wake(); mode = (mode + 1) % 3; try { localStorage.setItem("ashen-snd", String(mode)); } catch (e) {} if (ac) { master.gain.setTargetAtTime(mode ? .7 : 0, ac.currentTime, .1); musG.gain.setTargetAtTime(mode === 2 ? .2 : 0, ac.currentTime, .3); } show(); E.log(["Sound off.", "Sound effects only.", "Sound and music on."][mode]); if (mode) S.loot(); }
  btn.onclick = e => { e.stopPropagation(); cycle(); }; show();
  addEventListener("keydown", e => { if (e.code === "KeyJ" && !(e.target && e.target.tagName === "INPUT")) cycle(); });
  return Object.assign({ update, cycle, get mode() { return mode; }, get ctx() { return ac; } }, S);
}
