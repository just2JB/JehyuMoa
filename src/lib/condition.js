/* 조건
   같이 가는 사람(인원 · 단과대)에 맞는 제휴인지, 조건 이름, 단과대별 인원 정리 */

function isEligible(store, cond) {
  if (!store.providerCollege) return true; // 총학생회 제휴는 ERICA 학생 모두
  const colleges = groupColleges(cond);
  // collegeRule "any": 일행 중 한 명이라도 그 단과대면 돼요 (예: 소융대 에이플러스). 기본은 모두 그 단과대
  if (store.collegeRule === "any") return colleges.includes(store.providerCollege);
  return colleges.length === 1 && colleges[0] === store.providerCollege;
}

function groupColleges(cond) {
  if (cond.people === 1 || cond.sameCollege) return [cond.myCollege];
  return Object.keys(cond.mix).filter((c) => cond.mix[c] > 0);
}

/* 조건 알약 · 마이 페이지 · 토스트에 쓰는 짧은 이름.
   단과대가 섞이면 '공학대학 +2 · 4명'처럼 적어요. '곳'은 앱 전체에서 가게 수에만 써서
   '외 2곳'이라고 하면 가게 2곳처럼 읽혀요 (docs/ui-proposal U8) */
function conditionLabel(cond, short = false) {
  const colleges = groupColleges(cond);
  const mine = short ? collegeShort(cond.myCollege) : cond.myCollege;
  const who = colleges.length > 1 ? `${mine} +${colleges.length - 1}` : mine;
  return `${who} · ${cond.people === 1 ? "혼자" : cond.people + "명"}`;
}

/** 이 혜택을 받으려면 몇 명이 더 있어야 하는지 (0이면 지금 인원으로 충분해요) */
function peopleShort(benefit, cond) {
  return benefit.minPeople ? Math.max(0, benefit.minPeople - cond.people) : 0;
}

function cleanMix(mix, myCollege) {
  const out = {};
  out[myCollege] = Math.max(1, mix[myCollege] || 1);
  Object.keys(mix).forEach((c) => {
    if (c !== myCollege && mix[c] > 0) out[c] = mix[c];
  });
  return out;
}
