/* 즐겨찾기 화면
   #/favorites */

function FavoritesScreen({ stores, savedCount = stores.length, sort, base, cond, onOpenSort, onOpenCondition, sortBtnRef, rowProps, goList }) {
  // 정렬을 바꾸거나 북마크를 빼면 남은 줄이 새 자리로 미끄러져 가요 (docs/motion.md M6)
  const listRef = useRef(null);
  useFlip(listRef, stores.map((s) => s.id).join(","));
  // 담아 둔 단과대 제휴가 지금 조건(다른 단과대와 같이 감)에 맞지 않으면 숨겨요. 숨긴 걸 숨기지 않고 말해 줘요
  const hidden = Math.max(0, savedCount - stores.length);
  return (
    <div className="screen">
      <div className="page-head">
        <div className="row">
          <h1>
            즐겨찾기 {stores.length > 0 && <em>{stores.length}곳</em>}
          </h1>
          {stores.length > 0 && <SortButton sort={sort} onClick={onOpenSort} btnRef={sortBtnRef} />}
        </div>
        <p>
          {conditionLabel(cond)} 조건으로 받을 수 있는 혜택을 보여요
          {hidden > 0 && stores.length > 0 && ` · ${hidden}곳은 조건이 달라 숨겼어요`}
        </p>
      </div>
      {stores.length === 0 ? (
        hidden > 0 ? (
          <div className="empty">
            <div className="empty-icon gray">
              <Icon name="users" size={28} />
            </div>
            <h2>지금 조건에 맞는 즐겨찾기가 없어요</h2>
            <p>담아 둔 {hidden}곳은 단과대 제휴라 지금 조건에서는 받을 수 없어요. 같이 가는 사람을 바꾸면 다시 보여요.</p>
            <button className="btn-primary" onClick={onOpenCondition}>
              조건 바꾸기
            </button>
          </div>
        ) : (
          <div className="empty">
            <div className="empty-icon">
              <img src="images/icons/bookmark-empty.svg" width="32" height="32" alt="" />
            </div>
            <h2>아직 즐겨찾기한 가게가 없어요</h2>
            <p>목록이나 지도에서 북마크를 누르면 여기에 모여요</p>
            <button className="btn-primary" onClick={goList}>
              제휴 가게 둘러보기
            </button>
          </div>
        )
      ) : (
        <div className="store-list" ref={listRef}>
          {stores.map((s) => (
            <StoreRow key={s.id} flipKey={s.id} store={s} base={base} {...rowProps(s)} />
          ))}
        </div>
      )}
    </div>
  );
}
