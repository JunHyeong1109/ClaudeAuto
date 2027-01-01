import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIAL, TUTORIAL_ID, LESSON } from '../js/data/tutorial.js';
import { PLACES, reachOf } from '../js/data/places.js';
import { validPuzzle } from '../js/engine/validate.js';
import { countSolutions, propagate, prune, fullDomains } from '../js/engine/solver.js';
import { generate } from '../js/engine/generator.js';
import { relates } from '../js/engine/clues.js';
import { lesson } from '../js/lesson.js';
import * as G from '../js/game.js';

const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const S = await import('../js/store.js');
const reach = reachOf(TUTORIAL);

test('연습 사건: 자료가 올바르고 답이 하나다', () => {
  assert.ok(validPuzzle(TUTORIAL));
  assert.equal(countSolutions(3, 3, TUTORIAL.clues, reach), 1);
});
test('연습 안내: 시키는 대로만 해도 별 3개로 끝나고, 걸음마다 그 단서로 정당하다', () => {
  const cs = S.openCase(TUTORIAL), ui = { p: 0, t: 1, mode: 'in' };
  let taps = 0, last = -1;
  for (let l; !(l = lesson(cs, ui)).done; taps++) {
    assert.ok(!l.wrong && taps < 60);
    const s = l.step;
    if (l.index !== last) {
      assert.equal(l.index, last + 1, '건너뛰는 걸음이 없다');
      last = l.index;
      // 이미 표시한 것과 이 단서만으로 그 방이 정해지거나 지워진다
      const D = propagate(G.domains(cs), [TUTORIAL.clues[s.clue]], reach);
      assert.ok(s.out ? !(D[s.p][s.t] >> s.r & 1) : D[s.p][s.t] === 1 << s.r, `걸음 ${l.index}`);
    }
    if (l.todo === 'cell') { ui.p = s.p; ui.t = s.t; } else if (l.todo === 'mode') ui.mode = s.out ? 'out' : 'in';
    else (s.out ? G.exclude : G.place)(cs, s.p, s.t, s.r);
  }
  assert.equal(last, LESSON.length - 1);
  assert.ok(G.accuse(cs, TUTORIAL.culprit, 1));
  assert.equal(cs.stars, 3);
});
test('연습 안내: 틀린 표시를 하면 그 칸을 알려 준다', () => {
  S.dropCase(TUTORIAL_ID);
  const cs = S.openCase(TUTORIAL);
  G.place(cs, 1, 2, 4);
  assert.deepEqual(lesson(cs, { p: 1, t: 2, mode: 'in' }).wrong, [1, 2]);
});
test('연습 사건은 저장되지만 기록 수에는 들지 않고, 내용이 바뀌면 새로 시작한다', () => {
  S.data.cases[TUTORIAL_ID].solvedAt = 5; S.save();
  const raw = JSON.parse(S.exportText());
  assert.ok(S.normalize(raw).cases[TUTORIAL_ID]);
  assert.equal(S.solvedCases(raw.cases).length, 0);
  raw.cases[TUTORIAL_ID].puzzle.item = 1;
  assert.ok(!S.normalize(raw).cases[TUTORIAL_ID]);
});
test('0.1.0에서 저장한 기록을 그대로 읽는다', () => {
  const puzzle = generate('d-2026-12-29-easy');
  const old = { schema: 1, cases: { [puzzle.id]: { puzzle, marks: puzzle.sol.map(s => s.map(() => ({ v: -1, x: 2 }))), struck: [1], hints: 1, misses: 0, startedAt: 1, solvedAt: 0, stars: 0 } }, last: puzzle.id, seenGuide: false };
  assert.deepEqual(S.normalize(JSON.parse(JSON.stringify(old))), { ...old, cells: 'map', rule: 'plain' }); // 0.3.0의 보기 설정과 0.5.0의 규칙 설정은 기본값으로 채운다
});
test('단서 거르기: "고른 칸"은 그 칸을 좁힐 수 있는 단서를 빠뜨리지 않는다', () => {
  for (const lv of ['easy', 'mid', 'hard']) for (let n = 0; n < 8; n++) {
    const pz = generate(`f-r${n}-${lv}`), R = PLACES[pz.place].rooms.length;
    // 정답에 가까운 여러 상태에서 단서가 실제로 건드리는 칸을 모아 견준다
    for (let hole = 0; hole < pz.sol.length * pz.sol[0].length; hole++) {
      const D = pz.sol.map(s => s.map(r => 1 << r)), T = pz.sol[0].length;
      const p = Math.floor(hole / T), t = hole % T;
      D[p][t] = fullDomains(1, 1, R)[0][0];
      for (const c of pz.clues) for (const [q, u] of prune(c, D)) assert.ok(relates(c, 'cell', q, u), `${pz.id} ${c.k}`);
    }
  }
  assert.ok(relates({ k: 'went', p: 1, t: 2, r: 0, s: 1 }, 'time', 0, 3));
  assert.ok(!relates({ k: 'at', p: 1, t: 2, r: 0 }, 'time', 0, 3));
  assert.ok(relates({ k: 'meet', p: 1, q: 3, t: 2 }, 'person', 3, 0));
});
