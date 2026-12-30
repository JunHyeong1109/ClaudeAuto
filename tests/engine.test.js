import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, measure } from '../js/engine/generator.js';
import { countSolutions, holds, closeMoves, copy, single, fullDomains, nextStep, applyStep, roomOf } from '../js/engine/solver.js';
import { PLACES, reachMasks } from '../js/data/places.js';
import { clueText, stepText, introText, endingText } from '../js/engine/text.js';
import { createHash } from 'node:crypto';
import { LEVELS } from '../js/data/story.js';
import { j } from '../js/engine/josa.js';

const N = Number(process.env.CASES || 40);
const sets = ['easy', 'mid', 'hard'].map(lv => [lv, Array.from({ length: N }, (_, i) => generate(`f-t${i}-${lv}`))]);

test('조사', () => {
  assert.equal(j('나래', '은'), '나래는'); assert.equal(j('한결', '과'), '한결과');
  assert.equal(j('거실', '으로'), '거실로'); assert.equal(j('정원', '으로'), '정원으로');
});
test('평면도: 방이 겹치지 않고 빈틈이 없으며 문은 맞닿은 벽에 있다', () => {
  for (const [key, pl] of Object.entries(PLACES)) {
    let area = 0;
    pl.rooms.forEach(({ rect: [x, y, w, h] }, i) => {
      area += w * h;
      pl.rooms.slice(i + 1).forEach(({ rect: [a, b, c, d] }) => assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y, key));
    });
    assert.equal(area, 96, key);
    for (const [a, b] of pl.doors) {
      const [x, y, w, h] = pl.rooms[a].rect, [X, Y, W, H] = pl.rooms[b].rect;
      const ox = Math.min(x + w, X + W) - Math.max(x, X), oy = Math.min(y + h, Y + H) - Math.max(y, Y);
      assert.ok((ox === 0 && oy >= 1) || (oy === 0 && ox >= 1), `${key} ${a}-${b}`);
    }
  }
});
test('같은 이름이면 같은 사건', () => assert.deepEqual(generate('d-2026-12-29-mid'), generate('d-2026-12-29-mid')));
const GOLDEN = [[1, '3c42725d59250a1e'], [1, 'ee1b165f682f05f3'], [2, 'a54efa340ac36fa2']];
// 생성 방식을 고치면서 gen을 올리지 않으면 이미 나간 사건이 몰래 바뀐다.
test('판을 올리지 않은 난이도의 사건은 그대로다', () => {
  const sum = lv => createHash('sha256').update(JSON.stringify(Array.from({ length: 20 }, (_, i) => generate(`f-g${i}-${lv}`)))).digest('hex').slice(0, 16);
  assert.deepEqual(['easy', 'mid', 'hard'].map(lv => [LEVELS[lv].gen, sum(lv)]), GOLDEN);
});
for (const [lv, list] of sets) {
  test(`${lv}: 단서가 참이고 추론만으로 풀린다`, () => {
    let steps = 0, clues = 0;
    for (const pz of list) {
      const reach = reachMasks(PLACES[pz.place]);
      assert.ok(pz.clues.every(c => holds(c, pz.sol)), pz.id);
      pz.sol.forEach(path => path.forEach((r, t) => t && assert.ok(reach[path[t - 1]] >> r & 1)));
      assert.deepEqual(pz.sol.flatMap((s, p) => s[pz.scene.t] === pz.scene.r ? [p] : []), [pz.culprit]);
      const m = measure(pz);
      assert.ok(m.done, pz.id);
      steps += m.steps; clues += pz.clues.length;
      for (const s of [introText(pz), endingText(pz), ...pz.clues.map(c => clueText(pz, c))]) assert.ok(s && !/undefined|NaN|[{}]/.test(s), s);
      // 힌트의 모든 걸음이 정답을 지우지 않고 설명도 온전하다
      let D = closeMoves(fullDomains(pz.sol.length, pz.sol[0].length, reach.length), reach);
      for (let st; (st = nextStep(D, pz.clues, reach));) {
        const { why, result } = stepText(pz, st);
        assert.ok(result.length && !/undefined|null/.test(why + result), why);
        D = applyStep(copy(D), st, reach);
        D.forEach((row, p) => row.forEach((mask, t) => assert.ok(mask >> pz.sol[p][t] & 1)));
      }
      D.forEach((row, p) => row.forEach((mask, t) => assert.ok(single(mask) && roomOf(mask) === pz.sol[p][t])));
    }
    if (lv === 'hard') assert.ok(clues / list.length < 20, '미궁의 평균 단서는 20개보다 적어야 한다');
    console.log(`${lv}: 평균 단서 ${(clues / list.length).toFixed(1)}개, 추론 ${(steps / list.length).toFixed(1)}걸음`);
  });
}
test('독립적인 전수 탐색으로도 답이 하나뿐이다(산책)', () => {
  for (const pz of sets[0][1]) assert.equal(countSolutions(pz.sol.length, pz.sol[0].length, pz.clues, reachMasks(PLACES[pz.place])), 1, pz.id);
});
