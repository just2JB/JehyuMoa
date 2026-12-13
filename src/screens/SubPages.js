/* 마이 페이지에서 한 단계 안으로 들어가는 화면들
   #/recent 최근 본 가게 · #/guide 이용 안내
   상세처럼 오른쪽에서 들어오고(M3) 왼쪽 위 뒤로 버튼으로 나가요. 뒤에는 마지막 탭이 그대로 있어요. */

function SubPage({ title, onClose, leaving, action, children }) {
  return (
    <div className={`subpage ${leaving ? "is-leaving" : ""}`} role="dialog" aria-label={title}>
      <div className="subpage-bar">
        <button className="back-btn" onClick={onClose} aria-label="뒤로">
          <Icon name="chevron-left" size={24} />
        </button>
        <h1>{title}</h1>
        {action || <span style={{ width: 28 }} />}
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

function GuideScreen({ updatedAt, onClose, leaving, onReport }) {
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
            <li>인원이 필요한 혜택(예: 2명 이상)은 인원이 모자라면 상세에서 흐리게 보여요.</li>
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
            <li>즐겨찾기 · 최근 본 가게 · 조건은 이 기기에만 저장돼요.</li>
          </ul>
        </section>

        <button className="btn-primary" onClick={onReport}>
          새 제휴 · 틀린 정보 제보하기
        </button>
      </div>
    </SubPage>
  );
}
