/* 제보 시트
   상세의 '잘못된 정보 제보하기'(store 있음)와 마이 페이지의 '제휴 정보 제보하기'(store 없음)에서 열려요.
   아래에서 올라오는 시트: 지금 화면을 떠나지 않고 짧게 끝내는 일이라 엄지가 닿는 아래쪽에 둬요 (M13) */

function ReportSheet({ store, onClose, onDone }) {
  const reasons = store ? REPORT_REASONS.store : REPORT_REASONS.general;
  const [reason, setReason] = useState(null);
  const [memo, setMemo] = useState("");
  const [storeName, setStoreName] = useState("");
  const [sending, setSending] = useState(false);

  // '기타'와 '새 제휴'는 무엇인지 글로 적어야 알아볼 수 있어요
  const needMemo = reason === "etc" || reason === "new";
  const ready = reason && (!needMemo || memo.trim().length >= 2) && !sending;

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
    onDone(result);
  };

  return (
    <>
      <div className="dim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="report-title">
        <div className="sheet-grip" aria-hidden="true" />
        <div className="modal-head">
          <h2 id="report-title">{store ? "잘못된 정보 제보" : "제휴 정보 제보"}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="닫기">
            <Icon name="x" size={18} />
          </button>
        </div>
        <p className="modal-desc">
          {store ? (
            <>
              <b>{store.name}</b> 정보 중 무엇이 달랐나요? 운영진이 확인하고 고칠게요.
            </>
          ) : (
            "새 제휴나 틀린 정보를 알려 주시면 운영진이 확인하고 반영할게요."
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
            <input value={storeName} maxLength={60} onChange={(e) => setStoreName(e.target.value)} placeholder="예: 원조감자탕 일미집" />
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
          이름 · 연락처 같은 개인 정보는 적지 마세요. 보낸 내용은 운영진에게 그대로 전달돼요.
        </p>

        <button className="btn-primary" disabled={!ready} onClick={submit}>
          {sending ? "보내는 중…" : "제보 보내기"}
        </button>
      </div>
    </>
  );
}
