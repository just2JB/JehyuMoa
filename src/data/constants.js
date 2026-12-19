/* 고정 값
   단과대 · 업종 · 정렬 · 거리 기준 · 기본 조건 */

const COLLEGES = [
  "공학대학",
  "소프트웨어융합대학",
  "첨단융합대학",
  "약학대학",
  "글로벌문화통상대학",
  "커뮤니케이션&컬처대학",
  "경상대학",
  "디자인대학",
  "예체능대학",
  "LIONS칼리지",
];

const CATEGORIES = ["전체", "식당", "술집", "카페", "기타"];


const INITIAL_FAVORITES = ["isaac", "ilmi", "rock", "manchwi"];

const SORTS = {
  distance: { label: "거리순", desc: (base) => `${BASES[base].label}에서 가까운 순` },
  popular: { label: "인기순", desc: () => "최근 30일 즐겨찾기가 많은 순" },
  name: { label: "가나다순", desc: () => "가게 이름 ㄱ → ㅎ 순" },
};

/* 정문: 한대정문사거리 쪽 ERICA 정문. 구글 지도 장소 '한양대학교 ERICA 캠퍼스 정문'(플러스 코드 8Q988R2Q+23M)의 좌표예요.
   후문은 아직 OSM 캠퍼스 경계를 보고 잡은 근사값이에요. 실제 데이터 준비(#7)에서 현장 좌표로 바꿔요. */
const BASES = {
  gate: { label: "ERICA 정문", desc: "학교 정문에서 잰 거리 · 기본", lat: 37.30009, lng: 126.83767 },
  back: { label: "ERICA 후문", desc: "후문 쪽 가게가 먼저 보여요", lat: 37.2935, lng: 126.8285 },
  me: { label: "지금 내 위치", desc: "위치 권한을 허용하면 쓸 수 있어요" },
};

const DEFAULT_COND = { myCollege: "공학대학", people: 2, sameCollege: true, mix: { 공학대학: 2 } };

/* 지도에 늘 보이는 주요 위치 (#51). 역 좌표는 위키백과 역 정보(한대앞역 · 중앙역)의 좌표예요. */
const LANDMARKS = [
  { id: "gate", label: "ERICA 정문", lat: BASES.gate.lat, lng: BASES.gate.lng, kind: "gate" },
  { id: "handae", label: "한대앞역", lat: 37.309772, lng: 126.853581, kind: "station" },
  { id: "jungang", label: "중앙역", lat: 37.315958, lng: 126.838642, kind: "station" },
];

/** 주요 위치를 지도 표시(setMarkers) 형식으로 */
function landmarkMarkers() {
  return LANDMARKS.map((p) => ({
    key: p.id,
    lat: p.lat,
    lng: p.lng,
    anchor: "point",
    title: p.label,
    html: `<span class="map-gate${p.kind === "station" ? " is-station" : ""}"><img src="images/map/dot.svg" width="8" height="8" alt="" />${p.label}</span>`,
  }));
}
