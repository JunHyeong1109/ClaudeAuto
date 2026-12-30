import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { generate } from '../js/engine/generator.js';
import * as G from '../js/game.js';

const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const S = await import('../js/store.js');

test('힌트를 끝까지 적용하면 동선이 완성되고, 힌트를 쓰면 별은 2개', () => {
  const cs = S.openCase(generate('f-game1-mid'));
  for (let i = 0; i < 200; i++) { const h = G.hint(cs); if (h.done) break; assert.ok(h.step); cs.hints++; G.applyHint(cs, h.step); }
  assert.ok(G.correct(cs));
  assert.ok(G.accuse(cs, cs.puzzle.culprit, 1000));
  assert.equal(cs.stars, 2);
});
test('틀린 표시는 힌트가 알려 주고, 틀린 지목은 별을 줄인다', () => {
  const cs = S.openCase(generate('f-game2-easy'));
  const r = cs.puzzle.sol[1][2];
  G.exclude(cs, 1, 2, r);
  assert.deepEqual(G.hint(cs).wrong, [1, 2]);
  G.exclude(cs, 1, 2, r);
  assert.equal(G.mistakes(cs).length, 0);
  assert.equal(G.accuse(cs, (cs.puzzle.culprit + 1) % 3, 1), false);
  assert.equal(cs.solvedAt, 0);
  cs.puzzle.sol.forEach((s, p) => s.forEach((x, t) => G.place(cs, p, t, x)));
  G.accuse(cs, cs.puzzle.culprit, 5);
  assert.equal(cs.stars, 2);
});
test('저장하고 다시 읽으면 그대로다', () => {
  S.save();
  const before = JSON.stringify(S.data);
  S.data.cases = {};
  S.load();
  assert.equal(JSON.stringify(S.data), before);
});
test('내보내기와 가져오기: 합치되 더 좋은 기록을 지우지 않는다', () => {
  const text = S.exportText();
  S.data.cases['f-game2-easy'].stars = 3;
  assert.equal(S.importText(text), 0);
  assert.equal(S.data.cases['f-game2-easy'].stars, 3);
  assert.equal(S.importText('엉뚱한 글'), -1);
  assert.equal(S.importText('{"schema":99}'), -1);
});
test('망가진 자료는 걸러내고 원본을 보관한다', () => {
  const bad = JSON.parse(S.exportText());
  bad.cases['f-game1-mid'].puzzle.clues[0].k = '<img>';
  bad.cases['f-game2-easy'].marks = 'x';
  const n = S.normalize(bad);
  assert.ok(!n.cases['f-game1-mid'] && n.cases['f-game2-easy']);
  mem[S.KEY] = '{깨짐'; S.load();
  assert.equal(mem[`${S.KEY}:backup`], '{깨짐');
});
test('연속 기록은 그날 푼 오늘의 사건만 센다', () => {
  const at = (y, m, d) => new Date(y, m - 1, d, 20).getTime();
  const cases = {
    'd-2026-12-28-easy': { solvedAt: at(2026, 12, 28) }, 'd-2026-12-27-mid': { solvedAt: at(2026, 12, 27) },
    'd-2026-12-26-mid': { solvedAt: at(2026, 12, 28) }, 'f-a-mid': { solvedAt: at(2026, 12, 29) },
  };
  assert.equal(S.streak(cases, new Date(2026, 11, 29)), 2);
  assert.equal(S.streak(cases, new Date(2026, 11, 31)), 0);
});
test('0.2.0에서 하던 미궁은 새 생성 방식 뒤에도 문제와 표시가 그대로다', () => {
  const old = JSON.parse(readFileSync(new URL('./fixtures/hard-gen1.json', import.meta.url)));
  assert.notDeepEqual(generate(old.id).clues, old.clues);
  const marks = old.sol.map(s => s.map(() => ({ v: -1, x: 0 })));
  marks[0][1].v = old.sol[0][1];
  mem[S.KEY] = JSON.stringify({ schema: 1, cases: { [old.id]: { puzzle: old, marks, struck: [2], hints: 1, misses: 0, startedAt: 5, solvedAt: 0, stars: 0 } }, last: old.id, seenGuide: false });
  S.load();
  const c = S.data.cases[old.id];
  assert.deepEqual(c.puzzle, old);
  assert.deepEqual(c.marks, marks);
  assert.deepEqual([c.struck, c.hints, S.data.last], [[2], 1, old.id]);
});
test('빈칸 보기 설정은 저장되고, 설정이 없던 옛 기록은 작은 평면도로 읽는다', () => {
  assert.equal(S.normalize({ schema: 1, cases: {} }).cells, 'map');
  assert.equal(S.normalize({ schema: 1, cases: {}, cells: '<b>' }).cells, 'map');
  S.data.cells = 'count'; S.save(); S.load();
  assert.equal(S.data.cells, 'count');
});
