# 구성 요소 목록 — AIDLC Atlas

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR16, NFR1~NFR11), `inception/user-stories/stories.md`(US1.1~US5.9, 공통 규칙), `inception/practices-discovery/team-practices.md`, `inception/refined-mockups/mockups.md`(C18 그래프, C19 버전 표시), 이 단계의 `domain-design-questions.md`(Q1~Q5). 결정 기록은 `decisions.md`.
>
> 배포 형태(한 프로그램인지 여러 개인지)와 기술 스택은 Units Generation 이후에 정한다. 데이터 저장소·파일 시스템·Git은 구성 요소가 아니라 외부 의존이다.

## Part A — 구성 요소 목록 (기준 데이터)

```yaml
components:
  - name: AppSettings
    summary: 앱 전용 데이터 폴더(저장소 밖)에 설정과 관리 정보를 안전하게 저장한다
    behaviour: >
      저장 위치는 항상 저장소 밖의 앱 전용 데이터 폴더다(NFR3, NFR4). 쓰기는 임시 파일에 쓴 뒤 바꿔 끼워
      도중에 꺼져도 이전 내용이 남는다. 접근 토큰 값은 저장하지 않고 환경 설정 변수 이름만 저장한다(NFR2).
      다른 구성 요소의 관리 정보를 대신 저장해 주는 저장 창구이며, 그 정보의 뜻은 각 소유 구성 요소가 정한다.
    responsibilities:
      - 언어, 테마, 데이터 모드, 자동 읽기 주기 같은 표시 설정 보관
      - 다른 구성 요소의 관리 정보(출처, 매핑표, 조직 지정, 카탈로그) 저장·불러오기 창구
    depends_on: []
    dependents:
      - component: SourceRegistry
        interaction: 등록한 출처 목록 저장
      - component: OrgDirectory
        interaction: 관리자 조직 지정 저장
      - component: PeopleResolver
        interaction: 사람 매핑표 저장
      - component: GovernanceCatalog
        interaction: 사내 도구·플러그인 카탈로그 저장
      - component: WebUI
        interaction: 언어·테마·데이터 모드·주기 읽기·바꾸기
    external_dependencies:
      - name: 로컬 파일 시스템 (앱 전용 데이터 폴더)
        kind: other
        purpose: 설정과 관리 정보 파일 보관
    entities:
      - name: Preference
        identifier: key
        attributes: [key, value, updatedAt]

  - name: DemoDataset
    summary: 실제 AI-DLC 2.x 기록과 같은 형식의 데모 기록 묶음을 제공한다
    behaviour: >
      데모 기록은 저장소 안에 들어가는 유일한 기록 데이터이며 실제 사내 이름·이메일·주소를 담지 않는다(NFR4).
      조직 3개 이상, 프로젝트 5개 이상, 하니스 2종 이상, 미분류 프로젝트, 미확인 참여자, 봇 커밋, 변경 요청·리뷰 지적을
      포함해 세 시연 이야기를 모두 보여줄 수 있어야 한다(US1.4). 수집 기능의 테스트 데이터로도 쓰인다.
    responsibilities:
      - 데모 기록 묶음의 위치와 목록 제공
      - 시연 장면이 가리킬 대표 대상(대표 프로젝트, 대표 인텐트) 정보 제공
    depends_on: []
    dependents:
      - component: SourceRegistry
        interaction: 데이터 모드가 "데모"일 때 읽을 출처 목록 받기
      - component: DemoGuide
        interaction: 장면이 가리킬 대표 대상 받기
    external_dependencies:
      - name: 저장소 안 데모 기록 파일
        kind: other
        purpose: 데모용 aidlc/ 기록 묶음
    entities:
      - name: DemoWorkspace
        identifier: workspaceId
        attributes: [workspaceId, location, description, featuredIntentId]

  - name: SourceRegistry
    summary: 데이터 출처를 등록·관리하고 같은 프로젝트를 하나로 묶는다
    behaviour: >
      로컬 폴더와 Git 호스팅 저장소를 출처로 등록한다(FR1.1, FR1.2). 원격 주소는 정규화한다: 호스트 소문자,
      ssh와 https 형식 통일, 끝의 ".git"과 "/" 제거. 원격이 여럿이면 origin을 쓰고, 없으면 실제 경로(심볼릭 링크 해석)를
      키로 쓴다. repos.json 묶음은 묶음 루트(aidlc/ 폴더가 있는 곳)의 키를 쓴다. 키가 같으면 같은 프로젝트로 합친다(US1.6).
      Git 호스팅 저장소는 앱 전용 데이터 폴더에 전체 이력으로 내려받고 갱신하며, 응답이 30초 안에 없으면 실패로 처리한다(US1.2).
      토큰은 환경 설정 변수에서 읽고 화면·로그에 남기지 않는다. 데이터 모드가 "데모"면 DemoDataset의 출처만 내보낸다.
    responsibilities:
      - 출처 등록·제거·상태(정상, 읽지 못함 이유) 관리
      - 원격 주소 정규화와 프로젝트 키 계산
      - Git 호스팅 저장소 내려받기·갱신
      - 데이터 모드에 맞는 활성 출처 목록 제공
    depends_on:
      - component: AppSettings
        interaction: 출처 목록 저장·불러오기, 데이터 모드 읽기
        style: sync
      - component: DemoDataset
        interaction: 데모 모드의 출처 목록 받기
        style: sync
    dependents:
      - component: RecordReader
        interaction: 읽을 활성 출처와 프로젝트 키 받기
      - component: WebUI
        interaction: 설정 화면의 출처 추가·제거·상태 표시
    external_dependencies:
      - name: Git 호스팅 서비스
        kind: third-party-api
        purpose: 저장소 내려받기·갱신(선택 기능)
      - name: 로컬 파일 시스템
        kind: other
        purpose: 등록한 로컬 폴더 확인
    entities:
      - name: DataSource
        identifier: sourceId
        attributes: [sourceId, kind, location, projectKey, status, lastReadAt, failureReason]

  - name: RecordReader
    summary: 출처의 AI-DLC 2.x 기록을 읽어 해석하고, 바뀐 파일만 다시 읽는다
    behaviour: >
      상태 파일, 감사 기록, 인텐트 목록, 리뷰 기록, 규칙 파일, 문서 지식 카탈로그, 버전 표식 파일
      (<하니스 폴더>/tools/data/aidlc-stamp.json), 프로젝트 플러그인 설정, 그리고 감사 기록 파일·버전 표식 파일의 Git 이력을 읽는다.
      기록 파일은 읽기만 한다(FR1.7, NFR5). 다시 읽기는 파일별 표식(크기·수정 시각·내용 요약)을 비교해 바뀐 파일만 다시 읽는다(Q5).
      감사 기록은 뒤에 이어 쓰이므로 지난번에 읽은 위치부터 이어 읽는다. 깨진 줄은 건너뛰고 "읽지 못한 기록"으로 세며,
      끝이 잘린 마지막 줄은 세지 않고 다음 읽기에서 다시 처리한다. 다시 읽기가 진행 중이면 새 요청은 건너뛴다(US1.3).
      2.x가 아닌 형식은 "읽지 못한 기록"으로 표시한다(FR1.4).
    responsibilities:
      - 기록 파일 해석과 읽은 결과(원시 기록) 제공
      - 파일별 변경 표식과 이어 읽기 위치 관리
      - 읽지 못한 기록과 출처별 실패 이유 집계
      - 자동 주기·버튼·시작 시 다시 읽기 실행과 겹침 방지
    depends_on:
      - component: SourceRegistry
        interaction: 읽을 활성 출처와 프로젝트 키 받기
        style: sync
    dependents:
      - component: OrgDirectory
        interaction: 프로젝트·스페이스·인텐트 원시 기록 받기
      - component: PeopleResolver
        interaction: 클론 ID와 감사 기록 파일의 Git 작성자 이력 받기
      - component: DecisionTimeline
        interaction: 단계·질문·답변·승인·리뷰 이벤트 받기
      - component: CostLedger
        interaction: 단계 완료 기록의 토큰·비용 받기
      - component: GovernanceCatalog
        interaction: 플러그인 설정, 버전 표식과 그 이력, 문서 지식 카탈로그 받기
      - component: WebUI
        interaction: 다시 읽기 실행, 마지막 읽기 시각·읽지 못한 기록 표시
    external_dependencies:
      - name: 로컬 파일 시스템
        kind: other
        purpose: aidlc/ 기록 파일 읽기
      - name: Git (로컬 저장소 이력)
        kind: other
        purpose: 감사 기록 파일의 최초 작성자, 버전 표식 파일의 과거 값
    entities:
      - name: FileCursor
        identifier: filePath
        attributes: [filePath, sourceId, size, modifiedAt, contentDigest, readOffset]
      - name: ReadIssue
        identifier: issueId
        attributes: [issueId, sourceId, filePath, line, reason]
        references:
          - entity: DataSource
            owned_by: SourceRegistry
            relationship: 각 읽기 문제는 한 출처에서 생긴다

  - name: OrgDirectory
    summary: 조직 → 프로젝트 → 스페이스(팀) → 인텐트 계층과 조직 매핑을 관리한다
    behaviour: >
      프로젝트는 AI-DLC 워크스페이스 하나이며 SourceRegistry의 프로젝트 키로 식별한다(FR2.1). 조직은 호스트까지 포함한
      Git 조직/그룹으로 자동 매핑한다(FR2.2). 저장소들이 서로 다른 Git 조직에 있거나 원격이 없으면 "미분류"다(FR2.3).
      관리자 지정이 자동 매핑보다 우선하고, 지정은 프로젝트 키로 저장되어 폴더를 옮겨도 유지된다(FR2.4, US1.6).
      미분류를 포함한 합계는 전체와 같아야 한다(FR2.5). 다른 프로젝트의 같은 이름 스페이스는 다른 팀이다(FR2.6).
    responsibilities:
      - 조직·프로젝트·스페이스·인텐트 목록과 상위·하위 관계
      - 조직 자동 매핑, 미분류 판정, 관리자 지정 반영
      - 인텐트 상태·플랜·현재 단계·시작일 요약
    depends_on:
      - component: RecordReader
        interaction: 워크스페이스·스페이스·인텐트 원시 기록 받기
        style: sync
      - component: AppSettings
        interaction: 관리자 조직 지정 저장·불러오기
        style: sync
    dependents:
      - component: DecisionTimeline
        interaction: 이벤트를 인텐트에 붙이기
      - component: CostLedger
        interaction: 비용을 팀·프로젝트·조직으로 합산
      - component: GovernanceCatalog
        interaction: 프로젝트별 플러그인·버전·문서 붙이기
      - component: ReportExporter
        interaction: 기간 요약의 계층별 수치
      - component: WebUI
        interaction: 대시보드, 탐색기, 프로젝트·팀·인텐트 목록과 상세
    entities:
      - name: Organization
        identifier: orgKey
        attributes: [orgKey, host, name, isUnassigned]
      - name: Project
        identifier: projectKey
        attributes: [projectKey, name, repositories, orgKey, orgSource, harnesses]
        references:
          - entity: Organization
            owned_by: OrgDirectory
            relationship: 각 프로젝트는 한 조직(또는 미분류)에 속한다
      - name: Space
        identifier: spaceKey
        attributes: [spaceKey, projectKey, name]
      - name: Intent
        identifier: intentKey
        attributes: [intentKey, spaceKey, label, scope, status, currentStage, startedAt, harness]
      - name: OrgAssignment
        identifier: projectKey
        attributes: [projectKey, orgKey, assignedAt]

  - name: PeopleResolver
    summary: 기기·클론 ID를 사람으로 연결한다
    behaviour: >
      규칙(US 공통 규칙): 매핑표 → 감사 기록 파일을 처음 커밋한 Git 작성자 → 봇 계정이거나 이력이 없으면 "미확인".
      봇은 작성자 이름·이메일에 "[bot]", "bot@", "noreply"가 들어가는 경우로 판별하고 매핑표에서 고칠 수 있다.
      한 사람의 여러 이메일은 매핑표에서 한 사람으로 묶는다. 결과마다 근거("git" 또는 "매핑표")를 붙인다(FR3.3).
    responsibilities:
      - 클론 ID → 사람 해석과 근거
      - 사람 매핑표(연결, 이메일 묶기) 관리
      - 미확인 목록 제공
    depends_on:
      - component: RecordReader
        interaction: 클론 ID와 Git 작성자 이력 받기
        style: sync
      - component: AppSettings
        interaction: 매핑표 저장·불러오기
        style: sync
    dependents:
      - component: DecisionTimeline
        interaction: 이벤트의 결정자 붙이기
      - component: WebUI
        interaction: 매핑표 화면, 결정자 표시
    entities:
      - name: Person
        identifier: personId
        attributes: [personId, displayName, emails]
      - name: CloneAttribution
        identifier: cloneId
        attributes: [cloneId, personId, basis, isBot]
        references:
          - entity: Person
            owned_by: PeopleResolver
            relationship: 각 클론은 한 사람에게 연결되거나 미확인이다

  - name: DecisionTimeline
    summary: 인텐트의 단계 진행과 의사결정 이벤트를 원시 데이터로 제공한다
    behaviour: >
      감사 기록에서 단계 시작·완료, 질문, 답변, 승인 대기, 승인, 변경 요청, 리뷰, 리뷰 지적 처리를 이벤트로 만든다(FR6.1).
      이벤트마다 시각(UTC), 종류, 단계, 인텐트, 결정자(PeopleResolver), 원문(질문·답변·사유, 고치지 않음)을 담는다(FR6.2).
      경과·대기 시간과 그래프 모양은 계산하지 않고 화면에 맡긴다(Q2). 의사결정 찾기(조건 검색)는 이 구성 요소가 맡는다(FR6.3).
    responsibilities:
      - 인텐트별 단계 목록과 이벤트 목록(시간순), 단계별 산출물 목록(단계 완료 기록의 산출물)
      - 의사결정 찾기(단어, 사람, 조직, 프로젝트, 팀, 단계, 기간, 종류)
      - 최근 의사결정 목록
    depends_on:
      - component: RecordReader
        interaction: 감사 기록 이벤트 받기
        style: sync
      - component: PeopleResolver
        interaction: 결정자 해석
        style: sync
      - component: OrgDirectory
        interaction: 이벤트를 인텐트·팀·프로젝트·조직에 붙이기
        style: sync
    dependents:
      - component: ReportExporter
        interaction: 기간 안 의사결정 수
      - component: WebUI
        interaction: 단계 타임라인, 이벤트 피드, 의사결정 그래프, 의사결정 찾기
    entities:
      - name: StageRun
        identifier: stageRunId
        attributes: [stageRunId, intentKey, stage, startedAt, awaitingApprovalAt, completedAt, outcome, outputs]
        references:
          - entity: Intent
            owned_by: OrgDirectory
            relationship: 각 단계 실행은 한 인텐트에 속한다
      - name: DecisionEvent
        identifier: eventId
        attributes: [eventId, intentKey, stage, kind, occurredAt, cloneId, questionText, answerText, findingDispositions]
        references:
          - entity: Intent
            owned_by: OrgDirectory
            relationship: 각 이벤트는 한 인텐트에서 생긴다
          - entity: CloneAttribution
            owned_by: PeopleResolver
            relationship: 각 이벤트의 결정자는 클론 연결로 정해진다

  - name: CostLedger
    summary: 토큰·비용(추정치)을 인텐트·팀·프로젝트·조직 단위로 합산한다
    behaviour: >
      단계 완료 기록의 토큰·비용(모델별·에이전트별)을 합산한다(FR8.1). 금액은 USD 소수 둘째 자리로 다루고 반올림 차이를 함께
      낸다(FR8.5). 비용 정보가 없는 하니스의 인텐트는 0이 아니라 "정보 없음"이며 제외 건수를 센다(FR8.2, FR8.3).
    responsibilities:
      - 단계·인텐트·팀·프로젝트·조직·기간별 비용 합계
      - 모델별·에이전트별 비중
      - 제외 건수와 반올림 차이
    depends_on:
      - component: RecordReader
        interaction: 단계 완료 기록의 토큰·비용 받기
        style: sync
      - component: OrgDirectory
        interaction: 계층별 합산
        style: sync
    dependents:
      - component: ReportExporter
        interaction: 기간 요약의 비용
      - component: WebUI
        interaction: 비용 화면과 각 화면의 비용 숫자
    entities:
      - name: CostEntry
        identifier: costEntryId
        attributes: [costEntryId, intentKey, stage, model, agent, tokensIn, tokensOut, cacheRead, cacheWrite, usd]
        references:
          - entity: Intent
            owned_by: OrgDirectory
            relationship: 각 비용 항목은 한 인텐트의 한 단계에서 생긴다

  - name: GovernanceCatalog
    summary: 사내 도구·플러그인 카탈로그, 프로젝트별 플러그인 적용 상태, AI-DLC 버전, 참고 사내 문서를 관리한다
    behaviour: >
      카탈로그는 이 컴퓨터의 사용자(관리자)가 등록·수정·삭제하고 앱 전용 데이터 폴더에 저장한다(FR9.1). 적용 상태는 저장소에 커밋된
      프로젝트 설정(하니스 설정의 enabledPlugins, 하니스 데이터의 plugins 선택)으로 "켜짐 / 선택됨·꺼짐 / 미적용"을 판정하고,
      로컬 프로젝트에만 이 컴퓨터의 설치 기록으로 "이 컴퓨터에 설치됨"을 덧붙인다. 읽을 수 없으면 "확인 불가"와 이유(Q3, FR9.2, FR9.3).
      플러그인을 설치하거나 설정을 바꾸지 않는다(FR9.4). 프로젝트의 하니스별 현재 AI-DLC 버전은 버전 표식 파일에서 읽는다(C19 Must).
      인텐트별 버전은 인텐트 시작 시각 이전의 가장 최근 표식 파일 값으로 추정하고, 인텐트 기간 중 바뀌면 이전→이후로 낸다(C19 Should).
      참고 사내 문서는 스페이스 문서 지식 카탈로그에서 읽는다(FR10).
    responsibilities:
      - 사내 도구·플러그인 카탈로그 관리
      - 프로젝트 × 플러그인 적용 상태 판정
      - 하니스별 AI-DLC 버전과 인텐트별 추정 버전
      - 스페이스·인텐트별 참고 사내 문서 목록
    depends_on:
      - component: RecordReader
        interaction: 플러그인 설정, 버전 표식과 그 이력, 문서 지식 카탈로그 받기
        style: sync
      - component: OrgDirectory
        interaction: 프로젝트·스페이스·인텐트에 붙이기
        style: sync
      - component: AppSettings
        interaction: 카탈로그 저장·불러오기
        style: sync
    dependents:
      - component: WebUI
        interaction: 플러그인 화면, 사내 문서 화면, 버전 표시
    external_dependencies:
      - name: 이 컴퓨터의 하니스 플러그인 설치 기록
        kind: other
        purpose: 로컬 프로젝트의 "이 컴퓨터에 설치됨" 표시
    entities:
      - name: CatalogEntry
        identifier: catalogId
        attributes: [catalogId, name, tool, harnessAvailability, description, docLink]
      - name: PluginStatus
        identifier: statusKey
        attributes: [statusKey, projectKey, catalogId, harness, state, installedHere, reason]
        references:
          - entity: Project
            owned_by: OrgDirectory
            relationship: 각 상태는 한 프로젝트의 한 플러그인에 대한 것이다
          - entity: CatalogEntry
            owned_by: GovernanceCatalog
            relationship: 각 상태는 카탈로그의 한 항목을 가리킨다
      - name: HarnessVersion
        identifier: versionKey
        attributes: [versionKey, projectKey, harness, harnessDir, frameworkVersion, readAt]
        references:
          - entity: Project
            owned_by: OrgDirectory
            relationship: 각 버전 정보는 한 프로젝트의 한 하니스에 대한 것이다
      - name: IntentVersionEstimate
        identifier: intentKey
        attributes: [intentKey, versionAtStart, versionAtEnd, basis]
        references:
          - entity: Intent
            owned_by: OrgDirectory
            relationship: 각 추정은 한 인텐트에 대한 것이다
      - name: ReferenceDocument
        identifier: documentId
        attributes: [documentId, spaceKey, title, kind, linkedIntents, lastSyncedAt]
        references:
          - entity: Space
            owned_by: OrgDirectory
            relationship: 각 문서는 한 스페이스의 문서 지식 카탈로그에 등록되어 있다

  - name: DemoGuide
    summary: 시연 8장면을 정의하고 진행한다
    behaviour: >
      장면은 고정 데이터(번호, 막, 이동 화면, 강조 영역, 발표 메모)로 관리한다(mockups.md 장면 표). 데이터 모드를 바꿔도 지금 장면에
      머물고, 대상이 없으면 "보여줄 데이터가 없음"을 알린다(FR12.2).
    responsibilities:
      - 장면 목록과 현재 장면 위치
      - 장면별 이동 대상 계산(대표 프로젝트·인텐트)
    depends_on:
      - component: DemoDataset
        interaction: 장면이 가리킬 대표 대상 받기
        style: sync
    dependents:
      - component: WebUI
        interaction: 시연 가이드 패널
    entities:
      - name: DemoScene
        identifier: sceneNumber
        attributes: [sceneNumber, act, targetScreen, highlightArea, speakerNote]

  - name: ReportExporter
    summary: 기간 요약을 만들고 PDF·CSV·Markdown·PNG로 내보낸다 (Should)
    behaviour: >
      내보내기에는 제목, 기간, 생성 시각, 데이터 모드, 지표 이름과 값이 들어간다. CSV는 =, +, -, @로 시작하는 값을 글자로 처리한다(FR14.3).
      기간 경계는 이 컴퓨터의 시간대 기준이다(NFR8).
    responsibilities:
      - 기간 요약 계산(완료·진행 인텐트, 경과 시간, 비용, 의사결정 수, 조직별 비교)
      - 형식별 내보내기
    depends_on:
      - component: OrgDirectory
        interaction: 계층별 인텐트 수
        style: sync
      - component: CostLedger
        interaction: 기간 비용
        style: sync
      - component: DecisionTimeline
        interaction: 기간 의사결정 수
        style: sync
    dependents:
      - component: WebUI
        interaction: 보고 화면과 내보내기 버튼
    entities:
      - name: PeriodSummary
        identifier: summaryKey
        attributes: [summaryKey, periodStart, periodEnd, timeZone, dataMode, metrics]

  - name: WebUI
    summary: 화면(S1~S10, S2-p, S5-a, 시연 가이드, 보고)과 상호작용, 경과·대기 시간과 그래프 계산
    behaviour: >
      Cloudscape 컴포넌트로 화면을 구성하고 127.0.0.1에서만 접근된다(NFR2). 원문은 글자로만 그린다(FR6.4). 시각은 이 컴퓨터 시간대로
      보여준다(NFR8). Q2에 따라 경과·대기 시간(참여 구간 = 질문을 받은 시각 또는 단계 시작 → 답한 시각, 대기 = 승인 대기 시작 → 결정)과
      의사결정 그래프의 레인·선·점·연결선·접기를 DecisionTimeline의 원시 이벤트로 계산해 그린다(FR7). 한국어/영어, 라이트/다크를 전환한다.
    responsibilities:
      - 모든 화면과 상태(비어 있음, 읽는 중, 오류, 일부 실패)
      - 경과·대기 시간과 의사결정 그래프 계산·그리기
      - 언어·테마·데이터 모드 전환, 검색, 시연 가이드 패널
    depends_on:
      - component: AppSettings
        interaction: 표시 설정 읽기·바꾸기
        style: sync
      - component: SourceRegistry
        interaction: 출처 관리 화면
        style: sync
      - component: RecordReader
        interaction: 다시 읽기 실행, 읽기 상태
        style: sync
      - component: OrgDirectory
        interaction: 계층 목록과 상세
        style: sync
      - component: PeopleResolver
        interaction: 매핑표 화면, 결정자 표시
        style: sync
      - component: DecisionTimeline
        interaction: 단계·이벤트·찾기
        style: sync
      - component: CostLedger
        interaction: 비용 숫자와 비용 화면
        style: sync
      - component: GovernanceCatalog
        interaction: 플러그인·버전·문서 화면
        style: sync
      - component: DemoGuide
        interaction: 시연 가이드
        style: sync
      - component: ReportExporter
        interaction: 보고·내보내기
        style: sync
    dependents: []
    external_dependencies:
      - name: Cloudscape Design System
        kind: other
        purpose: 화면 컴포넌트
      - name: 웹 브라우저
        kind: other
        purpose: 화면 표시
    entities: []
```

## Part B — 사람이 읽는 보기

### 구성 요소 그림

```mermaid
graph TD
  WebUI --> AppSettings
  WebUI --> SourceRegistry
  WebUI --> RecordReader
  WebUI --> OrgDirectory
  WebUI --> PeopleResolver
  WebUI --> DecisionTimeline
  WebUI --> CostLedger
  WebUI --> GovernanceCatalog
  WebUI --> DemoGuide
  WebUI --> ReportExporter
  ReportExporter --> OrgDirectory
  ReportExporter --> CostLedger
  ReportExporter --> DecisionTimeline
  DemoGuide --> DemoDataset
  GovernanceCatalog --> RecordReader
  GovernanceCatalog --> OrgDirectory
  GovernanceCatalog --> AppSettings
  CostLedger --> RecordReader
  CostLedger --> OrgDirectory
  DecisionTimeline --> RecordReader
  DecisionTimeline --> PeopleResolver
  DecisionTimeline --> OrgDirectory
  PeopleResolver --> RecordReader
  PeopleResolver --> AppSettings
  OrgDirectory --> RecordReader
  OrgDirectory --> AppSettings
  RecordReader --> SourceRegistry
  SourceRegistry --> AppSettings
  SourceRegistry --> DemoDataset
```

<!-- Text fallback: 화살표는 "부른다"를 뜻한다. WebUI가 나머지 모든 구성 요소를 부른다. ReportExporter는 OrgDirectory, CostLedger, DecisionTimeline을 부른다. DemoGuide는 DemoDataset을 부른다. GovernanceCatalog, CostLedger, DecisionTimeline, PeopleResolver, OrgDirectory는 RecordReader를 부르고, 이 중 일부는 OrgDirectory, PeopleResolver, AppSettings도 부른다. RecordReader는 SourceRegistry를 부르고, SourceRegistry는 AppSettings와 DemoDataset을 부른다. AppSettings와 DemoDataset은 아무것도 부르지 않는다. 순환은 없다. -->

### 구성 요소 요약

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| AppSettings | 앱 전용 데이터 폴더의 설정·관리 정보 저장 | — | SourceRegistry, OrgDirectory, PeopleResolver, GovernanceCatalog, WebUI | Preference |
| DemoDataset | 데모 기록 묶음 제공 | — | SourceRegistry, DemoGuide | DemoWorkspace |
| SourceRegistry | 출처 등록, 원격 주소 정규화, 프로젝트 키, Git 내려받기 | AppSettings, DemoDataset | RecordReader, WebUI | DataSource |
| RecordReader | 기록 해석, 바뀐 파일만 다시 읽기 | SourceRegistry | OrgDirectory, PeopleResolver, DecisionTimeline, CostLedger, GovernanceCatalog, WebUI | FileCursor, ReadIssue |
| OrgDirectory | 조직 → 프로젝트 → 팀 → 인텐트, 조직 매핑 | RecordReader, AppSettings | DecisionTimeline, CostLedger, GovernanceCatalog, ReportExporter, WebUI | Organization, Project, Space, Intent, OrgAssignment |
| PeopleResolver | 클론 ID → 사람 | RecordReader, AppSettings | DecisionTimeline, WebUI | Person, CloneAttribution |
| DecisionTimeline | 단계·의사결정 원시 이벤트, 의사결정 찾기 | RecordReader, PeopleResolver, OrgDirectory | ReportExporter, WebUI | StageRun, DecisionEvent |
| CostLedger | 비용 합산(추정) | RecordReader, OrgDirectory | ReportExporter, WebUI | CostEntry |
| GovernanceCatalog | 카탈로그, 플러그인 상태, 버전, 사내 문서 | RecordReader, OrgDirectory, AppSettings | WebUI | CatalogEntry, PluginStatus, HarnessVersion, IntentVersionEstimate, ReferenceDocument |
| DemoGuide | 시연 8장면 | DemoDataset | WebUI | DemoScene |
| ReportExporter | 기간 요약·내보내기 (Should) | OrgDirectory, CostLedger, DecisionTimeline | WebUI | PeriodSummary |
| WebUI | 화면, 경과·대기·그래프 계산 | 나머지 10개 | — | — |

### 엔터티 소유

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Preference | AppSettings | key | key, value, updatedAt | — |
| DemoWorkspace | DemoDataset | workspaceId | workspaceId, location, description, featuredIntentId | — |
| DataSource | SourceRegistry | sourceId | sourceId, kind, location, projectKey, status, lastReadAt, failureReason | — |
| FileCursor | RecordReader | filePath | filePath, sourceId, size, modifiedAt, contentDigest, readOffset | — |
| ReadIssue | RecordReader | issueId | issueId, sourceId, filePath, line, reason | DataSource |
| Organization | OrgDirectory | orgKey | orgKey, host, name, isUnassigned | — |
| Project | OrgDirectory | projectKey | projectKey, name, repositories, orgKey, orgSource, harnesses | Organization |
| Space | OrgDirectory | spaceKey | spaceKey, projectKey, name | — |
| Intent | OrgDirectory | intentKey | intentKey, spaceKey, label, scope, status, currentStage, startedAt, harness | — |
| OrgAssignment | OrgDirectory | projectKey | projectKey, orgKey, assignedAt | — |
| Person | PeopleResolver | personId | personId, displayName, emails | — |
| CloneAttribution | PeopleResolver | cloneId | cloneId, personId, basis, isBot | Person |
| StageRun | DecisionTimeline | stageRunId | stageRunId, intentKey, stage, startedAt, awaitingApprovalAt, completedAt, outcome, outputs | Intent |
| DecisionEvent | DecisionTimeline | eventId | eventId, intentKey, stage, kind, occurredAt, cloneId, questionText, answerText, findingDispositions | Intent, CloneAttribution |
| CostEntry | CostLedger | costEntryId | costEntryId, intentKey, stage, model, agent, tokensIn, tokensOut, cacheRead, cacheWrite, usd | Intent |
| CatalogEntry | GovernanceCatalog | catalogId | catalogId, name, tool, harnessAvailability, description, docLink | — |
| PluginStatus | GovernanceCatalog | statusKey | statusKey, projectKey, catalogId, harness, state, installedHere, reason | Project, CatalogEntry |
| HarnessVersion | GovernanceCatalog | versionKey | versionKey, projectKey, harness, harnessDir, frameworkVersion, readAt | Project |
| IntentVersionEstimate | GovernanceCatalog | intentKey | intentKey, versionAtStart, versionAtEnd, basis | Intent |
| ReferenceDocument | GovernanceCatalog | documentId | documentId, spaceKey, title, kind, linkedIntents, lastSyncedAt | Space |
| DemoScene | DemoGuide | sceneNumber | sceneNumber, act, targetScreen, highlightArea, speakerNote | — |
| PeriodSummary | ReportExporter | summaryKey | summaryKey, periodStart, periodEnd, timeZone, dataMode, metrics | — |

### 외부 의존

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| AppSettings | 로컬 파일 시스템 (앱 전용 데이터 폴더) | other | 설정·관리 정보 보관 |
| DemoDataset | 저장소 안 데모 기록 파일 | other | 데모용 aidlc/ 기록 |
| SourceRegistry | Git 호스팅 서비스 | third-party-api | 저장소 내려받기·갱신 |
| SourceRegistry | 로컬 파일 시스템 | other | 등록 폴더 확인 |
| RecordReader | 로컬 파일 시스템 | other | 기록 파일 읽기 |
| RecordReader | Git (로컬 저장소 이력) | other | 최초 작성자, 버전 표식 과거 값 |
| GovernanceCatalog | 이 컴퓨터의 하니스 플러그인 설치 기록 | other | "이 컴퓨터에 설치됨" |
| WebUI | Cloudscape Design System | other | 화면 컴포넌트 |
| WebUI | 웹 브라우저 | other | 화면 표시 |

### 나눈 이유

| Component | 따로 둔 이유 |
|---|---|
| AppSettings | 저장 위치 규칙(저장소 밖, 원자적 쓰기, 토큰 값 미저장)을 한 곳에서 지키려고 |
| DemoDataset | 저장소에 들어가는 유일한 기록 데이터라 금지 규칙(실제 데이터 금지)의 경계가 됨 |
| SourceRegistry | 원격 주소 정규화·프로젝트 동일성·Git 통신은 규칙이 많고 실패 경로가 독특함 |
| RecordReader | AI-DLC 기록 형식에 묶인 유일한 곳(NFR11) — 형식이 바뀌면 여기만 고침, 바뀐 파일만 다시 읽기의 상태를 가짐 |
| OrgDirectory | 계층과 조직 매핑은 모든 합계의 기준이고 관리자 지정이라는 고유 데이터를 가짐 |
| PeopleResolver | 사람 식별 규칙(매핑표 → 최초 작성자 → 미확인, 봇 판별)이 독립적으로 바뀌는 정책 |
| DecisionTimeline | 감사 기록 → 의사결정 이벤트 변환과 의사결정 찾기는 추적 이야기의 핵심 |
| CostLedger | 금액 처리 규칙(반올림, 정보 없음, 제외 건수)이 따로 있음 |
| GovernanceCatalog | 거버넌스 이야기(플러그인, 버전, 사내 문서)를 한 곳에 모으고, 앱이 직접 입력받는 카탈로그를 가짐 |
| DemoGuide | 시연 장면은 화면과 별개로 바뀌는 데이터 |
| ReportExporter | Should 기능이라 나중에 붙이고 떼기 쉽게 |
| WebUI | 화면, 접근성, 그래프 그리기와 시간 계산(Q2) |

### 버린 대안

- **4개로 크게 묶기**(수집, 모델, 분석, 화면): 구성 요소 수는 적지만, 출처 정규화·사람 식별·비용 규칙이 한 덩어리에 섞여 따로 시험하기 어렵다. 요청자가 12개 안을 골랐다(Q1). 자세한 내용은 `decisions.md` ADR-001.

## Assumptions & Open Questions

- [assumption] 다른 하니스(Kiro, Codex, Cursor, opencode)도 버전 표식 파일과 플러그인 설정을 각 하니스 폴더 아래 같은 이름으로 둔다고 가정한다. Functional Design에서 하니스별로 확인한다.
- [assumption] 새 기능 C18(참여자별 의사결정 그래프, Must)과 C19(AI-DLC 버전 표시: 현재 버전 Must, 인텐트별 추정 Should)는 요구사항 문서에 없으므로 이 설계에서 구성 요소에 반영하고, Units Generation과 Functional Design에서 인수 기준을 확정한다.
