import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../js/data/chapters.js';
import { CHAPTER_CASES } from '../js/data/chapter-cases.js';
import { PEOPLE } from '../js/data/story.js';
import { validPuzzle } from '../js/engine/validate.js';
import { build, generate, measure } from '../js/engine/generator.js';
import { endingText } from '../js/engine/text.js';
import { unlocked, nextStory, chapterDone, notebook, storyPuzzle } from '../js/village.js';
import * as G from '../js/game.js';

const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const S = await import('../js/store.js');
const stories = CHAPTERS.flatMap(ch => ch.cases);

test('이야기 사건: 고정된 문제가 조건과 맞고 추론만으로 풀린다', () => {
  assert.deepEqual(Object.keys(CHAPTER_CASES), stories.map(s => s.id));
  for (const s of stories) {
    const z = CHAPTER_CASES[s.id], { spec } = s;
    assert.ok(validPuzzle(z) && measure(z).done, s.id);
    assert.deepEqual([z.id, z.lv, z.place, z.cast, z.item, z.culprit, z.scene.r], [s.id, s.lv, spec.place, spec.cast, spec.item, spec.culprit, spec.room]);
    assert.equal(endingText(z), s.quote);
    // 수첩에는 그 사건에 나온 사람의 이야기만 적는다. 연두처럼 글에만 나오는 일이 없게 한다.
    assert.deepEqual(s.facts.map(f => f[0]).sort(), [...spec.cast].sort(), s.id);
    for (const p of PEOPLE) if ((s.after + s.before).includes(p.name)) assert.ok(stories.slice(0, stories.indexOf(s) + 1).some(x => x.spec.cast.includes(PEOPLE.indexOf(p))), `${s.id} ${p.name}`);
  }
});
test('푸는 동안 보이는 앞 이야기에 범인의 이름이 없다', () => {
  for (const s of stories) {
    const who = PEOPLE[s.spec.cast[s.spec.culprit]].name;
    assert.ok(!s.before.includes(who), s.id);
  }
});
test('조건을 주지 않으면 하던 대로 만든다', () => {
  assert.deepEqual(build('f-w1-mid', 'mid'), generate('f-w1-mid'));
  const z = build('x', 'mid', { place: 'inn', culprit: 2, room: 1 });
  assert.deepEqual([z.place, z.culprit, z.scene.r], ['inn', 2, 1]);
});
test('차례로 열리고, 끝까지 풀면 장이 끝나며, 저장과 옮기기를 견딘다', () => {
  assert.equal(nextStory(S.data.cases).id, stories[0].id);
  stories.forEach((s, i) => {
    assert.ok(unlocked(S.data.cases, s.id));
    if (stories[i + 1]) assert.ok(!unlocked(S.data.cases, stories[i + 1].id));
    const c = S.openCase(storyPuzzle(s.id));
    assert.ok(!stories[i + 1] || !unlocked(S.data.cases, stories[i + 1].id), '열기만 해서는 다음이 열리지 않는다');
    for (let h; (h = G.hint(c)).step;) G.applyHint(c, h.step);
    assert.ok(G.correct(c) && G.accuse(c, c.puzzle.culprit, 1000 + i));
    assert.equal(c.stars, 3);
  });
  S.save(); const text = S.exportText();
  S.data.cases = {}; S.load();
  assert.ok(chapterDone(S.data.cases, CHAPTERS[0]) && nextStory(S.data.cases) === null);
  S.data.cases = {};
  assert.equal(S.importText(text), stories.length);
  assert.equal(S.streak(S.data.cases, new Date(1000)), 0, '이야기는 연속 기록에 넣지 않는다');
  assert.ok(!S.knownId('s-9-9') && !unlocked({}, 's-9-9'));
});
test('인물 수첩: 푼 이야기의 것만 적고, 다른 사건에서 만난 횟수도 센다', () => {
  const free = generate('f-n1-easy'), c = { solvedAt: 1, puzzle: free };
  const book = notebook([['f-n1-easy', c], ['s-1-1', { solvedAt: 1, puzzle: storyPuzzle('s-1-1') }]]);
  assert.equal(book.reduce((n, b) => n + b.met, 0), 6);
  assert.equal(book.reduce((n, b) => n + b.took.length, 0), 2);
  assert.equal(book.reduce((n, b) => n + b.facts.length, 0), stories[0].facts.length);
});
