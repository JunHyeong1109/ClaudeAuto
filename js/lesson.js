// 연습 사건의 안내. 진행 상황은 따로 저장하지 않고 표시에서 알아낸다.
import { LESSON } from './data/tutorial.js';
import { reachable, mistakes } from './game.js';

// 지금 할 일: { wrong:[p,t] } 또는 { step, index, todo:'cell'|'mode'|'room' } 또는 { done:true }
export function lesson(cs, ui) {
  const wrong = mistakes(cs);
  if (wrong.length) return { wrong: wrong[0] };
  const D = reachable(cs);
  const index = LESSON.findIndex(s => s.out ? D[s.p][s.t] >> s.r & 1 : D[s.p][s.t] !== 1 << s.r);
  if (index < 0) return { done: true };
  const step = LESSON[index];
  const todo = ui.p !== step.p || ui.t !== step.t ? 'cell' : (ui.mode === 'out') !== !!step.out ? 'mode' : 'room';
  return { step, index, todo };
}
