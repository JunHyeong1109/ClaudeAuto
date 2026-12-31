// 마을 이야기의 진행. 따로 저장하지 않고 푼 사건에서 계산한다.
import { CHAPTERS } from './data/chapters.js';
import { CHAPTER_CASES } from './data/chapter-cases.js';
import { PEOPLE } from './data/story.js';

const ALL = CHAPTERS.flatMap(ch => ch.cases.map((s, i) => ({ ...s, chapter: ch, i })));
const BY_ID = new Map(ALL.map(s => [s.id, s]));
export const storyOf = id => BY_ID.get(id) ?? null;
export const storyPuzzle = id => CHAPTER_CASES[id];

const done = (cases, id) => !!cases[id]?.solvedAt;
// 앞 이야기를 풀면 열린다. 이미 시작한 사건은 언제나 열 수 있다(다른 기기의 기록을 합친 경우).
export function unlocked(cases, id) {
  const k = ALL.findIndex(s => s.id === id);
  return k === 0 || (k > 0 && (!!cases[id] || done(cases, ALL[k - 1].id)));
}
export const nextStory = cases => ALL.find(s => !done(cases, s.id)) ?? null;
export const chapterDone = (cases, ch) => ch.cases.every(s => done(cases, s.id));

// 인물 수첩: 연습을 뺀 모든 푼 사건에서 만난 횟수를 세고, 이야기에서 알게 된 것을 모은다.
export function notebook(solved) {
  const book = PEOPLE.map(() => ({ met: 0, took: [], facts: [] }));
  for (const [, c] of solved) {
    c.puzzle.cast.forEach(i => book[i].met++);
    book[c.puzzle.cast[c.puzzle.culprit]].took.push(c.puzzle);
  }
  const ids = new Set(solved.map(([id]) => id));
  for (const s of ALL) if (ids.has(s.id)) for (const [i, text] of s.facts) book[i].facts.push({ text, when: s.when });
  return book;
}
