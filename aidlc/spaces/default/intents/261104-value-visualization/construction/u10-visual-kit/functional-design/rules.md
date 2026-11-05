# 업무 규칙 — U10 공통 시각 부품

> 입력: `entities.md`(이 단계), `inception/user-stories/stories.md`(AC3.2.1·AC3.2.2), `inception/requirements-analysis/requirements.md`(FR2.1 사람 대기 정의, FR3.5, FR6.4, FR8.3, NFR3, NFR8, NFR11), `inception/refined-mockups/{design-system-mapping.md, interaction-spec.md, accessibility-checklist.md}`, `inception/contract-design/contract-summary.md`(C24·C25·C26), `src/shared/time-rules/segments.ts`(기존 runWaits·mergeIntervals·질문 대기 규칙), 이 단계 Q1 A.
>
> 규칙 번호는 이 인텐트에서 BR80부터 쓴다(지난 인텐트 BR1~BR70과 겹치지 않게).

```yaml
rules:
  - id: BR80.1
    statement: 공통 색은 뜻 하나에 정의 하나이고, 화면은 그 정의의 CSS 변수만 쓴다
    category: constraint
    applies_to: SemanticColor
    trigger: 부품·화면이 색을 그릴 때
    logic: IF 색이 페이즈·상태·판정·종류·한 줄 값·모델·에이전트·중립 중 하나의 뜻을 가지면 THEN semanticColor(meaning) 또는 modelAgentColor(index)가 준 변수를 쓴다
    violation: >
      시험 실패 — (1) 색 정의 표(functional-spec.md 1.6)가 C25 SemanticMeaning 값을 빠짐없이 한 줄씩 가진다.
      (2) 그래픽 원천 토큰 하나는 한 range에만 쓰인다. 허용하는 공유는 colorChartsStatusNeutral 하나뿐: status 범위의 해당 없음·판정할 수 없음, neutral 범위, kind 범위의 kind.autonomous(바탕 없이 테두리로만 — functional-spec.md 1.6).
      글자 토큰(colorTextBodyDefault 등)은 뜻을 나르지 않아 이 검사에서 뺀다
    source: FR3.5, AC3.2.1
  - id: BR80.2
    statement: 색은 늘 기호나 글자와 함께 그린다
    category: constraint
    applies_to: StatusBadge, DecisionKindBadge, TraceGauge, 범례
    trigger: 색으로 뜻을 보일 때
    logic: >
      IF 부품이 색을 그리면 THEN 같은 SemanticColor의 labelKey 글자(또는 숫자)를 함께 그리고, glyph가 있으면 glyph도 그린다.
      glyph가 없는 뜻은 series.value와 neutral 둘뿐이며 늘 숫자·이름 글자와 함께 쓰인다(functional-spec.md 1.6)
    violation: 부품 시험 실패(기호·글자 없음)
    source: FR3.5, AC3.2.1, NFR3
  - id: BR80.3
    statement: 색 값은 설치본 Cloudscape 토큰과 같다
    category: constraint
    applies_to: ThemeColorValue
    trigger: 시험 실행(Cloudscape를 올렸을 때 포함)
    logic: >
      IF sourceToken이 fixed가 아니면 THEN 설치본 Cloudscape의 그 토큰 라이트·다크 값과 light·dark가 같아야 한다.
      값 읽는 절차(vitest, node 환경): 파일 node_modules/@cloudscape-design/components/internal/base-theme/styles.scoped.css.
      (1) 토큰 이름 camelCase → kebab-case(colorChartsPaletteCategorical7 → color-charts-palette-categorical-7).
      (2) 변수는 '--' + kebab + '-' + 해시(영숫자 6자)인 이름 하나에 대응한다. 둘 이상이거나 없으면 실패.
      (3) 라이트 표 = 최상위 선택자가 정확히 'body'인 블록들의 변수, 다크 표 = 선택자가 '.awsui-dark-mode:not(#\9)' 하나뿐인 블록들의 변수.
          그 밖 맥락 블록(flashbar, alert, top-navigation, content-header 등 선택자가 다른 블록)은 무시한다.
      (4) 다크 값은 라이트 표 위에 다크 표를 덮어쓴 표에서 푼다. var(--x, fallback)는 --x를 따라가고, 10번 안에 #rrggbb에 닿지 않으면 실패.
      (5) 토큰을 못 찾거나 사슬이 안 풀리면 건너뛰지 않고 실패한다(헛통과 금지).
      이 방식은 승인된 시안 2절의 "라이트·다크 값은 Cloudscape가 바꿔 준다"를 대체한다. 옮긴 값은 Cloudscape의 런타임 변경(compact 모드 등)을 따라가지 않으며, 이 시험이 버전을 올릴 때의 차이를 잡는다
    violation: 일치 시험 실패 — 어느 변수·토큰인지 알리고, 값을 다시 옮겨 적은 뒤 대비 시험을 다시 본다
    source: FR3.5, Q1 A
  - id: BR80.4
    statement: 글자 4.5:1, 그래픽 3:1 명암비
    category: validation
    applies_to: ThemeColorValue
    trigger: 시험 실행
    logic: 라이트 바탕 #ffffff와 다크 바탕 #161d26 각각에서 textVar는 4.5 이상, graphicVar는 3.0 이상. 종류 배지는 배지 바탕과 배지 글자 사이 4.5 이상
    violation: 대비 시험 실패 — 그 뜻의 그래픽에 테두리를 더하거나 글자 토큰으로 바꾼다(design-system-mapping.md 2절)
    source: AC3.2.2, NFR3
  - id: BR80.5
    statement: 라이트·다크 전환은 CSS 변수로만
    category: policy
    applies_to: ThemeColorValue
    trigger: 테마가 바뀔 때(기존 applyMode)
    logic: >
      단일 출처는 TS 색 정의 목록이다. CSS 파일 semantic-colors.css(앱 틀 안, 정적 파일 — CSP가 인라인 style을 막으므로 주입하지 않음)가
      라이트 값을 :root에, 다크 값을 'body.awsui-dark-mode'(기존 applyMode(Mode.Dark)가 body에 붙이는 class) 아래 같은 변수에 둔다.
      인쇄 때도 화면 테마 그대로 둔다(Cloudscape 다크 블록과 달리 @media not print로 감싸지 않음). 부품은 테마를 묻지 않는다
    violation: >
      (1) vitest: CSS 파일을 글자로 읽어 :root와 다크 블록의 변수·값이 TS 목록과 정확히 같은지 확인(다르면 실패).
      (2) Playwright 끝-끝: 라이트와 다크에서 body의 getComputedStyle로 대표 변수 셋(phase.inception, trace.broken, kind.A)의 값이 목록 값인지 확인
    source: FR3.5, AC3.2.2
  - id: BR80.6
    statement: 모델·에이전트 색은 순서대로 아홉 색, 열째부터 기타
    category: calculation
    applies_to: ModelAgentColor
    trigger: 도넛·표가 모델·에이전트 색을 고를 때
    logic: index 0~3 → 범주색 7~10, 4~8 → 범주색 16~20(아홉 색), 9 이상 → neutral(기타)
    violation: 시험 실패(벡터 index 0, 3, 4, 8 → 각 범주색, 9·20 → neutral)
    source: FR7.2(정의만, 적용은 U13·U14)

  - id: BR81.1
    statement: 사람을 기다린 구간 = 승인 대기 ∪ 질문 답 대기
    category: calculation
    applies_to: Interval(humanWaitIntervals)
    trigger: humanWaitIntervals(runs, events, now)
    logic: >
      단계 실행마다(건너뛴 실행 제외) 두 가지 구간을 모아 실행 범위로 자르고 기존 mergeIntervals로 겹침을 하나로 합친다.
      (가) 승인 대기: 기존 runWaits의 모든 대기 구간(닫은 결정이 사람이든 자동이든, 아직 열린 대기는 now까지). 기존 대시보드 waitHours와 같은 모집단이다.
      (나) 질문 답 대기: 사람의 답(isHumanDecision이고 letter a)마다 [그 실행에서 답 시각 이전 마지막 질문 받음, 답 시각].
          답 앞에 질문이 없으면 그 답은 질문 대기를 만들지 않는다(기존 participationSegments의 "실행 시작부터" 대체는 일한 시간 계산용이라 쓰지 않음).
          한 질문에 답이 여러 건이면 첫 답만 그 질문의 대기를 닫는다(뒤 답은 질문 대기를 만들지 않음 — 과대 계산 방지).
      새 함수는 isHumanDecision·eventsByRun이 있는 segments.ts에 두고 index.ts에서 내보낸다
    violation: 시험 실패(벡터 — AC2.1.2: 승인 2h + 질문 1h, 겹침 30분 → 2.5h. 질문 없는 답 → 승인 대기만. 한 질문에 답 둘 → 첫 답까지만. 자동 승인으로 닫힌 대기 → 셈)
    source: FR2.1(Q1 A), C24
  - id: BR81.2
    statement: 주는 서버 시간대 월요일 0시에 시작하고 마지막 주는 진행 중일 수 있다
    category: calculation
    applies_to: WeekWindow
    trigger: weekStartsOf(endInstant, timeZone, 8)
    logic: >
      endInstant는 끝을 포함하지 않는 시각이다(히어로는 now, 보고는 period.to 다음 날 0시). 마지막 주 = endInstant 바로 앞 순간(endInstant − 1ms)이 든 주, 그 앞 7주를 더해 오래된 주부터 오름차순 8개.
      각 주 startMs = 그 시간대 월요일 0시의 UTC ms. 그 시간대에서 월요일 0시가 서머타임 건너뛰기로 없으면 그날의 첫 유효 시각.
      endMs는 파생 값(다음 주 startMs, 마지막 주는 endInstant)으로 계약 C24의 반환에는 넣지 않고 내부 계산에만 쓴다.
      partial = 마지막 주이고 endInstant < 다음 월요일 0시(보고에서 period.to가 일요일이면 false, 히어로의 이번 주는 true)
    violation: 시험 실패(벡터 — 오름차순, 일요일 끝 → partial false, 수요일 now → true, 서머타임 전환 주, 자정 건너뛰기 시간대)
    source: FR2.1, NFR8, C24
  - id: BR81.3
    statement: 구간은 주 경계로 잘라 각 주에 나눠 넣는다
    category: calculation
    applies_to: Interval, WeekWindow
    trigger: splitByWeeks(intervals, weeks, endMs)
    logic: 구간마다 각 주 [startMs, 다음 주 startMs 또는 endMs)와 겹치는 길이를 그 주에 더한다
    violation: 시험 실패(AC2.1.7: 일요일 22시 → 월요일 02시 실행은 앞 주 2h, 뒤 주 2h)
    source: FR2.1, AC2.1.7
  - id: BR81.4
    statement: 요일·시 칸은 서버 시간대 벽시계로 정한다
    category: calculation
    applies_to: WallClockCell
    trigger: wallClockCell(instant, timeZone)
    logic: 그 시간대 벽시계의 요일(월 0)과 시. 서머타임으로 두 번 오는 시각은 같은 칸, 없는 시각은 결과로 생기지 않는다
    violation: 시험 실패
    source: FR6.4, NFR8
  - id: BR81.5
    statement: 기존 시간 함수의 결과는 바뀌지 않는다
    category: constraint
    applies_to: shared/time-rules 기존 내보내기
    trigger: 이 단위의 변경
    logic: 기존 함수는 고치지 않고 새 함수만 더한다. Interval 타입을 내보내기만 더한다
    violation: 기존 time-rules 시험 실패
    source: NFR7, C24

  - id: BR82.1
    statement: 날짜·시간은 앱 언어 형식으로
    category: calculation
    applies_to: formatDateTime, formatRelative
    trigger: 화면이 시각을 글자로 그릴 때
    logic: Intl.DateTimeFormat(ko-KR 또는 en-US, 서버 시간대)로 절대 시각, Intl.RelativeTimeFormat(같은 언어)로 상대 시간("3시간 전" / "3 hours ago"). 60초 미만은 "방금" / "just now"
    violation: 시험 실패
    source: FR8.3(형식 함수만, 적용은 U14), AC8.2.2, NFR8
  - id: BR82.2
    statement: 스파크라인은 빈 주에서 선을 끊고 마지막 주를 다르게 그린다
    category: constraint
    applies_to: Sparkline
    trigger: points에 null이 있거나 currentWeekPartial
    logic: null 점은 그리지 않고 앞뒤 선을 잇지 않는다. 마지막 점은 currentWeekPartial이면 속 빈 점. aria-label은 값 8개를 모두 읽고 null은 "기록 없음"
    violation: 부품 시험 실패
    source: FR2.1(부품, 적용은 U12), AC2.1.4, AC2.1.5
  - id: BR82.3
    statement: 반원 게이지는 이름과 값을 가진 meter다
    category: validation
    applies_to: TraceGauge
    trigger: 게이지를 그릴 때
    logic: denominator > 0이면 role=meter, aria-labelledby=제목, aria-valuemin 0, aria-valuemax=denominator, aria-valuenow=numerator, aria-valuetext=문구. denominator = 0이면 meter 없이 "판정 대상 없음" 글자
    violation: 부품 시험·axe 실패
    source: NFR3(부품, 적용은 U9), interaction-spec TraceGauge
  - id: BR82.4
    statement: 아바타·스켈레톤은 선언과 기본 구현만
    category: policy
    applies_to: Avatar, Skeleton
    trigger: 이 단위
    logic: C25의 props로 선언하고 기본 구현(Avatar = 이름 글자, Skeleton = Cloudscape spinner + busyLabel)을 둔다. 구현 교체는 U14
    violation: 리뷰에서 지적
    source: C25

  - id: BR83.1
    statement: 새 숫자 자리 id 셋을 U3 표에 더한다
    category: constraint
    applies_to: NumberSlotId
    trigger: 이 단위
    logic: SLOT_OWNERS에 dashboard.hero → u8-reports-analytics, intent.detail.trace·intent.detail.traceSummary → u9-traceability. 채우는 단위가 없으면 그리지 않는 기존 규칙 그대로
    violation: 타입 검사 실패(SlotId)
    source: C26
  - id: BR83.2
    statement: VisualKit은 앱 틀의 언어·테마·문구만 읽는다
    category: constraint
    applies_to: VisualKit 모듈
    trigger: 린트
    logic: VisualKit 파일은 app-shell의 messages·shell-context만 가져오고 router·registry·ShellLayout은 가져오지 못한다(ESLint no-restricted-imports). 데이터 요청 코드도 가져오지 못한다(api-client)
    violation: 린트 실패
    source: NFR11, ADR-003
  - id: BR83.3
    statement: 두 자리 단위 번호 시험 폴더를 인식한다
    category: constraint
    applies_to: vitest.config.ts
    trigger: 단위 범위 시험 실행
    logic: >
      단위 인식 정규식을 u\d+로 넓히고 tests/u9-… ~ tests/u14-… 폴더를 include에 더한다.
      PATH_TARGETS의 소유자 칸을 문자열 하나에서 목록으로 바꾼다: src/shared/time-rules/** → [u4-decisions-time, u10-visual-kit, u11-intent-detail, u12-dashboard-hero, u13-cost-report-charts],
      src/server/u5-cost/ledger/** → [u5-cost, u12-dashboard-hero, u13-cost-report-charts], src/server/u8-reports-analytics/calc/** → [u8-reports-analytics, u12-dashboard-hero, u13-cost-report-charts].
      범위 실행에서는 소유자 목록에 그 단위가 있는 기준만 건다. 기준 값(95%)은 그대로
    violation: 시험 설정 시험 실패(u10 범위 실행에 다른 단위 기준이 걸림)
    source: unit-of-work.md U10 시험 설정, NFR9
  - id: BR83.4
    statement: axe는 모든 등급 위반을 센다
    category: policy
    applies_to: 끝-끝 axe 검사
    trigger: npm run verify의 끝-끝 시험
    logic: >
      지금 tests/e2e의 단위별 spec 8개에 각각 복사된 serious·critical 필터를 공용 도우미 하나(tests/e2e/helpers/axe.ts)로 모으고, 모든 등급(minor·moderate 포함)을 세게 바꾼다. 라이트·다크 모두 0건.
      드러난 지난 화면 위반은 이 단위에서 고친다. 고치려면 화면 구조를 크게 바꿔야 하는 위반(그 화면을 맡은 다른 단위 U11~U14의 몫)은 그 단위로 넘기지 않고 요청자에게 목록으로 보고해 정한다
    violation: 끝-끝 시험 실패
    source: NFR3, team.md Testing Posture
```

## 요약

| 묶음 | 규칙 | 뜻 |
|---|---|---|
| BR80 공통 색 | BR80.1~80.6 | 뜻 하나에 정의 하나, 기호·글자 함께, 설치본과 일치, 대비, CSS 변수 전환, 모델·에이전트 순서 |
| BR81 시간 규칙 | BR81.1~81.5 | 사람 대기 합치기, 주 경계, 주별 나누기, 요일·시 칸, 기존 결과 유지 |
| BR82 부품 | BR82.1~82.4 | 날짜 형식, 스파크라인, 게이지 meter, 아바타·스켈레톤 선언 |
| BR83 설정 | BR83.1~83.4 | 자리 id, VisualKit 가져오기 방향, 시험 폴더 인식, axe 모든 등급 |
