# 설계 결정 기록 — 화면 재구성·플러그인 인텐트

> 입력: 이 단계의 `components.md`와 `domain-design-questions.md`(Q1~Q5 모두 A), `inception/requirements-analysis/requirements.md`(FR4~FR6·FR9·FR10, FR1.4, NFR2·NFR5·NFR7·NFR10·NFR11), `inception/refined-mockups/`(시안 Q1 A "마지막에 연 쪽"), `aidlc/spaces/default/codekb/aidlc-atlas/architecture.md`(Key Design Decisions, Improvement Opportunities).

## ADR-001: AI-DLC 플러그인 카탈로그와 적용 판정을 U6 안에 둔다

- **Context**
  - FR5.2는 `/plugin-status`의 경로와 응답 모양을 그대로 두고 판정 근거만 바꾸라고 한다.
  - U6에는 이미 카탈로그 저장, 적용 판정(`rules/`), 프로젝트 요약("켜짐 n/m"), 플러그인 화면이 있다.
  - 새 카탈로그의 원천(플러그인 폴더)은 지금 카탈로그의 원천(손으로 적는 앱 데이터 구역)과 다르다.
- **Decision**
  - U6 안에 새 구성 요소 AidlcPluginCatalog를 두어 플러그인 폴더 기록으로 카탈로그를 만든다.
  - 지금 판정 규칙은 PluginAdoption으로 보고, 근거를 커밋된 기록(합성 도장, `harness.json`, `stage-graph.json`)으로 바꾼다.
  - 사내 도구 카탈로그는 그대로 둔다. 둘은 `/plugin-status`의 선택 쿼리 `kind=aidlc`로 나눈다(Contract Design Q1 A, C33). 쿼리가 없으면 지금 응답 그대로다.
- **Consequences**
  - (+) 경로·응답 모양·대표 클론 선택·캐시 슬롯을 그대로 쓴다. 시연 선택자 `u6-status-table`도 그대로다.
  - (+) U8은 이미 U6를 가져오므로, 확산 계산이 새 의존 없이 된다.
  - (−) U6의 책임이 커진다. 카탈로그 두 종류가 섞이지 않게, `kind=aidlc` 쿼리로 나누고 두 경로를 따로 시험해야 한다.
  - (−) 옛 값 대응(FR5.7)과 새 열거 값을 Contract Design에서 정확히 정해야 한다.
- **Alternatives Rejected**
  - **새 서버 구성 요소 "플러그인 색인"(U9 뒤)**
    - `/plugin-status`를 옮기면 NFR7(경로·모양 유지)과 부딪친다.
    - ESLint 번호 규칙·Vitest 목록·라우트 조립을 새로 맞추는 비용이 크다.
  - **기존 사내 도구 카탈로그에 플러그인 폴더 항목을 섞어 저장**
    - 앱 데이터에 쓰기가 생긴다. 앱은 출처를 읽기만 한다는 원칙(NFR5)과 FR4.5의 구분 요구에 어긋난다.

## ADR-002: 플러그인 폴더는 새 출처 종류로 등록하고, 다시 읽기 때 스냅샷에 싣는다

- **Context**
  - FR4.1은 설정 화면에서 플러그인 폴더를 출처로 등록하라고 한다.
  - 저작 버전은 카탈로그(AidlcPluginCatalog)와 적용 판정(PluginAdoption) 둘 다에 필요하다.
  - 규모는 플러그인 50개 정도다(NFR1 제안값).
- **Decision**
  - SourceRegistry가 출처 종류 `plugin-folder`를 더한다(열거 값 추가). 같은 경로 안전 검사를 쓰고, `aidlc/spaces/` 필수 검사는 이 종류에서 뺀다.
  - RecordReader는 다시 읽기 때 플러그인 폴더를 읽는다. SnapshotStore는 그 기록을 스냅샷에 싣는다.
  - 샘플 모드에서는 DemoSources가 저장소 안 샘플 플러그인 폴더를 저절로 넣는다(FR13.4).
- **Consequences**
  - (+) 읽기 문제, `[다시 읽기]`, 자동 주기, 데이터 모드, "마지막 읽음"을 한 흐름으로 쓴다.
  - (+) 두 구성 요소가 같은 스냅샷 값을 보므로, 저작 버전이 서로 어긋나지 않는다.
  - (−) 스냅샷 메모리가 조금 는다. 매니페스트 크기 한도는 NFR Requirements에서 정한다.
  - (−) 출처 종류가 늘어나는 곳(출처 목록 응답, 설정 화면, 활성 출처 규칙)을 함께 시험해야 한다.
  - (−) 플러그인 폴더 출처는 프로젝트 키와 역할을 받지 않으므로, 계층 화면에 나타나지 않게 해야 한다.
- **Alternatives Rejected**
  - **화면을 처음 열 때 읽고 캐시(U9 추적 방식)**
    - 판정과 카탈로그가 같은 폴더를 따로 읽게 된다.
    - 읽기 문제 집계가 다시 읽기와 갈라진다.
  - **설정 화면이 아닌 환경 변수로 폴더 지정**
    - FR4.1(설정 화면에서 등록, 여러 개)과 맞지 않는다.

## ADR-003: 간트의 플러그인 단계 귀속은 U4가 스냅샷의 그래프 노드로 판정한다

- **Context**
  - FR6.1·FR6.2는 슬러그로만 잇고, 이름과 목록은 `stage-graph.json`에서 읽으라고 한다.
  - 간트 행은 U4의 단계 실행과 체크리스트에서 오고, 표로 보기·키보드 이동·행 계산(`gantt-rows`)이 한 곳에 있다.
  - 서버 단위는 앞 번호만 가져온다. 그래서 U4는 U6를 가져올 수 없다.
- **Decision**
  - RecordReader가 하니스의 플러그인 노드를 읽고, SnapshotStore가 하니스 기록에 싣는다.
  - 노드는 인텐트 기록이 들어 있는 바로 그 워크스페이스(클론)의 `.claude/tools/data/stage-graph.json`에서만 얻는다. 하니스마다·클론마다 그래프가 따로 있지만, 이 규칙은 스냅샷의 인텐트 위치만으로 정해져서 U6의 대표 클론 선택이 필요 없다.
  - StageTimeline(U4)이 행 슬러그와 노드 슬러그가 같으면 플러그인 귀속 필드를 붙인다(필드 추가).
  - 화면(IntentDetailScreens)은 그 필드로 배지만 그린다.
- **Consequences**
  - (+) 간트 행 계산과 배지가 한 곳에 있어, 표로 보기·키보드 동작이 같은 데이터를 쓴다.
  - (+) U6가 판정에 쓰는 노드와 같은 스냅샷 값을 쓴다.
  - (−) 간트(그 인텐트의 클론)와 적용 현황(프로젝트의 대표 클론)이 서로 다른 클론의 그래프를 볼 수 있다. 간트는 그 인텐트가 돈 곳의 사실을, 적용 현황은 프로젝트의 지금 상태를 보이는 것이므로 의도한 차이다.
  - (−) U4는 노드 enabled를 보고 "(지금 꺼짐)"을 정한다. U6의 켜짐/꺼짐 원본은 `harness.json`이라, 둘이 어긋나는 드문 경우 표시가 다를 수 있다. 어긋남은 두 파일을 비교하는 판정이므로 PluginAdoption이 읽기 문제로 센다(FR5.3). 그 수를 스냅샷의 readIssues에 합칠지 응답에 따로 실을지는 Functional Design에서 정한다. 간트에 무엇을 보일지는 Functional Design에서 확인한다.
- **Alternatives Rejected**
  - **U6가 숫자 자리로 배지를 채움**
    - 행 계산과 배지가 두 단위로 나뉜다.
    - 표로 보기·키보드 이동이 자리 내용을 모른다.
  - **U6의 대표 클론 선택 규칙을 공용으로 빼서 U4도 같은 클론 그래프를 씀**
    - 인텐트가 실제로 돈 클론과 다른 클론의 그래프로 귀속하게 되어, 그 인텐트의 사실과 어긋날 수 있다.
    - 대표 클론 규칙(설정 파일 기준)을 공용으로 옮기는 범위가 커진다.
  - **화면이 슬러그 접두어(`<플러그인>-`)로 추측**
    - FR6.2(문자열 추측 금지)와 FR6.3 네 번째 경우(사라진 플러그인의 옛 실행)를 어긴다.

## ADR-004: 분할 패널 공유 규칙은 앱 틀이 맡는다

- **Context**
  - 지금 앱 틀은 첫 분할 패널 등록 하나만 그린다(`useSplitPanelProps`).
  - FR1.2는 탐색 상세를 그 패널에 보이라고 하고, 시연 가이드(web-u7)도 같은 패널을 쓴다.
  - 시안 Q1 A의 규칙은 "마지막에 연 쪽이 쓰고, 패널 머리 전환 버튼으로 다시 연다"이다.
  - 진입 묶음 여유가 약 1.7KB다(NFR10).
- **Decision**
  - AppShell이 분할 패널 등록을 여러 개 받는다. 각 등록은 열 내용이 있는지 알리고, 열기를 요청할 수 있다.
    - 등록에 선택 필드 `id`와 `useAvailable` 훅을 더한다. 훅은 등록한 단위의 provider 안에서 돌기 때문에, 시연 진행 상태처럼 U7 안에 있는 상태를 앱 틀이 직접 몰라도 된다.
    - `useSplitPanel().open()`에 선택 인자 owner id를 더한다. 인자 없는 호출과 필드 없는 등록은 지금 동작(첫 등록)과 같다. U7·U1 호출부는 자기 id를 넘기도록 바뀐다.
  - AppShell은 지금 쓰는 등록(activeOwner)과 전환 버튼을 관리한다. 패널의 열림·크기·위치는 지금처럼 하나만 둔다.
- **Consequences**
  - (+) web-u1과 web-u7은 서로를 모른다. 화면 경계를 그대로 지킨다.
  - (+) 규칙이 한 곳에 있어 시험하기 쉽다.
  - (−) 앱 틀 코드가 진입 묶음에 들어간다. 규칙을 작게 두고, 묶음 크기를 Build and Test에서 확인한다.
  - (−) 지금 등록 계약(`SplitPanelRegistration`)을 넓혀야 한다. 넓히는 것은 필드 추가로 한정한다.
- **Alternatives Rejected**
  - **web-u7 안에서 탐색 상세도 그림**
    - web-u7이 web-u1 부품을 가져와야 해서 화면 경계를 거꾸로 만든다.
  - **탐색 상세는 패널 대신 본문 두 칸**
    - FR1.2(분할 패널 사용)와 시안 승인안에 어긋난다.

## ADR-005: 플러그인 확산은 U8이 U6의 프로젝트 요약 문으로 계산한다

- **Context**
  - FR10은 조직별 채택률을 보고 화면에 보이라고 한다. FR9는 프로젝트 상세의 플러그인 칸을 바꾸라고 한다.
  - 보고(U8)는 기간·조직 묶음과 내보내기를 소유하고, 이미 U6를 가져온다.
- **Decision**
  - PluginAdoption이 프로젝트별 적용 요약(ProjectPluginSummary)을 문으로 내놓는다.
  - ReportsAnalytics가 그 문으로 (조직, 플러그인)마다 채택률을 계산한다.
  - 프로젝트 칸은 GovernanceScreens가 지금 숫자 자리를 그대로 채운다.
- **Consequences**
  - (+) 같은 요약 값을 프로젝트 칸과 확산이 함께 써서, 숫자가 어긋나지 않는다.
  - (+) 보고의 묶음 규칙이 U8 한 곳에 남는다.
  - (−) 확산 줄은 Could다(FR10). 일정이 모자라면 빼도 앞 구성 요소에 영향이 없다.
- **Alternatives Rejected**
  - **U6가 확산 표까지 계산하고 web-u6가 보고 화면에 숫자 자리로 끼움**
    - 보고의 조직 묶음 규칙이 U6에 복제된다.
    - 보고 내보내기(CSV 등)가 자리 내용을 모른다.

## ADR-006: 화면 재구성은 지금 그 화면을 가진 화면 구성 요소가 고친다

- **Context**
  - 요청자가 앞 단위 화면 구조를 바꿔도 된다고 허락했다(요구사항 1절).
  - 숫자의 뜻, API 응답 모양, 시연 선택자, 시험 내용은 지켜야 한다(NFR7, team.md).
- **Decision**
  - 화면별로 지금 소유자가 고친다:
    - 대시보드: HierarchyScreens(web-u3)
    - 탐색: ExplorerMasterDetail(web-u1)
    - 간트·요약: IntentDetailScreens(web-u4)
    - 플러그인 화면: GovernanceScreens(web-u6)
    - 추적: TraceScreens(web-u9)
    - 보고: ReportsScreens(web-u8)
    - 역할 상자: DemoGuide(web-u7)
  - 숫자 카드 규격은 VisualKit 한 곳에서 넓힌다.
  - 새 화면 구성 요소는 만들지 않는다.
- **Consequences**
  - (+) ESLint 화면 경계와 숫자 자리(C13) 흐름을 그대로 쓴다.
  - (+) 걷어낸 화면의 시험을 옮길 곳이 분명하다.
  - (−) 여러 단위 폴더를 함께 고치므로, 작업 단위를 나눌 때 공유 경로 커버리지 소유 규칙을 지켜야 한다(team.md).
- **Alternatives Rejected**
  - **새 "레이아웃" 구성 요소가 대시보드·탐색을 함께 그림**
    - 숫자 자리 소유가 흐려지고, 앞 단위가 뒤 단위를 가져오는 경계 위반이 생긴다.
  - **옛 화면은 그대로 두고 새 화면을 새 주소로 따로 만듦**
    - 대시보드·탐색이 두 벌이 되어 중복을 없애려는 이 인텐트의 목표(FR2.2)와 반대다.
    - 시연 장면과 시험이 어느 화면을 확인하는지 갈라진다.

## Assumptions & Open Questions

- `/plugin-status`의 두 종류는 Contract Design에서 선택 쿼리 `kind=aidlc`로 나누기로 정했다(C33). 처음 가정(한 응답에 종류 필드로 섞음)은 버렸다.
- ADR-003의 enabled 어긋남 표시는 Functional Design에서 확인한다.
- `/plugin-status` 열에 AI-DLC 플러그인을 섞을 때 기존 필수 필드 시험이 통과하는지, 닫힌 열거 `PluginState`에 값을 더할 때 `PLUGIN_STATE_INDEX`·`STATE_CODES`에 미치는 영향은 Contract Design에서 확인한다(components.md 마지막 절).
