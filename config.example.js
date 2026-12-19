/* =========================================================
   제휴모아 설정 템플릿
   1. 이 파일을 복사해서 같은 폴더에 config.js 로 저장하세요.
   2. config.js 에 실제 값을 넣으세요. (config.js 는 .gitignore 에 있어서 깃에 올라가지 않아요)
   3. 값이 비어 있으면 앱은 기본값으로 동작해요.

   주의: 이 앱은 빌드 없이 브라우저에서 바로 실행되므로, 여기 넣은 값은
   사이트를 여는 사람의 브라우저에서 볼 수 있어요. 지도 Client ID처럼
   '도메인(Web 서비스 URL) 제한'으로 보호되는 공개용 키만 넣고, 비밀 키(Client Secret 등)는 넣지 마세요.
   ========================================================= */
window.JEHYUMOA_CONFIG = {
  // 네이버 지도 Client ID (네이버 클라우드 콘솔 → Maps → Application → 인증 정보의 Client ID)
  // 이 키를 쓰는 주소(예: http://127.0.0.1:5500)를 Application의 Web 서비스 URL에 등록해야 지도가 떠요.
  // 비어 있거나 인증에 실패하면 키가 필요 없는 OpenStreetMap 지도를 써요.
  // 배포(Vercel)에서는 이 파일 대신 Vercel 환경변수 NAVER_MAP_CLIENT_ID를 써요.
  NAVER_MAP_CLIENT_ID: "",

  // 제휴 데이터 파일 위치 (실제 데이터를 다른 곳에 두면 바꿔요)
  // 바꾸면 index.html의 <link rel="preload" href="data/stores.json"> 줄도 같은 주소로 고치거나 지워 주세요 (안 쓰는 파일을 한 번 더 받아요)
  DATA_URL: "data/stores.json",

  // 제보를 받을 주소 (POST JSON). 기본은 Vercel 함수 /api/report (GitHub 이슈로 만들어요 · README 참고)
  // 로컬 Live Server에는 이 함수가 없어서, 제보는 기기에 보관됐다가 배포 주소에서 앱을 열 때 다시 보내져요.
  REPORT_URL: "/api/report",

  // 개인정보 처리방침(#/privacy)에 보여 줄 운영팀(개인정보 보호책임자) 연락 이메일 (사이트에 그대로 공개돼요)
  // 공개 배포에서는 꼭 넣어 주세요: 개인정보 보호법상 연락처가 있어야 하고, 권리 행사 요청에 답할 수 있어야 해요.
  // 비어 있으면 처리방침은 앱의 '제휴 정보 제보하기'로 연락하라고 안내해요 (답받을 이메일을 적게 해요).
  // 배포(Vercel)에서는 이 파일 대신 Vercel 환경변수 CONTACT_EMAIL을 써요.
  CONTACT_EMAIL: "",
};
