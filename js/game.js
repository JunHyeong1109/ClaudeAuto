// 진행 중인 사건 하나의 상태와 행동. 화면과 무관한 규칙만 둔다.
import { PLACES, reachMasks } from './data/places.js';
import { closeMoves, single, roomOf, nextStep } from './engine/solver.js';

export function domains(cs) {
  const R = PLACES[cs.puzzle.place].rooms.length, full = (1 << R) - 1;
  return cs.marks.map(row => row.map(m => m.v >= 0 ? 1 << m.v : full & ~m.x));
}
// 내 표시에 이동 규칙까지 적용한 가능성
export const reachable = cs => closeMoves(domains(cs), reachMasks(PLACES[cs.puzzle.place]));
export const complete = cs => reachable(cs).every(row => row.every(single));

// 정답과 어긋난 표시가 있는 칸들
export function mistakes(cs) {
  const out = [];
  domains(cs).forEach((row, p) => row.forEach((m, t) => { if (!(m >> cs.puzzle.sol[p][t] & 1)) out.push([p, t]); }));
  return out;
}
export const correct = cs => complete(cs) && !mistakes(cs).length;

export function place(cs, p, t, r) { const m = cs.marks[p][t]; m.v = m.v === r ? -1 : r; if (m.v >= 0) m.x &= ~(1 << r); }
export function exclude(cs, p, t, r) { const m = cs.marks[p][t]; if (m.v === r) m.v = -1; m.x ^= 1 << r; }

export function hint(cs) {
  const wrong = mistakes(cs);
  if (wrong.length) return { wrong: wrong[0] };
  const step = nextStep(domains(cs), cs.puzzle.clues, reachMasks(PLACES[cs.puzzle.place]));
  return step ? { step } : { done: true };
}
export function applyHint(cs, step) {
  for (const [p, t, m] of step.changes) {
    const mark = cs.marks[p][t], R = PLACES[cs.puzzle.place].rooms.length;
    if (single(m)) mark.v = roomOf(m);
    else mark.x |= ((1 << R) - 1) & ~m;
  }
}
// 별: 범인을 맞히면 1, 첫 지목이면 +1, 힌트 없이 동선까지 완성했으면 +1
export function accuse(cs, p, now) {
  if (cs.solvedAt) return true;
  if (p !== cs.puzzle.culprit) { cs.misses++; return false; }
  cs.stars = 1 + (cs.misses === 0) + (cs.hints === 0 && correct(cs));
  cs.solvedAt = now;
  return true;
}
