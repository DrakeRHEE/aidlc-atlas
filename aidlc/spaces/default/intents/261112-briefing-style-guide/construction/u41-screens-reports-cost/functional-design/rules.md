# 업무 규칙 — U41 u41-screens-reports-cost

> 입력: `functional-design-questions.md`(Q1~Q4 모두 A), `inception/domain-design/components.md`(기존 변경 구성 요소 web-u8·web-u5·web-u4·visual-kit), `inception/user-stories/stories.md`(US9.7 AC9.7.1~AC9.7.5, US9.8 AC9.8.1~AC9.8.5), `inception/requirements-analysis/requirements.md`(FR9.1, FR9.3, FR9.4), `inception/refined-mockups/mockups.md`(0.3, 9·10절), 스타일 가이드(SG-1·21·29~32·35·36, 2.2 표), U37 기록의 넘김 항목(그래프 점 안 글자), `functional-spec.md` 3절의 코드 조사.
>
> 이 단위는 보고·비용 화면의 배치와 모양만 바꾼다. 숫자의 값·뜻·계산, API 응답 모양, 내보내기 파일의 이름·형식·쪽 규칙·CSV·Markdown 내용은 바꾸지 않는다(NFR5). 순위 표의 비중 막대(BR415)는 지금 응답 값으로 화면에서 계산한다. 이 판은 자문 검토(NOT-READY, Major 3·Minor 8) 뒤에 고친 판이다.

```yaml
rules:
  # BR411 — 보고 내보내기 (US9.7, SG-35)
  - id: BR411.1
    statement: 내보내기 넷은 페이지 머리의 ButtonDropdown "내보내기" 하나다. 상태는 지금처럼 요약 탭이 가지고, 페이지 머리에는 자리만 있다.
    category: policy
    applies_to: web-u8 ReportsPage(PageHeader actions 자리), SummaryTab(드롭다운과 그 상태)
    trigger: 보고 화면을 그릴 때
    logic: |
      `ReportsPage`는 `PageHeader actions`에 빈 자리 요소(`span`, 시험 id `u8-header-actions`)를 두고, 그 요소를 React 문맥으로 아래에 넘긴다. `SummaryTab`은 지금처럼 요약 응답(`summary`), 보고 영역 ref(`area`), `busy`, 알림 글(`announcement`), `exportAs`를 가진다. 그리고 드롭다운과 숨긴 알림 줄(`u8-export-live`)을 그 자리로 포털(`createPortal`)해 그린다. 자리가 없으면(요약 탭만 따로 그리는 시험 등) 지금 자리(보고 영역 위)에 그대로 그린다. 그래서 상태를 옮기지 않고 결과 파일·알림이 그대로다.
      드롭다운은 Cloudscape `ButtonDropdown`(변형 normal, 문구 `u8.export.label` "내보내기")이다. 항목은 PDF · PNG · Markdown · CSV 넷이고 순서와 문구는 지금 그대로다(`EXPORT_FORMATS`, `u8.export.*`). 항목을 고르면 지금 `exportAs(format)`를 부른다. 지금 보고 영역 위의 단추 묶음(`u8-export-buttons`)과 빈 상태 안의 비활성 단추는 없어진다.
      | 상황 | 드롭다운 |
      |---|---|
      | 요약 탭, 요약 불러오는 중 | 비활성 |
      | 요약 탭, 요약 실패 | 비활성 |
      | 요약 탭, 활동 없음 | 비활성(지금 넷이 비활성인 것과 같은 뜻) |
      | 요약 탭, 활동 있음 | 사용 가능 |
      | 요약 탭, 내보내는 중 | `loading`(지금 `u8.export.busy`), 항목 고를 수 없음 |
      | 다른 네 탭 | 그리지 않음(지금도 요약 탭에만 단추가 있음. Cloudscape Tabs는 활성 탭만 그림) |
    violation: 화면 시험(항목 넷·순서, 표의 여섯 상황, 자리 없을 때 그 자리에), e2e(넷 각각 파일 받기, 결과 파일 그대로, 다른 탭에서 없음)
    source: AC9.7.2, SG-35
  - id: BR411.2
    statement: PDF·PNG는 지금처럼 보고 영역만 그린다. 그림의 모양은 새 스타일을 따른다.
    category: constraint
    applies_to: export/render.ts, SummaryTab 보고 영역(`u8-report-area`)
    trigger: PDF·PNG를 고를 때
    logic: 렌더 대상은 지금 보고 영역(`u8-report-area`)이다. 드롭다운과 숨긴 알림 줄은 페이지 머리에 있어 그 밖이다. 기간 요약이 metric 크기·새 배치(BR412.1)로 그려지므로 PDF·PNG의 그림 모양은 화면과 같이 바뀐다. 파일 이름, 형식, 쪽 나누기 규칙(A4 가로·높이 상한), 밝은 모드로 그리기는 그대로다. AC9.7.2의 "결과 파일은 지금과 같다"를 이렇게 읽는다(functional-spec.md 2절).
    violation: 기존 내보내기 시험 녹색(이름·쪽 수·크기 규칙·밝은 모드·CSV·Markdown 내용)
    source: AC9.7.2

  # BR412 — 보고 숫자 단계와 간격 (US9.7, 2.2 표, SG-1·21)
  - id: BR412.1
    statement: "직전 기간 대비" 숫자는 display, "기간 요약" 숫자는 metric이다.
    category: policy
    applies_to: web-u8 TrendLine(직전 기간 대비, 지연 청크 report-charts), SummaryTab 기간 요약과 그 스켈레톤
    trigger: 그릴 때
    logic: 직전 기간 대비 카드 여섯은 `MetricCard numberSize="display"`를 밝혀 둔다(지금 기본값과 같지만 뜻을 밝힘). 열은 지금처럼 3이다. 기간 요약 카드 다섯은 `numberSize="metric"`이다. 배치는 `ColumnLayout variant="text-grid" columns={5} minColumnWidth={160}`이다. 불러오는 중 스켈레톤(`u8-summary-skeleton`)도 같은 `minColumnWidth`를 써서 불러오기 전후 칸 배치가 같다. Cloudscape는 `minColumnWidth` 없이 4열까지만 받는다. 그래서 지금의 `columns={5}`는 칸 폭이 정해지지 않아 숫자 크기가 폭에 따라 바뀌었다. 값·문구·시험 id(`u8-card-*`)는 그대로다.
    violation: 화면 시험(클래스 metric·display, 스켈레톤 배치), e2e(1440px 기간 요약 24px·직전 기간 대비 32px, 칸 폭 ≥ 159px)
    source: AC9.7.3, 2.2 표
  - id: BR412.2
    statement: 큰 변화율은 U38 규칙대로 "크게 늘어남"·"크게 줄어듦"이다.
    category: constraint
    applies_to: TrendLine의 DeltaChip
    trigger: 반올림한 |변화율|이 1000% 이상일 때
    logic: U38 `delta-format.ts`가 이미 처리한다("+3366%" → "▲ 크게 늘어남", 정확한 값은 정보 아이콘 Popover). 이 단위는 보고 화면에서 그렇게 보이는지 시험으로 못박기만 한다.
    violation: 화면 시험(보고 직전 기간 대비에서 3366% → 크게 늘어남과 정확한 값)
    source: AC9.7.1, SG-21
  - id: BR412.3
    statement: 보고 화면의 컨테이너 사이는 20px이다.
    category: constraint
    applies_to: SummaryTab, ReportCharts
    trigger: 그릴 때
    logic: 지금 `SpaceBetween size="m"`(16px)을 `l`(20px)로 바꾼다(SG-1). 숨긴 알림 줄(`u8-export-live`)은 쌓기의 자식이 아니라 페이지 머리의 드롭다운 옆으로 옮겨(BR411.1), 빈 간격이 하나 더 생기지 않게 하고 내보내기 그림에도 들어가지 않게 한다.
    violation: e2e(보고 화면 컨테이너 사이 ≥ 20px, 라이트·다크)
    source: AC9.7.1, SG-1

  # BR413 — 활동 히트맵 (US9.7, SG-32·29·30·36, Q1 A·Q2 A)
  - id: BR413.1
    statement: 칸의 단계는 최댓값의 다섯 등분이다(Q1 A).
    category: policy
    applies_to: web-u8 heatmap/heat-model.ts
    trigger: 칸을 그릴 때
    logic: 0건은 단계 0(칠하지 않음)이다. 그 밖은 `ceil(count ÷ max × 5)`를 1~5로 묶은 값이다. 그래서 최댓값의 0~20%(20% 포함)는 1, 20~40%는 2, 40~60%는 3, 60~80%는 4, 80~100%는 5다. `max`는 지금처럼 보이는 격자(사람 활동만 켬·끔에 따라)의 최댓값이다. 최댓값이 5보다 작으면 건수가 없는 단계가 생긴다(max 1이면 칠한 칸은 모두 단계 5, max 3이면 단계 2·4·5만). 지금의 연속 불투명도(`count ÷ max × 0.4`)는 없어진다.
    violation: 순수 시험(경계 0·20%·20%+1·40%·…·100%, max 0·1·2·3·5·100)
    source: AC9.7.4, Q1 A
  - id: BR413.2
    statement: 다섯 단계는 한 색상의 불투명한 다섯 농도이고, 모두 배경과 3:1 이상이며 이웃 단계와 1.3:1 이상이다(Q2 A).
    category: constraint
    applies_to: app-shell/visual semantic-colors.css, theme-values.ts, ActivityHeatmap
    trigger: 그릴 때(라이트·다크)
    logic: 새 의미 색 `--atlas-g-heat-1`~`--atlas-g-heat-5`를 두 모드에 정의한다. 색상은 지금 히트맵의 `series.value`(파랑 계열)다. 라이트는 단계가 오를수록 짙고, 다크는 단계가 오를수록 밝다. 기준은 셋이다. (1) 다섯 단계 모두 컨테이너 배경(라이트 `#ffffff`, 다크 `#161d26`)과 그래픽 3:1 이상. (2) 이웃 단계끼리 1.3:1 이상. (3) 칸 안 숫자 글자(단계 3 이상)는 칸 색과 4.5:1 이상. 글자 색은 새 의미 색 `--atlas-t-heat-strong`(라이트 흰색, 다크 `#0f141a`)이다. 이웃 단계끼리 3:1은 다섯 단계와 배경 사이에 243배가 필요해 만들 수 없다. 그래서 AC9.7.5를 이렇게 읽는다(functional-spec.md 2절). 후보 값과 잰 대비는 functional-spec.md 4.3절이다. 값은 NFR 단계가 다시 재서 확정한다. 색 값은 두 토큰 파일에만 둔다(U37 규칙).
    violation: 대비 시험(단계 다섯 × 배경·이웃·글자, 라이트·다크), U37 정적 시험(허용 목록 빈 배열)
    source: AC9.7.5, Q2 A, NFR3
  - id: BR413.3
    statement: 숫자는 단계 3 이상 칸에만 보이고, 모든 칸의 값은 툴팁·포커스 줄·화면 읽기 이름·표에 있다.
    category: policy
    applies_to: ActivityHeatmap 칸
    trigger: 그릴 때
    logic: 단계 3~5 칸은 건수를 보인다(글자 색 BR413.2). 단계 1·2 칸과 0건 칸은 숫자를 시각적으로 숨긴다. 칸의 화면 읽기 이름은 지금 문구 그대로다("화요일 10시 34건", `heatCellParts`). 마우스 툴팁(`title`)은 칸 요소가 아니라 칸 안의 `aria-hidden` 채움 요소에 둔다. 그래서 화면 읽기가 이름과 설명을 두 번 읽지 않는다. 키보드로 칸에 포커스하면 격자 아래 한 줄(`u8-heatmap-focus`, `aria-hidden`, small)에 같은 글이 보인다. 그래서 눈으로 보는 키보드 사용자도 단계 1·2 칸의 값을 안다. 표로 보기(BR413.4)에 모든 값이 있다.
    violation: 화면 시험(단계별 숫자 보임, title 위치, 포커스 줄 글, 이름 그대로), axe, 화면 읽기 확인(이름 한 번)
    source: AC9.7.4, SG-32
  - id: BR413.4
    statement: 히트맵 컨테이너 머리는 h2이고, 표로 보기는 그 머리의 U38 TableViewToggle이다. 격자와 표가 함께 보이지 않는다.
    category: policy
    applies_to: ActivityHeatmap 컨테이너
    trigger: 그릴 때
    logic: 지금 컨테이너 안의 `Box variant="h3"` 제목을 `Container header={<Header variant="h2" actions=…>}`로 바꾼다. 같은 화면의 "직전 기간 대비" 컨테이너 머리도 h2라 제목 단계가 맞는다. actions에는 "사람 활동만" 토글(지금 그대로)과 `TableViewToggle`(`otherView` 'chart')이 있다. 지금 `Button`("표로 보기"/"표 닫기", 표를 격자 아래에 더함)은 없어진다. 표 보기에서는 격자를 숨긴다(`hidden`, 기억한 칸 유지). 표(`u8-heatmap-table`)의 내용은 그대로다. 표를 열 때 제목으로 포커스를 옮기던 동작은 TableViewToggle 규칙(포커스는 단추에 남고 알림 한 줄)으로 바뀐다. 불러오는 중·실패·빈 상태에는 `TableViewToggle`을 그리지 않는다(U38 규칙, 보일 데이터가 없음).
    violation: 화면 시험(머리 h2, 전환, 함께 안 보임, 포커스 단추, 상태별 토글 없음), 기존 U13 히트맵 시험 이전
    source: AC9.7.4, SG-30·36, 목업 0.3
  - id: BR413.5
    statement: 히트맵 아래에 다섯 단계 범례가 있다.
    category: policy
    applies_to: ActivityHeatmap
    trigger: 칸이 하나라도 칠해질 때
    logic: 격자 아래(SG-29)에 "적음 □□□□□ 많음" 꼴의 범례를 둔다. 견본은 단계 색 다섯이고 늘 다섯 개다. 각 견본의 화면 읽기 글자는 그 단계의 건수 범위다("단계 1: 1~7건"). 범위는 BR413.1의 경계로 지금 최댓값에서 계산한다(`heatStepRanges`). 건수가 들어갈 수 없는 단계(max가 5보다 작을 때)는 범위가 없음(`null`)이고, 견본의 글자는 "단계 n: 해당 없음"이다. 글자는 small 토큰이다.
    violation: 순수 시험(범위, 빈 단계 null, max 1·3), 화면 시험(견본 다섯·순서·글자), axe
    source: AC9.7.4, SG-29

  # BR414 — 비용 도넛과 비중 표 (US9.8, SG-30·31·36)
  - id: BR414.1
    statement: 모델별·에이전트별 비중은 각자의 컨테이너에서 도넛이 기본이고, 같은 내용의 비중 표는 그 컨테이너의 "표로 보기"다. 표는 도넛이 없는 상태에서도 닿는다.
    category: policy
    applies_to: web-u5 CostPage(컨테이너와 표 보기, 진입), charts/CostCharts·LazyCostCharts(도넛·일별 선, 지연 청크 cost-charts), ShareBars
    trigger: 비용 화면을 그릴 때
    logic: |
      지금 차트 컨테이너 하나(도넛 둘 + 일별 선)와 순위 아래의 비중 표 둘을, 컨테이너 셋으로 바꾼다.
      - "모델별 비중"(`u5-share-model-card`)과 "에이전트별 비중"(`u5-share-agent-card`)은 Cloudscape Grid `{ colspan: { default: 12, s: 6 } }`로 넓으면 나란히, 좁으면 쌓인다(s 경계, U39와 같음). 그 아래 "일별 비용"은 전체 폭이다.
      - 세 컨테이너의 틀(`Container`, `Header variant="h2"`, `TableViewToggle`)은 `CostPage`(진입)가 그린다. 차트 보기의 내용(도넛 하나, 또는 일별 선)만 `cost-charts` 지연 자리로 그린다. 표 보기의 내용(비중 표, 또는 일별 표)은 진입에 있다.
      - 비중 표는 지금 `ShareBars`의 행·열·시험 id(`u5-share-model`·`u5-share-agent` 등) 그대로다. 단 표 변형을 `embedded`로 바꾸고 자기 머리(h2)를 없앤다. 제목은 컨테이너 머리 하나다. 도넛의 `Box h3` 제목도 없앤다.
      - 차트와 표는 함께 보이지 않는다(SG-30). 표 보기 상태는 컨테이너마다 따로이고, 화면을 떠나면 차트로 돌아간다.
      | 상태 | 모델·에이전트 컨테이너 | 일별 비용 컨테이너 |
      |---|---|---|
      | 기록 없음(`no-record`)·기간 비용 0(`zero`) | 그리지 않음. 지금 상태 상자(`u5-charts-no-record`·`u5-charts-zero`) 하나가 세 자리를 대신함(지금 규칙, 비중 표도 지금처럼 없음) | 그리지 않음 |
      | 금액 있는 행 있음 | 차트 보기 = 도넛, 표 보기 = 비중 표, 토글 있음 | 차트 = 선, 표 = 일별 표, 토글 있음 |
      | 금액 없는 행만(`unpriced-only`) | 차트 보기 = 지금 문구(`u5-charts-unpriced-only`), 표 보기 = 비중 표(가격 모름 행·`<synthetic>`이 여기 있음), 토글 있음 | 지금 규칙(선 대신 문구) |
      | 청크 불러오는 중 | 차트 보기 = 지금 자리 문구(`u5-charts-loading`), 표 보기는 바로 쓸 수 있음, 토글 있음 | 자리 문구, 토글 없음 |
      | 청크 실패 | 차트 보기 = 지금 실패 글 + [다시 시도](`u5-charts-failed`), 표 보기는 바로 쓸 수 있음 | 실패 글, 토글 없음 |
      | 일별 요청 불러오는 중·실패 | 영향 없음 | 지금 `u5-chart-daily-loading`·`u5-chart-daily-failed`, 토글 없음 |
    violation: 화면 시험(기본 도넛, 전환, 함께 안 보임, 표 행 그대로, 상태 표 여섯 줄, 제목 하나), e2e(전환·키보드, 나란히·쌓임 경계)
    source: AC9.8.2, SG-30·36, 목업 0.3·10절
    change: "2026-11-16 U41 NFR 설계(검토 Major 2) — 일별 비용 컨테이너는 틀·토글·선·일별 표·일별 요청이 모두 지연 청크 안이다. 일별 표는 청크의 일별 요청이 있어야 생기는 데이터라 진입에 둘 까닭이 없다. 비중 표(모델·에이전트)의 표 보기는 여전히 진입이다. 비용 상태는 진입(costShell, 요약만으로 no-record·zero)과 청크(costChartState, 일별까지)가 두 겹으로 판정한다. 근거는 nfr-design/performance-design.md 2절이다."
  - id: BR414.2
    statement: 도넛 조각은 최대 6개 + "기타"이고, "기타"는 나머지 범주의 합이다.
    category: policy
    applies_to: charts/donut-slices.ts, share-colors.ts
    trigger: 금액이 있는 범주가 7개 이상일 때
    logic: 금액 있는 행은 서버 순서(금액 큰 순)대로 앞 6개가 이름 있는 조각이다. 7번째부터는 "기타" 한 조각(중립 색)이고, 금액은 센트로 더한 합이며 비중도 센트로 계산한다(지금 방식). 모델·에이전트 모두 6이다(지금 9·8). 범주가 6개 이하면 "기타" 조각이 없다. 금액 없는 행은 지금처럼 도넛에서 빼고 "금액을 모르는 항목 N개는 표에만 있습니다"로 센다. 이름 있는 조각의 색 규칙(`share-colors.ts`)은 앞 6개만 쓴다. 비중 표(표 보기)는 지금처럼 모든 행을 보이고 묶지 않는다.
    violation: 순수 시험(범주 5·6·7·12, 기타 합 = 나머지 합, 센트 반올림, 금액 없는 행)
    source: AC9.8.3, SG-30
  - id: BR414.3
    statement: 내부 이름 `<synthetic>`은 "기타(가격 모름)"로 보인다.
    category: policy
    applies_to: web-u5 format.ts `shareName`(모델 비중 표)
    trigger: 모델 비중 표에 이름을 그릴 때
    logic: 이름이 정확히 `<synthetic>`이면 "기타(가격 모름)"(ko) / "Other (price unknown)"(en)으로 그린다. 지금 `main`·`(구분 없음)`을 바꾸는 `shareName`에 같은 꼴로 더한다. 그 밖의 이름은 그대로다. 이 행은 금액이 없어 도넛·범례에는 없고, 표 보기에 금액 "가격 모름", 비중 "—"로 남는다(지금 규칙). 그래서 도넛의 "기타" 조각과 같은 화면에 함께 보이지 않는다. 서버·기록 값은 바뀌지 않는다. 샘플 데이터에는 이 행이 없다. AC9.8.1의 전/후 확인은 `shareName` 단위 시험과 가짜 응답의 화면 시험으로 갈음한다(functional-spec.md 2절).
    violation: 순수 시험(`<synthetic>` ko·en, 비슷한 이름은 그대로), 화면 시험(가짜 응답의 표 보기 행)
    source: AC9.8.3, SG-30
  - id: BR414.4
    statement: 비중 표의 막대 열은 표 폭의 60% 이상이고, 막대 길은 그 열 폭 전체다.
    category: constraint
    applies_to: ShareBars
    trigger: 표 보기에서 그릴 때
    logic: 지금 고정 160px 막대 길을 없앤다. 막대 열의 `width`를 `60%`로 준다. 이름 열은 줄바꿈을 허용하고(`wrapLines`), 금액·비중 열은 숫자 칸 그대로다. 막대 길은 그 열 폭 전체이고, 엷은 바탕(구분선 색 토큰)을 둬 100%가 어디인지 보인다. 채움은 지금처럼 비중 %다(0~100 묶음, 없음 = 0). "표 폭"은 컨테이너 안에 보이는 표 영역의 폭이고, 1440·900px에서 가로 스크롤이 생기지 않는다. AC9.8.4의 "막대 영역이 열 폭의 60% 이상"을 이 엄격한 쪽으로 읽는다(functional-spec.md 2절).
    violation: e2e(막대 열 폭 ÷ 표 영역 폭 ≥ 0.6, 막대 길 = 열 폭, 가로 스크롤 없음, 1440·900px), 화면 시험(채움 % 그대로)
    source: AC9.8.4, SG-31
    change: "2026-11-16 U41 코드 생성(요청자 Q2 A) — Cloudscape Table이 열 `width: '60%'`를 정확히 지키지 않는다. 로컬에서 비중 표 막대 열은 0.600(경계), 순위 비중 열은 0.582(1440px)·0.571(900px)이었다. 그래서 지정 폭을 65%부터 올려, 1440·900px 모두 잰 비율이 0.6 이상이 되게 한다. 판정 기준(표 영역 폭의 60% 이상, 가로 스크롤 없음)은 그대로다. 쓴 값과 잰 비율은 code-generation/code-summary.md에 있다."

  # BR415 — 인텐트 비용 순위의 비중 막대 (Q4 A, 목업 10절, SG-31)
  - id: BR415.1
    statement: 순위 표는 순위 · 인텐트(맥락은 보조 줄) · 비중 · 비용 네 열이고, 비중 열은 표 폭의 60% 이상이다.
    category: policy
    applies_to: web-u5 Ranking
    trigger: 비용이 있는 기간
    logic: |
      지금 열은 순위 · 인텐트 · 맥락(context) · 비용이고 `stickyColumns={{ first: 2 }}`, 쪽 넘기기 20건이다. 새 열은 이렇다.
      - 순위: 지금 그대로(숫자 칸, 고정 열 1).
      - 인텐트: 지금 링크 아래에 맥락 글을 보조 줄(small, 보조 색)로 옮긴다(고정 열 2, 줄바꿈 허용). 맥락 열은 없어진다. 내용이 사라지지 않고 같은 줄에서 읽힌다.
      - 비중(새, `width` 60%): BR414.4와 같은 막대 모양(바탕 + 채움, 채움은 중립 계열 한 색)이고 막대 오른쪽에 비중 글자(small)가 있다. 막대는 장식(`aria-hidden`)이고 글자가 값을 전한다.
      - 비용: 지금 그대로("일부 가격 모름" 표시 포함).
      고정 열(첫 2)과 쪽 넘기기는 그대로다. 1440·900px에서 가로 스크롤이 생기지 않는다.
      비중 계산(순수 함수): 인텐트 비용 센트 ÷ 기간 합계(`totalUsd`) 센트 × 100이다. 글자는 소수 한 자리("41.2%")이고(ShareBars `toFixed(1)`과 같음), 0보다 크고 0.05% 미만이면 "<0.1%", 0이면 "0%"다. 합계가 없거나 0 이하, 또는 인텐트 금액이 없거나 음수면 막대를 그리지 않고 글자는 "—"다. 막대 채움은 0~100으로 묶는다. 금액을 모르는 부분이 있는 인텐트는 아는 금액으로 계산한다. 쪽마다 막대 합이 100%가 아닐 수 있다(분모가 기간 합계).
    violation: 순수 시험(계산·반올림·<0.1%·0·합계 0·음수·없음), 화면 시험(열 순서·고정 열·보조 줄·막대·글자), e2e(비중 열 폭 ≥ 60%, 가로 스크롤 없음, 1440·900px)
    source: Q4 A, 목업 10절, AC9.8.4
    change: "2026-11-16 U41 인프라 설계(검토 Major) — 순위의 인텐트·맥락 칸과 비중 표(BR414.4)의 이름 칸은 CSS overflow-wrap: anywhere를 쓴다. 줄바꿈 없는 긴 이름도 칸 안에서 넘어가, 막대 열 60%가 글꼴 폭(로컬 macOS와 CI 리눅스)에 덜 달린다. 근거는 infrastructure-design/cicd-pipeline.md 2절이다. 변경(코드 생성, 요청자 Q2 A): 비중 열의 지정 폭은 60%가 아니라 65%부터 올린 값이다. 판정 기준 60% 이상은 그대로이고, 근거는 BR414.4의 change 줄이다."

  # BR416 — 비용 값과 준비 신호 (US9.8, NFR5)
  - id: BR416.1
    statement: 비용 합계·몫·순위 값은 지금과 같다.
    category: constraint
    applies_to: web-u5 전체
    trigger: 늘
    logic: 서버 응답(`CostSummary`)과 그 계산을 바꾸지 않는다. 도넛의 이름 있는 조각 수만 6으로 바뀐다(BR414.2). 컨테이너 사이 20px는 U37이 이미 지킨다(AC5.1.4). 새 컨테이너 셋도 같은 `SpaceBetween l` 쌓기 안에 있다.
    violation: 기존 값 시험 녹색, U37 간격 e2e, 코드 요약 이동표
    source: AC9.8.5
  - id: BR416.2
    statement: 비용 화면의 준비 신호와 시연 장면 5의 강조 대상은 모델별 비중 컨테이너다.
    category: policy
    applies_to: e2e 시험, U7 시연 장면 5
    trigger: 비중 표가 표로 보기 안으로 들어갈 때
    logic: 지금 여러 e2e와 시연 장면 5가 비중 표(`u5-share-model`·`u5-share-agent`)가 보이기를 기다리거나 강조한다. 비중 표가 기본으로 보이지 않게 되므로, 기다림과 강조 대상을 모델별 비중 컨테이너(`u5-share-model-card`)로 옮긴다. 이 컨테이너는 비용이 있는 모든 상태에서 있다(BR414.1 표). 비용이 없는 상태(`no-record`·`zero`)에서 지금 비중 표를 기다리던 시험은 없다(지금도 그 상태에는 표가 없음). 장면 5의 말은 "모델별 비중"을 가리키는 그대로다.
    violation: 기존 e2e 녹색(기다림 이동), U7 시연 시험
    source: AC9.8.2
    change: "2026-11-16 U41 코드 생성(검토 Minor) — U37 간격 e2e(`tests/e2e/u37-style-foundation/spacing.spec.ts`)만 일별 비용 컨테이너(`u5-chart-daily-card`)를 기다린다. 이 컨테이너는 지연 청크와 함께 늦게 생긴다. 모델별 비중 컨테이너를 기다리면 그 뒤에 컨테이너 쌍이 바뀌어 간격 측정이 흔들린다. 다른 명세(비용·polish·dashboard·시연)와 시연 장면 5는 설계대로 `u5-share-model-card`다. 근거는 code-generation/code-summary.md 편차 8이다."

  # BR417 — 의사결정 그래프 점 안 글자 (U37 넘김, Q3 A)
  - id: BR417.1
    statement: 점 안 글자 크기는 그대로이고, 글자 색은 그 점의 레인 색에 맞춰 4.5:1 이상이다.
    category: constraint
    applies_to: web-u4 graph/DecisionGraph.tsx·GraphParts.tsx(지연 청크 decision-graph), app-shell 토큰 파일
    trigger: 그릴 때(라이트·다크)
    logic: 결정 글자(9), D 번호(7), 묶음 개수(11, 100 이상이면 9)의 SVG 크기는 그대로 둔다(그림 요소, 같은 내용이 점의 화면 읽기 이름·툴팁·표에 있음). 레인 색은 둘뿐이다(`GraphParts.tsx laneColor`). 사람 레인의 `--atlas-g-person-1`~`8`과, 나머지 레인(미확인·AI·에이전트·그 밖)이 쓰는 회색 `--atlas-g-auto`다. 이 아홉 색마다 테마별 글자 색 변수 `--atlas-t-mark-person-1`~`8`, `--atlas-t-mark-auto`를 두 토큰 파일에 둔다. 값은 흰색과 짙은 색(`#0f141a`) 가운데 그 레인 색과 대비가 큰 쪽이다(검토가 잰 값으로 아홉 색 모두 둘 중 하나가 4.5 이상). 결정 점과 묶음 원의 글자는 레인 인덱스로 이 변수를 고른다. 자율(autonomous) 점의 글자 `MARK_TEXT_ON_AUTO`와 점 테두리 `MARK_OUTLINE`(`--atlas-g-mark-outline`)은 바꾸지 않는다. 지금은 흰 글자가 `MARK_OUTLINE`을 겸하므로, 글자만 새 변수로 옮기고 테두리는 그대로 둔다.
    violation: 대비 시험(아홉 색 × 글자 색, 라이트·다크 ≥ 4.5:1), 화면 시험(점 글자 fill이 레인별 변수)
    source: Q3 A, U37 넘김, SG-33
    change: "2026-11-16 U41 NFR 요구(검토 Major 1, 요청자 Q1 A) — 레인별 변수 아홉 × 두 모드 대신, 두 모드 모두 같은 값인 고정 색 둘(흰색·짙은 색 #0f141a)만 토큰 파일에 둔다. 레인·모드마다 어느 쪽을 쓸지는 decision-graph 지연 청크의 코드 표가 정한다(진입 바이트를 줄임). 대비 기준은 그대로다. 근거는 nfr-requirements/performance-requirements.md NFR8.411이다. 변경(NFR 설계 검토): 고정 색 둘은 새로 만들지 않고 지금 토큰 --atlas-g-mark-outline(흰색)과 --atlas-g-mark-text-on-auto(#000716)를 다시 쓴다. 표의 값은 nfr-design/security-design.md 2절이다."
```

## 요약

| 묶음 | 규칙 | 스토리 |
|---|---|---|
| 내보내기 | BR411.1~411.2 | US9.7 (AC9.7.2) |
| 숫자·간격 | BR412.1~412.3 | US9.7 (AC9.7.1, AC9.7.3) |
| 히트맵 | BR413.1~413.5 | US9.7 (AC9.7.4, AC9.7.5) |
| 도넛·비중 표 | BR414.1~414.4 | US9.8 (AC9.8.2~AC9.8.4) |
| 순위 막대 | BR415.1 | US9.8 (Q4 A) |
| 값·준비 신호 | BR416.1~416.2 | US9.8 (AC9.8.5) |
| 그래프 점 글자 | BR417.1 | U37 넘김 (Q3 A) |
