# 구성 요소 목록 — 상황 브리핑과 화면 스타일 규격

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR13, NFR2·NFR5·NFR9·NFR11 경계 제약), `inception/user-stories/stories.md`(US1~US13), `inception/refined-mockups/mockups.md`·`interaction-spec.md`(검사 순서 1.5, 새 부품 10개), 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/architecture.md`·`component-inventory.md`(커밋 `6efaec8` — 기존 구성 요소 이름은 이 목록을 따른다), 확정 팀 관행 `inception/practices-discovery/team-practices.md`, 이 단계의 `domain-design-questions.md`(Q1~Q4 모두 A).
>
> brownfield다. 기존 앱은 계층형 모듈러 모놀리스이고, 경계는 ESLint로 강제된다. 서버 단위는 앞 번호 단위의 문(door)만 쓰고, 기록 해석은 record-reader만, 쓰기 파일 접근은 app-settings·source-registry만 한다. 화면 단위는 다른 화면 단위를 가져오지 않고 자리(slot)에 등록한다.
>
> **새 구성 요소는 여덟이다.** 서버 여섯(새 단위 폴더 `src/server/u11-briefing/`, Q1 A·Q2 A), 화면 하나(`src/web/u11-briefing/`), 공유 하나(`src/shared/` 용어집)다. 스타일 작업(US5·US6·US9·US12)과 읽기 견고성(US7)·공통 헬퍼(US8)는 기존 구성 요소의 변경이다. 아래 목록에는 기존 구성 요소 중 이번 변경을 받거나 새 구성 요소가 부르는 것만 적고, 의존도 이번 변경과 관계있는 것만 적는다(기존의 나머지 의존은 codekb 참조). 배포 묶음과 작업 단위 번호는 Units Generation이 정한다.

## 기계가 읽는 목록

```yaml
components:
  - name: AnomalyDetector
    summary: 기존 서버 값만으로 여덟 종류의 특이점을 규칙으로 찾는 서버 계산부 (FR1, Q2 A)
    behaviour: >
      입력 모으기와 판정을 나눈다. 문 파일이 U3·U4·U5·U9의 문과 스냅샷에서 값을 한 번씩 받고
      (withStableSnapshot으로 같은 스냅샷임을 확인), 순수 판정 파일이 시계·파일·네트워크 없이
      기준 시각을 인자로 받아 판정한다(FR1.6, 경로 95%). 같은 입력이면 같은 결과(바이트 단위)이고,
      id도 입력에서 결정적으로 만든다. 여덟 종류는 오래 머문 단계, 긴 사람 대기, 반복된 변경 요청,
      비용이 튀는 인텐트, 추적 끊김, 실명 승인자 없는 승인, 처리 안 된 리뷰 지적, 결정 대기다.
      결정 대기는 승인 대기 단계(스냅샷의 상태)와 deferred-backlog "결정 필요" 행(record-reader가
      제목·위치만 읽어 스냅샷에 실은 것)을 쓴다. 메모 칸 본문은 받지 않는다.
      같은 대상에서 겹치는 종류(긴 사람 대기와 결정 대기)는 합치는 규칙으로 한 번만 센다(규칙은 FD).
      오래된 출처의 특이점에는 오래됨 표시를 달고, 시간 기준 값은 그 출처의 마지막 정상 읽기 시각을
      기준으로 계산한다(FR7.1). 범위는 인텐트·스페이스·조직(스페이스 목록의 합)이다(FR1.3).
      브리핑에 의존하지 않으므로 브리핑이 꺼져도 특이점 API가 돈다(FR1.4). 결과는 snapshotId 슬롯에
      캐시한다. 임계값과 심각도 단계는 FD다.
    responsibilities:
      - 여덟 종류 판정 규칙(순수 파일)과 특이점 id·필드 여섯(id, 종류, 심각도, 대상, 근거 값, 상세 경로)
      - 인텐트·스페이스·조직 범위의 특이점 목록과 조직 개수, 0건과 읽지 못함의 구분
      - 특이점 API(새 GET 경로)와 스페이스 상태 카드의 진행 중·완료·막힘 수와 가장 심각한 특이점 1개 (FR10)
    depends_on:
      - component: server-u3-hierarchy-people
        interaction: 조직·프로젝트·스페이스·인텐트 계층, 사람 해석(실명 승인자 판정), 인텐트 진행 상태
        style: sync
      - component: server-u4-decisions-time
        interaction: 단계 실행·대기 구간·경과, 변경 요청(R) 수, 승인 이벤트와 승인자, 리뷰 지적 처리
        style: sync
      - component: server-u5-cost
        interaction: 인텐트별 기간 비용(정수 센트)
        style: sync
      - component: server-u9-traceability
        interaction: 인텐트별 추적 끊김 수와 추적 상태
        style: sync
      - component: snapshot
        interaction: 승인 대기 상태, deferred-backlog 결정 필요 행, 출처별 오래됨과 마지막 정상 읽기 시각, withStableSnapshot
        style: sync
      - component: shared-time-rules
        interaction: 경과·대기 시간 계산(기준 시각은 인자)
        style: sync
    dependents:
      - component: BriefingService
        interaction: 범위의 특이점 목록을 사실 묶음 재료로 받음
      - component: server-entry
        interaction: 시작 때 생성하고 라우트를 등록
    external_dependencies: []
    entities:
      - name: Anomaly
        identifier: anomalyId
        attributes: [anomalyId, kind, severity, scope, target, evidence, detailPath, stale, staleAsOf]
        references:
          - entity: SourceFreshness
            owned_by: snapshot
            relationship: "오래된 출처에서 나온 특이점은 그 출처의 오래됨 상태를 가리킨다"
          - entity: DeferredDecisionRow
            owned_by: record-reader
            relationship: "결정 대기 특이점 하나는 결정 필요 행 하나 또는 승인 대기 단계 하나에서 나온다"

  - name: FactPackBuilder
    summary: 기존 값과 특이점으로 브리핑 사실 묶음(구조화 JSON)을 만들고 사람을 가명으로 바꾸는 순수 계산부 (FR2, Q2 A)
    behaviour: >
      순수 파일이다(FR2.5, 경로 95%). BriefingService가 모아 준 입력만 받고 아무 문도 직접 부르지 않는다.
      사실마다 id·값·단위·출처(어느 기존 서버 값인지)와, 걸리면 용어 id(FR11.2)를 붙인다.
      기록 원문은 넣지 않는다(project.md Forbidden). 문자열 필드는 허용 목록으로만 정하고, 원격 저장소에서 온
      자유 글(인텐트 라벨, 스페이스·프로젝트 이름, 결정 필요 행 제목)은 길이 상한과 문자 제한(제어 문자·마크업 제거)을
      거쳐 데이터 값으로만 싣는다. 사람을 가리키는 값(이름·이메일, Git 작성자, 승인자, 리뷰어)은 늘 "사람 N"
      가명이고, 같은 입력이면 같은 번호다(Q3 A — 실명 스위치 없음). 가명표는 결과와 함께 돌려주되 서버 메모리에만
      머문다. 오래된 범위는 오래됨과 기준 시각을 싣는다(FR2.4). 정렬·직렬화 규칙을 고정해 같은 내용이면 같은
      해시다. 조직 범위는 스페이스 묶음의 축약 모음이다(US3.8, 모양은 FD). 허용 목록·상한 값은 FD다.
    responsibilities:
      - 범위별 사실 묶음 생성(스페이스·인텐트, Could로 조직)과 해시
      - 문자열 허용 목록·자유 글 정리·사람 가명 처리와 가명표
    depends_on:
      - component: Glossary
        interaction: 사실에 붙일 용어 id 목록(값으로만 받음)
        style: sync
    dependents:
      - component: BriefingService
        interaction: 모은 입력을 넘기고 사실 묶음·해시·가명표를 받음
    external_dependencies: []
    entities:
      - name: FactPack
        identifier: packHash
        attributes: [packHash, scope, facts, stale, staleAsOf, schemaVersion]
        references: []
      - name: Fact
        identifier: factId
        attributes: [factId, value, unit, source, termId, stale]
        references:
          - entity: FactPack
            owned_by: FactPackBuilder
            relationship: "사실 하나는 사실 묶음 하나에 속한다"
          - entity: Anomaly
            owned_by: AnomalyDetector
            relationship: "특이점 사실은 특이점 하나를 가리킨다"
          - entity: GlossaryTerm
            owned_by: Glossary
            relationship: "용어가 걸린 사실은 용어 하나를 가리킨다"
      - name: PseudonymMap
        identifier: packHash
        attributes: [packHash, entries]
        references:
          - entity: FactPack
            owned_by: FactPackBuilder
            relationship: "가명표 하나는 사실 묶음 하나에 딸리고, 서버 메모리에만 있다"

  - name: BriefingVerifier
    summary: 모델 응답의 문장마다 근거 id와 숫자를 사실 묶음과 대조해 맞지 않는 문장을 버리는 순수 검증부 (FR3.2·FR3.3, Q2 A)
    behaviour: >
      순수 파일이다(경로 95%). 입력은 사실 묶음과 구조화 응답뿐이다. 근거 id가 없거나, 사실 묶음에 없는
      id이거나, 문장 속 숫자가 근거 사실의 값과 맞지 않으면 그 문장을 버리고 버린 수를 센다. 숫자 추출은
      단위·%·%p·쉼표·한글 수사를 다룬다(규칙은 FD). 방향·대상 같은 질적 주장은 보장하지 않는다(그 한계는
      화면의 "AI 생성" 설명에 적는다). 남은 안건이 3개 미만이거나 모두 버려진 경우를 결과에 담아 화면이
      정직하게 그리게 한다(US3.3). 응답 모양이 정한 구조가 아니면 일부도 쓰지 않고 형식 오류로 돌려준다(AC3.6.3).
    responsibilities:
      - 문장별 근거 id 존재·숫자 일치 판정과 버린 수
      - 구조화 출력 모양 검사(형식 오류 판정)
    depends_on: []
    dependents:
      - component: BriefingService
        interaction: 응답과 사실 묶음을 넘기고 남은 문장·버린 수·형식 판정을 받음
    external_dependencies: []
    entities: []

  - name: BedrockGateway
    summary: Amazon Bedrock의 Claude를 부르는 유일한 모듈(포트와 어댑터, 시험은 가짜로 바꿈) (FR3.1·FR3.8, NFR9·NFR11, Q2 A)
    behaviour: >
      바깥 모델 클라이언트(서버 전용 Bedrock 의존 하나, 선택은 NFR Design)를 가져오는 곳은 이 구성 요소의 한 파일뿐이고,
      다른 곳의 가져오기는 eslint.config.js 경계에서 실패한다(팀 관행 Q5 A). BriefingService는 포트(인터페이스)만
      알고, 자동 시험과 e2e는 가짜 구현을 쓴다. 요청은 고정 지시문 + 사실 묶음 JSON(데이터 영역)이고 구조화 출력,
      명시한 effort, 입력·출력 토큰 상한, 시간 제한을 싣는다(값은 NFR Design). 자격 증명은 AWS SDK 기본 체인으로
      설정의 프로필 이름·리전에서 얻는다(키 값 미저장). 결과는 거부(stop_reason refusal)·시간 초과·자격 증명 오류·
      형식 오류·그 밖의 서비스 오류(스로틀링·네트워크·접근 권한·5xx)를 결과 코드로 구분한다(코드 이름은 FD).
      던져진 오류는 이름·코드로만 바꾸고 메시지 원문을 위로 넘기지 않는다(FR4.6). 토큰 사용량을 돌려준다.
      동의 화면의 계정 번호 확인(프로필로 계정 조회)도 이 구성 요소가 맡는다(방법은 FD).
    responsibilities:
      - 바깥 모델 호출 포트와 실제 구현(유일한 SDK 가져오기 지점)
      - 결과 코드 분류, 토큰 사용량, 오류 정보의 이름·코드화
    depends_on: []
    dependents:
      - component: BriefingService
        interaction: 포트로 생성 요청을 보내고 결과·사용량·결과 코드를 받음, 동의용 계정 확인
    external_dependencies:
      - name: Amazon Bedrock (Claude, 기본 global.anthropic.claude-opus-5-5)
        kind: third-party-api
        purpose: 사실 묶음으로 구조화 브리핑 생성
      - name: AWS SDK 기본 자격 증명 체인 (전용 최소 권한 프로필)
        kind: other
        purpose: bedrock:InvokeModel 권한의 자격 증명 얻기
    entities: []

  - name: BriefingService
    summary: 브리핑 요청의 검사 순서·캐시·동시 요청 합치기·횟수·로그·샘플 모드를 맡는 서버 조립부와 API (FR3·FR4, Q2 A·Q3 A·Q4 A)
    behaviour: >
      생성 요청은 변경 요청 방식(POST)이라 기존 Host·Origin 검사를 그대로 받는다(FR4.8). 검사 순서는
      샘플 모드 → 꺼짐 → 캐시 적중 → 동의 유효 → 횟수 상한 → 입력 토큰 상한 → (화면의 미리보기) → 보내기다
      (interaction-spec 1.5, FD가 확정). 입력은 U3·U4·U5·U6·U9·U10의 문과 AnomalyDetector에서
      withStableSnapshot으로 한 번씩 모아 FactPackBuilder에 넘긴다. 캐시 키는 범위 + 언어 + 사실 묶음 해시 +
      모델 + 지시문 판이고 snapshotId는 넣지 않는다(Q4 A — 요청서 키와 다른 이유는 decisions.md ADR-005).
      같은 키의 동시 요청은 진행 중인 하나에 합친다(AC3.4.4). 캐시는 앱 데이터 폴더의 briefings/ 폴더에 항목마다
      파일 하나(가명 상태)로 두고, 화면에 보낼 때 가명표로 실명을 되돌린다(Q3 A). 실패는 캐시하지 않는다.
      Bedrock에 실제로 보낸 호출은 결과와 상관없이 기간 횟수에 1을 세고, 보내기 전에 막힌 요청은 세지 않는다(FR4.5).
      호출 로그에는 토큰 수·추정 비용·결과 코드만 남긴다(FR4.6). 추정 비용은 토큰 수 × 단가(원천은 NFR Design)이고
      단가를 모르면 "모름"이다. 샘플 모드는 동의·호출 없이 고정 샘플 브리핑(데모 데이터, demo/ 아래 파일)을 돌려준다(FR3.9, Q7 A).
      "다시 만들기"는 사실 묶음이 그 브리핑과 다를 때만 허용한다(mockups Q6 A, 모두 버려진 경우의 예외는 FD).
    responsibilities:
      - 브리핑 API(조회·미리보기·생성 — 경로·모양은 Contract Design)와 검사 순서
      - 브리핑 캐시·동시 요청 합치기·생성 횟수 장부·호출 로그·추정 비용
      - 샘플 모드 고정 브리핑, 가명표로 실명 되돌리기
    depends_on:
      - component: AnomalyDetector
        interaction: 범위의 특이점 목록
        style: sync
      - component: FactPackBuilder
        interaction: 사실 묶음·해시·가명표 만들기
        style: sync
      - component: BriefingVerifier
        interaction: 응답 검증과 버린 수
        style: sync
      - component: BedrockGateway
        interaction: 생성 호출(포트), 동의용 계정 확인
        style: sync
      - component: BriefingSettingsStore
        interaction: 켜짐·프로필·리전·모델·상한·동의 기록 읽기
        style: sync
      - component: app-settings
        interaction: briefing-usage 섹션과 briefings/ 캐시 폴더의 원자적 쓰기
        style: sync
      - component: server-u3-hierarchy-people
        interaction: 범위 계층과 인텐트 상태·진행
        style: sync
      - component: server-u4-decisions-time
        interaction: 단계 진행·경과·대기, 결정 수와 종류
        style: sync
      - component: server-u5-cost
        interaction: 범위 비용
        style: sync
      - component: server-u6-governance
        interaction: 거버넌스 판정
        style: sync
      - component: server-u9-traceability
        interaction: 추적 상태와 수
        style: sync
      - component: server-u10-value-insights
        interaction: 가치 파생 지표(지렛대·규모·보증)
        style: sync
      - component: snapshot
        interaction: withStableSnapshot, 출처별 오래됨
        style: sync
    dependents:
      - component: BriefingScreens
        interaction: 브리핑 조회·미리보기·생성 API 호출 (api-client 경유)
      - component: server-entry
        interaction: 시작 때 생성하고 라우트를 등록
    external_dependencies:
      - name: 앱 데이터 폴더 briefings/
        kind: object-store
        purpose: 브리핑 캐시 항목 파일(가명 상태)
    entities:
      - name: BriefingRecord
        identifier: cacheKey
        attributes: [cacheKey, scope, language, packHash, model, promptVersion, generatedAt, inputTokens, outputTokens, estimatedCost, summary, verdict, items, anomalyNotes, nextDecisions, droppedCount]
        references:
          - entity: FactPack
            owned_by: FactPackBuilder
            relationship: "브리핑 하나는 사실 묶음 하나(packHash)로 만들어진다"
      - name: UsageLedger
        identifier: period
        attributes: [period, sentCount]
        references: []
      - name: SampleBriefing
        identifier: sampleKey
        attributes: [sampleKey, scope, language, pack, briefing]
        references: []

  - name: BriefingSettingsStore
    summary: 실제 모드의 브리핑 설정(켜짐·프로필 이름·리전·모델·상한)과 동의 기록의 저장과 검증 (FR4.1·FR4.2·FR4.4, Q3 A)
    behaviour: >
      app-settings의 섹션 파일 패턴을 그대로 쓴다(새 섹션 briefing, 실제 모드만 — 샘플 모드에는 설정이 없다, Q7 A).
      기본값은 꺼짐이다. 앱 설정에는 프로필 이름과 리전만 두고 키·토큰 값은 저장하지 않는다. 키처럼 보이는 값은
      secret-guard와 같은 방향으로 거절한다. 동의 기록은 동의한 시각과 그때의 프로필·리전·모델·사실 종류를 담는다.
      무엇이 바뀌면 다시 묻는지는 FD다. 저장 검증은 서버가 한다. 출처 폴더에는 쓰지 않는다.
    responsibilities:
      - BriefingSettings·ConsentRecord의 유일한 소유자 — 읽기·검증·저장 API
    depends_on:
      - component: app-settings
        interaction: briefing 섹션의 원자적 쓰기·직렬화, secret-guard
        style: sync
    dependents:
      - component: BriefingService
        interaction: 켜짐·상한·동의 읽기
      - component: BriefingScreens
        interaction: 설정 저장·조회 API (api-client 경유)
    external_dependencies: []
    entities:
      - name: BriefingSettings
        identifier: mode
        attributes: [mode, enabled, profileName, region, modelId, periodLimit, updatedAt]
        references: []
      - name: ConsentRecord
        identifier: consentKey
        attributes: [consentKey, consentedAt, profileName, region, modelId, factKinds]
        references:
          - entity: BriefingSettings
            owned_by: BriefingSettingsStore
            relationship: "동의 기록은 실제 모드 설정 하나에 딸린다"

  - name: BriefingScreens
    summary: 브리핑 카드·특이점 목록·동의/미리보기 모달·팀 상황 카드·조직 요약 줄·설정의 브리핑 부분을 소유하는 화면 부품 (FR1.4·FR3·FR4·FR6.6·FR10, Q1 A)
    behaviour: >
      부품은 이 구성 요소가 소유하고, 전달은 자리 등록이다. 브리핑 카드는 팀 상세(web-u3)와 인텐트 요약 탭(web-u4)의
      새 자리에, 조직 요약 줄과 팀 상황 줄은 대시보드(web-u3)의 새 자리에 app-shell 등록으로 끼운다. 자리 주인은 이
      단위를 가져오지 않는다. 설정의 브리핑 부분만 web-u2 설정 화면에 직접 둔다(U23 기준선 선례). 부품 묶음은 지연
      청크로 불러오고 진입 쪽에는 경계만 둔다(NFR8). 데이터 요청은 처음부터 useResource를 쓴다(FR8.1). 모델 응답과
      기록에서 온 글자는 React 글자 자식으로만 그린다(FR6.7). 목업의 상태(off·ready·loading·default·stale-data·
      partial·failed-all·error·empty)와 키보드·초점 규칙을 그대로 구현하고, ko·en 문구는 자기 messages에 둔다.
    responsibilities:
      - BriefingCard, AnomalyList, ConsentModal, PreviewModal, SpaceStatusCards, OrgBriefingLine, BriefingSettingsSection 부품
      - 대시보드·팀 상세·요약 탭 자리 등록과 브리핑·특이점·설정 API의 화면 쪽 요청
    depends_on:
      - component: BriefingService
        interaction: 브리핑 조회·미리보기·생성 API
        style: sync
      - component: BriefingSettingsStore
        interaction: 설정 저장·조회 API
        style: sync
      - component: AnomalyApiReader
        interaction: 특이점 목록 API(브리핑 꺼짐에서도)
        style: sync
      - component: app-shell
        interaction: 자리 등록, useResource, 셸 문맥(언어·모드·dataVersion)
        style: sync
      - component: visual-kit
        interaction: 배지·토큰·빈 상태·TableViewToggle·GlossaryPopover
        style: sync
      - component: Glossary
        interaction: 용어 풀이 문구
        style: sync
    dependents:
      - component: web-u2-ingestion
        interaction: 설정 화면에 BriefingSettingsSection 직접 배치
    external_dependencies: []
    entities: []

  - name: AnomalyApiReader
    summary: 화면이 특이점 API를 부르는 얇은 요청 모듈(브리핑 꺼짐에서도 쓰임) (FR1.4)
    behaviour: >
      AnomalyDetector의 특이점 API를 api-client로 부르는 화면 쪽 요청 함수다. BriefingScreens 안의 파일이지만,
      브리핑 API와 특이점 API의 소비 경로를 구분하려고 따로 적는다. 화면 묶음 안의 파일 하나이므로 Units Generation이
      BriefingScreens와 같은 단위에 둘 수 있다.
    responsibilities:
      - 특이점 목록 요청과 응답 모양 확인
    depends_on:
      - component: web-api-client
        interaction: /api/v1 GET
        style: sync
    dependents:
      - component: BriefingScreens
        interaction: 특이점 목록 데이터
    external_dependencies: []
    entities: []

  - name: Glossary
    summary: 지표 용어의 한 줄 풀이(ko·en)를 한 곳에 두는 공유 용어집 (FR11, 가정)
    behaviour: >
      src/shared 아래 값만 있는 모듈이다(시계·파일·네트워크 없음). 서버는 용어 id를 사실 묶음에 싣고(FR11.2),
      화면은 같은 id로 풀이를 보인다(FR11.1). 대상 용어 목록은 FD다. 진입 묶음에 들어가지 않도록 화면은 지연 청크에서만
      가져온다(NFR8, 크기는 FD가 잰다).
    responsibilities:
      - 용어 id와 ko·en 풀이
    depends_on: []
    dependents:
      - component: FactPackBuilder
        interaction: 용어 id
      - component: BriefingScreens
        interaction: 풀이 문구
      - component: visual-kit
        interaction: GlossaryPopover가 풀이 문구를 보임
    external_dependencies: []
    entities:
      - name: GlossaryTerm
        identifier: termId
        attributes: [termId, ko, en]
        references: []

  - name: record-reader
    summary: 기존 — 기록 해석의 유일한 곳. 결정 필요 행 읽기와 크기 상한을 더한다 (FR1.5·FR7.3·FR7.4)
    behaviour: >
      스페이스의 knowledge/aidlc-shared/deferred-backlog.md를 stat 후 크기 상한을 두고 읽어, 항목 칸이 "결정 필요"로
      시작하는 행의 제목과 출처 위치만 뽑는다(메모 칸 본문은 버림). aidlc-state.md·intents.json·스페이스 문서도
      stat 후 크기 상한을 두고, 넘으면 읽기 문제로 기록하고 그 파일만 건너뛴다(trace.ts·plugins.ts 방식).
      감사 파일 증분 읽기에 파일별 바이트 상한을 두고, 넘으면 상한까지만 읽고 부분 커서를 남긴다("상한에 걸림" 읽기 문제).
      앞부분 검증은 크기 + 끝 N KB 해시(+inode)로 바꾼다. 상한·N 값은 FD다. 읽기 전용은 그대로다.
    responsibilities:
      - 기존 책임 그대로 + DeferredDecisionRow 읽기 + 크기·바이트 상한과 끝 N KB 검증
    depends_on: []
    dependents:
      - component: snapshot
        interaction: 읽기 결과(결정 필요 행 포함)
      - component: reread-manager
        interaction: 출처별 읽기, 부분 커서
    external_dependencies: []
    entities:
      - name: DeferredDecisionRow
        identifier: rowKey
        attributes: [rowKey, title, sourceLocation]
        references: []

  - name: snapshot
    summary: 기존 — 얼린 스냅샷. 출처별 오래됨과 withStableSnapshot()을 더한다 (FR7.1·FR8.2)
    behaviour: >
      마지막 정상 워크스페이스를 유지한 출처에 오래됨과 마지막 정상 읽기 시각을 붙여 싣는다. 한 번도 성공하지 못한
      출처는 싣지 않고, 설정에서 제거된 출처는 뺀다. 서버 단위들의 "같은 스냅샷 확인 후 동기 계산" 루프
      (MAX_ATTEMPTS = 5 + snapshotId 비교, 약 9벌)를 withStableSnapshot() 하나로 모으고, 옮긴 곳의 동작과 응답
      모양은 바꾸지 않는다(FR8.3). snapshotId의 의미는 바꾸지 않는다(Q4 A).
    responsibilities:
      - 기존 책임 그대로 + SourceFreshness + withStableSnapshot
    depends_on:
      - component: record-reader
        interaction: 읽기 결과
        style: sync
    dependents:
      - component: AnomalyDetector
        interaction: 승인 대기·결정 필요 행·오래됨·withStableSnapshot
      - component: BriefingService
        interaction: withStableSnapshot·오래됨
      - component: reread-manager
        interaction: 스냅샷 만들기와 교체
    external_dependencies: []
    entities:
      - name: SourceFreshness
        identifier: sourceId
        attributes: [sourceId, stale, lastGoodAt]
        references: []

  - name: reread-manager
    summary: 기존 — 다시 읽기 상태 기계. 실패한 출처의 마지막 정상 데이터와 부분 커서를 유지한다 (FR7.1·FR7.2)
    behaviour: >
      한 출처가 실패(시간 초과 등)하면 그 출처의 마지막 정상 워크스페이스를 다음 스냅샷에 넘기고 오래됨으로 표시한다.
      실패한 출처도 부분·이전 커서를 유지해(또는 진행 중이면 제한을 연장 — 방식은 FD) 큰 출처가 다시 읽기를 거듭하며
      진척하게 한다. 다른 출처의 읽기는 영향을 받지 않는다. 스냅샷 교체 지점이 한 곳인 것은 그대로다.
    responsibilities:
      - 기존 책임 그대로 + 마지막 정상 데이터 유지 + 실패 출처의 커서 유지
    depends_on:
      - component: record-reader
        interaction: 출처별 읽기와 커서
        style: sync
      - component: snapshot
        interaction: 스냅샷 만들기와 교체
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: server-entry
    summary: 기존 — 시작 순서와 마지막 수단 오류 처리기. 새 단위 생성과 unhandledRejection 로그 규칙을 더한다 (FR7.5)
    behaviour: >
      시작 때 U10 다음에 AnomalyDetector와 BriefingService를 만들고 라우트를 등록한다. unhandledRejection 로그는
      오류 이름·코드만 남긴다(String(reason) 금지, 기존 NFR2.17). 오류가 아닌 값으로 거부되면 종류만 남긴다.
    responsibilities:
      - 기존 책임 그대로 + 새 단위 배선 + 로그 규칙
    depends_on:
      - component: AnomalyDetector
        interaction: 생성·라우트 등록
        style: sync
      - component: BriefingService
        interaction: 생성·라우트 등록
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: app-settings
    summary: 기존 — 앱 데이터 폴더와 섹션 파일. 브리핑 섹션 둘과 캐시 폴더 쓰기를 받는다 (Q3 A)
    behaviour: >
      새 섹션 briefing(설정·동의)과 briefing-usage(기간별 횟수), 새 폴더 briefings/(캐시 항목 파일)를 받는다.
      원자적 쓰기(임시 파일 → fsync → rename)·섹션 직렬화·깨진 파일 이름 바꾸기·권한 600은 그대로다.
      옛 버전은 모르는 섹션과 폴더를 무시한다(되돌리기 안전).
    responsibilities:
      - 기존 책임 그대로 + 새 섹션 둘 + 캐시 폴더의 원자적 쓰기
    depends_on: []
    dependents:
      - component: BriefingSettingsStore
        interaction: briefing 섹션
      - component: BriefingService
        interaction: briefing-usage 섹션, briefings/ 폴더
    external_dependencies: []
    entities: []

  - name: server-u3-hierarchy-people
    summary: 기존 — 계층·사람·C11 DirectoryQuery
    behaviour: >
      서버 변경 없음. AnomalyDetector와 BriefingService가 문으로 읽기만 한다. 재시도 루프가 있으면 withStableSnapshot으로 옮긴다(FR8.2).
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: AnomalyDetector
        interaction: 계층·사람·인텐트 상태
      - component: BriefingService
        interaction: 범위 계층·인텐트 상태
    external_dependencies: []
    entities: []

  - name: server-u4-decisions-time
    summary: 기존 — 단계 실행·의사결정 색인
    behaviour: >
      서버 값의 의미·계산은 바꾸지 않는다. 문으로 읽기만 한다. 재시도 루프는 withStableSnapshot으로 옮긴다(FR8.2).
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: AnomalyDetector
        interaction: 실행·대기·R·승인·지적
      - component: BriefingService
        interaction: 진행·경과·결정 수
    external_dependencies: []
    entities: []

  - name: server-u5-cost
    summary: 기존 — 비용 장부
    behaviour: >
      변경 없음. 문으로 읽기만 한다. 재시도 루프는 withStableSnapshot으로 옮긴다(FR8.2).
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: AnomalyDetector
        interaction: 인텐트별 비용
      - component: BriefingService
        interaction: 범위 비용
    external_dependencies: []
    entities: []

  - name: server-u6-governance
    summary: 기존 — 거버넌스 판정
    behaviour: >
      변경 없음. BriefingService가 문으로 읽기만 한다. 재시도 루프는 withStableSnapshot으로 옮긴다(FR8.2).
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: BriefingService
        interaction: 거버넌스 판정
    external_dependencies: []
    entities: []

  - name: server-u9-traceability
    summary: 기존 — 추적 사슬과 상태
    behaviour: >
      변경 없음. 문으로 읽기만 한다.
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: AnomalyDetector
        interaction: 추적 끊김
      - component: BriefingService
        interaction: 추적 상태와 수
    external_dependencies: []
    entities: []

  - name: server-u10-value-insights
    summary: 기존 — 가치 지표
    behaviour: >
      변경 없음. BriefingService가 문으로 읽기만 한다. 재시도 루프는 withStableSnapshot으로 옮긴다(FR8.2).
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: BriefingService
        interaction: 가치 파생 지표
    external_dependencies: []
    entities: []

  - name: shared-time-rules
    summary: 기존 — 경과·대기 시간 규칙
    behaviour: >
      변경 없음. AnomalyDetector가 기준 시각을 인자로 넘겨 쓴다.
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: AnomalyDetector
        interaction: 경과·대기 계산
    external_dependencies: []
    entities: []

  - name: web-api-client
    summary: 기존 — /api/v1 요청
    behaviour: >
      변경 없음. 생성 요청은 쓰기(POST)로 보낸다.
    responsibilities:
      - 기존 책임 그대로
    depends_on: []
    dependents:
      - component: AnomalyApiReader
        interaction: 특이점 GET
    external_dependencies: []
    entities: []

  - name: app-shell
    summary: 기존 — 셸. useResource, 본문 최대 폭, 상단 표시줄 접힘을 더한다 (FR8.1·FR6.1·FR9.1)
    behaviour: >
      useResource(key, load)를 셸(또는 셸의 공용 모듈)에 둔다(키에 dataVersion, 이전 키의 답 버리기, 실패 처리는
      지금 훅들과 같게). 본문 최대 폭 1440px을 모든 화면에 건다. 상단 표시줄은 1024px 미만에서 데이터 모드 스위치와
      읽기 문제 표시를 설정 메뉴로 접는다(Q3 A — mockups). 페이지 머리 규칙(SG-13)을 모든 화면에 맞춘다.
    responsibilities:
      - 기존 책임 그대로 + useResource + 폭·상단 표시줄 규칙
    depends_on: []
    dependents:
      - component: BriefingScreens
        interaction: 자리 등록·useResource·셸 문맥
      - component: web-u4-decisions-time
        interaction: useResource(use-load 이전)
      - component: web-u5-cost
        interaction: useResource(use-chart-request·LazyCostCharts 이전)
      - component: web-u6-governance
        interaction: useResource(use-load 이전)
      - component: web-u8-reports-analytics
        interaction: useResource(chart-request·ReportChartsSlot 이전)
    external_dependencies: []
    entities: []

  - name: visual-kit
    summary: 기존 — 공용 시각 부품과 의미 색. 토큰 파일과 공용 부품 규격을 더한다 (FR5·FR6)
    behaviour: >
      src/web/app-shell/visual/ 아래 토큰 파일 하나에 간격 7단계·글자 7단계를 정의한다(파일 이름 FD).
      hex·rgb는 semantic-colors.css·theme-values.ts 두 파일에만 둔다. 배지 두 무게(채움·엷음, 대비 4.5:1),
      히어로 카드 순서·스파크라인 규칙, 델타 칩 "크게 늘어남" 규칙, TableViewToggle(Q4 A — mockups),
      GlossaryPopover를 이곳에 둔다. 같은 부품을 고쳐 모든 화면이 함께 바뀌게 한다(스타일 가이드 5장).
      새 폰트·아이콘·차트·CSS 라이브러리는 없다. 경계는 지금과 같다(라우터·레지스트리·API 금지).
    responsibilities:
      - 기존 책임 그대로 + 토큰 + 배지 무게 + 공용 부품 규격 + 새 공용 부품 둘
    depends_on:
      - component: Glossary
        interaction: GlossaryPopover의 풀이 문구
        style: sync
    dependents:
      - component: BriefingScreens
        interaction: 배지·토큰·빈 상태·TableViewToggle·GlossaryPopover
      - component: web-u1-walking-skeleton
        interaction: 스타일 규격
      - component: web-u2-ingestion
        interaction: 스타일 규격
      - component: web-u3-hierarchy-people
        interaction: 스타일 규격
      - component: web-u4-decisions-time
        interaction: 스타일 규격
      - component: web-u5-cost
        interaction: 스타일 규격
      - component: web-u6-governance
        interaction: 스타일 규격
      - component: web-u7-demo
        interaction: 스타일 규격
      - component: web-u8-reports-analytics
        interaction: 스타일 규격
      - component: web-u9-traceability
        interaction: 스타일 규격
      - component: web-u10-value-insights
        interaction: 스타일 규격
      - component: empty-states
        interaction: EmptyStateKit
    external_dependencies: []
    entities: []

  - name: empty-states
    summary: 기존 — U28 빈 상태. 나머지 자리에 넓힌다 (FR12, Could)
    behaviour: >
      deferred-backlog의 "나머지 빈 상태 약 27곳"을 같은 LazyEmptyState 규격으로 옮긴다(자리 목록은 FD).
      지연 청크 한도와 진입 한도를 지킨다.
    responsibilities:
      - 기존 책임 그대로 + 자리 표 확장
    depends_on:
      - component: visual-kit
        interaction: EmptyStateKit
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u1-walking-skeleton
    summary: 기존 — 조직 탐색. 표 잘림·첫 화면 안내를 고친다 (US9.12)
    behaviour: >
      스타일 규격 적용만. 분할 패널·F6 동작은 그대로(U19 구조 다듬기만).
    responsibilities:
      - 기존 책임 그대로
    depends_on:
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u2-ingestion
    summary: 기존 — 설정 화면. 입력란 폭·저장 버튼·이동 경로와 브리핑 부분 배치 (US9.13, US4)
    behaviour: >
      설정 화면에 BriefingSettingsSection을 직접 둔다. 입력란 폭과 저장 버튼 규칙(SG-37)을 맞춘다. 스위치 색 충돌(SG-9)을 없앤다.
    responsibilities:
      - 기존 책임 그대로 + 브리핑 부분 배치
    depends_on:
      - component: BriefingScreens
        interaction: BriefingSettingsSection 직접 배치
        style: sync
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u3-hierarchy-people
    summary: 기존 — 대시보드·팀 상세·사람. 대시보드 재배치와 새 자리 셋 (US9.2, US9.11)
    behaviour: >
      대시보드를 FR9.2 순서로 재배치하고 맨 아래에 "팀 상황" 자리를 더한다. 리드 문장 영역에 조직 요약 자리,
      팀 상세의 인텐트 표 위에 브리핑 자리를 더한다(새 자리 id 셋, SLOT_OWNERS에 손으로 더함). 자리를 채우는
      BriefingScreens를 가져오지 않는다.
    responsibilities:
      - 기존 책임 그대로 + 자리 셋 + 대시보드 재배치
    depends_on:
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u4-decisions-time
    summary: 기존 — 인텐트 상세·의사결정. 머리·요약 탭·타임라인·의사결정 탭과 요약 탭 브리핑 자리 (US9.3~US9.6)
    behaviour: >
      머리를 KeyValuePairs + StageStrip으로 바꾸고, 요약 탭 맨 위에 브리핑 자리를 더한다. use-load를 useResource로 옮긴다(FR8.1).
    responsibilities:
      - 기존 책임 그대로 + 브리핑 자리 + 머리·탭 스타일
    depends_on:
      - component: app-shell
        interaction: useResource
        style: sync
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u5-cost
    summary: 기존 — 비용. 도넛 기본·표로 보기·비중 막대 (US9.8)
    behaviour: >
      use-chart-request·LazyCostCharts를 useResource로 옮긴다(FR8.1). 금액 값은 그대로다.
    responsibilities:
      - 기존 책임 그대로
    depends_on:
      - component: app-shell
        interaction: useResource
        style: sync
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u6-governance
    summary: 기존 — 플러그인·사내 문서. Cards 머리·엷은 기여 배지 (US9.10)
    behaviour: >
      use-load를 useResource로 옮긴다(FR8.1).
    responsibilities:
      - 기존 책임 그대로
    depends_on:
      - component: app-shell
        interaction: useResource
        style: sync
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u7-demo
    summary: 기존 — 시연. 꽉 찬 샘플 배너를 정보 아이콘 + 처음 한 번 Alert로 바꾼다 (US9.1)
    behaviour: >
      샘플 안내의 모양만 바꾼다. 8장면 시연 가이드는 바꾸지 않는다(가정).
    responsibilities:
      - 기존 책임 그대로
    depends_on:
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u8-reports-analytics
    summary: 기존 — 보고·히어로. 내보내기 하나·숫자 단계·히트맵·히어로 카드 (US9.7, US9.2, US13 Could)
    behaviour: >
      chart-request·ReportChartsSlot을 useResource로 옮긴다(FR8.1). 브리핑 내보내기(US13, Could)는 구현 때 브리핑 API를 읽는다(FD).
    responsibilities:
      - 기존 책임 그대로
    depends_on:
      - component: app-shell
        interaction: useResource
        style: sync
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u9-traceability
    summary: 기존 — 추적. 빈 칸 한 번·게이지 한 줄 (US9.9)
    behaviour: >
      스타일 규격 적용만. U19 행 펼침 구조는 그대로.
    responsibilities:
      - 기존 책임 그대로
    depends_on:
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []

  - name: web-u10-value-insights
    summary: 기존 — 가치 지표 부품. 절감 추정 금액을 metric + 추정 배지로 (US9.2, SG-4)
    behaviour: >
      스타일 규격 적용만. 값은 그대로.
    responsibilities:
      - 기존 책임 그대로
    depends_on:
      - component: visual-kit
        interaction: 스타일 규격
        style: sync
    dependents: []
    external_dependencies: []
    entities: []
```

## 구성 요소 다이어그램

```mermaid
flowchart TB
  subgraph WEB["화면 (src/web)"]
    BS["BriefingScreens (새)"]
    AAR["AnomalyApiReader (새)"]
    U2["web-u2-ingestion"]
    U3W["web-u3 · u4 · u5 · u6 · u8 등 기존 화면"]
    SHELL["app-shell"]
    VK["visual-kit"]
    ES["empty-states"]
    CLIENT["web-api-client"]
  end
  subgraph SRV["서버 u11-briefing (새)"]
    AD["AnomalyDetector"]
    FPB["FactPackBuilder (순수)"]
    BV["BriefingVerifier (순수)"]
    BG["BedrockGateway"]
    BSV["BriefingService"]
    BSS["BriefingSettingsStore"]
  end
  subgraph EXIST["서버 기존"]
    ENTRY["server-entry"]
    UNITS["server-u3 · u4 · u5 · u6 · u9 · u10"]
    SNAP["snapshot"]
    RR["record-reader"]
    REREAD["reread-manager"]
    APPSET["app-settings"]
    TIME["shared-time-rules"]
  end
  GLOS["Glossary (새, src/shared)"]
  BEDROCK[("Amazon Bedrock")]

  U2 -->|"설정 부분 배치"| BS
  BS -->|"브리핑 API"| BSV
  BS -->|"설정 API"| BSS
  BS --> AAR
  AAR --> CLIENT
  BS --> SHELL
  BS --> VK
  BS --> GLOS
  U3W --> SHELL
  U3W --> VK
  ES --> VK
  VK --> GLOS
  ENTRY --> AD
  ENTRY --> BSV
  BSV --> AD
  BSV --> FPB
  BSV --> BV
  BSV --> BG
  BSV --> BSS
  BSV --> APPSET
  BSV --> UNITS
  BSV --> SNAP
  BSS --> APPSET
  FPB --> GLOS
  AD --> UNITS
  AD --> SNAP
  AD --> TIME
  BG -->|"InvokeModel"| BEDROCK
  SNAP --> RR
  REREAD --> RR
  REREAD --> SNAP
```

<!-- Text fallback: 화면 쪽에서 web-u2 설정 화면이 BriefingScreens의 설정 부분을 배치하고, BriefingScreens는 브리핑 API(BriefingService), 설정 API(BriefingSettingsStore), 특이점 API(AnomalyApiReader → web-api-client)를 부르며 app-shell·visual-kit·Glossary를 쓴다. 기존 화면들은 app-shell(useResource)과 visual-kit(스타일)을 쓰고, empty-states와 visual-kit은 각각 visual-kit과 Glossary를 쓴다. 서버 쪽에서 server-entry가 AnomalyDetector와 BriefingService를 만든다. BriefingService는 AnomalyDetector, FactPackBuilder, BriefingVerifier, BedrockGateway, BriefingSettingsStore, app-settings, 기존 서버 단위 u3·u4·u5·u6·u9·u10, snapshot을 쓴다. AnomalyDetector는 기존 서버 단위(u3·u4·u5·u9), snapshot, shared-time-rules를 쓴다. BedrockGateway만 Amazon Bedrock을 부른다. snapshot과 reread-manager는 record-reader를 쓰고, reread-manager는 snapshot을 바꿔 넣는다. 다이어그램은 기존 서버 단위와 기존 화면 단위를 한 칸으로 묶어 그렸다. 정확한 의존은 위 YAML 목록이 기준이다. -->

## 구성 요소 요약

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| AnomalyDetector (새) | 여덟 종류 특이점 판정, 범위별 목록, 팀 상황 수 | server-u3, server-u4, server-u5, server-u9, snapshot, shared-time-rules | BriefingService, server-entry | Anomaly |
| FactPackBuilder (새, 순수) | 사실 묶음·해시·가명 처리 | Glossary | BriefingService | FactPack, Fact, PseudonymMap |
| BriefingVerifier (새, 순수) | 근거 id·숫자 대조, 버린 수, 형식 판정 | — | BriefingService | — |
| BedrockGateway (새) | 바깥 모델 호출의 유일한 모듈, 결과 코드 | — | BriefingService | — |
| BriefingService (새) | 검사 순서·캐시·합치기·횟수·로그·샘플·실명 되돌리기 | AnomalyDetector, FactPackBuilder, BriefingVerifier, BedrockGateway, BriefingSettingsStore, app-settings, server-u3, server-u4, server-u5, server-u6, server-u9, server-u10, snapshot | BriefingScreens, server-entry | BriefingRecord, UsageLedger, SampleBriefing |
| BriefingSettingsStore (새) | 실제 모드 설정·동의 저장 | app-settings | BriefingService, BriefingScreens | BriefingSettings, ConsentRecord |
| BriefingScreens (새) | 브리핑 카드·특이점 목록·모달·팀 상황·설정 부분 | BriefingService, BriefingSettingsStore, AnomalyApiReader, app-shell, visual-kit, Glossary | web-u2-ingestion | — |
| AnomalyApiReader (새) | 특이점 API 요청 | web-api-client | BriefingScreens | — |
| Glossary (새, 공유) | 용어 풀이 ko·en | — | FactPackBuilder, BriefingScreens, visual-kit | GlossaryTerm |
| record-reader (변경) | 결정 필요 행 읽기, 크기·바이트 상한, 끝 N KB 검증 | — | snapshot, reread-manager | DeferredDecisionRow |
| snapshot (변경) | 출처별 오래됨, withStableSnapshot | record-reader | AnomalyDetector, BriefingService, reread-manager | SourceFreshness |
| reread-manager (변경) | 마지막 정상 데이터·실패 출처 커서 유지 | record-reader, snapshot | — | — |
| server-entry (변경) | 새 단위 배선, unhandledRejection 로그 | AnomalyDetector, BriefingService | — | — |
| app-settings (변경) | 섹션 둘·캐시 폴더 쓰기 | — | BriefingSettingsStore, BriefingService | — |
| app-shell (변경) | useResource, 폭, 상단 표시줄 접힘 | — | BriefingScreens, web-u4, web-u5, web-u6, web-u8 | — |
| visual-kit (변경) | 토큰, 배지 무게, 공용 부품 규격, TableViewToggle, GlossaryPopover | Glossary | BriefingScreens, web-u1~u10, empty-states | — |
| empty-states (변경, Could) | 나머지 빈 상태 | visual-kit | — | — |
| 기존 서버 단위 u3·u4·u5·u6·u9·u10, shared-time-rules, web-api-client | 문·계산·요청 그대로(재시도 루프만 이전) | — | 위 새 구성 요소 | — |
| 기존 화면 단위 web-u1~u10 | 화면별 스타일 적용, 자리 셋(u3·u4), 설정 배치(u2) | visual-kit(+ app-shell, BriefingScreens) | — | — |

## 엔티티 소유

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Anomaly | AnomalyDetector | anomalyId | kind, severity, scope, target, evidence, detailPath, stale, staleAsOf | SourceFreshness(snapshot), DeferredDecisionRow(record-reader) |
| FactPack | FactPackBuilder | packHash | scope, facts, stale, staleAsOf, schemaVersion | — |
| Fact | FactPackBuilder | factId | value, unit, source, termId, stale | FactPack, Anomaly(AnomalyDetector), GlossaryTerm(Glossary) |
| PseudonymMap | FactPackBuilder | packHash | entries (서버 메모리만) | FactPack |
| BriefingRecord | BriefingService | cacheKey | scope, language, packHash, model, promptVersion, generatedAt, inputTokens, outputTokens, estimatedCost, summary, verdict, items, anomalyNotes, nextDecisions, droppedCount | FactPack(FactPackBuilder) |
| UsageLedger | BriefingService | period | sentCount | — |
| SampleBriefing | BriefingService | sampleKey | scope, language, pack, briefing | — |
| BriefingSettings | BriefingSettingsStore | mode | enabled, profileName, region, modelId, periodLimit, updatedAt | — |
| ConsentRecord | BriefingSettingsStore | consentKey | consentedAt, profileName, region, modelId, factKinds | BriefingSettings |
| GlossaryTerm | Glossary | termId | ko, en | — |
| DeferredDecisionRow | record-reader | rowKey | title, sourceLocation | — |
| SourceFreshness | snapshot | sourceId | stale, lastGoodAt | — |

속성의 자료형·검증·허용 값·관계 수는 Functional Design의 `entities.md`가 정한다. 상태 판정 값, 심각도 단계, 결과 코드 이름도 FD다.

## 외부 의존

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| BedrockGateway | Amazon Bedrock (Claude, 기본 `global.anthropic.claude-opus-5-5`) | third-party-api | 사실 묶음으로 구조화 브리핑 생성 |
| BedrockGateway | AWS SDK 기본 자격 증명 체인(전용 최소 권한 프로필, `bedrock:InvokeModel`) | other | 자격 증명 얻기, 동의용 계정 확인 |
| BriefingService | 앱 데이터 폴더 `briefings/` | object-store | 브리핑 캐시 항목 파일(가명 상태) |

새 실행 의존은 BedrockGateway의 서버 전용 Bedrock 클라이언트 하나뿐이다. `@anthropic-ai/bedrock-sdk` Mantle 클라이언트와 `@aws-sdk/client-bedrock-runtime` 가운데 무엇인지는 NFR Design이 실측해 정한다(NFR7). 진입 묶음에 들어가지 않도록 `checkEntryTexts` 금지 문자열 검사로 막는다(NFR8).

## 기존 구성 요소 변경 (새 구성 요소가 아닌 수정)

| 요구 | 구성 요소 | 변경 |
|---|---|---|
| FR5 토큰·색 | visual-kit + SG-7의 11개 파일이 있는 화면 단위 | 토큰 파일, 색 값을 변수로, 허용 목록 0개, 충돌 셋 해소 |
| FR6 공통 부품 | visual-kit, app-shell, web-u4(머리) | 히어로·칩·배지·표·페이지 틀·폭 |
| FR7 읽기 견고성 | reread-manager, snapshot, record-reader, server-entry | 마지막 정상 데이터·오래됨, 부분 커서, 크기·바이트 상한, 끝 N KB, 로그 |
| FR8 공통 헬퍼 | snapshot(withStableSnapshot), app-shell(useResource), 옮겨지는 서버·화면 단위 | 동작·응답 불변 |
| FR9 화면 | web-u1~u10, app-shell(상단 표시줄) | 4장 표의 줄마다 |
| FR12 빈 상태 | empty-states와 해당 화면 단위 | 자리 표 확장 |
| 시험·경계 | eslint-boundaries, check-bundle, vitest-config, playwright-e2e | Bedrock 가져오기 경계, 진입 금지 문자열, PATH_TARGETS 추가, 정적 스타일 시험, 새 e2e |

## Rationale (경계 근거)

| Component | 왜 따로인가 |
|---|---|
| AnomalyDetector | 브리핑이 꺼져도 돌아야 한다(FR1.4). 다른 변화 원인(판정 규칙·임계값)을 가지고, 순수 판정 파일이 95% 목표를 따로 진다. 팀 상황 카드도 이것만 쓴다. |
| FactPackBuilder | 바깥으로 나가는 데이터의 모양을 정하는 유일한 곳이다. 원문 금지·허용 목록·가명 규칙(보안)이 여기 모여 있어야 시험으로 증명하기 쉽다. 순수다. |
| BriefingVerifier | 모델 응답을 믿을지 정하는 유일한 곳이다. 숫자 추출 규칙이 자주 바뀔 수 있고(FD), 순수 파일로 95% 목표를 따로 진다. |
| BedrockGateway | 바깥 모델 의존을 한 모듈에 가두는 팀 관행(Q5 A)과 NFR11의 경계다. 시험에서 가짜로 바꾸는 포트다. 클라이언트 선택(NFR Design)이 바뀌어도 이곳만 바뀐다. |
| BriefingService | 입출력(캐시 파일, 횟수, 로그)과 조립을 맡는다. 순수 셋과 어댑터를 묶는 유일한 곳이라 검사 순서와 동시 요청 합치기가 한 곳에 있다. |
| BriefingSettingsStore | 동의와 설정은 사람이 바꾸는 값이고 저장 규칙(비밀 값 거절)이 다르다. U23 BaselineStore 선례와 같다. |
| BriefingScreens | 새 화면 부품의 소유와 지연 청크 경계를 한 곳에 둔다. 자리 주인(u3·u4)이 새 단위를 몰라도 된다. |
| AnomalyApiReader | 특이점 API의 소비 경로(브리핑 꺼짐에서도 쓰임)를 브리핑 API와 구분해 적는다. 파일 하나라 단위는 BriefingScreens와 같아도 된다. |
| Glossary | 서버(용어 id)와 화면(풀이)이 같은 값을 써야 해서 공유 모듈이다(FR11.2). |

**Alternatives Rejected** (자세한 비교는 `decisions.md`):
- 특이점을 u8에 두기(Q1 B): U8이 U9보다 앞 번호라 추적 끊김을 읽으면 의존 방향을 깬다(ADR-001).
- 서버를 셋 또는 둘로 나누기(Q2 B·C): 순수 규칙과 바깥 호출 경계가 구성 요소 안쪽 약속으로만 남는다(ADR-002).
- 캐시를 섹션 파일 하나에(Q3 B): 항목마다 전체를 다시 쓴다(ADR-004).
- 캐시 키에 snapshotId(요청서 원안, Q4 B): 자동 다시 읽기마다 캐시가 비거나, 스냅샷 의미를 바꾸는 범위 확장이 된다(ADR-005).

## Assumptions & Open Questions

- [assumption] 새 단위 폴더 이름은 `u11-briefing`으로 적었다(Q1 A). 작업 단위 번호(U29 다음)와 폴더 번호(u11)는 다르다. 기존 관행(폴더 번호는 첫 인텐트의 단위 번호, 이후 작업 단위는 기존 폴더 안)과 달리 새 폴더를 만드는 것은 새 서버 단위가 생기기 때문이다.
- [assumption] AnomalyApiReader는 BriefingScreens 안의 파일 하나다. 목록에서 따로 적은 것은 소비 경로를 구분하려는 것이다.
- [assumption] 고정 샘플 브리핑은 `demo/` 아래 파일로 두고 BriefingService가 시작 때 읽는다(`demo-guide.json` 패턴). 파일을 읽는 방식(경계 규칙 안에서)은 FD·Units Generation이 정한다.
- [open — Functional Design] 임계값·심각도·합치는 규칙, 허용 목록·상한, 숫자 추출 규칙, 결과 코드 이름, 동의를 다시 묻는 조건, 계정 확인 방법, 캐시 보관 기간(NFR Design), 상한 값(NFR Design).
