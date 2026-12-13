/* 제보
   잘못된 제휴 정보나 새 제휴를 운영진에게 알려요.
   - 보내는 곳: config.js의 REPORT_URL (기본 /api/report · Vercel 함수가 GitHub 이슈로 만들어요)
   - 보낼 수 없으면(오프라인 · 로컬 서버 · 아직 설정 전) 이 기기에 보관했다가 앱을 다시 열 때 보내요
   - 보낸 기록은 기기에 남겨 상세에서 '이미 제보했어요'를 보여 줘요 */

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
const OUTBOX_KEY = "jehyumoa:reportOutbox";
const REPORTED_KEY = "jehyumoa:reported";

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
}

function reasonLabel(key) {
  const all = [...REPORT_REASONS.store, ...REPORT_REASONS.general];
  const r = all.find((x) => x.key === key);
  return r ? r.label : key;
}

async function postReport(report) {
  const res = await fetch(CONFIG.REPORT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(report),
  });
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
    storeName: storeName.trim().slice(0, 60),
    reason,
    memo: memo.trim().slice(0, REPORT_MEMO_MAX),
    page: window.location.href.split("#")[0],
    at: new Date().toISOString(),
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  };
  const remember = () => writeList(REPORTED_KEY, [{ storeId, reason, at: report.at, day: todayISO() }, ...readList(REPORTED_KEY)].slice(0, 50));
  try {
    await postReport(report);
    remember();
    return "sent";
  } catch (e) {
    if (e.retry === false) return "failed";
    writeList(OUTBOX_KEY, [...readList(OUTBOX_KEY).filter((r) => r.id !== report.id), report].slice(-20));
    remember();
    return "queued";
  }
}

/** 보관해 둔 제보를 다시 보내요 (앱을 열 때 · 조용히). 보낸 개수를 돌려줘요 */
async function flushReports() {
  const box = readList(OUTBOX_KEY);
  if (!box.length || !navigator.onLine) return 0;
  const left = [];
  let sent = 0;
  for (const r of box) {
    try {
      await postReport(r);
      sent++;
    } catch (e) {
      if (e.retry !== false) left.push(r);
    }
  }
  writeList(OUTBOX_KEY, left);
  return sent;
}

/** 이 가게를 마지막으로 제보한 기록 (없으면 null) */
function lastReportOf(storeId) {
  return readList(REPORTED_KEY).find((r) => r.storeId === storeId) || null;
}
