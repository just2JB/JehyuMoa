/* =========================================================
   제휴모아 설정 템플릿
   1. 이 파일을 복사해서 같은 폴더에 config.js 로 저장하세요.
   2. config.js 에 실제 값을 넣으세요. (config.js 는 .gitignore 에 있어서 깃에 올라가지 않아요)
   3. 값이 비어 있으면 앱은 기본값으로 동작해요.

   주의: 이 앱은 빌드 없이 브라우저에서 바로 실행되므로, 여기 넣은 값은
   사이트를 여는 사람의 브라우저에서 볼 수 있어요. 지도 JavaScript 키처럼
   '도메인 제한'으로 보호되는 공개용 키만 넣고, 비밀 키(REST·Admin 키 등)는 넣지 마세요.
   ========================================================= */
window.JEHYUMOA_CONFIG = {
  // 카카오맵 JavaScript 키 (https://developers.kakao.com → 내 애플리케이션 → 앱 키 → JavaScript 키)
  // 이 키를 쓰는 주소(예: http://127.0.0.1:5500)를 카카오 앱의 JavaScript SDK 도메인에 등록해야 지도가 떠요.
  // 비어 있거나 SDK를 못 불러오면 키가 필요 없는 OpenStreetMap 지도를 써요.
  // 배포(Vercel)에서는 이 파일 대신 Vercel 환경변수 KAKAO_MAP_JS_KEY를 써요.
  KAKAO_MAP_JS_KEY: "",

  // 제휴 데이터 파일 위치 (실제 데이터를 다른 곳에 두면 바꿔요)
  DATA_URL: "data/stores.json",
};
