# 구성 요소 — 화면 재구성·플러그인 인텐트

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR14, NFR2·NFR5·NFR6·NFR7·NFR10·NFR11), `inception/user-stories/stories.md`(US1.1~US14.1), `inception/refined-mockups/`(승인: Q1~Q4 모두 A, 패널 공유·대시보드 배치·플러그인 탭·간트 묶음), `aidlc/spaces/default/codekb/aidlc-atlas/{architecture,component-inventory}.md`(모듈형 모놀리스, 기록 해석은 record-reader만, 서버 단위는 앞 번호의 문만 가져옴, 앱 틀 C13 등록·숫자 자리, 분할 패널은 첫 등록 하나만 그림), `inception/practices-discovery/team-practices.md`, 이 단계의 `domain-design-questions.md`(Q1~Q5 모두 A).
>
> 이 인텐트는 brownfield다. 새로 만드는 구성 요소는 **하나**(AidlcPluginCatalog)다. 나머지는 이번에 책임이 늘거나 바뀌는 기존 구성 요소이고, 그중 SnapshotStore·DirectoryQuery는 바뀌지 않는 기존 문인데 새 책임이 거쳐 간다. 바뀌지 않고 쓰이기만 하는 기존 구성 요소(RereadManager, AppSettings, HttpBoundary, CostLedger 등)는 넣지 않았다. 이름은 코드 폴더가 아니라 논리 이름이다. 작업 단위(폴더)는 Units Generation이 정한다.

## 구성 요소 목록 (원본)

```yaml
components:
  - name: RecordReader
    summary: AI-DLC 기록 형식을 해석하는 유일한 곳(C14). 플러그인 폴더, 합성 도장, 단계 그래프의 플러그인 노드를 읽는 일을 더한다.
    behaviour: >
      지금 규칙을 그대로 따른다. 읽기 전용 안전 fs를 쓰고 출처 루트 밖의 실제 경로는 거부한다. 크기 한도를 두고,
      바뀐 파일만 다시 읽는 커서를 쓰며, 읽기 문제는 ReadIssue로 보고한다.
      (1) 플러그인 폴더 출처: 바로 아래 1단계 하위 폴더 중 `.aidlc-plugin/plugin.json`이 있는 것만 읽는다. `dist/`와
      더 깊은 폴더는 읽지 않는다. 출처 루트 밖을 가리키는 심볼릭 링크는 읽지 않고 읽기 문제로 하나 센다(FR4.2).
      매니페스트에서 name, version, description, author.name, dependencies를 읽는다. aidlc.contributes는 키 8개
      (stages, overlays, agents, scopes, sensors, knowledge, tools, memory)가 있는지만 읽는다(FR4.3).
      `contributions/<phase>/<대상>.md`는 frontmatter의 `target:`만 읽는다(FR4.4).
      JSON 오류, 필수 필드 없음, 크기 한도 초과인 매니페스트는 그 플러그인만 빼고 읽기 문제로 하나 센다(FR4.6).
      (2) 하니스 폴더: 지금 읽는 `harness.json` `plugins` 옆에 두 가지를 더 읽는다.
      `tools/data/plugin-compose-*.json`에서는 name, version, sourceHash를 읽는다.
      `tools/data/stage-graph.json`에서는 `plugin` 필드를 가진 노드만 읽는다(slug, name, phase, lead_agent, produces,
      scopes, enabled, plugin).
      `harness.json`에 `plugins` 키가 없는 것과 빈 배열은 구별해 돌려준다(FR5.3 4번 줄).
      깨진 도장·그래프는 그 파일만 빼고 읽기 문제로 하나 센다(NFR6).
      값은 글자 그대로 돌려준다. 적용 상태·유형·버전 다름 같은 뜻은 판단하지 않는다. 그것은 PluginAdoption과
      AidlcPluginCatalog가 한다. 쓰기는 하지 않는다(NFR5).
    responsibilities:
      - 플러그인 폴더 해석(매니페스트, 기여 키, 오버레이 대상)
      - 하니스 폴더의 합성 도장과 단계 그래프 플러그인 노드 해석
      - 새 파일에도 경로 안전, 읽기 전용, 크기 한도 적용과 읽기 문제 보고
      - 지금 있는 인텐트 추적 읽기(readIntentTrace)는 그대로 둔다
    depends_on: []
    dependents:
      - component: SnapshotStore
        interaction: 다시 읽기 결과(워크스페이스 기록, 하니스 기록, 플러그인 폴더 기록)를 받아 스냅샷을 만든다
      - component: TraceIndex
        interaction: 인텐트 하나의 추적 기록 읽기(지금 그대로)
    external_dependencies:
      - name: 기록 출처 파일(demo/workspaces, 로컬 폴더, Git 복제본)
        kind: other
        purpose: 하니스 폴더의 plugin-compose-*.json, harness.json, stage-graph.json 읽기(읽기 전용)
      - name: 플러그인 폴더(로컬 폴더, 저장소 안 샘플 폴더)
        kind: other
        purpose: .aidlc-plugin/plugin.json과 contributions/*.md frontmatter 읽기(읽기 전용)
    entities:
      - name: PluginManifestRecord
        identifier: pluginDir
        attributes: [sourceId, pluginDir, folderName, name, version, description, authorName, dependencies, contributionKeys, overlayTargets]
      - name: PluginComposeStamp
        identifier: stampFile
        attributes: [harnessDir, stampFile, name, version, sourceHash]
      - name: PluginStageNode
        identifier: nodeKey  # workspaceId + harnessDir + slug
        attributes: [nodeKey, workspaceId, harnessDir, slug, name, phase, leadAgent, produces, scopes, enabled, plugin]
      - name: HarnessPluginSelection
        identifier: harnessDir
        attributes: [harnessDir, pluginsKeyPresent, plugins]
      - name: ReadIssue
        identifier: filePath
        attributes: [sourceId, filePath, line, reason]

  - name: SourceRegistry
    summary: 출처 등록과 출처 종류를 맡는다. 새 종류 "플러그인 폴더"를 더한다.
    behaviour: >
      등록할 수 있는 종류에 plugin-folder를 더한다(열거 값 추가, NFR7). 같은 종류를 여러 개 등록할 수 있다.
      경로 검사는 지난 로컬 출처와 같은 규칙(절대 경로, 실제 경로, 앱 데이터 폴더·저장소 안 금지 규칙 그대로)을 쓴다.
      `aidlc/spaces/` 필수 검사는 이 종류에는 하지 않는다(FR4.1).
      입력 오류는 지금 오류 모양으로 돌려준다: 빈 경로, 출처 루트 밖, 없는 폴더(시안 5절).
      플러그인 폴더 출처는 워크스페이스가 아니므로 프로젝트 키나 primary·standby 역할을 받지 않는다.
      데이터 모드별 활성 출처 규칙은 같다. 샘플 모드에서는 DemoSources가 준 샘플 플러그인 폴더가 들어간다.
      Git 호스팅 플러그인 폴더는 이번 범위가 아니다.
    responsibilities:
      - 출처 종류 plugin-folder의 등록 검사와 저장
      - 모드별 활성 출처 목록에 플러그인 폴더 포함
    depends_on:
      - component: DemoSources
        interaction: 샘플 모드의 고정 출처 목록(샘플 워크스페이스, 자기 저장소, 샘플 플러그인 폴더)을 받는다
        style: sync
    dependents:
      - component: SnapshotStore
        interaction: 다시 읽기 때 읽을 활성 출처(워크스페이스와 플러그인 폴더)를 받는다
      - component: SourceSettingsScreen
        interaction: 출처 목록·추가·삭제(HTTP /api/v1/sources)
    external_dependencies:
      - name: 앱 데이터 폴더 sources 구역
        kind: other
        purpose: 등록한 출처 저장(지금 그대로, 원자 쓰기)
    entities:
      - name: RegisteredSource
        identifier: sourceId
        attributes: [sourceId, kind, path, label, addedAt]

  - name: DemoSources
    summary: 샘플 모드의 고정 출처 목록을 낸다. 저장소 안 샘플 플러그인 폴더를 더한다.
    behaviour: >
      지금처럼 `demo/workspaces/*`를 이름순으로 내고, 자기 저장소(demo:self)도 낸다. 샘플 플러그인 폴더 하나(저장소 안
      고정 경로)를 kind plugin-folder로 더한다(FR13.4). 샘플 파일은 지어낸 값뿐이다(NFR4). 쓰기는 하지 않는다.
    responsibilities:
      - 샘플 플러그인 폴더 출처를 샘플 출처 목록에 자동으로 포함
    depends_on: []
    dependents:
      - component: SourceRegistry
        interaction: 샘플 모드 고정 출처 목록
    external_dependencies:
      - name: demo/ 샘플 데이터(합성 도장, harness.json, stage-graph.json, 플러그인 단계 감사 기록, 샘플 플러그인 폴더)
        kind: other
        purpose: FR13.1~FR13.3의 상태를 내는 지어낸 샘플 기록
    entities: []

  - name: SnapshotStore
    summary: 다시 읽기 결과를 깊게 얼린 스냅샷으로 만든다. 하니스의 플러그인 기록과 플러그인 폴더 기록을 함께 싣는다.
    behaviour: >
      모양만 넓힌다. 하니스 기록에 합성 도장, plugins 선택, 플러그인 노드를 싣고, 스냅샷에 플러그인 폴더 기록 목록을
      싣는다. 기존 필드는 그대로 둔다(NFR7). 플러그인 폴더 출처는 조직·프로젝트 계층에 들어가지 않는다.
      실제 모드의 primary 워크스페이스만 남기는 규칙은 지금 그대로다.
      교체는 지금처럼 RereadManager 한 곳에서만 일어난다.
    responsibilities:
      - 하니스 기록과 플러그인 폴더 기록을 스냅샷에 싣기
      - snapshotId를 각 단위 캐시 슬롯의 키로 내기(지금 그대로)
    depends_on:
      - component: RecordReader
        interaction: 읽기 결과
        style: sync
      - component: SourceRegistry
        interaction: 활성 출처, 프로젝트 키, 역할
        style: sync
    dependents:
      - component: DirectoryQuery
        interaction: 조직·프로젝트·팀·인텐트 기본 계층
      - component: AidlcPluginCatalog
        interaction: 플러그인 폴더 기록
      - component: PluginAdoption
        interaction: 프로젝트 하니스의 합성 도장, plugins 선택, 플러그인 노드
      - component: StageTimeline
        interaction: 인텐트가 속한 프로젝트 하니스의 플러그인 노드
      - component: TraceIndex
        interaction: 인텐트 기록 위치와 단계 진행 기록(지금 그대로)
    external_dependencies: []
    entities:
      - name: Snapshot
        identifier: snapshotId
        attributes: [snapshotId, dataMode, sources, workspaces, harnesses, pluginFolders, readIssues]
        references:
          - entity: PluginManifestRecord
            owned_by: RecordReader
            relationship: 스냅샷 하나는 읽은 플러그인 매니페스트 기록 여러 개를 싣는다

  - name: DirectoryQuery
    summary: U3의 C11 문. 조직·프로젝트·팀 키와 이름, 출처 종류를 다른 단위에 준다(지금 그대로).
    behaviour: >
      바뀌지 않는다. 이번 인텐트에서 PluginAdoption과 ReportsAnalytics가 조직별 프로젝트 목록을 얻는 문이고,
      탐색 화면과 대시보드는 지금의 계층·개수 API를 쓴다.
    responsibilities:
      - 조직·프로젝트·팀·인텐트 목록과 이름(C11)
      - 계층·대시보드 개수 API(지금 그대로)
    depends_on:
      - component: SnapshotStore
        interaction: 기본 계층
        style: sync
    dependents:
      - component: PluginAdoption
        interaction: 프로젝트·조직 키와 이름, 하니스 출처 종류
      - component: StageTimeline
        interaction: 인텐트의 프로젝트 키(지금 그대로)
      - component: TraceIndex
        interaction: 목록 줄의 조직·프로젝트·팀 이름(지금 그대로)
      - component: ReportsAnalytics
        interaction: 조직별 프로젝트 묶음
      - component: ExplorerMasterDetail
        interaction: 트리와 상세 요약 데이터(HTTP 계층·상세 API)
      - component: HierarchyScreens
        interaction: 대시보드 개수, 프로젝트·팀 상세(HTTP)
    external_dependencies: []
    entities: []

  - name: AidlcPluginCatalog
    summary: 플러그인 폴더 기록으로 AI-DLC 플러그인 카탈로그를 만든다(새 구성 요소, U6 안의 새 묶음).
    behaviour: >
      스냅샷마다 캐시 슬롯 하나(snapshotId 키)를 둔다. 모든 플러그인 폴더 출처의 매니페스트 기록을 합친다.
      정체성은 매니페스트 name이고, 폴더 이름이 다르면 함께 보인다(FR4.2).
      같은 이름이 두 폴더에 있으면 둘 다 싣는다. 저작 버전 비교에 어느 쪽을 쓸지는 Functional Design에서 정한다.
      기여 키로 유형을 가른다: stages → 단계 추가형, overlays만 → 오버레이형, 둘 다 → 둘 다, 그 밖의 키만 → 기타(FR5.4 1번).
      오버레이 대상 목록과 더하는 단계 이름을 싣는다. 손으로 등록하는 사내 도구 카탈로그(지금 U6 catalog 구역)와는
      섞지 않는다. 그 카탈로그는 지금 그대로 두고, 응답에서 따로 구분한다(FR4.5).
      쓰기 경로는 없다. 설치·합성·켜기 경로도 없다(FR5.6).
    responsibilities:
      - AI-DLC 플러그인 카탈로그 목록과 읽기 문제 수
      - 이름별 저작 버전과 유형(PluginAdoption에 제공)
      - 카탈로그 API(새 경로 또는 필드 추가, NFR7)
    depends_on:
      - component: SnapshotStore
        interaction: 플러그인 폴더 기록
        style: sync
    dependents:
      - component: PluginAdoption
        interaction: 이름별 저작 버전과 유형
      - component: GovernanceScreens
        interaction: AI-DLC 플러그인 탭 데이터(HTTP)
    external_dependencies: []
    entities:
      - name: AidlcPlugin
        identifier: pluginDir
        attributes: [name, folderName, pluginDir, sourceLabel, version, description, authorName, dependencies, contributionKeys, pluginType, addedStages, overlayTargets]
        references:
          - entity: PluginManifestRecord
            owned_by: RecordReader
            relationship: 카탈로그 항목 하나는 매니페스트 기록 하나에서 온다

  - name: PluginAdoption
    summary: U6 적용 판정. 판정 근거를 기기 설정에서 커밋된 기록(합성 도장·harness.json·stage-graph.json)으로 바꾼다.
    behaviour: >
      `/plugin-status` 경로와 응답 모양은 그대로 두고, 필드와 열거 값만 더한다(FR5.2, NFR7).
      프로젝트 × 플러그인 × 하니스 칸 하나에 두 축을 판정한다(FR5.3).
      적용 상태는 위에서부터 먼저 맞는 줄을 따른다: 확인 불가 → 미합성 → 칸 없음 → 켜짐(키 없음) → 켜짐(배열에 있음)
      → 합성됨·꺼짐. 켜짐·꺼짐의 원본은 `harness.json`이다. 그래프 노드 enabled와 어긋나면 harness.json을 따르고
      "기록이 서로 다름"을 읽기 문제로 하나 센다. 이 비교는 판정이므로 RecordReader가 아니라 여기서 한다.
      버전 표시: 저작 버전(AidlcPluginCatalog)이 있고 합성 버전과 다르면 "버전 다름"이다. 저작 버전이 없으면
      "저작 버전 모름"이다(FR5.5).
      유형은 카탈로그 → 그래프 노드 → 유형 모름 순서로 정한다(FR5.4).
      Claude Code가 아닌 하니스는 확인 불가다.
      옛 값 대응(FR5.7):
      - enabled → 켜짐.
      - not-applied → 합성됨·꺼짐/미합성. 둘을 가르는 새 값을 더한다.
      - unknown → 확인 불가.
      - not-offered → 그대로. 사내 도구 쪽만 쓴다.
      - installed-disabled → AI-DLC 칸에서는 내지 않는다(값 목록에는 남김). 사내 도구 칸은 지금 그대로다(C33).
      대표 클론 선택과 snapshotId 키 캐시는 지금 그대로다.
      프로젝트별 적용 요약을 문으로 내놓는다: 켜짐 이름·버전 목록, 꺼짐 수, 버전 다름, 확인 불가.
      쓰기, 설치, 합성, 활성화, aidlc 실행은 없다(FR5.6).
    responsibilities:
      - 칸별 적용 상태·버전 표시·유형 판정
      - /plugin-status 응답(같은 모양 + 필드·열거 값 추가)
      - 프로젝트별 적용 요약(FR9의 프로젝트 칸, FR10의 확산 계산에 제공)
    depends_on:
      - component: SnapshotStore
        interaction: 프로젝트 하니스의 합성 도장, plugins 선택, 플러그인 노드
        style: sync
      - component: DirectoryQuery
        interaction: 프로젝트·조직 키와 이름
        style: sync
      - component: AidlcPluginCatalog
        interaction: 이름별 저작 버전과 유형
        style: sync
    dependents:
      - component: ReportsAnalytics
        interaction: 프로젝트별 적용 요약(조직별 채택률 계산)
      - component: GovernanceScreens
        interaction: 적용 현황 탭, 프로젝트 칸 데이터(HTTP)
    external_dependencies: []
    entities:
      - name: PluginAdoptionCell
        identifier: cellKey
        attributes: [cellKey, projectKey, pluginName, catalogPluginDir, harness, adoptionState, composedVersion, authoredVersion, versionMark, pluginType, addedStages, reason, evidence]
        references:
          - entity: AidlcPlugin
            owned_by: AidlcPluginCatalog
            relationship: 칸 하나는 catalogPluginDir로 카탈로그 항목 하나를 가리킬 수 있다(폴더에 없으면 없음, 같은 이름이 여럿이면 Functional Design의 기준으로 하나를 고름)
          - entity: PluginComposeStamp
            owned_by: RecordReader
            relationship: 칸 하나는 그 하니스의 합성 도장 하나에서 판정된다(없으면 미합성 또는 칸 없음)
      - name: ProjectPluginSummary
        identifier: projectKey
        attributes: [projectKey, enabledPlugins, disabledCount, versionDiffers, unknownReason]

  - name: StageTimeline
    summary: U4 단계 실행과 간트 응답. 플러그인이 더한 단계를 슬러그로 귀속한다.
    behaviour: >
      간트 행은 지금처럼 상태 파일 체크리스트와 감사 기록의 단계 실행에서 온다.
      노드를 얻는 규칙(한 줄): 인텐트 기록이 들어 있는 바로 그 워크스페이스(클론)의 Claude Code 하니스(`.claude`)
      `tools/data/stage-graph.json` 노드만 쓴다. 다른 클론이나 다른 하니스의 그래프는 보지 않는다. 그 인텐트가 실제로
      돈 기록과 같은 곳의 그래프이기 때문이다. 이 규칙은 스냅샷의 인텐트 위치만으로 정해지므로 U6의 대표 클론 선택이
      필요 없다. U6의 적용 판정(프로젝트 단위, 대표 클론)과 클론이 다르면 표시가 다를 수 있으며, 이는 의도한 차이다
      (간트는 그 인텐트의 사실, 적용 현황은 프로젝트의 지금 상태).
      행의 슬러그가 그 노드 슬러그와 같으면 플러그인 귀속(플러그인 이름, 노드 enabled)을 붙인다(FR6.1). 번호로는 잇지
      않는다. 플러그인 이름과 슬러그 목록은 노드에서만 얻고 글자를 추측하지 않는다(FR6.2).
      노드에 없는 옛 슬러그는 귀속하지 않는다(FR6.3 네 번째 경우). 그래프를 읽지 못한 프로젝트는 모든 행을 귀속 없이 둔다
      (AC6.2.5, 읽기 문제는 RecordReader가 셈).
      플러그인 단계의 페이즈는 노드 phase로 정한다. 다섯 페이즈 밖의 "기타"에 두지 않는다(FR6.4).
      경과·대기 계산은 shared/time-rules 그대로다.
      U4는 U6를 가져오지 않는다. 플러그인 노드는 스냅샷에서 직접 받는다.
    responsibilities:
      - StageRun·간트 행의 플러그인 귀속 필드(필드 추가, NFR7)
      - 플러그인 단계의 페이즈 배치
    depends_on:
      - component: SnapshotStore
        interaction: 인텐트 프로젝트 하니스의 플러그인 노드, 체크리스트, 감사 기록 단계 실행
        style: sync
      - component: DirectoryQuery
        interaction: 인텐트의 프로젝트 키
        style: sync
    dependents:
      - component: IntentDetailScreens
        interaction: 간트·요약 데이터(HTTP)
      - component: ReportsAnalytics
        interaction: 단계 실행·의사결정(지금 그대로)
    external_dependencies: []
    entities:
      - name: StageRun
        identifier: stageRunId
        attributes: [stageRunId, intentKey, stage, unit, phase, startedAt, waitIntervals, completedAt, outcome, pluginAttribution]
        references:
          - entity: PluginStageNode
            owned_by: RecordReader
            relationship: 플러그인 단계 실행 하나는 같은 워크스페이스 .claude 그래프의 같은 슬러그 노드 하나에 귀속된다(없으면 일반 단계)

  - name: TraceIndex
    summary: U9 추적 사슬. "아직 추적 전" 상태를 더한다.
    behaviour: >
      사슬 계산 규칙은 그대로다. 인텐트가 완료가 아니고 어느 단위에도 code-generation 추적 파일이 없으면 traceState를
      "아직 추적 전"으로 둔다. 이때 끊김 수는 응답에 실어도 화면이 보이지 않게 상태로 구분한다(FR7.3).
      완료 인텐트의 끊김, 추적 파일이 아예 없는 "추적 정보 없음"은 지금 그대로다.
      목록·상세 응답에 상태 값을 더한다(열거 값 추가, NFR7). FR 게이지 값은 지금 응답에 이미 있다.
    responsibilities:
      - 추적 상태(아직 추적 전) 판정
      - 추적 목록·상세 응답(지금 모양 + 상태 값)
    depends_on:
      - component: RecordReader
        interaction: 인텐트 하나의 추적 기록 읽기
        style: sync
      - component: SnapshotStore
        interaction: 인텐트 상태와 단위 목록
        style: sync
      - component: DirectoryQuery
        interaction: 목록 줄 이름
        style: sync
    dependents:
      - component: TraceScreens
        interaction: 추적 목록·사슬·게이지(HTTP)
    external_dependencies: []
    entities:
      - name: TraceChain
        identifier: intentKey
        attributes: [intentKey, snapshotId, traceState, roots, gauges, statusCounts, readIssueCount]

  - name: ReportsAnalytics
    summary: U8 보고·분석. 조직별 플러그인 채택률(확산)을 더한다.
    behaviour: >
      PluginAdoption의 프로젝트별 적용 요약으로 (조직, 플러그인)마다 채택률을 계산한다(FR10.1).
      분자는 켜짐인 프로젝트 수다. 분모는 그 조직의 판정 가능한 프로젝트 수이고, 확인 불가는 빼서 따로 센다.
      분모가 0이면 값이 없다. 핵심 지표·규칙 확산·추이 계산은 그대로다.
    responsibilities:
      - 플러그인 확산 계산과 응답(새 경로, NFR7)
      - 대시보드 핵심 지표(지금 그대로)
    depends_on:
      - component: DirectoryQuery
        interaction: 조직별 프로젝트
        style: sync
      - component: StageTimeline
        interaction: 단계 실행·의사결정(지금 그대로)
        style: sync
      - component: PluginAdoption
        interaction: 프로젝트별 적용 요약
        style: sync
    dependents:
      - component: ReportsScreens
        interaction: 보고·핵심 지표 데이터(HTTP)
    external_dependencies: []
    entities:
      - name: PluginSpreadRow
        identifier: rowKey
        attributes: [rowKey, orgKey, pluginName, adopted, judgeable, unknownCount]
        references:
          - entity: ProjectPluginSummary
            owned_by: PluginAdoption
            relationship: 확산 줄 하나는 그 조직 프로젝트들의 적용 요약을 센다

  - name: AppShell
    summary: 앱 틀. 분할 패널 등록을 여러 개 받아 "마지막에 연 쪽" 규칙과 전환 버튼을 관리한다.
    behaviour: >
      C13 등록·숫자 자리·상단 표시줄 순서·라우터·문구·테마는 그대로다.
      분할 패널: 등록 여러 개를 받는다(이번에는 탐색 상세와 시연 가이드). 패널 상태는 하나다(열림, 크기, 위치를 함께 씀).
      여기에 "지금 쓰는 등록"을 더한다. 마지막에 열기를 요청한 등록이 패널을 쓴다. 다른 등록이 열 내용이 있으면 패널
      머리에 전환 버튼을 보인다.
      계약 변경(필드·인자 추가만):
      - 등록에 선택 필드 `id`와 `useAvailable` 훅을 더한다. 훅은 그 등록의 provider 안 상태로 "열 내용이 있음"을
        알린다(시연 진행 중, 대상 선택됨). 이 필드가 없는 등록은 늘 열 수 있는 것으로 본다(지금 동작).
      - `useSplitPanel().open()`에 선택 인자 owner id를 더한다. 인자가 없으면 첫 등록으로 본다(지금 동작).
        U7과 U1의 호출부는 자기 id를 넘기도록 바뀐다.
      바뀐 내용은 aria-live로 한 번 알린다. 앱 틀은 단위 이름을 모른다. 등록에는 머리 문구 키와 전환 버튼 문구 키만 있다.
      진입 묶음 여유가 작으므로(NFR10) 이 일은 작게 둔다.
      위 표시줄: 900px에서 시연 시작 버튼이 한 줄이고, "마지막 읽음"은 설정 메뉴로 옮긴다.
      사이드바는 좁은 화면에서 접힌다(FR11).
      대시보드 첫 로드 콘솔 오류 0건의 원인 수정 중 앱 틀 몫도 여기다(FR12).
    responsibilities:
      - 여러 분할 패널 등록의 소유 규칙과 전환 버튼
      - 위 표시줄·사이드바의 좁은 화면 동작
      - C13 등록·숫자 자리(지금 그대로)
    depends_on: []
    dependents:
      - component: VisualKit
        interaction: 문구·테마 문맥
      - component: ExplorerMasterDetail
        interaction: 라우트·분할 패널 등록
      - component: DemoGuide
        interaction: 분할 패널 등록·상단 표시줄 자리
      - component: HierarchyScreens
        interaction: 라우트·숫자 자리 정의
      - component: IntentDetailScreens
        interaction: 라우트·숫자 자리
      - component: GovernanceScreens
        interaction: 라우트·숫자 자리 채우기(프로젝트 칸)
      - component: SourceSettingsScreen
        interaction: 라우트·상단 설정 메뉴 자리
      - component: TraceScreens
        interaction: 라우트·숫자 자리
      - component: ReportsScreens
        interaction: 라우트·대시보드 핵심 지표 자리
    external_dependencies: []
    entities:
      - name: SplitPanelOwnerState
        identifier: shellId
        attributes: [shellId, open, size, position, activeOwner, availableOwners]

  - name: VisualKit
    summary: 공용 시각 부품. 숫자 카드 한 규격과 플러그인 단계 표시를 둔다.
    behaviour: >
      MetricCard를 한 규격으로 넓힌다(FR3): 라벨 → 큰 숫자(tabular-nums, 단위는 작게) → 보조. 큰 숫자 줄은 줄바꿈하지
      않는다. 넘치면 28 → 24 → 20px로 줄이고, 그래도 넘치면 보조를 다음 줄로 보낸다. 높이는 96~144px이고 내용을
      자르지 않는다. HeroMetricCard는 이 틀 위에 스파크라인을 더한다.
      의미 색에 플러그인 단계 색 하나를 더한다. 페이즈·한 줄 값·모델·에이전트·종류 색과 겹치지 않고, 라이트·다크
      모두 그래픽 대비 3:1 이상이어야 한다. 플러그인 단계 배지(⬢ + 글자)와 적용 상태 기호(●◐○?⚠ⓘ + 글자)도 둔다.
      색만으로 뜻을 전하지 않는다. 앱 틀의 messages·shell-context만 가져온다(지금 경계).
    responsibilities:
      - 숫자 카드 한 규격(MetricCard, HeroMetricCard)
      - 플러그인 단계 색·배지, 적용 상태 배지
    depends_on:
      - component: AppShell
        interaction: 문구·테마 문맥
        style: sync
    dependents:
      - component: ExplorerMasterDetail
        interaction: 상세 패널 숫자 카드
      - component: HierarchyScreens
        interaction: 대시보드·프로젝트 상세 카드
      - component: IntentDetailScreens
        interaction: 요약 카드, 간트 플러그인 배지
      - component: GovernanceScreens
        interaction: 적용 상태 배지
      - component: TraceScreens
        interaction: 게이지(지금 그대로)
      - component: ReportsScreens
        interaction: 핵심 지표·보고 카드
    external_dependencies:
      - name: Cloudscape 디자인 토큰·부품(설치본)
        kind: other
        purpose: 색 토큰과 Box·Skeleton 등(새 의존 없음, NFR10)
    entities: []

  - name: ExplorerMasterDetail
    summary: web-u1 탐색 화면. 본문 왼쪽 트리 페인과 분할 패널 상세로 바꾼다.
    behaviour: >
      계층 트리를 사이드바에서 본문 왼쪽 페인으로 옮긴다(FR1.1). 고른 대상의 요약을 분할 패널에 보인다(FR1.2).
      요약의 숫자는 지난 상세 화면 머리와 같은 값이다. 패널에는 전체 상세 링크를 둔다.
      선택은 주소 질의에 남고 뒤로 가기·앞으로 가기를 따른다(FR1.3). 없는 키는 오류 대신 "찾을 수 없는 대상"이다.
      키보드로 트리를 이동·펼치기·고르기 할 수 있고, 상세 패널로 포커스를 옮길 수 있다(FR1.5).
      프로젝트 요약의 플러그인 칸은 지금 프로젝트 상세의 숫자 자리 그대로다(GovernanceScreens가 채움).
      시연 장면의 선택자(`project-space-table` 등)는 새 위치에서도 찾을 수 있게 둔다(NFR7).
    responsibilities:
      - 탐색 트리 페인과 상세 패널 내용
      - 선택 주소 상태
    depends_on:
      - component: AppShell
        interaction: 라우트·분할 패널 등록
        style: sync
      - component: VisualKit
        interaction: 숫자 카드
        style: sync
      - component: DirectoryQuery
        interaction: 트리·상세 요약(HTTP)
        style: sync
    dependents: []
    external_dependencies: []
    entities:
      - name: ExplorerSelection
        identifier: urlQuery
        attributes: [urlQuery, orgKey, projectKey, spaceKey, intentKey]

  - name: DemoGuide
    summary: web-u7 시연 가이드. 공유 분할 패널 규칙을 따르고, 역할 고르기 상자를 없앤다.
    behaviour: >
      시연 가이드를 분할 패널 등록 하나로 둔다. 시연 장면이 탐색 화면으로 오면 열기를 요청해 앞으로 온다(시안 Q1 A).
      장면 8개는 새 화면에서도 모두 동작한다(NFR7). 장면 선택자가 바뀐 화면에 맞는지는 시험으로 확인한다.
      위 표시줄의 역할 고르기 상자와 ROLE_HOMES 이동을 없앤다. 저장된 `atlas.role`은 읽지 않는다(FR14).
    responsibilities:
      - 시연 가이드 패널 등록과 열기 요청
      - 역할 상자 제거
    depends_on:
      - component: AppShell
        interaction: 분할 패널 등록·상단 표시줄 자리
        style: sync
    dependents: []
    external_dependencies:
      - name: demo/demo-guide.json
        kind: other
        purpose: 시연 대표 대상(지금 그대로)
    entities: []

  - name: HierarchyScreens
    summary: web-u3 대시보드·프로젝트·팀 상세. 대시보드를 다시 배치한다.
    behaviour: >
      대시보드 순서는 핵심 지표 4장(U8 자리) → 수 요약 한 줄 → 조직 표·최근 결정 → 맨 아래 접힌 "자세한 숫자"다(시안 Q2 A).
      지난 개수 카드 6개와 비용 합계·의사결정 숫자 자리는 지우지 않고 접힌 영역으로 옮긴다. 숫자마다 해당 화면 링크를
      둔다(FR2.4). 비용·의사결정 수는 첫 화면에 한 번씩만 나온다(FR2.2).
      온보딩 안내 조건은 그대로다. 숫자 카드는 VisualKit 규격만 쓴다(FR3.3).
      `dashboard-card-*` 시험 id와 시연 선택자는 새 위치에서 유지한다.
    responsibilities:
      - 대시보드 배치와 접힌 자세한 숫자
      - 프로젝트·팀 상세 카드 규격
    depends_on:
      - component: AppShell
        interaction: 라우트·숫자 자리 정의
        style: sync
      - component: VisualKit
        interaction: 숫자 카드
        style: sync
      - component: DirectoryQuery
        interaction: 개수·상세(HTTP)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: IntentDetailScreens
    summary: web-u4 인텐트 상세. 요약 카드 규격, 간트 페이즈 묶음, 플러그인 단계 배지를 맡는다.
    behaviour: >
      간트 행을 페이즈로 묶는다. 페이즈 머리는 한 번만 나오고 접고 펼칠 수 있으며, 처음에는 모두 펼친다(FR8.1, 시안 Q4 A).
      행 높이는 한 줄이다(FR8.2). 막대·대기 빗금·표로 보기·키보드 동작은 그대로다.
      플러그인 귀속 필드가 있는 행에는 ⬢ 아이콘, 테두리, 배지 글자를 붙인다. 꺼진 플러그인은 "(지금 꺼짐)"을 붙인다(FR6.3).
      묶기는 지금의 gantt-rows 순수 함수에 더한다. 요약 탭 숫자는 VisualKit 카드로 그린다(FR3).
      U5·U6·U9 화면 파일은 가져오지 않는다(지금 경계).
    responsibilities:
      - 간트 페이즈 묶음과 플러그인 단계 표시
      - 요약 탭 숫자 카드
    depends_on:
      - component: AppShell
        interaction: 라우트·숫자 자리
        style: sync
      - component: VisualKit
        interaction: 카드·배지
        style: sync
      - component: StageTimeline
        interaction: 간트·요약(HTTP)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: GovernanceScreens
    summary: web-u6 플러그인 화면. 탭을 AI-DLC 플러그인·적용 현황·사내 도구·버전으로 바꾼다.
    behaviour: >
      탭은 넷이다(시안 Q3 A). AI-DLC 플러그인 탭은 카탈로그 카드(Cards)를 보인다. 적용 현황 탭은 프로젝트 × 플러그인
      칸을 보이고, 칸마다 두 축과 유형 덧붙임을 함께 보인다. 사내 도구 탭은 지난 카탈로그 탭을 이름만 바꾼 것이다.
      버전 탭은 지금 그대로다. 설치·합성·켜기 버튼은 없다(FR5.6).
      프로젝트 상세 숫자 자리의 플러그인 칸을 "적용 n개 · 이름 버전, … · 꺼짐 n개"로 채운다(FR9).
      주소의 탭 값은 유지하고, 옛 탭 값(catalog)은 새 탭으로 연결한다.
      시연 선택자 `u6-status-table`은 적용 현황 탭에 둔다.
    responsibilities:
      - 플러그인 화면 탭 넷과 카탈로그·적용 현황 표시
      - 프로젝트 상세 플러그인 칸 채우기
    depends_on:
      - component: AppShell
        interaction: 라우트·숫자 자리 채우기
        style: sync
      - component: VisualKit
        interaction: 상태 배지
        style: sync
      - component: AidlcPluginCatalog
        interaction: 카탈로그(HTTP)
        style: sync
      - component: PluginAdoption
        interaction: 적용 현황·프로젝트 요약(HTTP)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: SourceSettingsScreen
    summary: web-u2 설정 화면. 출처 추가 종류에 "플러그인 폴더"를 더한다.
    behaviour: >
      출처 추가 메뉴에 플러그인 폴더를 더한다. 경로 입력, 안내 글, 서버 검사 오류(빈 경로·루트 밖·없는 폴더)를
      FormField 오류로 보인다. 출처 목록에 종류를 글자로 보이고, 샘플 모드의 샘플 플러그인 폴더를 "플러그인 폴더 · 샘플"로
      보인다. 다시 읽기 흐름은 그대로다.
    responsibilities:
      - 플러그인 폴더 출처 추가 양식과 목록 표시
    depends_on:
      - component: AppShell
        interaction: 라우트·설정 메뉴 자리
        style: sync
      - component: SourceRegistry
        interaction: 출처 목록·추가·삭제(HTTP)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: TraceScreens
    summary: web-u9 추적 화면. /trace 목록에서 고른 인텐트의 사슬 트리를 펼치고, FR 게이지와 "아직 추적 전"을 보인다.
    behaviour: >
      /trace의 목록 표는 그대로 둔다. 줄을 고르면 아래에 지난 TraceTree로 사슬을 펼친다(FR7.1).
      FR에도 반원 게이지를 둔다(FR7.2). traceState가 "아직 추적 전"이면 게이지 자리에 문구만 보이고, 끊김 수는 보이지
      않는다(FR7.3). 추적 탭의 내용은 지금 그대로이고, 확인하던 시험 내용은 새 위치로 옮긴다. 지연 묶음을 유지한다.
    responsibilities:
      - /trace 사슬 트리와 게이지
      - 아직 추적 전 표시
    depends_on:
      - component: AppShell
        interaction: 라우트·숫자 자리
        style: sync
      - component: VisualKit
        interaction: 게이지
        style: sync
      - component: TraceIndex
        interaction: 추적 목록·사슬(HTTP)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: ReportsScreens
    summary: web-u8 보고 화면과 대시보드 핵심 지표 자리. 플러그인 확산 표를 더한다.
    behaviour: >
      보고의 "규칙 확산" 옆에 "플러그인 확산" 탭을 둔다. (조직, 플러그인)마다 한 줄에 채택과 확인 불가 수를 보인다.
      분모가 0이면 "—"다(FR10). 핵심 지표 카드 4장은 VisualKit 규격으로 그린다. 새 화면 코드는 지연 묶음에 둔다(NFR10).
    responsibilities:
      - 플러그인 확산 표
      - 핵심 지표 카드(카드 규격 적용)
    depends_on:
      - component: AppShell
        interaction: 라우트·핵심 지표 자리
        style: sync
      - component: VisualKit
        interaction: 카드
        style: sync
      - component: ReportsAnalytics
        interaction: 보고·확산·핵심 지표(HTTP)
        style: sync
    dependents: []
    external_dependencies: []
    entities: []
```

## 구성 요소 그림

```mermaid
flowchart LR
  DemoSources --> |샘플 출처| SourceRegistry
  RecordReader
  SnapshotStore --> |읽기 결과| RecordReader
  SnapshotStore --> |활성 출처| SourceRegistry
  DirectoryQuery --> |기본 계층| SnapshotStore
  AidlcPluginCatalog --> |플러그인 폴더 기록| SnapshotStore
  PluginAdoption --> |하니스 기록| SnapshotStore
  PluginAdoption --> |프로젝트·조직| DirectoryQuery
  PluginAdoption --> |저작 버전·유형| AidlcPluginCatalog
  StageTimeline --> |플러그인 노드| SnapshotStore
  StageTimeline --> |프로젝트 키| DirectoryQuery
  TraceIndex --> |추적 기록| RecordReader
  TraceIndex --> |인텐트 상태| SnapshotStore
  TraceIndex --> |이름| DirectoryQuery
  ReportsAnalytics --> |조직별 프로젝트| DirectoryQuery
  ReportsAnalytics --> |단계 실행| StageTimeline
  ReportsAnalytics --> |적용 요약| PluginAdoption
  VisualKit --> |문구·테마| AppShell
  ExplorerMasterDetail --> |패널 등록| AppShell
  ExplorerMasterDetail --> |카드| VisualKit
  ExplorerMasterDetail --> |HTTP| DirectoryQuery
  DemoGuide --> |패널 등록| AppShell
  HierarchyScreens --> |자리 정의| AppShell
  HierarchyScreens --> |카드| VisualKit
  HierarchyScreens --> |HTTP| DirectoryQuery
  IntentDetailScreens --> |자리| AppShell
  IntentDetailScreens --> |카드·배지| VisualKit
  IntentDetailScreens --> |HTTP| StageTimeline
  GovernanceScreens --> |자리 채우기| AppShell
  GovernanceScreens --> |배지| VisualKit
  GovernanceScreens --> |HTTP| AidlcPluginCatalog
  GovernanceScreens --> |HTTP| PluginAdoption
  SourceSettingsScreen --> |설정 자리| AppShell
  SourceSettingsScreen --> |HTTP| SourceRegistry
  TraceScreens --> |자리| AppShell
  TraceScreens --> |게이지| VisualKit
  TraceScreens --> |HTTP| TraceIndex
  ReportsScreens --> |지표 자리| AppShell
  ReportsScreens --> |카드| VisualKit
  ReportsScreens --> |HTTP| ReportsAnalytics
```

글 설명: 화살표는 "부른다"는 뜻이다. 서버 쪽 흐름은 이렇다.
1. 다시 읽기 때 SourceRegistry가 활성 출처를 준다. 여기에 DemoSources의 샘플 플러그인 폴더가 포함된다.
2. RecordReader가 워크스페이스·하니스·플러그인 폴더를 해석하고, SnapshotStore가 그 결과로 스냅샷을 만든다.
3. 스냅샷 위에서 계산한다:
   - AidlcPluginCatalog: 카탈로그
   - PluginAdoption: 적용 판정
   - StageTimeline: 간트의 플러그인 귀속
   - TraceIndex: 추적 상태
   - ReportsAnalytics: 플러그인 확산(PluginAdoption의 요약을 씀)

화면 쪽에서는 각 화면 구성 요소가 앱 틀에 등록하고, VisualKit 카드를 쓰고, HTTP로 서버 구성 요소를 부른다. 분할 패널을 함께 쓰는 규칙은 AppShell 한 곳에 있어서, ExplorerMasterDetail과 DemoGuide는 서로를 모른다. 서버의 앞 번호 규칙도 지킨다: U4(StageTimeline)는 U6를 부르지 않고, U8(ReportsAnalytics)은 앞 번호인 U6(PluginAdoption)를 부른다.

## 구성 요소 요약

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| RecordReader | 기록 해석의 유일한 곳, 플러그인 폴더·합성 도장·그래프 노드 해석 추가 | — | SnapshotStore, TraceIndex | PluginManifestRecord, PluginComposeStamp, PluginStageNode, HarnessPluginSelection, ReadIssue |
| SourceRegistry | 출처 종류 plugin-folder 추가와 검사 | DemoSources | SnapshotStore, SourceSettingsScreen | RegisteredSource |
| DemoSources | 샘플 플러그인 폴더 자동 출처 | — | SourceRegistry | — |
| SnapshotStore | 스냅샷에 하니스 플러그인 기록·플러그인 폴더 싣기 | RecordReader, SourceRegistry | DirectoryQuery, AidlcPluginCatalog, PluginAdoption, StageTimeline, TraceIndex | Snapshot |
| DirectoryQuery | C11 계층 문(변경 없음) | SnapshotStore | PluginAdoption, StageTimeline, TraceIndex, ReportsAnalytics, ExplorerMasterDetail, HierarchyScreens | — |
| AidlcPluginCatalog | AI-DLC 플러그인 카탈로그(새) | SnapshotStore | PluginAdoption, GovernanceScreens | AidlcPlugin |
| PluginAdoption | 커밋 기록 기반 적용 판정, 프로젝트 요약 | SnapshotStore, DirectoryQuery, AidlcPluginCatalog | ReportsAnalytics, GovernanceScreens | PluginAdoptionCell, ProjectPluginSummary |
| StageTimeline | 간트 행의 플러그인 귀속 | SnapshotStore, DirectoryQuery | IntentDetailScreens, ReportsAnalytics | StageRun |
| TraceIndex | 아직 추적 전 상태 | RecordReader, SnapshotStore, DirectoryQuery | TraceScreens | TraceChain |
| ReportsAnalytics | 조직별 플러그인 확산 | DirectoryQuery, StageTimeline, PluginAdoption | ReportsScreens | PluginSpreadRow |
| AppShell | 분할 패널 공유 규칙, 좁은 화면 위 표시줄 | — | VisualKit, ExplorerMasterDetail, DemoGuide, HierarchyScreens, IntentDetailScreens, GovernanceScreens, SourceSettingsScreen, TraceScreens, ReportsScreens | SplitPanelOwnerState |
| VisualKit | 숫자 카드 한 규격, 플러그인 배지·색 | AppShell | ExplorerMasterDetail, HierarchyScreens, IntentDetailScreens, GovernanceScreens, TraceScreens, ReportsScreens | — |
| ExplorerMasterDetail | 트리 페인 + 상세 패널 | AppShell, VisualKit, DirectoryQuery | — | ExplorerSelection |
| DemoGuide | 공유 패널 사용, 역할 상자 제거 | AppShell | — | — |
| HierarchyScreens | 대시보드 재배치, 상세 카드 규격 | AppShell, VisualKit, DirectoryQuery | — | — |
| IntentDetailScreens | 간트 묶음·플러그인 배지, 요약 카드 | AppShell, VisualKit, StageTimeline | — | — |
| GovernanceScreens | 플러그인 탭 넷, 프로젝트 플러그인 칸 | AppShell, VisualKit, AidlcPluginCatalog, PluginAdoption | — | — |
| SourceSettingsScreen | 플러그인 폴더 출처 추가 | AppShell, SourceRegistry | — | — |
| TraceScreens | /trace 사슬 트리, FR 게이지 | AppShell, VisualKit, TraceIndex | — | — |
| ReportsScreens | 플러그인 확산 표, 핵심 지표 카드 | AppShell, VisualKit, ReportsAnalytics | — | — |

## 엔터티 소유

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| PluginManifestRecord | RecordReader | pluginDir | sourceId, pluginDir, folderName, name, version, description, authorName, dependencies, contributionKeys, overlayTargets | — |
| PluginComposeStamp | RecordReader | stampFile | harnessDir, stampFile, name, version, sourceHash | — |
| PluginStageNode | RecordReader | nodeKey(workspaceId + harnessDir + slug) | nodeKey, workspaceId, harnessDir, slug, name, phase, leadAgent, produces, scopes, enabled, plugin | — |
| HarnessPluginSelection | RecordReader | harnessDir | harnessDir, pluginsKeyPresent, plugins | — |
| ReadIssue | RecordReader | filePath | sourceId, filePath, line, reason | — |
| RegisteredSource | SourceRegistry | sourceId | sourceId, kind, path, label, addedAt | — |
| Snapshot | SnapshotStore | snapshotId | snapshotId, dataMode, sources, workspaces, harnesses, pluginFolders, readIssues | PluginManifestRecord(RecordReader) |
| AidlcPlugin | AidlcPluginCatalog | pluginDir | name, folderName, pluginDir, sourceLabel, version, description, authorName, dependencies, contributionKeys, pluginType, addedStages, overlayTargets | PluginManifestRecord(RecordReader) |
| PluginAdoptionCell | PluginAdoption | cellKey | cellKey, projectKey, pluginName, catalogPluginDir, harness, adoptionState, composedVersion, authoredVersion, versionMark, pluginType, addedStages, reason, evidence | AidlcPlugin(AidlcPluginCatalog), PluginComposeStamp(RecordReader) |
| ProjectPluginSummary | PluginAdoption | projectKey | projectKey, enabledPlugins, disabledCount, versionDiffers, unknownReason | — |
| StageRun | StageTimeline | stageRunId | stageRunId, intentKey, stage, unit, phase, startedAt, waitIntervals, completedAt, outcome, pluginAttribution | PluginStageNode(RecordReader) |
| TraceChain | TraceIndex | intentKey | intentKey, snapshotId, traceState, roots, gauges, statusCounts, readIssueCount | — |
| PluginSpreadRow | ReportsAnalytics | rowKey | rowKey, orgKey, pluginName, adopted, judgeable, unknownCount | ProjectPluginSummary(PluginAdoption) |
| SplitPanelOwnerState | AppShell | shellId | shellId, open, size, position, activeOwner, availableOwners | — |
| ExplorerSelection | ExplorerMasterDetail | urlQuery | urlQuery, orgKey, projectKey, spaceKey, intentKey | — |

## 외부 의존

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| RecordReader | 기록 출처 파일 | other | 하니스 폴더의 합성 도장·harness.json·stage-graph.json 읽기(읽기 전용) |
| RecordReader | 플러그인 폴더 | other | plugin.json, contributions/*.md frontmatter 읽기(읽기 전용) |
| SourceRegistry | 앱 데이터 폴더 sources 구역 | other | 등록 출처 저장(지금 그대로) |
| DemoSources | demo/ 샘플 데이터 | other | 플러그인 상태를 내는 지어낸 샘플 기록과 샘플 플러그인 폴더 |
| VisualKit | Cloudscape 토큰·부품 | other | 색 토큰, Box·Skeleton(새 의존 없음) |
| DemoGuide | demo/demo-guide.json | other | 시연 대표 대상(지금 그대로) |

## 근거

| Component | 따로 두는 이유 |
|---|---|
| RecordReader | 기록 형식 해석을 한 곳에 모으는 규칙(C14, NFR11)이 있다. 새 파일 세 종류와 플러그인 폴더도 여기서만 해석한다 |
| SourceRegistry | 출처 종류와 등록 검사는 출처 데이터를 소유한 곳이 맡는다(Q2 A) |
| DemoSources | 샘플 출처 목록의 원천이 이미 따로 있다(server-u1). 자동 포함 규칙만 더한다 |
| SnapshotStore | 스냅샷 모양을 소유한다. 플러그인 폴더도 같은 다시 읽기 흐름에 넣는다(Q2 A) |
| DirectoryQuery | 바뀌지 않는 문이다. 새 책임이 거쳐 가므로 목록에 넣었다 |
| AidlcPluginCatalog | 데이터 원천(플러그인 폴더)과 바뀌는 속도가 사내 도구 카탈로그(손으로 적는 앱 데이터)와 다르다. 그래서 같은 U6 안에서도 따로 둔다(Q1 A) |
| PluginAdoption | 판정 규칙(두 축 표)을 소유한다. /plugin-status 모양을 지키려고 U6에 남긴다(Q1 A) |
| StageTimeline | 간트 행의 원천이 U4다. 슬러그 귀속은 스냅샷의 노드만으로 할 수 있어 U6에 의존하지 않는다(Q3 A) |
| TraceIndex | 사슬 상태 판정은 사슬을 소유한 곳이 한다 |
| ReportsAnalytics | 조직별 집계는 보고가 소유한다. U8은 이미 U6를 가져온다(Q5 A) |
| AppShell | 분할 패널은 앱 틀 자원이다. 여러 등록의 소유 규칙은 한 곳에 있어야 단위들이 서로를 모른다(Q4 A) |
| VisualKit | 카드 규격과 의미 색은 공용 부품 한 곳에 둔다(NFR11) |
| 화면 구성 요소 8개 | 각자 지금 그 화면을 가진 단위의 등록·경계를 그대로 따른다(ESLint 화면 경계) |

### 고른 분해와 버린 대안

- **플러그인 판정 위치(Q1)**
  - 고른 것: A. U6를 넓힌다.
  - 버린 것: B. 새 "플러그인 색인"을 만든다. `/plugin-status` 경로와 응답 모양을 옮겨야 해서 FR5.2·NFR7과 부딪친다. 서버 단위 번호(U9 뒤)를 새로 넣는 비용도 크다.
- **플러그인 폴더 읽는 시점(Q2)**
  - 고른 것: A. 다시 읽기 때 읽는다.
  - 버린 것: B. 화면을 열 때 읽는다. 적용 판정(PluginAdoption)도 저작 버전이 필요해서, 요청 때 읽으면 두 곳이 같은 폴더를 따로 읽게 된다. 읽기 문제 집계와 `[다시 읽기]` 흐름도 갈라진다.
- **간트 귀속 위치(Q3)**
  - 고른 것: A. U4가 판정한다.
  - 버린 것: B. U6 숫자 자리로 채운다. 간트 행 계산(순수 함수)과 배지가 두 단위로 나뉘고, 표로 보기·키보드 이동이 자리 내용을 모른다.
- **분할 패널 공유(Q4)**
  - 고른 것: A. 앱 틀이 관리한다.
  - 버린 것: B. web-u7 안에서 처리한다. web-u7이 web-u1 부품을 가져와야 해서 화면 경계(앞 단위는 뒤 단위를 모름)를 거꾸로 만든다.
- **확산·프로젝트 칸(Q5)**
  - 고른 것: A. U6 문을 두고 U8이 계산한다.
  - 버린 것: B. U6가 보고 표까지 낸다. 보고의 기간·조직 묶음 규칙이 U6에 복제된다.

## Assumptions & Open Questions

- [assumption] `/plugin-status`의 열(entries)은 AI-DLC 플러그인(카탈로그 이름 ∪ 합성 도장 이름)과 사내 도구 항목을 함께 담고, 항목마다 종류 필드를 더한다(필드 추가). 사내 도구 칸의 판정은 지금 근거를 그대로 쓴다(`installed-disabled` 포함). Contract Design에서 두 종류를 선택 쿼리 `kind=aidlc`로 나누기로 정해, 이 가정의 "함께 담음"은 C33으로 대신한다. 정확한 응답 필드와 새 열거 값 이름은 Contract Design·Functional Design에서 정한다.
- **Contract Design에서 반드시 확인할 것**(검토 지적):
  - 지금 `entries`는 `pluginIds`를 가진 사내 도구 항목이다. AI-DLC 플러그인 열을 섞어도 기존 필수 필드 시험이 통과하는지 확인한다.
  - 닫힌 열거 `PluginState`에 값을 더하면 `PLUGIN_STATES`, `PLUGIN_STATE_INDEX`, `STATE_CODES`와 화면의 값 처리 전부가 바뀐다. 영향 범위를 목록으로 적는다.
  - 열거 값 추가 대신 새 필드(예: 칸 줄의 적용 상태 코드)로 할지도 비교한다.
- 첫 검토(READY, Major 1·Minor 4) 반영:
  - 간트 노드를 얻는 규칙(인텐트 워크스페이스의 `.claude` 그래프만)을 StageTimeline에 적었다.
  - 분할 패널 계약 변경(선택 필드 `id`·`useAvailable`, `open(owner?)`)을 AppShell에 적었다.
  - PluginAdoptionCell에 `catalogPluginDir`를 넣었다.
  - PluginStageNode 식별자를 `nodeKey`(워크스페이스 + 하니스 + 슬러그)로 바꿨다.
  - `/plugin-status` 모양을 Contract Design에서 확인할 항목으로 적었다.
- [assumption] 플러그인 폴더 출처는 로컬 폴더만이다. Git 호스팅 플러그인 폴더는 범위 밖이다.
- [assumption] 대시보드 첫 로드 콘솔 오류(FR12)의 원인은 아직 모른다. 앱 틀 몫으로 두되, 코드 생성 때 실제 브라우저에서 원인을 확인하고 해당 구성 요소에서 고친다.
- 열린 질문은 Functional Design으로 넘긴다(requirements.md 7절 그대로): 같은 이름 플러그인의 저작 버전 기준, `source-changed` 판정 여부, 오버레이 문구, 트리 → 상세 포커스 키.
