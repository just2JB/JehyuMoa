/* 정렬 메뉴 · 거리 기준 모달
   정렬 버튼에서 펼쳐지는 메뉴와 거리 기준 고르기 */

function SortMenu({ sort, base, anchor, onPick, onOpenBase, onClose }) {
  // 열리면 지금 고른 정렬에 포커스, 위 · 아래 화살표로 옮겨 다녀요. 닫히면 정렬 버튼으로 돌아가요
  const boxRef = useRef(null);
  useDialogFocus(boxRef, null, '[aria-checked="true"]');
  const onKeyDown = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(boxRef.current.querySelectorAll("button"));
    const i = items.indexOf(document.activeElement);
    const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next].focus();
  };
  return (
    <>
      <div className="dim" onClick={onClose} />
      <div className="popover" role="menu" aria-label="정렬" tabIndex={-1} ref={boxRef} onKeyDown={onKeyDown} style={{ top: anchor.top, right: anchor.right }}>
        {Object.keys(SORTS).map((key) => (
          <button
            key={key}
            role="menuitemradio"
            aria-checked={sort === key}
            className={`opt ${sort === key ? "is-on" : ""}`}
            onClick={() => onPick(key)}
          >
            <span>
              <b>{SORTS[key].label}</b>
              <small>{SORTS[key].desc(base)}</small>
            </span>
            {sort === key && <Icon name="check" size={24} />}
          </button>
        ))}
        <hr />
        <button className="basis" role="menuitem" onClick={onOpenBase}>
          <span>거리 기준</span>
          <span>{BASES[base].label}</span>
          <Icon name="chevron-right" size={18} />
        </button>
      </div>
    </>
  );
}

function BaseModal({ base, onApply, onClose }) {
  const [pick, setPick] = useState(base);
  const boxRef = useRef(null);
  useDialogFocus(boxRef);
  return (
    <>
      <div className="dim" onClick={onClose} />
      <div className="modal-wrap">
        <div className="modal compact" role="dialog" aria-modal="true" aria-labelledby="base-title" tabIndex={-1} ref={boxRef}>
          <div className="modal-head">
            <h2 id="base-title">거리 기준</h2>
            <button className="icon-btn" onClick={onClose} aria-label="닫기">
              <Icon name="x" size={18} />
            </button>
          </div>
          <p className="modal-desc">어디서부터 가까운 순으로 정렬할까요?</p>
          <div className="radio-list" role="radiogroup">
            {Object.keys(BASES).map((key) => (
              <button
                key={key}
                role="radio"
                aria-checked={pick === key}
                className={`radio-card ${pick === key ? "is-on" : ""}`}
                onClick={() => setPick(key)}
              >
                <Icon name={pick === key ? "radio-on" : "radio-off"} size={20} />
                <span>
                  <b>{BASES[key].label}</b>
                  <small>
                    {BASES[key].desc}
                    {/* 위치를 묻기 전에 어디에 쓰는지 먼저 알려요 (개인정보 처리방침 2번) */}
                    {key === "me" && ". 위치는 이 기기 안에서만 써요"}
                  </small>
                </span>
              </button>
            ))}
          </div>
          <p className="note">
            <Icon name="info" size={16} />
            인기순은 최근 30일 즐겨찾기 수, 가나다순은 가게 이름으로 정해요.
          </p>
          <button className="btn-primary" onClick={() => onApply(pick)}>
            이 기준으로 정렬
          </button>
        </div>
      </div>
    </>
  );
}
