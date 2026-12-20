# 제휴모아 · JehyuMoa

**한양대학교 ERICA 학생을 위한 학생회 제휴 정보 모아보기 서비스**

2026학년도 2학기 「모바일 앱 개발」 수업 팀 프로젝트입니다.
총학생회와 단과대학 학생회의 제휴 정보를 한곳에서 확인하고, 자신의 소속과 함께 방문하는 인원에 맞는 혜택을 찾아볼 수 있는 서비스를 기획하고 있습니다.

## 서비스 목표

흩어져 있는 학생회 제휴 정보를 모아, 내가 받을 수 있는 혜택과 이용 조건을 쉽게 확인하도록 돕습니다.

## 기획 배경

학생회 제휴 정보를 확인할 때는 다음과 같은 탐색 과정이 필요합니다.

- **인스타그램**에서 학교 또는 단과대학 학생회 계정을 찾고, 게시물을 스크롤한 뒤 여러 장의 안내 이미지를 넘겨 봅니다.
- **카카오톡 학과 공지방**에서 제휴 키워드를 검색하고 관련 공지를 확인합니다. 오래된 이미지의 경우 보관 상태에 따라 다시 열기 어려울 수 있습니다.
- 총학생회와 단과대학 학생회가 제공하는 제휴를 비교하려면 각 채널을 따로 확인해야 합니다.

제휴모아는 이 과정에서 분산되어 있는 매장, 혜택, 적용 대상, 이용 조건을 함께 보여주는 것을 목표로 합니다.

## 주요 기능

아래 항목은 기획 및 Figma 프로토타입 기준이며, 앱 구현 범위는 개발 과정에서 구체화합니다.

| 기능 | 내용 |
| --- | --- |
| 제휴 목록 | 여러 학생회의 제휴 매장과 혜택을 한곳에서 확인 |
| 카테고리 탐색 | 원하는 업종을 선택해 제휴 목록 탐색 |
| 검색 | 매장명이나 혜택 키워드로 필요한 정보 탐색 |
| 소속 설정 | 사용자의 단과대학을 선택해 적용 가능한 제휴 확인 |
| 동행 조건 설정 | 함께 방문하는 인원과 단과대학 구성을 설정 |
| 제휴 상세 | 매장별 혜택, 적용 대상, 이용 조건 확인, 위치 미리보기 → 지도에서 보기 |
| 영업 · 시간 조건 | 요일별 영업시간 · 휴무일, '오후 6시부터' 같은 시간 조건 혜택을 지금 받을 수 있는지 쿠폰에 표시 |
| 홈 화면에 추가 | 웹앱 설치(manifest) · 마지막으로 받은 앱과 제휴 정보를 오프라인에서도 보기 (서비스 워커) |
| 제보 | 상세에서 잘못된 제휴 정보를, 마이 페이지에서 새 제휴를 운영팀에게 제보 (GitHub 이슈로 전달) |
| 마이 페이지 | 내 조건 · 즐겨찾기 · 최근 본 가게 · 내 제보 내역, 홈 화면에 추가(설치), 이 기기 데이터 지우기, 개인정보 처리방침 · 오픈소스 라이선스 |
| 지도보기 | 지도가 화면 전체를 쓰는 실제 지도(네이버 지도 · 키가 없으면 OpenStreetMap). 처음 열면 조건에 맞는 가게 전부와 정문이 한눈에 보이게 맞춤, 정문 · 한대앞역 · 중앙역 이름표, 위에 뜬 얇은 머리(검색 · 조건 · 업종), 겹치는 가게는 숫자 묶음(누르면 묶인 가게를 카드로 모두), 카드에서 바로 길찾기(네이버 지도 도보) · 상세 보기, 아래 엄지 줄(목록 시트 · 학교 주변 전체 보기 · 내 위치), 끌어 내려 닫는 목록 시트, 마우스에서는 확대 · 축소 버튼, 핀 키보드 선택 |

## 기본 사용 흐름

1. 홈에서 제휴 매장과 혜택을 확인합니다.
2. 소속 단과대학을 선택합니다.
3. 필요하면 함께 방문하는 인원과 소속을 설정합니다.
4. 카테고리 또는 검색으로 원하는 제휴를 찾습니다.
5. 상세 화면에서 적용 대상과 이용 조건을 확인합니다.
6. 지도보기나 네이버 지도 길찾기로 매장 위치를 확인합니다.

## 대상 사용자

- **주요 사용자** — 한양대학교 ERICA 학생 중 교내 학생회 제휴 혜택을 확인하고 이용하려는 학생
- **사용 상황** — 학교 주변 매장을 고르거나, 다른 단과대학 친구와 함께 방문하기 전에 받을 수 있는 혜택과 조건을 확인할 때

## 개발 방식

수업 예제와 동일하게 **React 18 + ReactDOM 18 + Babel Standalone**을 사용합니다.
HTML에서 CDN으로 라이브러리를 불러오고, `type="text/babel"`로 작성한 JSX를 브라우저에서 변환하여 실행합니다.

| 기술 | 용도 |
| --- | --- |
| HTML | React를 표시할 `root` 요소, 라이브러리 연결, 첫 그림(스플래시) |
| React 18.3.1 | 화면 컴포넌트와 상태 관리 (jsDelivr · 버전 고정 · `production.min`) |
| ReactDOM 18.3.1 | `ReactDOM.createRoot`를 통한 화면 렌더링 (jsDelivr · 버전 고정 · `production.min`) |
| Babel Standalone 8.1.8 | 브라우저에서 JSX 변환. `src/boot.js`가 JSX만 바꾸는 프리셋 `"jsx"`를 등록하고, 모든 JSX 태그에 `data-presets="jsx"`를 붙여요. 배포 주소에서는 변환할 때 소스맵을 만들지 않고 줄 번호 · 파일 이름만 남겨요 (Live Server에서는 소스맵 그대로) |
| CSS | 모바일 화면 레이아웃과 스타일 |
| 서비스 워커 (`sw.js`) · 웹 앱 매니페스트 | 홈 화면에 추가(설치) · 한 번 연 뒤에는 인터넷이 끊겨도 마지막 제휴 정보로 열기 |
| 네이버 지도 API v3 | 지도보기 화면의 실제 지도 (`NAVER_MAP_CLIENT_ID`가 있을 때 · 필요할 때만 불러와요) |
| Leaflet 1.9.4 | 네이버 키가 없거나 인증에 실패할 때 쓰는 지도 (OpenStreetMap 데이터 · 기본 타일 · API 키 불필요). `index.html`에 넣지 않고 `src/lib/maps.js`가 필요할 때 jsDelivr에서 버전 고정 + 무결성 값(SRI)으로 불러와요. 네이버 키가 없으면 첫 화면을 그린 뒤 한가할 때 미리 받아 둬서 지도 탭은 바로 열려요 (데이터 절약 모드면 지도를 열 때 받아요). 네이버 키가 있으면 네이버 SDK도 미리 받지 않고 지도를 볼 때 받아요 |

### 기본 파일 구성

```text
JehyuMoa/
├── index.html          # React·ReactDOM·Babel 로딩, 스플래시(첫 그림), root 요소, 스크립트 순서 (지도 라이브러리는 maps.js가 필요할 때 불러와요)
├── app.js              # 앱 조립: 상태 · 해시 라우팅 · 화면 연결 (마지막에 실행)
├── style.css           # 화면 스타일
├── sw.js               # 서비스 워커: 오프라인에서도 마지막 데이터로 열기 (src/boot.js가 등록)
├── manifest.webmanifest # 홈 화면 앱 이름 · 아이콘 · 시작 주소
├── config.example.js   # 설정 템플릿 (복사해서 config.js로 · config.js는 깃 제외)
├── api/config.js       # Vercel 배포용: 환경변수로 config.js 내용을 만들어 줘요
├── api/report.js       # Vercel 배포용: 제보를 받아 GitHub 이슈로 만들어요
├── vercel.json         # /config.js 요청을 api/config로 보내기, sw.js · 사진 캐시 헤더
├── src/
│   ├── boot.js         # JSX가 아닌 일반 스크립트: Babel "jsx" 프리셋 등록 · 열리지 않을 때 안내 · 서비스 워커 등록
│   ├── core.js         # React 훅, 로컬 설정 (JSX 파일 중 가장 먼저)
│   ├── data/           # constants.js (단과대 · 업종 · 정렬 · 거리 기준)
│   ├── lib/            # storage · motion(퇴장 · 정렬 모션 · 시트 끌어서 닫기) · geo(거리) · maps(지도 엔진: 네이버 지도/OSM · 필요할 때 불러오기 · 바뀐 핀만 고치기) · condition(조건) · hours(영업) · search(한글 검색) · sort · router · data(데이터 불러오기·검사) · report(제보 보내기 · 보관)
│   ├── components/     # common(아이콘·매장 줄·탭 등) · SortMenu · ConditionModal · Splash(스플래시 퇴장) · ReportSheet · DemoPanel(PC 시연)
│   └── screens/        # ListScreen · MapScreen · FavoritesScreen · MyScreen · DetailScreen · SubPages(최근 본 가게 · 이용 안내 · 내 제보 내역) · LegalPages(개인정보 처리방침 · 오픈소스 라이선스)
├── data/stores.json    # 제휴 가게 · 혜택 데이터 (입력 방법: docs/data-guide.md)
├── images/             # 아이콘(icons) · 지도 핀(map) · 가게 사진(stores · WebP) · 앱 아이콘과 공유 이미지(app)
├── docs/               # 설계 근거 문서
└── README.md
```

#### 화면 주소 (해시 라우팅)

| 주소 | 화면 |
| --- | --- |
| `#/list` | 목록 (기본) |
| `#/map` | 지도보기 |
| `#/map/:id` | 그 가게 핀을 고른 지도보기 (상세의 '지도에서 보기') |
| `#/favorites` | 즐겨찾기 |
| `#/my` | 마이 페이지 |
| `#/store/:id` | 매장 상세 (예: `#/store/ilmi`) |
| `#/recent` | 최근 본 가게 (마이 페이지에서) |
| `#/guide` | 공지 · 이용 안내 (마이 페이지에서) |
| `#/reports` | 내 제보 내역: 이 기기에서 보낸 제보와 보관 중인 제보 다시 보내기 (마이 페이지에서) |
| `#/privacy` | 개인정보 처리방침 (마이 페이지 · 이용 안내 · 제보 시트에서) |
| `#/licenses` | 오픈소스 라이선스 (마이 페이지에서) |

라이브러리 없이 주소의 `#` 뒤를 화면으로 써서 Live Server 같은 정적 서버에서도 새로고침 · 뒤로가기 · 링크 공유가 됩니다.

#### 스크립트 순서

모든 JSX 파일은 `type="text/babel"`로 불러오고 Babel Standalone이 위에서부터 순서대로 실행합니다. 모듈(import) 없이 앞 파일에서 만든 이름을 뒤 파일이 쓰므로, 새 파일을 추가할 때는 `index.html`의 순서(core → data → lib → components → screens → app.js)를 지켜 주세요. 새 태그에도 `data-presets="jsx"`를 붙입니다.

모든 파일이 한 전역 공간을 같이 써서, 파일 맨 위의 `const` · `let` · `class` 이름이 다른 파일과 겹치면 뒤 파일 전체가 실행되지 않습니다(재선언 오류). 새 이름을 만들 때는 다른 파일에 같은 이름이 없는지 검색해 주세요.

`index.html`에서 라이브러리와 앱 코드를 다음과 같이 연결합니다 (실제 파일은 `integrity` 값과 스플래시 · 공유 미리보기 태그까지 들어 있어요).

```html
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="preload" href="data/stores.json" as="fetch" crossorigin>
  <!-- 버전 고정 + 무결성 값(SRI) + defer(HTML 읽기를 막지 않아 스플래시가 먼저 그려져요) -->
  <script defer src="https://cdn.jsdelivr.net/npm/react@18.3.1/umd/react.production.min.js" integrity="sha384-…" crossorigin="anonymous"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/react-dom@18.3.1/umd/react-dom.production.min.js" integrity="sha384-…" crossorigin="anonymous"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/@babel/standalone@8.1.8/babel.min.js" integrity="sha384-…" crossorigin="anonymous"></script>
  <script defer src="src/boot.js"></script> <!-- Babel 바로 다음: "jsx" 프리셋 등록 -->
  <style>/* 스플래시 그리기 (첫 그림) */</style>
  <!-- 지도(Leaflet · 네이버 지도 SDK)는 여기 넣지 않아요: src/lib/maps.js가 필요할 때 불러와요 -->
</head>
<body>
  <div id="splash" class="splash">…로고 SVG · 제휴모아…</div>
  <link rel="stylesheet" href="style.css">
  <div id="root"></div>
  <script defer src="config.js" onerror="window.JEHYUMOA_CONFIG = window.JEHYUMOA_CONFIG || {}"></script>
  <script type="text/babel" data-presets="jsx" src="src/core.js"></script>
  <!-- … src/ 파일들 (index.html 순서 참고) … -->
  <script type="text/babel" data-presets="jsx" src="app.js"></script>
</body>
```

- React는 경고 문구를 뺀 `production.min` 파일입니다. 개발 중에 React의 자세한 경고를 보고 싶으면 두 주소의 `production.min`을 `development`로 바꾸고 `integrity` 속성을 지워 주세요 (파일이 달라 무결성 값이 맞지 않아요).
- CDN 주소의 버전을 바꾸면 `integrity` 값도 새로 계산해야 합니다: npm 패키지의 같은 파일로 `openssl dgst -sha384 -binary 파일 | openssl base64 -A`

#### 첫 화면 성능

Babel Standalone은 화면을 그리기 전에 모든 JSX를 브라우저에서 변환해야 해서 첫 화면이 늦기 쉽습니다. 빌드 없이 할 수 있는 만큼 줄였습니다.

| 한 일 | 효과 |
| --- | --- |
| 스플래시를 HTML · 작은 CSS로 `index.html`에 넣고, 라이브러리는 `defer`, 글꼴 CSS는 화면을 막지 않게 | JS를 받기 전, 첫 그림부터 로고가 그려져요 (전에는 Babel 변환이 끝날 때까지 흰 화면) |
| Babel 프리셋을 JSX만(`"jsx"`) · Babel 8.1.8 고정 | 기본 설정(react + env)보다 변환이 약 4배 빨라요. 전에는 버전 없이 불러서 받을 때마다 다른 버전이 올 수 있었어요 |
| React · ReactDOM `production.min` · 지도 라이브러리는 첫 그림 뒤에 | 처음 받는 JS가 약 3.75MB → 2.80MB (지도 라이브러리 포함 · 첫 그림 전에는 2.65MB) |
| 제휴 데이터 · JSX 파일 `preload` | Babel을 받는 동안 데이터와 JSX 파일도 같이 받아 둬요 (Babel은 자기를 다 받은 뒤에야 JSX 파일을 요청해요) |
| 가게 사진 WebP (목록 · 핀은 192px 정사각형, 상세는 원본 크기) | 사진 약 905KB → 122KB(첫 화면에서 받는 양) |
| 서비스 워커 | 다시 열 때 라이브러리 · 사진은 기기에서 바로, 인터넷이 끊겨도 마지막 데이터로 열려요 |

Playwright로 같은 방법으로 잰 값 (390×844 모바일 화면, 서비스 워커 없이 처음 방문, 다섯 번 잰 가운데 값). '느린 휴대폰'은 요청마다 120ms 지연 · 1.6MB/s · CPU 4배 느리게를 흉내 낸 값입니다. 실제 기기 · 네트워크에서는 숫자가 달라요.

| 재는 것 | 바꾸기 전 (PC) | 바꾼 뒤 (PC) | 바꾸기 전 (느린 휴대폰) | 바꾼 뒤 (느린 휴대폰) |
| --- | --- | --- | --- | --- |
| 첫 그림 (first-contentful-paint) · 스플래시가 보이기 시작 | 0.93초 | 0.04초 | 5.25초 | 0.49초 |
| JSX 받기 · 변환 · 실행 (첫 파일 ~ 마지막 파일) | 0.64초 | 0.29초 | 2.45초 | 1.20초 |
| 앱 화면(하단 탭)이 나타남 | 0.99초 | 0.51초 | 5.60초 | 3.76초 |
| 스플래시가 끝남 (로고 그리기 1.2초 + 날아가기 포함) | 2.54초 | 1.73초 | 7.21초 | 4.32초 |

같은 Babel(8.1.8)로 27개 JSX 파일(176KB)만 변환한 시간: 기본 설정(react + env) 474ms → `"jsx"` 114ms (CPU 4배 느리게: 2,303ms → 571ms).

### 설정 파일 (환경변수)

빌드 없이 브라우저에서 실행하므로 `.env` 대신 `config.js`를 설정 파일로 씁니다.

```bash
cp config.example.js config.js   # 그다음 config.js에 값 입력
```

- `config.js`는 `.gitignore`에 있어 깃에 올라가지 않습니다. 템플릿은 `config.example.js`입니다.
- 브라우저에서 보이는 값이므로 **도메인 제한이 걸린 공개용 키만** 넣고, 비밀 키는 넣지 않습니다.
- 파일이 없어도 앱은 기본값(키가 필요 없는 OpenStreetMap 지도)으로 동작합니다.

| 설정 이름 | 넣는 값 | 비어 있으면 |
| --- | --- | --- |
| `NAVER_MAP_CLIENT_ID` | 네이버 클라우드 Maps Application의 **Client ID** | OpenStreetMap 지도 |
| `DATA_URL` | 제휴 데이터 JSON 주소 (선택 · 바꾸면 `index.html`의 `<link rel="preload" href="data/stores.json">` 줄도 같은 주소로 고치거나 지워요) | `data/stores.json` |
| `REPORT_URL` | 제보를 보낼 주소 (선택 · POST JSON) | `/api/report` |
| `CONTACT_EMAIL` | 개인정보 처리방침에 보여 줄 운영팀(개인정보 보호책임자) 연락 이메일 — **공개 배포에는 필수** (개인정보 보호법상 연락처 · 사이트에 공개돼요) | 처리방침이 앱의 '제휴 정보 제보하기'로 안내 (답받을 이메일을 적게 해요) · 배포 함수 로그에 경고가 남아요 |

**제보 받기 (Vercel 환경변수 · 비밀 값이라 config.js에는 넣지 않아요)**

| 설정 이름 | 넣는 값 |
| --- | --- |
| `REPORT_GITHUB_TOKEN` | 이슈를 만들 수 있는 GitHub fine-grained 토큰 (대상 저장소 · Issues: Read and write 권한만) |
| `REPORT_GITHUB_REPO` | 제보 이슈를 만들 저장소 `owner/name` — 제보 내용이 공개되지 않게 **비공개 저장소여야 해요** (공개 · internal 저장소면 제보를 받지 않고 503을 돌려줘요) |

둘 중 하나라도 없거나 로컬 Live Server처럼 `/api/report`가 없으면, 앱은 제보를 기기에 보관했다가 다음에 앱을 열 때 다시 보내요.

**제보 보관 · 삭제 (운영)** — 개인정보 처리방침(3 · 6 · 7번)이 약속한 대로 지켜 주세요.

- 저장소 관리자가 한 달에 한 번, 받은 지 1년이 지난 `제보` 이슈를 이슈 화면 오른쪽 아래 **Delete issue**로 삭제해요. 닫기(Close)만 하면 그대로 남아 있어요.
- 내용에 이름 · 연락처 같은 개인정보가 있으면 고치지 말고 처리한 뒤 바로 삭제해요. 이미 고쳤다면 본문의 **edited ▾** 수정 기록에서 그 버전을 **Delete revision**으로 지워요 (GitHub는 고치기 전 내용을 수정 기록에 남겨요).
- 삭제 요청(처리방침 8번)을 받으면 날짜 · 가게 · 내용으로 이슈를 찾아 바로 삭제해요.
- 이슈 삭제에는 저장소 관리자 권한이 필요해요. 자동으로 지우고 싶으면 관리자 권한이 있는 별도 토큰을 쓰고, `REPORT_GITHUB_TOKEN`(Issues 권한만)에는 권한을 더하지 마세요.

**배포(Vercel)** 에는 `config.js`가 없으므로 Vercel 프로젝트 → Settings → Environment Variables에 같은 이름으로 넣습니다. `vercel.json`이 `/config.js` 요청을 `api/config.js`로 보내고, 이 함수가 환경변수로 같은 설정을 만들어 줍니다. 값을 바꾼 뒤에는 다시 배포해야 적용됩니다.

**네이버 클라우드 설정** — 콘솔 → Maps → Application 등록에서 **Dynamic Map** API를 선택하고, Web 서비스 URL에 사이트 주소(`https://jehyumoa.vercel.app`, 로컬 `http://127.0.0.1:5500` · `http://localhost:5500`)를 등록한 뒤 인증 정보의 **Client ID**를 씁니다. Client Secret은 넣지 않습니다. 등록하지 않은 주소(예: Vercel 미리보기 주소)에서는 인증이 실패해 자동으로 OpenStreetMap이 나옵니다.

화면은 React 컴포넌트로 나누고, 수업 예제처럼 `React.useState`와 props를 이용해 화면 전환과 사용자 선택을 관리합니다.
앱 파일 추가 후 VS Code의 Live Server 등 로컬 HTTP 서버에서 `index.html`을 실행합니다. CDN 라이브러리를 불러오려면 인터넷 연결이 필요합니다.

**서비스 워커와 개발** — Live Server(`127.0.0.1` · `localhost`)와 https 배포에서는 서비스 워커(`sw.js`)가 등록됩니다. HTML · JS · CSS · JSON은 늘 서버에 먼저 물어보고(network-first) 인터넷이 안 될 때만 저장본을 쓰므로, 파일을 고치고 새로고침하면 바로 반영됩니다. 사진은 저장본을 먼저 보여 주고 뒤에서 새로 받아 두므로 **사진을 바꿀 때는 파일 이름을 바꿔** 주세요 (예: `ilmi-2.webp`). `sw.js` 자체를 고쳤다면 맨 위 `VERSION`을 올립니다. 저장본을 지우려면 브라우저 개발자 도구 → Application → Storage → Clear site data.

## PC 시연 패널

폭이 980px 이상인 화면(PC)에서는 앱 화면 오른쪽 바깥에 작은 **시연 패널**이 보입니다. 휴대폰에서는 보이지 않습니다.
화면 이동 · 가게 열기 · 데이터 지우기처럼 앱 안에서 할 수 있는 일은 앱으로 시연하고, 패널에는 PC에 없는 **가상 내 위치**만 있습니다. 오른쪽 위 ×로 접을 수 있습니다.

- **가상 내 위치**: PC는 GPS가 없거나 학교와 멀어서, 방향 버튼이나 키보드 화살표로 내 위치를 10m씩(Shift를 누르면 50m씩) 움직입니다. 화살표는 패널을 누른 뒤(또는 앱 안에서 아무것도 고르지 않았을 때)에만 위치를 움직이고, 정렬 메뉴 · 상세 스크롤 · 지도 핀을 고른 동안에는 그쪽에 써요. 정문 · 후문으로 바로 이동, 정문에서 거리 확인, '이 위치 기준 가까운 순'으로 목록 정렬까지 시연할 수 있습니다. 켜 두면 지도가 내 위치를 따라갑니다.

시연 데이터를 처음 상태로 되돌리려면 앱의 **마이 페이지 › 이 기기 데이터 › 이 기기의 제휴모아 데이터 모두 지우기**를 씁니다.

## 프로젝트 현황

- 서비스 기획 및 화면 흐름을 정리하고 Figma 프로토타입을 제작했습니다.
- 개발 방식은 React 18·ReactDOM 18·Babel Standalone의 CDN 로딩으로 정했습니다.
- Figma 11주차 완성본을 기준으로 목 데이터 프로토타입을 구현했습니다. (목록·정렬·거리 기준·조건 설정·즐겨찾기·매장 상세·마이 페이지)
- 목 데이터를 지우고 실제 제휴로 바꿨습니다. 지금은 총학생회와 단과대 학생회 7곳(소융 · 공학 · 첨단융합 · 경상 · 디자인 · 커컬 · LIONS)의 제휴 341건이 들어 있습니다. 약학대학 · 예체능대학 · 글로벌문화통상대학 제휴는 아직 찾지 못했습니다. 가게 데이터는 `data/stores.json` 한 파일에 있고, 입력 방법은 [docs/data-guide.md](docs/data-guide.md)에 정리했습니다.

## 관련 자료

- [서비스 기획서](https://docs.google.com/document/d/1_gLumrR-9czINZB1-0gLUAblNxnNLEYOU1g16LEgbr4/edit)
- [Figma 디자인](https://www.figma.com/design/Q8vCfsnFcPaF39fDQHCOnH?node-id=149-5527)
