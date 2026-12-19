/* 목록 화면
   #/list */

function ListScreen(props) {
  const { searchQuery, query, category, stores, sort, base, onOpenSort, onOpenCondition, sortBtnRef, rowProps, cond, onResetFilters, noData } = props;
  // 정렬 · 업종 · 조건 · 검색이 바뀌면 줄이 새 자리로 미끄러져 가요 (docs/motion.md M6)
  const listRef = useRef(null);
  useFlip(listRef, stores.map((s) => s.id).join(","));
  return (
    <div className="screen">
      <TopUI {...props} />
      <div className="list-head">
        <h1 className="list-title">
          제휴 가게{" "}
          <em>
            <Bump value={stores.length}>{stores.length}</Bump>곳
          </em>
        </h1>
        <SortButton sort={sort} onClick={onOpenSort} btnRef={sortBtnRef} />
      </div>
      <SortBasis sort={sort} base={base} />
      {stores.length === 0 ? (
        <ListEmpty noData={noData} query={searchQuery ? query.trim() : ""} category={category} cond={cond} onReset={onResetFilters} onOpenCondition={onOpenCondition} />
      ) : (
        <div className="store-list" ref={listRef}>
          {stores.map((s) => (
            <StoreRow key={s.id} flipKey={s.id} store={s} base={base} q={searchQuery} {...rowProps(s)} />
          ))}
        </div>
      )}
    </div>
  );
}

/* 결과가 0곳일 때: 무엇 때문에 비었는지에 맞춰 다음에 할 일을 하나만 권해요 */
function ListEmpty({ noData, query, category, cond, onReset, onOpenCondition }) {
  let title = "지금 조건에 맞는 제휴 가게가 없어요";
  let desc = `${conditionLabel(cond)} 조건에서는 받을 수 있는 제휴가 없어요. 인원이나 소속을 바꿔 보세요.`;
  let action = (
    <button className="btn-primary" onClick={onOpenCondition}>
      조건 바꾸기
    </button>
  );
  if (noData) {
    // 등록된 제휴가 하나도 없을 때 (학기 사이 · 데이터 준비 중): 조건을 바꿔도 소용없으니 버튼 없이 알려요
    title = "지금 진행 중인 제휴가 없어요";
    desc = "학생회 제휴 공지가 올라오면 여기에 모아 보여 드려요.";
    action = null;
  } else if (query) {
    title = `'${query}'에 맞는 제휴 가게가 없어요`;
    desc = "가게 이름 · 메뉴 · 혜택으로 찾아요. 초성(ㅇㅅㅌ)으로도 찾을 수 있어요.";
    action = (
      <button className="btn-primary" onClick={onReset}>
        검색어 지우기
      </button>
    );
  } else if (category !== "전체") {
    title = `지금 조건에 맞는 ${category} 제휴가 없어요`;
    desc = "다른 업종을 보거나, 위의 조건 알약을 눌러 인원 · 소속을 바꿔 보세요.";
    action = (
      <button className="btn-primary" onClick={onReset}>
        모든 업종 보기
      </button>
    );
  }
  return (
    <div className="empty">
      <div className="empty-icon gray">
        <Icon name="search" size={28} />
      </div>
      <h2>{title}</h2>
      <p>{desc}</p>
      {action}
    </div>
  );
}
