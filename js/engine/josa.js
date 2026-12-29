// 받침에 맞는 조사 붙이기. 예: j('나래', '은') -> '나래는'
const PAIRS = { 은: ['은', '는'], 이: ['이', '가'], 을: ['을', '를'], 과: ['과', '와'], 으로: ['으로', '로'] };
export function j(word, josa) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const final = code >= 0 && code < 11172 ? code % 28 : 0;
  const closed = josa === '으로' ? final !== 0 && final !== 8 : final !== 0;
  return word + PAIRS[josa][closed ? 0 : 1];
}
