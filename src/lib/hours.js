/* 영업 시간
   영업 중인지, 몇 시에 열고 닫는지, 요일별 영업 · 휴무일, 시간 조건 혜택

   hours 형식 (docs/data-guide.md)
     { "open": "11:00", "close": "22:00" }                         매일 같은 시간
     { "open": "11:00", "close": "22:00", "closed": ["일"] }       일요일 휴무
     { "open": "11:00", "close": "22:00", "days": { "토": { "open": "12:00", "close": "20:00" } } }
                                                                    토요일만 다른 시간 */

const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"]; // Date.getDay() 순서
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // 표시할 때는 월요일부터

function minutesOf(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function hourText(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const ampm = h < 12 || h === 24 ? "오전" : "오후";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${hh}시${m ? ` ${m}분` : ""}`;
}

/** 그 요일(0=일 … 6=토)의 영업 시간 { open, close }. 쉬는 날이면 null */
function dayHours(hours, day) {
  const name = DAY_NAMES[day];
  if ((hours.closed || []).includes(name)) return null;
  const own = hours.days && hours.days[name];
  return own ? { open: own.open, close: own.close } : { open: hours.open, close: hours.close };
}

/** 그 날 영업이 [시작, 끝) 분 범위로 (새벽까지 영업이면 끝이 24시간을 넘어요) */
function spanOf(h) {
  const open = minutesOf(h.open);
  let close = minutesOf(h.close);
  if (close <= open) close += 24 * 60;
  return [open, close];
}

function openState(hours, now = new Date()) {
  if (!hours) return null; // 영업시간을 아직 모르는 가게
  const day = now.getDay();
  const cur = now.getHours() * 60 + now.getMinutes();
  const today = dayHours(hours, day);
  const yesterday = dayHours(hours, (day + 6) % 7);

  // 어제 시작한 새벽 영업이 아직 이어지는지, 오늘 영업 중인지
  if (yesterday) {
    const [, close] = spanOf(yesterday);
    if (close > 24 * 60 && cur < close - 24 * 60) return { isOpen: true, label: "영업 중", text: `${hourText(yesterday.close)}에 영업 종료` };
  }
  if (today) {
    const [open, close] = spanOf(today);
    if (cur >= open && cur < close) return { isOpen: true, label: "영업 중", text: `${hourText(today.close)}에 영업 종료` };
    if (cur < open) return { isOpen: false, label: "영업 전", text: `${hourText(today.open)}에 영업 시작` };
  }

  // 오늘은 끝났거나 쉬는 날: 다음 여는 날을 찾아요
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    const h = dayHours(hours, d);
    if (!h) continue;
    const when = i === 1 ? "내일" : `${DAY_NAMES[d]}요일`;
    return { isOpen: false, label: today ? "영업 종료" : "오늘 휴무", text: `${when} ${hourText(h.open)}에 영업 시작` };
  }
  return { isOpen: false, label: "휴무", text: "영업 정보 없음" };
}

/** 상세 '영업' 줄: 같은 시간인 요일끼리 묶어요. 예) ["월~금 오전 11시 ~ 오후 10시", "토 오후 12시 ~ 오후 8시", "일 휴무"] */
function hoursLines(hours) {
  if (!hours) return ["정보 없음 (가게에 확인 필요)"];
  const textOf = (h) => (h ? `${hourText(h.open)} ~ ${hourText(h.close)}` : "휴무");
  const groups = [];
  WEEK_ORDER.forEach((d) => {
    const text = textOf(dayHours(hours, d));
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.days.push(d);
    else groups.push({ text, days: [d] });
  });
  if (groups.length === 1) return [`매일 ${groups[0].text}`];
  return groups.map((g) => {
    const first = DAY_NAMES[g.days[0]];
    const label = g.days.length === 1 ? first : g.days.length === 2 ? `${first}, ${DAY_NAMES[g.days[1]]}` : `${first}~${DAY_NAMES[g.days[g.days.length - 1]]}`;
    return `${label} ${g.text}`;
  });
}

/** 시간 조건 혜택 (timeFrom · timeTo, 둘 중 하나만 있어도 돼요).
    한쪽만 있으면 나머지는 가게 영업 시작 · 끝으로 봐요 (새벽 1시는 '오후 9시까지'를 지난 시간).
    조건이 없으면 null, 있으면 { ok: 지금 받을 수 있는지, text } */
function benefitTimeState(b, hours, now = new Date()) {
  if (!b.timeFrom && !b.timeTo) return null;
  const cur = now.getHours() * 60 + now.getMinutes();
  const fromText = b.timeFrom || (hours && hours.open) || "00:00";
  const toText = b.timeTo || (hours && hours.close) || "24:00";
  const from = minutesOf(fromText);
  const to = minutesOf(toText);
  // 오후 9시부터 새벽 2시까지처럼 자정을 넘기는 조건도 받아요
  const ok = from < to ? cur >= from && cur < to : cur >= from || cur < to;
  if (ok) return { ok, text: b.timeTo ? `지금 받을 수 있음 · ${hourText(b.timeTo)}까지` : "지금 받을 수 있음" };
  return { ok, text: `${hourText(fromText)}부터 ${hourText(toText)}까지 받을 수 있음` };
}
