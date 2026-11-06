# 업무 규칙 — U14 화면 다듬기·동작 수정

> 입력: `inception/user-stories/stories.md`(US7.1~US7.4, US8.1~US8.4, AC7.1.1~AC8.4.1), `inception/requirements-analysis/requirements.md`(FR7.1~FR7.7, FR8.1~FR8.6, NFR3, NFR7), `inception/units-generation/unit-of-work.md`(U14), `inception/refined-mockups/{mockups.md 0절, design-system-mapping.md 1·2절, accessibility-checklist.md 11번}`, `inception/contract-design/contract-summary.md`(C25, C27, C29, 계약 소유 규칙), `functional-design-questions.md`(Q1~Q4 모두 A), 지금 코드(`src/web/app-shell/{ShellLayout.tsx, registry.ts, visual/}`, `src/web/u2-ingestion/TopBar.tsx`, `src/web/u3-hierarchy-people/{IntentTable.tsx, IntentListPage.tsx, Dashboard.tsx, PeoplePage.tsx}`, `src/web/u1-walking-skeleton/{format.ts, IntentDetailHeader.tsx}`, `src/web/u4-decisions-time/{feed/DecisionFeed.tsx, graph/GraphParts.tsx, DecisionSearchPage.tsx, slots/NumberSlots.tsx, SummaryTab.tsx}`, `src/web/u5-cost/{ShareBars.tsx, CostPage.tsx, slots/CostSlots.tsx}`, `src/web/u8-reports-analytics/SummaryTab.tsx`, `src/web/index.html`, `src/server/http/app.ts`, `src/server/record-reader/state.ts`).

```yaml
rules:
  - id: BR99.1
    statement: 설정 메뉴
    category: policy
    applies_to: 위 표시줄(U2 TopBar)
    trigger: 화면 열기
    logic: >
      위 표시줄 순서: 앱 이름(누르면 대시보드) · 검색(U3) · 데이터 모드 글자와 전환 · [⚙ 설정 ▾] · 마지막 읽은 시각·읽기 문제(이 셋은 U2 칸 하나) · [▶ 시연 시작]·역할(U7, 그대로).
      순서는 앱 틀 등록에 더하는 선택 항목 `topBarOrder`(숫자, 없으면 50 — 메뉴 `order`와 같은 방식, 같은 값은 등록 순서)로 정한다: U3 10, U2 20, U7 30. C13 칸 모양에 선택 필드 하나를 더하는 변경이고 지난 칸 부품은 그대로다.
      시안은 [시연 시작]을 설정 앞에 두었지만 U2 칸이 한 부품이라 설정을 데이터 모드 옆에 둔다(시연 시작은 계속 보임 — AC7.3.1과 맞음). 저장된 언어·테마를 한 번 불러오는 일은 U2 칸 안에 그대로 남는다.
      메뉴는 위 표시줄 영역에 잘리지 않게 화면 기준으로 펼친다(expandToViewport).
      [코드 생성 정정] expandToViewport는 쓰지 않는다: 화면 기준으로 펼치면 메뉴가 `<body>` 바로 아래 그려져 axe `region` 위반이 난다. 위 표시줄은 아무것도 잘라내지 않아 `<header>` 안에서 펼쳐도 잘리지 않는다(끝-끝이 항목이 화면 안에 있음을 확인).
      설정은 Cloudscape ButtonDropdown 하나. 묶음 셋: 언어(한국어 · English — 지금 언어에 체크), 테마(다크 테마 켜기·끄기 체크 항목 하나 — 지금 토글과 같은 두 값, 저장도 같음), [다시 읽기](읽는 중이면 비활성, 이유 글자).
      항목을 고르면 지금 버튼과 같은 동작을 하고 메뉴가 닫히며 포커스는 [⚙ 설정]으로 돌아온다. Esc로 닫으면 같은 곳.
      마지막 읽은 시각과 읽기 문제 경고는 위 표시줄에 작은 글자로 그대로 둔다(뜻·문구 그대로).
      항목 id는 지금 testid를 그대로 쓴다(top-bar-lang-ko·top-bar-lang-en·top-bar-theme·top-bar-reload) — 시험은 메뉴를 여는 한 단계만 더한다
    violation: 화면·끝-끝 시험 실패(AC7.3.1 메뉴 안 세 항목, 데이터 모드·시연 시작 보임, 키보드 열기·닫기·포커스 돌아옴, axe 메뉴 열림)
    source: FR7.5, AC7.3.1
  - id: BR99.2
    statement: 라우트별 문서 제목
    category: policy
    applies_to: 앱 틀 라우트, 상세 화면
    trigger: 라우트 바뀜, 대상 이름 도착, 언어 바뀜
    logic: >
      목록·메뉴 화면: "<화면 이름> — AIDLC Atlas"(화면 이름 = 그 라우트의 메뉴 글자, 예: "추적 — AIDLC Atlas", "인텐트 — AIDLC Atlas").
      상세 화면(인텐트·프로젝트·팀): "<대상 이름> · <화면 이름> — AIDLC Atlas"(예: "주문 내역 내보내기 · 인텐트 — AIDLC Atlas"). 대상 이름이 오기 전, 또는 없는 대상(404)이면 "<화면 이름> — AIDLC Atlas".
      대시보드("/")는 "대시보드 — AIDLC Atlas". 모르는 경로는 "AIDLC Atlas". 언어를 바꾸면 화면 이름도 바뀐다. 대상 이름은 글자 그대로(기록 글자).
      제목을 쓰는 곳은 앱 틀 하나다. 라우트 등록에 선택 항목 titleKey를 더하고(없으면 그 라우트 경로와 같은 메뉴 항목의 글자), 앱 틀이 지금 라우트(지난 라우트 찾기 규칙 — 정확한 경로 먼저, 그다음 패턴)의 화면 이름을 고른다.
      상세 화면은 대상 이름이 오면 앱 틀 문맥에 이름을 알리기만 한다. 라우트가 바뀌면 앱 틀이 알린 이름을 지운다(이전 이름이 남지 않음).
      화면 이름 표: `/` 대시보드, `/explore` 탐색, `/intents` 인텐트, `/intents/:intentKey` 인텐트(상세), `/projects/:key`·`/spaces/:key` 프로젝트·팀(상세), `/decisions`·`/decisions/search` 의사결정, `/cost` 비용, `/reports` 보고, `/trace` 추적, `/plugins` 플러그인, `/documents` 사내 문서, `/people`·`/people/org-assignments` 사람, `/settings` 설정 — 정확한 경로 목록은 코드 생성이 라우트 등록에서 확정한다
    violation: 단위 시험 실패(AC7.3.2 인텐트 상세 제목, AC7.3.4 메뉴 화면 제목, 이름 오기 전, 404, 언어 바꿈)
    source: FR7.6, AC7.3.2, AC7.3.4
  - id: BR99.3
    statement: 파비콘과 첫 화면 콘솔 오류
    category: policy
    applies_to: 정적 파일, index.html, 첫 화면
    trigger: 첫 화면 열기(`npm run serve`)
    logic: >
      같은 출처 SVG 파비콘 하나를 빌드 묶음에 넣고(index.html의 link rel=icon, 빌드가 이름에 해시를 붙임 — 지난 정적 파일의 1년 불변 캐시 규칙과 맞음) 브라우저가 /favicon.ico를 따로 부르지 않게 한다. CSP는 그대로(img-src 'self').
      첫 화면 콘솔 오류의 원인은 코드 생성 때 실제 빌드에서 먼저 확인한다(예상: 파비콘 404). 원인이 다르면 그 원인을 고친다. 끝-끝 시험이 첫 화면(샘플 모드 대시보드)의 콘솔 오류 0건을 지킨다(console error·pageerror·응답 4xx/5xx 모두).
    violation: 끝-끝 시험 실패(AC8.4.1 콘솔 오류 0건, AC7.3.2 파비콘 응답 200)
    source: FR7.6, FR8.6, AC7.3.2, AC8.4.1
  - id: BR99.4
    statement: 사이드바 제목 한 번
    category: policy
    applies_to: 앱 틀 사이드바
    trigger: 화면 열기
    logic: >
      앱 이름은 위 표시줄에만 둔다(누르면 대시보드). 사이드바 머리 제목은 없앤다. 메뉴 항목·순서·활성 표시는 그대로
    violation: 단위 시험 실패(AC7.3.3 앱 이름이 화면에 한 번, 위 표시줄 이름 → 대시보드)
    source: FR7.7, AC7.3.3
  - id: BR100.1
    statement: 인텐트 목록 이름과 소속 경로 이동
    category: policy
    applies_to: 인텐트 표(메뉴 "인텐트" 목록, 팀 상세의 인텐트 표 — U3 IntentTable)
    trigger: 이름·경로 누르기
    logic: >
      이름을 누르면 인텐트 상세 `/intents/:intentKey`(C27, 요약 탭)로 간다. 소속 경로 칸은 조직 › 프로젝트 › 팀 세 링크이고, 각각 그 범위의 탐색 화면(지난 탐색 주소 그대로)으로 간다. 조직 없음 묶음도 같은 방식.
      탐색 화면 안의 인텐트 목록(U1)은 지금 동작 그대로(탐색 안에서 고름)
    violation: 화면 시험 실패(AC8.1.1 이름 → 상세 주소, 경로 세 링크 → 범위 주소)
    source: FR8.1, AC8.1.1, C27
  - id: BR100.2
    statement: 목록 필터 접힘
    category: policy
    applies_to: 인텐트 목록 화면(U3 IntentListPage) 필터 영역
    trigger: 화면 열기, 필터 바꿈
    logic: >
      필터 영역은 접을 수 있는 칸 하나("필터"). 주소에 걸린 필터가 하나도 없으면 접힌 채로 열고, 하나라도 있으면 펼친 채로 연다. 접힌 머리에 걸린 필터 수를 글자로("필터 · 2개 적용").
      사용자가 펼치거나 접은 상태는 그 화면 안에서만 유지(필터를 바꿔도 사용자가 고른 상태 그대로). [필터 지우기]와 필터 값의 뜻은 그대로
    violation: 화면 시험 실패(AC8.1.2 필터 없음 → 접힘, 있음 → 펼침·수 글자)
    source: FR8.5, AC8.1.2
  - id: BR101.1
    statement: 완료 인텐트 진행률
    category: calculation
    applies_to: 인텐트 표 "현재 단계" 칸, 인텐트 상세 머리
    trigger: 목록 쪽·상세 열기
    logic: >
      값은 C29 `GET /intents/progress` 하나에서만 온다(계산은 서버 한 곳). 보내는 key는 보이는 쪽에서 status가 complete인 줄만(없으면 요청하지 않음, 50개까지). 쉼표가 든 key는 보내지 않고 그 줄은 "✓ 완료"만(지난 U5 일괄 경로와 같은 제약).
      스냅샷이 바뀌면(dataVersion) 다시 부른다. 목록 줄과 C29 값이 어긋나면(두 응답 사이에 스냅샷이 바뀜) C29 값이 이긴다 — completed가 참일 때만 진행률을 그리고, 거짓이면 목록 줄 값을 그대로 쓴다.
      인텐트 상세 머리 부품은 인텐트 상세 화면과 탐색 화면 안의 상세 둘에서 쓰이며, 둘 다 같은 진행률 칸을 쓴다. completed가 참이면 "현재 단계" 자리에 "✓ 완료 · 끝난 단계 n / m"(doneStages / totalStages, 건너뛴 단계는 m에 없음). totalStages가 0이면 "✓ 완료"만.
      completed가 거짓이면 지금처럼 현재 단계 이름(없으면 "—"). 진행률 요청이 실패하거나 그 key가 결과에 없으면 지금 값 그대로(완료면 "✓ 완료"만, 숫자 없음) — 오류 알림을 띄우지 않는다.
      지난 응답(목록·상세)의 currentStage·status 값은 바꾸지 않는다(C29는 새 경로)
    violation: 계산·경로·화면 시험 실패(AC8.2.1 완료 → "✓ 완료 · 끝난 단계 n / m", SKIP·S 줄 빼기, 대소문자, 목록 없음 → 0, 진행 중은 그대로, 실패 → 숫자 없음)
    source: FR8.2, AC8.2.1, C29
  - id: BR101.2
    statement: 날짜·시간 형식
    category: policy
    applies_to: 모든 화면의 시각 글자
    trigger: 그리기, 언어 바뀜, 1분마다(상대 시간)
    logic: >
      모든 시각은 공용 형식 함수(C25 formatDateTime·formatRelative)로 앱 언어(ko·en)와 브라우저 시간대에 맞춰 쓴다. 고정 ko-KR 형식은 없앤다.
      목록 화면(인텐트 목록·팀 상세의 인텐트 표의 시작 시각, 추적 목록의 시각)은 상대 시간("3시간 전" / "3 hours ago") + 마우스를 올리거나 포커스하면 그 언어 형식의 절대 시각(칸이 포커스를 받음).
      의사결정 피드 줄은 머리가 펼치기 버튼이라 그 안에 포커스 받는 요소를 두지 않는다(중첩 상호작용 금지): 머리에는 상대 시간 글자와 화면 읽기 프로그램용 숨긴 절대 시각 글자를 두고(버튼 이름에 둘 다), 펼친 본문 첫 줄에 절대 시각을 보인다.
      상대 시간의 기준 now는 앱 하나에서 공유하는 1분 틱 하나(앱 틀 문맥)이고, 시험은 고정 now를 넣을 수 있다.
      상세 머리·보고·비용 기간·그래프·간트는 절대 형식(지난 자리 그대로, 형식만 언어 기준). 값이 없으면 "—". 미래 시각(시계 차이)은 "방금"으로 쓴다
    violation: 단위·화면 시험 실패(AC8.2.2 ko·en 상대 시간, 절대 시각 보임(마우스·포커스), 언어 바꿈, 고정 ko-KR 없음)
    source: FR8.3, AC8.2.2
  - id: BR102.1
    statement: 의사결정 종류 배지
    category: policy
    applies_to: 의사결정 피드 줄, 그래프 점 상세, 의사결정 검색 결과, 대시보드 최근 결정 칸
    trigger: 그리기
    logic: >
      종류 코드(A·R·a·D·RV)가 글자로 나오는 곳마다 C25 DecisionKindBadge(공통 색 kind.* + 글자) 옆에 전체 이름(지난 문구 그대로: "A 승인", "R 변경 요청", "a 답변", "D 지적 처리", "RV AI 리뷰")을 함께 둔다. 자동 승인은 autonomous 모양(kind.autonomous, "자동 승인").
      D는 지금처럼 개수를 붙인다("D 3 지적 처리" — 지난 줄 머리 순서 그대로). [코드 생성 정정] 배지가 코드와 이름을 한 덩어리로 그리고 C25 props를 바꿀 수 없어 개수는 배지 뒤에 둔다: "◆ D 지적 처리 3건". 그래프 점의 SVG 글자와 data-letter는 그대로(점 크기·위치·시험 그대로). 색만으로 뜻을 전하지 않는다(늘 글자).
      피드 줄 머리(펼치기 버튼) 안의 배지·아바타는 포커스를 받지 않는 그림과 글자뿐이고, 버튼의 접근 가능한 이름은 지금 문자열 머리와 같은 정보(종류 코드·이름·사람·시각)를 담는다. 줄 선택자 u4-feed-row는 그대로
    violation: 화면 시험 실패(AC8.3.1 피드·그래프 상세에 배지와 전체 이름, 자동 승인 모양, 배지 대비)
    source: FR8.4, AC8.3.1
  - id: BR103.1
    statement: 숫자 카드 한 모양
    category: policy
    applies_to: 대시보드 카드(U3), 인텐트 요약 숫자(U4·U11), 비용 합계·비용 칸(U5), 보고 요약 카드(U8)
    trigger: 그리기
    logic: >
      모든 숫자 카드는 공용 카드 하나: 라벨 / 큰 숫자(tabular-nums) / 보조 정보(없으면 줄 높이만). 핵심 지표 카드도 같은 틀 위에 스파크라인을 더한 것.
      카드가 링크면 라벨 글자가 링크다. 숫자 값·뜻·단위 글자는 그대로이고, 지난 testid(dashboard-card-{id}·-link·-value, u4-summary-*, u5-*, u8-*)는 같은 요소에 그대로 둔다
    violation: 화면 시험 실패(AC7.1.1 카드마다 세 줄·tabular-nums, 값 그대로, testid 그대로, 시연 장면 1 대상 그대로)
    source: FR7.1, AC7.1.1
  - id: BR103.2
    statement: 스켈레톤
    category: policy
    applies_to: 숫자 카드·표 줄·차트 자리의 불러오는 중
    trigger: 요청 중
    logic: >
      C25 Skeleton을 실제 자리 모양으로 바꾼다(props 그대로): card = 라벨·숫자·보조 막대 셋, row = 줄 높이 막대, chart = 차트 높이 상자. role status·aria-busy, busyLabel은 화면 읽기 프로그램용 글자(보이지 않음).
      움직임은 은은한 밝기 변화이고 움직임 줄이기 설정(prefers-reduced-motion)이면 멈춘다. 색은 중립 토큰(라이트·다크). 응답이 오면 같은 크기의 실제 내용으로 바뀐다(자리 튐 없음).
      불러오는 중에 spinner만 보이던 숫자 카드 자리(대시보드 카드, 핵심 지표, 인텐트 요약 숫자, 비용 합계, 보고 요약)는 Skeleton을 쓴다
    violation: 화면 시험 실패(AC7.1.2 늦은 응답 → 스켈레톤 → 값, aria-busy, 움직임 줄이기), axe
    source: FR7.4, AC7.1.2
  - id: BR104.1
    statement: 이니셜 아바타
    category: policy
    applies_to: 사람 화면 표(이름 칸·미확인 클론 표), 의사결정 피드의 사람 이름, 그래프 점 상세의 사람 이름
    trigger: 그리기
    logic: >
      C25 Avatar(props 그대로)를 "작은 원 + 이름 글자"로 바꾼다: 원 안에 이름 첫 글자(대문자, 한글은 첫 음절), 옆에 이름 글자. 원은 장식이고(화면 읽기 프로그램은 이름 글자만 읽음) 이름 글자가 뜻을 맡는다.
      미확인 참여자(unresolved)는 점선 원 + "?" + "미확인 <이름 또는 클론 표시>" 글자 — 모양과 글자로 다름을 알린다(색만이 아님). 이름이 비면 "미확인".
      원 색은 중립(사람마다 다른 색을 주지 않음 — 그래프 사람 줄 색과 섞이지 않게)
    violation: 화면 시험 실패(AC7.4.1 이니셜·이름, 미확인 점선·글자, 이름 없음), axe
    source: FR7.3, AC7.4.1
  - id: BR105.1
    statement: 모델·에이전트 색을 지난 화면에
    category: policy
    applies_to: 비용 화면 비중 막대(U5 ShareBars u5-share-model·u5-share-agent)
    trigger: 그리기
    logic: >
      비중 막대 줄마다 C25 modelAgentColor를 쓴다. 색 번호는 도넛과 같은 규칙(금액을 아는 줄을 지난 순서대로 1~9, 10번째부터·금액 모름 줄은 중립) — 같은 모델은 도넛과 막대에서 같은 색.
      막대 옆 이름·금액·비중 글자는 그대로(색만으로 뜻 없음). 대비는 U10 대비 시험(그래픽 3:1, 라이트·다크)이 지킨다.
      거버넌스 화면은 모델·에이전트 목록이 없고(하네스·플러그인 이름 표) 색을 더할 곳이 없다 — AC7.2.1의 거버넌스 몫은 "해당 없음"으로 기록한다
    violation: 화면 시험 실패(AC7.2.1 막대 색 = 도넛 색, 9번째 뒤 중립, 지난 testid·값 그대로)
    source: FR7.2, AC7.2.1
  - id: BR106.1
    statement: 지난 화면·시연 장면 유지
    category: constraint
    applies_to: U14가 고치는 모든 화면
    trigger: 코드 생성·끝-끝
    logic: >
      숫자 뜻·API 응답 값은 바꾸지 않는다. 시연 장면 선택자(dashboard-card-orgs, u5-share-model, u4-graph-point[data-letter], u4-timeline, u4-outputs, project-space-table, u6-*)와 top-bar-data-mode 글자, u7-demo-start 글자는 그대로.
      바뀌는 시험 기대값(설정 메뉴 여는 단계, 사이드바 링크 수, 상대 시간 글자, 카드 마크업)은 값만 고치고 확인 수를 줄이지 않으며 이유를 코드 요약에 남긴다. axe 모든 등급 0건(라이트·다크), CSP 그대로
    violation: 끝-끝 시연 장면 1~8·axe 실패
    source: NFR3, NFR7, team.md Testing Posture
```

## 요약

| ID | 규칙 | 종류 |
|---|---|---|
| BR99.1 | 설정 메뉴(언어·테마·다시 읽기), 데이터 모드·시연 시작 그대로 | 정책 |
| BR99.2 | 라우트별 문서 제목(목록·상세 모양, 이름 오기 전·404·언어) | 정책 |
| BR99.3 | 파비콘(해시 붙은 같은 출처 SVG), 첫 화면 콘솔 오류 0건 | 정책 |
| BR99.4 | 앱 이름은 위 표시줄에만 | 정책 |
| BR100.1 | 이름 → 인텐트 상세, 소속 경로 세 링크 | 정책 |
| BR100.2 | 필터 기본 접힘(걸린 필터 있으면 펼침, 수 글자) | 정책 |
| BR101.1 | 완료 진행률(C29 한 곳, 실패 때 숫자 없음) | 계산 |
| BR101.2 | 앱 언어 날짜 형식, 목록은 상대 시간 + 절대 시각 | 정책 |
| BR102.1 | 종류 배지 + 전체 이름(그래프 점 글자 그대로) | 정책 |
| BR103.1 | 숫자 카드 한 모양(값·testid 그대로) | 정책 |
| BR103.2 | 스켈레톤 실제 자리 모양, 움직임 줄이기 | 정책 |
| BR104.1 | 이니셜 아바타(원 장식 + 이름 글자, 미확인 점선) | 정책 |
| BR105.1 | 비중 막대에 도넛과 같은 모델·에이전트 색 | 정책 |
| BR106.1 | 지난 숫자·시연 장면·시험 확인 수 유지 | 제약 |
