# 업무 규칙 — U37 u37-style-foundation

> 입력: `functional-design-questions.md`(Q1~Q4 모두 A), `inception/requirements-analysis/requirements.md`(FR5.1~FR5.8), `inception/user-stories/stories.md`(US5.1~US5.4), 참고 자료 `2026-11-12-style-guide.md` 2장(SG-1~12), 확정 팀 관행(Code Style Q7 A, Testing Posture).
>
> 이 단위는 화면 단위(ui)다. 규칙은 "값이 어디서 와야 하는가"를 정한다. 숫자의 의미, 계산, API 응답은 바꾸지 않는다(C4).

```yaml
rules:
  - id: BR371.1
    statement: 간격 7단계와 글자 7단계 토큰은 src/web/app-shell/visual/tokens.css 한 파일에서 CSS 변수로 정의하고, 같은 값의 표를 tokens.ts에 둔다.
    category: constraint
    applies_to: 토큰 정의
    trigger: 화면 CSS나 인라인 style이 간격·글자 크기를 쓸 때
    logic: 간격은 --atlas-space-xxs(4px)·xs(8)·s(12)·m(16)·l(20)·xl(24)·xxl(32)이다. 글자는 display 32/40 굵게, metric 24/30 굵게, body 14/20, small 12/16이고 --atlas-font-<이름>-size·-line-height 쌍이다. h1·h2·h3은 Cloudscape Header가 정하므로 변수가 없다. tokens.ts의 표와 tokens.css의 값은 한 글자도 다르지 않다.
    violation: 단위 시험 실패(두 파일 값 불일치, 단계 수 7이 아님)
    source: FR5.1
  - id: BR371.2
    statement: tokens.ts는 진입 묶음에 들어가지 않는다. 화면 코드는 tokens.ts를 가져오지 않고 var(--atlas-space-*) 글자를 쓴다.
    category: constraint
    applies_to: 진입 묶음
    trigger: 화면 코드가 토큰을 쓸 때
    logic: 표는 시험과 정적 시험만 읽는다(theme-values.ts와 같은 방식). checkEntryTexts의 금지 문자열에 토큰 표의 표지 글자를 더한다.
    violation: check-bundle 실패
    source: FR5.1, NFR8
  - id: BR372.1
    statement: 직접 CSS와 인라인 style의 margin·padding·gap(row-gap·column-gap·margin-*·padding-* 포함) 값은 간격 토큰, 이름 붙인 크기 변수, 0, auto, inherit만 쓴다.
    category: validation
    applies_to: src/web 아래 CSS 파일과 TSX·TS의 인라인 style 객체
    trigger: 값을 쓰거나 고칠 때
    logic: 값의 각 항이 var(--atlas-space-*), var(--<단위>-*) 크기 변수, 그 변수들만 쓴 calc(), 0, auto, inherit 중 하나면 통과한다. 날 길이(px·em·rem·%)가 있으면 실패한다. 인라인 style의 숫자 값(단위 없는 수, React가 px로 읽음)은 0만 통과한다. 예외는 둘이다. 하나는 테두리 1px이다. border 속성은 간격 속성이 아니라서 검사 대상이 아니다. 다른 하나는 배지·칩 안쪽 여백 "0 6px"이다. 이 예외는 visual-kit.css 안의 padding 값으로만 통과하고, 다른 파일의 "0 6px"는 실패한다(검토 R-04).
    violation: 정적 시험이 파일·줄·값을 알리며 실패
    source: FR5.3
  - id: BR372.2
    statement: 간격 리듬이 아닌 위치 값은 그 값을 만드는 부품 크기에 이름을 붙인 변수에서 끌어 쓴다(Q1 A).
    category: policy
    applies_to: 간트 끝 글자 자리(104px), 간트 툴팁 자리(56px), 미니맵 손잡이 가운데 맞춤(−5px), 목록 들여쓰기(1.25em)
    trigger: 위치 값이 간격 토큰으로 나눠지지 않을 때
    logic: 크기는 너비·높이·위치처럼 간격이 아닌 속성의 변수로 정의한다. 예를 들면 --u4-gantt-end-label-width:104px, --u4-gantt-tooltip-room:56px, --u4-minimap-handle-width:10px, --u4-list-indent:1.25em이다. margin·padding은 var()나 calc(var(...) / -2)로 쓴다. 손잡이의 width도 같은 변수를 써서 둘이 함께 바뀐다.
    violation: 정적 시험 실패(날 길이)
    source: FR5.3
  - id: BR372.3
    statement: 단계 밖 간격 값은 가장 가까운 토큰으로 옮긴다. 같은 거리면 작은 쪽을 고른다. 2px은 xxs(4px)로 올린다(Q2 A).
    category: calculation
    applies_to: 2px·6px·10px과 그것이 든 줄임 값(2px 6px, 2px 10px, 2px 12px, 6px 0, 2px 0, 2px 4px)
    trigger: 값을 옮길 때
    logic: 2→4(xxs), 6→4(xxs), 10→8(xs), 12·4·8·16·20·24·32는 같은 이름의 토큰이다. 줄임 값은 항마다 옮긴다.
    violation: 정적 시험 실패
    source: FR5.3
  - id: BR372.4
    statement: 페이지 수준 세로 배치는 SpaceBetween size="l"이다. 이 단위는 사람 화면과 비용 화면에서 붙어 있는 컨테이너를 l 간격으로 고친다.
    category: constraint
    applies_to: 사람 화면(컨테이너가 붙는 자리), 비용 화면(인텐트 비용 순위 ↔ 모델별 비중)
    trigger: 페이지 그리기
    logic: 컨테이너 사이 세로 간격이 20px 이상이다. 대시보드는 이미 l이고, 다른 화면의 페이지 틀은 U38·U39~U42가 다룬다.
    violation: e2e 측정 실패(AC5.1.4)
    source: FR5.2
  - id: BR373.1
    statement: CSS와 인라인 style의 font-size는 글자 토큰 변수나 inherit만 쓴다.
    category: validation
    applies_to: src/web 아래 CSS 파일과 인라인 style 객체(font 줄임 속성의 크기 포함)
    trigger: 값을 쓰거나 고칠 때
    logic: var(--atlas-font-display-size|metric-size|body-size|small-size)나 inherit면 통과한다. 그 밖의 값은 실패한다(11·13·18·20·28px·0.6em 포함). font: inherit은 통과한다. line-height를 함께 적는 곳은 짝 토큰을 쓴다. line-height가 없던 곳에는 더하지 않는다.
    violation: 정적 시험 실패
    source: FR5.4
  - id: BR373.2
    statement: 단계 밖 글자 크기는 역할로 옮긴다(Q2 A).
    category: calculation
    applies_to: 11·13·18·20·28px, 0.6em
    trigger: 값을 옮길 때
    logic: 숫자는 display(히어로)·metric(KPI)이고, 보조·축·칩·배지·간트 예정 글자는 small, 본문·이름·원문 글자는 body다. 그래서 11px은 small, u4 원문 13px은 body, 간트 머리 13px(단계 이름)은 body, 18px(상단 제목·시연 제목)은 body + 굵게, 20px(히어로 좁은 폭)은 metric, 28px(히어로 숫자)은 display, 0.6em(숫자 옆 단위)은 body다.
    violation: 정적 시험 실패
    source: FR5.4
  - id: BR373.3
    statement: 히어로 숫자는 display(32/40)이고, 숫자 옆 단위는 body·normal이다. 좁은 폭에서는 metric(24/30) 한 단계만 줄인다.
    category: constraint
    applies_to: visual-kit 히어로 숫자·단위 규칙
    trigger: 히어로 카드 그리기
    logic: 지금의 28px → 24px → 20px 세 단계는 32px → 24px 두 단계가 된다. 절감 추정 금액(SG-4)은 U39, 요약 탭 KPI 줄·피드 굵기(SG-5·6)는 U40이 다룬다.
    violation: 정적 시험 실패, 캡처 표 확인
    source: FR5.4
  - id: BR374.1
    statement: hex·rgb·rgba·hsl 색 값은 semantic-colors.css와 theme-values.ts 두 파일에만 있다. 의미 색 시험의 hex 허용 목록은 0개다.
    category: validation
    applies_to: src/web 아래 CSS·TS·TSX(주석 제외)
    trigger: 값을 쓰거나 고칠 때
    logic: 두 파일 밖의 색 값 60개(11개 파일)를 변수로 옮긴다. 새 변수는 semantic-colors.css에 두고, 같은 값의 표는 theme-values.ts에 둔다. 두 모드에서 같은 값인 것은 :root에 한 번만 두고 다크 덮어쓰기를 두지 않는다. 상단 표시줄과 모드가 같은 그림 중립 값이 여기에 든다. 판정할 hex는 '#' 뒤 16진수 3·4·6·8자리이고, 대소문자를 가리지 않는다. 앞뒤에 16진수나 낱말 글자가 붙어 있으면 hex로 보지 않는다. 그래서 "#0"(키 접미사), "#${...}", "#region" 같은 글자는 걸리지 않는다. 함수 표기는 rgb(·rgba(·hsl(·hsla(이다. TS·TSX에서는 문자열 글자 안만 본다.
    violation: 정적 시험이 파일·줄·값을 알리며 실패
    source: FR5.5
  - id: BR374.2
    statement: 사람 레인 8색은 새 범위 --atlas-g-person-1..8(라이트·다크)로 옮기고 U28 조건 (a)~(e)로 다시 고른다. 모델 4번은 같은 조건으로 한 칸만 다시 고른다(Q3 A).
    category: calculation
    applies_to: 의사결정 그래프 사람 레인, 모델 범위 4번
    trigger: 색 고르기
    logic: (a) 배경과 대비 3:1 이상(라이트·다크)이다. (b) 같은 범위 안 ΔE(CIE76) 10 이상이다. (c) 다른 범주 범위(모델·에이전트·플러그인)와 ΔE 10 이상이다. (d) 모든 의미 고정 색과 ΔE 10 이상이다. (e) 앱의 어떤 변수와도 같은 모드·다른 모드 값이 겹치지 않는다. 상호작용 파랑(Cloudscape 링크·주 버튼 색)과도 겹치지 않는다. 후보는 설치된 Cloudscape 차트 토큰이다. 실측으로 고르는 일은 NFR 요구 단계가 한다. 조건을 못 지키면 기준을 낮추지 않고 멈춰 요청자에게 묻는다.
    violation: 단위 시험 실패
    source: FR5.6
  - id: BR374.3
    statement: 상단 표시줄 스위치 켜짐은 표시줄의 상호작용 색이고, 페이즈 색을 쓰지 않는다(Q3 A).
    category: constraint
    applies_to: u2 상단 표시줄 스위치
    trigger: 스위치 켜짐 그리기
    logic: --atlas-shell-interactive(표시줄 포커스 링과 같은 파랑 계열)를 쓴다. 표시줄 배경과 대비 3:1 이상이다.
    violation: 단위 시험 실패(값 겹침, 대비)
    source: FR5.6
  - id: BR374.4
    statement: 데이터 표시에는 상호작용 파랑을 쓰지 않는다. 품질 탭 세 계열과 비용 막대의 파랑을 바꾼다(Q3 A).
    category: constraint
    applies_to: 품질 탭(리뷰·NOT-READY·지적), 비용 순위 막대
    trigger: 차트·막대 그리기
    logic: NOT-READY는 나쁨 색이고 지적은 주의 색이다. 둘 다 기존 의미 고정 변수다. 리뷰와 비용 막대는 새 중립 데이터 색 --atlas-g-data-neutral(라이트·다크)이다. 중립 데이터 색은 배경과 대비 3:1 이상이고, (d)(e)를 지킨다.
    violation: 단위 시험 실패
    source: FR5.6
  - id: BR374.5
    statement: 남은 충돌 셋이 없어진다. 사람 레인 둘째 ↔ 인셉션, 스위치 ↔ 컨스트럭션, 모델 4번 다크 ↔ 상태 medium 다크.
    category: validation
    applies_to: 라이트·다크 값 표 전체
    trigger: 단위 시험
    logic: 세 쌍 모두 값이 같지 않고 ΔE 10 이상이다. U10 겹침 시험이 보는 범위에 person과 모델 전체를 더한다.
    violation: 단위 시험 실패
    source: FR5.6
  - id: BR375.1
    statement: 카드는 Cloudscape Container만 쓰고, 직접 테두리·둥근 모서리를 그린 카드가 없다. 배지·칩은 둥근 모서리 4px, 높이 20px 그대로다.
    category: constraint
    applies_to: 모든 화면
    trigger: 캡처 표 확인
    logic: 이 단위는 이 규칙을 깨는 새 코드를 만들지 않는다. 알약 모양 조작 요소(상단 표시줄·시연 버튼)는 U39가 다룬다.
    violation: 캡처 표에서 발견
    source: FR5.7
  - id: BR375.2
    statement: 그림자·그라디언트·직접 만든 애니메이션·전환이 없다.
    category: validation
    applies_to: src/web 아래 CSS(box-shadow, *-gradient(, @keyframes, animation, transition)
    trigger: 값을 쓰거나 고칠 때
    logic: 지금 있는 셋을 지운다. atlas-skeleton-pulse 깜빡임, 상단 표시줄 투명도 0.1초 전환, 스위치 손잡이 0.1초 전환이다. 불러오는 중은 움직이지 않는 회색 칸과 기존 aria 문구로 알린다.
    violation: 정적 시험 실패
    source: FR5.7
  - id: BR375.3
    statement: 이모지(유니코드 Extended_Pictographic)가 소스와 메시지 카탈로그에 0개다. ⚙는 ButtonDropdown iconName="settings"로, ⚠는 Icon name="status-warning"으로, ▶는 Button iconName="caret-right-filled"로, ⏸는 Icon name="status-pending"으로 바꾼다(Q4 A, Q5 A).
    category: validation
    applies_to: src/web·src/shared 아래 TS·TSX·CSS·JSON(주석 제외)
    trigger: 값을 쓰거나 고칠 때
    logic: 지금 걸리는 곳은 열한 곳이다(검토 R-01이 Node로 다시 뽑은 전수 목록). ⚠ 넷은 채택 배지 'version-diff', colors.ts 'trace.unit-not-found' 글리프, u9 'u9.badge.readIssues' ko·en이다. ⚙ 하나는 TopBar 설정 버튼이다. ▶ 넷은 u7 'u7.top.start'·'u7.onboarding.start' ko·en이다. ⏸ 둘은 colors.ts 'trace.deferred'·'verdict.unverified' 글리프다. 배지·글리프의 기호는 지우고, 그 배지를 그리는 부품이 글자 앞에 Icon(작은 크기, aria-hidden 장식)을 둔다. 버튼 문구의 ▶는 지우고 그 버튼의 iconName으로 옮긴다. 문구가 바뀌므로 그 문구를 단언하는 시험은 기대값을 고치고 단언 수를 유지한다. ✓ ✕ ⬢ ⬡ ▲ ▼ ● ◐ ○ ⓘ는 이모지가 아니므로 그대로 둔다.
    violation: 정적 시험이 파일·줄·글자를 알리며 실패
    source: FR5.7
  - id: BR376.1
    statement: 정적 스타일 시험 하나가 BR372.1·BR373.1·BR374.1·BR375.2·BR375.3을 검사하고, 어긋나면 파일과 줄을 알린다.
    category: validation
    applies_to: tests/u37-style-foundation 아래 시험(npm run verify의 npm test에 포함)
    trigger: npm run verify
    logic: 대상은 src/web의 CSS 파일과 TSX·TS 소스다. 주석과 시험 파일은 뺀다. 인라인 style은 style 객체 안의 margin·padding·gap·rowGap·columnGap·fontSize 키 값을 읽는다. SVG 요소의 JSX 속성(fontSize={10} 같은 것)은 읽지 않는다. 이것은 그림 요소라 U41(SG-33)의 몫이다. 이 단위가 의사결정 그래프 축·레인 글자를 12px로 맞추는 것은 이름 붙인 상수와 단위 시험으로 확인한다. Cloudscape Box의 fontSize 속성("body-s" 같은 Cloudscape 이름)은 토큰이므로 대상이 아니다. 직전 인텐트의 의미 색 시험(tests/u28-visual-polish/server/meaning-colors.test.ts)을 넓혀 hex 허용 목록을 0개로 만든다. 그 시험의 toHaveLength(2)는 toHaveLength(0)이 된다. 허용 목록 두 줄을 돌던 반복 단언은 대체 단언 둘로 바꾼다. 대체 단언은 "옛 두 값(#c33d69, #2ea597)이 두 파일 밖 어디에도 없다"이다. 그래서 단언 수가 줄지 않는다(검토 R-04).
    violation: 시험 실패
    source: FR5.8
  - id: BR376.2
    statement: 정적 시험의 허용 목록에 항목을 더하려면 요청자 승인이 필요하다는 것이 시험 파일 머리에 적혀 있다. 지금 허용 목록은 비어 있다.
    category: policy
    applies_to: 정적 시험 파일
    trigger: 허용 목록을 고칠 때
    logic: 머리 주석에 승인 규칙을 적는다(팀 관행 Q7 A). 배지·칩 "0 6px" 예외는 허용 목록 항목이 아니라 규칙(BR372.1)에 들어 있다.
    violation: 검토에서 발견
    source: FR5.8
  - id: BR376.3
    statement: 토큰 정의 TS 파일은 PATH_TARGETS 95% 이상이고, 이 단위의 시험만으로 덮는다.
    category: constraint
    applies_to: src/web/app-shell/visual/tokens.ts
    trigger: npm test 커버리지
    logic: vitest.config.ts PATH_TARGETS에 소유 u37-style-foundation으로 더한다.
    violation: 커버리지 실패
    source: FR5.8, NFR9
```

## 규칙 요약

| ID | 무엇 | 확인 |
|---|---|---|
| BR371.1·371.2 | 토큰 두 파일(tokens.css 진입, tokens.ts 진입 밖) | 단위 시험, check-bundle |
| BR372.1~372.3 | 간격 값은 토큰·크기 변수·0·auto만, 위치 값은 크기 변수, 단계 밖 값은 가까운 토큰 | 정적 시험 |
| BR372.4 | 사람·비용 화면 컨테이너 간격 20px | e2e |
| BR373.1~373.3 | 글자 크기는 토큰만, 역할로 옮김, 히어로 32/24 두 단계 | 정적 시험, 캡처 표 |
| BR374.1 | 색 값은 두 파일에만, 허용 목록 0개 | 정적 시험 |
| BR374.2~374.5 | 사람 레인 새 8색, 모델 4번, 스위치, 데이터 파랑, 충돌 셋 해소 | 단위 시험(ΔE·대비·겹침) |
| BR375.1~375.3 | 카드 모양, 장식 움직임 없음, 이모지 0개(⚠·⚙·▶·⏸ 열한 곳 → Icon) | 캡처 표, 정적 시험 |
| BR376.1~376.3 | 정적 시험 하나, 허용 목록 승인 규칙, 토큰 TS 95% | 시험, 커버리지 |
