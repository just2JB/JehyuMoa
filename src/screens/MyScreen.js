/* 마이 페이지
   #/my
   계정이 없는 앱이라 '내 것'은 모두 이 기기에 있어요: 조건 · 즐겨찾기 · 최근 본 가게 · 내 제보.
   그래서 여기서 보고, 바꾸고, 지우는 길을 한곳에 모았어요. 줄 하나는 한 가지 일만 해요. */

const APP_VERSION = "v1.2.0";

/* ---------- 홈 화면에 추가 ----------
   - Android Chrome 등: 브라우저가 주는 설치 창(beforeinstallprompt). 앱 코드보다 먼저 올 수 있어서
     index.html의 작은 스크립트가 미리 잡아 window.JEHYU_INSTALL에 두고 "jehyu:installable"을 알려요.
   - iPhone · iPad: 설치 창이 없어서 '공유 → 홈 화면에 추가' 안내를 보여 줘요.
   - 카카오톡 · 인스타그램 같은 앱 안 브라우저: 홈 화면에 추가할 수 없어서 '다른 브라우저로 열기'부터 안내해요
     (공유 링크는 주로 카카오톡으로 오가요).
   - 이미 홈 화면 앱으로 열었으면(standalone) 줄을 숨겨요. */
function isStandaloneApp() {
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
}

function isInAppBrowser() {
  return /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|everytimeApp/i.test(navigator.userAgent || "");
}

function isIOSDevice() {
  const ua = navigator.userAgent || "";
  // iPadOS는 데스크톱 Safari처럼 보여서 터치 지원으로 구분해요
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

/** mode: "installed" | "prompt"(설치 창 가능) | "inapp"(앱 안 브라우저) | "ios" | "manual"(브라우저 메뉴 안내) */
function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(() => window.JEHYU_INSTALL || null);
  const [installed, setInstalled] = useState(isStandaloneApp);
  useEffect(() => {
    const onReady = () => setPromptEvent(window.JEHYU_INSTALL || null);
    const onInstalled = () => {
      setPromptEvent(null);
      setInstalled(true);
    };
    window.addEventListener("jehyu:installable", onReady);
    window.addEventListener("jehyu:installed", onInstalled);
    return () => {
      window.removeEventListener("jehyu:installable", onReady);
      window.removeEventListener("jehyu:installed", onInstalled);
    };
  }, []);
  const mode = installed ? "installed" : promptEvent ? "prompt" : isInAppBrowser() ? "inapp" : isIOSDevice() ? "ios" : "manual";
  /** 설치 창을 띄워요. 결과: "accepted" | "dismissed" (한 번 쓴 창은 다시 못 써요) */
  const prompt = async () => {
    const ev = promptEvent;
    window.JEHYU_INSTALL = null;
    setPromptEvent(null);
    try {
      await ev.prompt();
      const choice = await ev.userChoice;
      return choice.outcome;
    } catch (e) {
      return "dismissed";
    }
  };
  return { mode, prompt };
}

/** 위치 권한 상태: "granted" | "denied" | "prompt" | null(알 수 없음 · 예전 Safari) */
function useGeoPermission() {
  const [state, setState] = useState(null);
  useEffect(() => {
    if (!navigator.permissions || !navigator.geolocation) return;
    let status = null;
    let alive = true;
    const update = () => alive && status && setState(status.state);
    navigator.permissions
      .query({ name: "geolocation" })
      .then((st) => {
        status = st;
        update();
        st.addEventListener("change", update);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (status) status.removeEventListener("change", update);
    };
  }, []);
  return state;
}

/* 화면 모드 고르기: 글자만으로는 세 칸이 비슷해 보여서 아이콘(Lucide smartphone · sun · moon)을 같이 둬요. 글자색을 따라가요 */
const THEME_OPTIONS = [
  ["system", "기기 설정", ["M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z", "M12 18h.01"]],
  [
    "light",
    "밝게",
    [
      "M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8",
      "M12 2v2",
      "M12 20v2",
      "m4.93 4.93 1.41 1.41",
      "m17.66 17.66 1.41 1.41",
      "M2 12h2",
      "M20 12h2",
      "m6.34 17.66-1.41 1.41",
      "m19.07 4.93-1.41 1.41",
    ],
  ],
  ["dark", "어둡게", ["M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"]],
];

const GEO_NOTE = {
  granted: "위치 권한을 허용했어요",
  denied: "위치 권한이 꺼져 있어요. 브라우저 설정에서 켤 수 있어요",
  prompt: "'지금 내 위치'를 고를 때 위치 권한을 물어요",
};

/** 조건 카드 아랫줄: 이 조건이면 어떤 제휴가 보이는지 */
function condEffect(cond) {
  const colleges = groupColleges(cond);
  return colleges.length === 1 ? `총학생회와 ${colleges[0]} 제휴를 보여 드려요` : "단과대가 섞여 있어 총학생회 제휴만 보여 드려요";
}

function MyScreen({
  cond,
  sort,
  base,
  favCount,
  recentCount,
  settings,
  setSettings,
  theme,
  setTheme,
  updatedAt,
  onOpenCondition,
  onOpenSortSetting,
  onOpenBase,
  goFavorites,
  goRecent,
  goReports,
  goGuide,
  goPrivacy,
  goLicenses,
  onReport,
  onInstallGuide,
  onClearRecent,
  onClearFavorites,
  onClearAll,
  showToast,
}) {
  const toggle = (key) => setSettings({ ...settings, [key]: !settings[key] });
  const reports = useMyReports();
  const install = useInstallPrompt();
  const geo = useGeoPermission();

  const onInstall = async () => {
    if (install.mode === "prompt") {
      const outcome = await install.prompt();
      if (outcome === "accepted") showToast("홈 화면에 제휴모아를 추가했어요");
    } else {
      onInstallGuide(install.mode);
    }
  };

  return (
    <div className="screen">
      <div className="my">
        <div className="my-top">
          <h1>마이 페이지</h1>
          <button className="cond-card" onClick={onOpenCondition} aria-label={`내 조건 ${conditionLabel(cond)}, 바꾸기`}>
            <span className="cond-icon" aria-hidden="true">
              <Icon name="users" size={20} />
            </span>
            <span className="txt">
              <b>{conditionLabel(cond)}</b>
              <small>{condEffect(cond)}</small>
            </span>
            <span className="cond-change" aria-hidden="true">
              바꾸기
            </span>
          </button>
          <div className="summary">
            <button onClick={goFavorites}>
              <small>즐겨찾기</small>
              <b>
                {favCount}
                <span>곳</span>
              </b>
            </button>
            <button onClick={goRecent}>
              <small>최근 본 가게</small>
              <b>
                {recentCount}
                <span>곳</span>
              </b>
            </button>
            <button onClick={goReports}>
              <small>내 제보</small>
              <b>
                {reports.length}
                <span>건</span>
              </b>
            </button>
          </div>
        </div>

        <section className="group" aria-labelledby="my-list">
          <h2 id="my-list">목록 보기</h2>
          <button className="set-row" onClick={(e) => onOpenSortSetting(e.currentTarget)} aria-haspopup="menu">
            <span>기본 정렬</span>
            <span className="val">{SORTS[sort].label}</span>
            <Icon name="chevron-right" size={18} />
          </button>
          <button className="set-row" onClick={onOpenBase} aria-haspopup="dialog">
            <span className="set-label">
              거리 기준
              {geo && <small>{GEO_NOTE[geo]}</small>}
            </span>
            <span className="val">{BASES[base].label}</span>
            <Icon name="chevron-right" size={18} />
          </button>
        </section>

        <section className="group" aria-labelledby="my-look">
          <h2 id="my-look">화면 모드</h2>
          <div className="set-theme">
            <div className="segment" role="radiogroup" aria-labelledby="my-look">
              {THEME_OPTIONS.map(([value, label, paths]) => (
                <button key={value} role="radio" aria-checked={theme === value} className={theme === value ? "is-on" : ""} onClick={() => setTheme(value)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {paths.map((d) => (
                      <path key={d} d={d} />
                    ))}
                  </svg>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="group" aria-labelledby="my-help">
          <h2 id="my-help">도움</h2>
          <button className="set-row" onClick={onReport} aria-haspopup="dialog">
            <span>제휴 정보 제보하기</span>
            <Icon name="chevron-right" size={18} />
          </button>
          <button className="set-row" onClick={goReports}>
            <span>내 제보 내역</span>
            {reports.some((r) => r.status === "queued") && <span className="val">보관 중인 제보 있음</span>}
            <Icon name="chevron-right" size={18} />
          </button>
          <button className="set-row" onClick={goGuide}>
            <span>공지 · 이용 안내</span>
            <Icon name="chevron-right" size={18} />
          </button>
        </section>

        <section className="group" aria-labelledby="my-noti">
          <h2 id="my-noti">
            알림 <span className="soon">준비 중</span>
          </h2>
          <p className="group-note">아직 알림을 보내지 않아요. 지금은 켜 둔 설정만 이 기기에 저장해 두고, 준비되면 그대로 적용해요.</p>
          <button className="set-row" role="switch" aria-checked={settings.newDeal} onClick={() => toggle("newDeal")}>
            <span>새 제휴 알림</span>
            <span className={`toggle ${settings.newDeal ? "is-on" : ""}`} />
          </button>
          <button className="set-row" role="switch" aria-checked={settings.favChange} onClick={() => toggle("favChange")}>
            <span>즐겨찾기 가게 혜택이 바뀌면 알림</span>
            <span className={`toggle ${settings.favChange ? "is-on" : ""}`} />
          </button>
        </section>

        {install.mode !== "installed" && (
          <section className="group" aria-labelledby="my-install">
            <h2 id="my-install">앱 설치</h2>
            <button className="set-row" onClick={onInstall} aria-haspopup={install.mode === "prompt" ? undefined : "dialog"}>
              <span className="set-label">
                홈 화면에 추가
                <small>주소를 치지 않고 앱처럼 바로 열 수 있어요</small>
              </span>
              <Icon name="chevron-right" size={18} />
            </button>
          </section>
        )}

        <section className="group" aria-labelledby="my-data">
          <h2 id="my-data">이 기기 데이터</h2>
          <p className="group-note">
            계정이 없어서 아래 정보는 이 기기에만 있어요. 최근 본 기록 · 즐겨찾기는 지운 뒤 알림의 '되돌리기'로 되살릴 수 있고, 전체 지우기는
            되돌릴 수 없어요.
          </p>
          <button className="set-row" onClick={onClearRecent} disabled={recentCount === 0}>
            <span>최근 본 기록 지우기</span>
            <span className="val">{recentCount}곳</span>
          </button>
          <button className="set-row" onClick={onClearFavorites} disabled={favCount === 0}>
            <span>즐겨찾기 비우기</span>
            <span className="val">{favCount}곳</span>
          </button>
          <button className="set-row is-danger" onClick={onClearAll} aria-haspopup="dialog">
            <span>이 기기의 제휴모아 데이터 모두 지우기</span>
          </button>
        </section>

        <section className="group" aria-labelledby="my-policy">
          <h2 id="my-policy">개인정보 · 라이선스</h2>
          <button className="set-row" onClick={goPrivacy}>
            <span>개인정보 처리방침</span>
            <Icon name="chevron-right" size={18} />
          </button>
          <button className="set-row" onClick={goLicenses}>
            <span>오픈소스 라이선스</span>
            <Icon name="chevron-right" size={18} />
          </button>
        </section>

        <section className="group" aria-labelledby="my-about">
          <h2 id="my-about">앱 정보</h2>
          <div className="set-row is-static">
            <span>버전</span>
            <span className="val">{APP_VERSION}</span>
          </div>
          <div className="set-row is-static">
            <span>제휴 데이터 기준일</span>
            <span className="val">{updatedAt ? formatDate(updatedAt) : "-"}</span>
          </div>
        </section>

        <p className="my-foot">한양대학교 ERICA 「모바일 앱 개발」 팀 프로젝트로 만들었어요.</p>
      </div>
    </div>
  );
}

/* 홈 화면에 추가 안내 (설치 창을 띄울 수 없는 브라우저)
   순서가 있는 일이라 번호를 붙여요 */
function InstallGuideModal({ kind, onClose }) {
  // 열리면 포커스를 모달 안으로, 닫히면 '홈 화면에 추가' 줄로 돌려줘요 (common.js useDialogFocus)
  const boxRef = useRef(null);
  useDialogFocus(boxRef);
  return (
    <>
      <div className="dim" onClick={onClose} />
      <div className="modal-wrap">
        <div className="modal compact my-modal" role="dialog" aria-modal="true" aria-labelledby="install-title" tabIndex={-1} ref={boxRef}>
          <div className="modal-head">
            <h2 id="install-title">홈 화면에 추가</h2>
            <button className="icon-btn" onClick={onClose} aria-label="닫기">
              <Icon name="x" size={18} />
            </button>
          </div>
          <p className="modal-desc">
            {kind === "inapp"
              ? "카카오톡 같은 앱 안의 브라우저에서는 바로 추가할 수 없어요. 먼저 다른 브라우저로 열어 주세요."
              : "홈 화면에 아이콘이 생기고, 누르면 주소창 없이 앱처럼 열려요."}
          </p>
          {kind === "inapp" ? (
            <ol className="steps">
              <li>화면 위나 아래의 메뉴(⋮ 또는 ···)에서 '다른 브라우저로 열기'를 눌러요.</li>
              <li>열린 Chrome이나 Safari에서 마이 페이지 › 홈 화면에 추가를 다시 눌러요.</li>
            </ol>
          ) : kind === "ios" ? (
            <ol className="steps">
              <li>
                Safari에서 공유 버튼
                <span className="step-icon">
                  <Icon name="share" size={16} alt="(네모 위 화살표)" />
                </span>
                을 눌러요. 안 보이면 주소창 옆 ··· 을 먼저 눌러요.
              </li>
              <li>목록을 내려 '홈 화면에 추가'를 골라요.</li>
              <li>오른쪽 위 '추가'를 누르면 끝이에요.</li>
            </ol>
          ) : (
            <ol className="steps">
              <li>브라우저 메뉴(⋮ 또는 ≡)를 열어요.</li>
              <li>'홈 화면에 추가' 또는 '앱 설치'를 골라요.</li>
              <li>확인 창에서 '추가'나 '설치'를 누르면 끝이에요.</li>
            </ol>
          )}
          <button className="btn-primary" onClick={onClose}>
            확인했어요
          </button>
        </div>
      </div>
    </>
  );
}

/* '이 기기의 제휴모아 데이터 모두 지우기' 확인
   되돌릴 수 없는 일이라 무엇이 지워지는지 적고, 기본 포커스는 '취소'에 둬요 (window.confirm은 앱 밖 모양이라 쓰지 않아요) */
function ClearDataModal({ onConfirm, onClose }) {
  // 처음 포커스는 '취소', 닫히면 연 줄로 돌려줘요 (common.js useDialogFocus)
  const boxRef = useRef(null);
  useDialogFocus(boxRef, null, ".btn-line");
  return (
    <>
      <div className="dim" onClick={onClose} />
      <div className="modal-wrap">
        <div className="modal compact my-modal" role="alertdialog" aria-modal="true" aria-labelledby="clear-title" aria-describedby="clear-desc" tabIndex={-1} ref={boxRef}>
          <div className="modal-head">
            <h2 id="clear-title">이 기기 데이터를 모두 지울까요?</h2>
          </div>
          <p className="modal-desc" id="clear-desc">
            즐겨찾기 · 최근 본 가게 · 조건 · 정렬 · 알림 설정 · 제보 기록과 아직 못 보낸 제보까지 지우고, 처음 열었을 때 상태(예시 즐겨찾기
            포함)로 돌아가요. 이미 보낸 제보는 운영팀에게 남아 있어요.
          </p>
          <div className="btn-pair">
            <button className="btn-line" onClick={onClose}>
              취소
            </button>
            <button className="btn-danger" onClick={onConfirm}>
              모두 지우기
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
