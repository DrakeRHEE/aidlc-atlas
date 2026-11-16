# 업무 규칙 — U40 u40-screens-intent-detail

> 입력: `functional-design-questions.md`(Q1 A, Q2 C, Q3 A), `inception/user-stories/stories.md`(US9.3 AC9.3.1~AC9.3.5, US9.4 AC9.4.1~AC9.4.3, US9.5 AC9.5.1~AC9.5.4, US9.6 AC9.6.1~AC9.6.5), `inception/requirements-analysis/requirements.md`(FR9.1, FR9.3), `inception/refined-mockups/mockups.md`(0.3, 4·7·8절), 스타일 가이드(SG-3~6·17·22·24·29·33·34·38, 4장 네 줄), `functional-spec.md` 3절의 코드 조사.
>
> 이 단위는 인텐트 상세 화면의 배치와 모양만 바꾼다. 숫자의 값·뜻·계산과 API 응답 모양은 바꾸지 않는다(NFR5). U17 간트 묶음 구조, 그래프의 줌·팬·미니맵·키보드는 그대로다. 요약 탭 맨 위의 브리핑 자리(U32·U33)는 위치만 지킨다. 이 판은 자문 검토(NOT-READY, Major 3·Minor 9) 뒤에 고친 판이다.

```yaml
rules:
  # BR401 — 머리 (US9.3, SG-24)
  - id: BR401.1
    statement: 머리의 키-값은 4열 한 줄이다. 상태 · 플랜 · 현재 단계 · 시작이다(Q1 A).
    category: policy
    applies_to: web-u1 IntentDetailHeader(인텐트 상세와 조직 탐색 상세 판이 함께 씀)
    trigger: 그릴 때
    logic: Cloudscape `KeyValuePairs columns={4}`이다. 값과 문구 키는 지금 그대로다(상태 `StatusLabel`, 플랜 `intent.scope` 또는 "—", 현재 단계 `ProgressCell`, 시작 `formatDateTime`). 현재 단계 칸의 글자는 지금 규칙 그대로다. 진행 중 인텐트는 지금 단계 이름이고, 완료 인텐트는 "✓ 완료 · 끝난 단계 n/m"이다(`stageCellText`). 지금의 다섯째 칸 "단계 진행"은 키-값에서 빼고 단계 띠(BR401.2)로 옮긴다. 이동 경로와 h1(제목 + 한 줄 설명)은 지금 그대로다.
    violation: 화면 시험(칸 넷·순서·값), 기존 머리 시험 이전
    source: AC9.3.1, AC9.3.5, Q1 A
  - id: BR401.2
    statement: 단계 띠는 페이즈 다섯을 그린다. 페이즈마다 페이즈 색 점 + 이름 + 상태 아이콘이다.
    category: policy
    applies_to: web-u1 새 부품 PhaseStrip, app-shell 새 순수 파일 phase-progress.ts
    trigger: 그릴 때
    logic: 순서는 고정이다(초기화 → 아이디어 → 인셉션 → 컨스트럭션 → 운영). 기록의 `phaseProgress` 이름은 대소문자·공백을 무시하고 이 다섯에 맞춘다. 이 맞춤 함수는 app-shell 공용 순수 파일 `src/web/app-shell/visual/phase-progress.ts`에 둔다(`canonicalPhase(name)`, `phaseStripModel(phaseProgress)`). U4 간트 묶음(`gantt-groups.ts`)도 같은 `canonicalPhase`를 쓰게 바꿔 맞춤 코드가 두 벌이 되지 않게 한다(U1은 U4를 가져올 수 없음). 이름은 화면 언어의 페이즈 문구(`u10.visual.meaning.phase.*`)다. 기록의 영어 글자를 그대로 쓰지 않는다. 색 점은 의미 색 `--atlas-g-phase-<phase>`다(새 색 없음). 상태와 아이콘은 확인됨 ✓, 건너뜀 —, 진행 중 ●, 대기는 아이콘 없음이다. 보이는 이름·아이콘·색 점은 `aria-hidden`이다. 페이즈마다 화면 읽기 전용 글자 "<페이즈>: <상태>"(`u1.phase.*` 문구)를 하나만 둔다. 그래서 두 번 읽히지 않고, 색만으로 상태를 전하지 않는다(C2). 목록은 `ul`/`li`이고 이름은 "단계 진행"(지금 칸 라벨)이다. 1440px 인텐트 상세에서는 한 줄이다. 좁은 곳(조직 탐색 상세 판, 900px 등)에서는 페이즈 단위로 다음 줄로 넘어간다. 다섯 이름 밖의 페이즈(플러그인 등)는 띠에 그리지 않는다(functional-spec.md 2절).
    violation: 화면 시험(다섯 순서, 아이콘·화면 읽기 글자 한 번, 색 토큰, ko·en, 좁은 폭 줄넘김), 순수 시험(맞춤 함수)
    source: AC9.3.3, SG-24
  - id: BR401.3
    statement: 기록에 없는 페이즈는 건너뜀으로 그린다.
    category: policy
    applies_to: PhaseStrip
    trigger: `phaseProgress`에 그 페이즈가 없을 때(범위 classic의 아이디어 등)
    logic: 오류 없이 "—"와 "건너뜀"으로 그린다. `phaseProgress`가 비어 있으면(기록 없음) 띠 대신 지금처럼 "—" 한 글자다.
    violation: 화면 시험(classic 표본, 빈 맵)
    source: AC9.3.4
  - id: BR401.4
    statement: 머리 카드 높이는 1440×900에서 135px 이하다(AC의 약 270px의 절반).
    category: constraint
    applies_to: 머리 카드(Container)
    trigger: 1440×900, 샘플 인텐트
    logic: 재는 것은 키-값과 단계 띠를 담은 머리 카드(Container)의 테두리 상자 높이다(새 시험 id `intent-detail-header-card`). h1과 이동 경로는 재지 않는다. 스타일 가이드의 관찰("머리 카드가 화면 높이의 1/3")이 카드를 가리키기 때문이다(functional-spec.md 2절). 판정 기준은 AC의 270px를 고정으로 쓴 135px다. 코드를 고치기 전 같은 화면의 카드 높이(기준선)도 재서 코드 요약에 함께 적는다. 새 높이 어림은 약 116px다. 135px를 넘으면 줄이는 순서는 이렇다. (1) 키-값과 띠 사이 간격을 s → xs로, (2) 띠의 위아래 여백을 없앤다.
    violation: e2e(1440×900 카드 높이 ≤ 135px)
    source: AC9.3.2

  # BR402 — 요약 탭 KPI 줄 (US9.4, SG-3~6·17)
  - id: BR402.1
    statement: 요약 탭의 숫자는 KPI 줄 하나다. 칸은 경과 · 대기 · 비용 · 사람 결정 · 지렛대 · 추적이다.
    category: policy
    applies_to: web-u4 SummaryTab
    trigger: 그릴 때
    logic: 배치는 Cloudscape `ColumnLayout variant="text-grid" columns={칸 수} minColumnWidth={160}`이다(`borders` 없음). `minColumnWidth`를 주면 열 수가 4를 넘어도 칸 폭이 정해진다. 그래서 1440px 본문(약 1,100px)에서는 여섯 칸이 한 줄이다. 900px 부근에서는 160px보다 좁아지지 않게 다음 줄로 넘어간다. 칸 수는 데이터 응답이 아니라 등록으로 정한다. 경과·대기·사람 결정은 늘 있다. 비용·지렛대·추적은 그 자리가 등록되어 있으면(`useFilledSlots`) 늘 칸을 그리고, 값이 없을 때는 그 칸 안에서 "—"로 보인다(BR402.7). 그래서 응답이 온 뒤 칸 수나 폭이 바뀌지 않는다. 칸마다 라벨(small) → 숫자(`metric`) + 단위(body·normal, SG-5) → 보조 줄(small, 두 줄까지)이다. 경과와 대기는 지금 한 칸("경과 38.4h (대기 4.8h)")을 두 칸으로 나눈다. 비용 칸은 지금처럼 U5 자리다. 지렛대 칸은 U10 자리 `intent-summary.extra-line`, 추적 칸은 U9 자리 `intent.detail.traceSummary`가 채운다. 둘은 지금 KPI 줄 밖의 따로 떨어진 줄이었다. 이제 KPI 줄의 `ColumnLayout` 자식 자리로 옮긴다(자리 id는 그대로, U4는 `NumberSlot`으로만 받음).
    violation: 화면 시험(칸 순서·수가 등록으로 정해짐, 자리 위치, 숫자 클래스), e2e(1440px 한 줄, 900px 줄넘김)
    source: AC9.4.1, AC9.4.2
  - id: BR402.2
    statement: 참여자 수는 사람 결정 칸의 보조 줄이다(Q2 C).
    category: policy
    applies_to: SummaryTab 사람 결정 칸
    trigger: 그릴 때
    logic: 큰 숫자는 사람 결정 수이고, 보조 줄은 "참여자 {n}명"(지금 참여자 칸의 값과 문구)이다. 지금의 참여자 칸은 없어진다. 시험 id `u4-summary-participants`는 보조 줄 요소로 옮긴다.
    violation: 화면 시험(보조 줄 글자·값, 시험 id)
    source: AC9.4.1, Q2 C
  - id: BR402.3
    statement: 지렛대 칸은 배수가 숫자이고, 사람·전체 시간과 규모 글자가 보조 줄이다.
    category: policy
    applies_to: web-u10 LeverageLine(칸 모양으로)
    trigger: 그릴 때
    logic: 라벨 "지렛대", 숫자 "×{n}"(metric), 보조 줄은 지금 줄의 "사람 {h}h → {t}h 분량"과 규모 글자(완료 단위 등)를 " · "로 이은 글이다(두 줄까지, SG-17). 값과 문구 키는 지금 그대로다. 지렛대 값이 없고 규모만 있으면 숫자 자리에 "—", 보조 줄에 규모 글자를 둔다. 상태별 모양은 BR402.7 표다. 지금처럼 `null`을 돌려 칸이 사라지는 일은 없다.
    violation: 화면 시험(값 그대로, 숫자·보조 줄 위치, 상태 넷), 기존 U24 시험 이전
    source: AC9.4.2, AC9.4.3
    change: "2026-11-16 U40 NFR 설계 Q1 A — 규모 글자는 칸 보조 줄이 아니라 KPI 줄 바로 아래 한 줄(자리 intent-summary.extra-line)이다. 지렛대 칸은 새 자리 intent.detail.leverage이고 보조 줄은 시간 글자만이다. 근거는 nfr-design/performance-design.md 4절이다."
  - id: BR402.4
    statement: 추적 칸은 상위 FR 충족 수가 숫자이고, 하위 FR·NFR Met·끊김과 링크가 보조 줄 두 줄이다.
    category: policy
    applies_to: web-u9 TraceSummaryLine(칸 모양으로)
    trigger: 그릴 때
    logic: 라벨 "추적"이다. 숫자는 상위 FR "{met}/{total}"(metric)이다. 보조 줄 1은 "하위 FR {sub} · NFR Met {nfr}"이고, 보조 줄 2는 "끊김 {broken} · 추적 보기 →" 링크다(링크 목적지는 지금 그대로). 아직 추적 전(not-yet)이면 보조 줄 2가 "아직 추적 전 · 추적 보기 →"다(지금 `textNotYet`의 뜻). 지금 한 문장 메시지(`u9.summary.text` = "상위 FR · 하위 FR · NFR Met · 끊김", `textNotYet`)는 새 키 셋으로 나눈다. 새 키는 숫자 꼴, 보조 줄 1, 보조 줄 2·not-yet 꼴이다(ko·en). 옛 두 키는 다른 곳에서 쓰지 않으면 지운다(코드 생성 첫머리에 `tree-model.ts` 등 사용처를 확인). 지금 32px 굵게 그리던 한 줄 글자(값 전체가 큰 숫자)는 없어진다. 값과 그 뜻은 넷 모두 그대로 보인다(AC9.4.3). 상태별 모양은 BR402.7 표다.
    violation: 화면 시험(네 값 그대로, 숫자·보조 줄 두 줄·링크, not-yet), 기존 U9·U18·U20·U26 시험 이전
    source: AC9.4.2, AC9.4.3, SG-3
    change: "2026-11-16 U40 NFR 설계(검토 Major 2) — 보조 줄은 한 글 '하위 FR · NFR Met · 끊김'(또는 '· 아직 추적 전')이고 두 줄 안이다. 추적 탭 링크는 보조 줄이 아니라 칸 라벨 '추적'이다(MetricCard href). 숫자 옆에 단위 '상위 FR'을 둔다. KPI 칸 높이 고정(NFR1.402)과 두 줄 규칙(SG-17) 때문이다. 근거는 nfr-design/security-design.md 4절이다."
  - id: BR402.5
    statement: 버전 줄은 굵지 않은 보조 색이다.
    category: policy
    applies_to: web-u6 IntentVersion
    trigger: 그릴 때
    logic: 지금 `Box variant="strong"`을 보조 색 본문 글자로 바꾼다. 글자·하니스 표기·"추정 근거" 펼침은 그대로다.
    violation: 화면 시험(굵기 없음, 글자 그대로)
    source: AC9.4.1, SG-6
  - id: BR402.6
    statement: KPI 칸의 숫자는 metric 크기이고 단위는 body 크기·normal 굵기다.
    category: constraint
    applies_to: app-shell/visual MetricCard
    trigger: 그릴 때
    logic: U38 `MetricCard`에 선택 속성 `numberSize?: 'display' | 'metric'`을 더한다(기본 'display', 지금 다른 화면 그대로). 'metric'이면 숫자는 `--atlas-font-metric-*`(24/30, 굵게)다. 단위(`unit` 속성)는 지금 숫자의 0.6em 대신 `--atlas-font-body-size`(14px), normal 굵기, 본문 색이다. 시험 id가 붙은 숫자 요소(`u4-summary-value` 등)는 숫자 글자만 담고, 단위는 그 밖의 `unit` 요소다. 그래서 기존 시험의 "4.1h" 같은 글자 단언은 숫자 단언과 단위 단언 둘로 나뉜다(단언 수는 늚). 경과·대기 숫자는 지금 형식 함수(`hoursWithDays` 등)의 숫자 부분이고 단위는 "h"다. 다른 화면의 MetricCard 숫자 크기는 그 화면 단위가 정한다(functional-spec.md 2절).
    violation: 화면 시험(클래스, 단위 크기·굵기), 기존 U18 e2e의 요약 탭 글자 크기 단언 이전(32 또는 24 → 24)
    source: AC9.4.2, SG-4, SG-5
  - id: BR402.7
    statement: KPI 칸마다 불러오는 중·없음·실패의 모양이 정해져 있고, 칸 높이는 같다.
    category: policy
    applies_to: SummaryTab, LeverageLine, TraceSummaryLine, U5 비용 자리
    trigger: 그릴 때
    logic: |
      | 칸 | 불러오는 중 | 없음 | 실패 |
      |---|---|---|---|
      | 경과·대기 | (U4 요청과 함께, 지금 스켈레톤) | 숫자 "—", 보조 줄 "시간 정보 없음"(지금 문구) | (U4 요청 실패, 지금 그대로) |
      | 비용(U5) | 지금 U5 pending 표시를 숫자 자리 대신 보조 줄에 | 숫자 "—", 보조 줄 지금 U5 none 문구 | 지금 U5 표시를 보조 줄에 |
      | 지렛대(U10) | 칸 모양의 스켈레톤(라벨 보임, 숫자·보조 줄 자리 회색) | 숫자 "—", 보조 줄 "정보 없음"(지금 404·없음 문구, 없으면 새 키) | 숫자 "—", 보조 줄 실패 문구 + [다시 시도] 링크 단추 |
      | 추적(U9) | 칸 모양의 스켈레톤(지금 `Spinner`를 숫자 자리에 두지 않음) | 숫자 "—", 보조 줄 `u9.none`(추적 정보 없음) | 숫자 "—", 보조 줄 실패 문구 + [다시 시도] |
      숫자 자리에는 숫자나 "—"만 들어간다(긴 글자를 metric 크기로 그리지 않음). 상태 글자는 모두 보조 줄(small)이다. 칸 높이는 MetricCard 최소 높이(96px) 그대로이고, 한 줄의 칸은 가장 높은 칸에 맞춰 같은 높이다(ColumnLayout 기본).
    violation: 화면 시험(칸마다 네 상태), axe
    source: AC9.4.2, NFR6

  # BR403 — 타임라인 탭 (US9.5, SG-34·29·36)
  - id: BR403.1
    statement: 간트 막대는 높이 12px 이상이고 페이즈 색이다. "기타" 묶음의 막대는 중립 색이다.
    category: constraint
    applies_to: web-u4 GanttTimeline
    trigger: 그릴 때
    logic: 지금 막대는 20px이고 페이즈 색(`--atlas-g-phase-*`)이라 그대로 둔다. 다섯 페이즈에 맞지 않는 단계를 모은 "기타" 묶음(`OTHER_GROUP`)의 막대는 지금처럼 중립 색(`--atlas-g-neutral`)이다. 이 규칙을 시험으로 고정한다.
    violation: e2e(막대 높이 ≥ 12px, 채움 색이 페이즈 토큰), 화면 시험(기타 묶음 중립)
    source: AC9.5.2
  - id: BR403.2
    statement: 범례는 차트 아래에 있고, 화면에 있는 페이즈의 색과 승인 대기·진행 중 표시를 Cloudscape 크기 글자로 보인다.
    category: policy
    applies_to: GanttTimeline 범례
    trigger: 그릴 때
    logic: 범례 항목 순서는 이렇다. 이 간트에 나온 페이즈(색 점 + 화면 언어 이름, 페이즈 순서) → 기타(중립 점, 기타 묶음이 있을 때만, 지금 문구 "기타") → 승인 대기(빗금) → 진행 중이다. 지금의 중립 회색 "작업 구간" 견본은 페이즈 색 항목으로 바뀐다. 글자는 small 토큰(12px)이다. 범례는 차트 아래다(SG-29, 지금은 위).
    violation: 화면 시험(항목·순서·색, 기타 있음·없음), e2e(범례 글자 크기·위치)
    source: AC9.5.2, SG-29
  - id: BR403.3
    statement: 펼침 단추는 Cloudscape 확장 아이콘이다. 묶음 구조는 그대로다.
    category: policy
    applies_to: GanttTimeline 묶음 머리, 단위 펼침
    trigger: 그릴 때
    logic: 페이즈 묶음 머리 단추와 컨스트럭션 단위 펼침 단추의 ▾/▸ 글자를 Cloudscape `Icon`(`caret-down-filled`/`caret-right-filled`)으로 바꾼다. 단추 요소, `aria-expanded`·`aria-controls`, 키보드(Enter·Space), 묶음 순서·`stageCount`·경과 합은 그대로다. 묶음 머리에 그 페이즈의 색 점(기타는 중립)을 둔다. 머리 글자는 지금 문구 그대로다.
    violation: 화면 시험(아이콘 이름, 속성), 기존 U17·U11 시험 그대로 녹색, e2e(키보드로 펼침)
    source: AC9.5.3, AC9.5.4
  - id: BR403.4
    statement: 간트의 "표로 보기"는 U38 `TableViewToggle`이다.
    category: policy
    applies_to: GanttTimeline 머리 actions
    trigger: 그릴 때
    logic: 지금 Cloudscape `Button`(ariaExpanded, "표로 보기"/"표 숨기기")을 `TableViewToggle`로 바꾼다(`otherView` 기본 'chart'). 누르면 간트 자리가 단계 표(`StageTimeline embedded`)로 바뀌고 함께 보이지 않는다(SG-30). 표의 내용은 그대로다.
    violation: 화면 시험(전환, aria-controls, 함께 안 보임)
    source: 목업 0.3, SG-36

  # BR404 — 의사결정 탭 (US9.6, SG-33·38·22·6)
  - id: BR404.1
    statement: 그래프의 축 날짜는 가운데 눈금 셋뿐이고 시작·끝과 겹치지 않는다.
    category: policy
    applies_to: web-u4 DecisionGraph
    trigger: 그릴 때, 줌·팬 뒤
    logic: 지금 다섯 눈금(0·¼·½·¾·1)에서 시작·끝을 뺀다(¼·½·¾). 글자 꼴은 이렇다. 보이는 범위가 48시간 이상이면 날짜만("11-07")이다. 48시간 미만이고 범위 안에서 날짜가 바뀌지 않으면 시각만("14:30")이다. 48시간 미만이고 날짜가 바뀌면 날짜와 시각("11-07 02:00")이다. 전체 날짜·시각은 눈금의 SVG `title`로 둔다. 키보드·터치 사용자는 지금 범위 글자(`u4-graph-range`)로 전체 범위를 읽는다. 눈금 글자의 겹침은 기존 라벨과 같은 폭 어림(`label-visibility.ts`의 글자 폭 추정)으로 판정하고, 겹치면 가운데 하나만 남긴다.
    violation: 단위 시험(눈금 위치·세 꼴·겹침 판정), e2e(눈금 상자가 이름 열·오른쪽 끝·서로와 겹치지 않음)
    source: AC9.6.2, SG-33
  - id: BR404.2
    statement: 단계 경계는 라벨 줄의 짧은 눈금이다. 그래프에 세로 점선이 없다(Q3 A).
    category: policy
    applies_to: DecisionGraph
    trigger: 그릴 때
    logic: 지금 단계가 시작할 때마다 위에서 아래까지 긋던 회색 세로 점선을 없앤다. 대신 단계 라벨 줄에 8단위 길이의 짧은 실선 눈금(구분선 색)을 둔다. 승인 대기는 지금처럼 가로 점선 구간이다. 단계 라벨의 숨김·툴팁·키보드(←→, Esc)는 그대로다. 그래프 설명 문구("점선은 승인 대기")는 이제 뜻이 하나라 그대로 둔다.
    violation: 단위 시험(세로 점선 0개, 대기 구간만 점선), e2e(라벨 겹침 없음 그대로)
    source: AC9.6.1, AC9.6.3, Q3 A
  - id: BR404.3
    statement: 그래프의 "표로 보기"는 U38 `TableViewToggle`이다.
    category: policy
    applies_to: DecisionGraph 머리 actions
    trigger: 그릴 때
    logic: 지금 `SegmentedControl`(그래프 / 표로 보기)을 `TableViewToggle`로 바꾼다(`otherView` 기본 'chart'). 표(`u4-graph-table`)의 내용과 쪽 나누기는 그대로다.
    violation: 화면 시험(전환), 기존 그래프 시험 이전
    source: 목업 0.3, SG-36
  - id: BR404.4
    statement: 피드 줄은 배지 → 사람(normal) → 단계(보조 색) → 시각(오른쪽 정렬, 보조 색)이고 굵은 글자가 없다.
    category: policy
    applies_to: web-u4 DecisionFeed RowHeader
    trigger: 그릴 때
    logic: 배지는 DecisionKindBadge(R·D 채움, 나머지 엷음)다. 사람은 지금 아바타 + 이름이다. 단계는 보조 색이다. 시각은 지금 상대 시각 그대로 줄 끝에 오른쪽 정렬이다. 줄을 펼치는 방식(Cloudscape `ExpandableSection`, 지금 변형)은 그대로다. Cloudscape의 머리 감싸개는 어느 변형이든 굵게(700) 그리므로, 머리 노드(`headerText`에 넘기는 `RowHeader`)를 Cloudscape `Box fontWeight="normal"`로 감싼다. 오른쪽 정렬은 `RowHeader` 안의 CSS grid(열 auto auto 1fr auto, 간격은 U37 토큰)로 한다. margin 값을 새로 쓰지 않는다. 펼침 단추의 포커스·`aria-expanded`·키보드는 Cloudscape 그대로다. 펼친 본문은 그대로다.
    violation: 화면 시험(요소 순서, 계산된 굵기 400, 배지 무게), e2e(키보드 펼침 그대로), U37 정적 시험
    source: AC9.6.4, SG-6·22·38
  - id: BR404.5
    statement: 접힌 묶음은 들여쓰기 + 개수 칩이다.
    category: policy
    applies_to: web-u4 FeedGroupRow
    trigger: 그릴 때
    logic: 개수 "{count}건"(지금 문구 키 `u4.feed.groupCount`)을 U38 `TintedBadge`(중립)로 그린다. 묶음 단추는 간트의 굵은 클래스를 빌려 쓰지 않고 normal 굵기다. ▾/▸ 글자는 Cloudscape 확장 아이콘(BR403.3과 같음)이다. 들여쓰기·묶는 규칙(A·R·D는 묶지 않음)은 그대로다.
    violation: 화면 시험(칩, 굵기, 아이콘), 기존 U27 시험 이전
    source: AC9.6.4, SG-38
  - id: BR404.6
    statement: 그래프의 줌·팬·미니맵·키보드는 그대로다.
    category: constraint
    applies_to: DecisionGraph, GraphToolbar, GraphMinimap
    trigger: 늘
    logic: 단추·단축키(- + = [ ] 0)·미니맵 손잡이·포커스 이동·라이브 알림은 바꾸지 않는다.
    violation: 기존 U11·U27 시험 그대로 녹색
    source: AC9.6.5
```

## 요약

| 묶음 | 규칙 | 스토리 |
|---|---|---|
| 머리 | BR401.1~401.4 | US9.3 (AC9.3.1~9.3.5) |
| 요약 탭 | BR402.1~402.7 | US9.4 (AC9.4.1~9.4.3) |
| 타임라인 | BR403.1~403.4 | US9.5 (AC9.5.1~9.5.4) |
| 의사결정 | BR404.1~404.6 | US9.6 (AC9.6.1~9.6.5) |
