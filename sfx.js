// ===== 효과음: 파일 없이 브라우저에서 바로 합성 =====
const SFX = { ctx: null, on: true, last: {} };
try { SFX.on = localStorage.getItem('pyoon_sound') !== 'off'; } catch (e) {}
function sfxInit() {
  if (SFX.ctx) { if (SFX.ctx.state === 'suspended') SFX.ctx.resume(); return; }
  try {
    SFX.ctx = new (window.AudioContext || window.webkitAudioContext)();
    SFX.master = SFX.ctx.createGain(); SFX.master.gain.value = 0.32; SFX.master.connect(SFX.ctx.destination);
    const n = SFX.ctx.sampleRate * 0.6; SFX.noise = SFX.ctx.createBuffer(1, n, SFX.ctx.sampleRate);
    const d = SFX.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { SFX.ctx = null; }
}
addEventListener('pointerdown', sfxInit); addEventListener('keydown', sfxInit);
function setSound(on) { SFX.on = on; try { localStorage.setItem('pyoon_sound', on ? 'on' : 'off'); } catch (e) {} }
function tone(o) {
  const c = SFX.ctx, t = c.currentTime + (o.delay || 0), d = o.d || 0.12;
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || 0.25, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  let src;
  if (o.noise) { src = c.createBufferSource(); src.buffer = SFX.noise; }
  else { src = c.createOscillator(); src.type = o.type || 'square'; src.frequency.setValueAtTime(o.f || 440, t); if (o.f2) src.frequency.exponentialRampToValueAtTime(o.f2, t + d); }
  let node = src;
  if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + d); node.connect(f); node = f; }
  if (o.hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; node.connect(f); node = f; }
  node.connect(g); g.connect(SFX.master); src.start(t); src.stop(t + d + 0.02);
}
const GAP = { hit: 0.06, weak: 0.08, cast: 0.09, kill: 0.05, coin: 0.07, graze: 0.05, shield: 0.12, house: 0.15, block: 0.1 };
function sfx(name, color) {
  if (!SFX.on || !SFX.ctx) return;
  const now = SFX.ctx.currentTime, key = name + (color || '');
  if ((SFX.last[key] || 0) > now - (GAP[name] ?? 0.03)) return; SFX.last[key] = now;
  switch (name) {
    case 'cast': switch (color) {
      case 'red': tone({ noise: 1, d: 0.22, v: 0.25, lp: 2400, lp2: 400 }); tone({ f: 220, f2: 90, d: 0.18, type: 'sawtooth', v: 0.08 }); break;
      case 'blue': tone({ f: 1320, f2: 1760, d: 0.16, type: 'sine', v: 0.14 }); tone({ f: 1980, d: 0.12, type: 'sine', v: 0.07, delay: 0.04 }); break;
      case 'green': tone({ f: 330, f2: 660, d: 0.2, type: 'triangle', v: 0.16 }); break;
      case 'yellow': tone({ f: 110, f2: 55, d: 0.25, type: 'square', v: 0.14, lp: 600 }); tone({ noise: 1, d: 0.15, v: 0.12, lp: 500 }); break;
      case 'white': tone({ f: 1046, d: 0.14, type: 'sine', v: 0.14 }); tone({ f: 1568, d: 0.2, type: 'sine', v: 0.1, delay: 0.05 }); break;
      case 'black': tone({ f: 140, f2: 70, d: 0.3, type: 'sawtooth', v: 0.1, lp: 900 }); break;
    } break;
    case 'hit': tone({ noise: 1, d: 0.05, v: 0.12, hp: 1500 }); break;
    case 'weak': tone({ f: 880, f2: 1320, d: 0.07, type: 'square', v: 0.07 }); tone({ noise: 1, d: 0.06, v: 0.12, hp: 1200 }); break;
    case 'kill': tone({ f: 300, f2: 80, d: 0.14, type: 'square', v: 0.08, lp: 1400 }); tone({ noise: 1, d: 0.1, v: 0.1, lp: 1800 }); break;
    case 'coin': tone({ f: 1318, d: 0.06, type: 'square', v: 0.06 }); tone({ f: 1760, d: 0.12, type: 'square', v: 0.06, delay: 0.05 }); break;
    case 'block': tone({ f: 600, f2: 900, d: 0.05, type: 'triangle', v: 0.1 }); break;
    case 'shield': tone({ f: 520, f2: 380, d: 0.1, type: 'sine', v: 0.12 }); break;
    case 'house': tone({ f: 120, f2: 60, d: 0.25, type: 'square', v: 0.16, lp: 500 }); tone({ noise: 1, d: 0.2, v: 0.14, lp: 700 }); break;
    case 'break': tone({ noise: 1, d: 0.5, v: 0.3, lp: 4000, lp2: 300 }); tone({ f: 800, f2: 200, d: 0.4, type: 'sine', v: 0.12 }); break;
    case 'boom': tone({ noise: 1, d: 0.45, v: 0.35, lp: 1500, lp2: 120 }); tone({ f: 90, f2: 40, d: 0.4, type: 'sine', v: 0.25 }); break;
    case 'wave': [523, 659, 784].forEach((f, i) => tone({ f, d: 0.25, type: 'triangle', v: 0.12, delay: i * 0.09 })); break;
    case 'boss': [196, 185, 175].forEach((f, i) => tone({ f, d: 0.35, type: 'sawtooth', v: 0.09, lp: 1200, delay: i * 0.18 })); break;
    case 'ready': [784, 988, 1318].forEach((f, i) => tone({ f, d: 0.18, type: 'sine', v: 0.12, delay: i * 0.07 })); break;
    case 'flash': tone({ f: 200, f2: 1600, d: 0.5, type: 'sawtooth', v: 0.12, lp: 3000 }); tone({ noise: 1, d: 0.7, v: 0.3, lp: 5000, lp2: 200, delay: 0.25 }); [523, 784, 1046].forEach((f, i) => tone({ f, d: 0.6, type: 'sine', v: 0.1, delay: 0.3 + i * 0.05 })); break;
    case 'card': tone({ noise: 1, d: 0.08, v: 0.1, hp: 2500 }); tone({ f: 660, d: 0.08, type: 'triangle', v: 0.08, delay: 0.05 }); break;
    case 'ui': tone({ f: 880, d: 0.04, type: 'triangle', v: 0.06 }); break;
    case 'up': [523, 659, 784, 1046].forEach((f, i) => tone({ f, d: 0.14, type: 'square', v: 0.06, delay: i * 0.05 })); break;
    case 'graze': tone({ f: 2200, d: 0.03, type: 'sine', v: 0.05 }); break;
    case 'hurt': tone({ f: 400, f2: 150, d: 0.2, type: 'square', v: 0.12 }); break;
    case 'win': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone({ f, d: 0.2, type: 'triangle', v: 0.12, delay: i * 0.11 })); break;
    case 'lose': [392, 349, 311, 262].forEach((f, i) => tone({ f, d: 0.35, type: 'triangle', v: 0.12, delay: i * 0.2 })); break;
  }
}
// 버튼 누를 때 작은 소리
document.addEventListener('click', e => { if (e.target.closest('button')) sfx('ui'); }, true);
