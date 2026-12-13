/* Vercel 배포용 설정 파일
   config.js는 깃에 올라가지 않아서 배포에는 없어요. vercel.json이 /config.js 요청을 여기로 보내고,
   Vercel 환경변수 값으로 로컬 config.js와 같은 내용을 만들어 줘요.
   브라우저에 그대로 보이는 값이므로 공개용 키(Web 서비스 URL 제한이 걸린 네이버 지도 Client ID)만 넣어요. */
module.exports = (req, res) => {
  const config = {};
  if (process.env.NAVER_MAP_CLIENT_ID) config.NAVER_MAP_CLIENT_ID = process.env.NAVER_MAP_CLIENT_ID.trim();
  if (process.env.DATA_URL) config.DATA_URL = process.env.DATA_URL.trim();
  if (process.env.REPORT_URL) config.REPORT_URL = process.env.REPORT_URL.trim();

  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300");
  res.end(`window.JEHYUMOA_CONFIG = ${JSON.stringify(config)};\n`);
};
