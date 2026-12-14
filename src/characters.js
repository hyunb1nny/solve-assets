export const characters = {
  solve:['마법사','코발트 로브와 마법 지팡이','#335fea'],
  detective:['탐정','체크 망토와 황동 돋보기','#af602a'],
  artist:['화가','라즈베리 베레모와 팔레트','#cc286e'],
  scholar:['학자','금테 안경과 가죽 책','#466352'],
  dreamer:['잠꾸러기','라벤더 잠옷과 별 쿠션','#9670d1'],
  chef:['파티시에','빨간 스카프와 딸기 컵케이크','#dc4640'],
  gardener:['정원사','밀짚모자와 해바라기 화분','#609642'],
  astronaut:['우주비행사','우주복과 작은 로켓','#ef761f'],
  explorer:['탐험가','사파리 모자와 양피지 지도','#ac833c'],
  musician:['뮤지션','청록색 헤드폰과 마이크','#077479']
}
export const validCharacter=id=>typeof id==='string'&&Object.hasOwn(characters,id)
export const characterKey=uid=>'solve:character:v1:'+encodeURIComponent(uid)
export function packKey(uid,id){
  return 'solve:video:v1:'+encodeURIComponent(uid)+(id==='solve'?'':':'+id)
}
