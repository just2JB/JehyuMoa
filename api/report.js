/* Vercel 배포용 제보 받기
   앱의 제보 시트가 POST /api/report 로 보내면, 운영진 GitHub 저장소에 '제보' 라벨 이슈로 만들어요.
   필요한 Vercel 환경변수 (비밀 값이라 config.js가 아니라 여기서만 써요)
     REPORT_GITHUB_TOKEN  이슈를 만들 수 있는 GitHub 토큰 (fine-grained · 대상 저장소 Issues: Read and write만)
     REPORT_GITHUB_REPO   이슈를 만들 저장소 "owner/name" (제보 내용이 공개되지 않게 비공개 저장소 권장)
   설정이 없으면 503을 돌려주고, 앱은 제보를 기기에 보관했다가 나중에 다시 보내요. */

const REASONS = {
  ended: "제휴가 끝났어요",
  refused: "혜택을 안 해 줬어요",
  benefit: "혜택 내용이 달라요",
  condition: "조건(인원 · 소속)이 달라요",
  hours: "영업시간이 달라요",
  location: "위치가 달라요",
  closed: "가게가 없어졌어요",
  new: "새 제휴를 알려요",
  wrong: "틀린 정보를 알려요",
  app: "앱이 이상해요",
  etc: "기타",
};

const clean = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, max) : "");

// 메모는 코드 블록에 넣어 @멘션 · 링크 · 마크다운이 동작하지 않게 해요
const block = (text) => "```text\n" + text.replace(/`/g, "ˋ") + "\n```";

module.exports = async (req, res) => {
  const reply = (status, body) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };

  if (req.method !== "POST") return reply(405, { error: "POST만 받아요" });

  const token = process.env.REPORT_GITHUB_TOKEN;
  const repo = (process.env.REPORT_GITHUB_REPO || "").trim();
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return reply(503, { error: "제보 받을 곳이 아직 설정되지 않았어요" });

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (e) {
      return reply(400, { error: "형식이 맞지 않아요" });
    }
  }
  body = body || {};

  const reason = clean(body.reason, 20);
  const storeId = clean(body.storeId, 60);
  const storeName = clean(body.storeName, 60);
  const memo = clean(body.memo, 300);
  if (!REASONS[reason]) return reply(400, { error: "제보 이유가 맞지 않아요" });
  if (storeId && !/^[a-z0-9-]+$/.test(storeId)) return reply(400, { error: "가게 id가 맞지 않아요" });
  if ((reason === "etc" || reason === "new") && memo.length < 2) return reply(400, { error: "내용을 적어 주세요" });

  const title = `제보; ${storeName || "가게 미지정"} · ${REASONS[reason]}`;
  const lines = [
    `- 가게: ${storeName || "(적지 않음)"}${storeId ? ` (\`${storeId}\`)` : ""}`,
    `- 이유: ${REASONS[reason]}`,
    `- 보낸 시각: ${clean(body.at, 40) || new Date().toISOString()}`,
    "",
    "**내용**",
    memo ? block(memo) : "_(내용 없음)_",
    "",
    "> 제휴모아 앱의 제보 시트에서 자동으로 만들어진 이슈예요. 확인 후 `data/stores.json`을 고치고 닫아 주세요.",
  ];

  try {
    const gh = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "jehyumoa-report",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({ title, body: lines.join("\n"), labels: ["제보"] }),
    });
    if (!gh.ok) return reply(502, { error: `GitHub 오류 (${gh.status})` });
    const issue = await gh.json();
    return reply(201, { ok: true, number: issue.number });
  } catch (e) {
    return reply(502, { error: "GitHub에 연결하지 못했어요" });
  }
};
