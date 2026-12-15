// =====================================================================
// 윤도훈 공주 구하기
// 용사 파티 4명이 탑에 갇힌 공주를 구하러 마왕과 싸워요. 플레이어는 마왕의
// 탄막 패턴을 보고 4명의 스펠을 갈아 끼우고, 싸움은 4명이 알아서 해요.
// =====================================================================
const W = 960, H = 540, GROUND = 458, TAU = Math.PI * 2;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d'), UI = document.getElementById('ui');
const $ = id => document.getElementById(id);
const el = h => { const d = document.createElement('div'); d.innerHTML = h.trim(); const n = d.firstChild; UI.appendChild(n); return n; };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 화면 맞추기: 세로 화면이면 게임을 90도 돌려서 꽉 채워요 (휴대폰을 가로로 들고 하면 돼요)
function fit() {
  const port = innerHeight > innerWidth * 1.05;
  const s = port ? Math.min(innerHeight / W, innerWidth / H) : Math.min(innerWidth / W, innerHeight / H);
  $('stage').style.transform = `translate(-50%,-50%)${port ? ' rotate(90deg)' : ''} scale(${s})`;
  document.body.classList.toggle('port', port);
}
// 전체화면 + 가로 고정 (안드로이드 크롬 등). 아이폰은 전체화면 대신 화면을 돌려서 채워요
function goFull() {
  const d = document.documentElement, rq = d.requestFullscreen || d.webkitRequestFullscreen;
  const lock = () => { try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) {} setTimeout(fit, 300); };
  if (document.fullscreenElement || document.webkitFullscreenElement) { fullOff = true; (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); return; }
  fullOff = false;
  try { const r = rq && rq.call(d, { navigationUI: 'hide' }); if (r && r.then) r.then(lock).catch(() => say('이 브라우저는 전체화면을 지원하지 않아요. 휴대폰을 가로로 들어 주세요', 3000)); else lock(); } catch (e) { say('휴대폰을 가로로 들어 주세요', 3000); }
}
// 처음 화면을 한 번 누르면 자동으로 가로 전체화면 (브라우저가 터치 없이는 전체화면을 막아요)
const CAN_FULL = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
let fullOff = false; // ⛶ 버튼으로 직접 끈 경우엔 다시 켜지 않아요
addEventListener('pointerdown', e => { if (fullOff || e.target.id === 'bfull' || !CAN_FULL) return; if (!(document.fullscreenElement || document.webkitFullscreenElement)) goFull(); }, { capture: true });
// 전체화면이 안 되는 브라우저(아이폰 등)에서 가로로 돌리면 주소창 때문에 작아져요 → 세로 고정 안내
let rotTip = false; addEventListener('resize', () => { if (!CAN_FULL && !rotTip && innerWidth > innerHeight && G.scene !== 'title') { rotTip = true; say('화면 회전 잠금(세로 고정)을 켜고 폰을 옆으로 들면 화면이 꽉 차요', 5000); } });
addEventListener('orientationchange', () => setTimeout(fit, 200)); document.addEventListener('fullscreenchange', () => setTimeout(fit, 100));
addEventListener('resize', fit); fit();

// ---------- 그림 ----------
// 시트마다 [가로 칸 수, 세로 칸 수, 한 칸 크기]
const SHEET = { princess: [2, 2, 128], king: [3, 1, 240], party: [4, 2, 128], apostle: [3, 1, 200], poses: [4, 4, 128], fx: [4, 3, 96] };
const IMG = {};
for (const n of ['bg_night', 'princess', 'king', 'party', 'apostle', 'poses', 'fx', 'village', 'ruin', 'ebs', 'title']) { const im = new Image(); im.src = `assets/${n}.png`; im.onload = () => IMG[n] = im; }
function drawCell(name, cx, cy, x, y, h, flip) { // 발(아래 가운데)을 x,y에 맞춰 높이 h로 그려요
  const im = IMG[name]; if (!im) return false; const S = SHEET[name][2];
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, cx * S, cy * S, S, S, -h / 2, -h, h, h); ctx.restore(); return true;
}
const PORT = { princess: ['princess', 0, 1], witch: ['princess', 1, 1], king: ['apostle', 2, 0], hero: ['party', 0, 1], saint: ['party', 1, 1], archer: ['party', 2, 1], mage: ['party', 3, 1] };
// 스펠 아이콘: assets/icons.png (가로 3칸 × 세로 4칸, 한 줄에 캐릭터 하나: 용사·성녀·신궁·마탑주)
let ICONS_OK = false; { const im = new Image(); im.src = 'assets/icons.png'; im.onload = () => { ICONS_OK = true; if (G.scene === 'battle') buildHUD();  }; }
let ICONS2_OK = false; { const im = new Image(); im.src = 'assets/icons2.png'; im.onload = () => { ICONS2_OK = true; if (G.scene === 'battle') buildHUD(); }; }
const spIcon2 = (i, j, s) => ICONS2_OK ? `<span class="por" style="width:${s}px;height:${s}px;background-image:url(assets/icons2.png);background-size:${s * 2}px ${s * 4}px;background-position:${-j * s}px ${-i * s}px;background-color:transparent;border-radius:0;vertical-align:middle"></span>` : `<span class="por" style="width:${s}px;height:${s}px;display:inline-grid;place-items:center;font-size:${s * 0.6}px;background:#ffffff14;vertical-align:middle">${['✦', '✧'][j]}</span>`;
const spIcon = (i, j, s) => ICONS_OK ? `<span class="por" style="width:${s}px;height:${s}px;background-image:url(assets/icons.png);background-size:${s * 3}px ${s * 4}px;background-position:${-j * s}px ${-i * s}px;background-color:transparent;border-radius:0;vertical-align:middle"></span>` : '';
function porStyle(who, size) {
  const p = PORT[who]; if (!p) return 'display:none';
  const [nm, cx, cy] = p, [c, r] = SHEET[nm];
  return `width:${size}px;height:${size}px;background-image:url(assets/${nm}.png);background-size:${c * size}px ${r * size}px;background-position:${-cx * size}px ${-cy * size}px`;
}

// ---------- 색과 빛 ----------
const COL = {
  red: { core: '#fff4c8', mid: '#ff9a3a', out: '#e83a22' }, blue: { core: '#ffffff', mid: '#8ee0ff', out: '#2f6cff' },
  green: { core: '#f6ffd8', mid: '#9be862', out: '#23994a' }, gold: { core: '#fffbe8', mid: '#ffe08a', out: '#ff9a3a' },
  pink: { core: '#ffffff', mid: '#ffb0d8', out: '#e85aa0' }, dark: { core: '#f0d8ff', mid: '#8a3cff', out: '#2a0850' },
  white: { core: '#ffffff', mid: '#fff6c8', out: '#ffd36b' }, violet: { core: '#ffffff', mid: '#d59bff', out: '#7a2cff' },
};
const glowCache = {};
function glow(c, r) {
  const k = c + r; if (glowCache[k]) return glowCache[k];
  const s = Math.max(4, Math.ceil(r * 4)), g = document.createElement('canvas'); g.width = g.height = s;
  const x = g.getContext('2d'), C = COL[c], gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, C.core); gr.addColorStop(0.22, C.core); gr.addColorStop(0.32, C.mid); gr.addColorStop(0.55, C.out + 'aa'); gr.addColorStop(1, C.out + '00');
  x.fillStyle = gr; x.fillRect(0, 0, s, s); return glowCache[k] = g;
}
let EBQ = []; let P = [], FLASH = [], NUMS = [], BUB = [], SHAKE = 0, FXS = [];
// 이펙트 그림 (fx.png 4×3): 0 검격 1 방패막 2 검기 3 치유 기둥 4 성역 마법진 5 충격파 6 초록 화살 7 폭발 8 불기둥 9 냉기 고리 10 빛 구체 11 암흑 폭발
// 마왕 탄 그림 (ebs.png 4×4): 0 화염탄 1 불씨 2 화염기둥 3 경고 마법진 4 눈꽃 5 얼음창 6 고드름 7 얼음벽 8 낙엽 9 꽃잎 10 포자 11 가시덩굴 12 암흑구체 13 암흑별 14 레이저 15 소환진
function drawEbs(i, x, y, w, h, rot = 0, alpha = 1) {
  const im = IMG.ebs; if (!im) return false; const S = 96;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, (i % 4) * S, Math.floor(i / 4) * S, S, S, -w / 2, -h / 2, w, h); ctx.restore(); return true;
}
const FX = { slash: 0, shield: 1, wave: 2, heal: 3, sanct: 4, shock: 5, arrow: 6, boom: 7, pillar: 8, frost: 9, orb: 10, dark: 11 };
function drawFx(i, x, y, w, h, rot = 0, alpha = 1, add = false) {
  const im = IMG.fx; if (!im) return false; const S = 96;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.globalAlpha *= alpha; if (add) ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, (i % 4) * S, Math.floor(i / 4) * S, S, S, -w / 2, -h / 2, w, h); ctx.restore(); return true;
}
function fx(i, x, y, size, life = 0.35, o = {}) { if (IMG.fx) FXS.push({ i, x, y, size, life, t: 0, ...o }); }
function spark(x, y, c, n, sp) { for (let i = 0; i < n && P.length < 700; i++) { const a = rnd(0, TAU), v = rnd(sp * 0.3, sp); P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.25, 0.6), c, r: rnd(1.5, 3) }); } }
function flash(x, y, r, c) { FLASH.push({ x, y, r, c, t: 0 }); }
function num(x, y, v, c) { NUMS.push({ x: x + rnd(-8, 8), y, v, t: 0, c }); }
function bubble(who, text, d = 2.6) { BUB = BUB.filter(b => b.who !== who); BUB.push({ who, text, t: 0, d }); }
let sayT; function say(t, d = 2400) { const b = $('banner'); b.textContent = t; b.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => b.classList.remove('on'), d); }

// =====================================================================
// 용사 파티
// =====================================================================
// el: 공격 속성 (fire 불 · ice 얼음 · light 빛 · null 무속성). 마왕 패턴과 상성이 있어요.
// 스펠: 영웅마다 5종. 시작할 땐 기본 공격만 있고, 마왕 체력을 1/3 깎을 때마다 하나씩 얻거나 레벨을 올려요.
// 영웅당 최대 3개. 레벨은 1~3, 3레벨에서 성질이 바뀌어요. 얻은 스펠은 모두 동시에 써요.
const HEROES = [
  { id: 'hero', name: '용사', max: 170, spd: 150, skill: 0.6, home: 330, col: '#ffd36b',
    basic: '1초마다 검기를 날려요 (피해 9)',
    skills: [
      { k: 'charge', name: '성검 돌격', el: null, how: '마왕 바로 아래로 붙어요. 피하기는 서툴러져요', lv: ['0.8초마다 뛰어올라 베기 (피해 24)', '0.6초마다 베기 (피해 32)', '★천공참: 네 번째 베기마다 80 피해 + 주변 탄을 베어 지워요'] },
      { k: 'guard', name: '수호의 방패', el: 'light', how: '파티 맨 앞에 버텨요', lv: ['앞쪽 반경 44 탄을 막고, 1.5초마다 막은 만큼 센 반격 검기 (10 + 막은 탄 1개당 1.5)', '방패 반경 60, 막은 탄 1개당 반격 +3', '★반사: 막은 탄을 그대로 마왕에게 되튕겨요 (한 발 5)'] },
      { k: 'wave', name: '빛의 검기', el: null, how: '거리를 두고 싸워요', lv: ['1.2초마다 큰 검기 (피해 14)', '0.85초마다 검기 (피해 18)', '★삼연 검기: 세 갈래로 관통해요'] },
      { k: 'taunt', name: '도발의 함성', el: null, how: '마왕의 조준탄을 자기에게 끌어요', lv: ['7초마다 2.5초 동안 마왕이 용사만 노려요. 그동안 받는 피해 -30%', '3.5초 동안, 받는 피해 -50%', '★투지: 도발 중 파티 초당 3 회복, 용사 피해 +50%'] },
      { k: 'valor', name: '회전 베기', el: null, how: '탄 사이로 파고들어요', lv: ['3.5초마다 몸을 돌려 베기: 반경 70 탄을 지우고, 마왕이 가까우면 피해 24', '2.5초마다, 반경 95, 피해 34', '★칼날 폭풍: 돌 때마다 검기 8개가 사방으로 퍼져요 (발당 10)'] }] },
  { id: 'saint', name: '성녀', max: 100, spd: 130, skill: 0.55, home: 180, col: '#fff6c8',
    basic: '1.4초마다 빛 탄 (피해 5) · 2.5초마다 가장 다친 동료 +5 회복 · 곁에 쓰러진 동료를 10초 만에 일으켜요',
    skills: [
      { k: 'heal', name: '치유의 기도', el: null, how: '다친 동료 쪽으로 가요', lv: ['1.4초마다 가장 다친 동료 +9 회복. 곁에 쓰러진 동료를 6초 만에 일으켜요', '1.1초마다 +13 회복', '★축복의 손: 두 명씩 치유, 넘친 만큼 보호막(최대 25), 부활 3초'] },
      { k: 'sanct', name: '성역', el: null, how: '한자리에 서고, 동료가 원 안으로 모여요', lv: ['발밑 반경 110 성역: 안의 동료 받는 피해 -30%, 초당 +2', '반경 140, 피해 -45%, 초당 +3', '★성지: 안의 동료 공격 +30%, 1초마다 안쪽 탄 3개 정화'] },
      { k: 'purify', name: '정화의 빛', el: 'light', how: '상태 이상 걸린 동료 쪽으로 가요', lv: ['6초마다 반경 120 탄을 지우고 주변 동료 +8 회복·상태 이상 해제', '4초마다, 반경 150, +12 회복', '★심판의 파동: 지운 탄 1개당 마왕 3 피해'] },
      { k: 'judge', name: '심판의 빛', el: 'light', how: '뒤에서 기도해요', lv: ['3초마다 마왕 머리 위로 빛기둥 (피해 28)', '2.2초마다 (피해 38)', '★연속 심판: 빛기둥이 세 번 연달아 내리치고 마왕 곁 탄을 태워요'] },
      { k: 'bless', name: '가호의 보호막', el: null, how: '뒤에서 기도해요', lv: ['7초마다 가장 다친 동료에게 보호막 20', '5초마다 두 명에게 보호막 30', '★성스러운 방벽: 파티 전원에게 보호막 30, 보호막이 깨질 때 주변 탄을 지워요'] }] },
  { id: 'archer', name: '신궁', max: 110, spd: 190, skill: 0.8, home: 250, col: '#9be862',
    basic: '0.6초마다 화살 (피해 6)',
    skills: [
      { k: 'snipe', name: '집중 사격', el: null, how: '조준하는 동안 멈춰 서요', lv: ['1.6초 조준 후 관통 화살 (피해 90)', '1.1초 조준, 피해 120', '★꿰뚫는 일격: 화살이 지나가는 길의 탄을 모두 부숴요'] },
      { k: 'rapid', name: '연사', el: null, how: '계속 움직여서 잘 안 맞아요', lv: ['0.2초마다 작은 화살 (피해 3.5)', '0.16초마다 두 발씩', '★화살비: 5초마다 마왕 위로 화살 14발이 쏟아져요 (발당 6)'] },
      { k: 'blast', name: '폭발 화살', el: null, how: '소환물이 많은 쪽을 노려요', lv: ['1.5초마다 터지는 화살 (반경 60, 피해 30)', '1.2초마다, 반경 80, 피해 42', '★연쇄 폭발: 폭발이 탄을 날리고 작은 폭발 3개로 퍼져요'] },
      { k: 'windstep', name: '질풍 회피', el: null, how: '빠르게 옆으로 굴러요', lv: ['4초마다 옆으로 구르며 0.4초 무적, 부채꼴 화살 3발 (발당 8)', '3초마다, 화살 5발', '★바람 잔상: 무적 0.8초, 화살이 관통하고 맞힌 곳에서 작게 터져요'] },
      { k: 'poison', name: '독화살', el: null, how: '거리를 두고 싸워요', lv: ['1.5초마다 독화살: 마왕에게 독 1겹 (최대 6), 1겹당 초당 2.5 피해', '1초마다, 최대 10겹', '★맹독 폭발: 독이 가득 차면 터져서 150 피해, 독은 처음부터'] }] },
  { id: 'mage', name: '마탑주', max: 90, spd: 125, skill: 0.45, home: 120, col: '#d59bff', fly: true,
    basic: '1초마다 마력탄 (피해 8)',
    skills: [
      { k: 'fire', name: '화염 폭풍', el: 'fire', how: '높이 떠서 장애물을 노려요', lv: ['1.8초마다 불기둥 (폭발 피해 22). 얼음벽·꽃·덩굴 우선', '1.4초마다 불기둥 두 개', '★운석: 세 번째마다 거대한 운석 (피해 110, 반경 100)'] },
      { k: 'frost', name: '빙결 결계', el: 'ice', how: '동료 곁에 붙어 다녀요', lv: ['몸 둘레 반경 90 냉기: 붉은·금빛 탄을 지우고 안의 동료는 화상이 빨리 꺼져요', '반경 130, 0.9초마다 얼음 화살 (피해 8)', '★절대영도: 모든 색의 탄을 지워요'] },
      { k: 'lumen', name: '성광', el: 'light', how: '파티 머리 위에 떠 있어요', lv: ['파티 위 반경 150을 밝혀 어둠 속 탄이 보여요. 0.9초마다 빛 화살 (피해 8)', '반경 200, 0.7초마다 (피해 12)', '★빛의 장막: 빛 안의 동료가 받는 피해 -20%'] },
      { k: 'arcane', name: '마력 화살', el: null, how: '뒤에서 쏴요', lv: ['1.3초마다 유도 마력탄 3발 (발당 4)', '5발, 발당 5', '★마력 폭풍: 8발, 마력탄이 닿는 탄을 부숴요'] },
      { k: 'chrono', name: '시간 왜곡', el: null, how: '뒤에서 시계를 돌려요', lv: ['12초마다 2초 동안 마왕 탄이 느려져요 (40% 속도)', '3초 동안, 그동안 파티 스펠이 2배 빨리 돌아요', '★시간 정지: 탄이 2.5초 동안 완전히 멈춰요'] }] },
];
let SK = [{}, {}, {}, {}]; // 영웅별 스펠 레벨 {charge: 2, ...}
const lv = (i, k) => SK[i][k] || 0, has = (p, k) => !!(p && !p.down && SK[p.i][k]), owned = i => Object.keys(SK[i]);
const skDef = (i, k) => HEROES[i].skills.find(s => s.k === k);
let CUR = -1, TSTOP = 0, TSLOW = 0; // CUR: 지금 공격한 영웅, TSTOP: 시간 정지
let PT = []; // 전투 중 파티 상태
function makeParty() {
  PT = HEROES.map((d, i) => { const mx = d.max * DIFF.hpK;
    return { ...d, i, hp: mx, max: mx, skill: d.skill, spd: d.spd, shield: 0, endured: false, inv: 0, focus: 0, taunt: 0, tm: {}, cnt: 0, x: d.home, y: d.fly ? GROUND - 120 : GROUND, vx: 0, vy: 0, ground: !d.fly,
      freeze: 0, burn: 0, burnT: 0, root: 0, frozen: 0, down: false, rev: 0, aim: 0, tx: d.home, ty: GROUND - 120, think: 0, hit: 0, act: 0, face: 1 }; });
}
const alive = () => PT.filter(p => !p.down);

// =====================================================================
// 마왕과 4패턴
// =====================================================================
const PATTERNS = [
  { name: '연옥으로의 초대', tag: '적염', el: 'fire', hp: 2400, cc: '#ff7a3c', line: '인간들이여, 그 탑에 손대지 마라.', brk: '…하나가 풀렸군.' },
  { name: '영원히 얼어붙은 궁전', tag: '청빙', el: 'ice', hp: 4000, cc: '#5cc8ff', line: '내가 왜 이 탑을 얼려 두었는지 생각해 본 적은 있느냐.', brk: '…둘. 이대로는…' },
  { name: '대삼림의 파멸', tag: '녹림', el: 'forest', hp: 5000, cc: '#7fdc5a', line: '돌아가라. 지금이라도 늦지 않았다.', brk: '…셋. 마지막 봉인만은…' },
  { name: '태초의 어둠', tag: '흑야', el: 'dark', hp: 5800, cc: '#b98cff', line: '봉인이… 흔들린다… 멈춰라!', brk: '' },
];
// 상성: 공격 속성 → 패턴 속성 배율
const AFF = { fire: { ice: 1.6, forest: 1.6, fire: 0.6 }, ice: { fire: 1.6, ice: 0.6 }, light: { dark: 1.6 } };
const aff = (el, ph) => (el && AFF[el] && AFF[el][PATTERNS[ph].el]) || 1;
let K = {}; // 마왕
let EB = [], AB = [], TG = [], FLW = [], VINE = [], LAS = [];
let wallL = 0, wallT = 0; // 궁전의 얼음벽: 왼쪽 두께, 천장 두께
// 탑: 그림 한 칸(240)을 높이 TH로 그려요. 봉인 문양 네 개는 그림 속 위치(칸 좌표)를 따라가요.
const TH = 360, TOWER = { x: 862, top: 120, seal: [1, 1, 1, 1] };
const SEALS = [[63, 58], [180, 70], [68, 130], [168, 160]];
const sealPos = i => ({ x: TOWER.x - TH / 2 + SEALS[i][0] / 240 * TH, y: GROUND + 6 - TH + SEALS[i][1] / 240 * TH });
const balcony = () => ({ x: TOWER.x - 4, y: GROUND + 6 - TH + 0.3 * TH });

const G = { scene: 'title', paused: false, speed: 1, t: 0, sound: SFX.on };
const DIFF0 = { name: '기본', bulK: 1, hpK: 1.05, dmgK: 1.1 }; let DIFF = DIFF0;
let ST = {}; // 기록: 시간, 교체, 쓰러짐
let battleT = 0, phaseT = 0, lull = 0, selHero = 0, lastPhase = 0;

function startBattle(fromPhase = 0) {
  G.scene = 'battle'; G.paused = false; G.modal = null; AUGQ = []; UI.innerHTML = '';
  EB = []; AB = []; TG = []; FLW = []; VINE = []; LAS = []; P = []; FLASH = []; NUMS = []; BUB = []; FXS = [];
  wallL = 0; wallT = 0; makeParty();
  K = { x: 640, y: 200, ph: fromPhase, hp: PATTERNS[fromPhase].hp, t: 0, r: 32, hit: 0, ang: 0, c: {}, enr: false };
  TOWER.seal = [0, 1, 2, 3].map(i => i >= fromPhase ? 1 : 0);
  battleT = 0; lull = 2; startPhase(fromPhase); buildHUD();
}
function startPhase(i) {
  if (i !== 1) { wallL = 0; wallT = 0; }
  K.ph = i; K.hp = PATTERNS[i].hp; K.t = 0; K.c = {}; K.next = null; K.enr = false; K.g1 = 0; K.g2 = 0; K.poison = 0; JUDGE = []; TSTOP = 0; TSLOW = 0; K.towerShot = 0; phaseT = 0; for (const p of PT) p.endured = false;
  const pt = PATTERNS[i]; const cd = $('card'); cd.innerHTML = `${pt.tag} 「${pt.name}」<small>마왕 · ${i + 1}번째 패턴</small>`; cd.style.setProperty('--cc', pt.cc); cd.classList.add('on'); setTimeout(() => cd.classList.remove('on'), 3500);
  bubble('king', pt.line, 3.5); sfx('boss'); playChat(i);
}
function breakPhase() {
  const i = K.ph; ST.phases = i + 1;
  for (const b of EB) spark(b.x, b.y, '#ffe08a', 1, 60); EB = []; TG = []; LAS = []; VINE = [];
  for (const f of FLW) spark(f.x, f.y - 20, '#9be862', 10, 140); FLW = [];
  TOWER.seal[i] = 0; flash(sealPos(i).x, sealPos(i).y, 60, 'violet'); SHAKE = 0.4; sfx('break');
  for (const p of PT) { if (p.down) { p.down = false; p.hp = p.max * 0.5; flash(p.x, p.y - 20, 40, 'white'); } p.burn = 0; p.frozen = 0; p.root = 0; }
  if (i === 3) { winBattle(); return; }
  if (PATTERNS[i].brk) bubble('king', PATTERNS[i].brk, 3);
  queueAug(1, `「${PATTERNS[i].name}」 격파!`);
  say(`「${PATTERNS[i].name}」 격파!`); lastPhase = i + 1; lull = 3; K.next = i + 1;
}


// ---------- 마왕 탄 ----------
function eb(o) { if (EB.length > 1400) return; const b = Object.assign({ t: 0, r: 6, c: 'red', dmg: 6, life: 14, shape: 'orb' }, o); b.vx *= DIFF.bulK; b.vy *= DIFF.bulK; b.id = EB.length + Math.random() * 1e6 | 0; EB.push(b); return b; }
function ringE(x, y, n, sp, ph, o = {}) { for (let i = 0; i < n; i++) { const a = ph + i / n * TAU; eb({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ...o }); } }
function every(key, sec) { sec /= [1, 1.18, 1.32, 1.42][K.ph] || 1; K.c[key] = (K.c[key] || 0) + DT; if (K.c[key] >= sec) { K.c[key] -= sec; return true; } return false; }
const tgtHero = () => (tauntOn() ? PT[0] : pick(alive())) || PT[0];
let DT = 1 / 60;

function updateKing(dt) {
  K.t += dt; phaseT += dt; K.hit = Math.max(0, K.hit - dt); K.cast = Math.max(0, (K.cast || 0) - dt);
  K.x = 640 + Math.sin(K.t * 0.35) * 34; K.y = 200 + Math.sin(K.t * 0.7) * 22;
  if (K.eyeFlash) K.eyeFlash = Math.max(0, K.eyeFlash - dt);
  if (lull > 0) return;
  const ph = K.ph, enr = K.hp < PATTERNS[ph].hp * 0.5; if (enr && !K.enr) { K.enr = true; say('마왕이 힘을 끌어올려요'); sfx('boss'); }
  const gp = G.got || (G.got = {}), gk = n => ph + '-' + n;
  if (!gp[gk(1)] && K.hp < PATTERNS[ph].hp * 2 / 3) { gp[gk(1)] = 1; queueAug(1, '마왕 체력 1/3 돌파'); }
  if (!gp[gk(2)] && K.hp < PATTERNS[ph].hp / 3) { gp[gk(2)] = 1; queueAug(1, '마왕 체력 2/3 돌파'); }
  if (ph === 0) { // 연옥으로의 초대
    if (every('spiral', enr ? 0.11 : 0.15)) { const n = enr ? 3 : 2; for (let k = 0; k < n; k++) { const a = K.t * 1.5 + k / n * TAU; eb({ x: K.x, y: K.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 7, c: 'red', dmg: 6, burn: 1 }); } }
    if (every('pillar', enr ? 1.6 : 2.3)) { K.cast = 0.6; for (let k = 0; k < (enr ? 2 : 1); k++) { const t = tgtHero(); TG.push({ k: 'pillar', x: clamp(t.x + rnd(-20, 20), 30, 760), t: 0, warn: 1.0, dur: 0.6 }); } }
    if (every('rain', enr ? 0.42 : 0.6)) eb({ x: rnd(20, 760), y: -10, vx: rnd(-20, 20), vy: rnd(140, 190), r: 4, c: 'gold', dmg: 4, burn: 1 });
  }
  if (ph === 1) { // 영원히 얼어붙은 궁전
    wallL = Math.min(230, wallL + dt * (enr ? 9 : 5)); wallT = Math.min(150, wallT + dt * (enr ? 6 : 3.5));
    if (every('icicle', enr ? 2.4 : 3)) { const g1 = rnd(wallL + 60, 330), g2 = rnd(400, 600); K.gaps = [g1, g2]; for (let x = wallL + 20; x < 740; x += 46) if (Math.abs(x - g1) > 62 && Math.abs(x - g2) > 62) TG.push({ k: 'icicle', x, t: 0, warn: 0.9, dur: 0 }); }
    if (every('flake', 3)) { K.cast = 0.6; const ph0 = rnd(0, TAU); for (let i = 0; i < 18; i++) { const a = ph0 + i / 18 * TAU; eb({ x: K.x, y: K.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, r: 6, c: 'blue', shape: 'flake', dmg: 6, stop: 1, a }); } }
    if (enr && every('lance', 4)) for (let k = 0; k < 6; k++) { const t = tgtHero(), a = Math.atan2(t.y - 20 - K.y, t.x - K.x) + (k - 2.5) * 0.08; eb({ x: K.x, y: K.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 6, c: 'blue', shape: 'shard', dmg: 9 }); }
  }
  if (ph === 2) { // 대삼림의 파멸
    if (every('seed', 5.5) && FLW.length < (enr ? 4 : 3)) { K.cast = 0.7; const x = rnd(360, 640); FLW.push({ x, y: GROUND, hp: 260, max: 260, t: 0, grow: 0 }); eb({ x: K.x, y: K.y, vx: (x - K.x) * 1.2, vy: -120, ay: 400, r: 5, c: 'green', dmg: 4, life: 1.2 }); }
    if (every('vine', enr ? 2.6 : 3.4)) VINE.push({ x: K.x - 40, hp: 60, spd: 210 });
    if (every('leaf', 1.8)) { const t = tgtHero(), a0 = Math.atan2(t.y - 20 - K.y, t.x - K.x); for (let k = -4; k <= 4; k++) { const a = a0 + k * 0.13; eb({ x: K.x, y: K.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 5, c: 'green', shape: 'leaf', dmg: 6 }); } }
  }
  if (ph === 3) { // 태초의 어둠
    const n = enr ? 6 : 4; if (LAS.length !== n) { LAS = []; for (let i = 0; i < n; i++) LAS.push({ a: i / n * TAU, warm: 1.2 }); }
    for (const L of LAS) { L.a += dt * 0.32; L.warm = Math.max(0, L.warm - dt); }
    if (every('orb', 0.1)) { const a = rnd(Math.PI * 0.45, Math.PI * 1.55); eb({ x: K.x, y: K.y, vx: Math.cos(a) * rnd(90, 150), vy: Math.sin(a) * rnd(90, 150), r: 7, c: 'dark', dmg: 7, dark: 1 }); }
    if (every('ring', 3.2)) { K.cast = 0.5; ringE(K.x, K.y, 20, 110, rnd(0, TAU), { r: 6, c: 'violet', dmg: 6, dark: 1 }); }
    if (enr && every('tower', 5)) { K.cast = 0.8; fx(FX.dark, K.x, K.y, 90, 0.5, { grow: 0.5 }); // 복선: 마왕이 탑 쪽으로 쏘아 봉인을 덧씌워요
      for (let k = 0; k < 8; k++) { const sp = sealPos(k % 4), a = Math.atan2(sp.y - K.y, sp.x - K.x) + rnd(-0.1, 0.1); eb({ x: K.x, y: K.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 7, c: 'violet', dmg: 0, toTower: 1 }); }
      K.towerShot++; if (K.towerShot === 1) bubble('princess', '꺄악! 살려줘요!', 2.6); if (K.towerShot === 2) bubble('mage', '마왕이 공주님을 노려!', 2.4);
    }
    if (!K.said30 && K.hp < PATTERNS[3].hp * 0.3) { K.said30 = true; bubble('king', '그 아이를… 풀면… 안 된다…', 3.5); }
  }
}
function updateHazards(dt) {
  for (const g of TG) {
    g.t += dt;
    if (g.k === 'pillar' && g.t > g.warn && !g.fired) { g.fired = true; SHAKE = Math.max(SHAKE, 0.15); sfx('boom'); for (const p of alive()) if (Math.abs(p.x - g.x) < 30 && p.y > GROUND - 200) hurt(p, 20, { burn: 2, tag: 'pillar' }); }
    if (g.k === 'icicle' && g.t > g.warn && !g.fired) { g.fired = true; eb({ x: g.x, y: wallT + 4, vx: 0, vy: 60, ay: 900, r: 6, c: 'blue', shape: 'icicle', dmg: 10, freeze: 1.6 }); }
  }
  TG = TG.filter(g => g.t < g.warn + g.dur + 0.05);
  for (const f of FLW) {
    f.t += dt; f.grow = Math.min(1, f.grow + dt * 1.5); if (f.grow < 1) continue;
    f.c = (f.c || 0) + dt; if (f.c > 1.6) { f.c = 0; const ph = f.t * 0.7; for (let i = 0; i < 10; i++) { const a = ph + i / 10 * TAU; eb({ x: f.x, y: f.y - 34, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, r: 5, c: 'pink', shape: 'petal', dmg: 5 }); } }
  }
  for (const v of VINE) { v.x -= v.spd * dt; for (const p of alive()) if (!p.fly && p.y > GROUND - 14 && Math.abs(p.x - v.x) < 14 && !p.root) { p.root = 1.5; hurt(p, 8, { tag: 'vine' }); bubble(p.id, '덩굴에 묶였어!', 1.4); } }
  VINE = VINE.filter(v => v.x > wallL - 20 && v.hp > 0);
  if (K.ph === 3 && lull <= 0) for (const L of LAS) { if (L.warm > 0) continue; for (const p of alive()) { const d = segDist(p.x, p.y - 22, K.x, K.y, K.x + Math.cos(L.a) * 1400, K.y + Math.sin(L.a) * 1400); if (d < 12) hurt(p, 32 * dt, { quiet: 1, tag: 'laser' }); } }
}
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }

// ---------- 파티가 맞을 때 ----------
// ---------- 스펠 수치 ----------
const sanctR = () => [0, 110, 140, 140][lv(1, 'sanct')], frostR = () => [0, 90, 130, 130][lv(3, 'frost')], lumenR = () => [0, 150, 200, 200][lv(3, 'lumen')];
const gR = () => [0, 44, 60, 60][lv(0, 'guard')];
const tauntOn = () => PT[0] && !PT[0].down && (PT[0].taunt || 0) > 0;
function cdMul(p) { return TSLOW > 0 && lv(3, 'chrono') >= 2 ? 0.5 : 1; }
function dmgMul(p) { // 영웅별 피해 배율
  if (!p) return 1; let m = 1;
  if (p.i === 0 && lv(0, 'taunt') >= 3 && tauntOn()) m *= 1.5;
  if (p.i === 2) m *= 1 + 0.08 * (p.focus || 0);
  if (lv(1, 'sanct') >= 3 && inSanct(p)) m *= 1.3;
  return m;
}
function inSanct(p) { const s = PT[1]; return has(s, 'sanct') && Math.abs(p.x - s.x) < sanctR() && p.y > GROUND - 170; }
function inFrost(p) { const m = PT[3]; return has(m, 'frost') && Math.hypot(p.x - m.x, p.y - m.y) < frostR() + 40; }
function inLight(p) { return has(PT[3], 'lumen') && Math.hypot(lightPos().x - p.x, lightPos().y - p.y) < lumenR(); }

function hurt(p, d, o = {}) {
  if (p.down) return;
  if (p.inv > 0) return;
  if (inSanct(p)) d *= lv(1, 'sanct') >= 2 ? 0.55 : 0.7;
  d *= [1, 1.45, 1.85, 2.05][K.ph] || 1; // 2패턴부터 마왕이 더 세져요
  d *= (DIFF.dmgK || 1) * Math.min(1, 0.45 + 0.05 * SK.reduce((n, o) => n + Object.values(o).reduce((a, b) => a + b, 0), 0)); // 스펠이 적을 땐 마왕 공격이 약해요
  if (p.i === 0 && p.taunt > 0) d *= lv(0, 'taunt') >= 2 ? 0.5 : 0.7;
  if (lv(3, 'lumen') >= 3 && inLight(p)) d *= 0.8;
  if (p.shield > 0) { const s = Math.min(p.shield, d); p.shield -= s; d -= s; if (p.shield <= 0 && lv(1, 'bless') >= 3) { for (const b of EB) if (!b.toTower && Math.hypot(b.x - p.x, b.y - p.y + 20) < 110) b.dead = true; flash(p.x, p.y - 22, 60, 'gold'); } if (d <= 0) { spark(p.x, p.y - 22, '#cfe8ff', 2, 60); return; } }
  p.hp -= d; p.hit = 0.12; if (!o.quiet) { num(p.x, p.y - 42, Math.round(d), '#ff8080'); sfx('hurt'); if (d >= 9 && Math.random() < 0.25) bubble(p.id, pick(HURT_LINE[p.id]), 1.2); }
  if (o.burn && !inFrost(p)) { p.burn = Math.min(5, p.burn + o.burn); p.burnT = 4; }
  if (o.freeze) { p.frozen = o.freeze; bubble(p.id, '얼었어…!', 1.2); }
  if (p.hp <= 0) { p.hp = 0; p.down = true; p.rev = 0; ST.downs++; flash(p.x, p.y - 20, 40, 'red'); bubble(p.id, pick(DOWN_LINE[p.id]), 2.2); if (!alive().length) loseBattle(); }
}
// ---------- 전투 중 대사 ----------
// 용사 아론: 열혈·단순, 공주에게 첫눈에 반함 / 성녀 세레나: 상냥한 존댓말 속 독설, 파티 살림꾼
// 신궁 리엔: 시니컬한 엘프, 보상금만 생각 / 마탑주 그레고르: 의심 많은 노학자, 아무도 말을 안 들어 줌(복선)
const BARK = {
  hero: [['공주님, 조금만 기다리십시오!', '이 검에 맹세코!', '하하, 이 정도쯤이야!', '공주님이 보고 계신다… 질 수 없어!'],
    ['춥다… 하지만 내 마음은 뜨겁다!', '얼음 따위, 녹여 주마!', '세레나, 손이 얼어서 칼이 안 잡혀!'],
    ['풀이 발목을 잡는다… 비켜라!', '꽃이다! …베어도 되는 거지?', '공주님이 웃어 주셨어…!'],
    ['안 보여도 안다, 마왕은 저기다!', '마지막이다, 모두 버텨라!', '공주님… 곧 갑니다!']],
  saint: [['다치시면 제가 고쳐 드릴게요. …비용은 나중에요.', '아론 님, 앞만 보지 마세요.', '빛이여, 우리를 지켜 주세요.'],
    ['리엔 님, 화살 아껴 쓰세요. 그거 다 공금이에요.', '감기 걸리시면 안 돼요. 약값이 비싸요.', '추워도 기도는 멈추지 않아요.'],
    ['꽃가루 알레르기 있으신 분 손?', '그레고르 님, 또 혼잣말하세요?', '숲은 아름다운데… 왜 이렇게 아프죠.'],
    ['어둠 속에서도 빛은 꺼지지 않아요.', '조금만 더… 다들 살아서 돌아가요.', '끝나면 다 같이 따뜻한 수프 먹어요.']],
  archer: [['보상금은 선불로 받았어야 했는데.', '마왕 목에 현상금 얼마 걸렸더라?', '한 발 한 발이 돈이야.'],
    ['손가락이 얼었어. 추가 수당 청구한다.', '고드름 피하는 것도 일이야.', '이 궁전, 팔면 얼마나 나올까.'],
    ['숲에서 엘프를 이기려고? 웃기네.', '꽃 따위 다 꿰뚫어 주지.', '…이 숲, 울고 있어.'],
    ['안 보이는 건 쏠 수가 없잖아!', '끝나면 일 년은 쉰다.', '공주님, 사례금은 따로 주는 거지?']],
  mage: [['서두르지 말게, 아론. 신중하게 가세.', '흠, 이 불길… 좀 더 지켜보세.', '젊은이들은 늘 급하군.'],
    ['궁전 전체에 마법진이라… 조금 살펴보고 싶은데.', '아론, 한 걸음만 물러서서 보게.', '얼음이 이렇게 정교하다니… 흥미롭군.'],
    ['너무 쉽게 풀리는군… 조심하게.', '이 마법진 문양, 어디서 봤더라…', '내 나이 칠십, 신중해서 손해 본 적은 없네.'],
    ['한 번만 더 생각해 보세. …아니, 늦었나.', '어둠이 깊을수록 발밑을 보게.', '…누가 내 말 좀 들어 주게.']],
};
const PRINCESS = [
  ['흐윽… 용사님들…', '사슬이… 너무 아파요…', '용사님들, 제발…!', '무서워요… 빨리요…'],
  ['추워요… 손이… 얼 것 같아요…', '용사님… 저 여기 있어요…', '흐흑… 백 년 같은 하루예요…'],
  ['조금만… 힘내 주세요…', '사슬이… 조금 헐거워졌어요…!', '용사님들… 믿고 있어요…'],
  ['어두워요… 아무것도 안 보여요…', '거의 다 왔어요…! 제발…', '어서… 마왕을…!']],
  HURT_LINE = { hero: ['크윽!', '이 정도는!'], saint: ['아야…', '조심 좀 해 주세요!'], archer: ['칫!', '수당 추가!'], mage: ['허리가…!', '으음!'] },
  REVIVE_LINE = { hero: ['다시 일어선다!'], saint: ['…빛이여, 감사해요.'], archer: ['아직 보수를 못 받았어.'], mage: ['늙은이를 쉬게 두지 않는군.'] };
function updateBarks(dt) {
  G.barkT = (G.barkT ?? 6) - dt; G.prinT = (G.prinT ?? 9) - dt;
  if (G.barkT <= 0) { G.barkT = rnd(6, 10); const a = alive(); if (a.length) { const p = pick(a); bubble(p.id, pick(BARK[p.id][K.ph]), 2.6); } }
  if (G.prinT <= 0) { G.prinT = rnd(9, 14); bubble('princess', pick(PRINCESS[K.ph]), 2.8); }
}
// 패턴이 시작할 때 주고받는 짧은 대화 (말풍선이 차례로)
const PHASE_CHAT = [
  [['hero', '간다! 공주님을 구하러!'], ['archer', '보상금 잊지 마.'], ['princess', '용사님들…!']],
  [['saint', '봉인 하나가 풀렸어요.'], ['mage', '…다음은 좀 더 신중하게 가세.'], ['hero', '신중할 시간이 어디 있나, 그레고르!']],
  [['archer', '숲이 왜 이렇게 화가 났지?'], ['saint', '다들 다치지 않게 조심하세요.'], ['princess', '힘내세요…!']],
  [['king', '마지막 봉인이다… 이것만은 내줄 수 없다.'], ['mage', '잠깐, 아론. 한 번만 생각해…'], ['hero', '끝내자! 공주님이 기다리신다!']],
];
let CHATQ = [];
function playChat(ph) { CHATQ = PHASE_CHAT[ph].map((l, i) => ({ who: l[0], text: l[1], t: 1 + i * 2.4 })); G.barkT = 9; G.prinT = 12; }
function updateChat(dt) { for (const c of CHATQ) { c.t -= dt; if (c.t <= 0 && !c.done) { c.done = 1; bubble(c.who, c.text, 2.6); } } CHATQ = CHATQ.filter(c => !c.done); }
const DOWN_LINE = { hero: ['크윽… 공주님…', '아직… 이다…'], saint: ['빛이여… 조금만…', '치료비… 아직 못 받았는데…'], archer: ['쳇, 빗나갔나…', '이건… 계약에 없었어…'], mage: ['계산이… 틀렸어…', '그러니까… 내 말을…'] };

// =====================================================================
// 파티 AI
// =====================================================================
function noticed(p, b) {
  if (b.toTower || b.dmg <= 0) return false;
  let sk = p.skill;
  if (has(p, 'charge') && !has(p, 'guard')) sk = 0.35; if (has(p, 'rapid')) sk = Math.max(sk, 0.92); if (p.id === 'archer' && p.aim > 0) sk = 0.1;
  if (b.dark && !lit(b.x, b.y)) { if (Math.hypot(b.x - p.x, b.y - p.y + 20) > 60) return false; sk *= 0.45; }
  return ((b.id * 37 + p.i * 13) % 100) / 100 < sk;
}
function lit(x, y) { const m = PT[3]; return has(m, 'lumen') && Math.hypot(x - lightPos().x, y - lightPos().y) < lumenR(); }
function lightPos() { const a = alive(); const cx = a.length ? a.reduce((s, p) => s + p.x, 0) / a.length : 200; return { x: cx, y: GROUND - 150 }; }
function danger(p, cx, cy) { // 이 자리에 0.5초 동안 있으면 얼마나 위험한가
  let s = 0;
  for (const b of EB) {
    if (Math.abs(b.x - cx) > 130 || Math.abs(b.y - cy) > 160) continue; if (!noticed(p, b)) continue;
    for (let k = 0; k <= 5; k++) { const t = k * 0.1, bx = b.x + b.vx * t, by = b.y + b.vy * t + 0.5 * (b.ay || 0) * t * t; const d = Math.hypot(bx - cx, by - cy); if (d < b.r + 18) { s += (b.dmg + 2) * (1.2 - k * 0.15); break; } }
  }
  for (const g of TG) if (g.k === 'pillar' && !g.fired && Math.abs(g.x - cx) < 40) s += 40;
  for (const g of TG) if (g.k === 'icicle' && !g.fired && Math.abs(g.x - cx) < 26) s += 30;
  if (cx < wallL + 24) s += 200;
  if (K.ph === 3) for (const L of LAS) { const d = segDist(cx, cy, K.x, K.y, K.x + Math.cos(L.a + 0.18) * 1400, K.y + Math.sin(L.a + 0.18) * 1400); if (d < 26) s += L.warm > 0 ? 8 : 30; }
  return s;
}
function homeFor(p) { // 가진 스펠 중 우선순위가 높은 것이 자리를 정해요
  const a = alive();
  const front = Math.max(...a.filter(q => q !== p && !q.fly).map(q => q.x), 200);
  if (has(p, 'guard')) return Math.min(front + 50, 560);
  if (has(p, 'charge')) return K.x - 70 + Math.sin(battleT * 1.3) * 30;
  if (has(p, 'sanct')) return p.sx ?? (p.sx = clamp(p.x, wallL + 60, 420));
  if (p.i === 1 && PT.some(q => q.down)) return PT.find(q => q.down).x;
  if (has(p, 'heal')) { const d = PT.find(q => q.down && q !== p); if (d) return d.x; const lo = a.filter(q => q !== p).sort((x, y) => x.hp / x.max - y.hp / y.max)[0]; return lo ? lo.x - 30 : p.home; }
  if (has(p, 'purify')) { const af = a.find(q => q !== p && (q.burn > 1 || q.frozen > 0 || q.root > 0)); return af ? af.x : p.home + 40; }
  if (has(p, 'rapid')) return p.home + Math.sin(battleT * 1.7) * 110;
  if (inSanctMode() && p.id !== 'saint') return PT[1].x + (p.i - 1.5) * 34;
  return p.home + (K.ph === 1 ? wallL * 0.8 : 0);
}
const inSanctMode = () => has(PT[1], 'sanct');
function updateParty(dt) {
  for (const p of PT) {
    p.hit = Math.max(0, p.hit - dt); p.inv = Math.max(0, (p.inv || 0) - dt); p.act = Math.max(0, p.act - dt);
    if (p.down) { // 쓰러짐: 성녀가 곁에 있으면 일어나요
      const s = PT[1], rt = lv(1, 'heal') >= 3 ? 3 : lv(1, 'heal') ? 6 : 10; if (s && !s.down && Math.abs(s.x - p.x) < 50) { p.rev += dt; if (p.rev >= rt) { p.down = false; p.hp = p.max * 0.5; flash(p.x, p.y - 20, 50, 'white'); bubble(p.id, pick(REVIVE_LINE[p.id]), 1.8); sfx('up'); } } else p.rev = Math.max(0, p.rev - dt * 0.5);
      if (!p.fly) p.y = Math.min(GROUND, p.y + 300 * dt); continue;
    }
    if (p.burn > 0) { p.burnT -= dt; hurt(p, p.burn * 2 * dt, { quiet: 1, tag: 'burn' }); if (p.burnT <= 0) p.burn = 0; if (inFrost(p)) p.burn = Math.max(0, p.burn - dt); }
    p.frozen = Math.max(0, p.frozen - dt); p.root = Math.max(0, p.root - dt);
    const stuck = p.frozen > 0 || p.freeze > 0; p.freeze = Math.max(0, p.freeze - dt);
    // --- 움직일 곳 정하기 (0.1초마다) ---
    p.think -= dt;
    if (p.think <= 0 && !stuck) {
      p.think = 0.1;
      const hx = clamp(homeFor(p), wallL + 30, 560), cy = p.fly ? p.y - 30 : p.y - 22;
      let best = null, bs = 1e9; const opts = p.fly ? [[0, 0], [-50, 0], [50, 0], [0, -40], [0, 40], [-40, -30], [40, -30], [-40, 30], [40, 30]] : [[0], [-35], [35], [-70], [70]];
      if (!p.fly && TG.some(g => g.k === 'icicle' && !g.fired) && K.gaps) for (const gx of K.gaps) opts.push([clamp(gx - p.x, -180, 180)]); // 고드름 틈으로 달려가요
      const lock = has(p, 'sanct') || (p.id === 'archer' && p.aim > 0);
      for (const o of opts) {
        const nx = clamp(p.x + o[0], wallL + 24, 560), ny = p.fly ? clamp(cy + o[1], wallT + 40, GROUND - 60) : cy;
        let s = danger(p, nx, ny) + Math.abs(nx - hx) * (lock ? 0.6 : 0.05) + (p.fly ? Math.abs(ny - (GROUND - 150)) * 0.03 : 0);
        if (s < bs) { bs = s; best = [nx, ny]; }
      }
      p.tx = best[0]; if (p.fly) p.ty = best[1] + 30;
      if (has(p, 'sanct') && danger(p, p.x, cy) > 25) p.sx = best[0]; // 위험하면 성역을 옮겨요
      // 땅에 있는 캐릭터: 피할 데가 없으면 뛰어요
      if (!p.fly && p.ground && !p.root && bs > 14 && danger(p, p.x, p.y - 70) < bs * 0.5) { p.vy = -430; p.ground = false; }
      for (const v of VINE) if (!p.fly && p.ground && !p.root && v.x - p.x > 0 && v.x - p.x < 60) { p.vy = -380; p.ground = false; }
    }
    // --- 움직이기 ---
    if (!stuck && !p.root) { const sp = p.spd * (lock2(p) ? 0.25 : 1); const dx = p.tx - p.x; p.x += clamp(dx, -sp * dt, sp * dt); if (Math.abs(dx) > 2) p.face = dx > 0 ? 1 : -1; }
    if (p.fly) { if (!stuck) p.y += clamp(p.ty - p.y, -p.spd * dt, p.spd * dt); p.y = clamp(p.y, wallT + 70, GROUND - 40); }
    else { p.vy += 1300 * dt; p.y += p.vy * dt; if (p.y >= GROUND) { p.y = GROUND; p.vy = 0; p.ground = true; } }
    if (p.x < wallL + 18) { p.x = wallL + 18; if (K.ph === 1) hurt(p, 6 * dt, { quiet: 1, tag: 'wall' }); }
    p.x = clamp(p.x, 16, 560);
    // --- 맞았나 ---
    const hx = p.x, hy = p.y - 22;
    for (const b of EB) {
      if (b.dead || b.toTower || b.dmg <= 0) continue; const d = Math.hypot(b.x - hx, b.y - hy);
      if (has(p, 'guard') && d < gR() && b.x > hx - 8) { b.dead = true; p.blocked = Math.min(40, (p.blocked || 0) + (lv(0, 'guard') >= 2 ? 3 : 1.5)); spark(b.x, b.y, '#ffe08a', 3, 80); sfx('block'); if (lv(0, 'guard') >= 3) { CUR = 0; ab({ x: b.x, y: b.y, ...aimAt(p, K.x, K.y, 520), r: 4, c: 'gold', dmg: 5 }); } continue; } // 방패가 막아요
      if (d < b.r + 11) { b.dead = true; hurt(p, b.dmg, { burn: b.burn, freeze: b.freeze, tag: b.shape + '-' + b.c }); spark(b.x, b.y, COL[b.c].mid, 5, 120); }
    }
    if (!stuck) act(p, dt);
  }
}
const lock2 = p => (p.id === 'archer' && p.aim > 0) || has(p, 'sanct');

// ---------- 스펠별 행동 ----------
// ---------- 스펠별 행동: 얻은 스펠은 모두 각자 쿨다운으로 돌아가요 ----------
function ab(o) { AB.push(Object.assign({ t: 0, r: 5, c: 'gold', dmg: 10, life: 4, from: CUR }, o)); }
function aimAt(p, tx, ty, sp) { const a = Math.atan2(ty - (p.y - 26), tx - p.x); return { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }; }
function act(p, dt) {
  CUR = p.i; const T = p.tm || (p.tm = {}), cm = cdMul(p);
  const ready = (k, cd) => { T[k] = (T[k] ?? rnd(0, cd * 0.5)) - dt; if (T[k] <= 0) { T[k] = cd * cm; return true; } return false; };
  const L = k => lv(p.i, k);
  if (p.i === 0) {
    if (ready('basic', 1)) { p.act = 0.15; ab({ x: p.x + 16, y: p.y - 26, ...aimAt(p, K.x, K.y, 420), r: 6, c: 'white', dmg: 9, shape: 'wave' }); }
    if (L('charge') && Math.abs(p.x - K.x) < 140 && ready('charge', L('charge') >= 2 ? 0.6 : 0.8)) { if (p.ground) { p.vy = -520; p.ground = false; } p.act = 0.25; p.cnt = (p.cnt || 0) + 1;
      const big = L('charge') >= 3 && p.cnt % 4 === 0; hitKing(big ? 80 : L('charge') >= 2 ? 32 : 24, null, p.x, K.y + 30); fx(FX.slash, K.x - 10, K.y + 20, big ? 150 : 90, 0.3); spark(K.x - 20, K.y + 30, '#fff6c8', 8, 200); sfx('hit');
      if (big) { SHAKE = 0.2; for (const b of EB) if (!b.toTower && Math.hypot(b.x - p.x, b.y - p.y + 20) < 130) { b.dead = true; spark(b.x, b.y, '#fff6c8', 1, 60); } } }
    if (L('guard') && ready('guard', 1.5)) { p.act = 0.2; ab({ x: p.x + 20, y: p.y - 26, ...aimAt(p, K.x, K.y, 360), r: 8, c: 'white', dmg: 10 + (p.blocked || 0), shape: 'wave', el: 'light' }); p.blocked = 0; }
    if (L('wave') && ready('wave', L('wave') >= 2 ? 0.85 : 1.2)) { p.act = 0.2; const sp = L('wave') >= 3 ? [-0.14, 0, 0.14] : [0]; for (const o of sp) { const v = aimAt(p, K.x, K.y, 430), a = Math.atan2(v.vy, v.vx) + o; ab({ x: p.x + 20, y: p.y - 26, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: 9, c: 'white', dmg: L('wave') >= 2 ? 18 : 14, shape: 'wave', pierce: L('wave') >= 3 ? 1 : 0 }); } sfx('cast', 'white'); }
    if (L('valor') && ready('valor', L('valor') >= 2 ? 2.5 : 3.5)) { const R = L('valor') >= 2 ? 95 : 70; p.act = 0.3; fx(FX.slash, p.x, p.y - 24, R * 2, 0.35, { rot: battleT * 8 }); sfx('hit');
      for (const b of EB) if (!b.toTower && Math.hypot(b.x - p.x, b.y - p.y + 22) < R) { b.dead = true; spark(b.x, b.y, '#fff6c8', 1, 60); }
      if (Math.hypot(K.x - p.x, K.y - p.y) < R + 120) hitKing(L('valor') >= 2 ? 34 : 24, null, K.x, K.y);
      if (L('valor') >= 3) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; ab({ x: p.x, y: p.y - 24, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: 7, c: 'white', dmg: 10, shape: 'wave', life: 1.6 }); } }
    if (L('taunt')) { p.taunt = Math.max(0, (p.taunt || 0) - dt); if (ready('taunt', 7)) { p.taunt = L('taunt') >= 2 ? 3.5 : 2.5; bubble('hero', '이쪽이다, 마왕!', 1.4); flash(p.x, p.y - 26, 50, 'red'); sfx('boss'); }
      if (L('taunt') >= 3 && p.taunt > 0) for (const q of alive()) q.hp = Math.min(q.max, q.hp + 3 * dt); }
  }
  if (p.i === 1) {
    if (ready('basic', 1.4)) ab({ x: p.x, y: p.y - 30, ...aimAt(p, K.x, K.y, 320), r: 5, c: 'white', dmg: 5, el: 'light' });
    if (ready('mend', 2.5)) { const lo = alive().filter(q => q.hp < q.max).sort((x, y) => x.hp / x.max - y.hp / y.max)[0]; if (lo) { const a = 5 * DIFF.hpK; lo.hp = Math.min(lo.max, lo.hp + a); num(lo.x, lo.y - 50, '+' + Math.round(a), '#7fdc5a'); flash(lo.x, lo.y - 22, 18, 'white'); } }
    if (L('heal') && ready('heal', L('heal') >= 2 ? 1.1 : 1.4)) { const amt = (L('heal') >= 2 ? 13 : 9) * DIFF.hpK, n = L('heal') >= 3 ? 2 : 1;
      const los = alive().filter(q => q.hp < q.max).sort((x, y) => x.hp / x.max - y.hp / y.max).slice(0, n);
      for (const lo of los) { p.act = 0.3; const over = Math.max(0, lo.hp + amt - lo.max); lo.hp = Math.min(lo.max, lo.hp + amt); if (n === 2 && over > 0) lo.shield = Math.min(25, (lo.shield || 0) + over); num(lo.x, lo.y - 50, '+' + Math.round(amt), '#7fdc5a'); fx(FX.heal, lo.x, lo.y - 30, 70, 0.5, { grow: 0.2 }); }
      if (n === 2 && !los.length) for (const q of alive()) q.shield = Math.min(25, (q.shield || 0) + amt * 0.5); }
    if (L('sanct') && ready('sanct', 1)) { for (const q of alive()) if (inSanct(q) && q.hp < q.max) q.hp = Math.min(q.max, q.hp + (L('sanct') >= 2 ? 3 : 2) * DIFF.hpK);
      if (L('sanct') >= 3) { let n = 0; for (const b of EB) if (n < 3 && !b.toTower && !b.dead && Math.abs(b.x - p.x) < sanctR() && b.y > GROUND - 170) { b.dead = true; n++; spark(b.x, b.y, '#fff6c8', 2, 60); } } }
    if (L('purify') && ready('purify', L('purify') >= 2 ? 4 : 6)) { const R = L('purify') >= 2 ? 150 : 120; p.act = 0.4; flash(p.x, p.y - 20, R, 'white'); fx(FX.shock, p.x, p.y - 24, 80, 0.45, { grow: 2.6 }); sfx('shield');
      let n = 0; for (const b of EB) if (!b.toTower && Math.hypot(b.x - p.x, b.y - p.y + 20) < R) { b.dead = true; n++; }
      for (const q of alive()) if (Math.abs(q.x - p.x) < 220) { q.burn = 0; q.frozen = 0; q.root = 0; q.hp = Math.min(q.max, q.hp + (L('purify') >= 2 ? 12 : 8) * DIFF.hpK); }
      if (L('purify') >= 3 && n) hitKing(n * 3, 'light', K.x, K.y); }
    if (L('judge') && ready('judge', L('judge') >= 2 ? 2.2 : 3)) { p.act = 0.4; const d = L('judge') >= 2 ? 38 : 28; JUDGE.push({ t: 0, n: L('judge') >= 3 ? 3 : 1, d, done: 0 }); }
    if (L('bless') && ready('bless', L('bless') >= 2 ? 5 : 7)) { p.act = 0.3; const amt = L('bless') >= 2 ? 30 : 20, tg = L('bless') >= 3 ? alive() : alive().sort((x, y) => x.hp / x.max - y.hp / y.max).slice(0, L('bless') >= 2 ? 2 : 1);
      for (const q of tg) { q.shield = Math.max(q.shield || 0, amt); fx(FX.shield, q.x, q.y - 24, 50, 0.5); flash(q.x, q.y - 22, 26, 'gold'); } sfx('shield'); }
  }
  if (p.i === 2) {
    if (L('snipe')) {
      if (p.aim > 0) { p.aim -= dt; if (p.aim <= 0) { T.snipe = 0.5; ab({ x: p.x + 16, y: p.y - 30, ...aimAt(p, K.x, K.y, 950), r: 6, c: 'green', dmg: L('snipe') >= 2 ? 120 : 90, pierce: 1, clearB: L('snipe') >= 3, shape: 'arrow', trail: [] }); sfx('cast', 'green'); SHAKE = 0.1; } }
      else if (ready('snipe', 0.5)) p.aim = L('snipe') >= 2 ? 1.1 : 1.6;
    }
    if (p.aim > 0) return;
    if (ready('basic', 0.6)) { p.act = 0.12; ab({ x: p.x + 14, y: p.y - 30, ...aimAt(p, K.x, K.y, 620), r: 4, c: 'green', dmg: 6, shape: 'arrow' }); }
    if (L('rapid') && ready('rapid', L('rapid') >= 2 ? 0.16 : 0.2)) { p.act = 0.12; for (let n = 0; n < (L('rapid') >= 2 ? 2 : 1); n++) { const t = FLW.length && Math.random() < 0.4 ? pick(FLW) : null; ab({ x: p.x + 14, y: p.y - 30 - n * 8, ...aimAt(p, t ? t.x : K.x + rnd(-20, 20), t ? t.y - 30 : K.y + rnd(-20, 20), 620), r: 4, c: 'green', dmg: 3.5, shape: 'arrow' }); } }
    if (L('rapid') >= 3 && ready('rain', 5)) { for (let n = 0; n < 14; n++) ab({ x: K.x + rnd(-60, 60), y: -20 - n * 25, vx: 0, vy: 640, r: 4, c: 'green', dmg: 6, shape: 'arrow', life: 2 }); sfx('cast', 'green'); }
    if (L('blast') && ready('blast', L('blast') >= 2 ? 1.2 : 1.5)) { p.act = 0.3; const v = VINE[0], f = FLW.slice().sort((a, b) => a.hp - b.hp)[0]; let tx = K.x, ty = K.y; if (v && v.x < p.x + 260) { tx = v.x - 30; ty = GROUND; } else if (f) { tx = f.x; ty = f.y - 30; }
      const T2 = 0.7; ab({ x: p.x + 10, y: p.y - 30, vx: (tx - p.x) / T2, vy: (ty - (p.y - 30)) / T2 - 0.5 * 600 * T2, ay: 600, r: 6, c: 'gold', dmg: 0, boom: L('blast') >= 2 ? 42 : 30, boomR: L('blast') >= 2 ? 80 : 60, clr: L('blast') >= 3, shape: 'arrow', life: T2 + 0.02, trail: [] }); }
    if (L('windstep') && ready('windstep', L('windstep') >= 2 ? 3 : 4)) { const dir = p.x < 300 ? 1 : p.x > 480 ? -1 : (Math.random() < 0.5 ? -1 : 1); p.x = clamp(p.x + dir * 90, wallL + 24, 560); p.tx = p.x; p.inv = L('windstep') >= 3 ? 0.8 : 0.4; p.act = 0.25; spark(p.x, p.y - 20, '#7fe0c0', 10, 140);
      const n = L('windstep') >= 2 ? 5 : 3; for (let k = 0; k < n; k++) { const v = aimAt(p, K.x, K.y, 600), a = Math.atan2(v.vy, v.vx) + (k - (n - 1) / 2) * 0.1; ab({ x: p.x + 14, y: p.y - 30, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, r: 5, c: 'green', dmg: 8, shape: 'arrow', pierce: L('windstep') >= 3 ? 1 : 0, boomHit: L('windstep') >= 3 }); } sfx('cast', 'green'); }
    if (L('poison') && ready('poison', L('poison') >= 2 ? 1 : 1.5)) ab({ x: p.x + 14, y: p.y - 30, ...aimAt(p, K.x, K.y, 560), r: 5, c: 'green', dmg: 3, poison: 1, shape: 'arrow' });
  }
  if (p.i === 3) {
    if (ready('basic', 1)) { p.act = 0.15; ab({ x: p.x, y: p.y - 20, ...aimAt(p, K.x, K.y, 400), r: 6, c: 'violet', dmg: 8 }); }
    if (L('fire') && ready('fire', L('fire') >= 2 ? 1.4 : 1.8)) { p.act = 0.3; p.cnt = (p.cnt || 0) + 1; let tx = K.x; const f = FLW[0], v = VINE[0]; if (K.ph === 1 && wallL > 40) tx = wallL - 10; else if (v) tx = v.x; else if (f) tx = f.x;
      if (L('fire') >= 3 && p.cnt % 3 === 0) ab({ x: tx, y: -40, vx: 0, vy: 520, r: 26, c: 'red', dmg: 0, pillar: 1, meteor: 1, el: 'fire', life: 3, tx, pd: 110 });
      else for (let n = 0; n < (L('fire') >= 2 ? 2 : 1); n++) ab({ x: tx + n * 70, y: -20 - n * 60, vx: 0, vy: 700, r: 12, c: 'red', dmg: 0, pillar: 1, el: 'fire', life: 2, tx, pd: 22 });
      sfx('cast', 'red'); }
    if (L('frost')) { for (const b of EB) if ((L('frost') >= 3 ? !b.toTower : (b.c === 'red' || b.c === 'gold')) && Math.hypot(b.x - p.x, b.y - p.y) < frostR()) { b.dead = true; spark(b.x, b.y, '#bfe8ff', 2, 60); }
      if (L('frost') >= 2 && ready('frost', 0.9)) ab({ x: p.x, y: p.y, ...aimAt(p, K.x, K.y + 26, 420), r: 6, c: 'blue', dmg: 8, el: 'ice', shape: 'shard' }); }
    if (L('lumen') && ready('lumen', L('lumen') >= 2 ? 0.7 : 0.9)) { p.act = 0.25; ab({ x: p.x, y: p.y, ...aimAt(p, K.x, K.y + 26, 460), r: 6, c: 'white', dmg: L('lumen') >= 2 ? 12 : 8, el: 'light', trail: [] }); }
    if (L('arcane') && ready('arcane', 1.3)) { p.act = 0.25; const n = [0, 3, 5, 8][L('arcane')]; for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k - (n - 1) / 2) * 0.35; ab({ x: p.x, y: p.y - 20, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 4, c: 'violet', dmg: L('arcane') >= 2 ? 5 : 4, home: 1, clearB: L('arcane') >= 3, life: 3 }); } sfx('cast', 'violet'); }
    if (L('chrono') && ready('chrono', 12)) { p.act = 0.4; if (L('chrono') >= 3) { TSTOP = 2.5; say('시간 정지!', 1200); } else { TSLOW = L('chrono') >= 2 ? 3 : 2; say('시간 왜곡!', 1000); } flash(K.x, K.y, 120, 'blue'); fx(FX.frost, 300, 250, 300, 0.8, { grow: 0.5 }); sfx('break'); }
  }
}
let JUDGE = []; // 심판의 빛 (마왕 머리 위로 내리치는 빛기둥)
function updateJudge(dt) {
  for (const j of JUDGE) { j.t += dt; if (j.done < j.n && j.t >= j.done * 0.3 + 0.35) { j.done++; const c = CUR; CUR = 1; hitKing(j.d, 'light', K.x, K.y); CUR = c; fx(FX.heal, K.x, K.y - 20, 90, 0.4, { ar: 2.2 }); flash(K.x, K.y, 60, 'white'); sfx('hit');
      if (lv(1, 'judge') >= 3) for (const b of EB) if (!b.toTower && Math.hypot(b.x - K.x, b.y - K.y) < 90) b.dead = true; } }
  JUDGE = JUDGE.filter(j => j.done < j.n);
  if (TSTOP > 0) TSTOP -= dt; if (TSLOW > 0) TSLOW -= dt;
  if (K.poison > 0) { const d = K.poison * 2.5 * dt; K.hp -= d; ST.dmg += d; K.pacc = (K.pacc || 0) + d; K.pt = (K.pt || 0) + dt; if (K.pt > 0.7) { num(K.x + rnd(-20, 20), K.y - 40, Math.round(K.pacc), '#9be862'); K.pacc = 0; K.pt = 0; }
    if (K.hp <= 0 && lull <= 0) { K.hp = 0; breakPhase(); } }
}
function addPoison() {
  const mx = lv(2, 'poison') >= 2 ? 10 : 6; K.poison = Math.min(mx, (K.poison || 0) + 1);
  if (K.poison >= mx && lv(2, 'poison') >= 3) { K.poison = 0; const c = CUR; CUR = 2; hitKing(150, null, K.x, K.y); CUR = c; fx(FX.boom, K.x, K.y, 140, 0.5, { grow: 0.4 }); flash(K.x, K.y, 90, 'green'); say('맹독 폭발!', 1000); SHAKE = 0.25; }
}
// 스펠 설명 (지금 레벨)
function specText(i, k) { const L0 = lv(i, k), d = skDef(i, k); return L0 ? d.lv.slice(0, L0).join(' → ') : d.lv[0]; }
function hitKing(d, el, x, y) {
  if (lull > 0 || G.scene !== 'battle') return;
  const m = aff(el, K.ph); d *= m * (CUR >= 0 ? dmgMul(PT[CUR]) : 1); K.hp -= d; K.hit = 0.08; ST.dmg += d;
  num(x ?? K.x, (y ?? K.y) - 30, Math.round(d), m > 1 ? '#7fdc5a' : m < 1 ? '#9aa3bf' : '#ffe08a');
  if (K.hp <= 0) { K.hp = 0; breakPhase(); }
}
function updateAB(dt) {
  for (const b of AB) {
    CUR = b.from;
    if (b.home && b.t > 0.25) { const a = Math.atan2(K.y - b.y, K.x - b.x), sp = Math.hypot(b.vx, b.vy) + dt * 300, cur = Math.atan2(b.vy, b.vx); let da = a - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; const na = cur + clamp(da, -dt * 6, dt * 6); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
    if (b.clearB) for (const e of EB) if (!e.toTower && !e.dead && Math.abs(e.x - b.x) < 18 && Math.abs(e.y - b.y) < 18) { e.dead = true; spark(e.x, e.y, '#fff6c8', 1, 50); if (b.home) b.dead = true; }
    b.t += dt; b.vy += (b.ay || 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.trail) { b.trail.push(b.x, b.y); if (b.trail.length > 16) b.trail.splice(0, 2); }
    if (b.pillar) { if (b.y >= GROUND - 10) { b.dead = true; boomAt(b.x, GROUND - 20, b.meteor ? 100 : 70, b.pd || 20, 'fire'); if (b.meteor) { SHAKE = 0.35; wallL = Math.max(0, wallL - 80); } if (K.ph === 1 && b.x < wallL + 40) { wallL = Math.max(0, wallL - 46); wallT = Math.max(0, wallT - 18); spark(b.x, GROUND - 40, '#bfe8ff', 14, 200); } } else if (Math.hypot(b.x - K.x, b.y - K.y) < K.r + 10) { b.dead = true; boomAt(b.x, b.y, 60, 22, 'fire'); } continue; }
    if (b.t > b.life) { b.dead = true; if (b.boom) { boomAt(b.x, b.y, b.boomR || 62, b.boom, null); if (b.clr) { for (const e of EB) if (!e.toTower && Math.hypot(e.x - b.x, e.y - b.y) < b.boomR) e.dead = true; for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; boomAt(b.x + Math.cos(a) * 55, b.y + Math.sin(a) * 40, 34, 12, null); } } } continue; }
    if (b.x > W + 30 || b.y > H + 30 || b.x < -30 || b.y < -60) { b.dead = true; continue; }
    if (b.boom) continue;
    for (const f of FLW) if (f.grow >= 1 && Math.hypot(b.x - f.x, b.y - (f.y - 30)) < 26) { f.hp -= b.dmg * aff(b.el, 2) * 1.2; spark(b.x, b.y, '#ffb0d8', 3, 90); if (!b.pierce) b.dead = true; }
    if (b.dead) continue;
    if (Math.hypot(b.x - K.x, b.y - K.y) < K.r + b.r) { if (b.pierce) { if (b.hitK) continue; b.hitK = 1; } else b.dead = true; hitKing(b.dmg, b.el, b.x, b.y); if (b.poison) addPoison(); if (b.boomHit) { fx(FX.boom, b.x, b.y, 40, 0.3); hitKing(6, null, b.x, b.y); } spark(b.x, b.y, COL[b.c].mid, 5, 130); }
  }
  AB = AB.filter(b => !b.dead);
  for (const f of FLW) if (f.hp <= 0 && !f.gone) { f.gone = true; spark(f.x, f.y - 30, '#ffb0d8', 16, 200); flash(f.x, f.y - 30, 50, 'pink'); hitKing(30, null, f.x, f.y - 60); if (K.enr) ringE(f.x, f.y - 30, 12, 120, rnd(0, TAU), { r: 5, c: 'green', shape: 'spore', dmg: 5 }); }
  FLW = FLW.filter(f => !f.gone);
}
function boomAt(x, y, r, d, el) {
  fx(FX.boom, x, y, r * 1.6, 0.4, { grow: 0.3 });
  flash(x, y, r, el === 'fire' ? 'red' : 'gold'); spark(x, y, el === 'fire' ? '#ff9a3a' : '#ffe08a', 12, 220); sfx('boom');
  for (const f of FLW) if (Math.hypot(f.x - x, f.y - 30 - y) < r + 20) f.hp -= d * aff(el, 2) * 2.4;
  for (const v of VINE) if (Math.abs(v.x - x) < r + 10 && y > GROUND - 80) v.hp -= 999;
  if (Math.hypot(K.x - x, K.y - y) < r + K.r) hitKing(d, el, x, y);
}
function updateEB(dt) {
  if (TSTOP > 0) return; // 시간 정지
  if (TSLOW > 0) dt *= 0.4; // 시간 왜곡
  for (const b of EB) {
    b.t += dt;
    if (b.stop) { // 눈꽃: 퍼지다 멈췄다 다시 빨라져요
      const sp = b.t < 1 ? 120 : b.t < 1.6 ? 0 : 270; b.vx = Math.cos(b.a) * sp * DIFF.bulK; b.vy = Math.sin(b.a) * sp * DIFF.bulK; b.rot = (b.rot || 0) + dt * 3;
    }
    b.vy += (b.ay || 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.toTower && b.x > TOWER.x - 110) { b.dead = true; flash(b.x, b.y, 26, 'violet'); TOWER.pulse = 0.6; continue; }
    if (b.t > b.life || b.x < -40 || b.x > W + 40 || b.y > H + 30 || b.y < -80) b.dead = true;
    if (b.shape === 'icicle' && b.y > GROUND) { b.dead = true; spark(b.x, GROUND, '#bfe8ff', 6, 120); }
  }
  EB = EB.filter(b => !b.dead);
}

// =====================================================================
// 전투 루프
// =====================================================================
function updateBattle(dt) {
  DT = dt; battleT += dt; ST.time += dt; lull = Math.max(0, lull - dt);
  if (lull <= 0 && K.next != null) { const n = K.next; K.next = null; startPhase(n); }
  if (K.ph === 2 && !K.saidP && phaseT > 20) { K.saidP = true; bubble('princess', '힘내요 용사님들~♡', 3); } // 복선: 눈이 한 번 붉게
  updateKing(dt); updateHazards(dt); updateEB(dt); updateParty(dt); updateAB(dt); updateJudge(dt); if (lull <= 0) updateBarks(dt); updateChat(dt);
  for (const p of P) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; } P = P.filter(p => p.t < p.life);
  for (const f of FLASH) f.t += dt; FLASH = FLASH.filter(f => f.t < 0.35);
  for (const f of FXS) f.t += dt; FXS = FXS.filter(f => f.t < f.life);
  for (const n of NUMS) { n.t += dt; n.y -= 30 * dt; } NUMS = NUMS.filter(n => n.t < 0.9);
  for (const b of BUB) b.t += dt; BUB = BUB.filter(b => b.t < b.d);
  if (TOWER.pulse) TOWER.pulse = Math.max(0, TOWER.pulse - dt);
}

// ---------- 그리기 ----------
function drawBG() {
  ctx.imageSmoothingEnabled = false;
  if (IMG.bg_night) ctx.drawImage(IMG.bg_night, 0, 0, W, H); else { ctx.fillStyle = '#121830'; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = 'rgba(8,6,20,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0c0a18'; ctx.fillRect(0, GROUND + 4, W, H - GROUND);
  ctx.fillStyle = '#2a2240'; ctx.fillRect(0, GROUND + 2, W, 3);
}
function drawTower(princessForm = 0) {
  const tx = TOWER.x, img = drawCell('king', 2, 0, tx, GROUND + 6, TH);
  // 봉인 문양: 그림에 그려진 문양 위에 빛(켜짐)이나 어둠(꺼짐)을 덧씌워요
  for (let i = 0; i < 4; i++) { const on = TOWER.seal[i], q = sealPos(i), pl = TOWER.pulse || 0;
    ctx.save(); ctx.translate(q.x, q.y);
    if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(G.t * 3 + i) + pl; ctx.drawImage(glow('violet', 14), -28, -28, 56, 56); }
    else { ctx.globalAlpha = 0.75 - pl * 0.6; ctx.fillStyle = '#0a0614'; ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.fill(); }
    if (!img) { ctx.globalAlpha = on ? 0.95 : 0.3; ctx.strokeStyle = '#e6c8ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.stroke(); }
    ctx.restore(); }
  ctx.globalAlpha = 1;
  const b = balcony(), bob = Math.sin(G.t * 3) * 1.5;
  if (princessForm === 0) drawCell('princess', 0, 0, b.x, b.y + bob, 50);
  if (K.eyeFlash > 0) { ctx.fillStyle = '#ff2040'; ctx.fillRect(b.x - 6, b.y - 46, 3, 2); ctx.fillRect(b.x + 2, b.y - 46, 3, 2); }
}
function drawKing() {
  if (K.hp <= 0 && G.scene !== 'battle') return;
  const k = K.hit > 0;
  ctx.save(); ctx.globalAlpha = 0.5; ctx.drawImage(glow(PATTERNS[K.ph].el === 'fire' ? 'red' : PATTERNS[K.ph].el === 'ice' ? 'blue' : PATTERNS[K.ph].el === 'forest' ? 'green' : 'dark', 40), K.x - 80, K.y - 80, 160, 160); ctx.restore();
  ctx.globalAlpha = 1; if (K.cast > 0 && IMG.ebs) drawEbs(15, K.x, K.y + 20, 120 + (0.8 - K.cast) * 30, 120 + (0.8 - K.cast) * 30, battleT * 1.5, Math.min(0.6, K.cast * 1.5)); // 시전 마법진
  if (!drawCell('apostle', K.cast > 0 ? 1 : 0, 0, K.x, K.y + 66, 136)) drawKingFallback();
  if (k) { ctx.globalAlpha = 0.4; ctx.globalCompositeOperation = 'lighter'; drawCell('apostle', K.cast > 0 ? 1 : 0, 0, K.x, K.y + 66, 136); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
}
function drawKingFallback() { // 마왕 그림이 없을 때: 검은 망토, 뿔, 창백한 얼굴, 지팡이
  const x = K.x, y = K.y, fl = Math.sin(G.t * 2) * 4;
  ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = '#05030a'; ctx.lineWidth = 3;
  ctx.fillStyle = '#1c1428'; ctx.beginPath(); ctx.moveTo(x - 6, y - 30); ctx.lineTo(x - 58, y + 70 + fl); ctx.lineTo(x - 20, y + 60 - fl); ctx.lineTo(x + 4, y + 76 + fl); ctx.lineTo(x + 30, y + 58); ctx.lineTo(x + 40, y + 72 - fl); ctx.lineTo(x + 20, y - 24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2c2440'; ctx.fillRect(x - 16, y - 26, 32, 50); ctx.strokeRect(x - 16, y - 26, 32, 50);
  ctx.fillStyle = '#c8d0e0'; ctx.beginPath(); ctx.moveTo(x - 14, y - 40); ctx.lineTo(x - 24, y + 4); ctx.lineTo(x - 12, y - 10); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 14, y - 40); ctx.lineTo(x + 22, y + 2); ctx.lineTo(x + 12, y - 10); ctx.fill();
  ctx.fillStyle = '#e8e0f0'; ctx.beginPath(); ctx.arc(x, y - 40, 13, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a2a50'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 8, y - 50); ctx.quadraticCurveTo(x + s * 26, y - 62, x + s * 22, y - 78); ctx.lineTo(x + s * 14, y - 56); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#ff4060'; ctx.fillRect(x - 7, y - 42, 4, 2); ctx.fillRect(x + 3, y - 42, 4, 2);
  ctx.strokeStyle = '#8a6a40'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 30, y - 50); ctx.lineTo(x - 30, y + 50); ctx.stroke();
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('violet', 9), x - 48, y - 68, 36, 36); ctx.restore();
}
function drawHero(p) {
  const h = 56;
  ctx.save();
  if (p.down) { ctx.globalAlpha = 0.5; if (IMG.poses) { drawCell('poses', 3, p.i, p.x, p.y + 4, h); ctx.restore(); } else { ctx.translate(p.x, p.y - 8); ctx.rotate(-Math.PI / 2); drawCell('party', p.i, 0, 0, 30, h, false); ctx.restore(); }
    if (p.rev > 0) { ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y - 30, 14, -Math.PI / 2, -Math.PI / 2 + p.rev / 6 * TAU); ctx.stroke(); }
    return; }
  if (p.hit > 0) ctx.globalAlpha = 0.6;
  const bob = p.fly ? Math.sin(battleT * 3 + p.i) * 3 : 0;
  const pose = p.hit > 0.04 ? 2 : p.act > 0 || (p.id === 'archer' && p.aim > 0) ? 1 : 0;
  if (!(IMG.poses ? drawCell('poses', pose, p.i, p.x, p.y + bob, h, p.face < 0) : drawCell('party', p.i, 0, p.x, p.y + bob, h, p.face < 0))) { ctx.fillStyle = p.col; ctx.fillRect(p.x - 10, p.y - 40, 20, 40); }
  ctx.restore();
  if (has(p, 'guard')) { const gr = gR() * 0.9; if (!drawFx(FX.shield, p.x + gr * 0.55, p.y - 24, gr * 1.1, gr * 1.6, 0, 0.7, true)) { ctx.strokeStyle = '#ffe08acc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y - 22, gr, -1.1, 1.1); ctx.stroke(); } }
  if (p.frozen > 0) { ctx.fillStyle = '#bfe8ff66'; ctx.fillRect(p.x - 15, p.y - 50, 30, 50); }
  if (p.root > 0) { ctx.strokeStyle = '#4a8a2a'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(p.x, p.y - 8 - i * 9, 14, 0, TAU); ctx.stroke(); } }
  if (p.burn > 0) for (let i = 0; i < p.burn; i++) ctx.drawImage(glow('red', 3), p.x - 16 + i * 8, p.y - 58 + Math.sin(battleT * 8 + i) * 2, 12, 12);
  if (p.id === 'archer' && p.aim > 0) { ctx.strokeStyle = `rgba(155,232,98,${0.3 + (1.6 - p.aim) / 1.6 * 0.6})`; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(p.x + 14, p.y - 30); ctx.lineTo(K.x, K.y); ctx.stroke(); ctx.setLineDash([]); }
  // 체력 막대
  ctx.fillStyle = '#000a'; ctx.fillRect(p.x - 18, p.y - h - 10, 36, 4); ctx.fillStyle = p.hp / p.max > 0.35 ? '#7fdc5a' : '#ff6b6b'; ctx.fillRect(p.x - 18, p.y - h - 10, 36 * p.hp / p.max, 4);
}
function drawEB(b) {
  const C = COL[b.c]; if (!C) return;
  if (IMG.ebs) { // 그림 탄: 빛 번짐은 더하기로, 그림은 그대로
    const a = Math.atan2(b.vy, b.vx), r = b.r; let i = -1, w = r * 4.2, h = r * 4.2, rot = 0;
    if (b.shape === 'flake') { i = 4; rot = b.rot || 0; } else if (b.shape === 'shard') { i = 5; rot = a; w = r * 6; h = r * 3; } else if (b.shape === 'icicle') { i = 6; w = r * 3; h = r * 6; }
    else if (b.shape === 'leaf') { i = 8; rot = a; w = r * 5; } else if (b.shape === 'petal') { i = 9; rot = a; w = r * 5; } else if (b.shape === 'spore') { i = 10; const k = 1 + Math.sin(b.t * 10) * 0.2; w *= k; h *= k; }
    else if (b.c === 'red') { i = 0; rot = a; w = r * 5; } else if (b.c === 'gold') i = 1; else if (b.c === 'dark') { i = 12; rot = a; w = r * 5; } else if (b.c === 'violet') { i = 13; rot = b.t * 5; } else if (b.c === 'green') i = 10; else if (b.c === 'blue') { i = 4; rot = b.t * 3; }
    if (i >= 0) { ctx.globalAlpha = 0.45; ctx.drawImage(glow(b.c, r), b.x - r * 2, b.y - r * 2, r * 4, r * 4); ctx.globalAlpha = 1; EBQ.push([i, b.x, b.y, w, h, rot]); return; }
  }
  if (b.shape === 'shard' || b.shape === 'icicle') { const a = Math.atan2(b.vy, b.vx); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a); ctx.drawImage(glow(b.c, b.r), -b.r * 3, -b.r * 1.2, b.r * 6, b.r * 2.4); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(b.r * 2.4, 0); ctx.lineTo(-b.r * 1.5, -b.r * 0.45); ctx.lineTo(-b.r * 1.5, b.r * 0.45); ctx.fill(); ctx.restore(); return; }
  if (b.shape === 'leaf' || b.shape === 'petal') { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.t * 6); ctx.globalAlpha = 0.7; ctx.drawImage(glow(b.c, b.r), -b.r * 2, -b.r * 2, b.r * 4, b.r * 4); ctx.globalAlpha = 1; ctx.fillStyle = b.shape === 'leaf' ? '#b6f06a' : '#ffc4e4'; ctx.beginPath(); ctx.ellipse(0, 0, b.r * 1.4, b.r * 0.65, 0, 0, TAU); ctx.fill(); ctx.restore(); return; }
  if (b.shape === 'flake') { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot || 0); ctx.drawImage(glow('blue', b.r), -b.r * 2, -b.r * 2, b.r * 4, b.r * 4); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for (let k = 0; k < 6; k++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(b.r * 1.2, 0); ctx.stroke(); } ctx.restore(); return; }
  let r = b.r; if (b.shape === 'spore') r *= 1 + Math.sin(b.t * 10) * 0.25;
  ctx.drawImage(glow(b.c, b.r), b.x - r * 2, b.y - r * 2, r * 4, r * 4);
}
function drawAB(b) {
  const C = COL[b.c];
  if (b.trail && b.trail.length > 3) { ctx.strokeStyle = C.out; ctx.lineCap = 'round'; for (let i = 2; i < b.trail.length; i += 2) { ctx.globalAlpha = i / b.trail.length * 0.6; ctx.lineWidth = b.r * (i / b.trail.length) * 1.3; ctx.beginPath(); ctx.moveTo(b.trail[i - 2], b.trail[i - 1]); ctx.lineTo(b.trail[i], b.trail[i + 1]); ctx.stroke(); } ctx.globalAlpha = 1; }
  if (b.pillar && drawFx(FX.pillar, b.x, b.y - 40, 46, 110, 0, 0.95, false)) return;
  if (b.shape === 'wave' && drawFx(FX.wave, b.x, b.y, b.r * 4, b.r * 4, Math.atan2(b.vy, b.vx), 1, true)) return;
  if (b.shape === 'arrow' && b.c === 'green' && drawFx(FX.arrow, b.x, b.y, b.r * 6, b.r * 3, Math.atan2(b.vy, b.vx), 1, true)) return;
  if (b.pillar) { ctx.globalAlpha = 0.85; ctx.drawImage(glow('red', 14), b.x - 28, b.y - 40, 56, 80); ctx.fillStyle = '#ffd36b'; ctx.fillRect(b.x - 4, b.y - 50, 8, 50); ctx.globalAlpha = 1; return; }
  if (b.shape === 'wave') { const a = Math.atan2(b.vy, b.vx); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a); ctx.drawImage(glow(b.c, b.r), -b.r * 2, -b.r * 2.5, b.r * 3, b.r * 5); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-b.r, 0, b.r * 1.6, -1, 1); ctx.stroke(); ctx.restore(); return; }
  if (b.shape === 'arrow') { const a = Math.atan2(b.vy, b.vx); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a); ctx.drawImage(glow(b.c, b.r), -b.r * 3, -b.r * 1.2, b.r * 6, b.r * 2.4); ctx.fillStyle = '#fff'; ctx.fillRect(-b.r * 2, -1, b.r * 3, 2); ctx.restore(); return; }
  ctx.drawImage(glow(b.c, b.r), b.x - b.r * 2, b.y - b.r * 2, b.r * 4, b.r * 4);
}
let DARK; // 태초의 어둠 덮개
function drawDarkness() {
  if (!DARK) { DARK = document.createElement('canvas'); DARK.width = W; DARK.height = H; }
  const x = DARK.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
  x.fillStyle = `rgba(4,0,12,${0.9 * (K.darkA || 0)})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out';
  const hole = (cx, cy, r) => { const g = x.createRadialGradient(cx, cy, r * 0.4, cx, cy, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  for (const p of PT) if (!p.down) hole(p.x, p.y - 26, 85);
  if (PT[3] && has(PT[3], 'lumen')) { const l = lightPos(); hole(l.x, l.y, lumenR() * 1.3); }
  hole(K.x, K.y, 70); hole(balcony().x, balcony().y - 30, 70);
  ctx.drawImage(DARK, 0, 0);
}
function drawBubbles() {
  for (const b of BUB) {
    let f; if (b.who === 'king') f = { x: K.x, y: K.y - 70 }; else if (b.who === 'princess') f = { x: balcony().x - 30, y: balcony().y - 66 }; else { const p = PT.find(q => q.id === b.who); if (!p) continue; f = { x: p.x, y: p.y - 64 }; }
    ctx.font = '13px sans-serif'; const w = ctx.measureText(b.text).width + 16, x = clamp(f.x, w / 2 + 4, W - w / 2 - 4), y = Math.max(f.y, 30);
    ctx.globalAlpha = b.t > b.d - 0.3 ? (b.d - b.t) / 0.3 : 1;
    ctx.fillStyle = b.who === 'king' ? '#1a1426' : b.who === 'princess' ? '#ffe4f2' : '#fffbea'; ctx.strokeStyle = b.who === 'king' ? '#c8b8ff' : '#241527'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 24, w, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = b.who === 'king' ? '#e6dcff' : '#241527'; ctx.textAlign = 'center'; ctx.fillText(b.text, x, y - 8); ctx.globalAlpha = 1;
  }
}
function drawBattle() {
  ctx.save(); if (SHAKE > 0) { SHAKE = Math.max(0, SHAKE - 1 / 60); ctx.translate(rnd(-1, 1) * SHAKE * 14, rnd(-1, 1) * SHAKE * 10); }
  drawBG(); drawTower(G.witch ? 1 : 0);
  // 얼음벽
  if (wallL > 0 && IMG.ebs) { ctx.fillStyle = '#5cc8ff33'; ctx.fillRect(0, 0, wallL, GROUND); for (let y = -10; y < GROUND; y += 56) drawEbs(7, wallL - 18, y + 28, 46, 70, 0); }
  if (wallL > 0 && !IMG.ebs) { const g = ctx.createLinearGradient(0, 0, wallL, 0); g.addColorStop(0, '#bfe8ffee'); g.addColorStop(1, '#5cc8ff88'); ctx.fillStyle = g; ctx.fillRect(0, 0, wallL, GROUND + 4); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wallL, 0); for (let y = 0; y < GROUND; y += 24) ctx.lineTo(wallL + (y % 48 ? 6 : -4), y); ctx.stroke(); }
  if (wallT > 0) { ctx.fillStyle = '#bfe8ff99'; ctx.fillRect(0, 0, 760, wallT); for (let x = 0; x < 760; x += 30) { ctx.beginPath(); ctx.moveTo(x, wallT); ctx.lineTo(x + 15, wallT + 16); ctx.lineTo(x + 30, wallT); ctx.fill(); } }
  // 예고
  for (const g of TG) {
    if (g.k === 'pillar' && IMG.ebs) { if (!g.fired) drawEbs(3, g.x, GROUND, 76, 24, 0, 0.5 + 0.45 * Math.abs(Math.sin(g.t * 10))); else { const a = 1 - (g.t - g.warn) / g.dur; drawEbs(2, g.x, GROUND / 2, 90, GROUND + 20, 0, Math.max(0, a)); } continue; }
    if (g.k === 'icicle' && !g.fired && IMG.ebs) { const k = Math.min(1, g.t / g.warn); drawEbs(6, g.x, wallT + 10 * k, 16 * k + 6, 26 * k + 6); continue; }
    if (g.k === 'pillar') { if (!g.fired) { ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(g.t * 14)); ctx.fillStyle = '#ff5a2a'; ctx.beginPath(); ctx.ellipse(g.x, GROUND, 30, 7, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } else { const a = 1 - (g.t - g.warn) / g.dur; ctx.globalAlpha = Math.max(0, a); ctx.drawImage(glow('red', 24), g.x - 40, 0, 80, GROUND); ctx.fillStyle = '#fff4c8'; ctx.fillRect(g.x - 8, 0, 16, GROUND); ctx.globalAlpha = 1; } }
    if (g.k === 'icicle' && !g.fired) { ctx.fillStyle = '#e8f8ff'; ctx.beginPath(); ctx.moveTo(g.x - 6, wallT); ctx.lineTo(g.x + 6, wallT); ctx.lineTo(g.x, wallT + 10 + g.t * 14); ctx.fill(); }
  }
  for (const v of VINE) if (IMG.ebs) { for (let x = K.x - 40; x > v.x + 20; x -= 44) drawEbs(11, x - 22, GROUND - 10, 50, 26, 0); drawEbs(11, v.x + 14, GROUND - 10, 36, 26, 0); }
  if (!IMG.ebs) for (const v of VINE) { ctx.strokeStyle = '#3f7a2a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(K.x - 40, GROUND); for (let x = K.x - 40; x > v.x; x -= 14) ctx.lineTo(x, GROUND - 4 - Math.abs(Math.sin(x * 0.12)) * 8); ctx.stroke(); ctx.fillStyle = '#7fdc5a'; ctx.beginPath(); ctx.arc(v.x, GROUND - 8, 7, 0, TAU); ctx.fill(); }
  for (const f of FLW) { const s = f.grow; ctx.fillStyle = '#3f7a2a'; ctx.fillRect(f.x - 3, GROUND - 34 * s, 6, 34 * s); ctx.save(); ctx.translate(f.x, GROUND - 34 * s); ctx.rotate(f.t * 0.8); ctx.drawImage(glow('pink', 14 * s), -28 * s, -28 * s, 56 * s, 56 * s); ctx.fillStyle = '#c0307a'; for (let k = 0; k < 6; k++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.ellipse(12 * s, 0, 10 * s, 5 * s, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = '#2a0820'; ctx.beginPath(); ctx.arc(0, 0, 6 * s, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#000a'; ctx.fillRect(f.x - 18, GROUND - 70, 36, 4); ctx.fillStyle = '#ff9ad0'; ctx.fillRect(f.x - 18, GROUND - 70, 36 * f.hp / f.max, 4); }
  // 레이저
  if (K.ph === 3 && G.scene === 'battle' && IMG.ebs) for (const L of LAS) { const len = 1400; if (L.warm > 0) drawEbs(14, K.x + Math.cos(L.a) * len / 2, K.y + Math.sin(L.a) * len / 2, len, 6, L.a, 0.35); else { for (let k = 0; k < 6; k++) drawEbs(14, K.x + Math.cos(L.a) * (k + 0.5) * 240, K.y + Math.sin(L.a) * (k + 0.5) * 240, 250, 30, L.a, 0.95); } }
  if (K.ph === 3 && G.scene === 'battle' && !IMG.ebs) for (const L of LAS) { const ex = K.x + Math.cos(L.a) * 1400, ey = K.y + Math.sin(L.a) * 1400; ctx.strokeStyle = L.warm > 0 ? 'rgba(185,140,255,0.35)' : 'rgba(122,44,255,0.9)'; ctx.lineWidth = L.warm > 0 ? 2 : 10; ctx.beginPath(); ctx.moveTo(K.x, K.y); ctx.lineTo(ex, ey); ctx.stroke(); if (L.warm <= 0) { ctx.strokeStyle = '#f0d8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(K.x, K.y); ctx.lineTo(ex, ey); ctx.stroke(); } }
  // 성역, 냉기, 빛
  const s = PT[1]; if (has(s, 'sanct')) { ctx.globalAlpha = 0.25 + Math.sin(battleT * 3) * 0.05; ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.ellipse(s.x, GROUND, sanctR(), 22, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  const m = PT[3]; if (has(m, 'frost') && IMG.fx) drawFx(FX.frost, m.x, m.y - 24, frostR() * 1.35, frostR() * 1.35, battleT * 0.6, 0.4, true);
  if (has(m, 'frost') && !IMG.fx) { ctx.globalAlpha = 0.18; const fr = frostR() * 1.2; ctx.drawImage(glow('blue', 30), m.x - fr, m.y - fr, fr * 2, fr * 2); ctx.globalAlpha = 1; }
  if (has(m, 'lumen')) { const l = lightPos(); if (!drawFx(FX.orb, l.x, l.y, 44 + Math.sin(battleT * 4) * 3, 44 + Math.sin(battleT * 4) * 3, 0, 1, true)) ctx.drawImage(glow('white', 9), l.x - 18, l.y - 18, 36, 36); }
  if (has(s, 'sanct') && IMG.fx) drawFx(FX.sanct, s.x, GROUND - 2, sanctR() * 2.1, 52, 0, 0.75);
  drawKing();
  for (const p of PT) drawHero(p);
  for (const f of FXS) { const k = f.t / f.life; drawFx(f.i, f.x, f.y, f.size * (1 + (f.grow || 0) * k), f.size * (1 + (f.grow || 0) * k) * (f.ar || 1), f.rot || 0, 1 - k * k, true); }
  ctx.globalCompositeOperation = 'lighter';
  for (const b of AB) drawAB(b);
  EBQ = []; for (const b of EB) drawEB(b);
  ctx.globalCompositeOperation = 'source-over'; for (const q of EBQ) drawEbs(...q); ctx.globalCompositeOperation = 'lighter';
  for (const p of P) { ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.c; ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); }
  ctx.globalAlpha = 1;
  for (const f of FLASH) { const k = f.t / 0.35; ctx.globalAlpha = 1 - k; ctx.drawImage(glow(f.c, f.r * (0.5 + k)), f.x - f.r * 2 * (0.5 + k), f.y - f.r * 2 * (0.5 + k), f.r * 4 * (0.5 + k), f.r * 4 * (0.5 + k)); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (K.ph === 3 && G.scene === 'battle') { K.darkA = Math.min(1, (K.darkA || 0) + 1 / 90); drawDarkness(); } else if (K.darkA) { K.darkA = Math.max(0, K.darkA - 1 / 40); drawDarkness(); }
  ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  for (const n of NUMS) { ctx.globalAlpha = 1 - n.t / 0.9; ctx.fillStyle = '#000'; ctx.fillText(n.v, n.x + 1, n.y + 1); ctx.fillStyle = n.c; ctx.fillText(n.v, n.x, n.y); }
  ctx.globalAlpha = 1; drawBubbles(); ctx.restore();
}

// =====================================================================
// HUD
// =====================================================================
function buildHUD() {
  // 아래 왼쪽에 작은 캐릭터 칩 4개. 누르면 그 위로 스펠 3개가 반투명하게 튀어나와요.
  UI.innerHTML = `<div class="bossbar"><div class="nm"><span id="bnm"></span><span id="bhp"></span></div><div class="bar"><b id="bbar"></b></div><div class="pips">${PATTERNS.map((_, i) => `<i id="pip${i}"></i>`).join('')}</div><div class="cg" id="cg"></div></div>
  <div class="chips">${PT.map(p => `<div class="chip" id="pc${p.i}" data-c="${p.i}"><span class="por" style="${porStyle(p.id, 34)}"></span><div class="ci"><div class="cn">${p.name} <span class="st" id="st${p.i}"></span></div><div class="hpb"><b id="hp${p.i}"></b></div><div class="cs" id="cs${p.i}"></div></div>
    </div>`).join('')}</div>
  <div class="ctrl"><button id="bpause" title="일시정지 (스페이스)">❚❚</button><button id="bspd" title="속도">×1</button><button id="bsnd" title="소리">${G.sound ? '♪' : '–'}</button><button id="bfull" title="전체화면">⛶</button></div>`;
  UI.querySelectorAll('.chip').forEach(c => c.onclick = () => openSwap(+c.dataset.c));
  $('bpause').onclick = () => { G.paused = !G.paused; $('bpause').textContent = G.paused ? '▶' : '❚❚'; if (G.paused) say('일시정지', 99999); else say('다시 시작', 800); };
  $('bfull').onclick = goFull;
  $('bspd').onclick = () => { G.speed = G.speed === 1 ? 2 : 1; $('bspd').textContent = '×' + G.speed; };
  $('bsnd').onclick = () => { G.sound = !G.sound; setSound(G.sound); $('bsnd').textContent = G.sound ? '♪' : '–'; };
}
let openPop = -1;
// ---------- 스펠 정보창: 칩을 누르면 게임이 멈추고 영웅의 기본 공격과 스펠이 자세히 나와요 ----------
const AFF_TXT = { fire: '불', ice: '얼음', light: '빛' };
const lvPips = (L, add = 0) => `<span class="lvp">${[0, 1, 2].map(n => `<i class="${n < L ? 'on' : n < L + add ? 'new' : ''}"></i>`).join('')}</span>`;
function skIcon(i, k, s) { const j = HEROES[i].skills.findIndex(x => x.k === k); return j < 3 ? spIcon(i, j, s) : spIcon2(i, j - 3, s); }
function openSwap(i) {
  if (G.modal === 'aug') return; closeSwap(true); openPop = i; selHero = i; G.modal = 'swap'; sfx('ui');
  const p = PT[i], h = HEROES[i], ph = PATTERNS[K.ph], mine = owned(i);
  const box = el(`<div class="swap" id="swap"><div class="sbox">
    <div class="shead">${PT.map(q => `<button class="stab ${q.i === i ? 'on' : ''}" data-t="${q.i}"><span class="por" style="${porStyle(q.id, 26)}"></span>${q.name}</button>`).join('')}<button class="sx" id="sx">닫고 계속 ✕</button></div>
    <div class="sinfo"><span class="por" style="${porStyle(p.id, 56)}"></span><div><b>${p.name}</b> <small>체력 ${Math.ceil(p.hp)} / ${Math.round(p.max)} · 스펠 ${mine.length}/3</small><br><small>기본 공격: ${h.basic}</small><br><small>지금 마왕: ${ph.tag} 「${ph.name}」</small></div></div>
    <div class="scards">${[0, 1, 2].map(n => { const k = mine[n]; if (!k) return `<div class="scard empty"><b>빈 칸</b><span>마왕 체력을 1/3 깎을 때마다 스펠을 얻어요</span></div>`;
      const d = skDef(i, k), L0 = lv(i, k), m = d.el ? aff(d.el, K.ph) : 1;
      return `<div class="scard on">${skIcon(i, k, 40)}<b>${d.name} ${lvPips(L0)}${GOOD[K.ph].includes(k) ? ' <em class="g">추천</em>' : ''}</b>
        ${d.lv.map((t, j) => `<span class="lvl ${j < L0 ? 'got' : ''}">${j + 1}레벨 ${t}</span>`).join('')}<i>움직임: ${d.how}</i>${d.el ? `<i class="${m > 1 ? 'up' : m < 1 ? 'down' : ''}">${AFF_TXT[d.el]} 속성 · 지금 패턴에 ${m > 1 ? '피해 1.6배' : m < 1 ? '피해 0.6배' : '보통'}</i>` : ''}</div>`; }).join('')}</div>
    <small>1~4 캐릭터 · Esc 닫기 · 보는 동안 전투가 멈춰요</small></div></div>`);
  box.onclick = e => { if (e.target === box) closeSwap(); };
  box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => openSwap(+b.dataset.t));
  $('sx').onclick = () => closeSwap();
}
function closeSwap(silent) { $('swap')?.remove(); if (G.modal === 'swap') G.modal = null; openPop = -1; }
// ---------- 스펠 얻기: 마왕 체력 1/3마다 ----------
let AUGQ = [];
function queueAug(n, why) { for (let k = 0; k < n; k++) AUGQ.push({ why, k, n }); if (G.modal !== 'aug') nextAug(); }
function candidates() {
  const c = [];
  for (let i = 0; i < 4; i++) { const full = owned(i).length >= 3;
    for (const d of HEROES[i].skills) { const L0 = lv(i, d.k); if (L0 > 0 && L0 < 3) c.push({ i, k: d.k, L: L0 }); else if (L0 === 0 && !full) c.push({ i, k: d.k, L: 0 }); } }
  return c;
}
function rollOffer() {
  // 3장: 되도록 서로 다른 영웅. 스펠 3개를 다 가진 영웅은 레벨업만 나와요
  const c = candidates(), out = [];
  for (const i of [0, 1, 2, 3].sort(() => Math.random() - 0.5)) { if (out.length >= 3) break; const mine = c.filter(x => x.i === i); if (!mine.length) continue;
    const ups = mine.filter(x => x.L > 0), news = mine.filter(x => x.L === 0); out.push(ups.length && (!news.length || Math.random() < 0.5) ? pick(ups) : pick(news)); }
  while (out.length < 3) { const rest = c.filter(x => !out.includes(x)); if (!rest.length) break; out.push(pick(rest)); }
  return out;
}
function nextAug() {
  const q = AUGQ.shift(); if (!q) { if (G.modal === 'aug') G.modal = null; return; }
  closeSwap(true); G.modal = 'aug';
  let offer = rollOffer();
  if (!offer.length) { G.modal = null; return; }
  if (window.AUTO_AUG) { const f = window.FORCE_SK; take((f && offer.find(o => f.includes(o.i + '.' + o.k))) || offer.find(o => GOOD[K.next ?? K.ph].includes(o.k)) || offer[0]); return; }
  const ph = K.next ?? K.ph;
  const draw = () => {
    $('augbox')?.remove();
    const box = el(`<div class="swap" id="augbox"><div class="sbox"><div class="ahead"><b>스펠 획득</b><small>${q.why} · 영웅당 최대 3개, 레벨은 3까지 (3레벨에서 성질이 바뀌어요)</small></div>
      <div class="bsum">${HEROES.map((d, h) => `<div><span class="por" style="${porStyle(d.id, 22)}"></span>${owned(h).length ? owned(h).map(k => `${skIcon(h, k, 16)}${lvPips(lv(h, k))}`).join(' ') : '<small>기본 공격만</small>'}<small>${owned(h).length}/3</small></div>`).join('')}</div>
      <div class="scards">${offer.map((a, j) => { const d = skDef(a.i, a.k);
        return `<button class="scard aug" data-a="${j}">${skIcon(a.i, a.k, 44)}<b>${HEROES[a.i].name} · ${d.name} ${lvPips(a.L, 1)}</b><em class="${a.L ? 'lvup' : 'new'}">${a.L ? `레벨 ${a.L} → ${a.L + 1}` : `새 스펠 (${owned(a.i).length + 1}/3)`}</em>${GOOD[ph].includes(a.k) ? '<em class="g">지금 패턴 추천</em>' : ''}
          <span>${a.L === 2 ? '<b class="star">3레벨 각성</b> ' : ''}${d.lv[a.L]}</span>${a.L === 0 ? `<i>움직임: ${d.how}</i>` : `<i>지금: ${d.lv[a.L - 1]}</i>`}</button>`; }).join('')}</div>
      <div class="arow"><button id="reroll" ${G.rerolls > 0 ? '' : 'disabled'}>다시 뽑기 (${G.rerolls})</button></div></div></div>`);
    box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { box.remove(); take(offer[+b.dataset.a]); });
    $('reroll').onclick = () => { if (G.rerolls <= 0) return; G.rerolls--; offer = rollOffer(); sfx('card'); draw(); };
  };
  draw(); sfx('up');
  function take(a) {
    SK[a.i][a.k] = lv(a.i, a.k) + 1; const p = PT[a.i], n = SK[a.i][a.k], d = skDef(a.i, a.k);
    if (p) { flash(p.x, p.y - 26, 50, 'gold'); bubble(p.id, n === 1 ? `${d.name}!` : `${d.name} ${n}레벨!`, 1.6); }
    if (G.scene === 'battle') buildHUD();
    G.modal = null; nextAug();
  }
}
function updateHUD() {
  const pt = PATTERNS[K.ph]; $('bnm').textContent = `마왕 · ${pt.tag} 「${pt.name}」`; $('bhp').textContent = `${Math.ceil(K.hp)} / ${pt.hp}`; $('bbar').style.width = (K.hp / pt.hp * 100) + '%';
  for (let i = 0; i < 4; i++) $('pip' + i).className = i >= K.ph ? 'on' : '';
  const cg = []; if (PT[2] && PT[2].focus) cg.push(`<span class="g" style="--tc:#7fe0c0">신궁 집중 ${PT[2].focus}<i style="width:${PT[2].focus / (lv(2, 'windstep') >= 3 ? 20 : 10) * 100}%"></i></span>`);
  if (K.poison > 0) cg.push(`<span class="g" style="--tc:#9be862">독 ${K.poison}</span>`); if (tauntOn()) cg.push(`<span class="g" style="--tc:#ff8080">도발 중</span>`); if (TSTOP > 0 || TSLOW > 0) cg.push(`<span class="g" style="--tc:#8fd8ff">${TSTOP > 0 ? '시간 정지' : '시간 왜곡'}</span>`);
  const cs = cg.join(''); if ($('cg').dataset.v !== cs) { $('cg').innerHTML = cs; $('cg').dataset.v = cs; }
  for (const p of PT) {
    $('hp' + p.i).style.width = (p.hp / p.max * 100) + '%';
    $('pc' + p.i).className = 'chip' + (p.down ? ' down' : '') + (openPop === p.i ? ' open' : '') + (selHero === p.i ? ' sel' : '');
    const csv = owned(p.i).map(k => `${skIcon(p.i, k, 14)}<small>${lv(p.i, k)}</small>`).join(' ') || '<small>기본 공격</small>'; if ($('cs' + p.i).dataset.v !== csv) { $('cs' + p.i).innerHTML = csv; $('cs' + p.i).dataset.v = csv; }
    $('st' + p.i).textContent = p.down ? (p.rev > 0 ? `부활 ${Math.ceil((lv(1, 'heal') >= 3 ? 3 : lv(1, 'heal') ? 6 : 10) - p.rev)}` : '쓰러짐') : p.frozen > 0 ? '빙결' : p.root > 0 ? '속박' : p.burn > 0 ? `화상${Math.ceil(p.burn)}` : '';
  }
}
// 패턴마다 잘 통하는 스펠 (버튼에 옅은 초록 테두리로 힌트)
const GOOD = [['guard', 'heal', 'purify', 'frost', 'rapid', 'taunt', 'sanct', 'bless', 'valor'], ['fire', 'wave', 'heal', 'purify', 'rapid', 'arcane', 'chrono', 'windstep'], ['blast', 'fire', 'rapid', 'sanct', 'wave', 'poison', 'valor'], ['lumen', 'guard', 'sanct', 'judge', 'snipe', 'chrono', 'bless']];
addEventListener('keydown', e => {
  if (G.scene !== 'battle') return;
  if (e.key >= '1' && e.key <= '4') openSwap(+e.key - 1);
  if (e.key === 'Escape') closeSwap();
  if (e.key === ' ') $('bpause')?.click();
});

// =====================================================================
// 장면: 타이틀 · 대화 · 출전 준비 · 결과 · 반전 · 엔딩
// =====================================================================
const WHO = { princess: '공주 윤도훈', witch: '마녀 윤도훈', king: '마왕', hero: '용사 아론', saint: '성녀 세레나', archer: '신궁 리엔', mage: '마탑주 그레고르', narr: '' };
function talk(lines, done) {
  let i = 0;
  const box = el(`<div class="talk"><div class="por"></div><div class="tx"><b></b><p></p></div><small>눌러서 계속 ›</small></div>`);
  const show = () => {
    if (i >= lines.length) { box.remove(); done(); return; }
    const [who, line, fx] = lines[i++];
    const pe = box.querySelector('.por'); pe.setAttribute('style', porStyle(who, 104));
    box.querySelector('b').textContent = WHO[who]; box.querySelector('p').textContent = line; box.dataset.who = who; sfx('ui');
    if (fx) fx();
  };
  box.onclick = show; show();
}
const STORY = {
  open: [['narr', '사악한 마왕이 공주 윤도훈을 납치해 검은 탑에 가두었다.'], ['narr', '왕국은 공주를 구할 용사 파티를 보냈다.'],
    ['princess', '용사님들… 제발 살려 주세요… 흑흑.'],
    ['hero', '걱정 마십시오, 공주님! 용사 아론, 목숨 걸고 구해 드리겠습니다!'], ['hero', '(…아름다우시다.)'],
    ['saint', '아론 님, 얼굴 빨개지셨어요. 일단 마왕부터요.'], ['saint', '다치시면 제가 고쳐 드릴게요. 치료비는 왕궁에 청구하고요.'],
    ['archer', '현상금 금화 삼천 닢. 마왕 따위, 한 발이면 충분해.'],
    ['mage', '흠… 잠깐들. 이 탑, 서두르지 말고 신중하게 살펴보는 게 어떻겠나.'],
    ['hero', '그레고르, 공주님이 울고 계시지 않나! 생각은 구하고 나서 하자!'], ['archer', '노인네 잔소리는 보수에 포함 안 돼.'], ['mage', '…젊은이들은 늘 급하군.'],
    ['king', '돌아가라, 인간들이여. 그 탑은… 열어서는 안 된다.'], ['hero', '닥쳐라, 마왕! 공주님을 내놓아라!']],
  twist: [['hero', '공주님! 이제 괜찮습니다. 사슬을 끊겠습니다!'], ['princess', '……'], ['princess', '후후…'], ['princess', '후후후… 아하하하하하!'],
    ['witch', '아무것도 모르는 개미들 같으니.'], ['witch', '그 늙은이가 백 년을 버텼는데, 너희는 하룻밤 만에 풀어 주는구나. 고마워, 진심으로.'],
    ['mage', '…그러니까 신중하자고 했잖나.'], ['archer', '…이거 보상금 나오는 거 맞지?'],
    ['saint', '빛이여… 우리가 무슨 짓을…'], ['hero', '공주님…? 거짓말이죠…?'], ['witch', '공주? 아, 그 이름 마음에 들었는데. 이제 필요 없지.'], ['witch', '잘 가, 귀여운 용사님.']],
  end: [['hero', '공주… 님…'], ['narr', '쓰러진 마왕 곁에 검은 꽃이 피었다.']],
  world: [['narr', '그날 밤, 마녀 윤도훈은 백 년 만에 탑을 떠나 세상으로 나아갔다.'], ['witch', '자, 어디부터 부숴 볼까? 아하하!']],
  last: [['narr', '그리고 세상은 마녀 윤도훈의 것이 되었다.'], ['narr', '그레고르가 왜 망설였는지, 묻는 사람은 아무도 없었다.']],
};
function toTitle() {
  WD = null; G.scene = 'title'; UI.innerHTML = ''; G.witch = 0; TOWER.seal = [1, 1, 1, 1]; TT = { t: 0, motes: [] };
  el(`<div class="ttl" id="ttl">
    <div class="tlogo"><small class="tsub">— 봉인된 탑의 전설 —</small><h1>윤도훈 공주 구하기</h1><div class="torn"><i></i>✦<i></i></div><small class="ten">THE LEGEND OF PRINCESS YOON</small></div>
    <div class="tpress" id="tpress">화면을 눌러 모험을 시작하세요</div>
    <div class="tmenu" id="tmenu"><button class="tm" id="go">⚔ 새로운 모험</button><button class="tm" id="tsnd">♪ 소리 ${G.sound ? '켜짐' : '꺼짐'}</button><small>싸움은 네 명이 알아서 해요 · 마왕 체력을 1/3 깎을 때마다 스펠을 하나씩 골라 주세요</small></div>
    <small class="tcopy">탭: 스펠 정보 · PC: 1~4, 스페이스 일시정지</small></div>`);
  const open = () => { if (!$('ttl') || $('ttl').classList.contains('open')) return; $('ttl').classList.add('open'); sfxInit(); setSound(G.sound); sfx('up'); };
  $('ttl').onclick = e => { if (!e.target.closest('.tm')) open(); };
  $('go').onclick = () => { sfx('card'); $('ttl').classList.add('leave'); setTimeout(() => begin(DIFF0), 700); };
  $('tsnd').onclick = () => { G.sound = !G.sound; setSound(G.sound); $('tsnd').textContent = '♪ 소리 ' + (G.sound ? '켜짐' : '꺼짐'); };
}
function begin(d) { sfxInit(); setSound(G.sound); DIFF = d; SK = [{}, {}, {}, {}]; G.rerolls = 3; G.got = {}; ST = { time: 0, swaps: 0, downs: 0, dmg: 0, phases: 0, tries: 1 }; UI.innerHTML = ''; G.scene = 'story'; talk(STORY.open, () => { startBattle(0); say('마왕 체력을 1/3 깎을 때마다 스펠을 하나씩 얻어요', 4000); }); }
function loseBattle() {
  if (G.scene !== 'battle') return; closeSwap(); $('augbox')?.remove(); AUGQ = []; G.modal = null; G.scene = 'lose'; sfx('lose'); SHAKE = 0.5;
  bubble('king', '…돌아가라. 그게 너희를 위한 거다.', 5);
  setTimeout(() => {
    el(`<div class="cover"><strong style="color:#c8b8ff">파티가 쓰러졌어요</strong><p>마왕: "…돌아가라. 그게 너희를 위한 거다."<br><small>게임 오버. 얻은 스펠도 모두 사라지고 처음부터 다시 시작해요.</small></p>
      <div class="row"><button class="main" id="retry">처음부터 다시</button><button id="totitle">타이틀로</button></div></div>`);
    $('retry').onclick = () => { const tr = (ST.tries || 1) + 1; SK = [{}, {}, {}, {}]; G.rerolls = 3; G.got = {}; ST = { time: 0, swaps: 0, downs: 0, dmg: 0, phases: 0, tries: tr }; TOWER.seal = [1, 1, 1, 1]; UI.innerHTML = ''; startBattle(0); say('마왕 체력을 1/3 깎을 때마다 스펠을 하나씩 얻어요', 3000); }; $('totitle').onclick = toTitle;
  }, 1800);
}
function winBattle() {
  G.scene = 'twist'; EB = []; LAS = []; K.hp = 0; sfx('win');
  bubble('king', '어리석은… 것들… 그녀를… 풀지… 마라…', 4);
  K.fall = 0; say('마왕을 쓰러뜨렸어요!', 3000);
  setTimeout(() => talk(STORY.twist.slice(0, 2), () => { // 사슬을 끊어요
    TOWER.chain = 1; sfx('break'); flash(balcony().x, balcony().y - 30, 60, 'white');
    setTimeout(() => talk(STORY.twist.slice(2, 4), () => { // 웃음 → 흑화
      G.witchT = 0; G.witch = 1; sfx('flash'); SHAKE = 0.8; for (let i = 0; i < 4; i++) flash(sealPos(i).x, sealPos(i).y, 80, 'violet');
      setTimeout(() => talk(STORY.twist.slice(4), () => ending()), 2200);
    }), 900);
  }), 4200);
}
function ending() {
  G.scene = 'ending'; G.endT = 0; let fallen = 0; const order = [3, 2, 1, 0];
  const tick = setInterval(() => { // 마녀의 탄막: 지금까지의 몇 배
    if (G.scene !== 'ending') { clearInterval(tick); return; }
    G.endT += 0.1; const wx = balcony().x, wy = balcony().y - 40;
    for (let k = 0; k < 14; k++) { const a = G.endT * 2.2 + k / 14 * TAU; EB.push({ x: wx, y: wy, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 7, c: k % 2 ? 'violet' : 'dark', t: 0, life: 6, dmg: 0, id: 0 }); }
    if (G.endT > 1.2 + fallen * 0.9 && fallen < 4) { const p = PT[order[fallen++]]; p.down = true; p.hp = 0; flash(p.x, p.y - 20, 50, 'violet'); sfx('hurt'); }
    if (G.endT > 5.5) { clearInterval(tick); talk(STORY.end, worldScene); }
  }, 100);
}
// ---------- 엔딩: 마녀가 세상으로 나아가 마을들을 부숴요 ----------
let WD = null;
function worldScene() {
  G.scene = 'world'; UI.innerHTML = ''; EB = []; P = []; FLASH = [];
  WD = { t: 0, hits: [], drops: [], wx: -60, started: false };
  talk(STORY.world, () => { WD.started = true; });
}
function updateWorld(dt) {
  const w = WD; if (!w) return; w.fade = Math.min(1, (w.fade || 0) + dt * 1.5); if (!w.started) return;
  w.t += dt; w.wx = -60 + w.t * 130; const wy = 120 + Math.sin(w.t * 1.6) * 20;
  if (w.t < 8.5 && (w.c = (w.c || 0) + dt) > 0.22) { w.c = 0; w.drops.push({ x: w.wx + rnd(-10, 30), y: wy, tx: rnd(Math.max(30, w.wx - 120), Math.min(W - 30, w.wx + 260)), t: 0 }); sfx('cast', 'violet'); }
  for (const d of w.drops) { d.t += dt; const k = Math.min(1, d.t / 0.7); d.cx = d.x + (d.tx - d.x) * k; d.cy = d.y + (425 - d.y) * k * k;
    if (k >= 1 && !d.done) { d.done = true; w.hits.push({ x: d.tx, y: 420, r: 0 }); flash(d.tx, 420, 90, "violet"); fx(FX.dark, d.tx, 410, 130, 0.6, { grow: 0.4 }); spark(d.tx, 420, '#ff9a3a', 18, 260); SHAKE = Math.max(SHAKE, 0.25); sfx('boom'); } }
  for (const h of w.hits) h.r = Math.min(150, h.r + dt * 220);
  for (const p of P) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; } P = P.filter(p => p.t < p.life);
  for (const f of FLASH) f.t += dt; FLASH = FLASH.filter(f => f.t < 0.35);
  for (const f of FXS) f.t += dt; FXS = FXS.filter(f => f.t < f.life);
  if (Math.random() < dt * 30) for (const h of w.hits) if (Math.random() < 0.15) P.push({ x: h.x + rnd(-h.r, h.r) * 0.7, y: 410 + rnd(-40, 30), vx: rnd(-10, 10), vy: rnd(-90, -40), t: 0, life: rnd(0.4, 0.9), c: pick(['#ff9a3a', '#ffd36b', '#b04cff']), r: rnd(2, 4) });
  if (w.t > 10 && !w.done) { w.done = true; talk(STORY.last, results); }
}
function drawVillageFallback(ruined) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, ruined ? '#2a0a24' : '#1a2650'); g.addColorStop(1, ruined ? '#5a1a10' : '#3a4a70'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ruined ? '#1a0a0a' : '#263052'; for (let i = 0; i < 14; i++) { const x = 20 + i * 68, h = 40 + (i * 37 % 50); ctx.fillRect(x, GROUND + 30 - h, 44, h); ctx.beginPath(); ctx.moveTo(x - 6, GROUND + 30 - h); ctx.lineTo(x + 22, GROUND + 4 - h); ctx.lineTo(x + 50, GROUND + 30 - h); ctx.fill();
    if (!ruined) { ctx.fillStyle = '#ffd36b'; ctx.fillRect(x + 16, GROUND + 40 - h + 10, 8, 8); ctx.fillStyle = '#263052'; } }
  ctx.fillStyle = ruined ? '#120606' : '#1a2238'; ctx.fillRect(0, GROUND + 30, W, H);
}
function drawWorld() {
  const w = WD; ctx.save(); if (SHAKE > 0) { SHAKE = Math.max(0, SHAKE - 1 / 60); ctx.translate(rnd(-1, 1) * SHAKE * 14, rnd(-1, 1) * SHAKE * 10); }
  ctx.imageSmoothingEnabled = false;
  if (IMG.village) ctx.drawImage(IMG.village, 0, 0, W, H); else drawVillageFallback(false);
  // 부서진 자리마다 폐허 그림이 번져요
  if (w.hits.length) { ctx.save(); ctx.beginPath(); for (const h of w.hits) { ctx.moveTo(h.x + h.r, h.y); ctx.arc(h.x, h.y, h.r, 0, TAU); } ctx.clip(); if (IMG.ruin) ctx.drawImage(IMG.ruin, 0, 0, W, H); else drawVillageFallback(true); ctx.restore(); }
  if (w.t > 8.5) { ctx.globalAlpha = Math.min(1, (w.t - 8.5) / 1.5); if (IMG.ruin) ctx.drawImage(IMG.ruin, 0, 0, W, H); else drawVillageFallback(true); ctx.globalAlpha = 1; }
  ctx.fillStyle = `rgba(60,0,80,${Math.min(0.35, w.t / 25)})`; ctx.fillRect(0, 0, W, H);
  // 마녀
  if (w.started && w.wx < W + 80) { const wy = 120 + Math.sin(w.t * 1.6) * 20; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow('violet', 30), w.wx - 70, wy - 110, 140, 140); ctx.globalCompositeOperation = 'source-over'; drawCell('princess', 1, 0, w.wx, wy, 90); }
  ctx.globalCompositeOperation = 'lighter';
  for (const d of w.drops) if (!d.done && d.cx !== undefined) ctx.drawImage(glow('violet', 10), d.cx - 20, d.cy - 20, 40, 40);
  for (const p of P) { ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.c; ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); }
  ctx.globalAlpha = 1;
  for (const f of FLASH) { const k = f.t / 0.35; ctx.globalAlpha = 1 - k; ctx.drawImage(glow(f.c, f.r * (0.5 + k)), f.x - f.r * 2 * (0.5 + k), f.y - f.r * 2 * (0.5 + k), f.r * 4 * (0.5 + k), f.r * 4 * (0.5 + k)); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const f of FXS) { const k = f.t / f.life; drawFx(f.i, f.x, f.y, f.size * (1 + (f.grow || 0) * k), f.size * (1 + (f.grow || 0) * k), 0, 1 - k * k, true); }
  ctx.fillStyle = `rgba(0,0,0,${1 - (w.fade || 0)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function results() {
  G.scene = 'result'; UI.innerHTML = '';
  const m = Math.floor(ST.time / 60), s = Math.floor(ST.time % 60);
  el(`<div class="cover" style="background:#140420e0"><strong style="color:#d59bff">BAD END</strong><p style="font-size:18px">윤도훈 공주 구하기<br><small>(구하지 말았어야 했다)</small></p>
    <div class="res"><span>전투 시간</span><b>${m}분 ${s}초</b><span>얻은 스펠</span><b>${SK.reduce((n, o) => n + Object.keys(o).length, 0)}개</b><span>쓰러진 횟수</span><b>${ST.downs}번</b><span>도전 횟수</span><b>${ST.tries}번</b></div>
    <div class="row" style="margin-top:8px"><button class="main" id="again">다시 하기</button></div><small>그 늙은이는 백 년을 버텼는데…</small></div>`);
  $('again').onclick = toTitle;
}

// =====================================================================
// 메인 루프
// =====================================================================
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
  if (G.scene === 'battle' && !G.paused && !G.modal) { const n = G.speed; for (let i = 0; i < n; i++) updateBattle(dt); updateHUD(); }
  if (['lose', 'twist', 'ending', 'result'].includes(G.scene)) { // 장면 연출 중에도 탄과 이펙트는 움직여요
    battleT += dt; updateEB(dt); for (const p of P) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; } P = P.filter(p => p.t < p.life);
    for (const f of FLASH) f.t += dt; FLASH = FLASH.filter(f => f.t < 0.35); for (const b of BUB) b.t += dt; BUB = BUB.filter(b => b.t < b.d); for (const n of NUMS) { n.t += dt; n.y -= 30 * dt; } NUMS = NUMS.filter(n => n.t < 0.9);
    if (G.scene === 'twist' && K.fall !== undefined) { K.fall += dt; K.y = Math.min(GROUND - 30, K.y + 60 * dt); }
  }
  if (G.scene === 'world' || (G.scene === 'result' && WD)) { if (G.scene === 'world') updateWorld(dt); else { WD.t += dt; for (const p of P) { p.t += dt; p.y += p.vy * dt; } P = P.filter(p => p.t < p.life); } drawWorld(); }
  else if (G.scene === 'battle' || G.scene === 'lose' || G.scene === 'twist' || G.scene === 'ending' || G.scene === 'result') { drawBattle(); if (G.witch) drawWitch(dt); if (G.scene === 'result' || G.scene === 'ending') { ctx.fillStyle = `rgba(60,0,90,${Math.min(0.55, (G.endT || 0) / 10)})`; ctx.fillRect(0, 0, W, H); } }
  else drawCalm();
  requestAnimationFrame(frame);
}
function drawWitch(dt) {
  G.witchT = (G.witchT || 0) + dt; const x = balcony().x, y = balcony().y - Math.min(40, G.witchT * 30);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6 + Math.sin(G.t * 6) * 0.2; ctx.drawImage(glow('violet', 40), x - 90, y - 130, 180, 180); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  drawCell('princess', 1, 0, x, y, 84 + Math.min(16, G.witchT * 10));
}
// ---------- 타이틀: 키아트가 천천히 다가오고, 빛가루가 날려요 ----------
let TT = { t: 0, motes: [] };
function drawTitle() {
  const t = (TT.t += 1 / 60), im = IMG.title;
  if (im) { const k = 1.04 + 0.05 * (1 - Math.cos(Math.min(t, 40) / 40 * Math.PI)) / 2, w = W * k, h = H * k; ctx.drawImage(im, (W - w) / 2 - Math.sin(t * 0.05) * 8, (H - h) / 2 - 6, w, h); }
  else { drawBG(); drawTower(0); }
  // 위쪽을 어둡게 (로고가 잘 보이게), 아래 비네트
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05030fcc'); g.addColorStop(0.42, '#05030f22'); g.addColorStop(0.75, '#05030f00'); g.addColorStop(1, '#05030fcc'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // 빛가루
  if (TT.motes.length < 70) TT.motes.push({ x: rnd(0, W), y: H + 10, vy: rnd(-28, -10), vx: rnd(-8, 8), r: rnd(0.8, 2.4), c: Math.random() < 0.6 ? '#ffe9a8' : '#c9a4ff', p: rnd(0, 6) });
  ctx.globalCompositeOperation = 'lighter';
  for (const m of TT.motes) { m.x += (m.vx + Math.sin(t + m.p) * 6) / 60; m.y += m.vy / 60; const a = 0.4 + 0.4 * Math.sin(t * 3 + m.p); ctx.globalAlpha = a; ctx.fillStyle = m.c; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.fill(); ctx.globalAlpha = a * 0.25; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 4, 0, TAU); ctx.fill(); }
  TT.motes = TT.motes.filter(m => m.y > -10);
  // 탑 봉인이 숨쉬듯 빛나요
  ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 1.6); ctx.drawImage(glow('violet', 30), W * 0.74, H * 0.18, 180, 180);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // 처음 2초는 검은 화면에서 밝아져요
  if (t < 2.2) { ctx.fillStyle = `rgba(0,0,0,${1 - t / 2.2})`; ctx.fillRect(0, 0, W, H); }
}
function drawCalm() { // 타이틀·대화·준비 화면: 탑과 우는 공주, 마왕
  battleT += 1 / 60; if (G.scene === 'title') { drawTitle(); return; } drawBG();
  if (G.scene === 'story' || G.scene === 'prep') { K = K.x ? K : { x: 680, y: 200, ph: 0, hp: 1, hit: 0 }; K.x = 640; K.y = 200 + Math.sin(G.t * 0.7) * 10; drawKing(); for (let i = 0; i < 4; i++) (IMG.poses ? drawCell('poses', 0, i, 140 + i * 58, GROUND, 56) : drawCell('party', i, 0, 140 + i * 58, GROUND, 56)); }
  drawTower(0);
}
toTitle(); requestAnimationFrame(frame);
