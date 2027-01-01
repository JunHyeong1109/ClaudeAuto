// 저장되었거나 붙여 넣은 사건 자료를 믿기 전에 검사한다.
import { PLACES, reachOf } from '../data/places.js';
import { PEOPLE, ITEMS, LEVELS } from '../data/story.js';
import { holds, fullDomains, propagate, solved } from './solver.js';

const inRange = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const FIELDS = {
  at: 'ptr', not: 'ptr', went: 'pTrs', meet: 'pqt', apart: 'pqt', stay: 'pT', move: 'pT', alone: 'pt', count: 'rtn', visits: 'prn',
};
export function validPuzzle(z) {
  if (!z || typeof z !== 'object' || !Object.hasOwn(LEVELS, z.lv) || !Object.hasOwn(PLACES, z.place)) return false;
  const R = PLACES[z.place].rooms.length;
  if (!Array.isArray(z.sol) || !Array.isArray(z.cast) || !Array.isArray(z.clues) || z.clues.length > 80) return false;
  const P = z.sol.length, T = z.sol[0]?.length;
  if (P < 2 || P > 8 || !(T >= 2 && T <= 6) || z.cast.length !== P || new Set(z.cast).size !== P) return false;
  if (!z.cast.every(i => inRange(i, PEOPLE.length)) || !inRange(z.item, ITEMS.length)) return false;
  if (!z.sol.every(s => Array.isArray(s) && s.length === T && s.every(r => inRange(r, R)))) return false;
  if (!inRange(z.culprit, P) || !inRange(z.scene?.r, R) || !inRange(z.scene?.t, T)) return false;
  if (z.lock !== undefined && !(inRange(z.lock?.d, PLACES[z.place].doors.length) && inRange(z.lock.t, T - 1) && z.lock.t > 0)) return false;
  const limit = { p: P, q: P, t: T, T: T - 1, r: R, s: R, n: Math.max(P, T) + 1 };
  const ok = z.clues.every(c => c && Object.hasOwn(FIELDS, c.k)
    && [...FIELDS[c.k]].every(f => inRange(c[f === 'T' ? 't' : f], limit[f])) && holds(c, z.sol));
  if (!ok) return false;
  const D = propagate(fullDomains(P, T, R), z.clues, reachOf(z));
  return solved(D) && D.every((row, p) => row.every((m, t) => m === 1 << z.sol[p][t]));
}
