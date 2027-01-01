import { generate } from './engine/generator.js';
import { relates, FILTERS } from './engine/clues.js';
import { caseTitle, introText, endingText, clueText, stepText, personName, roomName, lockDoor } from './engine/text.js';
import { single, roomOf } from './engine/solver.js';
import { j } from './engine/josa.js';
import { PLACES } from './data/places.js';
import { PEOPLE, LEVELS, hour } from './data/story.js';
import { TUTORIAL, TUTORIAL_ID, LESSON } from './data/tutorial.js';
import { lesson } from './lesson.js';
import { VERSION } from './version.js';
import { plan, mini, doorsText, padlock } from './ui/plan.js';
import { esc, starMarks, chip } from './ui/bits.js';
import { villagePage, peoplePage, storyIntro } from './ui/village.js';
import { storyOf, storyPuzzle, unlocked, nextStory } from './village.js';
import * as G from './game.js';
import * as S from './store.js';

const $ = id => document.getElementById(id);
const app = $('app'), dlg = $('dlg');
const still = matchMedia('(prefers-reduced-motion: reduce)');
// 화면에만 필요한 상태
const ui = { id: null, p: 0, t: 0, mode: 'in', undo: [], hint: null, deep: false, all: false, by: 'all', timer: 0, note: '', paste: '' };
const made = new Map();
const puzzle = id => id === TUTORIAL_ID ? TUTORIAL : S.data.cases[id]?.puzzle ?? storyPuzzle(id) ?? (made.has(id) || made.set(id, generate(id)), made.get(id));
const cs = () => S.data.cases[ui.id];
const say = s => { $('live').textContent = s; };
const dateText = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }); };

/* ---------- 첫 화면 ---------- */
function home() {
  const day = S.dayKey(), list = Object.keys(LEVELS).map(lv => `d-${day}-${lv}`);
  const next = list.find(id => !S.data.cases[id]?.solvedAt) ?? list[2];
  const pz = puzzle(next), last = S.data.last && !list.includes(S.data.last) && S.data.cases[S.data.last];
  const n = S.streak(S.data.cases);
  const newcomer = !S.data.cases[TUTORIAL_ID]?.solvedAt && !S.solvedCases(S.data.cases).length;
  const status = id => { const c = S.data.cases[id]; return !c ? '새 사건' : c.solvedAt ? starMarks(c.stars) : '추리 중'; };
  return `<section class="hero"><div class="in">
    <div class="lead"><p class="when">${dateText(day)}${n ? `, ${n}일째 이어 가는 중` : ''}</p>
      <h1>${caseTitle(pz)}</h1><p>${introText(pz)}</p>
      <a class="btn big" href="#case-${next}">${S.data.cases[next]?.solvedAt ? '결말 다시 보기' : S.data.cases[next] ? '이어서 추리하기' : '사건 열기'}</a>
      ${newcomer ? `<p class="first">처음이신가요? <a href="#case-${TUTORIAL_ID}">연습 사건을 따라 하며 배우기</a></p>` : ''}</div>
    <div class="paper">${plan(pz, { path: decoPath(pz) })}</div></div></section>
  <section class="in"><h2>오늘의 세 사건</h2><ul class="cases">${list.map(id => { const z = puzzle(id), L = LEVELS[z.lv]; return `<li><a href="#case-${id}"><b>${L.name}</b><span><strong>${caseTitle(z)}</strong><small>${PLACES[z.place].name}, ${L.note}</small></span><em>${status(id)}</em></a></li>`; }).join('')}</ul>
  ${last && !last.solvedAt && !(newcomer && S.data.last === TUTORIAL_ID) ? `<p class="resume"><a href="#case-${S.data.last}">하던 사건 이어 하기: ${caseTitle(last.puzzle)}</a></p>` : ''}</section>
  ${storyCard()}
  <section class="in"><h2>더 풀고 싶다면</h2><p>난이도를 고르면 새 사건을 바로 만듭니다. 몇 번이든 됩니다.</p>
    <div class="seg rules" role="group" aria-label="새 사건의 규칙">${[['plain', '기본 규칙'], ['lock', '잠기는 문']].map(([v, name]) => `<button data-act="rule" data-v="${v}" data-k="rule${v}" aria-pressed="${S.data.rule === v}">${name}</button>`).join('')}</div>
    ${S.data.rule === 'lock' ? '<p class="rule">중간에 문 하나가 잠겨 그 뒤로는 지날 수 없습니다. 언제 어느 문이 잠기는지는 처음부터 알려 줍니다.</p>' : ''}
    <div class="row">${Object.entries(LEVELS).map(([lv, L]) => `<button class="btn line" data-act="free" data-lv="${lv}" data-rule="${S.data.rule}" data-k="free${lv}">${L.name} <small>${L.note}</small></button>`).join('')}</div></section>`;
}
function storyCard() {
  const s = nextStory(S.data.cases), first = s?.i === 0 && s.chapter.no === 1;
  return `<section class="in"><h2>마을 이야기</h2>${s ? `<p>${first ? s.chapter.intro : s.before}</p>` : '<p>지금까지 나온 이야기를 모두 풀었습니다. 마을과 사람들을 다시 둘러볼 수 있습니다.</p>'}
    <div class="row"><a class="btn line" href="#village">${!s ? '마을 둘러보기' : first ? `${s.chapter.no}장 ‘${s.chapter.title}’ 시작하기` : `${s.when} 이야기로 가기`}</a></div></section>`;
}
// 첫 화면 장식용 발자국. 정답과 관계없이 방 번호 순으로 이어지는 길을 걷는다.
function decoPath(pz) {
  const doors = PLACES[pz.place].doors, path = [0], seen = new Set(path);
  for (let go = true; go && path.length < 5;) {
    go = false;
    for (const [a, b] of doors) { const e = path.at(-1), n = a === e ? b : b === e ? a : -1; if (n >= 0 && !seen.has(n)) { path.push(n); seen.add(n); go = true; break; } }
  }
  return path;
}

/* ---------- 사건 화면 ---------- */
function casePage() {
  const c = cs(), pz = c.puzzle, over = !!c.solvedAt, { p, t } = ui, T = pz.sol[0].length, pl = PLACES[pz.place];
  const learn = !over && ui.id === TUTORIAL_ID ? lesson(c, ui) : null, todo = learn?.todo;
  const aimCell = learn?.wrong ?? (todo === 'cell' ? [learn.step.p, learn.step.t] : []);
  const D = over ? pz.sol.map(s => s.map(r => 1 << r)) : G.reachable(c);
  const mark = c.marks[p][t];
  const state = over ? [] : pl.rooms.map((_, r) => mark.x >> r & 1 ? 'no' : mark.v === r ? 'yes' : !(D[p][t] >> r & 1) ? 'far' : '');
  const where = D.map(row => single(row[t]) ? roomOf(row[t]) : -1);
  const hintClue = learn?.step?.clue ?? ui.hint?.step?.index;
  const seal = u => pz.lock && u === pz.lock.t + 1 ? ' shut' : ''; // 문이 잠기는 때의 굵은 줄
  const cell = (q, u) => {
    const m = D[q][u], own = c.marks[q][u].v >= 0, sel = !over && q === p && u === t;
    const text = m === 0 ? '모순' : single(m) ? roomName(pz, roomOf(m)) : S.data.cells === 'count' ? `<small>${count(m)}곳</small>` : mini(pl, m);
    const kind = m === 0 ? 'bad' : single(m) ? (own || over ? 'own' : 'auto') : 'open';
    const scene = u === pz.scene.t && single(m) && roomOf(m) === pz.scene.r ? ' scene' : '';
    const aim = q === aimCell[0] && u === aimCell[1];
    return `<td class="${sel ? 'sel' : ''}${aim ? ' aim' : ''}${seal(u)}"><button class="${kind}${scene}" data-act="cell" data-p="${q}" data-t="${u}" data-k="cell${q}-${u}" aria-pressed="${sel}" aria-label="${hour(u)} ${personName(pz, q)}, ${m === 0 ? '모순' : single(m) ? roomName(pz, roomOf(m)) : `가능한 방 ${count(m)}곳${count(m) < 4 ? ', ' + pl.rooms.filter((_, r) => m >> r & 1).map(r => r.name).join(' ') : ''}`}">${text}</button></td>`;
  };
  const table = `<table class="time"><caption class="sr">시각별 동선표</caption><thead><tr><th></th>${pz.sol[0].map((_, u) => `<th scope="col" class="${u === pz.scene.t ? 'when' : ''}${seal(u)}"><button data-act="time" data-t="${u}" data-k="time${u}" aria-pressed="${u === t}">${hour(u)}</button></th>`).join('')}</tr></thead>
    <tbody>${pz.sol.map((_, q) => `<tr><th scope="row">${chip(pz, q)}<span>${personName(pz, q)}</span></th>${pz.sol[0].map((_, u) => cell(q, u)).join('')}</tr>`).join('')}</tbody></table>`;
  // 힌트나 안내가 가리키는 단서는 거르기와 상관없이 보인다.
  const hits = by => pz.clues.map((k, i) => [k, i]).filter(([k, i]) => i === hintClue || relates(k, by, p, t));
  const by = over || learn ? 'all' : ui.by, list = hits(by);
  const names = { all: '모두', cell: '고른 칸', person: personName(pz, p), time: hour(t) };
  const filter = over || learn ? '' : `<div class="filter" role="group" aria-label="단서 거르기">${FILTERS.map(f => `<button data-act="by" data-by="${f}" data-k="by${f}" aria-pressed="${f === by}">${names[f]} <small>${hits(f).length}</small></button>`).join('')}</div>`;
  const clues = !list.length ? '<p class="none">여기에 바로 걸린 단서는 없습니다. 이웃한 시각이나 다른 사람부터 살펴보세요.</p>' : `<ol class="clues" id="clues" tabindex="-1">${list.map(([k, i]) => `<li class="${i === hintClue ? 'hot' : ''}"><button data-act="strike" data-i="${i}" data-k="clue${i}" aria-pressed="${c.struck.includes(i)}">${clueText(pz, k)}</button></li>`).join('')}</ol>`;
  const L = LEVELS[pz.lv], story = storyOf(ui.id);
  return `<section class="in case ${over ? 'over' : ''}${learn ? 'learn' : ''}">
    <div class="title"><h1>${caseTitle(pz)}</h1><p><b>${ui.id === TUTORIAL_ID ? '연습' : L.name}</b> ${over ? starMarks(c.stars) : introText(pz)}</p>${story && !over ? storyIntro(story) : ''}</div>${learn ? coach(pz, learn) : ''}
    <div class="board">
      <div class="tell">${over ? `${chip(pz, pz.culprit)} <b>${hour(t)}까지 범인의 발자국</b>` : `${chip(pz, p)} <span><b>${personName(pz, p)}</b> <small>${PEOPLE[pz.cast[p]].job}</small></span> <b class="at">${hour(t)}</b>`}
        ${over ? `<button class="btn line" data-act="play" data-k="play">${ui.timer ? '멈추기' : '동선 재생'}</button>` : `<div class="seg" role="group" aria-label="표시 방법"><button class="${todo === 'mode' && !learn.step.out ? 'aim' : ''}" data-act="mode" data-m="in" data-k="min" aria-pressed="${ui.mode === 'in'}">있었다</button><button class="${todo === 'mode' && learn.step.out ? 'aim' : ''}" data-act="mode" data-m="out" data-k="mout" aria-pressed="${ui.mode === 'out'}">없었다</button></div>`}</div>
      <div class="paper">${plan(pz, { t, p: over ? pz.culprit : p, where, state, act: !over, aim: todo === 'room' ? learn.step.r : -1, path: over ? pz.sol[pz.culprit].slice(0, t + 1) : null })}</div>
      ${pz.lock ? `<p class="door-note"><svg viewBox="-10 -10 20 20" aria-hidden="true">${padlock(t >= pz.lock.t)}</svg><span><b>${lockDoor(pz)}</b> ${t >= pz.lock.t ? `${hour(pz.lock.t)}에 잠겼습니다. ${hour(pz.lock.t)} 뒤로는 지날 수 없습니다.` : `아직 열려 있습니다. ${hour(pz.lock.t)}에 잠깁니다.`}</span></p>` : ''}
      <p class="sr">문으로 이어진 방. ${doorsText(pl)}</p>
      ${table}
      ${over || learn ? '' : `<div class="view" role="group" aria-label="빈칸에 보일 것"><span>빈칸</span>${[['map', '가능한 방'], ['count', '남은 수']].map(([v, name]) => `<button data-act="cells" data-v="${v}" data-k="cells${v}" aria-pressed="${S.data.cells === v}">${name}</button>`).join('')}</div>`}
      ${over ? '' : `<div class="row tools"><button class="btn line" data-act="undo" data-k="undo" ${ui.undo.length ? '' : 'disabled'}>되돌리기</button>${learn ? '' : '<button class="btn line" data-act="hint" data-k="hint">힌트</button>'}<button class="btn${learn?.done ? ' aim' : ''}" data-act="accuse" data-k="accuse">범인 지목</button></div><p class="tip">${c.marks.some(row => row.some(m => m.v >= 0 || m.x)) ? '<button class="quiet" data-act="reset" data-k="reset">표시 모두 지우기</button>' : '표에서 칸을 고르고 평면도의 방을 누르면 표시됩니다. <a href="#guide">푸는 방법</a>'}</p>`}
      ${S.durable ? '' : '<p class="warn">이 브라우저에서는 기록을 저장할 수 없어, 창을 닫으면 사라집니다.</p>'}
    </div>
    <div class="side${ui.all ? ' all' : ''}">${over ? ending(c) : ''}${over ? '' : hintBox(pz)}
      <h2>단서 ${pz.clues.length}개 <small>${over ? '' : '다 쓴 단서는 눌러서 지워 두세요'}</small></h2>${over ? '' : `<button class="quiet only-m" data-act="all" data-k="all" aria-expanded="${ui.all}">${ui.all ? '한 줄로 접기' : '모두 펼치기'}</button>`}${filter}${clues}
</div></section>`;
}
const count = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };

// 연습 사건의 안내 띠. 지금 누를 곳 하나만 알려 준다.
function coach(pz, l) {
  let body;
  if (l.done) body = '<p>모두의 동선이 완성되었습니다. 8시 창고에 혼자 있던 사람은 누구인가요?</p><p class="do">“범인 지목”을 누르세요.</p>';
  else if (l.wrong) { const [p, t] = l.wrong; body = `<p>단서와 맞지 않는 표시가 있습니다.</p><p class="do">되돌리기를 누르거나 ${personName(pz, p)}, ${hour(t)} 칸의 표시를 지우세요.</p>`; }
  else {
    const s = l.step, how = {
      cell: `동선표에서 ${personName(pz, s.p)}, ${hour(s.t)} 칸을 누르세요.`,
      mode: `“${s.out ? '없었다' : '있었다'}”를 고르세요.`,
      room: `평면도에서 ${j(roomName(pz, s.r), '을')} 누르세요.`,
    };
    body = `<blockquote>${clueText(pz, pz.clues[s.clue])}</blockquote><p>${s.why}</p><p class="do">${how[l.todo]}</p>`;
  }
  const n = l.done ? LESSON.length : l.index ?? null;
  return `<aside class="coach" id="coach">${body}${n === null ? '' : `<progress max="${LESSON.length}" value="${n}" aria-label="연습 진행"></progress>`}</aside>`;
}
function hintBox(pz) {
  const h = ui.hint;
  if (!h) return '';
  let body = '';
  if (h.done) body = '<p>모든 자리가 정해졌습니다. 이제 범인을 지목해 보세요.</p>';
  else if (h.wrong) body = `<p>${hour(h.wrong[1])} ${personName(pz, h.wrong[0])}의 표시가 사실과 다릅니다. 그 칸부터 다시 살펴보세요.</p>`;
  else {
    const s = stepText(pz, h.step);
    body = `<p>이 단서로 지금 하나 더 알 수 있습니다.</p><blockquote>${clueText(pz, h.step.clue)}</blockquote>` + (ui.deep
      ? `<p>${s.why}</p><ul>${s.result.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn" data-act="apply" data-k="apply">표시에 적용</button>`
      : `<button class="btn line" data-act="deep" data-k="deep">풀이 보기</button>`);
  }
  return `<aside class="hint" id="hintbox">${body}<button class="quiet" data-act="nohint" data-k="nohint">닫기</button></aside>`;
}
function ending(c) {
  const pz = c.puzzle, who = personName(pz, pz.culprit), s = pz.sol[pz.culprit], story = storyOf(ui.id);
  const why = [c.misses ? `지목이 ${c.misses}번 빗나감` : '한 번에 지목', c.hints ? `힌트 ${c.hints}번` : '힌트 없음', G.correct(c) ? '동선 완성' : '동선 미완성'];
  return `<aside class="end"><h2>${j(who, '이')} 가져갔습니다</h2>
    <p class="quote">“${endingText(pz)}”</p>${story ? `<p>${story.after}</p>` : ''}<p>${PEOPLE[pz.cast[pz.culprit]].job} ${j(who, '은')} ${s.map((r, t) => t && s[t - 1] === r ? null : `${hour(t)} ${roomName(pz, r)}`).filter(Boolean).join(', ')} 순으로 움직였습니다.</p>
    <p>${starMarks(c.stars)} ${why.join(', ')}</p>
    <div class="row">${ui.id === TUTORIAL_ID ? `<a class="btn" href="#case-d-${S.dayKey()}-easy">오늘의 산책 사건 풀기</a><button class="btn line" data-act="relearn" data-k="relearn">다시 연습하기</button>` : story ? `<a class="btn" href="#village">${nextStory(S.data.cases) ? '다음 이야기로' : '이야기의 끝 보기'}</a>` : `<button class="btn" data-act="free" data-lv="${pz.lv}" data-rule="${pz.lock ? 'lock' : 'plain'}" data-k="again">같은 난이도 새 사건</button>`}<a class="btn line" href="#home">사건 목록</a></div></aside>`;
}

/* ---------- 기록 ---------- */
function records() {
  const done = S.solvedCases(S.data.cases).sort((a, b) => b[1].solvedAt - a[1].solvedAt);
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - i); return S.dayKey(d); });
  const lv = Object.keys(LEVELS);
  return `<section class="in"><h1>사건 기록</h1>
    <dl class="figs"><div><dt>해결한 사건</dt><dd>${done.length}</dd></div><div><dt>모은 별</dt><dd>${done.reduce((n, [, c]) => n + c.stars, 0)}</dd></div><div><dt>연속으로 푼 날</dt><dd>${S.streak(S.data.cases)}</dd></div></dl>
    <h2>지난 두 주</h2><p>빠뜨린 날의 사건도 열어 볼 수 있습니다. 연속 기록은 그날 푼 것만 셉니다.</p>
    <table class="days"><thead><tr><th scope="col">날짜</th>${lv.map(l => `<th scope="col">${LEVELS[l].name}</th>`).join('')}</tr></thead><tbody>${days.map(d => `<tr><th scope="row">${dateText(d)}</th>${lv.map(l => { const c = S.data.cases[`d-${d}-${l}`]; return `<td><a href="#case-d-${d}-${l}" aria-label="${dateText(d)} ${LEVELS[l].name}${c?.solvedAt ? `, 별 ${c.stars}개` : ''}">${c?.solvedAt ? starMarks(c.stars, false) : c ? '추리 중' : '열기'}</a></td>`; }).join('')}</tr>`).join('')}</tbody></table>
    <h2>해결한 사건</h2>${done.length ? `<ul class="cases">${done.slice(0, 40).map(([id, c]) => `<li><a href="#case-${id}"><b>${LEVELS[c.puzzle.lv].name}</b><span><strong>${caseTitle(c.puzzle)}</strong><small>${PLACES[c.puzzle.place].name}${c.puzzle.lock ? ', 잠기는 문' : ''}, 범인 ${personName(c.puzzle, c.puzzle.culprit)}</small></span><em>${starMarks(c.stars)}</em></a></li>`).join('')}</ul>` : '<p>아직 해결한 사건이 없습니다. <a href="#home">오늘의 사건</a>부터 시작해 보세요.</p>'}
    <h2>기록 옮기기</h2><p>기록은 이 브라우저에만 저장됩니다. 다른 기기로 옮기려면 복사한 글을 그 기기의 아래 칸에 붙여 넣으세요.</p>
    <label for="paste">옮길 기록</label><textarea id="paste" rows="4" spellcheck="false">${esc(ui.paste)}</textarea>
    <div class="row"><button class="btn line" data-act="copy" data-k="copy">내 기록 복사</button><button class="btn" data-act="import" data-k="import">붙여 넣은 기록 합치기</button></div><p role="status">${esc(ui.note)}</p></section>`;
}

/* ---------- 방법 ---------- */
const DEMO = { place: 'inn', cast: [0, 1, 7], scene: { r: 2, t: 2 } };
function guide() {
  return `<section class="in guide"><h1>발자국을 읽는 방법</h1>
    <p class="big">물건이 사라진 시각, 그 방에 혼자 있던 사람을 찾으면 됩니다. 단서는 모두 참말입니다.</p>
    <div class="paper">${plan(DEMO, { t: 2, where: [2, 4, 4], path: [0, 1, 2] })}</div>
    <p>나래는 6시 현관, 7시 식당, 8시 부엌으로 움직였습니다. 느낌표가 붙은 방이 물건이 사라진 곳입니다.</p>
    <h2>움직임의 규칙</h2><p>한 시각이 지날 때마다 사람은 그 방에 머물거나, 문으로 이어진 옆방으로 한 번만 옮깁니다. 현관에서 부엌까지는 두 시각이 걸리지요. 갈 수 없는 방에는 빗금이 저절로 쳐집니다.</p>
    <h2>잠기는 문</h2><p>새 사건을 만들 때 고를 수 있는 규칙입니다. 정해진 시각이 되면 자물쇠가 붙은 문이 잠깁니다. 8시에 잠기는 문이라면 7시에서 8시로 넘어갈 때까지는 지날 수 있고, 8시에서 9시로 넘어갈 때부터는 돌아가야 합니다.</p>
    <div class="paper">${plan({ ...DEMO, lock: { d: 3, t: 2 } }, { t: 2, where: [4, 1, 5] })}</div>
    <p>식당과 거실 사이의 문이 막 잠겼습니다. 이제 식당에서 거실로 가려면 부엌과 정원을 거쳐 세 시각이 걸립니다. 동선표에서는 굵은 세로줄이 문이 잠기는 때입니다.</p>
    <h2>표시하는 순서</h2><ol><li>동선표에서 사람과 시각이 만나는 칸을 고릅니다.</li><li>“있었다”나 “없었다”를 고르고 평면도의 방을 누릅니다. 한 번 더 누르면 지워집니다.</li><li>빈칸의 작은 평면도에는 아직 가능한 방만 칠해져 있습니다. 하나만 남으면 흐린 글씨로 방 이름이 나옵니다. 표 아래에서 “남은 수”로 바꿔 볼 수도 있습니다.</li><li>단서가 많으면 “고른 칸”, 사람, 시각으로 걸러 봅니다. “고른 칸”은 그 칸에 바로 걸린 단서만 남깁니다.</li><li>확신이 서면 범인을 지목합니다. 찍지 않아도 끝까지 풀 수 있는 사건만 나옵니다.</li></ol>
    <h2>별 세 개</h2><ul><li>범인을 맞히면 하나</li><li>첫 지목에 맞히면 하나 더</li><li>힌트 없이 모두의 동선까지 완성하면 하나 더</li></ul>
    <div class="row"><a class="btn" href="#case-${TUTORIAL_ID}">연습 사건 따라 하기</a><a class="btn line" href="#case-d-${S.dayKey()}-easy">오늘의 산책 사건 풀기</a></div><p><small>버전 ${VERSION}</small></p></section>`;
}

/* ---------- 그리기와 이동 ---------- */
let shown = '';
function render(fresh = false) {
  const k = document.activeElement?.dataset?.k, strip = $('clues')?.scrollLeft ?? 0;
  const route = location.hash.slice(1) || 'home', id = route.startsWith('case-') ? route.slice(5) : '';
  // 아직 열리지 않은 이야기는 마을로 돌려보낸다.
  const locked = !!storyOf(id) && !unlocked(S.data.cases, id);
  if (S.knownId(id) && !locked && ui.id !== id) {
    stop();
    try { const c = S.openCase(puzzle(id)); Object.assign(ui, { id, p: 0, t: c.solvedAt ? c.puzzle.scene.t : id === TUTORIAL_ID ? 1 : 0, by: 'all', mode: 'in', undo: [], hint: null, deep: false }); } catch { ui.id = null; }
  }
  const page = id && ui.id === id ? 'case' : locked ? 'village' : ['records', 'guide', 'village', 'people'].includes(route) ? route : 'home';
  if (page !== 'case') { stop(); ui.id = null; }
  app.innerHTML = { home, records, guide, case: casePage, village: () => villagePage(S.data.cases), people: () => peoplePage(S.solvedCases(S.data.cases)) }[page]();
  const tab = page === 'people' || (page === 'case' && storyOf(id)) ? 'village' : page === 'case' ? 'home' : page;
  document.querySelectorAll('nav a').forEach(a => a.toggleAttribute('data-on', a.hash === `#${tab}`));
  if (page + id !== shown || fresh) { shown = page + id; scrollTo(0, 0); ui.note = ''; }
  else { if ($('clues')) $('clues').scrollLeft = strip; if (k) app.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true }); if ($('coach')) app.querySelector('.aim,.aimbox')?.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }); }
}
function stop() { clearInterval(ui.timer); ui.timer = 0; }
function play() {
  const T = cs().puzzle.sol[0].length;
  if (ui.timer) { stop(); return render(); }
  ui.t = 0;
  if (still.matches) return render();
  ui.timer = setInterval(() => { if (ui.t < T - 1) ui.t++; if (ui.t >= T - 1) stop(); render(); }, 950);
  render();
}
const snap = () => { const c = cs(); ui.undo.push(JSON.stringify([c.marks, c.struck])); if (ui.undo.length > 100) ui.undo.shift(); };
const changed = () => { ui.hint = null; ui.deep = false; S.save(); render(); };

function askWho(message = '') {
  const pz = cs().puzzle, { r, t } = pz.scene;
  dlg.innerHTML = `<h2 id="dlg-title">${hour(t)}, ${roomName(pz, r)}에 혼자 있던 사람은?</h2>${message ? `<p class="warn" role="alert">${message}</p>` : ''}
    <div class="who">${pz.sol.map((_, p) => `<button data-act="name" data-p="${p}">${chip(pz, p)}<b>${personName(pz, p)}</b><small>${PEOPLE[pz.cast[p]].job}</small></button>`).join('')}</div>
    <button class="btn line" data-act="close">더 살펴보기</button>`;
  if (!dlg.open) dlg.showModal();
}

const acts = {
  cell: d => { ui.p = +d.p; ui.t = +d.t; if (cs().solvedAt) stop(); render(); },
  time: d => { ui.t = +d.t; if (cs().solvedAt) stop(); render(); },
  all: () => { ui.all = !ui.all; render(); },
  by: d => { ui.by = d.by; if ($('clues')) $('clues').scrollLeft = 0; render(); },
  cells: d => { S.data.cells = d.v; S.save(); render(); },
  relearn: () => { S.dropCase(TUTORIAL_ID); ui.id = null; render(true); },
  mode: d => { ui.mode = d.m; render(); },
  room: d => { const c = cs(); if (c.solvedAt) return; snap(); (ui.mode === 'in' ? G.place : G.exclude)(c, ui.p, ui.t, +d.r); changed(); },
  strike: d => { const c = cs(), i = +d.i; if (c.solvedAt) return; snap(); c.struck = c.struck.includes(i) ? c.struck.filter(x => x !== i) : [...c.struck, i]; S.save(); render(); },
  undo: () => { if (!ui.undo.length) return; const c = cs(); [c.marks, c.struck] = JSON.parse(ui.undo.pop()); changed(); },
  reset: () => { const c = cs(); snap(); c.marks.forEach(row => row.forEach(m => { m.v = -1; m.x = 0; })); c.struck = []; changed(); say('표시를 지웠습니다. 되돌리기로 살릴 수 있습니다.'); },
  hint: () => {
    const c = cs(); ui.hint = G.hint(c); ui.deep = false;
    if (ui.hint.step) { c.hints++; [ui.p, ui.t] = ui.hint.step.changes[0]; } else if (ui.hint.wrong) { c.hints++; [ui.p, ui.t] = ui.hint.wrong; }
    S.save(); render(); showHint();
  },
  deep: () => { ui.deep = true; render(); showHint(); },
  apply: () => { snap(); G.applyHint(cs(), ui.hint.step); changed(); },
  nohint: () => { ui.hint = null; render(); },
  accuse: () => askWho(),
  close: () => dlg.close(),
  name: d => {
    const c = cs(), p = +d.p;
    if (G.accuse(c, p, Date.now())) { S.save(); dlg.close(); ui.t = c.puzzle.scene.t; ui.hint = null; render(true); say('사건을 해결했습니다.'); if (!still.matches) play(); }
    else { S.save(); askWho(`${j(personName(c.puzzle, p), '은')} 그 시각 다른 방에 있었습니다.`); }
  },
  play,
  free: d => { location.hash = `case-f-${Date.now().toString(36)}-${d.lv}${d.rule === 'lock' ? '-lock' : ''}`; },
  rule: d => { S.data.rule = d.v; S.save(); render(); },
  copy: async () => {
    const text = S.exportText();
    try { await navigator.clipboard.writeText(text); ui.note = '기록을 복사했습니다.'; } catch { ui.paste = text; ui.note = '자동으로 복사하지 못했습니다. 위 칸의 글을 직접 복사해 주세요.'; }
    render();
  },
  import: () => { const n = S.importText(ui.paste); ui.note = n < 0 ? '읽을 수 없는 기록입니다. 복사한 글 전체를 붙여 넣었는지 확인해 주세요.' : `${n}개 사건을 합쳤습니다.`; if (n >= 0) ui.paste = ''; render(); },
};
const showHint = () => $('hintbox')?.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el) acts[el.dataset.act](el.dataset); });
document.addEventListener('input', e => { if (e.target.id === 'paste') ui.paste = e.target.value; });
document.addEventListener('keydown', e => {
  const el = e.target.closest?.('[data-act]');
  if (!el) return;
  if (el.dataset.act === 'room' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); acts.room(el.dataset); }
  const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
  if (el.dataset.act === 'cell' && step) {
    const to = app.querySelector(`[data-k="cell${+el.dataset.p + step[0]}-${+el.dataset.t + step[1]}"]`);
    if (to) { e.preventDefault(); to.focus(); acts.cell(to.dataset); }
  }
});
addEventListener('hashchange', () => render());

function start(kept) {
  S.load();
  // 저장이 막힌 곳에서는 새 버전으로 바뀔 때 넘겨받은 상태로 잇는다.
  if (kept?.data && !S.durable) S.restore(kept.data);
  render();
  if (kept?.ui && kept.ui.id === ui.id) { Object.assign(ui, kept.ui, { timer: 0 }); render(); }
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ data: S.data, ui: { id: ui.id, p: ui.p, t: ui.t, mode: ui.mode, by: ui.by, undo: ui.undo.slice(-20), paste: ui.paste } }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
