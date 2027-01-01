import { j } from './josa.js';
import { PLACES } from '../data/places.js';
import { PEOPLE, ITEMS, hour } from '../data/story.js';
import { CHAPTERS } from '../data/chapters.js';
import { single, roomOf } from './solver.js';

// 이야기 사건은 범인의 말을 따로 적어 두었다.
const QUOTES = new Map(CHAPTERS.flatMap(ch => ch.cases.map(s => [s.id, s.quote])));

export const personName = (pz, p) => PEOPLE[pz.cast[p]].name;
export const roomName = (pz, r) => PLACES[pz.place].rooms[r].name;

export function clueText(pz, c) {
  const P = () => personName(pz, c.p), Q = () => personName(pz, c.q), R = () => roomName(pz, c.r);
  const T = c.t === undefined ? '' : hour(c.t);
  switch (c.k) {
    case 'at': return `${T}에 ${j(P(), '은')} ${R()}에 있었다.`;
    case 'went': return `${T}와 ${hour(c.t + 1)} 사이, ${P()}의 발자국이 ${R()}에서 ${j(roomName(pz, c.s), '으로')} 이어졌다.`;
    case 'not': return `${T}에 ${j(P(), '은')} ${R()}에 없었다.`;
    case 'meet': return `${T}에 ${j(P(), '과')} ${j(Q(), '은')} 같은 방에 있었다.`;
    case 'apart': return `${T}에 ${j(P(), '과')} ${j(Q(), '은')} 서로 다른 방에 있었다.`;
    case 'stay': return `${j(P(), '은')} ${T}와 ${hour(c.t + 1)}에 같은 방에 있었다.`;
    case 'move': return `${j(P(), '은')} ${T}와 ${hour(c.t + 1)}에 서로 다른 방에 있었다.`;
    case 'alone': return `${T}에 ${j(P(), '은')} 방에 혼자 있었다.`;
    case 'count': return c.n === 0 ? `${T}에 ${j(R(), '은')} 비어 있었다.` : `${T}에 ${R()}에는 ${c.n === 1 ? '딱 한 명만' : `모두 ${c.n}명이`} 있었다.`;
    case 'visits': return c.n === 0 ? `${j(P(), '은')} 어느 시각에도 ${R()}에 없었다.` : `${j(P(), '이')} ${R()}에 있었던 시각은 모두 ${c.n}번이다.`;
  }
  return '';
}

// 힌트 한 걸음을 말로 풀어 쓴다.
export function stepText(pz, step) {
  const { clue: c, changes, before: D } = step;
  const name = p => personName(pz, p);
  const sure = (p, t) => single(D[p][t]) ? roomName(pz, roomOf(D[p][t])) : null;
  let why = '';
  if (c.k === 'at' || c.k === 'went') why = '단서가 자리를 그대로 알려 줍니다.';
  if (c.k === 'not') why = '단서가 이 방을 바로 지워 줍니다.';
  if (c.k === 'meet') why = '두 사람이 함께 있을 수 있는 방만 남깁니다.';
  if (c.k === 'stay') why = '두 시각에 모두 있을 수 있는 방만 남깁니다.';
  if (c.k === 'apart') { const [a, b] = sure(c.p, c.t) ? [c.p, c.q] : [c.q, c.p]; why = `${j(name(a), '이')} ${sure(a, c.t)}에 있었으니 ${j(name(b), '은')} 그 방일 수 없습니다.`; }
  if (c.k === 'move') { const t = sure(c.p, c.t) ? c.t : c.t + 1; why = `${hour(t)}에 ${sure(c.p, t)}에 있었으니 이웃한 시각에는 그 방이 아닙니다.`; }
  if (c.k === 'alone') why = sure(c.p, c.t) ? `${j(name(c.p), '이')} 있던 ${sure(c.p, c.t)}에서 나머지 사람을 지웁니다.` : `다른 사람이 있던 것이 확실한 방은 ${name(c.p)}의 자리가 아닙니다.`;
  if (c.k === 'count' || c.k === 'visits') {
    const filled = changes.some(([, , m]) => m === 1 << c.r);
    const what = c.k === 'count' ? '사람' : '시각';
    why = c.n === 0 ? '해당하는 칸에서 이 방을 모두 지웁니다.'
      : filled ? `가능한 ${what}이 이제 꼭 ${c.n}${c.k === 'count' ? '명' : '번'}뿐이라 모두 이 방으로 정해집니다.`
        : `이미 ${c.n}${c.k === 'count' ? '명' : '번'}이 채워져 나머지는 이 방일 수 없습니다.`;
  }
  const result = changes.map(([p, t, m]) => {
    if (single(m)) return `${hour(t)} ${name(p)}: ${roomName(pz, roomOf(m))}`;
    const gone = pzRooms(pz).filter(r => (D[p][t] & ~m) >> r & 1).map(r => roomName(pz, r));
    return `${hour(t)} ${name(p)}: ${gone.join(', ')} 제외`;
  });
  return { why, result };
}
const pzRooms = pz => [...PLACES[pz.place].rooms.keys()];

// 잠기는 문을 부르는 말. 늘 '문'으로 끝난다.
export const lockDoor = pz => { const [a, b] = PLACES[pz.place].doors[pz.lock.d]; return `${j(roomName(pz, a), '과')} ${roomName(pz, b)} 사이의 문`; };
export const caseTitle = pz => `사라진 ${ITEMS[pz.item]}`;
export function introText(pz) {
  const item = ITEMS[pz.item], { r, t } = pz.scene;
  const shut = pz.lock ? ` 이날은 ${hour(pz.lock.t)}에 ${lockDoor(pz)}이 잠겼습니다.` : '';
  return `${PLACES[pz.place].name}에서 ${j(item, '이')} 사라졌습니다. ${hour(t)}, ${roomName(pz, r)}에 혼자 있던 사람이 가져갔습니다.${shut} 그 사람은 누구일까요?`;
}
export function endingText(pz) {
  if (QUOTES.has(pz.id)) return QUOTES.get(pz.id);
  const who = PEOPLE[pz.cast[pz.culprit]], item = ITEMS[pz.item];
  return who.motive.replace('{을}', j(item, '을')).replace('{에서}', `${item}에서`).replace('{에}', `${item}에`);
}
