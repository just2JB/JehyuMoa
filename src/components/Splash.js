/* ---------------------------------------------------------
   6. 스플래시 퇴장
   스플래시(로고 그리기)는 index.html에 HTML + 작은 CSS로 들어 있어서 React · Babel을 받기 전, 첫 그림부터 그려져요.
   React는 스플래시를 새로 그리지 않고, 여기서 '언제 · 어떻게 나갈지'만 정해요. (docs/motion.md M0)

   - 언제: 제휴 데이터가 준비되고(ready) + 로고 그리기가 끝났을 때.
           스플래시를 누르면 남은 그리기를 건너뛰어요 (데이터가 준비됐으면 바로 나가요).
   - 어떻게: 앱 머리에 로고가 보이면(목록 · 지도 탭) 스플래시 로고가 그 자리로 날아가 겹치며 붙어요 (FLIP).
             스플래시와 앱이 같은 로고로 이어져서 '이 앱이 열렸다'가 끊기지 않아요.
             로고가 없는 화면(즐겨찾기 · 마이 페이지 · 상세로 바로 들어옴)이면 짧게 사라지기만 해요.
   - 실패: 데이터를 못 불러왔으면(failed) 바로 사라져 '다시 시도' 화면(app.js load-state)을 보여 줘요.
   - 움직임 줄이기를 켰으면 날지 않고 바로 사라져요.
   나가는 동안에도 앱을 바로 누를 수 있게 스플래시는 손가락을 통과시켜요.
   --------------------------------------------------------- */
const SPLASH_FLY_MS = 460;
const SPLASH_FADE_MS = 200;

/** 스플래시의 그리기 애니메이션(CSS)이 모두 끝나면 풀리는 Promise. 2.5초 '불러오는 중' 안내는 기다리지 않아요 */
function splashDrawn(el) {
  if (!el.getAnimations) return Promise.resolve();
  const anims = el.getAnimations({ subtree: true }).filter((a) => a.animationName !== "splash-wait");
  return Promise.all(anims.map((a) => a.finished.catch(() => null)));
}

/** 지금 화면에 실제로 보이는 앱 머리 로고 (상세 · 한 단계 안 화면에 가려졌으면 null) */
function visibleHeaderLogo() {
  const img = document.querySelector(".app .top-ui .logo");
  if (!img) return null;
  const r = img.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return hit === img ? img : null;
}

/** 스플래시 내보내기. fly: 앱 머리 로고 자리로 날아갈지 (실패 화면으로 갈 때는 false) */
function leaveSplash(fly) {
  const el = document.getElementById("splash");
  if (!el || el.dataset.leaving) return;
  el.dataset.leaving = "1";
  el.style.pointerEvents = "none"; // 나가는 동안에도 앱을 누를 수 있게 · 아래 로고 찾기에서도 스플래시를 건너뛰어요
  const remove = () => el.remove();
  if (prefersReducedMotion() || !el.animate) return remove();

  const k = motionScale();
  // 앱이 처음 그려질 때의 탭 전환 모션(M10)이 아직 돌고 있으면 끝 위치에서 재야 로고가 정확히 겹쳐요 (스플래시 뒤라 보이지 않아요)
  document.querySelectorAll(".tab-view").forEach((v) => v.getAnimations().forEach((a) => a.finish()));
  const logo = el.querySelector(".splash-logo");
  const target = fly && logo ? visibleHeaderLogo() : null;

  if (!target) {
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SPLASH_FADE_MS * k, easing: "ease-in", fill: "forwards" }).finished.then(remove, remove);
    return;
  }

  // FLIP: 지금 자리(88px 로고) → 앱 머리 로고 자리(32px)로. 두 로고는 같은 200×200 그림이라 상자끼리 맞추면 돼요
  const from = logo.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = to.width / from.width;
  target.style.visibility = "hidden"; // 날아오는 로고가 닿을 때까지 같은 로고가 두 개 보이지 않게
  const done = () => {
    target.style.visibility = "";
    remove();
  };
  // 글자는 먼저 비켜 주고, 흰 바탕은 로고가 떠나는 동안 걷혀서 뒤의 앱이 드러나요
  el.querySelectorAll(".splash-name, .splash-line, .splash-wait").forEach((t) =>
    t.animate([{ opacity: getComputedStyle(t).opacity }, { opacity: 0 }], { duration: 140 * k, easing: "ease-in", fill: "forwards" })
  );
  el.querySelector(".splash-bg").animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 300 * k,
    delay: 90 * k,
    easing: "ease-out",
    fill: "forwards",
  });
  logo
    .animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }], {
      duration: SPLASH_FLY_MS * k,
      easing: "cubic-bezier(0.5, 0, 0.15, 1)", // 천천히 떠나 빠르게 가로지르고, 제자리에 부드럽게 내려앉아요
      fill: "forwards",
    })
    .finished.then(done, done);
}

/** App에서 한 번 불러요: useSplashExit(데이터 준비됨, 불러오기 실패)
    (훅이라 App이 '불러오는 중' 화면 ↔ 앱 화면으로 바뀌어도 다시 시작하지 않아요) */
function useSplashExit(ready, failed) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (window.JEHYU_BOOT) window.JEHYU_BOOT.mounted = true; // src/boot.js의 '열지 못했어요' 안내를 끄기
    const el = document.getElementById("splash");
    if (!el) return;
    let alive = true;
    splashDrawn(el).then(() => alive && setDrawn(true));
    // 누르면 남은 그리기를 끝 장면으로 건너뛰어요 → 위 Promise가 풀려 준비됐으면 바로 나가요
    const skip = () => {
      if (el.getAnimations) el.getAnimations({ subtree: true }).forEach((a) => a.animationName !== "splash-wait" && a.finish());
    };
    el.addEventListener("click", skip);
    return () => {
      alive = false;
      el.removeEventListener("click", skip);
    };
  }, []);
  useEffect(() => {
    if (failed) leaveSplash(false);
    else if (ready && drawn) leaveSplash(true);
  }, [ready, failed, drawn]);
}
