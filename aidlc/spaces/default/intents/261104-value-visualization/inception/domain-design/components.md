# 구성 요소 — 시각화 개선 인텐트

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR8, NFR1·NFR2·NFR5·NFR10·NFR11), `inception/user-stories/stories.md`(US1.1~US8.4), `inception/refined-mockups/`(승인된 화면·상호작용·색), `aidlc/spaces/default/codekb/aidlc-atlas/{architecture,component-inventory}.md`(모듈형 모놀리스, 기록 해석은 record-reader만, 앞 단위는 뒤 단위를 가져오지 못함, 뒤 단위가 앞 단위 화면의 숫자 자리(C13)를 채움, 스냅샷마다 캐시 슬롯), `inception/practices-discovery/team-practices.md`, 이 단계의 `domain-design-questions.md`(Q1~Q5 모두 A).
>
> 이 인텐트는 brownfield다. 아래 목록은 **새로 만드는 구성 요소 3개**(TraceIndex, TraceScreens, VisualKit), **이번에 책임이 늘거나 바뀌는 기존 구성 요소 12개**, 그리고 바뀌지 않지만 새 구성 요소가 직접 부르는 **기존 문 2개**(SnapshotStore, DirectoryQuery)다. 그 밖에 바뀌지 않고 쓰이기만 하는 기존 구성 요소(RereadManager, AppSettings, SourceRegistry 등)는 목록에 넣지 않는다. 이름은 코드 폴더 이름이 아니라 논리 이름이다. 어느 작업 단위(폴더)에 들어갈지는 Units Generation이 정한다.

## 구성 요소 목록 (원본)

```yaml
components:
  - name: RecordReader
    summary: AI-DLC 기록 형식을 해석하는 유일한 곳(C14). 이번에 인텐트 하나의 추적 기록을 읽는 함수를 더한다.
    behaviour: >
      기존 규칙을 그대로 따른다: 읽기 전용 안전 fs(출처 루트 밖 실제 경로 거부), 크기 한도, 바뀐 파일만 다시 읽는 커서,
      ReadIssue로 읽기 문제 보고. 새 함수 readIntentTrace(intentLocation)는 앱 시작이나 다시 읽기 때 부르지 않고(NFR1),
      부른 쪽이 필요할 때 그 인텐트 하나의 기록 폴더만 읽는다. 읽는 파일: inception의 requirements-analysis·user-stories·
      domain-design·units-generation, construction/<unit>/의 functional-design·nfr-requirements·nfr-design·
      infrastructure-design·code-generation 아래 traceability.json, 그리고
      construction/build-and-test/build-and-test-summary.md의 "## Target Verification Matrix" 표.
      한도: traceability.json 하나 1MB, 요약 파일 하나 2MB, 인텐트 하나에서 traceability.json 200개(NFR2).
      한도를 넘거나 JSON이 깨진 파일, 열 수가 다른 표 줄은 그것만 빼고 ReadIssue 하나로 센다(NFR6).
      모르는 필드는 무시하고, 값은 글자 그대로 돌려준다(HTML·Markdown 해석 없음). 추적 사슬의 뜻(이어짐·끊김·게이지)은
      판단하지 않는다 — 그것은 TraceIndex의 일이다. 쓰기는 하지 않는다(NFR5).
    responsibilities:
      - 단계별 traceability.json 해석(requirements-analysis의 ids[], 그 밖의 upstream_ids[]·coverage[]·unit)
      - Target Verification Matrix 표 해석(Target ID, Source, Expected, Actual, Evidence, Owning Stage, Verdict)
      - 새 파일에도 경로 안전·읽기 전용·크기 한도 적용
    depends_on: []
    dependents:
      - component: TraceIndex
        interaction: 인텐트 하나의 추적 기록 파일과 판정 표 줄을 처음 필요할 때 받는다
    external_dependencies:
      - name: 기록 출처 파일(demo/workspaces, 로컬 폴더, Git 복제본)
        kind: other
        purpose: 인텐트 기록 폴더 안의 traceability.json과 build-and-test-summary.md 읽기(읽기 전용)
    entities:
      - name: TraceRecordFile
        identifier: relativePath
        attributes: [relativePath, stage, unit, upstreamIds, ids, coverage]
      - name: VerificationMatrixRow
        identifier: lineNumber
        attributes: [lineNumber, targetId, source, expected, actual, evidence, owningStage, verdict]
      - name: ReadIssue
        identifier: filePath
        attributes: [sourceId, filePath, line, reason]

  - name: TraceIndex
    summary: 인텐트마다 요구사항 → 스토리 → 구성 요소·작업 단위 → 인수 기준·업무 규칙 → 파일 → 판정 사슬을 만들고 게이지와 목록 요약을 계산한다(새 구성 요소).
    behaviour: >
      스냅샷마다 캐시 슬롯 하나(snapshotId 키). 인텐트 하나의 사슬은 처음 요청 때 RecordReader.readIntentTrace로 읽어 만들고,
      목록(메뉴 "추적")은 인텐트별 요약만 들고 있는다(NFR1: 인텐트 2,000개에서 60MB 이하).
      규칙(FR1.2~FR1.5): 고리마다 정해진 단계 파일의 coverage에서 이어지고, AC{a}.{b}.{c}는 이름 규칙으로 US{a}.{b}에 붙는다.
      작업 단위 짧은 이름 U{n}은 u{n}- 폴더 하나에만 대응하고, 없거나 둘 이상이면 "단위 폴더를 찾지 못함".
      status OK·N/A·Deferred 밖의 값과 정해진 넷 밖의 판정은 "알 수 없음"이다. 이것은 형식은 읽혔지만 뜻을 모르는 값이라
      RecordReader의 ReadIssue(파일·줄을 읽지 못함)와 따로 unknownValueCount로 세고, 화면의 "읽기 문제 n"은 둘을 합쳐 보인다.
      인텐트 기록 위치와 단계 진행 기록은 다른 서버 단위처럼 SnapshotStore의 지금 스냅샷에서 얻는다(DirectoryQuery는 이름만).
      Git 호스팅 출처도 복제본이 디스크에 있으므로 같은 출처 루트 안전 fs로 읽는다(네트워크 없음).
      다음 단계 파일이 없을 때는 인텐트 진행 기록(스냅샷의 단계 체크리스트)으로 건너뜀·진행 중·끝남을 나누고,
      진행 기록을 읽지 못하면 끝남으로 본다. 게이지: 상위·하위 FR은 "코드·시험 연결"이고 N/A·판정할 수 없음을 분모에서 뺀다.
      NFR은 판정 표 줄 기준 Met / 전체(N/A와 알 수 없는 판정 포함). 파일 경로는 src/ → 코드, tests/ → 시험, 그 밖 → 기타.
      자식 200개가 넘는 줄은 처음 100개와 남은 수만 응답에 싣고, 나머지는 [더 보기] 요청으로 100개씩 준다.
      한 인텐트의 실패는 그 인텐트 응답에만 영향을 주고(NFR6) 다른 화면은 멈추지 않는다. 쓰기 없음.
    responsibilities:
      - 추적 사슬 만들기와 고리 상태 판정
      - 게이지(상위 FR, 하위 FR, NFR 판정)와 상태별 수 계산
      - 인텐트별 추적 목록 요약(조직·프로젝트·팀 이름, 비율, 끊김 수, 완료 여부)
      - 추적 API 응답(인텐트 하나의 게이지·트리 첫 줄, 줄 펼치기, 목록)
    depends_on:
      - component: RecordReader
        interaction: 인텐트 하나의 추적 기록 파일·판정 표 줄 읽기
        style: sync
      - component: SnapshotStore
        interaction: 지금 스냅샷과 인텐트 기록 위치(출처, 워크스페이스, 인텐트 폴더 이름), 단계 진행 기록(IntentRecord.stageChecklist)
        style: sync
      - component: DirectoryQuery
        interaction: 인텐트의 조직·프로젝트·팀 키와 이름(목록 줄)
        style: sync
    dependents:
      - component: TraceScreens
        interaction: 추적 탭과 메뉴 "추적" 화면 데이터(HTTP /api/v1)
    external_dependencies: []
    entities:
      - name: TraceChain
        identifier: intentKey
        attributes: [intentKey, snapshotId, roots, gauges, statusCounts, readIssueCount, unknownValueCount]
      - name: TraceNode
        identifier: nodePath
        attributes: [nodePath, kind, upstreamId, label, status, statusDetail, unitName, fileKind, childCount, children]
        references:
          - entity: TraceRecordFile
            owned_by: RecordReader
            relationship: 각 고리는 그 고리를 만든 단계 파일 하나에서 나온다
          - entity: VerificationMatrixRow
            owned_by: RecordReader
            relationship: 판정 줄 노드는 판정 표의 한 줄에서 나온다
      - name: CoverageGauge
        identifier: gaugeKind
        attributes: [gaugeKind, numerator, denominator, notApplicable, inProgress, cannotJudge, broken, notMet, unverified]
      - name: TraceListRow
        identifier: intentKey
        attributes: [intentKey, orgName, projectName, teamName, topFr, subFr, nfrMet, brokenCount, completed, hasTrace]

  - name: TraceScreens
    summary: 인텐트 상세의 추적 탭 몸통과 메뉴 "추적" 목록 화면(새 구성 요소).
    behaviour: >
      인텐트 상세 추적 탭은 IntentDetailScreens가 내놓는 숫자 자리 intent.detail.trace를 채워 끼운다(C13, Q5 A).
      화면은 승인된 시안(mockups.md 2.5·3절, interaction-spec TraceGauge·TraceTree)을 따른다: 반원 게이지 셋,
      상태 배지 줄, 읽기 문제 상자, WAI-ARIA 트리(Tab 정지 하나, 방향키, Enter·Space, Home·End, [더 보기]),
      "추적 정보 없음" 빈 상태. 목록은 50줄 쪽 나누기, 줄을 누르면 /intents/<key>?tab=trace.
      요약 탭의 추적 요약 줄도 숫자 자리 intent.detail.traceSummary로 채운다.
      기록에서 온 글자는 글자로만 그린다. 색·배지·게이지는 VisualKit 것만 쓴다.
    responsibilities:
      - 추적 탭(게이지, 배지 줄, 읽기 문제, 트리)
      - 요약 탭의 추적 요약 줄
      - 메뉴 "추적" 라우트와 목록 화면
    depends_on:
      - component: TraceIndex
        interaction: 추적 API 부르기
        style: sync
      - component: VisualKit
        interaction: 게이지, 상태 배지, 공통 색
        style: sync
      - component: IntentDetailScreens
        interaction: 상세 화면의 숫자 자리 intent.detail.trace·intent.detail.traceSummary를 채움(C13 등록)
        style: sync
      - component: DashboardScreens
        interaction: U3 숫자 자리 표(SLOT_OWNERS)의 자리 id 타입을 써서 등록
        style: sync
    dependents: []
    external_dependencies: []
    entities:
      - name: TreeExpansionState
        identifier: intentKey
        attributes: [intentKey, expandedPaths, shownCounts, focusedPath]

  - name: VisualKit
    summary: 공통 의미 색과 공통 시각 부품(숫자 카드, 스파크라인, 반원 게이지, 상태·종류 배지, 아바타, 스켈레톤, 날짜 형식)을 한 곳에 둔다(새 구성 요소, 앱 틀 안, Q3 A).
    behaviour: >
      색은 Cloudscape 디자인 토큰으로만 고르고(design-system-mapping.md 2절), 한 범위는 한 뜻에만 쓴다.
      부품은 늘 기호·글자와 함께 그려 색만으로 뜻을 전하지 않는다. 스파크라인 SVG는 포커스 대상이 아니고 값 전체를 aria-label로 읽는다.
      게이지는 role=meter와 이름·최소·최대·지금 값을 갖는다. 날짜 형식 함수는 앱 언어(ko·en)를 받아 절대·상대 시간을 만든다(FR8.3).
      데이터를 부르지 않는 순수 화면 부품이다. 같은 앱 틀 폴더 안이지만 방향은 한쪽뿐이다: VisualKit은 앱 틀의 언어·테마·문구만
      읽고 라우터·등록·상단 표시줄은 가져오지 않으며, 앱 틀의 나머지는 VisualKit을 다시 내보낼 뿐이다(ESLint 규칙 하나로 지킴). 라이트·다크 대비 4.5:1(글자)·3:1(그래픽)은 시험 하나가 계산해 지킨다.
    responsibilities:
      - 공통 의미 색 정의(페이즈, 상태·판정, 의사결정 종류, 한 줄 값, 모델·에이전트, 중립)
      - 숫자 카드, 스파크라인, 반원 게이지, 상태 배지, 종류 배지, 아바타, 스켈레톤 부품
      - 앱 언어 기준 날짜·시간 형식(절대, 상대)
    depends_on:
      - component: AppShell
        interaction: 앱 언어·테마 값과 문구 카탈로그를 읽음
        style: sync
    dependents:
      - component: TraceScreens
        interaction: 게이지, 상태 배지, 색
      - component: DashboardScreens
        interaction: 숫자 카드, 날짜 형식, 아바타
      - component: IntentDetailScreens
        interaction: 페이즈 색, 종류 배지, 숫자 카드, 날짜 형식
      - component: CostScreens
        interaction: 모델·에이전트 색, 한 줄 값 색
      - component: ReportsScreens
        interaction: 숫자 카드, 스파크라인, 히트맵 진하기 색
    external_dependencies:
      - name: Cloudscape 디자인 토큰(@cloudscape-design/components 설치본)
        kind: other
        purpose: 라이트·다크 색 값
    entities:
      - name: SemanticColor
        identifier: meaningKey
        attributes: [meaningKey, range, graphicToken, textToken, glyph, labelKey]

  - name: AppShell
    summary: 앱 틀(C13 등록, 라우터, 문구, 상단 표시줄, AppLayout). 이번에 설정 메뉴·라우트별 문서 제목·사이드바 제목을 바꾸고 VisualKit을 품는다(기존, 바뀜).
    behaviour: >
      상단 표시줄에서 언어·테마·다시 읽기를 설정 메뉴 하나로 모으되 데이터 모드 표시와 시연 시작은 그대로 보인다(FR7.5).
      라우트마다 문서 제목 "<화면 이름> — AIDLC Atlas", 상세는 "<대상 이름> · <화면 이름> — AIDLC Atlas"(FR7.6).
      사이드바 제목 중복을 없앤다(FR7.7). 메뉴 "추적" 항목은 TraceScreens가 C13 등록으로 더한다(앱 틀은 고치지 않음).
      기존 등록·숫자 자리 규칙(채우지 않은 자리는 그리지 않음)은 그대로다.
    responsibilities:
      - 상단 표시줄 설정 메뉴
      - 라우트별 문서 제목, 사이드바 제목
      - VisualKit 공개(단위들이 가져다 쓰는 문)
    depends_on: []
    dependents:
      - component: VisualKit
        interaction: 앱 언어·테마·문구
    external_dependencies: []
    entities:
      - name: DocumentTitle
        identifier: routePattern
        attributes: [routePattern, screenNameKey, targetName]

  - name: HttpBoundary
    summary: 서버 요청 경계(Host/Origin 검사, CSP, 정적 파일). 이번에 파비콘을 같은 출처 정적 파일로 낸다(기존, 바뀜).
    behaviour: >
      첫 화면 콘솔 오류(역공학 추정: /favicon.ico 404)를 고친다(FR8.4·FR7.6). 파비콘은 빌드된 정적 파일로 같은 출처에서 낸다.
      CSP·바인딩·Host/Origin 규칙은 바꾸지 않는다(NFR2). 원인이 파비콘이 아니면 코드 생성 때 확인한 원인을 고친다.
    responsibilities:
      - 파비콘 정적 응답
    depends_on: []
    dependents: []
    external_dependencies: []
    entities: []

  - name: TimeRules
    summary: 경과·대기·참여 구간 계산의 유일한 곳(C12, 순수 함수). 이번에 사람을 기다린 구간 합치기와 기간 경계 자르기를 더한다(기존, 바뀜).
    behaviour: >
      사람을 기다린 시간 = 승인 대기 구간 ∪ 질문 답 대기 구간(겹침은 한 번만, FR2.1 Q1 A).
      구간을 주(서버 시간대, 월요일 시작) 경계와 요일·시 칸 경계로 잘라 나눈다(FR2.1·FR6.4, 서머타임 규칙 포함).
      시계를 읽지 않고 "지금"을 인자로 받는다. 기존 함수의 결과는 바꾸지 않는다(NFR7). 95% 경로 기준 대상.
    responsibilities:
      - 사람 대기 구간 합치기
      - 주·요일·시 경계로 구간 자르기
    depends_on: []
    dependents:
      - component: ValueMetrics
        interaction: 주별 사람 대기·경과, 히트맵 칸 나누기
      - component: IntentDetailScreens
        interaction: 간트 막대의 경과·대기 구간
    external_dependencies: []
    entities: []

  - name: ValueMetrics
    summary: 대시보드 히어로 숫자 넷과 8주 추이, 보고의 전주 대비 증감·주간 추이, 활동 히트맵을 계산한다(기존 U8 ReportsAnalytics에 더함, Q2 A).
    behaviour: >
      범위는 지금 데이터 모드의 모든 인텐트, 기간은 최근 8주(서버 시간대 월요일 시작, 이번 주는 오늘까지).
      사람 차례 = 사람 대기 ÷ 기간 경과(C12 periodRunTotal과 TimeRules의 합치기), 비용 = U5 규칙의 8주 합(아는 금액만, 추정),
      추적률 = 사람에게 이어진 사람 결정 ÷ 사람 결정(U3 매핑), 자동화율 = 자동 승인 ÷ (자동 승인 + 사람 승인).
      분모 0인 주는 null, 8주 모두 0이면 "—"와 지표별 이유 코드. 증감은 직전 같은 길이 기간과 비교하고 직전 값 0이면 "새로 생김".
      히트맵은 감사 기록 항목 하나를 활동 하나로 세고 사람 활동만 거르는 선택을 둔다.
      기존 U8 응답의 숫자 뜻은 바꾸지 않고 새 응답 필드·새 경로로 더한다(NFR7). 스냅샷마다 캐시.
    responsibilities:
      - 히어로 지표 넷과 주별 점 8개
      - 보고 기간 증감과 8주 주간 추이
      - 요일 × 시 활동 집계
    depends_on:
      - component: DecisionIndex
        interaction: 단계 실행, 의사결정 사건(사람·자동 구분), 승인 대기·질문 구간
        style: sync
      - component: CostLedger
        interaction: 주별 비용 합
        style: sync
      - component: DirectoryQuery
        interaction: 사람 매핑(실제 사람으로 이어졌는지), 범위의 인텐트 목록
        style: sync
      - component: TimeRules
        interaction: 사람 대기 합치기, 주·칸 경계 자르기, 기간 경과
        style: sync
    dependents:
      - component: ReportsScreens
        interaction: 히어로·증감·히트맵 API
    external_dependencies: []
    entities:
      - name: HeroMetric
        identifier: metricKind
        attributes: [metricKind, value, numerator, denominator, weeklyPoints, currentWeekPartial, emptyReason]
      - name: PeriodDelta
        identifier: metricKind
        attributes: [metricKind, current, previous, change, isNew]
      - name: ActivityHeatmap
        identifier: periodKey
        attributes: [periodKey, humanOnly, cells, total]

  - name: DecisionIndex
    summary: 감사 기록에서 단계 실행·의사결정 사건·산출물을 만드는 U4 서버 색인(기존). 이번에는 ValueMetrics가 쓰는 문만 늘어나고 숫자 뜻은 그대로다.
    behaviour: >
      기존 단계 실행(StageRun)과 의사결정 사건(DecisionEvent: 사람·자동 승인, 변경 요청, 답, 지적 처리, AI 리뷰)을
      인텐트별·전체로 내놓는 문을 ValueMetrics에 연다(index.ts). 기존 API와 숫자는 바꾸지 않는다(NFR7).
    responsibilities:
      - 범위 전체의 단계 실행·의사결정 사건을 ValueMetrics에 내놓음
    depends_on:
      - component: DirectoryQuery
        interaction: 사람 연결, 인텐트 위치(기존)
        style: sync
    dependents:
      - component: ValueMetrics
        interaction: 단계 실행·의사결정 사건
    external_dependencies: []
    entities: []

  - name: CostLedger
    summary: U5 비용 장부(기존). 이번에 날짜별 비용 점과 주별 합을 더한다.
    behaviour: >
      기존 규칙 그대로(단계가 끝난 날 기준, 센트 정수, 아는 금액만, 정보 없음 이유). 고른 기간의 날짜별 비용 점(FR6.2)과
      ValueMetrics용 주별 합을 새 응답으로 더한다. 기존 합계·비중 응답은 바꾸지 않는다.
    responsibilities:
      - 날짜별 비용 점
      - 주별 비용 합
    depends_on:
      - component: DirectoryQuery
        interaction: 범위의 인텐트(기존)
        style: sync
    dependents:
      - component: ValueMetrics
        interaction: 주별 비용 합
      - component: CostScreens
        interaction: 날짜별 비용 점, 비중(기존)
    external_dependencies: []
    entities:
      - name: DailyCostPoint
        identifier: date
        attributes: [date, amountCents, knownCount, unknownCount]

  - name: SnapshotStore
    summary: 지금 스냅샷을 내놓는 문(기존, 바뀌지 않음). 새 TraceIndex가 쓰므로 목록에 둔다.
    behaviour: >
      기존 그대로. 다른 서버 단위(U4 DecisionIndex 등)처럼 TraceIndex도 지금 스냅샷의 워크스페이스·인텐트 레코드
      (출처 id, 인텐트 폴더 이름, stageChecklist)를 여기서 읽는다. 스냅샷은 불변이고 교체는 RereadManager만 한다.
    responsibilities:
      - 지금 스냅샷과 인텐트 레코드 제공(기존)
    depends_on: []
    dependents:
      - component: TraceIndex
        interaction: 인텐트 기록 위치와 단계 진행 기록
    external_dependencies: []
    entities: []

  - name: DirectoryQuery
    summary: U3의 조직·프로젝트·팀·사람 문(C11, 기존). 바뀌지 않지만 새 구성 요소들이 쓰므로 목록에 둔다.
    behaviour: >
      기존 그대로(인텐트마다 intentKey·spaceKey·projectKey·orgKey와 이름, 사람 매핑). 기록 위치·단계 진행 기록은 주지 않는다 —
      그것은 SnapshotStore에서 얻는다. TraceIndex는 목록 줄의 조직·프로젝트·팀 이름을, ValueMetrics는 사람 매핑과 범위의 인텐트를 얻는다.
    responsibilities:
      - 조직·프로젝트·팀·인텐트 키와 이름, 사람 매핑(기존)
    depends_on: []
    dependents:
      - component: TraceIndex
        interaction: 조직·프로젝트·팀 키와 이름
      - component: ValueMetrics
        interaction: 사람 매핑, 범위의 인텐트
      - component: DecisionIndex
        interaction: 사람 연결(기존)
      - component: CostLedger
        interaction: 범위의 인텐트(기존)
    external_dependencies: []
    entities: []

  - name: DashboardScreens
    summary: U3 화면(대시보드, 인텐트 목록, 탐색)과 U3의 숫자 자리 표(C13). 이번에 히어로 자리·온보딩 안내·목록 동작을 바꾸고 새 자리 id 셋을 더한다(기존, 바뀜).
    behaviour: >
      숫자 자리 표는 U3의 SLOT_OWNERS(닫힌 타입 표)와 자리 도우미(useSlot, useFilledSlots, NumberSlot)다. 새 자리 id
      dashboard.hero, intent.detail.trace, intent.detail.traceSummary를 이 표에 더한다(기존 이름 규칙 dashboard.*·intent.detail.*).
      그 자리를 채우는 단위 이름은 Units Generation이 정한다.
      대시보드 맨 위에 숫자 자리 dashboard.hero를 두고(ReportsScreens가 채움), 그 아래 온보딩 안내 카드
      (지금 모드 인텐트 3개 미만 또는 실제 모드 출처 없음, 샘플 모드에서는 인텐트 수 기준만, 닫음은 localStorage),
      그 아래 기존 카드·표를 그대로 둔다(FR2.4). 인텐트 목록: 이름을 누르면 상세(FR8.1), 소속 경로 글자는 탐색,
      필터 영역은 걸린 필터가 없으면 접힘(FR8.5), 완료 인텐트는 "✓ 완료 · 끝난 단계 n / m"(FR8.2).
    responsibilities:
      - 숫자 자리 표에 새 자리 id 셋 더하기
      - 대시보드 히어로 자리와 온보딩 안내
      - 인텐트 목록 이름 이동, 필터 접힘, 완료 진행률
    depends_on:
      - component: VisualKit
        interaction: 숫자 카드, 날짜 형식
        style: sync
    dependents:
      - component: ReportsScreens
        interaction: 숫자 자리 dashboard.hero를 채움(C13 등록)
      - component: IntentDetailScreens
        interaction: 자리 도우미(useFilledSlots, NumberSlot)로 추적 자리를 그림
      - component: TraceScreens
        interaction: 자리 id 타입을 써서 추적 자리를 채움
    external_dependencies: []
    entities:
      - name: OnboardingDismissal
        identifier: storageKey
        attributes: [storageKey, dismissed]

  - name: IntentDetailScreens
    summary: U4 화면(인텐트 상세, 단계 타임라인, 의사결정 그래프·피드, 산출물). 이번에 탭 다섯·간트·그래프 확대·묶음·피드 기본값·종류 배지를 바꾼다(기존, 바뀜).
    behaviour: >
      상세를 탭 다섯(요약·타임라인·의사결정·산출물·추적)으로 나누고 ?tab=에 남긴다(모르는 값 → 요약, replaceState).
      추적 탭과 요약 탭의 추적 요약 줄은 숫자 자리 intent.detail.trace·intent.detail.traceSummary로 두고,
      채우는 단위가 없으면 추적 탭을 숨긴다. 간트(FR3): 페이즈 색, 대기 빗금, 진행 중 화살표, 단위 줄 접힘, 포커스 툴팁, 표로 보기.
      그래프(FR4): 고정 좌표 폭 1000에서 8 이하 묶음과 24 미만 합침, 미니맵 브러시, 버튼·단축키, 단계 경계선,
      ?focus=first-A(시연 장면 3) 확대 규칙, 그래프 Tab 정지 하나(roving). 점 글자·색·레인 뜻과 상세는 그대로(FR4.5).
      피드 기본 "사람 결정만"(FR5.3), 종류 배지(FR8.4). data-testid u4-graph-point·u4-timeline·u4-outputs 유지.
      다른 단위가 채우는 숫자 칸 값은 그대로다(FR5.4).
    responsibilities:
      - 인텐트 상세 탭 틀과 추적 자리
      - 수평 간트
      - 그래프 확대·묶음·미니맵·단계 경계선
      - 피드 기본 필터와 종류 배지
    depends_on:
      - component: VisualKit
        interaction: 페이즈 색, 종류 배지, 날짜 형식
        style: sync
      - component: TimeRules
        interaction: 간트 막대의 경과·대기 구간
        style: sync
      - component: DashboardScreens
        interaction: U3 자리 도우미로 추적 자리를 그림(지금 상세의 다른 자리와 같은 방식)
        style: sync
    dependents:
      - component: TraceScreens
        interaction: 추적 자리 채움
      - component: DemoGuide
        interaction: 장면 3·4·6이 탭·선택자를 씀
    external_dependencies: []
    entities:
      - name: GraphViewport
        identifier: intentKey
        attributes: [intentKey, rangeStart, rangeEnd, focusTarget, focusedMarkId]

  - name: CostScreens
    summary: U5 비용 화면(기존). 이번에 모델·에이전트 도넛과 날짜별 비용 선을 더한다(Should).
    behaviour: >
      Cloudscape PieChart(donut, 가운데 합계)·LineChart를 따로 불러오는 화면 조각에 둔다(NFR10). 같은 값의 표는 그대로(AC6.1.1),
      data-testid u5-share-model 유지(시연 장면 5). 빈 상태 문구는 기존 U5 문구와 "이 기간에는 비용이 없습니다".
    responsibilities:
      - 비중 도넛
      - 날짜별 비용 선
    depends_on:
      - component: CostLedger
        interaction: 비중, 날짜별 비용 점(HTTP)
        style: sync
      - component: VisualKit
        interaction: 모델·에이전트 색, 한 줄 값 색
        style: sync
    dependents: []
    external_dependencies:
      - name: Cloudscape 차트 부품(PieChart, LineChart)
        kind: other
        purpose: 도넛과 선 그래프(설치본 안, 새 의존 없음)
    entities: []

  - name: ReportsScreens
    summary: U8 보고 화면(기존). 이번에 대시보드 히어로 자리를 채우고, 보고 요약에 증감·주간 추이와 활동 히트맵을 더한다.
    behaviour: >
      숫자 자리 dashboard.hero를 채워 히어로 카드 넷 + [표로 보기] 하나를 그린다(시안 1절). 보고 요약 숫자마다 ▲▼ 값과 글자,
      8주 스파크라인(Should). 히트맵은 7×24 grid(Tab 정지 하나, 방향키, 칸마다 수 글자, 사람 활동만 Toggle, 표로 보기).
    responsibilities:
      - 대시보드 히어로 카드
      - 보고 증감·주간 추이
      - 활동 히트맵
    depends_on:
      - component: ValueMetrics
        interaction: 히어로·증감·히트맵 API(HTTP)
        style: sync
      - component: VisualKit
        interaction: 숫자 카드, 스파크라인, 색
        style: sync
      - component: DashboardScreens
        interaction: 숫자 자리 dashboard.hero를 채움(C13 등록)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: DemoGuide
    summary: U7 시연 가이드(기존). 이번에 장면 3·4·6의 경로를 새 탭 구조에 맞춘다.
    behaviour: >
      장면 3 경로 ?tab=decisions&focus=first-A, 장면 4 ?tab=timeline, 장면 6 ?tab=outputs. 강조 선택자와 장면 수·순서·내용은 그대로.
      기존 강조 기능의 3초 대기를 그대로 쓴다(mockups.md 6절).
    responsibilities:
      - 장면 3·4·6 경로
    depends_on:
      - component: IntentDetailScreens
        interaction: 탭 주소와 강조 선택자
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: DemoData
    summary: 샘플 모드 기록(기존). 이번에 지어낸 단계별 traceability.json과 판정 표를 샘플 인텐트에 더한다.
    behaviour: >
      샘플 인텐트 하나 이상에 끝까지 이어진 사슬과 끊긴 사슬이 함께 보이게 만든다(FR1.8). 사람 이름·이메일·주소는 지어낸 값만(NFR4,
      project.md 금지 규칙). 장면 3의 대표 인텐트는 첫 A 점이 1분 범위에서 묶이지 않게 만든다(mockups.md 6절).
    responsibilities:
      - 샘플 추적 기록과 판정 표
    depends_on: []
    dependents: []
    external_dependencies:
      - name: demo/workspaces 파일
        kind: other
        purpose: 샘플 기록 원본
    entities: []
```

> `DemoData`는 코드가 아니라 저장소 안 데이터지만, 자기 규칙(지어낸 값만, 시연 조건)이 있고 시험 데이터로도 쓰여 지난 인텐트처럼 구성 요소로 둔다. 다른 구성 요소에서 부르지 않으므로 의존 줄이 없다(RecordReader가 출처 파일로 읽음).

## 구성 요소 그림

```mermaid
flowchart LR
  TraceScreens -->|추적 API| TraceIndex
  TraceScreens -->|게이지·배지·색| VisualKit
  TraceScreens -->|추적 자리 채움| IntentDetailScreens
  TraceIndex -->|추적 기록 읽기| RecordReader
  TraceIndex -->|기록 위치·진행 기록| SnapshotStore
  TraceIndex -->|조직·프로젝트·팀 이름| DirectoryQuery
  TraceScreens -->|자리 id 타입| DashboardScreens
  IntentDetailScreens -->|자리 도우미| DashboardScreens
  VisualKit -->|언어·테마·문구| AppShell
  ValueMetrics -->|단계 실행·사건| DecisionIndex
  ValueMetrics -->|주별 비용| CostLedger
  ValueMetrics -->|사람 매핑·범위| DirectoryQuery
  ValueMetrics -->|대기 합치기·경계 자르기| TimeRules
  DecisionIndex -->|사람 연결| DirectoryQuery
  CostLedger -->|범위| DirectoryQuery
  DashboardScreens -->|카드·날짜 형식| VisualKit
  IntentDetailScreens -->|색·배지·날짜| VisualKit
  IntentDetailScreens -->|경과·대기 구간| TimeRules
  CostScreens -->|비중·날짜별 점| CostLedger
  CostScreens -->|색| VisualKit
  ReportsScreens -->|히어로·증감·히트맵| ValueMetrics
  ReportsScreens -->|카드·스파크라인| VisualKit
  ReportsScreens -->|히어로 자리 채움| DashboardScreens
  DemoGuide -->|탭 주소·선택자| IntentDetailScreens
```

글 설명: 새 구성 요소는 셋이다. **추적**: TraceScreens(화면) → TraceIndex(서버) → RecordReader(기록 읽기). **공통 부품**: VisualKit(앱 틀 안). **가치 지표**: 기존 U8 서버에 더하는 ValueMetrics. 화살표는 "부른다(쓴다)" 방향이다. 앞 단위 화면(DashboardScreens, IntentDetailScreens)은 뒤 단위를 부르지 않고, 뒤 단위(ReportsScreens, TraceScreens)가 숫자 자리를 채운다(C13). HttpBoundary(파비콘)와 DemoData는 다른 구성 요소와 부르는 관계가 없어 그림에 없다. 그래프에 순환은 없다.

## 구성 요소 요약

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| RecordReader | 기록 해석(C14), 인텐트 하나의 추적 기록 읽기 추가 | — | TraceIndex | TraceRecordFile, VerificationMatrixRow, ReadIssue |
| TraceIndex (새) | 추적 사슬·게이지·목록 요약 | RecordReader, SnapshotStore, DirectoryQuery | TraceScreens | TraceChain, TraceNode, CoverageGauge, TraceListRow |
| TraceScreens (새) | 추적 탭·요약 줄·메뉴 "추적" | TraceIndex, VisualKit, IntentDetailScreens, DashboardScreens | — | TreeExpansionState |
| SnapshotStore | 지금 스냅샷·인텐트 레코드(그대로) | — | TraceIndex | — |
| VisualKit (새) | 공통 색·시각 부품·날짜 형식 | AppShell | TraceScreens, DashboardScreens, IntentDetailScreens, CostScreens, ReportsScreens | SemanticColor |
| AppShell | 설정 메뉴, 문서 제목, 사이드바 | — | VisualKit | DocumentTitle |
| HttpBoundary | 파비콘 정적 응답 | — | — | — |
| TimeRules | 사람 대기 합치기, 기간·칸 경계 자르기 | — | ValueMetrics, IntentDetailScreens | — |
| ValueMetrics | 히어로·증감·히트맵 계산(U8) | DecisionIndex, CostLedger, DirectoryQuery, TimeRules | ReportsScreens | HeroMetric, PeriodDelta, ActivityHeatmap |
| DecisionIndex | 단계 실행·사건 문 열기(U4) | DirectoryQuery | ValueMetrics | — |
| CostLedger | 날짜별·주별 비용(U5) | DirectoryQuery | ValueMetrics, CostScreens | DailyCostPoint |
| DirectoryQuery | 조직·사람 문(U3, 그대로) | — | TraceIndex, ValueMetrics, DecisionIndex, CostLedger | — |
| DashboardScreens | 숫자 자리 표(새 id 셋), 히어로 자리, 온보딩, 목록 동작(U3) | VisualKit | ReportsScreens, IntentDetailScreens, TraceScreens | OnboardingDismissal |
| IntentDetailScreens | 탭, 간트, 그래프, 피드(U4) | VisualKit, TimeRules, DashboardScreens | TraceScreens, DemoGuide | GraphViewport |
| CostScreens | 도넛, 날짜별 선(U5) | CostLedger, VisualKit | — | — |
| ReportsScreens | 히어로 카드, 증감, 히트맵(U8) | ValueMetrics, VisualKit, DashboardScreens | — | — |
| DemoGuide | 장면 3·4·6 경로(U7) | IntentDetailScreens | — | — |
| DemoData | 샘플 추적 기록 | — | — | — |

## 엔티티 소유

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| TraceRecordFile | RecordReader | relativePath | stage, unit, upstreamIds, ids, coverage | — |
| VerificationMatrixRow | RecordReader | lineNumber | targetId, source, expected, actual, evidence, owningStage, verdict | — |
| ReadIssue | RecordReader | filePath(+ sourceId, line) | sourceId, filePath, line, reason | — |
| TraceChain | TraceIndex | intentKey | snapshotId, roots, gauges, statusCounts, readIssueCount | — |
| TraceNode | TraceIndex | nodePath | kind, upstreamId, label, status, statusDetail, unitName, fileKind, childCount, children | TraceRecordFile(RecordReader), VerificationMatrixRow(RecordReader) |
| CoverageGauge | TraceIndex | gaugeKind | numerator, denominator, notApplicable, inProgress, cannotJudge, broken, notMet, unverified | — |
| TraceListRow | TraceIndex | intentKey | orgName, projectName, teamName, topFr, subFr, nfrMet, brokenCount, completed, hasTrace | — |
| TreeExpansionState | TraceScreens | intentKey | expandedPaths, shownCounts, focusedPath | — |
| SemanticColor | VisualKit | meaningKey | range, graphicToken, textToken, glyph, labelKey | — |
| DocumentTitle | AppShell | routePattern | screenNameKey, targetName | — |
| HeroMetric | ValueMetrics | metricKind | value, numerator, denominator, weeklyPoints, currentWeekPartial, emptyReason | — |
| PeriodDelta | ValueMetrics | metricKind | current, previous, change, isNew | — |
| ActivityHeatmap | ValueMetrics | periodKey | humanOnly, cells, total | — |
| DailyCostPoint | CostLedger | date | amountCents, knownCount, unknownCount | — |
| OnboardingDismissal | DashboardScreens | storageKey | dismissed | — |
| GraphViewport | IntentDetailScreens | intentKey | rangeStart, rangeEnd, focusTarget, focusedMarkId | — |

## 외부 의존

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| RecordReader | 기록 출처 파일 | other | 추적 기록·요약 파일 읽기(읽기 전용) |
| VisualKit | Cloudscape 디자인 토큰 | other | 라이트·다크 색 값 |
| CostScreens | Cloudscape 차트 부품(PieChart, LineChart) | other | 도넛·선(설치본 안, 새 의존 없음) |
| DemoData | demo/workspaces 파일 | other | 샘플 기록 원본 |

## 근거

| Component | 따로 두는 이유 |
|---|---|
| RecordReader | 기록 형식 해석은 한 곳에만 둔다(NFR11, C14). 새 파일도 같은 안전 fs·한도·ReadIssue 규칙을 받는다. 사슬의 뜻은 판단하지 않아 해석과 판단이 갈린다 |
| TraceIndex | 추적 사슬은 다른 단위와 바뀌는 이유가 다르다(기록 형식·단계 목록이 바뀔 때 바뀜). 자기 캐시·메모리 예산(60MB)·읽는 때(처음 필요할 때)가 따로다. U4는 감사 기록만 다룬다(Q1 A) |
| TraceScreens | 추적 탭과 목록은 TraceIndex만 쓰는 화면이고, 숫자 자리로 상세에 끼워 IntentDetailScreens가 추적을 몰라도 된다(Q5 A) |
| VisualKit | 색·카드·날짜 형식을 다섯 화면 구성 요소가 같이 쓴다(NFR11, FR3.5). 데이터를 부르지 않는 순수 부품이라 바뀌는 이유가 "보이는 모양"뿐이다. 앱 틀 안에 둬 새 경계를 만들지 않는다(Q3 A) |
| AppShell, HttpBoundary, DashboardScreens, IntentDetailScreens, CostScreens, ReportsScreens, DemoGuide | 기존 구성 요소. 각자 가진 화면·경계에서 바뀌는 일만 맡고 새 데이터 판단은 하지 않는다 |
| TimeRules | 경과·대기 숫자의 뜻을 서버와 화면이 같게 하려면 새 구간 계산도 한 곳(C12)에 있어야 한다. 기존 결과는 그대로 |
| ValueMetrics | 히어로·증감·히트맵은 U3·U4·U5 값을 기간으로 묶는 계산이고, U8이 이미 그 셋을 쓰며 주 묶음이 있다(Q2 A). 앞 단위가 뒤 단위를 못 가져오는 규칙 때문에 U4·U5 안에는 둘 수 없다 |
| DecisionIndex, CostLedger | 기존 문. ValueMetrics가 쓰는 값만 더 내놓고 기존 숫자 뜻은 그대로다(NFR7) |
| SnapshotStore, DirectoryQuery | 바뀌지 않는 기존 문. 새 TraceIndex가 직접 불러 의존을 드러내려고 목록에 둔다 |
| DemoData | 자기 규칙(지어낸 값만, 시연 조건)이 있는 저장소 데이터 |

### 버린 대안

- **추적을 U4 안에(Q1 B)**: U4가 감사 기록과 단계 산출물 해석·판단을 함께 지게 되고, U4 캐시 메모리 예산과 시험 범위가 커진다. 추적 형식이 바뀔 때 의사결정 화면까지 시험해야 한다. 되돌리기는 쉽지만 경계가 흐려져 버렸다.
- **히어로를 새 "가치 지표" 구성 요소로(Q2 B)**: U8과 같은 의존(U3·U4·U5·C12)과 같은 주 묶음을 두 번 갖게 된다. 숫자 뜻이 두 곳에서 갈라질 위험이 커 버렸다.
- **공통 부품을 새 공유 폴더로(Q3 B)**: ESLint 경계와 Vitest 목록을 하나 더 늘리지만 얻는 분리가 거의 없다(모든 화면 단위가 이미 앱 틀을 가져다 씀).
- **추적 기록을 다시 읽기 때 모두 읽기(Q4 B)**: 앱 시작 3초(NFR1)를 지키기 어렵고 인텐트 2,000개의 사슬을 늘 메모리에 둬야 한다.
- **앱 틀에 "상세 탭" 확장점(Q5 B)**: 탭 하나를 위해 C13에 새 확장점을 만드는 것은 지나치다. 기존 숫자 자리로 같은 일을 할 수 있다.

## Assumptions & Open Questions

- 확인함(리뷰 R-01): DirectoryQuery(`src/server/u3-hierarchy-people/directory.ts`)는 인텐트마다 키 넷만 주고 기록 위치·단계 진행 기록은 주지 않는다. 그래서 TraceIndex는 그 둘을 다른 서버 단위처럼 SnapshotStore의 인텐트 레코드(출처 id, 폴더 이름, `stageChecklist`)에서 얻고, DirectoryQuery에서는 이름만 얻는다. 둘 다 바꾸지 않는다.
- 확인함(리뷰 R-02): 숫자 자리 표는 앱 틀이 아니라 U3의 `SLOT_OWNERS`(`src/web/u3-hierarchy-people/slots.tsx`)다. 새 자리 id 셋은 그 표에 더하는 U3 변경이다(DashboardScreens).
- [assumption] 첫 화면 콘솔 오류의 원인은 파비콘 404로 추정한다(역공학, requirements 5절). 다르면 그 원인을 맡는 구성 요소에서 고치고 이 표를 고친다.
- [assumption] 인텐트 목록의 완료 진행률(FR8.2)은 목록(DashboardScreens)과 상세 머리(IntentDetailScreens) 두 곳에 보이지만, "끝난 단계 n / 전체 m" 계산은 서버가 이미 주는 단계 진행 기록으로 화면에서 센다. 계산 위치는 Functional Design에서 하나로 정한다.
