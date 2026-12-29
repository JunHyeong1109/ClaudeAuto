// 단서 거르기. 뜻을 풀어 주지는 않고, 고른 사람이나 시각이 걸린 단서만 가려낸다.
const PAIR = new Set(['went', 'stay', 'move']); // t와 t+1 두 시각에 걸친 단서
export const FILTERS = ['all', 'cell', 'person', 'time'];

const aboutPerson = (c, p) => c.p === p || c.q === p;
const aboutTime = (c, t) => c.t === t || (PAIR.has(c.k) && c.t + 1 === t);

export function relates(c, by, p, t) {
  switch (by) {
    case 'person': return aboutPerson(c, p);
    case 'time': return aboutTime(c, t);
    // 이 칸에 영향을 줄 수 있는 단서. 혼자 있었다와 인원 단서는 그 시각의 모두에게 걸린다.
    case 'cell': return c.k === 'visits' ? c.p === p
      : aboutTime(c, t) && (c.k === 'count' || c.k === 'alone' || aboutPerson(c, p));
  }
  return true;
}
