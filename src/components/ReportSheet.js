/* 제보 시트
   상세의 '잘못된 정보 제보하기'(store 있음)와 마이 페이지의 '제휴 정보 제보하기'(store 없음)에서 열려요.
   아래에서 올라오는 시트: 지금 화면을 떠나지 않고 짧게 끝내는 일이라 엄지가 닿는 아래쪽에 둬요 (M13)
   - 손잡이 · 제목 줄을 잡고 아래로 끌어 내리면 닫혀요 (src/lib/motion.js useSheetDrag). 내용은 따로 스크롤돼요
   - 열리면 포커스가 시트 안으로, 닫히면 연 버튼으로 돌아가요 (useDialogFocus) */

function ReportSheet({ store, onClose, onDone, onOpenPrivacy }) {
  const reasons = store ? REPORT_REASONS.store : REPORT_REASONS.general;
  const [reason, setReason] = useState(null);
  const [memo, setMemo] = useState("");
  const [storeName, setStoreName] = useState("");
  const [sending, setSending] = useState(false);
  const drag = useSheetDrag({ onClose });
  useDialogFocus(drag.sheetRef);
  // 보내는 동안 시트를 닫았는지 (닫은 뒤 늦게 끝나도 다른 창을 닫거나 지워진 화면을 고치지 않게)
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // '기타'와 '새 제휴'는 무엇인지 글로 적어야 알아볼 수 있어요.
  // 서버와 같게 보이지 않는 문자를 뺀 길이로 세요 (빼고 나면 비는 내용은 서버가 받지 않아요)
  const needMemo = reason === "etc" || reason === "new";
  const ready = reason && (!needMemo || reportText(memo).length >= 2) && !sending;

  const placeholder =
    {
      ended: "언제부터 안 되는지 알면 적어 주세요 (선택)",
      refused: "어떤 혜택을, 언제 요청했는지 적어 주세요 (선택)",
      benefit: "실제 혜택이 무엇인지 적어 주세요 (선택)",
      condition: "실제 조건이 무엇인지 적어 주세요 (선택)",
      hours: "실제 영업시간을 적어 주세요 (선택)",
      location: "실제 위치(건물 · 층)를 적어 주세요 (선택)",
      new: "가게 이름과 혜택, 공지 링크를 적어 주세요",
      wrong: "어느 가게의 무엇이 틀렸는지 적어 주세요 (선택)",
      app: "어느 화면에서 무엇이 이상했는지 적어 주세요 (선택)",
    }[reason] || "자세한 내용을 적어 주세요";

  const submit = async () => {
    if (!ready) return;
    setSending(true);
    const result = await submitReport({
      storeId: store ? store.id : null,
      storeName: store ? store.name : storeName,
      reason,
      memo,
    });
    // 받지 않은 제보는 시트에 그대로 두고 다시 보낼 수 있게
    if (result === "failed" && alive.current) setSending(false);
    onDone(result, alive.current);
  };

  return (
    <>
      <div className="dim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="report-title" tabIndex={-1} ref={drag.sheetRef}>
        {/* 잡고 끌어 내리는 곳: 손잡이 + 제목 줄 */}
        <div className="sheet-top" {...drag.handleProps}>
          <div className="sheet-grip" aria-hidden="true" />
          <div className="modal-head">
            <h2 id="report-title">{store ? "잘못된 정보 제보" : "제휴 정보 제보"}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="닫기">
              <Icon name="x" size={18} />
            </button>
          </div>
        </div>

        <div className="sheet-body">
          <p className="modal-desc">
            {store ? (
              <>
                <b>{store.name}</b> 정보 중 무엇이 달랐나요? 운영팀이 확인하고 고칠게요.
              </>
            ) : (
              "새 제휴나 틀린 정보를 알려 주시면 운영팀이 확인하고 반영할게요."
            )}
          </p>

          <div className="reason-grid" role="radiogroup" aria-label="제보 이유">
            {reasons.map((r) => (
              <button
                key={r.key}
                role="radio"
                aria-checked={reason === r.key}
                className={reason === r.key ? "is-on" : ""}
                onClick={() => setReason(r.key)}
              >
                {reason === r.key && <Icon name="check-blue-16" size={16} />}
                {r.label}
              </button>
            ))}
          </div>

          {!store && (
            <label className="text-field">
              <span>가게 이름 (선택)</span>
              <input value={storeName} maxLength={60} onChange={(e) => setStoreName(e.target.value)} placeholder="예: 원조감자탕 일미집" autoComplete="off" enterKeyHint="next" />
            </label>
          )}

          <label className="text-field">
            <span>
              자세한 내용 {needMemo ? <em>필수</em> : null}
              <small>
                {memo.length}/{REPORT_MEMO_MAX}
              </small>
            </span>
            <textarea
              value={memo}
              rows={3}
              maxLength={REPORT_MEMO_MAX}
              placeholder={placeholder}
              onChange={(e) => setMemo(e.target.value)}
            />
          </label>

          <p className="note">
            <Icon name="info" size={16} />
            <span>
              이름 · 연락처 같은 개인정보는 적지 마세요 (개인정보 요청에 답을 받아야 할 때만 답받을 이메일을 적어 주세요). 보낸 내용은
              운영팀에게 그대로 전달돼요.{" "}
              {onOpenPrivacy && (
                <button className="inline-link" onClick={onOpenPrivacy}>
                  개인정보 처리방침
                </button>
              )}
            </span>
          </p>

          <button className="btn-primary" disabled={!ready} onClick={submit}>
            {sending ? "보내는 중…" : "제보 보내기"}
          </button>
        </div>
      </div>
    </>
  );
}
