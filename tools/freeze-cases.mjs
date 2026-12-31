// chapters.js의 조건대로 이야기 사건의 문제를 만들어 js/data/chapter-cases.js에 고정한다.
// 이미 있는 사건은 그대로 두고 없는 것만 만든다. 다시 만들려면 이름을 적는다: node tools/freeze-cases.mjs s-1-3
import { writeFileSync } from 'node:fs';
import { CHAPTERS } from '../js/data/chapters.js';
import { build, measure } from '../js/engine/generator.js';

const file = new URL('../js/data/chapter-cases.js', import.meta.url);
const old = await import(file).then(m => m.CHAPTER_CASES, () => ({}));
// 여러 벌 가운데 단서가 적고, 범인이 늦게 드러나고, 단서 종류가 고른 것을 고른다.
function best(id, lv, spec) {
  let top = null;
  for (let i = 0; i < 60; i++) {
    const z = { ...build(`${id}/${i}`, lv, spec), id };
    const kinds = {};
    for (const c of z.clues) kinds[c.k] = (kinds[c.k] ?? 0) + 1;
    const score = measure(z).reveal * 8 - z.clues.length - Math.max(...Object.values(kinds)) * .5 + Object.keys(kinds).length * .5;
    if (!top || score > top.score) top = { score, z };
  }
  return top.z;
}

const redo = new Set(process.argv.slice(2)), out = {};
for (const { id, lv, spec } of CHAPTERS.flatMap(c => c.cases)) {
  out[id] = !redo.has(id) && old[id] || best(id, lv, spec);
  console.log(id, lv, `단서 ${out[id].clues.length}개, 추론 ${out[id].steps}걸음, 범인이 드러나는 때 ${Math.round(measure(out[id]).reveal * 100)}%`);
}
writeFileSync(file, `// tools/freeze-cases.mjs가 만든 이야기 사건. 손으로 고치지 않는다.
export const CHAPTER_CASES = {
${Object.entries(out).map(([id, z]) => `  '${id}': ${JSON.stringify(z)},`).join('\n')}
};
`);
