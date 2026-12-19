/* 제보
   잘못된 제휴 정보나 새 제휴를 운영팀에게 알려요.
   - 보내는 곳: config.js의 REPORT_URL (기본 /api/report · Vercel 함수가 GitHub 이슈로 만들어요)
   - 서버에 보내는 건 가게 이름 · id, 이유, 적은 내용뿐이에요. 제보 번호 · 시각은 이 기기의 기록에만 둬요
   - 보낼 수 없으면(오프라인 · 로컬 서버 · 아직 설정 전 · 서버가 15초 넘게 답이 없음) 이 기기에 보관했다가 앱을 다시 열 때 보내요
   - 보낸 기록은 기기에 남겨 상세의 '이미 제보했어요'와 마이 페이지의 '내 제보 내역'(#/reports)에 보여 줘요
     기록에는 가게 · 이유 · 날짜 · 상태만 남기고, 적은 내용(메모)은 남기지 않아요.
     메모는 못 보낸 제보를 다시 보내려고 보관함(OUTBOX)에만 잠깐 있다가, 보내면 바로 지워져요.
   이 흐름은 개인정보 처리방침(src/screens/LegalPages.js)과 같아야 해요. 바꾸면 처리방침도 같이 고쳐 주세요. */

const REPORT_REASONS = {
  store: [
    { key: "ended", label: "제휴가 끝났어요" },
    { key: "refused", label: "혜택을 안 해 줬어요" },
    { key: "benefit", label: "혜택 내용이 달라요" },
    { key: "condition", label: "조건(인원 · 소속)이 달라요" },
    { key: "hours", label: "영업시간이 달라요" },
    { key: "location", label: "위치가 달라요" },
    { key: "closed", label: "가게가 없어졌어요" },
    { key: "etc", label: "기타" },
  ],
  general: [
    { key: "new", label: "새 제휴를 알려요" },
    { key: "wrong", label: "틀린 정보를 알려요" },
    { key: "app", label: "앱이 이상해요" },
    { key: "etc", label: "기타" },
  ],
};

const REPORT_MEMO_MAX = 300;
const OUTBOX_KEY = "jehyumoa:reportOutbox"; // 아직 못 보낸 제보 (메모 포함 · 최대 20건)
const REPORTED_KEY = "jehyumoa:reported"; // 보낸 제보 기록 (메모 없음 · 최대 50건)

/* 기록이 바뀌면 '내 제보 내역' · 마이 페이지 숫자가 다시 그려지게 알려요 */
const reportWatchers = new Set();
function notifyReports() {
  reportWatchers.forEach((fn) => fn());
}

function readList(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v : [];
  } catch (e) {
    return [];
  }
}

function writeList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch (e) {
    /* 저장 공간을 못 쓰면 이번 방문 동안만 */
  }
  notifyReports();
}

function reasonLabel(key) {
  const all = [...REPORT_REASONS.store, ...REPORT_REASONS.general];
  const r = all.find((x) => x.key === key);
  return r ? r.label : key;
}

// 서버(api/report.js)가 지우는 글자와 같아요: 제어 문자 · 보이지 않는 방향 문자(bidi) · 유니코드 줄바꿈
const REPORT_HIDDEN_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069\u2028\u2029]/g;
/** 서버가 받는 모양으로 다듬은 글 (보이지 않는 문자를 빼고 앞뒤 공백 제거) */
function reportText(v) {
  return String(v || "").replace(REPORT_HIDDEN_CHARS, "").trim();
}

// 가게 앞처럼 인터넷이 약한 곳에서 '보내는 중…'에 멈춰 있지 않게, 이만큼 답이 없으면 기기에 보관해요.
// (늦게라도 서버가 받았다면 다음에 한 번 더 보내져 같은 제보가 두 번 갈 수 있어요. 운영팀이 이슈에서 합쳐요)
const REPORT_TIMEOUT_MS = 15000;

async function postReport(report) {
  // AbortSignal.timeout()은 옛 iOS Safari(16 미만)에 없어서 직접 만들어요
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REPORT_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(CONFIG.REPORT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // 서버가 쓰는 칸만 보내요 (보관함 · 기록의 제보 번호 · 시각은 기기에만)
      body: JSON.stringify({ storeId: report.storeId, storeName: report.storeName, reason: report.reason, memo: report.memo }),
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const err = new Error(`제보를 보내지 못했어요 (${res.status})`);
    // 받는 곳이 없거나(로컬 서버 · 설정 전) 잠깐 문제면 나중에 다시, 내용이 틀렸으면 다시 보내도 소용없어요
    err.retry = res.status >= 500 || [404, 405, 408, 429].includes(res.status);
    throw err;
  }
  return res.json().catch(() => ({}));
}

/** 제보 보내기. 결과: "sent" | "queued"(기기에 보관) | "failed" */
async function submitReport({ storeId = null, storeName = "", reason, memo = "" }) {
  const report = {
    storeId,
    storeName: reportText(storeName).slice(0, 60),
    reason,
    memo: reportText(memo).slice(0, REPORT_MEMO_MAX),
    at: new Date().toISOString(),
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  };
  // 기기에 남기는 기록: 메모는 빼요
  const remember = (status) =>
    writeList(
      REPORTED_KEY,
      [{ id: report.id, storeId, storeName: report.storeName, reason, at: report.at, day: todayISO(), status }, ...readList(REPORTED_KEY)].slice(0, 50)
    );
  try {
    await postReport(report);
    remember("sent");
    return "sent";
  } catch (e) {
    if (e.retry === false) return "failed";
    writeList(OUTBOX_KEY, [...readList(OUTBOX_KEY).filter((r) => r.id !== report.id), report].slice(-20));
    remember("queued");
    return "queued";
  }
}

/** 보관해 둔 제보를 다시 보내요 (앱을 열 때는 조용히 · 내 제보 내역의 '지금 다시 보내기'). 보낸 개수를 돌려줘요
    두 곳에서 동시에 불러도 한 번만 보내요 */
let flushing = null;
function flushReports() {
  if (!flushing) {
    flushing = sendOutbox().finally(() => {
      flushing = null;
    });
  }
  return flushing;
}

async function sendOutbox() {
  const box = readList(OUTBOX_KEY);
  if (!box.length || !navigator.onLine) return 0;
  const done = new Map(); // 제보 id → "sent" | "failed"
  let sent = 0;
  for (const r of box) {
    try {
      await postReport(r);
      sent++;
      done.set(r.id, "sent");
    } catch (e) {
      if (e.retry === false) done.set(r.id, "failed"); // 내용이 틀려 다시 보내도 소용없어요
    }
  }
  if (!done.size) return 0;
  // 보내는 사이 새로 보관된 제보는 남겨요
  writeList(OUTBOX_KEY, readList(OUTBOX_KEY).filter((r) => !done.has(r.id)));
  // 기록의 상태도 바꿔요 (예전 기록은 id가 없어서 보낸 시각으로 찾아요)
  const byAt = new Map(box.filter((r) => done.has(r.id)).map((r) => [r.at, done.get(r.id)]));
  writeList(
    REPORTED_KEY,
    readList(REPORTED_KEY).map((x) => {
      const status = (x.id && done.get(x.id)) || (!x.id && byAt.get(x.at));
      return status ? { ...x, status } : x;
    })
  );
  return sent;
}

/** 이 기기에서 보낸 제보 목록 (최근 순). status: "sent" 보냄 | "queued" 보관 중 | "failed" 못 보냄
    예전 기록(id · status 없음)은 보관함에 남아 있으면 보관 중, 아니면 보냄으로 봐요 */
function myReports() {
  const outbox = readList(OUTBOX_KEY);
  const waiting = (x) => outbox.some((o) => (x.id ? o.id === x.id : o.at === x.at));
  return readList(REPORTED_KEY).map((x) => {
    let status = x.status || "sent";
    if (waiting(x)) status = "queued";
    else if (status === "queued") status = "failed"; // 보관함이 넘쳐(20건) 빠진 제보
    return {
      id: x.id || x.at,
      storeId: x.storeId || null,
      storeName: x.storeName || "",
      reason: x.reason,
      day: x.day || String(x.at || "").slice(0, 10),
      status,
    };
  });
}

/** 내 제보 목록을 쓰는 화면용: 보내거나 다시 보내면 다시 그려져요 */
function useMyReports() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((n) => n + 1);
    reportWatchers.add(fn);
    return () => reportWatchers.delete(fn);
  }, []);
  return myReports();
}

/** 이 가게를 마지막으로 제보한 기록 (없으면 null) */
function lastReportOf(storeId) {
  return readList(REPORTED_KEY).find((r) => r.storeId === storeId) || null;
}
