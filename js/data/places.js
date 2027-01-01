// 장소 평면도. rect는 [x, y, 너비, 높이], 한 칸은 화면에서 30px.
// 방 순서와 key는 저장된 사건이 참조하므로 바꾸거나 지우지 말고 새 장소를 추가한다.
const room = (name, glyph, x, y, w, h) => ({ name, glyph, rect: [x, y, w, h] });

export const PLACES = {
  teahouse: {
    name: '골목 찻집', rooms: [
      room('홀', 'table', 0, 0, 7, 4.5), room('주방', 'stove', 7, 0, 5, 4), room('창고', 'crate', 7, 4, 5, 4),
      room('온실', 'plant', 0, 4.5, 4, 3.5), room('서재', 'books', 4, 4.5, 3, 3.5)],
    doors: [[0, 1], [0, 3], [0, 4], [1, 2], [2, 4]],
  },
  postoffice: {
    name: '언덕 우체국', rooms: [
      room('접수대', 'counter', 0, 0, 5, 4), room('분류실', 'books', 5, 0, 7, 4), room('휴게실', 'sofa', 0, 4, 4, 4),
      room('소포실', 'crate', 4, 4, 4, 4), room('뒷마당', 'plant', 8, 4, 4, 4)],
    doors: [[0, 1], [0, 2], [2, 3], [1, 3], [3, 4]],
  },
  inn: {
    name: '물안개 여관', rooms: [
      room('현관', 'counter', 0, 0, 3, 4), room('식당', 'table', 3, 0, 5, 4), room('부엌', 'stove', 8, 0, 4, 3.5),
      room('객실', 'bed', 0, 4, 5, 4), room('거실', 'sofa', 5, 4, 3, 4), room('정원', 'plant', 8, 3.5, 4, 4.5)],
    doors: [[0, 1], [0, 3], [1, 2], [1, 4], [4, 5], [2, 5]],
  },
  library: {
    name: '강변 도서관', rooms: [
      room('입구', 'counter', 0, 0, 3, 5), room('서고', 'books', 3, 0, 9, 2.5), room('열람실', 'table', 3, 2.5, 6, 3),
      room('필사실', 'desk', 9, 2.5, 3, 3), room('사무실', 'desk', 0, 5, 3, 3), room('전시실', 'frame', 3, 5.5, 9, 2.5)],
    doors: [[0, 2], [0, 4], [1, 2], [1, 3], [2, 5], [3, 5], [4, 5]],
  },
  theater: {
    name: '달빛 극장', rooms: [
      room('로비', 'sofa', 0, 0, 4, 5), room('객석', 'seats', 4, 0, 5, 5), room('무대', 'stage', 9, 0, 3, 5),
      room('매표소', 'counter', 0, 5, 3, 3), room('복도', 'frame', 3, 5, 4, 3), room('분장실', 'mirror', 7, 5, 2.5, 3),
      room('소품실', 'crate', 9.5, 5, 2.5, 3)],
    doors: [[0, 1], [1, 2], [0, 3], [0, 4], [4, 5], [5, 6], [2, 6]],
  },
  lighthouse: {
    name: '바위섬 등대', rooms: [
      room('선착장', 'boat', 0, 0, 3, 4), room('기계실', 'gear', 3, 0, 3.5, 3), room('등탑', 'lamp', 6.5, 0, 5.5, 3),
      room('창고', 'crate', 0, 4, 3, 4), room('부엌', 'stove', 3, 3, 4, 5), room('침실', 'bed', 7, 3, 5, 2.5),
      room('기록실', 'books', 7, 5.5, 5, 2.5)],
    doors: [[0, 1], [0, 3], [3, 4], [1, 4], [1, 2], [2, 5], [4, 6], [5, 6]],
  },
};

// 한 사건의 시각별 이동표. lock { d: 문 순번, t: 잠기는 시각 }이 있으면 그 시각을 지나서는 그 문으로 다닐 수 없다.
export function reachTable(place, times, lock) {
  const open = reachMasks(place);
  const shut = lock && reachMasks({ ...place, doors: place.doors.filter((_, i) => i !== lock.d) });
  return Array.from({ length: times - 1 }, (_, t) => lock && t >= lock.t ? shut : open);
}
export const reachOf = pz => reachTable(PLACES[pz.place], pz.sol[0].length, pz.lock);

// 방마다 머물거나 한 번에 갈 수 있는 방의 비트 묶음.
export function reachMasks(place) {
  const m = place.rooms.map((_, i) => 1 << i);
  for (const [a, b] of place.doors) { m[a] |= 1 << b; m[b] |= 1 << a; }
  return m;
}
