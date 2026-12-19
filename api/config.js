/* Vercel 배포용 설정 파일
   config.js는 깃에 올라가지 않아서 배포에는 없어요. vercel.json이 /config.js 요청을 여기로 보내고,
   Vercel 환경변수 값으로 로컬 config.js와 같은 내용을 만들어 줘요.
   브라우저에 그대로 보이는 값이므로 공개용 키(Web 서비스 URL 제한이 걸린 네이버 지도 Client ID)만 넣어요. */
module.exports = (req, res) => {
  const config = {};
  if (process.env.NAVER_MAP_CLIENT_ID) config.NAVER_MAP_CLIENT_ID = process.env.NAVER_MAP_CLIENT_ID.trim();
  if (process.env.DATA_URL) config.DATA_URL = process.env.DATA_URL.trim();
  if (process.env.REPORT_URL) config.REPORT_URL = process.env.REPORT_URL.trim();
  // 개인정보 처리방침의 운영팀(개인정보 보호책임자) 연락처 (공개해도 되는 주소만 · 없으면 앱의 제보하기로 안내해요)
  if (process.env.CONTACT_EMAIL) config.CONTACT_EMAIL = process.env.CONTACT_EMAIL.trim();
  // 공개 배포에는 연락처가 있어야 해요 (개인정보 보호법 · 권리 행사 요청에 답하려면). 없으면 함수 로그에 알려요
  else console.warn("[config] CONTACT_EMAIL이 없어요. 공개 배포에서는 개인정보 보호책임자 연락 이메일을 꼭 넣어 주세요 (README 설정 파일)");

  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  // config.js는 JSX 변환보다 먼저 받아야 하는 파일이라 기다리지 않게: Vercel CDN이 5분 동안 저장본을 주고,
  // 그 뒤에도 저장본을 바로 주면서 뒤에서 새로 만들어요 (환경변수를 바꾸면 다시 배포해야 해서 저장본도 새로 시작해요)
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400");
  res.end(`window.JEHYUMOA_CONFIG = ${JSON.stringify(config)};\n`);
};
