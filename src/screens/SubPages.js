/* 마이 페이지에서 한 단계 안으로 들어가는 화면들
   #/recent 최근 본 가게 · #/guide 이용 안내 · #/reports 내 제보 내역
   (개인정보 처리방침 · 오픈소스 라이선스는 LegalPages.js)
   상세처럼 오른쪽에서 들어오고(M3) 왼쪽 위 뒤로 버튼으로 나가요. 뒤에는 마지막 탭이 그대로 있어요. */

/* 한 단계 안 화면의 틀
   열리면 제목으로 포커스를 옮겨 화면 읽기 프로그램이 새 화면 이름을 읽고, 닫히면 연 버튼으로 돌려줘요.
   top: 제보 시트 위에서 연 화면(개인정보 처리방침)은 시트보다 위에 그려요 */
function SubPage({ title, onClose, leaving, action, top = false, children }) {
  const titleRef = useRef(null);
  useEffect(() => {
    const opener = document.activeElement;
    if (titleRef.current) titleRef.current.focus({ preventScroll: true });
    return () => {
      if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div className={`subpage ${top ? "is-top" : ""} ${leaving ? "is-leaving" : ""}`} role="dialog" aria-label={title}>
      <div className="subpage-bar">
        <button className="back-btn" onClick={onClose} aria-label="뒤로">
          <Icon name="chevron-left" size={24} />
        </button>
        <h1 ref={titleRef} tabIndex={-1}>
          {title}
        </h1>
        {action || <span className="subpage-bar-end" />}
      </div>
      <div className="subpage-body">{children}</div>
    </div>
  );
}

function RecentScreen({ stores, recent, base, rowProps, onClear, onClose, leaving, goList }) {
  const list = recent.map((id) => stores.find((s) => s.id === id)).filter(Boolean);
  const listRef = useRef(null);
  useFlip(listRef, list.map((s) => s.id).join(","));
  return (
    <SubPage
      title="최근 본 가게"
      onClose={onClose}
      leaving={leaving}
      action={
        list.length > 0 ? (
          <button className="text-btn" onClick={onClear}>
            지우기
          </button>
        ) : null
      }
    >
      {list.length === 0 ? (
        <div className="empty" style={{ paddingTop: 96 }}>
          <div className="empty-icon gray">
            <Icon name="clock" size={28} />
          </div>
          <h2>아직 본 가게가 없어요</h2>
          <p>가게 상세를 열면 여기에 최근 순서로 남아요</p>
          <button className="btn-primary" onClick={goList}>
            제휴 가게 둘러보기
          </button>
        </div>
      ) : (
        <>
          <p className="subpage-desc">최근에 연 순서예요 · 이 기기에만 저장돼요</p>
          <div className="store-list" ref={listRef}>
            {list.map((s) => (
              <StoreRow key={s.id} flipKey={s.id} store={s} base={base} {...rowProps(s)} />
            ))}
          </div>
        </>
      )}
    </SubPage>
  );
}

function GuideScreen({ updatedAt, onClose, leaving, onReport, onOpenPrivacy }) {
  return (
    <SubPage title="공지 · 이용 안내" onClose={onClose} leaving={leaving}>
      <div className="guide">
        <section>
          <h2>제휴모아는요</h2>
          <p>
            총학생회와 단과대학 학생회가 인스타그램 · 카카오톡에 따로 올리는 제휴 공지를 한곳에 모아, <b>지금 내 조건으로 받을 수 있는 혜택</b>만
            보여 드려요.
          </p>
        </section>

        <section>
          <h2>조건 설정 (누구랑 가요?)</h2>
          <ul>
            <li>
              <b>총학생회 제휴</b>는 ERICA 학생이면 누구나 받아요.
            </li>
            <li>
              <b>단과대 제휴</b>는 같이 간 사람이 <b>모두 그 단과대 학생</b>일 때만 보여요. 다른 단과대 친구와 가면 목록에서 빠져요.
            </li>
            <li>인원이 필요한 혜택(예: 2명 이상)은 인원이 모자라면 흐리게 보이고, 몇 명이 더 필요한지 알려 드려요.</li>
          </ul>
        </section>

        <section>
          <h2>택 1</h2>
          <p>
            <span className="badge-pick">택 1</span> 표시가 있는 가게는 혜택 중 <b>하나만</b> 골라 받을 수 있어요.
          </p>
        </section>

        <section>
          <h2>받는 법</h2>
          <ul>
            <li>주문할 때 학생증(모바일 학생증 포함)을 보여 주세요.</li>
            <li>매장 사정으로 혜택이 바뀔 수 있어요. 못 받았다면 상세 맨 아래에서 제보해 주세요.</li>
          </ul>
        </section>

        <section>
          <h2>거리 · 위치</h2>
          <ul>
            <li>거리는 정문 · 후문 · 내 위치에서 잰 직선거리예요. 실제 걷는 길은 더 길 수 있어요.</li>
            <li>'대략적인 위치'로 표시된 가게는 아직 현장 확인 전이에요.</li>
            <li>길찾기는 네이버 지도(도보)로 이어져요.</li>
          </ul>
        </section>

        <section>
          <h2>정보 기준</h2>
          <ul>
            <li>
              제휴 데이터는 <b>{updatedAt ? formatDate(updatedAt) : "-"}</b> 기준이에요.
            </li>
            <li>제휴 기간이 지난 가게는 자동으로 목록에서 빠져요.</li>
            <li>
              즐겨찾기 · 최근 본 가게 · 조건은 이 기기에만 저장돼요. 자세한 내용은{" "}
              <button className="inline-link" onClick={onOpenPrivacy}>
                개인정보 처리방침
              </button>
              에 있어요.
            </li>
          </ul>
        </section>

        <button className="btn-primary" onClick={onReport}>
          새 제휴 · 틀린 정보 제보하기
        </button>
      </div>
    </SubPage>
  );
}

/* 내 제보 내역 #/reports
   이 기기에서 보낸 제보 기록 (src/lib/report.js). 보관 중인 제보는 여기서 바로 다시 보낼 수 있어요. */
const REPORT_STATUS = {
  sent: "보냄",
  queued: "보관 중 · 다음에 보내요",
  failed: "보내지 못했어요",
};

function ReportsScreen({ stores, onClose, leaving, onReport, showToast }) {
  const list = useMyReports();
  const queued = list.filter((r) => r.status === "queued").length;
  const [sending, setSending] = useState(false);
  const nameOf = (r) => r.storeName || (r.storeId && (stores.find((s) => s.id === r.storeId) || {}).name) || "가게를 정하지 않은 제보";

  const resend = async () => {
    if (sending) return;
    if (!navigator.onLine) {
      showToast("인터넷에 연결되지 않았어요. 연결한 뒤 다시 눌러 주세요");
      return;
    }
    setSending(true);
    const n = await flushReports();
    setSending(false);
    showToast(n > 0 ? `보관해 둔 제보 ${n}건을 보냈어요` : "아직 보낼 수 없어요. 다음에 앱을 열 때 다시 보내요");
  };

  return (
    <SubPage title="내 제보 내역" onClose={onClose} leaving={leaving}>
      {list.length === 0 ? (
        <div className="empty" style={{ paddingTop: 96 }}>
          <div className="empty-icon gray">
            <Icon name="info" size={28} />
          </div>
          <h2>아직 보낸 제보가 없어요</h2>
          <p>혜택을 못 받았거나 정보가 달랐다면 알려 주세요</p>
          <button className="btn-primary" onClick={onReport}>
            제휴 정보 제보하기
          </button>
        </div>
      ) : (
        <>
          <p className="subpage-desc">이 기기에서 보낸 제보예요. 적은 내용은 보내고 나면 기기에 남기지 않아요.</p>
          {queued > 0 && (
            <div className="resend">
              <p>
                <b>보관 중인 제보 {queued}건</b>
                <small>인터넷이 연결되면 앱을 열 때 자동으로 보내요</small>
              </p>
              <button onClick={resend} disabled={sending}>
                {sending ? "보내는 중…" : "지금 다시 보내기"}
              </button>
            </div>
          )}
          <ul className="report-list">
            {list.map((r) => (
              <li key={r.id} className="report-item">
                <div className="ri-main">
                  <b>{nameOf(r)}</b>
                  <span>{reasonLabel(r.reason)}</span>
                </div>
                <div className="ri-side">
                  <time dateTime={r.day}>{formatDate(r.day)}</time>
                  <span className={`ri-status is-${r.status}`}>{REPORT_STATUS[r.status]}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="subpage-foot">
            <button className="btn-line" onClick={onReport}>
              새로 제보하기
            </button>
          </div>
        </>
      )}
    </SubPage>
  );
}
