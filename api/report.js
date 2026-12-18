/* Vercel 배포용 제보 받기
   앱의 제보 시트가 POST /api/report 로 보내면, 운영팀 GitHub 저장소에 '제보' 라벨 이슈로 만들어요.
   필요한 Vercel 환경변수 (비밀 값이라 config.js가 아니라 여기서만 써요)
     REPORT_GITHUB_TOKEN  이슈를 만들 수 있는 GitHub 토큰 (fine-grained · 대상 저장소 Issues: Read and write만)
     REPORT_GITHUB_REPO   이슈를 만들 저장소 "owner/name" — 비공개 저장소여야 해요 (공개 · internal 저장소면 제보를 받지 않아요)
   설정이 없거나 저장소가 비공개가 아니면 503을 돌려주고, 앱은 제보를 기기에 보관했다가 나중에 다시 보내요.
   개인정보 처리방침(src/screens/LegalPages.js 3 · 9번)과 같아야 해요. 바꾸면 처리방침도 같이 고쳐 주세요. */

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

// 제어 문자 · 보이지 않는 방향 문자(bidi) · 유니코드 줄바꿈을 빼요
const clean = (v, max) =>
  typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069\u2028\u2029]/g, "").trim().slice(0, max) : "";

// 제목 · 목록에 들어가는 가게 이름은 한 줄 글자만: @멘션 · 링크 · 마크다운 기호를 지워요
const plain = (text) => text.replace(/[\r\n]/g, " ").replace(/[@`*_\[\]()<>#!|~\\]/g, " ").replace(/:\/\//g, ": //").replace(/\s+/g, " ").trim();

/* 남용 막기 (최선 노력): 같은 IP는 10분에 5건까지. 서버리스는 인스턴스마다 메모리가 따로라 완벽하지 않아요.
   IP는 이 메모리에만 있고 파일 · 데이터베이스에는 저장하지 않아요. 10분이 지난 기록은 다음 제보가 올 때 지우고
   (타이머가 없어서 그 전까지는 남아 있어요), 인스턴스가 내려가면 사라져요 (개인정보 처리방침 3번).
   더 막아야 하면 Vercel Firewall rate limit 규칙을 /api/report에 걸어 주세요. */
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 5;
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  // 10분이 지난 IP는 통째로 지워요
  for (const [key, times] of hits) {
    if (now - times[times.length - 1] >= WINDOW_MS) hits.delete(key);
  }
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMIT;
}

/* 저장소가 비공개인지 확인해요. fine-grained 토큰에는 Metadata 읽기 권한이 늘 들어 있어서 Issues 권한만으로도 돼요.
   'internal'(회사 전체 공개)도 비공개가 아니라서 visibility가 꼭 "private"여야 해요.
   비공개로 확인되면 이 인스턴스가 살아 있는 동안 기억해요 (아니면 다음 제보 때 다시 확인해요) */
let repoIsPrivate = false;
async function isPrivateRepo(repo, headers) {
  if (repoIsPrivate) return true;
  const res = await fetch(`https://api.github.com/repos/${repo}`, { headers });
  if (!res.ok) {
    console.error("[report] GitHub 저장소 확인", res.status, await res.text().catch(() => ""));
    return false;
  }
  const info = await res.json();
  repoIsPrivate = info.visibility === "private";
  return repoIsPrivate;
}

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

  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  if (tooMany(ip)) return reply(429, { error: "잠시 후 다시 보내 주세요" });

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
  const storeName = plain(clean(body.storeName, 60));
  const memo = clean(body.memo, 300);
  if (!REASONS[reason]) return reply(400, { error: "제보 이유가 맞지 않아요" });
  if (storeId && !/^[a-z0-9-]+$/.test(storeId)) return reply(400, { error: "가게 id가 맞지 않아요" });
  if ((reason === "etc" || reason === "new") && memo.length < 2) return reply(400, { error: "내용을 적어 주세요" });

  const title = `제보; ${storeName || "가게 미지정"} · ${REASONS[reason]}`;
  const lines = [
    `- 가게: ${storeName || "(적지 않음)"}${storeId ? ` (\`${storeId}\`)` : ""}`,
    `- 이유: ${REASONS[reason]}`,
    `- 받은 시각: ${new Date().toISOString()}`,
    "",
    "**내용**",
    memo ? block(memo) : "_(내용 없음)_",
    "",
    "> 제휴모아 앱의 제보 시트에서 자동으로 만들어진 이슈예요. 확인 후 `data/stores.json`을 고치고 닫아 주세요.",
    "> 받은 날부터 1년이 지나면 이 이슈를 삭제해 주세요 (개인정보 처리방침 3번 · 닫기만 하면 남아 있어요).",
    "> 내용에 이름 · 연락처 같은 개인정보가 있으면 수정하지 말고 처리한 뒤 이슈를 삭제하거나, 이미 수정했다면 수정 기록(edit history)에서 그 버전을 지워 주세요.",
  ];

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "jehyumoa-report",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const create = (labels) =>
    fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers,
      body: JSON.stringify({ title, body: lines.join("\n"), ...(labels ? { labels } : {}) }),
    });
  try {
    // 처리방침은 '비공개 저장소에 보관해요'라고 약속해요. 공개 저장소면 제보가 모두에게 보이니 받지 않아요
    if (!(await isPrivateRepo(repo, headers))) {
      console.error("[report] REPORT_GITHUB_REPO must be a private repository (visibility: private)");
      return reply(503, { error: "제보 받을 곳이 아직 설정되지 않았어요" });
    }
    let gh = await create(["제보"]);
    // '제보' 라벨을 쓸 수 없는 저장소 · 토큰이면 라벨 없이 한 번 더
    if (gh.status === 422) gh = await create(null);
    if (!gh.ok) {
      console.error("[report] GitHub", gh.status, await gh.text().catch(() => ""));
      return reply(502, { error: `GitHub 오류 (${gh.status})` });
    }
    const issue = await gh.json();
    return reply(201, { ok: true, number: issue.number });
  } catch (e) {
    return reply(502, { error: "GitHub에 연결하지 못했어요" });
  }
};
