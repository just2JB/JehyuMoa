/* 개인정보 · 라이선스 (마이 페이지에서 한 단계 안)
   #/privacy 개인정보 처리방침 · #/licenses 오픈소스 라이선스

   처리방침은 실제 코드의 데이터 흐름을 그대로 옮긴 거예요. 아래 코드를 바꾸면 이 글도 같이 고쳐 주세요.
   - 기기 저장: src/lib/storage.js(usePersistentState 키: cond · sort · base · favorites · settings · recent, 앞에 "jehyumoa:")
                src/lib/report.js(reportOutbox · reported)
   - 위치: app.js requestMyPos · src/screens/MapScreen.js watchPosition (메모리에서만, 저장 · 전송 없음)
   - 제보: src/lib/report.js(보내는 필드) → api/report.js(저장하는 필드 · IP 횟수 세기) → GitHub 이슈
   - 외부 서버: index.html(CDN · 글꼴) · src/lib/maps.js(지도 타일 · 네이버 SDK · 미리 받기) · api/config.js(설정)
   - 기기 캐시: sw.js(앱 파일 · 제휴 데이터 · 사진 복사본) · src/lib/data.js(제휴 데이터 저장본 jehyumoa-data) */

const PRIVACY_EFFECTIVE = "2026년 12월 18일";

/** 운영팀 연락처: config.js(배포는 Vercel 환경변수)의 CONTACT_EMAIL. 형식이 맞을 때만 써요 */
function contactEmail() {
  const v = typeof CONFIG.CONTACT_EMAIL === "string" ? CONFIG.CONTACT_EMAIL.trim() : "";
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(v) ? v : "";
}

/** 바깥 링크: 새 탭으로 열고, 열린 페이지가 이 앱을 건드리지 못하게 해요 */
function ExtLink({ href, children }) {
  return (
    <a className="ext-link" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** 접히는 절. 처음에는 접혀 있어 제목만 훑어보고 필요한 절만 펼쳐요 */
function LegalSection({ title, children }) {
  return (
    <details className="legal-sec">
      <summary>
        <span>{title}</span>
        <Icon name="chevron-down" size={16} />
      </summary>
      <div className="legal-body">{children}</div>
    </details>
  );
}

/** 오른쪽 위 '모두 펼치기 / 모두 접기' */
function useExpandAll(boxRef) {
  const [all, setAll] = useState(false);
  const toggle = () => {
    const next = !all;
    (boxRef.current ? boxRef.current.querySelectorAll("details") : []).forEach((d) => (d.open = next));
    setAll(next);
  };
  return [all, toggle];
}

function PrivacyScreen({ onClose, leaving, top, onReport }) {
  const boxRef = useRef(null);
  const [all, toggleAll] = useExpandAll(boxRef);
  const email = contactEmail();
  const contact = email ? (
    <a className="ext-link" href={`mailto:${email}`}>
      {email}
    </a>
  ) : (
    <>
      앱의{" "}
      <button className="inline-link" onClick={onReport}>
        제휴 정보 제보하기
      </button>
      에서 '기타'를 골라 알려 주세요. 답을 받아야 하면 답받을 이메일을 함께 적어 주세요 (그 요청에 답하는 데만 쓰고, 처리한 뒤 제보와
      함께 지워요).
    </>
  );

  return (
    <SubPage
      title="개인정보 처리방침"
      onClose={onClose}
      leaving={leaving}
      top={top}
      action={
        <button className="text-btn" onClick={toggleAll} aria-expanded={all}>
          {all ? "모두 접기" : "모두 펼치기"}
        </button>
      }
    >
      <div className="legal" ref={boxRef}>
        <p className="legal-date">시행일 {PRIVACY_EFFECTIVE}</p>

        <section className="legal-brief" aria-labelledby="privacy-brief">
          <h2 id="privacy-brief">한눈에 보기</h2>
          <ul>
            <li>회원가입이 없어요. 이름 · 학번 · 연락처를 묻지 않아요.</li>
            <li>조건 · 즐겨찾기 · 최근 본 가게는 이 기기에만 저장되고, 마이 페이지에서 바로 지울 수 있어요.</li>
            <li>위치는 거리 계산과 지도 표시에만 기기 안에서 쓰고, 저장하거나 보내지 않아요.</li>
            <li>운영팀이 받아 보관하는 건 직접 보낸 제보뿐이에요 (앱을 열 때 호스팅 서버에 남는 접속 기록은 4 · 6번).</li>
          </ul>
        </section>

        <p className="legal-intro">
          제휴모아 운영팀(이하 '운영팀')은 「개인정보 보호법」 제30조에 따라, 이 앱이 어떤 정보를 왜 · 어디서 · 얼마나 다루는지 알려 드려요.
        </p>

        <LegalSection title="1. 이 기기에만 저장하는 정보">
          <p>
            아래 정보는 이 기기의 브라우저 저장소(localStorage)에 있어요. 못 보낸 제보만 인터넷이 되면 3번처럼 보내고, 나머지는 서버로 보내지 않아서
            운영팀도 볼 수 없어요.
          </p>
          <dl className="legal-dl">
            <dt>조건</dt>
            <dd>내 단과대, 같이 가는 인원과 단과대별 인원 · 받을 수 있는 혜택만 보여 주려고</dd>
            <dt>정렬 · 거리 기준</dt>
            <dd>다음에 열어도 같은 순서로 보여 주려고 ('지금 내 위치'를 골랐다는 설정만 남고 좌표는 남지 않아요)</dd>
            <dt>즐겨찾기</dt>
            <dd>담아 둔 가게 목록</dd>
            <dt>최근 본 가게</dt>
            <dd>상세를 연 가게, 최근 20곳까지</dd>
            <dt>알림 설정</dt>
            <dd>알림은 준비 중이라 켜고 끈 설정만 저장해요</dd>
            <dt>보낸 제보 기록</dt>
            <dd>가게 · 이유 · 보낸 시각 · 제보 번호 · 보낸 상태, 50건까지 · 적은 내용은 남기지 않아요</dd>
            <dt>못 보낸 제보</dt>
            <dd>인터넷이 안 될 때 다시 보내려고 적은 내용을 포함해 20건까지 보관 · 보내면 바로 지워요</dd>
          </dl>
          <p>직접 지울 때까지 남아요. 지우는 방법은 7번에 있어요.</p>
        </LegalSection>

        <LegalSection title="2. 위치 정보">
          <ul>
            <li>
              <b>언제 받나요</b> 거리 기준으로 '지금 내 위치'를 고를 때(고른 뒤에는 앱을 열 때마다), 지도에서 내 위치 버튼을 누를 때 받아요. 처음에는
              브라우저가 권한을 물어요. 이미 허용했다면 지도 탭을 보는 동안 위치를 이어서 받아 파란 점을 옮겨요.
            </li>
            <li>
              <b>어디에 쓰나요</b> 가게까지 거리 계산과 지도 위 내 위치 표시에만, 이 기기 안에서 써요.
            </li>
            <li>
              <b>저장 · 전송</b> 좌표는 저장하지 않고 어떤 서버로도 보내지 않아요. 앱을 닫으면 사라져요.
            </li>
            <li>
              지도를 내 위치 근처로 옮기면 그 지역의 지도 그림을 지도 서버(4번)에서 받아요. 그래서 지도 서버는 어느 지역 지도를 받았는지는 알 수
              있어요.
            </li>
            <li>
              <b>끄는 법</b> 브라우저나 휴대폰 설정에서 이 사이트의 위치 권한을 꺼요. 꺼도 정문 · 후문 기준으로 모든 기능을 쓸 수 있어요.
            </li>
          </ul>
        </LegalSection>

        <LegalSection title="3. 제보할 때 보내는 정보">
          <p>'제보 보내기'를 직접 누를 때만 보내요.</p>
          <dl className="legal-dl">
            <dt>보내는 항목</dt>
            <dd>가게 이름과 가게 id, 제보 이유, 직접 적은 내용(300자까지)</dd>
            <dt>저장하는 곳</dt>
            <dd>운영팀 GitHub 비공개 저장소의 이슈. 가게 이름 · id, 이유, 받은 시각, 적은 내용을 남겨요.</dd>
            <dt>쓰는 목적</dt>
            <dd>틀린 제휴 정보를 고치고 새 제휴를 반영하려고</dd>
            <dt>남용 막기</dt>
            <dd>
              같은 곳에서 너무 많이 보내지 않게, 보낸 기기의 IP 주소로 서버 메모리에서 10분 동안 횟수를 세요. 10분이 지난 기록은 다음 제보가 올 때
              지우고, 서버가 내려가면 사라져요. 파일이나 데이터베이스에는 저장하지 않아요. 호스팅(Vercel)은 모든 요청의 IP · 브라우저 정보를 자체
              로그에 남겨요(6번).
            </dd>
            <dt>보관 기간</dt>
            <dd>반영을 마치면 이슈를 닫고, 받은 날부터 1년이 지나면 지워요. 지워 달라고 하면 바로 지워요.</dd>
          </dl>
          <p>
            적는 내용에 이름 · 연락처 같은 개인정보는 넣지 마세요. 들어 있으면 운영팀이 확인하는 대로 지워요. 다만 12번에 이메일 연락처가 없어 제보로
            내 권리(8번)를 요청할 때는 답받을 이메일을 적어도 돼요. 그 요청에 답하는 데만 쓰고, 처리한 뒤 제보와 함께 지워요. 인터넷이 없거나 서버가
            15초 넘게 답하지 않으면 이 기기에 보관했다가 다음에 앱을 열 때 다시 보내요.
          </p>
        </LegalSection>

        <LegalSection title="4. 앱을 열 때 오가는 접속 정보">
          <p>
            브라우저는 화면 파일 · 글꼴 · 지도를 받으려고 아래 서버에 접속하고, 이때 <b>IP 주소 · 브라우저 정보(User-Agent) · 요청한 주소</b>가
            전달돼요. 제휴모아는 분석 도구나 광고를 쓰지 않고, 이 접속 기록을 따로 모으지 않아요. 각 회사는 보안과 운영을 위해 자기 처리방침대로
            다뤄요.
          </p>
          <dl className="legal-dl">
            <dt>Vercel (미국)</dt>
            <dd>앱 파일 · 제휴 데이터 · 설정 전달, 제보 받기 · 앱을 열 때마다</dd>
            <dt>jsDelivr (오픈소스 CDN · 여러 나라의 CDN 서버 중 가까운 곳)</dt>
            <dd>React · Babel · Leaflet 라이브러리 · 앱을 열 때 (네이버 지도 키가 설정된 배포에서 Leaflet은 지도를 볼 때)</dd>
            <dt>Google Fonts (Google LLC, 미국)</dt>
            <dd>글꼴 Noto Sans KR · 앱을 열 때</dd>
            <dt>지도 그림</dt>
            <dd>
              OpenStreetMap 재단(영국)의 지도 서버, 네이버 지도 키가 설정된 배포에서는 NAVER Cloud(한국) · 지도 탭이나 상세의 위치 미리보기를
              볼 때. 보고 있는 지역도 함께 전달돼요.
            </dd>
          </dl>
          <p>
            누를 때만 넘어가는 곳도 있어요. '길찾기'는 네이버 지도, '출처'는 학생회 공지(인스타그램), '전화'는 휴대폰 전화 앱으로 열려요. 길찾기
            주소에는 가게 좌표와 이름만 담고 내 위치는 담지 않아요. 넘어간 뒤에는 그 서비스의 처리방침을 따라요. '공유'는 휴대폰의 공유 기능을 써서,
            누구에게 보냈는지 제휴모아는 알 수 없어요.
          </p>
        </LegalSection>

        <LegalSection title="5. 다른 곳에 주지 않아요">
          <p>운영팀은 개인정보를 다른 사람이나 회사에 팔거나 넘기지 않아요. 법령에 따른 수사기관의 정식 요청만 예외예요.</p>
          <p>
            4번의 회사들은 브라우저가 직접 접속해 접속 정보를 받는 곳으로, 운영팀이 정보를 넘기지 않고 각 회사가 자기 처리방침대로 다뤄요. 운영팀이
            처리를 맡기는 곳은 6번에 있어요.
          </p>
        </LegalSection>

        <LegalSection title="6. 처리 위탁과 국외 이전">
          <p>앱 운영을 위해 아래 회사에 처리를 맡기고, 이 회사들의 서버가 외국에 있어 정보가 국외로 옮겨져요.</p>
          <dl className="legal-dl">
            <dt>Vercel Inc. (미국)</dt>
            <dd>
              맡기는 일: 앱 호스팅, 제보를 받는 서버 실행
              <br />
              옮겨지는 정보: 접속 정보(IP 주소 · 브라우저 정보 · 요청 주소), 제보 내용
              <br />
              언제 · 어떻게: 앱을 열거나 제보를 보낼 때 인터넷(HTTPS)으로
              <br />
              보유 기간: Vercel이 정한 접속 기록(로그) 보관 기간 · 운영팀은 이 기록을 따로 내려받거나 모으지 않아요
              <br />
              연락처: <ExtLink href="https://vercel.com/legal/privacy-policy">Vercel 처리방침</ExtLink>에 적힌 개인정보 문의처
            </dd>
            <dt>GitHub, Inc. (미국)</dt>
            <dd>
              맡기는 일: 제보 보관과 처리
              <br />
              옮겨지는 정보: 가게 이름 · id, 제보 이유, 받은 시각, 적은 내용
              <br />
              언제 · 어떻게: 제보를 보낼 때 Vercel 서버가 GitHub API(HTTPS)로
              <br />
              보유 기간: 받은 날부터 1년, 요청하면 바로 삭제
              <br />
              연락처:{" "}
              <ExtLink href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">GitHub 처리방침</ExtLink>에 적힌
              개인정보 문의처
            </dd>
          </dl>
          <p>
            제보를 보내지 않으면 GitHub로 옮겨지지 않아요. 앱을 여는 데 필요한 접속 정보는 거부하면 앱을 쓸 수 없어요.
          </p>
        </LegalSection>

        <LegalSection title="7. 보유 기간과 지우는 방법">
          <ul>
            <li>
              <b>이 기기의 정보</b> 마이 페이지 › 이 기기 데이터에서 최근 본 기록 · 즐겨찾기를 지우거나, 전체 데이터를 지우고 처음 상태(예시 즐겨찾기
              포함)로 되돌릴 수 있어요. 브라우저 설정에서 이 사이트의 데이터를 지워도 모두 사라져요.
            </li>
            <li>
              <b>앱 파일 저장(캐시)</b> 빨리 열고 인터넷이 약할 때도 쓰려고 앱 화면 파일 · 제휴 데이터 · 가게 사진의 복사본을 기기의 캐시 저장소에
              둬요. 개인정보는 들어 있지 않고, 브라우저의 사이트 데이터 삭제로 지워져요.
            </li>
            <li>
              <b>제보</b> 보유 기간이 끝나거나 삭제 요청이 오면 GitHub 이슈를 지워 다시 볼 수 없게 해요.
            </li>
          </ul>
        </LegalSection>

        <LegalSection title="8. 내 권리와 행사 방법">
          <ul>
            <li>내 정보를 보거나 고치거나 지우거나 처리를 멈춰 달라고 언제든 요청할 수 있어요.</li>
            <li>이 기기의 정보는 운영팀이 볼 수 없으니 7번 방법으로 직접 지우면 돼요.</li>
            <li>
              보낸 제보를 지우거나 고치려면 제보한 날짜 · 가게를 적어 12번 연락처로 알려 주세요. 이름을 받지 않아서 날짜 · 가게 · 내용으로 찾아요.
            </li>
            <li>법정대리인이나 위임받은 사람을 통해서도 요청할 수 있어요.</li>
          </ul>
        </LegalSection>

        <LegalSection title="9. 안전하게 지키는 방법">
          <ul>
            <li>모든 통신은 HTTPS로 암호화해요.</li>
            <li>제보를 저장하는 GitHub 토큰은 서버 환경변수에만 두고 이슈 쓰기 권한만 줘요. 브라우저에는 보내지 않아요.</li>
            <li>제보는 운영팀만 볼 수 있는 비공개 저장소에 보관해요.</li>
            <li>받은 제보에서 보이지 않는 문자 · 링크 · 멘션을 정리해 저장해요.</li>
            <li>같은 IP에서 10분에 5건이 넘으면 받지 않아요 (서버마다 따로 세는 최선 노력이에요).</li>
          </ul>
        </LegalSection>

        <LegalSection title="10. 쿠키">
          <p>
            제휴모아는 쿠키를 쓰지 않아요. 1번의 정보는 쿠키가 아니라 기기 저장소(localStorage)에 있어서 서버로 자동 전송되지 않아요.
          </p>
        </LegalSection>

        <LegalSection title="11. 만 14세 미만 아동">
          <p>대학생을 위한 서비스로 만 14세 미만 아동의 개인정보를 받지 않아요. 제보에서 아동의 정보를 알게 되면 바로 지워요.</p>
        </LegalSection>

        <LegalSection title="12. 개인정보 보호책임자">
          <dl className="legal-dl">
            <dt>책임자</dt>
            <dd>제휴모아 운영팀 (한양대학교 ERICA 「모바일 앱 개발」 팀 프로젝트)</dd>
            <dt>연락</dt>
            <dd>{contact}</dd>
          </dl>
        </LegalSection>

        <LegalSection title="13. 권익 침해 구제">
          <p>개인정보 침해로 상담이나 구제가 필요하면 아래 기관에 문의할 수 있어요.</p>
          <dl className="legal-dl">
            <dt>개인정보침해신고센터</dt>
            <dd>
              <ExtLink href="https://privacy.kisa.or.kr">privacy.kisa.or.kr</ExtLink> · 국번 없이 118
            </dd>
            <dt>개인정보분쟁조정위원회</dt>
            <dd>
              <ExtLink href="https://www.kopico.go.kr">www.kopico.go.kr</ExtLink> · 1833-6972
            </dd>
            <dt>대검찰청</dt>
            <dd>
              <ExtLink href="https://www.spo.go.kr">www.spo.go.kr</ExtLink> · 국번 없이 1301
            </dd>
            <dt>경찰청</dt>
            <dd>
              <ExtLink href="https://ecrm.police.go.kr">ecrm.police.go.kr</ExtLink> · 국번 없이 182
            </dd>
          </dl>
        </LegalSection>

        <LegalSection title="14. 바뀐 내용">
          <ul>
            <li>{PRIVACY_EFFECTIVE}: 처음 만들었어요 (지금 버전).</li>
            <li>내용이 바뀌면 시행 7일 전부터 공지 · 이용 안내에 알려 드려요.</li>
          </ul>
        </LegalSection>
      </div>
    </SubPage>
  );
}

/* 오픈소스 라이선스 #/licenses
   버전은 실제로 불러온 라이브러리에서 읽어요 (React.version · Babel.version). Leaflet은 지도를 볼 때 불러와서 고정 버전을 적어요. */
function ossLicenses() {
  const ver = (v) => (v ? ` ${v}` : "");
  return [
    {
      name: `React · ReactDOM${ver(React.version)}`,
      license: "MIT License",
      copyright: "Copyright (c) Facebook, Inc. and its affiliates.",
      url: "https://github.com/facebook/react/blob/v18.3.1/LICENSE",
    },
    {
      name: `Babel Standalone${ver(window.Babel && window.Babel.version)}`,
      license: "MIT License",
      copyright: "Copyright (c) 2014-present Sebastian McKenzie and other contributors",
      url: "https://github.com/babel/babel/blob/main/LICENSE",
    },
    {
      name: "Leaflet 1.9.4",
      license: "BSD 2-Clause License",
      copyright: "Copyright (c) 2010-2023, Volodymyr Agafonkin · Copyright (c) 2010-2011, CloudMade",
      url: "https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE",
    },
    {
      name: "OpenStreetMap 지도 데이터",
      license: "Open Database License (ODbL) 1.0",
      copyright: "© OpenStreetMap 기여자",
      url: "https://www.openstreetmap.org/copyright",
    },
    {
      name: "Noto Sans KR 글꼴",
      license: "SIL Open Font License 1.1",
      copyright: "Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'",
      url: "https://openfontlicense.org/open-font-license-official-text/",
    },
    {
      // 아이콘은 Lucide SVG를 내려받아 색 · 크기를 바꾼 복사본이에요(images/icons/). 라이선스 전문을 같은 폴더에 두고 그 파일을 보여 줘요
      name: "Lucide 아이콘 (색 · 크기를 바꿔 씀)",
      license: "ISC License · 일부 MIT License (Feather)",
      copyright: "Copyright (c) Lucide Contributors 2022 · 일부 Copyright (c) Cole Bemis 2013-2022 (Feather, MIT)",
      url: "images/icons/LICENSE.txt",
    },
    {
      // 오픈소스가 아니라 이용약관을 따르는 지도 서비스예요
      name: "네이버 지도 API v3 (지도 서비스)",
      license: "NAVER Cloud Platform 이용약관",
      copyright: "© NAVER Corp. · 네이버 지도 키가 설정된 배포에서만 써요",
      url: "https://www.ncloud.com/policy/terms/service",
      linkLabel: "이용약관 보기",
    },
  ];
}

function LicensesScreen({ onClose, leaving }) {
  const list = ossLicenses();
  return (
    <SubPage title="오픈소스 라이선스" onClose={onClose} leaving={leaving}>
      <p className="subpage-desc">
        제휴모아가 쓰는 오픈소스 · 데이터 · 지도 서비스예요. 라이브러리는 고치지 않고 그대로 불러오고, 아이콘은 Lucide 아이콘의 색 · 크기를 바꿔
        써요. 고마워요.
      </p>
      <ul className="oss-list">
        {list.map((x) => (
          <li key={x.name}>
            <b>{x.name}</b>
            <span className="oss-license">{x.license}</span>
            <small>{x.copyright}</small>
            <ExtLink href={x.url}>
              {x.linkLabel || "라이선스 전문 보기"}
              <Icon name="external-link" size={14} />
            </ExtLink>
          </li>
        ))}
      </ul>
    </SubPage>
  );
}
