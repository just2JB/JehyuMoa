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
| 영업 · 시간 조건 | 요일별 영업시간 · 휴무일, '오후 6시부터' 같은 시간 조건 혜택을 지금 받을 수 있는지 표시 |
| 홈 화면에 추가 | 웹앱 설치(manifest) · 마지막으로 받은 앱과 제휴 정보를 오프라인에서도 보기 (서비스 워커) |
| 제보 | 상세에서 잘못된 제휴 정보를, 마이 페이지에서 새 제휴를 운영진에게 제보 (GitHub 이슈로 전달) |
| 지도보기 | 실제 지도(네이버 지도 · 키가 없으면 OpenStreetMap)에서 제휴 가게와 정문 · 한대앞역 · 중앙역 위치 확인, 겹치는 가게는 숫자 묶음(누르면 확대), 검색 결과 바로가기, 내 위치, 목록 시트, 네이버 지도 길찾기 연결 |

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
| HTML | React를 표시할 `root` 요소와 라이브러리 연결 |
| React 18 | 화면 컴포넌트와 상태 관리 |
| ReactDOM 18 | `ReactDOM.createRoot`를 통한 화면 렌더링 |
| Babel Standalone | 브라우저에서 JSX 변환 |
| CSS | 모바일 화면 레이아웃과 스타일 |
| 네이버 지도 API v3 | 지도보기 화면의 실제 지도 (`NAVER_MAP_CLIENT_ID`가 있을 때 · 필요할 때만 불러와요) |
| Leaflet 1.9 | 네이버 키가 없거나 인증에 실패할 때 쓰는 지도 (OpenStreetMap 데이터 · 기본 타일 · API 키 불필요) |

### 기본 파일 구성

```text
JehyuMoa/
├── index.html          # React·ReactDOM·Babel·Leaflet 로딩, root 요소, 스크립트 순서
├── app.js              # 앱 조립: 상태 · 해시 라우팅 · 화면 연결 (마지막에 실행)
├── style.css           # 화면 스타일
├── config.example.js   # 설정 템플릿 (복사해서 config.js로 · config.js는 깃 제외)
├── api/config.js       # Vercel 배포용: 환경변수로 config.js 내용을 만들어 줘요
├── api/report.js       # Vercel 배포용: 제보를 받아 GitHub 이슈로 만들어요
├── vercel.json         # /config.js 요청을 api/config로 보내기
├── manifest.webmanifest # 홈 화면에 추가: 앱 이름 · 아이콘 (images/app/)
├── sw.js               # 서비스 워커: 오프라인 보관 (파일을 추가하면 SHELL 목록 · VERSION 갱신)
├── src/
│   ├── core.js         # React 훅, 로컬 설정 (가장 먼저)
│   ├── data/           # constants.js (단과대 · 업종 · 정렬 · 거리 기준)
│   ├── lib/            # storage · motion(퇴장 · 정렬 모션) · geo(거리) · maps(지도 엔진: 네이버 지도/OSM) · condition(조건) · hours(영업) · search(한글 검색) · sort · router · data(데이터 불러오기·검사) · report(제보 보내기 · 보관)
│   ├── components/     # common(아이콘·매장 줄·탭 등) · SortMenu · ConditionModal · Splash · ReportSheet · DemoPanel(PC 시연)
│   └── screens/        # ListScreen · MapScreen · FavoritesScreen · MyScreen · DetailScreen · SubPages(최근 본 가게 · 이용 안내)
├── data/stores.json    # 제휴 가게 · 혜택 데이터 (입력 방법: docs/data-guide.md)
├── images/             # 이미지 리소스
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

라이브러리 없이 주소의 `#` 뒤를 화면으로 써서 Live Server 같은 정적 서버에서도 새로고침 · 뒤로가기 · 링크 공유가 됩니다.

#### 스크립트 순서

모든 JSX 파일은 `type="text/babel"`로 불러오고 Babel Standalone이 위에서부터 순서대로 실행합니다. 모듈(import) 없이 앞 파일에서 만든 이름을 뒤 파일이 쓰므로, 새 파일을 추가할 때는 `index.html`의 순서(core → data → lib → components → screens → app.js)를 지켜 주세요.

`index.html`에서 라이브러리와 앱 코드를 다음과 같이 연결합니다.

```html
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div id="root"></div>
  <script type="text/babel" src="src/core.js"></script>
  <!-- … src/ 파일들 (index.html 순서 참고) … -->
  <script type="text/babel" src="app.js"></script>
</body>
```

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
| `DATA_URL` | 제휴 데이터 JSON 주소 (선택) | `data/stores.json` |
| `REPORT_URL` | 제보를 보낼 주소 (선택 · POST JSON) | `/api/report` |

**제보 받기 (Vercel 환경변수 · 비밀 값이라 config.js에는 넣지 않아요)**

| 설정 이름 | 넣는 값 |
| --- | --- |
| `REPORT_GITHUB_TOKEN` | 이슈를 만들 수 있는 GitHub fine-grained 토큰 (대상 저장소 · Issues: Read and write 권한만) |
| `REPORT_GITHUB_REPO` | 제보 이슈를 만들 저장소 `owner/name` — 제보 내용이 공개되지 않게 **비공개 저장소**를 권장해요 |

둘 중 하나라도 없거나 로컬 Live Server처럼 `/api/report`가 없으면, 앱은 제보를 기기에 보관했다가 다음에 앱을 열 때 다시 보내요.

**배포(Vercel)** 에는 `config.js`가 없으므로 Vercel 프로젝트 → Settings → Environment Variables에 같은 이름으로 넣습니다. `vercel.json`이 `/config.js` 요청을 `api/config.js`로 보내고, 이 함수가 환경변수로 같은 설정을 만들어 줍니다. 값을 바꾼 뒤에는 다시 배포해야 적용됩니다.

**네이버 클라우드 설정** — 콘솔 → Maps → Application 등록에서 **Dynamic Map** API를 선택하고, Web 서비스 URL에 사이트 주소(`https://jehyumoa.vercel.app`, 로컬 `http://127.0.0.1:5500` · `http://localhost:5500`)를 등록한 뒤 인증 정보의 **Client ID**를 씁니다. Client Secret은 넣지 않습니다. 등록하지 않은 주소(예: Vercel 미리보기 주소)에서는 인증이 실패해 자동으로 OpenStreetMap이 나옵니다.

화면은 React 컴포넌트로 나누고, 수업 예제처럼 `React.useState`와 props를 이용해 화면 전환과 사용자 선택을 관리합니다.
앱 파일 추가 후 VS Code의 Live Server 등 로컬 HTTP 서버에서 `index.html`을 실행합니다. CDN 라이브러리를 불러오려면 인터넷 연결이 필요합니다.

## PC 시연 패널

폭이 980px 이상인 화면(PC)에서는 앱 화면 오른쪽 바깥에 **시연 패널**이 보입니다. 휴대폰에서는 보이지 않습니다.

- **화면**: 목록 · 지도보기 · 즐겨찾기 · 마이 페이지 바로 가기, 가게를 골라 상세 열기 · 지도에서 보기, 뒤로
- **가상 내 위치**: PC는 GPS가 없거나 학교와 멀어서, 방향 버튼이나 키보드 화살표(Shift = 5배)로 내 위치를 움직입니다. 정문 · 후문 · 가게 앞으로 바로 이동, '이 위치 기준으로 가까운 순'으로 목록 정렬까지 시연할 수 있습니다. 켜 두면 지도가 내 위치를 따라갑니다.
- **모션 느리게(×4)**: 발표에서 [모션 근거](docs/motion.md)를 설명할 때 씁니다.
- **시연 데이터 처음 상태로**: 즐겨찾기 · 최근 본 가게 · 조건 · 제보 기록을 지웁니다.

## 프로젝트 현황

- 서비스 기획 및 화면 흐름을 정리하고 Figma 프로토타입을 제작했습니다.
- 개발 방식은 React 18·ReactDOM 18·Babel Standalone의 CDN 로딩으로 정했습니다.
- Figma 11주차 완성본을 기준으로 목 데이터 프로토타입을 구현했습니다. (목록·정렬·거리 기준·조건 설정·즐겨찾기·매장 상세·마이 페이지)
- 목 데이터는 실제 제휴 정보가 아닌 화면 확인용 예시입니다. 가게 데이터는 `data/stores.json` 한 파일에 있고, 실제 정보 입력 방법은 [docs/data-guide.md](docs/data-guide.md)에 정리했습니다.

## 관련 자료

- [서비스 기획서](https://docs.google.com/document/d/1_gLumrR-9czINZB1-0gLUAblNxnNLEYOU1g16LEgbr4/edit)
- [Figma 디자인](https://www.figma.com/design/Q8vCfsnFcPaF39fDQHCOnH?node-id=149-5527)
