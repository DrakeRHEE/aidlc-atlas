# 화면 규칙 — U11 인텐트 상세 재구성

> 입력: `inception/user-stories/stories.md`(US3.1, US3.2, US4.1, US4.2, US5.1~US5.3), `inception/requirements-analysis/requirements.md`(FR3, FR4, FR5, NFR1, NFR3, NFR7), `inception/refined-mockups/{mockups.md 2·6·7절, interaction-spec.md GanttTimeline·DecisionGraphZoom·IntentDetailTabs·FeedFilter, design-system-mapping.md 3절}`, `inception/contract-design/contract-summary.md`(C25, C26, C27), `construction/u10-visual-kit/`(공통 색·부품·시간 규칙), 지금 코드 `src/web/app-shell/router.ts`, `src/web/u4-decisions-time/{IntentDetailPage.tsx, paths.ts, timeline/{StageTimeline.tsx, rows.ts}, graph/{DecisionGraph.tsx, layout.ts}, feed/DecisionFeed.tsx, outputs/OutputPanel.tsx, slots/NumberSlots.tsx, DecisionSearchPage.tsx}`, `src/server/u4-decisions-time/index.ts`(isHumanDecision, participants), `src/shared/time-rules/segments.ts`, `src/web/u7-demo/{scenes.ts, highlight.ts}`, 첫 리뷰(`reviews/review-01.md`, Major 5·Minor 4 — 모두 반영).
>
> U11은 ui 단위라 저장하는 데이터가 없다. 이 파일은 화면 동작 규칙(BR84~BR87)을 번호로 묶어 추적과 시험의 기준으로 쓴다. 서버 API는 바꾸지 않는다(ADR-007).

```yaml
rules:
  - id: BR84.1
    statement: 인텐트 상세는 탭 다섯이고 탭은 주소에 남는다
    category: policy
    applies_to: IntentDetailPage, router, paths
    trigger: 화면 열기, 탭 바꾸기
    logic: >
      탭 정하기: ?tab=이 summary·timeline·decisions·outputs·trace 중 하나면 그 탭. 없거나 모르는 값이면 — ?event=가 있으면 decisions,
      ?output=이 있으면 outputs, 그 밖은 summary(지난 대시보드 최근 결정·결정 찾기 링크가 ?event=만 달고 와도 피드가 보이게).
      trace는 intent.detail.trace 자리를 채우는 단위가 없으면 탭 목록에서 빠지고, 그때 ?tab=trace는 위 규칙의 기본값.
      탭 바꾸기: 앱 틀 라우터에 replaceLocation(href)를 더해(history.replaceState 뒤 지금 navigate와 같은 구독자 알림) 그것으로 tab만 바꾼다.
      탭을 바꾸면 focus는 지운다. stage·unit·event·output은 그대로.
      intentDetailHref가 tab·focus도 받고, 상세 안의 모든 이동(go: 단계 고르기, 사건 열기, 산출물 열기·닫기, OutputPanel)은 지금 tab을 넘겨 탭이 튕기지 않는다
    violation: 화면 시험·끝-끝(결정 찾기 → 상세 피드 행, AC2.11.3) 실패
    source: FR5.1, AC5.1.1, C27
  - id: BR84.2
    statement: 각 탭이 담는 것
    category: policy
    applies_to: IntentDetailPage
    trigger: 탭 그리기
    logic: >
      summary = 인텐트 머리(U1 IntentDetailHeader) + 핵심 숫자 줄(BR84.5) + 자리 intent.detail.traceSummary(U9) + 자리 intent.detail.version(U6).
      timeline = 간트 + [표로 보기](지난 단계 표). decisions = 그래프 + 피드. outputs = 지난 산출물 영역 + 자리 intent.detail.documents(U6).
      trace = 자리 intent.detail.trace(U9). Cloudscape Tabs는 고른 탭만 그린다 — 다른 탭 내용은 DOM에 없어 U7 강조 선택자가 숨은 요소를 잡지 않는다.
      탭을 다시 열면 그 탭은 새로 그려지고 그래프 범위·간트 펼침은 처음 상태다(상태를 들고 있지 않는다)
    violation: 화면 시험 실패
    source: FR5.2, AC5.1.2
  - id: BR84.3
    statement: 다른 단위가 채우는 숫자 칸 값은 그대로다
    category: constraint
    applies_to: 자리 version·documents·cost·traceSummary·trace
    trigger: 탭을 오갈 때
    logic: 자리 부품은 지난 버전과 같은 문맥 키({ intentKey })로 그리며, 같은 스냅샷이면 같은 값이다
    violation: 시험 실패(지난 U6 자리 시험 그대로 통과)
    source: FR5.4, AC5.1.3
  - id: BR84.4
    statement: 단계 선택은 탭을 넘어 유지된다
    category: policy
    applies_to: 간트, 단계 표, 그래프, 피드, 산출물
    trigger: 간트 막대·단계 표 줄 고르기(누름, Enter·Space)
    logic: 지난 U4처럼 ?stage=&unit=을 남기고(tab은 유지 — BR84.1) 그래프·피드·산출물이 그 단계로 걸러진다. 다시 고르면 풀린다. 걸린 상태는 timeline·decisions·outputs 탭 머리에 "<단계>만 보는 중 [풀기]"로 보인다
    violation: 화면 시험 실패
    source: FR5.1(지난 U4 BR30 유지)
  - id: BR84.5
    statement: 요약 탭 핵심 숫자
    category: calculation
    applies_to: SummaryNumbers
    trigger: 요약 탭 그리기
    logic: >
      경과·대기 = 지난 요약 줄과 같은 C12 intentTotal(runs, now)(바뀌지 않음, data-testid u4-summary·u4-summary-value 유지).
      사람 결정 = 사건 중 isHumanDecision 수. 참여자 = 같은 사건들의 서로 다른 personKey 수(서버 U4 집계와 같은 규칙 — actorKind human이고 letter 있음),
      그중 미확인 사람은 "(미확인 n)"으로 덧붙임. 비용 = 자리 intent.detail.cost(BR84.6).
      hasAudit가 false면 경과·대기·사람 결정·참여자 자리에 지난 문구 "시간 기록 없음"(u4.hours.none), 사건 0개면 사람 결정 0·참여자 0
    violation: 화면 시험 실패(고정 사건 벡터: 사람 결정 3, 참여자 2, 미확인 1)
    source: FR5.2, AC5.1.2
  - id: BR84.6
    statement: 요약 탭 비용 자리
    category: policy
    applies_to: 자리 intent.detail.cost(U5 채움)
    trigger: 요약 탭 그리기
    logic: >
      U5가 기존 /cost/summary?level=intent&key=<intentKey>로 불러 큰 숫자(추정 표시, 지난 estimateText)를 그린다. 불러오는 중 = spinner,
      실패 = "불러오지 못함", 비용 정보 없음 = 지난 reasonText(noInfoReason). 자리 id는 C26 표에 더하는 변경으로 기록한다(contract-summary C26 갱신)
    violation: U5 자리 시험 실패
    source: FR5.2, AC5.1.2

  - id: BR85.1
    statement: 간트 줄과 막대
    category: calculation
    applies_to: GanttTimeline, gantt-rows(순수 함수)
    trigger: 타임라인 탭 그리기
    logic: >
      줄 순서와 단계 상태는 지난 timeline/rows.ts의 buildTimelineRows를 그대로 쓴다(상태 파일에 없는 단계는 끝에).
      줄 하나 = (stage, unit). 같은 단계·단위가 다시 실행되면(revising 등) 한 줄에 막대가 여럿(시작순). Construction 단계는 단계마다 머리 줄 하나(모든 단위 실행을 덮는 범위)와 접힌 단위 줄들.
      막대 = [startedAt, completedAt 또는 now], 진행 중이면 끝에 → 화살표와 "진행 중". 막대 안 대기 = 그 실행의 runWaits 구간(빗금).
      시간축 시작 = 첫 시작, 끝 = 진행 중 실행이 있으면 now, 없으면 마지막 끝(한 정의).
      줄 머리 = 페이즈 색 칩(VisualKit phase.*, checklist phase가 없거나 모르는 값이면 neutral + "기타") + 페이즈 이름 + 단계 이름
    violation: 순수 함수·화면 시험 실패
    source: FR3.1, FR3.2, FR3.4, AC3.1.1, AC3.1.3
  - id: BR85.2
    statement: 간트 툴팁과 표로 보기
    category: policy
    applies_to: GanttTimeline
    trigger: 막대에 포커스·마우스
    logic: >
      툴팁 = 단계 이름 · 시작 → 끝 시각 · 경과 · 대기(C12 runTotal). 시각은 VisualKit formatDateTime(앱 언어, 이 브라우저 시간대 —
      지난 localDateTime과 같은 시간대, Intl.DateTimeFormat().resolvedOptions().timeZone). [표로 보기]는 지난 단계 표(StageTimeline)를 그대로 펼친다
    violation: 화면 시험 실패
    source: FR3.3, AC3.1.2
  - id: BR85.3
    statement: 간트 빈 상태
    category: validation
    applies_to: GanttTimeline
    trigger: 단계 실행 0개
    logic: 간트 대신 "아직 시작한 단계가 없습니다"
    violation: 화면 시험 실패
    source: FR3.6, AC3.1.4
  - id: BR85.4
    statement: 간트 키보드
    category: policy
    applies_to: GanttTimeline
    trigger: 키보드
    logic: >
      단위 줄 펼침 버튼은 각자 Tab 정지(aria-expanded). 막대 영역은 Tab 정지 하나(roving): ↑↓ 줄, ←→ 같은 줄의 앞·뒤 막대, Home·End 처음·마지막 막대.
      포커스가 막대에 닿으면 툴팁, Esc는 툴팁만 닫음, Enter·Space = 그 막대의 단계 고르기(BR84.4)
    violation: 끝-끝·화면 시험 실패
    source: NFR3, AC3.1.2

  - id: BR86.1
    statement: 묶음 계산(완전한 절차)
    category: calculation
    applies_to: graph/cluster.ts clusterLane(순수 함수)
    trigger: 보이는 범위가 정해질 때, 레인마다
    logic: >
      입력: 그 레인의 범위 안 점들의 x(고정 좌표 폭 1000, 그리는 폭 0~756 — 이름 열 220·오른쪽 24 제외), 시각순.
      1단계(8 묶기): 왼쪽부터 훑어 무리를 만든다. 다음 점과 무리의 마지막 점의 x 차이가 8 이하면 같은 무리(사슬), 아니면 새 무리.
      표시의 x = 무리 첫 점 x와 마지막 점 x의 가운데(점 하나면 그 점 x).
      2단계(24 합치기): 표시를 왼쪽부터 쌓으며(스택), 새 표시와 스택 맨 위 표시의 x 차이가 24보다 작으면 둘을 합쳐 하나로(구성원 합침, x = 합친 첫·마지막 점의 가운데),
      합친 표시를 다시 새 표시로 보고 스택 맨 위와 또 비교한다(연쇄). 끝나면 이웃 표시 사이 x 차이가 모두 24 이상.
      결과: 표시마다 { x, members(시각순), kind: point|cluster }. x는 늘 0~756 안이고 레인당 표시 수 ≤ floor(756 / 24) + 1 = 32 ≤ 1000 ÷ 8.
      점은 시각 위치에서 밀지 않는다(지난 POINT_GAP 밀기 대체).
      0단계(짝 D 떼기, 2026-11-06 요청자 결정): 같은 레인·같은 범위 안에 자기 승인 A가 있는 D(eventId = `<그 A의 eventId>:D`)는 1·2단계 입력에서 뺀다.
      그 A가 point 표시가 되면 D는 자기 point 표시를 따로 받아 A와 같은 x, 레인 안 아래로 비켜 그린다(따로 누를 수 있음).
      그 A가 cluster에 들면 D는 그 cluster의 구성원에 더한다(수에 셈). 자기 A가 범위 밖이거나 다른 레인이면 D는 보통 점처럼 1단계부터 따른다.
      표시 수 상한은 짝 D 표시를 뺀 수로 센다
    violation: 순수 함수 시험 실패(벡터: 8 이하 사슬, 9 떨어짐, 연쇄 합침, 맨 오른쪽 756, 한 점, 2,000점에서 표시 ≤ 32, 같은 시각 A+짝 D → A point + D point, A가 묶이면 D도 그 묶음, 짝 없는 D는 보통 점)
    source: FR4.3, FR4.4, AC4.2.2, AC4.2.3, design-system-mapping 3절
  - id: BR86.2
    statement: 보는 범위와 확대·이동
    category: calculation
    applies_to: graph/viewport.ts(순수 함수), layoutGraph
    trigger: 미니맵 끌기, 버튼, 단축키, 묶음 누름
    logic: >
      전체 범위 = 지금 layoutGraph의 timeRange(실행·사건 모두 덮음, 바뀌지 않음). layoutGraph에 range 입력을 더해: 범위 밖 점은 그리지 않고,
      실행 구간 선은 범위로 자르며, 레인 순서·사람 색·"others" 묶음은 범위와 상관없이 전체 사건으로 정한다(지금 colorIndexes·personOrder 그대로).
      최소 범위 = min(1분, 전체 길이). 확대 = 가운데 기준 길이 절반(최소 범위 아래로 안 감), 축소 = 두 배(전체 넘지 않음),
      좌·우 = 길이의 1/4 이동(전체 끝에서 멈춤), 확대 해제 = 전체. 묶음 누름 = 그 묶음 첫·마지막 점 시각에 앞뒤 길이 10% 여유(최소 범위 보장).
      전체 길이가 최소 범위와 같으면(결정 1개 등) 확대·좌우 버튼은 꺼짐(disabled). 미니맵 손잡이 한 칸 = 전체의 1/100, PageUp/Down = 1/10,
      두 손잡이는 시작 ≤ 끝 − 최소 범위를 지킨다(넘으면 그 자리에서 멈춤)
    violation: 순수 함수 시험 실패
    source: FR4.1, AC4.1.1, AC4.1.2, interaction-spec DecisionGraphZoom
  - id: BR86.3
    statement: 단계 경계선
    category: calculation
    applies_to: DecisionGraph
    trigger: 그리기
    logic: 보이는 범위 안에서 단계 실행이 시작하는 시각마다 세로 점선과 단계 이름(12px). 같은 시각에 여럿이면 하나만, 이름이 겹치면 뒤 이름을 줄임표로(전체 이름은 title·aria-label)
    violation: 화면 시험 실패
    source: FR4.2, AC4.2.1
  - id: BR86.4
    statement: 첫 A 확대(시연 장면 3)
    category: calculation
    applies_to: graph/viewport.ts
    trigger: 의사결정 탭이 ?focus=first-A와 함께 그려질 때마다(탭을 다시 열거나 장면을 다시 재생해도)
    logic: >
      첫 A = 문서 순서(레인 순서, 레인 안 시각순)로 처음 그려지는 letter A 점(자동 승인 포함). 그 시각 t를 가운데로 전체 범위에서 시작해
      길이를 반씩 줄여, BR86.1로 t의 점이 kind point(묶이지 않음)가 되는 첫 범위에서 멈춘다. 범위가 전체를 넘으면 길이를 유지한 채 안으로 옮긴다.
      최소 범위에서도 묶이면 최소 범위로 연다. A 점이 없으면 전체 범위. focus는 주소에 그대로 둔다(탭을 바꿀 때만 지움 — BR84.1, U7 끝-끝의 주소 일치 확인 유지)
    violation: 순수 함수 시험·끝-끝(장면 3) 실패
    source: FR5.5, AC5.3.1, mockups.md 6절
  - id: BR86.5
    statement: 그래프 키보드와 이름
    category: policy
    applies_to: DecisionGraph
    trigger: 키보드
    logic: >
      버튼 줄 [축소][확대][왼쪽으로][오른쪽으로][확대 해제] 각자 Tab 정지. 그래프 점 영역 Tab 정지 하나(roving): ←→ 같은 레인 앞·뒤 표시,
      ↑↓ 위·아래 레인 가장 가까운 x의 표시, Home·End 레인 처음·끝. Enter·Space = 점이면 지난 상세 dialog, 묶음이면 확대.
      Esc = 상세 닫고 그 점으로. 단축키(그래프에 포커스) - + [ ] 0.
      확대(버튼·단축키·묶음) 뒤 포커스는 그래프 머리 "표시: <범위>" 글자(tabindex -1). 범위가 바뀌어 roving 중인 표시가 묶음에 들어가면 포커스 대상은 그 묶음, 범위 밖으로 나가면 범위 안 가장 가까운 표시.
      점 aria-label = "<종류 이름>, <사람 또는 AI>, <시각>, <단계>", 묶음 = "점 n개, <시각 범위>, 눌러서 확대". 미니맵 손잡이 role slider(이름·aria-valuemin·max·now·valuetext).
      범위가 바뀌면 LiveRegion "<범위> 표시, 표시 n개"
    violation: 끝-끝·화면 시험 실패
    source: NFR3, AC4.1.2, interaction-spec DecisionGraphZoom
  - id: BR86.6
    statement: 그래프 빈 상태, 연결선, 표로 보기, 지난 뜻 유지
    category: constraint
    applies_to: DecisionGraph
    trigger: 그리기
    logic: >
      결정 0개면 그래프·미니맵 대신 "이 인텐트에는 의사결정 기록이 없습니다". 점 글자·모양·사람 레인 색·상세 내용은 지난 U4 그대로, data-testid u4-graph-point·data-letter 유지(묶음은 data-testid u4-graph-cluster).
      변경 요청 연결선(지난 BR29.3, R → 같은 단계의 다음 점): 양 끝이 보이는 표시이면 그 표시(점 또는 그 점이 든 묶음)끼리 긋고, 한 끝이 범위 밖이면 긋지 않는다. 같은 표시 안이면 긋지 않는다.
      [표로 보기]는 지금 보이는 범위 안의 점 전부(묶음을 풀어 한 줄씩)를 나열한다 — 전체 범위(기본)에서는 지난처럼 모든 점이라 "점 수 = 표 줄 수"(AC2.13.4)가 그대로다
    violation: 화면 시험 실패
    source: FR4.4, FR4.5, AC4.2.4, AC4.2.5
  - id: BR86.7
    statement: 다시 그리기 100ms
    category: constraint
    applies_to: DecisionGraph, layoutGraph, clusterLane
    trigger: 확대·이동
    logic: >
      (가) 순수 계산: 점 2,000개(레인 8개)에서 범위 하나에 대한 layoutGraph + clusterLane + 연결선 계산이 node 시험으로 로컬 30ms, CI 60ms 이하.
      연결선은 레인·단계별로 다음 점 위치를 한 번 훑어 미리 정한다(지금 points.slice(i+1).find의 O(n²) 대체).
      (나) 그리기: Playwright에서 점 2,000개 고정 시험 인텐트를 열고 [확대] 누름부터 새 "표시:" 글자가 나타날 때까지 100ms 이하(CI 200ms)
    violation: 성능 시험 실패
    source: NFR1, AC4.1.1

  - id: BR87.1
    statement: 피드 기본 사람 결정만
    category: policy
    applies_to: DecisionFeed
    trigger: 의사결정 탭 열기
    logic: >
      SegmentedControl 두 칸 "사람 결정만"(기본) / "전체 보기". 사람 결정 판정은 shared time-rules의 isHumanDecision 하나를 쓴다
      (지금 segments.ts 안 함수 — actorKind human, subkind autonomous 아님, letter A·R·a — 를 index.ts에서 내보냄. 서버 U4의 같은 이름 함수와 같은 결과임을 시험으로 확인).
      바꿔도 서버를 다시 부르지 않는다. 지난 종류·사람 필터는 그대로 함께 걸린다.
      예외: ?event=의 목표 행(결정 찾기·대시보드·그래프 [피드에서 열기])이 사람 결정이 아니면 보기가 "전체 보기"로 열리고 목표 행이 보인다(지난 BR30.3 — 목표 행은 늘 보임 — 유지)
    violation: 화면 시험 실패(사람 결정 기본, 자동 승인 목표 행 → 전체 보기)
    source: FR5.3, AC5.2.1
  - id: BR87.2
    statement: 시연 장면 경로와 대표 인텐트 조건
    category: policy
    applies_to: DemoGuide(U7 scenes.ts), DemoData
    trigger: 장면 3·4·6
    logic: >
      장면 3 경로 /intents/:featuredIntentKey?tab=decisions&focus=first-A, 장면 4 ?tab=timeline, 장면 6 ?tab=outputs. 강조 선택자·장면 수·순서·문구 그대로.
      간트 루트에 data-testid u4-timeline, 산출물 영역 u4-outputs 유지.
      대표 샘플 인텐트(demo-guide.json featuredIntent)의 첫 A가 BR86.4로 묶이지 않는 범위에 들어가는지 시험으로 확인한다(샘플 기록 그대로에서 통과하면 샘플은 바꾸지 않음, 안 되면 샘플 감사 기록 생성기에서 그 인텐트의 첫 A 주변 간격만 늘림)
    violation: 끝-끝(장면 1~8 강조 대상 찾기)·대표 인텐트 시험 실패
    source: FR5.5, AC5.3.1
  - id: BR87.3
    statement: 같은 뜻 같은 색(간트·그래프 몫)
    category: constraint
    applies_to: GanttTimeline, DecisionGraph
    trigger: 그리기
    logic: 페이즈 칩·대기 빗금은 VisualKit phase.* 색, 진행 중 화살표는 trace.in-progress, 그래프 단계 경계는 회색(페이즈 색 아님). 모든 색 옆에 이름 글자나 무늬
    violation: 화면 시험 실패
    source: FR3.5, AC3.2.1
```

## 요약

| 묶음 | 규칙 | 뜻 |
|---|---|---|
| BR84 탭 틀 | 84.1~84.6 | 탭 다섯·주소(replace 이동, tab 유지, ?event·?output 추론), 탭 내용, 다른 단위 값 유지, 단계 선택 유지, 핵심 숫자, 비용 자리 |
| BR85 간트 | 85.1~85.4 | 줄·막대(다시 실행, 폴백, 시간축 끝), 툴팁·표, 빈 상태, 키보드 |
| BR86 그래프 | 86.1~86.7 | 묶음 완전한 절차, 범위·확대·이동, 단계 경계선, 첫 A 확대(매번), 키보드·포커스, 빈 상태·연결선·표, 100ms 측정 |
| BR87 피드·시연·색 | 87.1~87.3 | 사람 결정만(shared 판정, 목표 행 예외), 장면 경로·대표 인텐트, 같은 뜻 같은 색 |
