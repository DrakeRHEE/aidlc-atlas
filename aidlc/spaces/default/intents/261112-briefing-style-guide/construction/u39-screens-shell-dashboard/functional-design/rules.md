# 업무 규칙 — U39 u39-screens-shell-dashboard

> 입력: `functional-design-questions.md`(Q1~Q3 모두 A), `inception/user-stories/stories.md`(US9.1 AC9.1.1~AC9.1.5, US9.2 AC9.2.1~AC9.2.6), `inception/requirements-analysis/requirements.md`(FR6.1 상단 표시줄·샘플 안내, FR9.1, FR9.2), `inception/refined-mockups/mockups.md`(0.2~0.4, 1·2절), 스타일 가이드(SG-1·4·15·16·17~22·36·38, 4장 두 줄, 7장 2·3), `functional-spec.md` 3절의 코드 조사.
>
> 이 단위는 화면 배치와 모양만 바꾼다. 숫자의 값·뜻·계산과 API 응답 모양은 바꾸지 않는다(NFR5). 카드 안 규격(U38), 빈 상태(U46), 브리핑 자리(U32·U33)는 다른 단위의 것이고 위치만 지킨다. 이 판은 자문 검토(NOT-READY, Major 7·Minor 8) 뒤에 고친 판이다.

```yaml
rules:
  # BR391 — 상단 표시줄 (US9.1, SG-15)
  - id: BR391.1
    statement: 창 폭이 1024px 미만이면 상단 표시줄이 좁은 모양이 된다(목업 Q3 A).
    category: policy
    applies_to: app-shell 상단 표시줄, web-u2 상단 조작
    trigger: 그릴 때, 창 폭이 바뀔 때
    logic: 판단은 app-shell의 훅 `useTopBarNarrow()` 하나가 `matchMedia('(max-width: 1023.98px)')`로 하고, 바뀌면(change 이벤트) 다시 그린다. 상단 표시줄에 항목을 그리는 셸과 U2는 이 훅의 값만 쓴다(CSS 미디어 질의로 따로 판단하지 않음, 두 판단이 어긋나지 않게). matchMedia가 없거나 오류면 넓은 모양이다(지금 모양, U21 `initialNavigationOpen`과 같은 안전한 기본).
    violation: 화면 시험(가짜 matchMedia로 넓음·좁음·바뀜·없음), e2e(1023·1024px)
    source: FR6.1, AC9.1.3, 목업 1절
  - id: BR391.2
    statement: 좁은 모양에서는 데이터 모드 스위치와 "읽지 못한 기록" 글자가 표시줄에서 빠지고 설정 메뉴 안으로 간다. 데이터 모드 글자는 "샘플"·"실제" 한 낱말로 줄어든다.
    category: policy
    applies_to: 상단 표시줄 항목
    trigger: 좁은 모양
    logic: 넓은 모양은 지금과 같다("데이터: 샘플" + 스위치 + [설정] + "읽지 못한 기록 N개"). 좁은 모양은 "샘플"(또는 "실제") + [설정]이다. 전환 중("전환 중…")과 전환 실패("전환 실패" + [다시 시도])는 잠깐만 보이는 결과 표시라 두 모양 모두 표시줄에 남는다(메뉴 안에 두면 결과를 못 봄). 검색 상자, 샘플 정보 아이콘(BR392.2), [▶ 시연 시작]은 두 모양 모두 있다.
    violation: 화면 시험(좁은 모양에 `top-bar-mode-switch`·`top-bar-unreadable` 없음, 전환 중·실패 표시는 있음)
    source: SG-15, AC9.1.3
  - id: BR391.3
    statement: 좁은 모양의 설정 메뉴는 맨 위에 데이터 모드 항목을, 기록 묶음에 읽지 못한 기록 항목을 더한다. 읽지 못한 기록이 있으면 [설정] 단추에 개수가 붙는다.
    category: policy
    applies_to: web-u2 설정 메뉴(ButtonDropdown)
    trigger: 좁은 모양
    logic: 맨 위 묶음 "데이터"에 체크 항목 하나 "실제 데이터"(켜짐 = 실제 모드)를 둔다. Cloudscape ButtonDropdown은 라디오 묶음을 받지 않아서, 목업의 "(o) 샘플 ( ) 실제" 두 칸 대신 지금 스위치와 같은 뜻의 체크 하나로 쓴다. 누르면 지금 스위치와 같은 일을 한다(설정 저장 → 모드 전환, 같은 전환 중·실패 표시). 기록 묶음의 [다시 읽기] 앞에 "읽지 못한 기록 N개" 항목을 둔다(N > 0일 때만, 지금 문구 키 `u2.top.unreadable` 그대로). 누르면 설정 화면으로 간다(출처마다 읽기 상태가 있는 곳). [설정] 단추 글자 뒤에 엷은 배지(경고 의미)로 N을 붙이고, 단추 이름은 새 문구 `u2.top.settingsWithUnreadable`("설정, 읽지 못한 기록 {count}개")이다. 배지 숫자는 화면 읽기에서 숨겨 이름과 겹쳐 읽히지 않게 한다. 넓은 모양의 메뉴는 지금과 같다. 메뉴는 ButtonDropdown이라 키보드로 모든 항목에 닿는다.
    violation: 화면 시험(항목 순서·체크 상태·누르면 저장 호출·href·단추 이름), e2e(1000px에서 키보드로 메뉴를 열어 두 항목에 닿음)
    source: AC9.1.3, 목업 1절
  - id: BR391.4
    statement: 상단 표시줄은 900px 이상 모든 폭에서 한 줄이다. 언어(ko·en), 데이터 모드, 읽지 못한 기록, 전환 중·실패가 어떻게 겹쳐도 같다.
    category: constraint
    applies_to: 상단 표시줄 CSS
    trigger: 그릴 때
    logic: 표시줄과 그 안 묶음에 줄바꿈이 없다(지금 `.u2-top`의 `flex-wrap: wrap`을 없앤다). 표시줄 자체는 내용을 자르지 않는다(`overflow`를 숨기면 설정 메뉴와 Popover가 잘림). 넘치지 않게 하는 줄이는 순서는 정해져 있다. (1) 검색 상자가 320px에서 120px까지 줄어든다. (2) 결과 표시 글자("전환 중…", "전환 실패")와 넓은 모양의 "읽지 못한 기록 N개" 글자가 최소 4em까지 줄임표로 줄어든다. 이때 전체 글자는 그 요소의 접근 이름에 남는다. (3) 넓은 모양에서 전환 실패가 보이는 동안에는 "읽지 못한 기록" 글자를 숨기고, [설정] 단추에 좁은 모양과 같은 개수 배지와 이름을 붙인다. 영어·읽지 못한 기록·전환 실패가 겹치면 1024px에서 넘치기 때문이다(어림 16px). 제목, 모드 글자, 정보 아이콘, [설정], [다시 시도], [▶ 시연 시작]은 줄어들지 않는다. 폭 어림(영어, 가장 긴 조합)은 functional-spec.md 4.1절 표다. "한 줄"의 판정은 표시줄 높이 56px 이하이고, 보이는 항목들의 위쪽 끝이 서로 8px 안이다. 900px 미만은 한 줄을 보장하지 않는다. 스타일 가이드 SG-15와 AC9.1.2의 기준이 900px이고, 이 앱은 데스크톱 로컬 앱이다.
    violation: e2e(900·1023·1024·1440px × ko·en × 샘플·실제 × 읽지 못한 기록 있음·없음, 그리고 900·1024px × en × 전환 실패 + 읽지 못한 기록 있음)
    source: SG-15, AC9.1.1, AC9.1.2
  - id: BR391.5
    statement: 쓰지 않는 상단 표시줄 CSS를 지운다.
    category: constraint
    applies_to: u2.css, u7.css, top-bar.css
    trigger: 코드 정리
    logic: 어떤 부품도 쓰지 않는 `.u2-top__group`, `.u7-top__role`과, 이미 메뉴로 옮겨진 "마지막 읽기 시각" 설명 주석을 지금 코드에 맞게 지우거나 고친다. 크기·간격 값은 U37 토큰만 쓴다.
    violation: U37 정적 시험, 코드 검토
    source: SG-2, SG-3
  - id: BR391.6
    statement: 한 단위가 상단 표시줄에 항목을 여럿 둘 수 있다.
    category: constraint
    applies_to: app-shell `registry.ts`, `ShellLayout.tsx`
    trigger: 등록·정렬
    logic: 지금 `UnitRegistration`은 단위마다 `topBar` 하나와 `topBarOrder` 하나만 받는다. 여기에 선택 필드 `topBarItems?: readonly { id, component, order }[]`를 더한다. 셸은 모든 단위의 `topBar`(지금 그대로)와 `topBarItems`를 한 목록으로 모아 순서로 정렬한다. 같은 순서면 등록 순서이고, 단위 안에서는 배열 순서다(지금 정렬 규칙 그대로). 셸은 어느 단위도 가져오지 않는다(지금 경계).
    violation: 화면 시험(두 필드가 섞인 정렬, 같은 순서의 순서 유지, 기존 순서 시험 그대로)
    source: BR392.2를 위한 셸 변경

  # BR392 — 샘플 안내 (US9.1, SG-16)
  - id: BR392.1
    statement: 샘플 안내가 보이는 조건은 지금과 같다.
    category: policy
    applies_to: web-u7 샘플 안내
    trigger: 그릴 때
    logic: 데이터 모드가 sample이고, 시연 대상이 sample이고, 이 앱 저장소의 실제 기록(self)이 포함될 때다. 실제 모드와 `ATLAS_DEMO_SELF=off`에서는 아이콘도 Alert도 없다.
    violation: 화면 시험(세 조건 조합)
    source: AC9.1.4
  - id: BR392.2
    statement: 상단 표시줄의 데이터 모드 글자 바로 뒤에 정보 아이콘이 있고, 누르면 안내가 Popover로 열린다. 넓은·좁은 모양 모두다.
    category: policy
    applies_to: web-u7 상단 표시줄 항목
    trigger: 보이는 조건일 때
    logic: U7이 `topBarItems`로 순서 16(데이터 모드 글자 15 바로 뒤)에 항목을 등록한다(BR391.6). 지금의 [▶ 시연 시작] `topBar`(30)는 그대로다. 항목은 Cloudscape `Popover`(`triggerType="custom"`, 위치 아래, 크기 medium, 포털 없이 상단 표시줄 안에 그림)다. 그 안의 트리거는 U2·U7의 다른 상단 조작과 같은 모양의 날 단추다. 색은 띠 토큰 `--atlas-shell-text`, 포커스 윤곽은 `--atlas-shell-focus`다. 단추 안에 Cloudscape `Icon name="status-info"`(variant normal은 `currentColor`라 단추 글자 색을 따름)를 둔다. 이름은 "샘플 안내 보기"다. 상단 표시줄은 라이트·다크 모두 어두운 띠이고, 이 색으로 두 테마에서 보인다. 내용은 지금 안내 글(`u7.notice.self`) 그대로다. Popover 부품은 다른 화면(U3 `Evidence`, U4 `DecisionFeed`)이 이미 쓴다. 그 부품이 진입 묶음에 이미 있는지는 NFR Design이 매니페스트로 확인한다. 없어서 진입이 크게 늘면 Popover 내용만 지연 청크로 뺀다.
    violation: 화면 시험(아이콘 단추 이름, 누르면 글, Enter·Escape), e2e(라이트·다크 axe, 포커스 윤곽 보임)
    source: SG-16, AC9.1.4
  - id: BR392.3
    statement: 처음 한 번은 본문 맨 위에 닫을 수 있는 `Alert type="info"`가 보이고, 닫으면 다시 보이지 않는다. 닫은 기록은 브라우저 저장소에 둔다(Q1 A).
    category: policy
    applies_to: web-u7 샘플 안내, app-shell 알림
    trigger: 보이는 조건이고 닫은 기록이 없을 때
    logic: 글은 안내 글 + "상단 표시줄의 정보 아이콘으로 다시 볼 수 있습니다." 한 문장이다. 닫기 단추 이름은 지금 문구 `u1.shell.error.dismiss`를 쓴다(Cloudscape Alert는 기본 이름이 없어 `i18nStrings.dismissAriaLabel`로 넘김). 닫으면 localStorage `atlas.sampleNotice.dismissed`에 `'1'`을 쓴다. 읽기·쓰기는 첫 실행 안내 카드(U3 `onboarding.ts`)와 같은 방식이다. 저장소를 바꿔 끼울 수 있고, 예외를 삼킨다. 쓰기에 실패하면 U7 `GuideProvider`(화면을 옮겨도 남는 U7의 상태) 안의 값으로 이번 앱 실행 동안 닫힌다. 그래서 같은 탭의 다른 화면에서도 다시 나오지 않는다. 읽기에 실패하면 Alert가 보인다(안내는 보이는 쪽이 안전). 닫은 뒤 포커스는 셸이 본문의 첫 `h1`로 옮긴다. `h1`이 없으면 본문 영역으로 옮긴다.
    violation: 화면 시험(처음 보임, 닫음 → 저장·사라짐·포커스, 저장된 값 → 안 보임, 쓰기·읽기 실패, 화면 이동), e2e(닫고 다른 화면 → 없음, 새로 고침 → 없음)
    source: SG-16, AC9.1.4
  - id: BR392.4
    statement: 모든 화면의 꽉 찬 파란 안내 줄(Flashbar)이 없어진다. 샘플 안내는 이동 경로 아래, 페이지 머리 위에 그린다.
    category: policy
    applies_to: app-shell 알림
    trigger: 늘
    logic: 셸의 알림 항목에 선택 필드 `placement`(`'flashbar'` 기본, `'inline'`)와 `dismissible`·`onDismiss`를 더한다. `inline` 항목은 AppLayout의 `notifications` 칸에 넣지 않는다. 그 칸은 이동 경로보다 위에 그려진다. 대신 셸이 `content` 안 맨 위에 Cloudscape `Alert`로 그린다(모드 전환 중 표시와 화면 본문 앞, 본문 1440px 틀 안). U7 샘플 안내만 `inline`을 쓰고, 다른 단위의 알림(읽기 바쁨·복구·부분 실패·오류)은 지금처럼 Flashbar다.
    violation: 화면 시험(샘플 안내가 Flashbar에 없음, 본문 첫 자식, 다른 알림은 그대로), e2e(`shell-notices` 안에 샘플 안내 없음, Alert가 이동 경로 아래·h1 위)
    source: SG-16, P5, AC9.1.1
  - id: BR392.5
    statement: README의 샘플 안내 설명을 고친다.
    category: policy
    applies_to: README.md
    trigger: 이 단위의 커밋
    logic: "상단 표시줄 아래에 … 늘 보이고"를 "상단 표시줄의 '샘플' 옆 정보 아이콘으로 늘 볼 수 있고, 처음 한 번은 닫을 수 있는 안내로 보인다"로 바꾼다. `ATLAS_DEMO_SELF=off`면 없어진다는 문장은 그대로다. 수동 확인 목록(지금 125행)의 "이 저장소 안내 줄" 문구도 아이콘으로 고친다.
    violation: 문서 확인(코드 검토)
    source: AC9.1.5

  # BR393 — 대시보드 배치 (US9.2, FR9.2, P2)
  - id: BR393.1
    statement: 대시보드 순서는 제목 → 리드 영역 → (첫 실행 안내) → 히어로 → 자세한 숫자 → [최근 의사결정 | 감사 가능성] → [조직 목록 | 절감 추정]이다.
    category: policy
    applies_to: web-u3 Dashboard
    trigger: 그릴 때(기록이 있을 때)
    logic: 제목은 지금 PageHeader(h1 + 한 줄 설명, SG-13)다. 리드 영역은 리드 문장(U10)과 특이점 개수(U11)다. 조직 브리핑 요약은 U44가 이 영역에 더한다. 첫 실행 안내 카드는 지금처럼 리드 영역 다음에 있다(있을 때만). 팀 상황 줄(U43)은 [조직 목록 | 절감 추정] 다음에 온다. 이 단위는 두 새 자리를 만들지 않고 순서만 비워 둔다. 불러오는 중·기록 없음 상태는 지금 그대로다.
    violation: 화면 시험(DOM 순서), e2e(1440px 세로 순서)
    source: FR9.2, AC9.2.2
  - id: BR393.2
    statement: 히어로 밑의 요약 줄("조직 2 · 프로젝트 6 … 조직 탐색 →")을 없애고, "조직 탐색 →" 링크는 조직 목록 머리 오른쪽으로 옮긴다(Q3 A).
    category: policy
    applies_to: web-u3 SummaryLine, OrgTable, web-u7 시연 장면 1
    trigger: 그릴 때
    logic: 요약 줄의 여섯 숫자 가운데 프로젝트·인텐트 수는 조직 목록 행의 프로젝트·인텐트 열에 보인다. 조직 목록 머리의 개수는 표 행 수라 미분류 행까지 센다(샘플 "(3)", 조직 수는 2). 표 머리 개수 = 행 수는 다른 표와 같은 규칙이라 그대로 둔다(2026-11-16 코드 검토 뒤 요청자 A). 조직·팀·진행 중·미분류 수는 첫 화면에서는 보이지 않게 된다. 이 셋은 바로 위의 접힌 "자세한 숫자 (9)" 카드(스페이스·진행 중·미배정)에 그대로 있다. 값은 바뀌지 않는다(NFR5). 시연 장면 1은 강조 대상을 조직 목록(`dashboard-org-table`)으로 바꾼다. 장면 1의 제목은 그대로이고, 강조 이름과 말은 functional-spec.md 4.4절의 새 문구다. 조직 목록은 `/dashboard` 값으로 대시보드와 함께 그려진다(자리를 거치지 않음). 그래서 리드가 실패해도 비지 않는다. 대시보드가 불러오는 중이면 지금 장면 규칙대로 "강조할 곳을 찾지 못함" 줄이 보인다.
    violation: 화면 시험(요약 줄 없음, 조직 목록 머리의 링크와 목적지, 장면 1의 선택자·문구), e2e(시연 장면 1이 조직 목록을 강조)
    source: AC9.2.1, P2
  - id: BR393.3
    statement: "자세한 숫자 (9)"는 히어로 바로 아래로 옮기고 접힌 채로 둔다(Q2 A).
    category: policy
    applies_to: web-u3 DetailedNumbers
    trigger: 그릴 때
    logic: 펼침은 Cloudscape `ExpandableSection variant="inline"`이다. 히어로 "표로 보기"(inline-link)와 같은 가벼운 무게다. 기본은 접힘이다. 안의 카드 9장, 개수, 값, 링크, 규모 줄(U10)은 그대로다.
    violation: 화면 시험(히어로 다음 형제, 접힘, 카드 9장), e2e(세로 순서)
    source: AC9.2.1
  - id: BR393.4
    statement: 두 줄은 8:4 열이다. 대시보드 본문 폭이 912px 미만이면 위아래로 쌓인다.
    category: policy
    applies_to: web-u3 Dashboard, web-u10 자리
    trigger: 그릴 때
    logic: Cloudscape `Grid`를 쓰고 칸 정의는 `{ colspan: { default: 12, s: 8 } }`, `{ colspan: { default: 12, s: 4 } }`다. Grid의 경계는 자기 폭 기준의 정해진 값(s = 912px)이다. 경계는 "912px보다 넓을 때"(> 912)다. 코드 생성 e2e가 1px씩 재서, Grid 상자 912px에서 쌓이고 913px부터 나란함을 확인했다(대시보드 본문 칸 안쪽 기준으로는 893px부터 나란함). 지금 두 열 ColumnLayout은 900px(450px × 2)부터 나란했으니 12px 차이가 난다(functional-spec.md 2절). 지금 오른쪽 열 하나(ListSlot `dashboard.right-column`)를 두 자리로 나눈다. 둘 다 U10 소유인 `dashboard.assurance`(줄 1 오른쪽)와 `dashboard.savings`(줄 2 오른쪽)다. 왼쪽은 줄 1이 `dashboard.recentDecisions`(U4), 줄 2가 조직 목록(U3)이다. 칸 안의 부품은 늘이지 않는다(fitHeight 없음). 높이 맞추기에는 U4·U10의 감싸는 요소와 조직 목록 Table을 고쳐야 하는데, 열 높이 기준(BR393.5)만으로 AC9.2.3이 충족되기 때문이다. 두 칸은 위쪽 끝이 맞는다.
    violation: 화면 시험(칸 정의, 자리 id), e2e(1440px에서 두 칸이 같은 줄이고 왼쪽 폭 ÷ 오른쪽 폭 ≈ 2, 본문 911px 이하에서 쌓임, 912px 이상에서 나란함)
    source: FR9.2, AC9.2.2
  - id: BR393.5
    statement: 줄마다 두 칸의 높이 차이는 큰 쪽의 50% 이하다.
    category: constraint
    applies_to: 대시보드 두 줄
    trigger: 샘플 모드, 1440×900
    logic: 높이는 각 칸의 첫 바깥 부품(Container 또는 조직 목록 Table)의 테두리 상자 높이다. 늘이지 않으므로 내용 높이와 같다. 판정은 (큰 쪽 − 작은 쪽) ÷ 큰 쪽 ≤ 0.5다. 모든 자리의 부품이 다 그려진 뒤에 잰다(불러오는 틀이 아닐 때). 실제 모드는 행 수가 데이터에 따라 달라 판정하지 않는다.
    violation: e2e(샘플 모드 1440×900, 두 줄)
    source: FR9.2, AC9.2.3
  - id: BR393.6
    statement: 페이지 세로 배치는 `SpaceBetween size="l"`(20px)이고 컨테이너끼리 붙지 않는다.
    category: constraint
    applies_to: 대시보드
    trigger: 그릴 때
    logic: 두 줄 사이와 각 묶음 사이도 20px이다. 같은 줄의 두 칸 사이는 Grid 기본 간격이다.
    violation: e2e(U37 간격 시험의 대시보드 판정 그대로)
    source: SG-1

  # BR394 — 히어로 (US9.2, SG-17~21·36)
  - id: BR394.1
    statement: "핵심 지표" 제목은 화면 읽기용으로만 남긴다.
    category: policy
    applies_to: web-u8 HeroSlot
    trigger: 그릴 때
    logic: `h2#dashboard-hero-heading`은 그대로 두고 눈에는 보이지 않게 한다(앱의 기존 시각 숨김 방식). section의 `aria-labelledby`도 그대로다. 그래서 눈에 보이는 위계는 제목 → 리드 → 카드다(4장 관찰 "위계 단계가 너무 많다").
    violation: 화면 시험(제목 요소 있음·시각 숨김), axe
    source: AC9.2.1, P2
  - id: BR394.2
    statement: 기간 줄과 "표로 보기"는 카드 아래 한 줄이다. 왼쪽은 기간(small, 보조 색), 오른쪽은 U38 `TableViewToggle`이다.
    category: policy
    applies_to: web-u8 HeroSlot
    trigger: 그릴 때(카드가 있을 때)
    logic: 지금 제목 밑의 기간 줄(`hero-period`)을 카드 아래로 옮기고 글자 크기를 small로 낮춘다. 지금 표 펼침(ExpandableSection "표로 보기")을 `TableViewToggle`로 바꾼다. 누르면 카드 4장 자리가 주별 표로 바뀌고, 다시 누르면 돌아온다(같은 자리, 둘이 함께 보이지 않음, SG-30). 표의 내용·열·값과 표 제목(`hero-table-title`, h3)은 그대로다. 포커스는 U38 규칙대로 단추에 남고, 보이는 쪽을 알리는 줄이 한 번 읽힌다. 지금의 "펼치면 포커스가 표 제목으로 감" 단언은 "포커스가 단추에 남음 + 알림 한 줄 + 표 제목이 보임"으로 옮긴다(단언 수 유지). 오류·불러오는 중 상태는 지금 그대로다.
    violation: 화면 시험(전환, aria-controls, 표 열·값, 포커스·알림), e2e(키보드로 전환)
    source: AC9.2.1, SG-36, 목업 0.3
  - id: BR394.3
    statement: 히어로 카드는 4장이고 값은 그대로다.
    category: constraint
    applies_to: web-u8 HeroSlot
    trigger: 늘
    logic: 카드 안 규격(라벨, 숫자, 델타 칩, 보조 줄, 스파크라인, 높이)은 U38 그대로이고, 이 단위는 카드를 고치지 않는다.
    violation: 기존 U38·U18·U12 시험 그대로
    source: AC9.2.6, NFR5

  # BR395 — 최근 의사결정 (US9.2, SG-38·22·6)
  - id: BR395.1
    statement: 최근 의사결정의 줄은 배지 → 사람 → 단계 → 시각 순서다.
    category: policy
    applies_to: web-u4 RecentDecisions
    trigger: 그릴 때
    logic: 배지는 지금 DecisionKindBadge이고 링크 밖에 있다(R·D 채움, 나머지 엷음, SG-22). 사람은 normal 굵기 본문 글자다(지금 `personWithBasis` 글자 그대로). 단계는 "단계 (단위)"를 Cloudscape `Link variant="secondary"`로 그린다. 목적지는 지금 배지 링크와 같고, 링크 이름은 "단계 (단위)"다. 그 뒤에 인텐트 라벨을 보조 색 small로 붙인다. 시각은 오른쪽 정렬, 보조 색이다(지금 형식 그대로). 1440px의 8칸에서는 한 줄이다. 칸이 좁아 넘치면 단계·인텐트 글자가 다음 줄로 넘어간다(두 줄까지, 줄임표 없음). 그래서 마우스로도 전체 글자를 읽는다. 굵은 글자는 없다(SG-6).
    violation: 화면 시험(요소 순서, 배지 무게, 링크 이름·목적지, 굵기 없음), e2e(1440px에서 한 줄 높이)
    source: AC9.2.5
  - id: BR395.2
    statement: 다섯 줄과 빈·실패 상태는 그대로이고, 접힌 묶음은 대시보드에 두지 않는다.
    category: constraint
    applies_to: web-u4 RecentDecisions
    trigger: 그릴 때
    logic: 같은 종류 묶어 접기는 의사결정 피드(U40)의 규격이다. 대시보드 목록은 다섯 줄뿐이라 묶지 않는다.
    violation: 기존 시험 그대로(5줄)
    source: SG-38

  # BR396 — 감사 가능성·절감 추정 (US9.2, SG-4·22)
  - id: BR396.1
    statement: 절감 추정 금액은 `metric` 크기(24/30, 굵게)이고 히어로 숫자보다 작다.
    category: constraint
    applies_to: web-u10 SavingsCard
    trigger: 그릴 때
    logic: 지금 `Box fontSize="display-l"`(42px)를 U37 글자 토큰의 metric 값으로 바꾼다(숫자 클래스 `atlas-number`, tabular-nums). 값과 형식은 그대로다.
    violation: 화면 시험(클래스), e2e(1440px에서 금액 글자 크기 < 히어로 숫자 글자 크기)
    source: SG-4, AC9.2.4
  - id: BR396.2
    statement: "추정" 배지는 엷은 배지다.
    category: policy
    applies_to: web-u10 SavingsCard
    trigger: 그릴 때
    logic: Cloudscape `Badge`(채움)를 U38 `TintedBadge`(중립)로 바꾼다. 시험 id `u10-savings-badge`는 그대로다.
    violation: 화면 시험(data-weight tinted)
    source: SG-22, AC9.2.4
  - id: BR396.3
    statement: 감사 가능성 카드의 내용과 값은 그대로다.
    category: constraint
    applies_to: web-u10 GovernanceAssuranceCard
    trigger: 늘
    logic: 자리만 `dashboard.assurance`로 옮긴다(BR393.4).
    violation: 기존 U24 시험 그대로
    source: NFR5
```

## 요약

| 묶음 | 규칙 | 스토리 |
|---|---|---|
| 상단 표시줄 | BR391.1~391.6 | US9.1 (AC9.1.1~9.1.3) |
| 샘플 안내 | BR392.1~392.5 | US9.1 (AC9.1.1·9.1.4·9.1.5) |
| 대시보드 배치 | BR393.1~393.6 | US9.2 (AC9.2.1~9.2.3) |
| 히어로 | BR394.1~394.3 | US9.2 (AC9.2.1·9.2.6) |
| 최근 의사결정 | BR395.1~395.2 | US9.2 (AC9.2.5) |
| 감사 가능성·절감 추정 | BR396.1~396.3 | US9.2 (AC9.2.4) |
