# 작업 단위 — 화면 재구성·플러그인 인텐트

> 입력: `inception/domain-design/components.md`(구성 요소 20, 엔터티 소유), `decisions.md`(ADR-001~006), `inception/requirements-analysis/requirements.md`(Must: 요청 1~6과 FR13, Should: 요청 7~9와 FR14, Could: 요청 10~12), `inception/user-stories/stories.md`(US1.1~US14.1), team.md(작업 단위마다 `main`에 커밋 하나와 푸시, 뼈대 없음, 단위마다 `npm run verify`, 경로별 커버리지 기준의 소유 단위 규칙), 이 단계의 `units-generation-questions.md`(Q1~Q4 모두 A)와 계획 승인.
>
> 나눈 기준:
> - **기능 조각마다 하나**다. 서버, 화면, 시험을 한 단위에 넣는다(Q1 A).
> - 번호는 지난 인텐트에 이어 **U15부터** 붙인다(Q2 A).
> - Must는 다섯 단위다(Q3 A).
> - 같은 코드를 고치는 Should는 Must 단위에 넣는다. 추적 사슬은 따로 한 단위, Could 셋은 끝쪽 한 단위다(Q4 A).
> - 만드는 순서는 정하지 않는다. 다음 단계(전달 계획)가 정한다.

## 배포 모델

모든 단위는 지금처럼 **npm 패키지 하나, Node 프로세스 하나**(모듈형 모놀리스, `127.0.0.1`)에 들어간다. 단위는 따로 배포되지 않는다. 각 단위가 끝나면 `main`에 커밋 하나로 들어가고, 같은 `npm start`로 뜬다(team.md Deployment). 그래서 아래 "배포 방식"은 모두 **embedded**(같은 프로세스 안)다.

## 단위 목록

| Unit ID | Directory | 이름 | Kind | 우선순위 | 크기 | 배포 방식 |
|---|---|---|---|---|---|---|
| U15 | u15-plugin-records | 플러그인 기록 읽기 | service | Must | L | embedded |
| U16 | u16-plugin-adoption | 플러그인 카탈로그·적용 현황 | service | Must | XL | embedded |
| U17 | u17-gantt-plugin-stages | 간트 플러그인 단계·페이즈 묶음 | service | Must | L | embedded |
| U18 | u18-metric-cards-dashboard | 숫자 카드·대시보드 재배치 | ui | Must | L | embedded |
| U19 | u19-explorer-master-detail | 탐색 마스터-디테일·분할 패널 공유 | ui | Must | L | embedded |
| U20 | u20-trace-chain | 추적 사슬 트리 | service | Should | M | embedded |
| U21 | u21-polish-spread | 플러그인 확산·좁은 화면·콘솔 오류 | service | Could | M | embedded |

- **Kind**:
  - `service`: 서버 계산이나 API를 새로 갖거나 넓히는 단위다. 화면도 함께 고친다.
  - `ui`: 화면과 앱 틀만 고치는 단위다.
- **코드 폴더와의 관계**: 새 단위 폴더는 만들지 않는다. 모든 단위가 기존 폴더를 고친다(`src/server/record-reader/`, `source-registry/`, `u1~u9-*`, `src/web/app-shell/`, `src/web/u1~u9-*`, `src/shared/`, `demo/`). 시험만 `tests/u15-…`~`tests/u21-…` 폴더에 둔다. 기록의 단위 번호 U15~U21은 코드 폴더 이름이 아니다.
- **시험 설정**: 각 단위는 자기 시험 폴더를 `vitest.config.ts` 프로젝트 목록에 더한다. 단위 범위 인식 정규식은 이미 `u\d+`를 받는다.

## U15 플러그인 기록 읽기 (`u15-plugin-records`, service, Must, L)

- **설명**: 플러그인 폴더를 새 출처 종류로 등록하게 한다. 하니스 폴더의 합성 도장, `harness.json` `plugins`, `stage-graph.json` 플러그인 노드와 플러그인 폴더의 매니페스트를 읽어 스냅샷에 싣는다. 모든 플러그인 상태를 내는 샘플 기록과 샘플 플러그인 폴더도 만든다(FR4.1·FR4.2·FR4.6, FR5.1, FR13, US4.1·US4.3·US13.1).
- **구성 요소**: RecordReader, SourceRegistry, DemoSources, SnapshotStore, 샘플 데이터(`demo/`).
- **책임**:
  - **SourceRegistry**: 출처 종류 `plugin-folder`를 더한다(열거 값 추가).
    - 등록 검사는 로컬 출처와 같은 경로 안전 규칙이고, `aidlc/spaces/` 필수 검사는 뺀다.
    - 입력 오류 셋(빈 경로, 루트 밖, 없는 폴더)을 낸다.
    - 이 종류는 프로젝트 키·역할을 받지 않는다.
  - **RecordReader**:
    - 플러그인 폴더 1단계 하위의 `.aidlc-plugin/plugin.json`을 읽는다. `dist/`는 읽지 않는다.
    - 매니페스트 필드와 기여 키 8개를 읽는다.
    - 오버레이의 `contributions/*.md` frontmatter `target:`을 읽는다.
    - 하니스의 `plugin-compose-*.json`, `harness.json` `plugins`(키 없음과 빈 배열을 구별), `stage-graph.json` 플러그인 노드를 읽는다.
    - 모두 안전 fs, 크기 한도, 깨진 파일만 빼고 ReadIssue 하나.
  - **SnapshotStore**: 하니스 기록과 플러그인 폴더 기록을 싣는다(필드 추가). 플러그인 폴더 출처는 계층에 들어가지 않는다.
  - **DemoSources**: 저장소 안 샘플 플러그인 폴더를 샘플 출처 목록에 저절로 넣는다(FR13.4).
  - **샘플 데이터**(FR13.1~FR13.3의 대응표):
    - 단계 추가형·오버레이형·버전 다름 플러그인을 담은 샘플 플러그인 폴더.
    - 켜짐(키 없음)·켜짐(배열)·합성됨·꺼짐·버전 다름·미합성·오버레이형·확인 불가를 내는 샘플 프로젝트 기록.
    - 플러그인 단계가 돈 감사 기록과 단계 폴더.
    - 지어낸 이름, `example.com`, `github.com/demo-*`만 쓰고, 저장소 검사 시험으로 실제 데이터가 없음을 확인한다.
    - 샘플이 바뀌어 지난 화면 숫자 기대값이 바뀌면 값만 고치고 이유를 남긴다(FR13.5, team.md).
- **경계**:
  - 해석은 RecordReader 안에서만 하고, 뜻(적용 상태·유형·버전 다름)은 판단하지 않는다.
  - 출처 폴더에 쓰지 않는다(NFR5).
  - 이 단위만으로는 새 화면이 보이지 않는다. 읽기 결과는 해석 시험과 스냅샷 시험으로 확인한다.
- **구현 메모·제약**:
  - 새 파일 종류의 크기 상한은 NFR Requirements에서 정한다(NFR2).
  - 샘플 기록을 `scripts/make-demo-audit.mjs` 생성 규칙 안에 넣을지 손으로 둘지는 Functional Design에서 정한다.
  - 출처 목록 응답의 필수 필드 시험은 계속 통과해야 한다(NFR7).
  - 샘플 데이터를 더해 지난 화면 시험의 개수 기대값이 바뀌면 U15 커밋이 모두 고친다(값만, 이유 기록).
  - 새 해석 코드는 `src/server/record-reader/` 안 새 파일(예: `plugins.ts`)에 둔다. 이 파일은 U15 시험만으로 전체를 덮으므로, `PATH_TARGETS`에 새 95% 기준(소유자 `u15-plugin-records`)으로 넣을지를 U15 코드 생성에서 정한다.

## U16 플러그인 카탈로그·적용 현황 (`u16-plugin-adoption`, service, Must, XL)

- **설명**: 플러그인 폴더로 AI-DLC 플러그인 카탈로그를 만들고, 커밋된 기록으로 프로젝트마다 적용 상태와 버전을 판정해 보인다. 플러그인 화면은 탭 넷이 되고, 설정 화면에서 플러그인 폴더를 등록하며, 프로젝트 상세에 적용 플러그인 이름·버전이 보인다(FR4.3~FR4.5, FR5, FR9, US4.1~US4.3·US5.1~US5.4·US9.1·US13.1).
- **구성 요소**: AidlcPluginCatalog(새), PluginAdoption, GovernanceScreens, SourceSettingsScreen, VisualKit(적용 상태 배지).
- **책임**:
  - **AidlcPluginCatalog**:
    - 카탈로그 목록(이름 기준, 폴더 이름 함께, 같은 이름 둘 다).
    - 유형(단계 추가형·오버레이형·둘 다·기타), 더하는 단계, 오버레이 대상.
    - 카탈로그 API(새 경로 또는 필드 추가).
  - **PluginAdoption**:
    - 칸마다 두 축(적용 상태 6줄 표, 버전 다름·저작 버전 모름)과 유형을 판정한다.
    - 기록 어긋남은 읽기 문제로 하나 센다.
    - 옛 값 대응(FR5.7)을 따른다. AI-DLC 칸에서는 `installed-disabled`를 내지 않고, 쿼리 없는 사내 도구 응답은 지금 그대로 둔다(C33).
    - `/plugin-status`는 같은 경로·모양에 필드·열거 값만 더한다.
    - 프로젝트별 적용 요약 문을 둔다(U21이 씀).
  - **GovernanceScreens**:
    - 탭은 넷이다: AI-DLC 플러그인(카드), 적용 현황(두 축 + 유형 덧붙임, 빈 상태), 사내 도구(지난 카탈로그 탭), 버전.
    - 옛 탭 값을 연결한다.
    - 설치·합성·켜기 버튼은 없다.
    - 프로젝트 상세 숫자 자리에 "적용 n개 · 이름 버전, … · 꺼짐 n개"를 보인다(FR9).
  - **SourceSettingsScreen**: 출처 추가 메뉴의 "플러그인 폴더", 경로 입력과 오류 표시, 목록의 종류 글자("플러그인 폴더 · 샘플").
  - **VisualKit**: 적용 상태 배지(●◐○?⚠ⓘ + 글자).
- **경계**:
  - U16 서버는 앞 번호 문(U3 DirectoryQuery)과 스냅샷만 가져온다.
  - 판정 규칙은 `u6-governance/rules/` 안에만 둔다(NFR11).
  - 화면은 다른 단위 화면 파일을 가져오지 않는다.
- **구현 메모·제약**:
  - Contract Design에서 확인할 것: `entries`에 AI-DLC 플러그인 열을 섞는 방식, 닫힌 열거 `PluginState`에 값을 더할 때 `PLUGIN_STATE_INDEX`·`STATE_CODES`에 미치는 영향(components.md 마지막 절).
  - `src/server/u6-governance/rules/**` 경로의 95% 기준 소유자(지금 `u6-governance`)에 U16을 더할지는 team.md 규칙대로 정한다. U16의 시험만으로 그 경로 전체를 덮으면 더한다.
  - 시연 선택자 `u6-status-table`은 적용 현황 탭에 둔다.
  - 지난 플러그인 화면 시험이 확인하던 내용은 새 탭의 시험으로 옮긴다(team.md, 단언 수 유지).
  - 성능: 프로젝트 2,000 × 플러그인 50(NFR1)은 NFR 단계에서 정한다.

## U17 간트 플러그인 단계·페이즈 묶음 (`u17-gantt-plugin-stages`, service, Must, L)

- **설명**: 간트 행과 플러그인 단계를 슬러그로 이어 배지를 붙이고, 간트 행을 페이즈로 묶어 한 줄 높이로 줄인다(FR6, FR8, US6.1·US6.2·US8.1).
- **구성 요소**: StageTimeline(U4 서버), IntentDetailScreens(U4 화면, 간트), VisualKit(플러그인 단계 색·배지).
- **책임**:
  - **StageTimeline**:
    - 인텐트 기록의 워크스페이스에 있는 `.claude` 그래프 노드로 행 슬러그를 잇는다(ADR-003).
    - 플러그인 귀속 필드(플러그인 이름, 노드 enabled)를 붙인다.
    - 노드 phase로 페이즈를 정한다(FR6.4).
    - 그래프에 없는 옛 슬러그와 그래프를 읽지 못한 경우는 귀속하지 않는다.
  - **IntentDetailScreens**:
    - 페이즈 머리(단계 수, 접기·펼치기, 처음은 모두 펼침, 접으면 경과).
    - 한 줄 행, [모두 접기].
    - 플러그인 단계 행에 ⬢·테두리·배지 글자를 붙이고, 꺼진 플러그인은 "(지금 꺼짐)"을 붙인다.
    - 표로 보기·키보드 동작은 그대로다.
  - **VisualKit**: 플러그인 단계 색 토큰 하나(다른 범위와 겹치지 않음, 라이트·다크 3:1)와 배지 부품.
- **경계**: U4는 U6를 가져오지 않는다. 경과·대기 계산은 `shared/time-rules` 그대로다.
- **구현 메모·제약**:
  - `src/web/u4-decisions-time/timeline/gantt-rows.ts`의 95% 기준 소유자는 지금 `u11-intent-detail`이다. U17이 묶기를 이 파일에 더하고 자기 시험으로 전체를 덮으면 소유자에 더한다(team.md).
  - 시연 선택자 `u4-timeline`은 그대로 둔다.
  - 지난 간트 시험 중 두 줄 행을 확인하던 단언은 한 줄 행·페이즈 머리를 확인하는 단언으로 바꾸고, 수를 줄이지 않는다.

## U18 숫자 카드·대시보드 재배치 (`u18-metric-cards-dashboard`, ui, Must, L)

- **설명**: 숫자 카드를 한 규격으로 맞추고, 대시보드를 핵심 지표 → 수 요약 한 줄 → 조직 표·최근 결정 → 접힌 "자세한 숫자" 순서로 다시 배치한다(FR2, FR3, US2.1~US2.3·US3.1).
- **구성 요소**: VisualKit(MetricCard·HeroMetricCard), HierarchyScreens(대시보드, 프로젝트·팀 상세), IntentDetailScreens(요약 탭 카드), ReportsScreens(핵심 지표 카드)와 숫자 카드를 직접 그리는 다른 화면(비용·보고·거버넌스·추적 요약 줄).
- **책임**:
  - **VisualKit**: MetricCard 한 규격(라벨 → 큰 숫자 → 보조). 줄바꿈 없음, 28 → 24 → 20px, 높이 96~144px, 자르지 않음. HeroMetricCard도 같은 틀이다.
  - **HierarchyScreens**: 대시보드 배치(시안 Q2 A), 수 요약 한 줄(조직 탐색 링크), 접힌 "자세한 숫자 (9)"(지난 카드 6개 + 비용 합계·의사결정·AI 리뷰 자리, 숫자마다 링크, `*` 각주). 비용·의사결정 수는 첫 화면에 한 번씩만 나온다. 온보딩 조건은 그대로다.
  - **카드 규격 적용**: `Box`로 숫자 카드를 직접 그리던 곳을 MetricCard로 바꾼다(components inventory의 목록: `IntentCostSlot`, `GovernanceSlots`, `TraceSummaryLine`, `TrendLine`, `NumberSlots` 일부). 이 파일들의 카드 그리기 부분과 그 기대값은 U18만 고친다. 같은 파일의 다른 부분(프로젝트 플러그인 칸 글자, 추적 상태 글자 등)은 그 단위가 고친다(`unit-of-work-dependency.md` "같은 파일을 고치는 곳").
- **경계**: 숫자의 뜻과 계산은 바꾸지 않는다(서버 변경 없음). `dashboard-card-*` 시험 id와 시연 선택자 `dashboard-card-orgs`는 새 위치에서 유지한다.
- **구현 메모·제약**:
  - 합격 기준: 1600×1000에서 스크롤 없이 지표 4장과 요약 줄이 보인다. 카드 한 장 높이는 규격 이하다. 900×900에서 지표가 넘치지 않는다(FR2.3·FR2.5). 이 확인은 끝-끝 시험으로 한다.
  - 지난 대시보드 시험이 확인하던 숫자는 접힌 영역의 시험으로 옮긴다(team.md).
  - 진입 묶음 여유(약 1.7KB)를 넘지 않게 한다(NFR10).

## U19 탐색 마스터-디테일·분할 패널 공유 (`u19-explorer-master-detail`, ui, Must, L)

- **설명**:
  - 계층 트리를 탐색 화면 본문 왼쪽으로 옮기고, 고른 대상의 요약을 분할 패널에 보인다.
  - 분할 패널은 시연 가이드와 함께 쓴다("마지막에 연 쪽").
  - 위 표시줄의 역할 고르기 상자를 없앤다.
  - (FR1, FR14, US1.1~US1.4·US14.1)
- **구성 요소**: AppShell(분할 패널), ExplorerMasterDetail(web-u1), DemoGuide(web-u7), VisualKit(카드 사용).
- **책임**:
  - **AppShell**:
    - 분할 패널 등록 여러 개(선택 필드 `id`·`useAvailable`)와 `open(owner?)`.
    - 지금 쓰는 등록, 전환 버튼, aria-live 알림.
    - 필드와 인자가 없으면 지금 동작과 같다.
  - **ExplorerMasterDetail**:
    - 본문 트리 페인(크기 조절), 상세 패널 내용(조직·프로젝트·팀·인텐트 요약, 전체 상세 링크).
    - 선택 없음과 없는 키.
    - 주소 선택 상태, 뒤로·앞으로 가기.
    - 키보드 트리와 패널 포커스 이동.
    - 프로젝트 요약의 플러그인 칸은 지금 프로젝트 상세 숫자 자리를 그대로 쓴다.
  - **DemoGuide**:
    - 가이드 등록에 `id`·`useAvailable`(시연 진행 중)을 둔다. 장면이 탐색 화면으로 오면 열기를 요청한다.
    - 장면 8개가 새 화면에서도 동작한다.
    - 역할 상자, `ROLE_HOMES` 이동, `atlas.role` 읽기를 없앤다.
- **경계**: web-u1과 web-u7은 서로를 가져오지 않는다. 앱 틀은 단위 이름을 모른다.
- **구현 메모·제약**:
  - 진입 묶음 여유가 작다(NFR10). 앱 틀 변경은 작게 두고, 탐색 상세 코드는 탐색 화면 묶음에 둔다.
  - 시연 선택자 `project-space-table`과 장면 1~8 끝-끝 시험을 새 화면에서 다시 확인한다.
  - 역할 상자를 고르던 지난 시험은 확인하던 내용이 남아 있으면 옮기고, 없어진 동작만 확인하던 단언은 "상자가 없음"과 "장면 동작"을 확인하는 단언으로 바꾼다(team.md, 단언 수 유지).
  - 프로젝트 요약의 플러그인 칸 내용은 U16이 바꾼다. U19는 자리만 쓰므로 U16에 의존하지 않는다.

## U20 추적 사슬 트리 (`u20-trace-chain`, service, Should, M)

- **설명**: `/trace` 목록에서 인텐트를 고르면 사슬 트리가 펼쳐지고, FR 게이지와 "아직 추적 전" 상태가 보인다(FR7, US7.1~US7.3).
- **구성 요소**: TraceIndex(U9 서버), TraceScreens(web-u9).
- **책임**:
  - **TraceIndex**: traceState("아직 추적 전")를 판정해 목록·상세 응답에 상태 값으로 더한다. 판정 조건은 FR7.3이다. 사슬 계산 규칙은 그대로다.
  - **TraceScreens**: 목록 줄을 고르면 아래에 TraceTree를 펼친다. FR 반원 게이지를 둔다. 아직 추적 전이면 게이지 자리에 문구만 보이고 끊김 수는 숨긴다. 추적 정보 없음과 완료 인텐트의 끊김은 그대로다.
- **경계**: 사슬 계산(`u9-traceability/chain/**`, 95% 기준)은 바꾸지 않는다. 지연 묶음을 유지한다.
- **구현 메모·제약**:
  - 상태 판정 함수는 순수 함수로 `src/server/u9-traceability/trace-state.ts`(새 파일, `chain/` 밖)에 두고 시험한다. 사슬 계산 경로 `chain/**`(소유자 `u9-traceability`)는 건드리지 않으므로 그 소유자 목록은 바뀌지 않는다. 새 파일을 95% 기준(소유자 `u20-trace-chain`)으로 넣을지는 U20 코드 생성에서 정한다.
  - 지난 추적 목록 시험의 확인 내용은 유지한다.

## U21 플러그인 확산·좁은 화면·콘솔 오류 (`u21-polish-spread`, service, Could, M)

- **설명**: 보고 화면에 조직별 플러그인 채택률을 보이고, 900px 화면의 위 표시줄·표·사이드바를 정리하고, 대시보드 첫 로드 콘솔 오류를 0건으로 만든다(FR10, FR11, FR12, US10.1·US11.1·US12.1).
- **구성 요소**: ReportsAnalytics(U8 서버), ReportsScreens(web-u8), AppShell(위 표시줄·사이드바), 화면 표들.
- **책임**:
  - **ReportsAnalytics**: (조직, 플러그인)마다 채택·판정 가능·확인 불가 수를 센다. U16의 프로젝트별 적용 요약 문을 쓴다. 새 경로를 둔다.
  - **ReportsScreens**: "규칙 확산" 옆 "플러그인 확산" 탭, 분모 0은 "—".
  - **AppShell·화면**:
    - 900px에서 "시연 시작" 한 줄, "마지막 읽음"을 설정 메뉴로 옮긴다.
    - 표는 잘리지 않고, 가로 스크롤은 표 안에서만 생긴다.
    - 사이드바는 접힌다.
  - **콘솔 오류**: 실제 빌드로 대시보드를 처음 열 때 콘솔 오류의 원인을 실제 브라우저에서 먼저 확인하고 고친다. 끝-끝 시험으로 0건을 확인한다.
- **경계**: U8은 U6의 문(index)만 가져온다(지금 경계).
- **구현 메모·제약**:
  - Could다. 일정이 모자라면 이 단위부터 뺀다(요구사항 1절).
  - 위 표시줄은 U19가 역할 상자를 없앤 뒤의 모양을, 900px 대시보드·콘솔 오류는 U18이 다시 배치한 대시보드를 기준으로 한다(U18·U19에 의존).
  - 확산 계산은 `src/server/u8-reports-analytics/` 안 새 파일(예: `plugin-spread.ts`, `calc/` 밖)에 둔다. `calc/**`(소유자 `u8-reports-analytics`)는 건드리지 않으므로 그 소유자 목록은 바뀌지 않는다. 새 파일을 95% 기준(소유자 `u21-polish-spread`)으로 넣을지는 U21 코드 생성에서 정한다.

## Assumptions & Open Questions

- [assumption] 이 인텐트는 새 코드 폴더를 만들지 않는다. 모든 변경이 기존 단위 폴더와 앱 틀 안에 들어가고, 시험 폴더만 단위 번호로 만든다(지난 인텐트 U10~U14와 같다).
- [assumption] U18이 MetricCard를 넓히는 일은 지금 props를 지키는 변경이다. U18은 다른 단위 화면의 카드 파일도 고치지만, 그 파일의 카드 그리기 부분과 기대값은 U18만 고치고 다른 단위는 건드리지 않는다. 그래서 U16·U17·U19·U20의 코드와 시험은 U18 없이도 통과한다(의존을 두지 않은 근거). 같은 파일이 겹치는 곳은 `unit-of-work-dependency.md`의 "같은 파일을 고치는 곳" 표에 있다.
- 공유 경로(`u6-governance/rules/**`, `timeline/gantt-rows.ts`)의 95% 기준 소유자 갱신은 각 단위의 코드 생성에서 team.md 규칙대로 정한다. 새 순수 함수 파일(U15 해석, U20 추적 상태, U21 확산)은 기존 95% 경로 밖에 두어 기존 소유자 목록을 바꾸지 않는다.
- 첫 검토(READY, Major 2·Minor 5) 반영: U21 → U18 의존 추가, 같은 파일을 고치는 곳과 부분별 소유(의존 문서), 샘플 데이터가 바뀔 때 기대값을 누가 고치는지, 새 파일의 경로·소유자, U18 크기 M → L, 스토리 수 정정. traceability.json은 줄마다 대상 단위 하나만 받으므로(단계 규칙) 대응표 그 줄의 첫 단위를 적었다. 여러 단위에 걸친 줄은 대응표와 "여러 단위에 걸친 스토리" 표가 원본이다.
