// 잠기는 문
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { generate, measure } from '../js/engine/generator.js';
import { PLACES, reachTable, reachOf, reachMasks } from '../js/data/places.js';
import { LEVELS } from '../js/data/story.js';
import { holds, countSolutions, closeMoves, fullDomains, nextStep, applyStep } from '../js/engine/solver.js';
import { validPuzzle } from '../js/engine/validate.js';
import { introText, stepText, lockDoor } from '../js/engine/text.js';
import { plan } from '../js/ui/plan.js';

const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const S = await import('../js/store.js');
const N = Number(process.env.CASES || 40);
const sets = Object.fromEntries(Object.keys(LEVELS).map(lv => [lv, Array.from({ length: N }, (_, i) => generate(`f-t${i}-${lv}-lock`))]));
const all = Object.values(sets).flat();
// 이동표를 쓰지 않고 평면도에서 바로 따진, 한 걸음이 규칙에 맞는지
const legal = (pz, a, b, t) => a === b || PLACES[pz.place].doors.some(([x, y], i) => ((x === a && y === b) || (x === b && y === a)) && !(pz.lock && i === pz.lock.d && t >= pz.lock.t));

test('이동표: 잠기는 시각까지는 지나고 그 뒤로는 양쪽 모두 막힌다', () => {
  const inn = PLACES.inn, T = reachTable(inn, 5, { d: 3, t: 2 }); // 식당(1)과 거실(4)
  assert.deepEqual(T.map(m => [m[1] >> 4 & 1, m[4] >> 1 & 1]), [[1, 1], [1, 1], [0, 0], [0, 0]]);
  assert.ok(T.every(m => m[1] >> 2 & 1), '다른 문은 그대로');
  assert.deepEqual(reachTable(inn, 3), [reachMasks(inn), reachMasks(inn)]);
});
test('잠기는 문 사건: 참이고, 풀리고, 문이 잠긴 것을 써야만 풀린다', () => {
  for (const pz of all) {
    assert.ok(validPuzzle(pz), pz.id);
    assert.ok(pz.clues.every(c => holds(c, pz.sol)), pz.id);
    pz.sol.forEach(s => s.forEach((r, t) => t && assert.ok(legal(pz, s[t - 1], r, t - 1), pz.id)));
    assert.ok(measure(pz).done, pz.id);
    const { lock, ...open } = pz;
    assert.ok(lock.t >= 1 && lock.t <= pz.sol[0].length - 2);
    assert.ok(!measure(open).done && !validPuzzle(open), pz.id);
    let D = closeMoves(fullDomains(pz.sol.length, pz.sol[0].length, PLACES[pz.place].rooms.length), reachOf(pz));
    for (let st; (st = nextStep(D, pz.clues, reachOf(pz)));) {
      const { why, result } = stepText(pz, st);
      assert.ok(result.length && !/undefined|null/.test(why + result), why);
      D = applyStep(D, st, reachOf(pz));
      D.forEach((row, p) => row.forEach((m, t) => assert.ok(m >> pz.sol[p][t] & 1, pz.id)));
    }
  }
});
test('잠기는 문 산책: 전수 탐색으로도 답이 하나다', () => {
  for (const pz of sets.easy) assert.equal(countSolutions(3, 4, pz.clues, reachOf(pz)), 1, pz.id);
});
const GOLDEN = ['ceaea53f3e0c2aa1', '0435b6237a6b6286', 'ef625fbe78f0b5bf'];
test('잠기는 문 사건도 판을 올리지 않으면 그대로다', () => {
  const sum = lv => createHash('sha256').update(JSON.stringify(Array.from({ length: 20 }, (_, i) => generate(`f-g${i}-${lv}-lock`)))).digest('hex').slice(0, 16);
  assert.deepEqual(['easy', 'mid', 'hard'].map(sum), GOLDEN);
});
test('어긋난 잠금 자료는 거르고, 오늘의 사건에는 잠금 이름을 붙일 수 없다', () => {
  const pz = sets.mid[0];
  for (const lock of [null, {}, { d: 99, t: 1 }, { d: 0, t: 0 }, { d: 0, t: 4 }, { d: '0', t: 1 }]) assert.equal(validPuzzle({ ...pz, lock }), false);
  assert.throws(() => generate('d-2027-01-02-easy-lock'));
  assert.ok(!S.knownId('d-2027-01-02-easy-lock') && S.knownId('f-a1-easy-lock'));
});
test('글과 그림: 문 이름과 시각이 나오고, 잠긴 뒤에는 자물쇠가 닫힌다', () => {
  const pz = { ...sets.mid[0], place: 'inn', lock: { d: 3, t: 2 } };
  assert.equal(lockDoor(pz), '식당과 거실 사이의 문');
  assert.match(introText(pz), /8시에 식당과 거실 사이의 문이 잠겼습니다/);
  assert.doesNotMatch(plan(pz, { t: 1 }), /lock shut/);
  assert.match(plan(pz, { t: 2 }), /lock shut/);
  const { lock, ...open } = pz;
  assert.doesNotMatch(plan(open, { t: 2 }) + introText(open), /class="lock|잠겼/);
});
test('저장과 옮기기를 견디고, 0.4.0의 기록은 기본 규칙으로 읽는다', () => {
  assert.equal(S.normalize({ schema: 1, cases: {}, cells: 'count' }).rule, 'plain');
  assert.equal(S.normalize({ schema: 1, cases: {}, rule: 'lock' }).rule, 'lock');
  const pz = sets.hard[0];
  S.openCase(pz); S.data.rule = 'lock'; S.save();
  const text = S.exportText();
  S.load();
  assert.deepEqual(S.data.cases[pz.id].puzzle, pz);
  assert.equal(S.data.rule, 'lock');
  S.dropCase(pz.id);
  assert.equal(S.importText(text), 1);
  assert.deepEqual(S.data.cases[pz.id].puzzle.lock, pz.lock);
});
