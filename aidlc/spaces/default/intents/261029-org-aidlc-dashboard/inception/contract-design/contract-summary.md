# 계약 요약 — AIDLC Atlas

> 입력: `inception/units-generation/unit-of-work.md`(U1~U8), `inception/units-generation/unit-of-work-dependency.md`(의존 관계, 연결 지점), `inception/domain-design/components.md`(엔터티), `inception/requirements-analysis/requirements.md`(NFR1, NFR2, NFR3, NFR5, NFR8, NFR11), 이 단계의 `contract-design-questions.md`(Q1~Q6).
>
> 계약은 언어에 묶이지 않는 모양으로 쓴다(기술 스택은 NFR Design에서 정함). 필드 이름과 코드 값은 영어, 설명은 한국어다.

## 전체 원칙

- **바깥 API 없음 (Q1)**: JSON API는 이 앱의 화면만 쓰는 내부 API다. 바깥 도구에 약속하지 않는다. 그래도 단위끼리 동시에 만들 수 있게 계약은 문서로 고정한다.
- **경계 세 종류**: (1) 브라우저 화면 ↔ 앱 서버의 HTTP JSON API(`127.0.0.1`), (2) 서버·화면 안 단위끼리의 공유 모양(함수 호출, 공유 모듈, 화면 자리 등록), (3) 바깥 입력: AI-DLC 2.x 기록 파일, Git 호스팅, 앱 전용 데이터 폴더.
- **버전 (Q4)**: API 경로는 `/api/v1`로 시작하고 버전은 하나만 유지한다.
- **갱신 (Q2)**: 화면은 10초마다 `GET /api/v1/status`를 물어 `snapshotId`가 바뀌면 보고 있는 화면의 데이터를 다시 받는다.
- **오류 (Q5)**: 공통 오류 모양을 쓰고, 일부 출처 실패는 오류가 아니라 정상 응답의 `meta.partial`로 알린다. 화면 요청은 10초 시간 초과, 자동 재시도 없음. Git 호스팅은 30초 시간 초과.

## 계약 목록

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | U1 u1-walking-skeleton | 화면(모든 단위) | REST/HTTP JSON — 공통 응답·오류 모양, 상태 조회 | U1 (상태 조회 내용은 U2가 채움) |
| C2 | U1 u1-walking-skeleton(기본 경로), U3 u3-hierarchy-people(나머지) | 화면(U1, U3, U7) | REST/HTTP JSON — 조직·프로젝트·팀·인텐트·검색 | U1이 기본 경로를 만들고, U3 시작 때 소유가 U3으로 넘어감 |
| C3 | U2 u2-ingestion | 화면(U2) | REST/HTTP JSON — 출처·설정·다시 읽기 | U2 |
| C4 | U3 u3-hierarchy-people | 화면(U3, U4) | REST/HTTP JSON — 사람·매핑표·조직 지정 | U3 |
| C5 | U4 u4-decisions-time | 화면(U4, U7, U8) | REST/HTTP JSON — 단계·의사결정·찾기 | U4 |
| C6 | U5 u5-cost | 화면(U5, U7, U8) | REST/HTTP JSON — 비용 | U5 |
| C7 | U6 u6-governance | 화면(U6, U7, U8) | REST/HTTP JSON — 카탈로그·적용 현황·버전·사내 문서 | U6 |
| C8 | U7 u7-demo, U8 u8-reports-analytics | 화면(U7, U8) | REST/HTTP JSON — 시연 대상·기간 요약·분석 | U7(시연), U8(보고) |
| C9 | U2 u2-ingestion | U3, U4, U5, U6, U7, U8 | 공유 모양(서버 안 함수 호출) — 읽은 결과 스냅샷 | U2 |
| C10 | U2 u2-ingestion | U3, U5, U6 | 공유 모양(서버 안 함수 호출) — 관리 정보 저장 창구 | U2 |
| C11 | U3 u3-hierarchy-people | U4, U5, U6, U8 | 공유 모양(서버 안 함수 호출) — 계층·사람 조회 | U3 |
| C12 | U4 u4-decisions-time | U8 | 공유 모듈(순수 함수) — 시간 계산 | U4 |
| C13 | U1(앱 틀), U3(숫자 자리) | U2~U8 | 공유 모양(화면 자리·라우트·API·문구 등록) | U1(틀), U3(숫자 자리) |
| C14 | External: AI-DLC 2.x 기록 파일 | U1, U2 | 파일 읽기 — 읽기 계약 | U2 |
| C15 | External: Git 호스팅 서비스 | U2 | Git over HTTPS(복제·가져오기) | U2 |
| C16 | U2 u2-ingestion | U2~U6 (각 단위의 관리 정보) | 공유 스키마 — 앱 전용 데이터 폴더 파일 | U2(틀), 각 단위(자기 구역) |

## C1 공통 응답·오류·상태 조회

모든 API 응답은 같은 껍데기를 쓴다. 서버는 `127.0.0.1`에만 바인딩하고(NFR2), `Host` 헤더가 `127.0.0.1:<port>` 또는 `localhost:<port>`가 아니면 거부한다. 상태를 바꾸는 요청(POST·PUT·DELETE)은 `Origin`이 같은 주소가 아니면 거부한다. 이는 다른 웹 페이지가 브라우저를 통해 이 앱을 부르는 것(DNS 재바인딩, 사이트 간 요청)을 막기 위해서다.

```yaml
openapi: 3.1.0
info:
  title: AIDLC Atlas internal API — common
  version: v1
servers:
  - url: http://127.0.0.1:{port}/api/v1
    variables:
      port: { default: "4780" }
paths:
  /status:
    get:
      summary: 읽기 상태 (화면이 10초마다 물어봄)
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  data: { $ref: "#/components/schemas/ReadStatus" }
                  meta: { $ref: "#/components/schemas/Meta" }
  /health:
    get:
      summary: 앱이 떠 있는지 (검증 명령용)
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  ok: { type: boolean, const: true }
                  appVersion: { type: string }
components:
  schemas:
    Meta:
      type: object
      required: [dataMode, snapshotId, partial]
      properties:
        dataMode: { type: string, enum: [demo, real] }
        snapshotId: { type: string, description: "읽은 결과 스냅샷 식별자. 바뀌면 화면이 다시 받음" }
        readAt: { type: string, format: date-time, description: "UTC" }
        partial: { type: boolean, description: "일부 출처를 읽지 못했으면 true" }
        failedSources:
          type: array
          items: { $ref: "#/components/schemas/SourceFailure" }
        page: { $ref: "#/components/schemas/Page" }
    Page:
      type: object
      properties:
        page: { type: integer, minimum: 1 }
        pageSize: { type: integer, default: 20 }
        total: { type: integer }
    SourceFailure:
      type: object
      required: [sourceId, reason]
      properties:
        sourceId: { type: string }
        reason: { type: string, enum: [folder-missing, no-aidlc-records, auth-failed, timeout, unsupported-format, read-error] }
        message: { type: string }
    ReadStatus:
      type: object
      required: [state, lastSuccessAt, unreadableLines]
      properties:
        state: { type: string, enum: [idle, reading, failed] }
        lastStartedAt: { type: string, format: date-time }
        lastSuccessAt: { type: string, format: date-time, nullable: true }
        lastFailureAt: { type: string, format: date-time, nullable: true }
        autoIntervalMinutes: { type: integer, minimum: 1, default: 5 }
        unreadableLines: { type: integer, description: "읽지 못한 기록 줄 수 (ReadIssue 가운데 broken-line, unsupported-format, unreadable-file)" }
        settingsDataMode: { type: string, enum: [demo, real], description: "설정의 모드. meta.dataMode(스냅샷 모드)와 다르면 전환 중이거나 전환 실패 (U2에서 더함)" }
    Error:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message]
          properties:
            code: { type: string, enum: [NOT_FOUND, INVALID_INPUT, READ_IN_PROGRESS, CONFLICT, FORBIDDEN_ORIGIN, INTERNAL] }
            message: { type: string, description: "사람이 읽는 문장 (화면 언어)" }
            details: { type: object, additionalProperties: true }
  responses:
    NotFound:
      description: 대상이 지금 데이터 모드에 없음 (US1.5 AC1.5.3)
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
    InvalidInput:
      description: 입력 검증 실패. details.fields에 칸별 이유 (US4.1 AC4.1.2)
      content: { application/json: { schema: { $ref: "#/components/schemas/Error" } } }
```

- 상태 코드: 200 정상(일부 실패 포함), 400 `INVALID_INPUT`, 403 `FORBIDDEN_ORIGIN`, 404 `NOT_FOUND`, 409 `READ_IN_PROGRESS`·`CONFLICT`, 500 `INTERNAL`.
- 시각은 모두 UTC ISO 8601로 주고, 화면이 이 컴퓨터 시간대로 바꿔 보여준다(NFR8).
- 원문(질문·답변·사유)은 고치지 않은 글자 그대로 보내고, 화면은 글자로만 그린다(FR6.4).

## C2 계층 API (조직·프로젝트·팀·인텐트·검색)

U1은 `/orgs`, `/orgs/{orgKey}/projects`, `/projects/{projectKey}/spaces`, `/spaces/{spaceKey}/intents`, `/intents/{intentKey}`의 기본 필드를 먼저 구현한다. U3이 나머지 필드·거르기·검색을 더한다. 숫자 칸(`elapsedHours`, `decisionCount`, `costUsd`, `pluginsEnabled`)은 C13의 자리에 각 단위가 채우므로 이 응답에는 넣지 않는다.

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas internal API — hierarchy, version: v1 }
paths:
  /dashboard:
    get:
      summary: 조직 대시보드의 계층 숫자 (US2.1, U3)
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: object
                    properties:
                      orgCount: { type: integer }
                      projectCount: { type: integer }
                      spaceCount: { type: integer }
                      intentCount: { type: integer }
                      inFlightCount: { type: integer }
                      orgs: { type: array, items: { $ref: "#/components/schemas/OrgSummary" } }
  /orgs:
    get:
      responses: { "200": { description: "OrgSummary[] (미분류 포함)" } }
  /orgs/{orgKey}/projects:
    get:
      responses: { "200": { description: "ProjectSummary[]" }, "404": { description: NOT_FOUND } }
  /projects/{projectKey}:
    get:
      responses: { "200": { description: "ProjectDetail" }, "404": { description: NOT_FOUND } }
  /projects/{projectKey}/spaces:
    get:
      responses: { "200": { description: "SpaceSummary[]" } }
  /spaces/{spaceKey}:
    get:
      responses: { "200": { description: "SpaceDetail" }, "404": { description: NOT_FOUND } }
  /intents:
    get:
      summary: 인텐트 목록 거르기 (US2.6)
      parameters:
        - { name: orgKey, in: query, schema: { type: string } }
        - { name: projectKey, in: query, schema: { type: string } }
        - { name: spaceKey, in: query, schema: { type: string } }
        - { name: status, in: query, schema: { type: string } }
        - { name: scope, in: query, schema: { type: string } }
        - { name: harness, in: query, schema: { type: string } }
        - { name: from, in: query, schema: { type: string, format: date } }
        - { name: to, in: query, schema: { type: string, format: date } }
        - { name: page, in: query, schema: { type: integer, default: 1 } }
      responses: { "200": { description: "IntentSummary[] + meta.page (20개씩)" } }
  /intents/{intentKey}:
    get:
      responses: { "200": { description: "IntentDetail" }, "404": { description: NOT_FOUND } }
  /search:
    get:
      summary: 상단 검색 (US2.7) — 조직·프로젝트·팀·인텐트·사람
      parameters:
        - { name: q, in: query, required: true, schema: { type: string, minLength: 1, maxLength: 200 } }
      responses: { "200": { description: "SearchHit[]" } }
components:
  schemas:
    OrgSummary:
      type: object
      required: [orgKey, name, host, isUnassigned, projectCount, intentCount]
      properties:
        orgKey: { type: string, description: "host/org (예: github.com/platform-team). 미분류는 'unassigned'" }
        name: { type: string }
        host: { type: string, nullable: true }
        isUnassigned: { type: boolean }
        projectCount: { type: integer }
        intentCount: { type: integer }
    ProjectSummary:
      type: object
      required: [projectKey, name, orgKey, orgSource]
      properties:
        projectKey: { type: string, description: "정규화한 원격 주소 또는 실제 경로 (ADR-005)" }
        name: { type: string }
        orgKey: { type: string }
        orgSource: { type: string, enum: [auto, admin] }
        harnesses: { type: array, items: { type: string, enum: [claude, kiro, codex, cursor, opencode, copilot, unknown] } }
        spaceCount: { type: integer }
        intentCount: { type: integer }
    ProjectDetail:
      allOf:
        - $ref: "#/components/schemas/ProjectSummary"
        - type: object
          properties:
            repositories: { type: array, items: { type: string } }
            sources: { type: array, items: { type: object, properties: { sourceId: { type: string }, kind: { type: string, enum: [local, git-hosting] }, role: { type: string, enum: [primary, standby] } } } }
            spaces: { type: array, items: { $ref: "#/components/schemas/SpaceSummary" } }
    SpaceSummary:
      type: object
      required: [spaceKey, projectKey, name, intentCount]
      properties:
        spaceKey: { type: string, description: "projectKey + '/' + 스페이스 이름 (FR2.6)" }
        projectKey: { type: string }
        projectName: { type: string }
        name: { type: string }
        intentCount: { type: integer }
    SpaceDetail:
      allOf:
        - $ref: "#/components/schemas/SpaceSummary"
        - type: object
          properties:
            orgKey: { type: string }
            intents: { type: array, items: { $ref: "#/components/schemas/IntentSummary" } }
    IntentSummary:
      type: object
      required: [intentKey, spaceKey, label, scope, status]
      properties:
        intentKey: { type: string, description: "spaceKey + '/' + 기록 폴더 이름" }
        spaceKey: { type: string }
        label: { type: string }
        scope: { type: string }
        status: { type: string, description: "인텐트 목록의 status 값 그대로 (예: in-flight)" }
        currentStage: { type: string, nullable: true }
        startedAt: { type: string, format: date-time }
        harness: { type: string }
    IntentDetail:
      allOf:
        - $ref: "#/components/schemas/IntentSummary"
        - type: object
          properties:
            phaseProgress: { type: object, additionalProperties: { type: string, enum: [Pending, Active, Verified, Skipped] } }
            projectKey: { type: string }
            orgKey: { type: string }
    SearchHit:
      type: object
      required: [kind, key, label]
      properties:
        kind: { type: string, enum: [org, project, space, intent, person] }
        key: { type: string }
        label: { type: string }
        context: { type: string, description: "소속 경로 (예: 조직 › 프로젝트)" }
```

- 키 안의 `/`는 경로에 넣을 때 URL 인코딩한다.
- 조직별 인텐트 수의 합(미분류 포함)은 `intentCount`와 같아야 한다(FR2.5).
- **U3 기능 설계에서 더함 (더하는 변경)**: 경로 `GET /intents/facets`(거르기 선택지). `OrgSummary.displayName`(같은 이름 조직 구분, U3 BR16.6)·`kind`(auto | admin | unassigned). `ProjectDetail.autoOrgKey`·`unassignedReason`(no-remote | mixed-orgs). `/dashboard`의 `unassignedProjectCount`. 마지막 쪽을 넘는 `page`는 200 + 빈 목록.

## C3 출처·설정·다시 읽기 API (U2)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas internal API — sources and settings, version: v1 }
paths:
  /sources:
    get:
      responses: { "200": { description: "Source[]" } }
    post:
      summary: 출처 등록 (US1.1, US1.2)
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required: [kind, location]
              properties:
                kind: { type: string, enum: [local, git-hosting] }
                location: { type: string, maxLength: 2048, description: "local이면 이 컴퓨터의 절대 경로, git-hosting이면 https:// 주소만" }
                tokenEnvVar: { type: string, pattern: "^AIDLC_ATLAS_[A-Z0-9_]+$", description: "토큰 값이 아니라 환경 설정 변수 이름 (NFR2). AIDLC_ATLAS_ 로 시작하는 이름만 받아, 관계없는 변수(예: 클라우드 자격 증명)가 실수로 전송되지 않게 함" }
      responses:
        "200": { description: "Source — 같은 등록이 이미 있어 그것을 돌려줌 (U2에서 더함)" }
        "201": { description: "Source" }
        "400": { description: "INVALID_INPUT (details.reason: invalid-path | not-found | no-aidlc-records | invalid-url | invalid-token-var). query·fragment가 든 주소도 invalid-url. git-hosting의 https 아닌 주소(file://, ssh, http)와 사용자 정보가 든 주소(https://user:pw@...)는 invalid-url. 입력값은 화면에 남김 (AC1.1.5)" }
  /sources/{sourceId}:
    delete:
      responses: { "204": { description: 제거됨 }, "404": { description: NOT_FOUND } }
  /reload:
    post:
      summary: 다시 읽기 (US1.3)
      responses:
        "202": { description: "시작함. 끝나면 /status의 snapshotId가 바뀜" }
        "409": { description: "READ_IN_PROGRESS — '이미 읽는 중' (AC1.3.3)" }
  /settings:
    get:
      responses: { "200": { description: "Settings" } }
    put:
      requestBody:
        content:
          application/json:
            schema: { $ref: "#/components/schemas/Settings" }
      responses: { "200": { description: "Settings" }, "400": { description: INVALID_INPUT } }
components:
  schemas:
    Source:
      type: object
      required: [sourceId, kind, location, projectKey, role, status]
      properties:
        sourceId: { type: string }
        kind: { type: string, enum: [local, git-hosting] }
        location: { type: string }
        tokenEnvVar: { type: string, nullable: true }
        projectKey: { type: string, nullable: true }
        role: { type: string, enum: [primary, standby], nullable: true, description: "같은 프로젝트 키의 출처가 여럿이면 하나만 primary (R-03: 로컬 → Git 호스팅 순). 실패했거나 아직 읽지 않은 출처는 null" }
        status: { type: string, enum: [ok, failed, not-read-yet] }
        failureReason: { type: string, nullable: true, enum: [folder-missing, no-aidlc-records, auth-failed, timeout, unsupported-format, read-error] }
        lastReadAt: { type: string, format: date-time, nullable: true }
        failureMessage: { type: string, nullable: true, description: "실패의 세부 문장(인증서를 확인할 수 없음, 연결 실패, 다른 호스트로 이동, 저장소가 너무 큼 등). failureReason 값은 늘리지 않음 (U2 코드 생성에서 더함)" }
        registeredAt: { type: string, format: date-time, description: "등록 시각 (U2 코드 생성에서 더함)" }
    Settings:
      type: object
      properties:
        language: { type: string, enum: [ko, en], default: ko }
        theme: { type: string, enum: [light, dark], default: light }
        dataMode: { type: string, enum: [demo, real], default: demo }
        autoIntervalMinutes: { type: integer, minimum: 1, maximum: 1440, default: 5 }
```

- 토큰 값은 어떤 요청·응답·로그에도 나오지 않는다. 서버는 다시 읽기 때 `tokenEnvVar`의 값을 환경에서 읽기만 한다(AC1.2.4).
- `Source.status`·`failureReason`·`lastReadAt`은 읽기에서 나오는 값이고 저장하지 않는다(C16).
- `GET /settings` 응답은 `recoveredSections`(깨져서 새로 시작한 구역 파일 이름 목록, BR6.4 알림용)를 더 줄 수 있다(U2 코드 생성에서 더함, 더하는 변경).

## C4 사람·매핑표·조직 지정 API (U3)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas internal API — people and assignments, version: v1 }
paths:
  /people:
    get:
      summary: 사람 목록과 미확인 클론
      responses: { "200": { description: "{ people: Person[], unresolvedClones: CloneAttribution[] }" } }
  /people/mapping:
    get:
      responses: { "200": { description: "PeopleMapping" } }
    put:
      summary: 매핑표 저장 (US2.9) — 저장 중 꺼져도 이전 매핑표 유지 (C10)
      requestBody:
        content: { application/json: { schema: { $ref: "#/components/schemas/PeopleMapping" } } }
      responses: { "200": { description: "PeopleMapping" }, "400": { description: INVALID_INPUT } }
  /org-assignments:
    get:
      responses: { "200": { description: "OrgAssignment[]" } }
    put:
      summary: 미분류 프로젝트의 조직 지정 (US2.3)
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required: [projectKey, orgName]
              properties:
                projectKey: { type: string }
                orgName: { type: string, minLength: 1, maxLength: 100 }
      responses: { "200": { description: "OrgAssignment" }, "404": { description: NOT_FOUND } }
components:
  schemas:
    Person:
      type: object
      required: [personId, displayName, emails]
      properties:
        personId: { type: string }
        displayName: { type: string }
        emails: { type: array, items: { type: string } }
    CloneAttribution:
      type: object
      required: [cloneId, basis, isBot]
      properties:
        cloneId: { type: string, description: "감사 기록 파일 이름에서 .md만 뺀 전체 (예: 842f57d10c7d-09802b48e168). C14 정의" }
        personId: { type: string, nullable: true }
        basis: { type: string, enum: [mapping, git, unresolved] }
        isBot: { type: boolean }
        evidence: { type: string, description: "근거 (예: 최초 커밋 작성자 이메일)" }
    PeopleMapping:
      type: object
      properties:
        people: { type: array, items: { $ref: "#/components/schemas/Person" } }
        cloneLinks: { type: array, items: { type: object, required: [cloneId, personId], properties: { cloneId: { type: string }, personId: { type: string } } } }
        botOverrides: { type: array, items: { type: object, properties: { email: { type: string }, isBot: { type: boolean } } } }
    OrgAssignment:
      type: object
      required: [projectKey, orgKey, assignedAt]
      properties:
        projectKey: { type: string }
        orgKey: { type: string }
        assignedAt: { type: string, format: date-time }
```

- **U3 기능 설계에서 더함 (더하는 변경)**: 경로 `DELETE /org-assignments/{projectKey}`(자동으로 되돌리기), `DELETE /people/mapping`(데모 모드만, 데모 매핑표 처음으로). `PUT /org-assignments` 요청은 `{ projectKey, orgKey?, orgName? }`로 바뀜 — 둘 중 하나 필수, `orgKey`가 있으면 `orgName`은 무시(U3 BR16.3). `OrgAssignment.orgName`·`inSnapshot`. `PUT /people/mapping` 요청은 `{ mapping, baseUpdatedAt }`이고 저장된 `updatedAt`과 다르면 409 `CONFLICT`. `PeopleMapping.updatedAt`. `Person.origin`(mapping | git). `CloneAttribution.projectKey`·`displayName`·`gitAuthors`. `GET /people` 응답에 `attributions`·`mergeSuggestions`(`{ normalizedName, personIds }`). 모드 전환 중(설정 모드 ≠ 스냅샷 모드) 지정·매핑표 PUT·DELETE는 409.

## C5 단계·의사결정 API (U4)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas internal API — stages and decisions, version: v1 }
paths:
  /intents/{intentKey}/stages:
    get:
      summary: 단계 실행 목록 (US3.1, US3.2)
      responses: { "200": { description: "StageRun[] (시간순)" }, "404": { description: NOT_FOUND } }
  /intents/{intentKey}/events:
    get:
      summary: 의사결정 이벤트 (US2.10, US2.12) — 그래프·피드·표 보기의 원시 데이터
      parameters:
        - { name: stage, in: query, schema: { type: string } }
        - { name: personId, in: query, schema: { type: string } }
      responses: { "200": { description: "DecisionEvent[] (시간순)" } }
  /decisions/search:
    get:
      summary: 의사결정 찾기 (US2.11) — 최신순, 1초 안 (NFR1)
      parameters:
        - { name: q, in: query, schema: { type: string, maxLength: 200 } }
        - { name: personId, in: query, schema: { type: string } }
        - { name: orgKey, in: query, schema: { type: string } }
        - { name: projectKey, in: query, schema: { type: string } }
        - { name: spaceKey, in: query, schema: { type: string } }
        - { name: stage, in: query, schema: { type: string } }
        - { name: kind, in: query, schema: { type: string } }
        - { name: from, in: query, schema: { type: string, format: date-time } }
        - { name: to, in: query, schema: { type: string, format: date-time } }
        - { name: page, in: query, schema: { type: integer, default: 1 } }
      responses: { "200": { description: "DecisionEvent[] + meta.page" } }
  /decisions/recent:
    get:
      parameters: [ { name: limit, in: query, schema: { type: integer, default: 5, maximum: 50 } } ]
      responses: { "200": { description: "DecisionEvent[]" } }
components:
  schemas:
    StageRun:
      type: object
      required: [stageRunId, intentKey, stage, startedAt, outcome]
      properties:
        stageRunId: { type: string, description: "intentKey + stage + 시작 시각" }
        intentKey: { type: string }
        stage: { type: string }
        startedAt: { type: string, format: date-time }
        awaitingApprovalAt: { type: string, format: date-time, nullable: true }
        completedAt: { type: string, format: date-time, nullable: true }
        outcome: { type: string, enum: [in-progress, awaiting-approval, revising, approved, skipped] }
        outputs: { type: array, items: { type: object, properties: { path: { type: string }, kind: { type: string, enum: [document, unit, code] } } } }
    DecisionEvent:
      type: object
      required: [eventId, intentKey, stage, kind, occurredAt, actorKind]
      properties:
        eventId: { type: string, description: "sourceId + 감사 기록 파일 + 항목 순번 (안정적, C9)" }
        intentKey: { type: string }
        stage: { type: string }
        kind: { type: string, enum: [question, answer, awaiting-approval, approved, changes-requested, review, finding-disposition] }
        occurredAt: { type: string, format: date-time }
        actorKind: { type: string, enum: [human, ai-reviewer, agent], description: "R-06: 그래프의 AI 회색 레인 판정 (FR7.1)" }
        cloneId: { type: string, nullable: true }
        personId: { type: string, nullable: true }
        personBasis: { type: string, enum: [mapping, git, unresolved] }
        reviewer: { type: string, nullable: true, description: "리뷰 이벤트의 리뷰어 이름" }
        questionText: { type: string, nullable: true }
        options: { type: array, items: { type: string } }
        answerText: { type: string, nullable: true, description: "사람의 답변 원문 그대로" }
        verdict: { type: string, nullable: true, enum: [READY, NOT-READY] }
        findingDispositions:
          type: array
          items:
            type: object
            properties:
              findingId: { type: string }
              disposition: { type: string, enum: [accepted-risk, fix-requested, rejected] }
              reason: { type: string }
        relatedOutputs: { type: array, items: { type: string } }
```

- 경과·대기 시간은 이 API가 계산해 주지 않는다. 화면과 U8이 C12의 시간 계산 모듈로 계산한다(ADR-002).
- **actorKind 판정 (U4 소유)**: 사건 종류와 필드로 정한다.
  - `human`: GATE_APPROVED, GATE_REJECTED, QUESTION_ANSWERED, QUESTION_REPLIED, SUMMARY_CONFIRMATION_RECORDED처럼 사람의 답(Person Reply, User Input, Feedback, Reply)을 담은 사건. 결정자는 그 감사 기록 파일의 cloneId로 찾는다.
  - `ai-reviewer`: REVIEW_COMPLETED(Reviewer 필드의 이름을 레인 이름으로 씀).
  - `agent`: 그 밖의 사건(STAGE_STARTED, STAGE_AWAITING_APPROVAL, DECISION_RECORDED, SUBAGENT_* 등). 그래프에서는 레인을 만들지 않고 단계 구간의 경계로만 쓴다.
- **질문 원문 (`questionText`, `options`)**: QUESTION_REPLIED의 Question·Options에서 가져오고, 없으면 DECISION_RECORDED의 Decision·Options를 쓴다(C14).

- **U4 기능 설계에서 바꾸거나 더함**: `StageRun.unit`·`phase`·`waitIntervals`·`codeChanges`(Construction은 단계 × 단위 실행). `DecisionEvent.unit`·`stageRunId`·`subkind`(question-reply, question-answered, summary-confirmation, plan-approval, gate, autonomous)·`letter`(A, R, a, D, RV)·`personKey`·`displayName`·`feedback`·`iteration`·`mergedReplyIds`, kind `answer-record`. `findingDispositions`는 `{ findingId, status(기록 원문), severity, artifact, note }`(실제 기록의 status 원문을 그대로, 데모 형식 note). 경로 `GET /intents/{intentKey}/outputs`, `GET /intents/{intentKey}/outputs/content?path=`(stageOutputs 안 경로만, 1MB), `GET /decisions/totals`(서버가 C12 모듈로 계산하는 유일한 예외). `/decisions/search`의 `from`·`to`는 날짜(이 컴퓨터 시간대), `kind`는 점 글자. `isBot`은 미확인 레인 근거 글자에만 쓴다. 자동 진행의 단위 끝 승인(`Autonomous: true`)은 사람의 결정으로 세지 않는다.
- **U4 코드 생성에서 더함 (더하는 변경)**: `WaitInterval.closedBy`(대기를 닫은 의사결정 eventId, 점선을 그릴 레인). `/stages`의 meta에 `checklist`·`hasAudit`. `Totals.unresolvedParticipants`. `DecisionEvent.isBot`·`dispositionsRaw`. `DecisionHit.context`. `OutputContent.size`. `IntentOutputs.paths`. 지적 처리(D) 점은 승인과 따로인 이벤트이며 eventId는 승인 eventId + `:D`. SKIP 단계는 StageRun을 만들지 않는다.

## C6 비용 API (U5)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas internal API — cost, version: v1 }
paths:
  /cost/summary:
    get:
      summary: 계층·기간별 비용 합계 (US3.3, US3.4)
      parameters:
        - { name: level, in: query, required: true, schema: { type: string, enum: [org, project, space, intent] } }
        - { name: key, in: query, schema: { type: string, description: "없으면 그 수준 전체" } }
        - { name: from, in: query, schema: { type: string, format: date } }
        - { name: to, in: query, schema: { type: string, format: date } }
      responses: { "200": { description: "CostSummary" } }
components:
  schemas:
    CostSummary:
      type: object
      required: [totalUsd, isEstimate, excludedIntentCount, roundingDiffUsd]
      properties:
        totalUsd: { type: string, pattern: "^\\d+\\.\\d{2}$", description: "USD 소수 둘째 자리 문자열 (부동소수 오차 방지)" }
        isEstimate: { type: boolean, const: true }
        excludedIntentCount: { type: integer, description: "비용 정보가 없는 인텐트 수 (FR8.3). 이유별 수는 excludedByReason" }
        roundingDiffUsd: { type: string, description: "모델별 반올림 합과 전체의 차이 (FR8.5)" }
        byModel: { type: array, items: { $ref: "#/components/schemas/Share" } }
        byAgent: { type: array, items: { $ref: "#/components/schemas/Share" } }
        rows:
          type: array
          items:
            type: object
            properties:
              key: { type: string }
              label: { type: string }
              usd: { type: string, nullable: true, description: "null이면 화면에 '정보 없음' (AC3.3.2)" }
    Share:
      type: object
      properties:
        name: { type: string }
        usd: { type: string }
        percent: { type: number }
```

- **U5 기능 설계에서 바꾸거나 더함 (더하는 변경)**: CostSummary에 `includedIntentCount`, `excludedByReason`(`unknown-harness`, `other-harness`, `no-completed-stage`, `no-cost-record` 수), `inProgressIntentCount`, `hasUnpriced`, `hasCostEver`, `agentRoundingDiffUsd`, `ranking`(순위 `{ rank, intentKey, label, context, usd, inProgress, hasUnpriced }`, 20개씩 `page`, `meta.page`). `roundingDiffUsd`는 모델별 차이이고 음수는 `-0.01`. `rows[]`에 `kind`(org·project·space·intent·stage)·`excludedIntentCount`·`inProgress`·`hasUnpriced`. `Share.usd`·`percent`는 모든 단계에서 가격 모름이면 null, `Share.partlyUnpriced`. `rows[].usd`는 줄 안 인텐트가 모두 정보 없음일 때만 null(기간에 없으면 `0.00`). `level` + `key` 없음 = 그 수준 전체(표 줄도 그 수준, 단 `level=intent`면 rows 비움), `key` 있음 = 그 하나(표 줄은 한 단계 아래, 인텐트는 단계별). 새 경로 `GET /cost/intents?keys=`(쉼표, 최대 50개, query 8,000자 이하) → `{ intentKey, status(has-cost | no-info), noInfoReason, usd, inProgress, hasUnpriced }[]`. meta에 `page = { page, pageSize, total }`, `timeZone`, `brokenCostFields`, `nonMonotonicCostStages`. 비용은 (클론, 단계)마다 마지막 STAGE_COMPLETED의 누적값만 센다(기록 도구가 단계 비용을 단계 이름 버킷에 누적해 다시 적음, Unit 필드는 열쇠 아님). U7·U8용 서버 함수 `costSummary({ level, key?, from?, to?, page? })`는 같은 모양을 센트 정수로 준다.
- **U5 코드 생성에서 더함 (더하는 변경)**: CostSummary에 `level`, `key`, `period { from, to }`. `/cost/intents` meta에도 `timeZone`·`brokenCostFields`·`nonMonotonicCostStages`. 분해가 없는 단계의 몫 이름은 `(구분 없음)`. 400 사유 글자: `from`·`to`의 `format`·`after-to`, `page`의 `range`, `keys`의 `count`·`empty`·`length`. 조직 key는 그 조직에 인텐트가 있어야 있는 것으로 본다(인텐트 없는 조직은 404, C11이 인텐트만 주므로). 인텐트가 하나도 없는 프로젝트·조직은 표 줄에 나오지 않고, 빈 팀은 `0.00` 줄이다.

## C7 거버넌스 API (U6)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas internal API — governance, version: v1 }
paths:
  /catalog:
    get:
      responses: { "200": { description: "CatalogEntry[]" } }
    post:
      requestBody: { content: { application/json: { schema: { $ref: "#/components/schemas/CatalogEntryInput" } } } }
      responses: { "201": { description: "CatalogEntry" }, "400": { description: "INVALID_INPUT (details.fields.name: required)" } }
  /catalog/{catalogId}:
    put:
      requestBody: { content: { application/json: { schema: { $ref: "#/components/schemas/CatalogEntryInput" } } } }
      responses: { "200": { description: "CatalogEntry" }, "404": { description: NOT_FOUND } }
    delete:
      summary: 삭제 (확인은 화면에서, AC4.1.3)
      responses: { "204": { description: 삭제됨 }, "404": { description: NOT_FOUND } }
  /plugin-status:
    get:
      summary: 프로젝트 × 플러그인 적용 현황 (US4.2) — 읽기 전용, 설치·설정 변경 API 없음 (FR9.4)
      responses: { "200": { description: "PluginStatus[]" } }
  /projects/{projectKey}/versions:
    get:
      summary: 하니스별 현재 AI-DLC 버전 (C19 Must)
      responses: { "200": { description: "HarnessVersion[]" } }
  /intents/{intentKey}/version:
    get:
      summary: 인텐트별 추정 버전 (C19 Should)
      responses: { "200": { description: "IntentVersionEstimate" } }
  /documents:
    get:
      parameters:
        - { name: spaceKey, in: query, schema: { type: string } }
        - { name: intentKey, in: query, schema: { type: string } }
      responses: { "200": { description: "ReferenceDocument[]" } }
components:
  schemas:
    CatalogEntryInput:
      type: object
      required: [name, tool]
      properties:
        name: { type: string, minLength: 1, maxLength: 100 }
        tool: { type: string, maxLength: 100 }
        harnessAvailability: { type: object, additionalProperties: { type: boolean } }
        description: { type: string, maxLength: 2000 }
        docLink: { type: string, format: uri }
    CatalogEntry:
      allOf:
        - $ref: "#/components/schemas/CatalogEntryInput"
        - type: object
          required: [catalogId]
          properties: { catalogId: { type: string } }
    PluginStatus:
      type: object
      required: [projectKey, catalogId, harness, state]
      properties:
        projectKey: { type: string }
        catalogId: { type: string }
        harness: { type: string }
        state: { type: string, enum: [enabled, installed-disabled, not-applied, unknown], description: "R-05: FR9.2의 켜짐 / 설치됨·꺼짐 / 미적용 / 확인 불가" }
        installedHere: { type: boolean, nullable: true, description: "로컬 프로젝트에만. 상태 값이 아닌 덧붙임 표시" }
        reason: { type: string, nullable: true, description: "unknown일 때 이유" }
    HarnessVersion:
      type: object
      required: [projectKey, harness, harnessDir]
      properties:
        projectKey: { type: string }
        harness: { type: string }
        harnessDir: { type: string }
        frameworkVersion: { type: string, nullable: true, description: "null이면 '버전 정보 없음'" }
    IntentVersionEstimate:
      type: object
      required: [intentKey, basis]
      properties:
        intentKey: { type: string }
        versionAtStart: { type: string, nullable: true }
        versionAtEnd: { type: string, nullable: true }
        isEstimate: { type: boolean, const: true }
        basis: { type: string, description: "근거 (예: 인텐트 시작 전 마지막 버전 표식 커밋)" }
    ReferenceDocument:
      type: object
      required: [documentId, spaceKey, title, kind]
      properties:
        documentId: { type: string }
        spaceKey: { type: string }
        title: { type: string }
        kind: { type: string }
        linkedIntents: { type: array, items: { type: string } }
        lastSyncedAt: { type: string, format: date-time, nullable: true }
```

- **U6 기능 설계에서 바꾸거나 더함 (더하는 변경)**: CatalogEntry에 `pluginIds`(하니스별 플러그인 ID, 없으면 이름으로 맞춤)·`updatedAt`. `GET /catalog`는 `{ entries, updatedAt, isDemoBase }`. 쓰기 본문은 `{ entry, baseUpdatedAt }`(다르면 409 `details.reason: stale-catalog`, 모드 전환 중 `mode-switching`), `DELETE /catalog/{id}?baseUpdatedAt=`, 데모 모드만 `DELETE /catalog?scope=demo-section`(데모 기본값으로 되돌리기). 400 사유: required, too-long, not-http-url, unknown-harness, duplicate, too-many. PluginStatus `state`에 `not-offered`(카탈로그가 그 하니스 제공 안 함), `matchedBy`(id·name), `pluginKey`, `reason` 열거값(no-harness-folder, settings-unreadable, unknown-harness, harness-unsupported), `reasonFile`, `clonesDiffer`(클론 여럿이면 하니스마다 로컬 우선·sourceId 순 대표 클론의 값). `GET /plugin-status?orgKey&projectKey&page`는 프로젝트 50행씩 `{ entries, rows: [{ projectKey, label, orgKey, cells }] }`(칸 줄은 짧은 키, pluginKey·matchedBy 없음) + `meta.page = { page, pageSize, totalRows }`, 칸 상세는 `GET /plugin-status/cell?projectKey&catalogId`. 400 사유에 control-char. CatalogEntryInput 상한을 줄임: description 500, docLink 500(ASCII, 사용자 정보 없음), pluginIds 값 100(ASCII). 400 사유에 has-credentials, not-ascii, contains-token. 새 경로 `GET /versions/summary` → `{ harness, frameworkVersion, projectCount, projectKeys }[]`. HarnessVersion에 `isOlder`·`newestVersion`(같은 하니스의 가장 높은 버전과 비교)·`stampUnreadable`·`clonesDiffer`. `/catalog` meta에 `droppedEntries`, 실제 모드의 demo-section 삭제는 400 `not-demo-mode`. `/intents/{key}/version`은 하니스마다 배열, `harness`, `basis`(history, history-after-start, current-only, none). ReferenceDocument에 `scope`(space·intents), `linkedIntents: { intentKey, label }[]`, `unresolvedLinks`. C9 HarnessRecord에 `disabledPlugins`(enabledPlugins에서 false인 키), enabledPlugins가 객체·배열이 아니면 ReadIssue. C10에 `catalog-demo` 구역(소유 U6, 저장소 `demo/plugin-catalog.json` 위에 얹음). C11에 `listProjects()`(projectKey, 표시 이름, orgKey, 조직 이름, sources: { sourceId, kind: local | git-hosting | demo }[]; 인텐트 없는 프로젝트 포함).

- **U6 코드 생성에서 더함 (더하는 변경)**: `/plugin-status` 행에 `orgName`, `summary { enabled, offered, unknownReason }`. 칸 줄 값은 짧은 코드(`s`: e 켜짐·d 설치됨·꺼짐·n 미적용·u 확인 불가·x 제공 안 함, `r`: nf 하니스 폴더 없음·su 설정 읽기 불가·uh 모르는 하니스·hu 아직 읽지 않는 하니스, `i`는 로컬 출처에만, `d`는 다를 때만 true). VersionGroup에 `projects[{ projectKey, label, orgName, isOlder }]`. ReferenceDocument에 `spaceName`·`projectKey`·`projectName`. 400 사유에 `type`, 토큰 안전망 400은 `fields: [{ reason: 'contains-token' }]`. `/plugin-status`의 없는 orgKey·projectKey는 404. 하니스 폴더가 없는 워크스페이스의 인텐트 버전은 `{ harness: 'unknown', basis: 'none' }`. C11 타입 `ProjectListing`·`ProjectSourceKind`, C10 소유 표 `SECTION_OWNERS`. 한계: 스냅샷은 프로젝트마다 주 출처의 워크스페이스 하나만 남기므로(U2 BR8.6) 지금 `clonesDiffer`는 늘 false다.

## C8 시연·보고 API (U7, U8)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas internal API — demo and reports, version: v1 }
paths:
  /demo/featured:
    get:
      summary: 시연 장면이 가리킬 대표 대상 (U7). 장면 정의(번호·막·화면·강조·메모)는 화면 안의 고정 데이터
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  featuredProjectKey: { type: string, nullable: true }
                  featuredIntentKey: { type: string, nullable: true }
                  featuredPersonId: { type: string, nullable: true }
  /reports/summary:
    get:
      summary: 기간 요약 (U8, US5.2). 경과 시간은 C12 모듈로 계산
      parameters:
        - { name: from, in: query, required: true, schema: { type: string, format: date } }
        - { name: to, in: query, required: true, schema: { type: string, format: date } }
        - { name: timeZone, in: query, required: true, schema: { type: string, description: "IANA 이름. 기간 경계 기준 (NFR8)" } }
      responses: { "200": { description: "PeriodSummary" }, "400": { description: INVALID_INPUT } }
  /analytics/{kind}:
    get:
      summary: Could 분석 (U8) — bottleneck | quality | org-comparison | rule-spread | tool-links
      parameters: [ { name: kind, in: path, required: true, schema: { type: string, enum: [bottleneck, quality, org-comparison, rule-spread, tool-links] } } ]
      responses: { "200": { description: "분석별 표 데이터 (Functional Design에서 확정)" } }
components:
  schemas:
    PeriodSummary:
      type: object
      required: [periodStart, periodEnd, timeZone, dataMode, generatedAt, metrics]
      properties:
        periodStart: { type: string, format: date }
        periodEnd: { type: string, format: date }
        timeZone: { type: string }
        dataMode: { type: string, enum: [demo, real] }
        generatedAt: { type: string, format: date-time }
        metrics:
          type: object
          properties:
            completedIntents: { type: integer }
            inFlightIntents: { type: integer }
            elapsedHours: { type: number }
            waitHours: { type: number }
            costUsd: { type: string }
            decisionCount: { type: integer }
        byOrg: { type: array, items: { type: object, additionalProperties: true } }
```

- 내보내기(PDF·CSV·Markdown·PNG)는 화면(브라우저)이 `PeriodSummary`로 만든다. 서버에 내보내기 API는 없다. CSV는 `=`, `+`, `-`, `@`로 시작하는 값 앞에 작은따옴표를 붙여 글자로 만든다(FR14.3).

- **U7 기능 설계에서 바꾸거나 더함 (더하는 변경)**: `/demo/featured` 응답에 `mode`(demo·real)·`basis`(config·auto·none)·`selfIncluded`(지금 출처에 이 저장소 자신이 있음). 샘플 모드는 저장소 `demo/demo-guide.json`(featuredProjectKey, featuredIntentKey), 실제 모드는 자동(사람 의사결정 수 + 비용 기록 5점). `featuredPersonId`는 늘 null. 화면 문구의 '데모'는 '샘플'로 부르되 API 값(`dataMode: demo`)과 구역·폴더 이름은 그대로. C13에 자리 `project.header.badges`(소유 u7-demo), U1 앱 틀 등록에 `splitPanel` 자리(더하기만).
- **U7 코드 생성에서 더함 (더하는 변경)**: 공유 계약 `src/shared/contracts/demo.ts` — `FeaturedTargets`, 응답 필드 순서 상수 `DEMO_REQUIRED_FIELDS`(mode, featuredProjectKey, featuredIntentKey, featuredPersonId, basis, selfIncluded), `FEATURED_BASES`, `DemoGuideConfig`(schemaVersion 1), key 길이 상한 `MAX_DEMO_GUIDE_KEY_LENGTH = 4096`, 역할 목록 `ROLE_IDS`(none, executive, team-lead, adoption, auditor, developer). `/demo/featured`는 GET만, querystring 없음. 스냅샷이 5번 넘게 어긋나면 409 `READ_IN_PROGRESS`. 자동 결과는 snapshotId 한 칸에 캐시하고, 화면은 `dataVersion|dataMode`마다 한 번 받는다.
- **U8 코드 생성에서 더함 (더하는 변경)**: 공유 계약 `src/shared/contracts/reports.ts` — `REPORT_PRESETS`, `ANALYTICS_KINDS`, `PERIOD_ANALYTICS`(bottleneck, quality), 날짜 한계 `REPORT_MIN_DATE`·`REPORT_MAX_DATE`, `MAX_TIME_ZONE_LENGTH`(64)·`TIME_ZONE_PATTERN`, 응답 필드 순서 상수 `REPORT_REQUIRED_FIELDS`, 날짜 도우미(`addDays`, `mondayOf`, `monthEndOf`, `reportPresetRange`, `dateInZone`), 응답 meta `ReportMeta` = C1 Meta + `timeZone`(+ 요약의 `defaultPeriod`). 400 응답은 `details.fields: [{ field }]`만(값 없음), 모르는 query 이름은 field `query`. U7 입구 `loadReportPeriod(appRoot, logger)`.
- **U8 기능 설계에서 바꾸거나 더함**: `/reports/summary`의 `from`·`to`·`timeZone`은 선택으로 느슨하게 한다. from·to는 둘 다 있거나 둘 다 없어야 하며, 없으면 서버가 처음 기간(실제 모드 지난주, 샘플 모드 샘플 기준 기간)을 쓰고 meta.defaultPeriod로 알린다. timeZone은 주면 서버 시간대(meta.timeZone)와 같아야 하고, 다르면 400 INVALID_INPUT(field timeZone)이다. U5 비용과 같은 날짜 경계를 쓰기 위해서다. 서버 시간대는 U5 `CostLedger.timeZone` 하나에서 나와 U4·U8이 같은 값을 쓰며, 화면은 성공 응답의 meta.timeZone으로만 안다(오류 응답에는 meta가 없음). 기간은 [from 00:00, to 다음 날 00:00)이고, 00:00이 없는 날은 그날의 첫 유효 시각이다. 스키마의 `periodStart`·`periodEnd`·`timeZone` 세 칸은 `period: { from, to, timeZone }` 하나로 묶는다(startMs·endMs는 응답에 없음). 샘플 기준 기간은 U7이 `demo/demo-guide.json`의 선택 필드 `reportPeriod`를 읽어 입구 함수 `loadReportPeriod(appRoot, logger)`로 준다(`loadDemoGuide` 반환 모양은 그대로)(`DemoGuideConfig`에 선택 필드로 더함). PeriodSummary는 `metrics`를 `totals`로 부르고 `hasActivity`, `completedWithoutTime`을 더한다. meta에 `defaultPeriod`(`{ preset, from, to, basis: today | sample }`, 샘플 모드는 `demo/demo-guide.json`의 `reportPeriod`)를 둔다. `byOrg[]`의 줄은 `{ orgKey(U3 그대로, 미분류 = unassigned), orgName(U3 displayName), metrics }`로 정한다. 비용은 U5 `summary({ level: org, from, to })` 한 번으로 받는다. SummaryMetrics에 `costExcludedIntents`를 더하고, `costUsd`는 기간 안에 비용 정보가 없을 때 null이다. 시간 값은 반올림 전 숫자다. 경과·대기 시간은 서버가 C12로 계산한다(U4와 같은 단계 실행 정의: approved + 진행 중 실행을 기간으로 자름). 서버와 화면이 같은 언어(TypeScript)라 위 대안 계약은 쓰지 않는다. 분석 응답은 다음 넷이다.
  - `bottleneck` → `{ byStage, byOrg }`: BottleneckRow `{ group, key, label, closedWaits, avgWaitHours, openWaits, otherClosedWaits, changeRequests }`
  - `quality` → `{ granularity: week|month, buckets: { bucketStart, bucketEnd, reviews, notReady, findingsCritical, findingsMajor, findingsMinor, findingsOther }[], coverage: 'none' }`
  - `org-comparison` → `{ rows: { orgKey, orgName, intentCount, completedCount, completionRate, avgElapsedHours, pluginAdoptionRate, pluginLinesCounted, pluginLinesUnknown }[] }`
  - `rule-spread` → `{ groups: { text, spaces, spaceCount, firstLearnedAt, files }[], bySpace: { spaceKey, label, learnedCount }[] }`

  bottleneck·quality는 `from`·`to`를 선택으로 받고, 둘이 없으면 지금까지 전체를 센다. org-comparison·rule-spread에 `from`·`to`가 오면 400 INVALID_INPUT이다. `tool-links`는 이번 버전에 등록하지 않으며 404를 돌려준다(US5.9는 다음 인텐트로 넘김). 모든 경로에서 스냅샷이 5번 넘게 어긋나면 409 `READ_IN_PROGRESS`다. 응답에 사람 이름은 없다. 화면 라우트는 `/reports`(메뉴 '보고', 탭 다섯)다.

## C9 읽은 결과 스냅샷 (U2 → U3~U8)

서버 안 단위들은 기록 파일을 직접 읽지 않고 이 스냅샷만 읽는다(NFR11). 다시 읽기는 새 스냅샷을 다 만든 뒤 한 번에 바꿔 끼운다. 읽는 중에는 이전 스냅샷이 그대로 보인다(구성 요소 설계 리뷰 R-02).

```yaml
shared-schema: ReadSnapshot
owner: u2-ingestion
access: "getSnapshot(): ReadSnapshot — 읽기 전용, 호출한 쪽이 바꾸지 않음"
ReadSnapshot:
  snapshotId: string            # 바꿔 끼울 때마다 새 값
  readAt: datetime              # UTC
  dataMode: demo | real
  sources: SourceReadResult[]   # 출처별 결과 (primary만 레코드를 냄, R-03)
  workspaces: WorkspaceRecord[] # 프로젝트 하나 = 워크스페이스 하나
  issues: ReadIssue[]           # 읽지 못한 기록
SourceReadResult:
  sourceId: string
  projectKey: string | null
  role: primary | standby
  status: ok | failed
  failureReason: folder-missing | no-aidlc-records | auth-failed | timeout | unsupported-format | read-error | null
WorkspaceRecord:
  projectKey: string
  sourceId: string
  remotes: string[]             # 정규화 전 원래 주소 (잘못 합쳐진 경우 확인용)
  repositories: string[]        # repos.json 묶음이면 여럿  (U3이 record-reader에서 채움: 원래 주소·사용자 정보 제거, 정규화는 OrgDirectory)
  harnesses: HarnessRecord[]
  spaces: SpaceRecord[]
HarnessRecord:
  harness: string               # claude | kiro | codex | cursor | opencode | copilot | unknown
  harnessDir: string            # 예: .claude
  stamp: { frameworkVersion: string, distribution: string } | null
  stampHistory: { commit: string, committedAt: datetime, frameworkVersion: string }[]
  enabledPlugins: string[]      # 커밋된 하니스 설정
  selectedPlugins: string[]     # 하니스 데이터의 plugins 선택
  installedHere: string[] | null  # 로컬 출처에만, 이 컴퓨터 설치 기록
SpaceRecord:
  name: string
  rules: { file: org | team | project | phase, phase: string | null, heading: string, text: string, learnedAt: date | null }[]   # phase·learnedAt은 U2에서 더함
  documents: { documentId: string, title: string, kind: string, linkedIntentUuids: string[] | null, lastSyncedAt: datetime | null }[]   # 색인의 related_intent_ids(인텐트 UUID), null = 스페이스 전체 (U2에서 이름·뜻을 바로잡음)
  intents: IntentRecord[]
IntentRecord:
  dirName: string               # 예: 261029-org-aidlc-dashboard
  uuid: string | null
  slug: string
  scope: string
  status: string
  state: { stateVersion: integer, startedAt: datetime, currentStage: string | null, phaseProgress: map<string,string>, stageChecklist: { stage: string, mark: string }[] } | null
  auditEntries: AuditEntry[]    # 모든 감사 기록 파일의 항목, 시각순
  auditFiles: { file: string, cloneId: string, firstCommitAuthor: { name: string, email: string } | null }[]   # U2 코드가 authorUnknownReason(no-git | shallow | worktree | not-committed | git-timeout | git-unreadable)을 더함, U3 기능 설계에서 기록
  reviewCopies: { stage: string, unit: string | null, path: string }[]
  stageOutputs: { stage: string, unit: string | null, path: string, name: string }[]   # 단계 산출물 목록 (U2에서 더함, U4의 C5 StageRun.outputs 원천)
AuditEntry:
  recordId: string              # sourceId + ":" + 감사 기록 파일 상대 경로 + "#" + 항목 순번 (안정적)
  cloneId: string               # 감사 기록 파일 이름에서 .md만 뺀 전체 (C14)
  stage: string | null          # Stage 필드, 없으면 같은 파일의 바로 앞 STAGE_STARTED (C14)
  timestamp: datetime
  event: string                 # 예: STAGE_COMPLETED, GATE_APPROVED
  fields: map<string,string>    # "**이름**: 값" 줄 그대로, 원문 유지
ReadIssue:
  sourceId: string
  filePath: string
  line: integer | null
  reason: broken-line | unsupported-format | unreadable-file | invalid-marker | unsafe-path | duplicate-project | duplicate-intent   # 뒤 넷은 U1 기능 설계에서 더함 (더하는 변경)
```

- **식별자 안정성**: `recordId`는 같은 파일의 같은 항목이면 다시 읽어도 같다. 파일이 줄었거나 앞부분이 바뀌면 그 파일에서 나온 항목을 모두 버리고 처음부터 다시 만든다. 이 약속은 주 출처가 같을 때의 것이다. 주 출처가 승격으로 바뀌면 `recordId` 안의 `sourceId`가 바뀌어 id가 달라진다(U2 기능 설계 BR8.6에서 받아들임). `sourceId`는 `local-<해시>`·`git-<해시>` 모양이다.
- **바뀐 파일만**: 파일별 표식(크기·수정 시각·내용 요약)과 이어 읽기 위치는 U2 내부 상태다. 다른 단위는 알 필요가 없다.
- **해석 책임**: `fields`의 뜻(사건 종류별 필드, 비용 숫자 해석)은 쓰는 단위가 정한다. 예: U4가 `GATE_APPROVED`의 `Review Finding Dispositions`를, U5가 `STAGE_COMPLETED`의 `Cost USD`·`By Model`·`By Agent`를 해석한다.

## C10 관리 정보 저장 창구 (U2 → U3, U5, U6)

```yaml
shared-schema: SettingsStore
owner: u2-ingestion
operations:
  read(section: string) -> object | null
  write(section: string, value: object) -> void   # 임시 파일에 쓴 뒤 바꿔 끼움 (원자적)
sections:
  settings: u2-ingestion        # 언어, 테마, 데이터 모드, 자동 주기
  sources: u2-ingestion         # 등록 정보만 (kind, location, tokenEnvVar)
  org-assignments: u3-hierarchy-people
  people-mapping: u3-hierarchy-people
  org-assignments-demo: u3-hierarchy-people   # U3 기능 설계에서 더함: 데모 모드용 (U3 BR16.8)
  people-mapping-demo: u3-hierarchy-people    # U3 기능 설계에서 더함: 데모 모드용, 저장소 demo/people-mapping.json 위에 얹음 (U3 BR18.8)
  catalog: u6-governance
  catalog-demo: u6-governance       # U6 기능 설계에서 더함: 데모 모드용, 저장소 demo/plugin-catalog.json 위에 얹음 (U6 BR44.2)
rules:
  - 구역(section)마다 소유 단위가 하나다. 다른 단위의 구역을 쓰지 않는다
  - 값에는 토큰 값을 넣지 않는다 (환경 설정 변수 이름만)
  - 쓰기가 실패하면 이전 값이 남고 오류를 호출한 쪽에 돌려준다 (조용한 실패 금지)
```

## C11 계층·사람 조회 (U3 → U4, U5, U6, U8)

```yaml
shared-schema: DirectoryQuery
owner: u3-hierarchy-people
operations:
  intentContext(intentKey) -> { intentKey, spaceKey, projectKey, orgKey } | null
  listIntents(filter: { orgKey?, projectKey?, spaceKey?, from?, to? }) -> IntentSummary[]   # C2의 모양
  resolveClone(projectKey, cloneId) -> { personId: string | null, displayName: string | null, basis: mapping | git | unresolved, isBot: boolean }
  person(personId) -> Person | null    # C4의 모양
rules:
  - 키 모양은 C2를 따른다 (projectKey, spaceKey = projectKey/이름, intentKey = spaceKey/폴더 이름)
  - 결과는 C9의 같은 snapshotId 기준으로 계산한다
```

## C12 시간 계산 모듈 (U4 → U8, 화면)

경과·대기 시간 규칙을 한 곳에만 둔다(구성 요소 설계 리뷰 R-01). 의사결정 그래프를 그리는 화면과 기간 요약을 만드는 서버(U8)가 같은 모듈을 쓴다. 그래서 **서버와 화면은 같은 언어로 이 모듈을 함께 쓸 수 있어야 한다**(기술 스택 제약, 아래 열린 질문).

```yaml
shared-schema: TimeRules
owner: u4-decisions-time
kind: pure functions (입력이 같으면 출력이 같음, 시계·파일 접근 없음)
operations:
  participationSegments(stageRuns: StageRun[], events: DecisionEvent[]) -> Segment[]
  stageTotals(stageRuns: StageRun[], events: DecisionEvent[]) -> { stage: string, elapsedHours: number, waitHours: number }[]
  intentTotal(stageRuns: StageRun[], events: DecisionEvent[]) -> { elapsedHours: number, waitHours: number }
Segment:
  personKey: string             # personId, 미확인은 "unresolved", AI는 리뷰어 이름
  actorKind: human | ai-reviewer | agent
  stage: string
  start: datetime
  end: datetime
  type: work | wait             # work = 질문 받은 시각 또는 단계 시작 → 답한 시각, wait = 승인 대기 시작 → 결정
rules:
  - 진행 중인 단계의 끝은 호출한 쪽이 넘긴 기준 시각(now)으로 자른다 (모듈 안에서 시계를 읽지 않음)
  - 시간 단위 값은 소수 첫째 자리로 반올림해 보여주되 합계는 반올림 전 값으로 더한다
  - 단계 실행과 이벤트의 시각은 UTC다
```

- **U4 기능 설계에서 바꿈**: 세 함수에 `now` 인자를 받는다. `laneSummary` 추가. Segment에 `unit`. 미확인 personKey는 'unresolved:' + cloneId(클론별). 끝이 시작보다 이른 구간은 0.
- **U8 코드 생성에서 확인**: 아래 함수들이 `src/shared/time-rules/index.ts`에서 그대로 내보내진다(`WaitEntry`, `PeriodRunTotal` 타입 포함).
- **U8 기능 설계에서 더함 (더하는 변경)**: 기존 `runWaits`를 입구에서 내보내고, `waitEntries(run, now)` → `{ start, end, open, closedBy }[]`(runWaits와 같은 자르기·합치기 + 원본 열림·closedBy)를 더한다. 순수 함수 `periodRunTotal(run, now, startMs, endMs)` → `{ elapsedHours, waitHours, open }`를 더한다. skipped 실행은 0이고, 나머지는 runSpan과 runWaits(C12 규칙으로 합친 뒤)를 각각 [startMs, endMs)와 겹친 길이로 계산한다. `periodIntentTotal(runs, now, startMs, endMs)`도 더한다. approved 실행과 끝나지 않은 실행의 합이다. 기간이 모든 기록을 덮고 끝나지 않은 실행이 없으면 `intentTotal`과 같다. 기존 함수는 바꾸지 않는다. U8 기간 요약과 병목이 쓰며, 이 모듈은 계속 U4 소유다(R-01).

AC2.12.1(07:40 질문 → 08:50 답 → 09:45 승인: 실선 1.2h + 점선 0.9h, "경과 2.1h (대기 0.9h)")과 AC3.1.1(2.2h + 1.1h + 0.8h = 4.1h, 대기 1.6h)이 이 모듈의 기준 시험이다.

**대안 계약 (서버와 화면이 같은 언어가 아닐 때)**: NFR Design에서 기술 스택을 정할 때 이 조건을 확인한다. 만족하지 않으면 다음과 같이 바꾸고, 그 결정은 U4·U8을 만들기 전에 이 문서에 반영한다.
- C12는 화면 쪽 모듈로만 둔다.
- C8 `PeriodSummary.metrics`에서 `elapsedHours`·`waitHours`를 뺀다. 대신 `/reports/summary`가 기간 안 인텐트의 `StageRun[]`·`DecisionEvent[]`를 함께 돌려주고, 화면이 C12로 시간을 계산한다.
- 내보내기는 원래대로 화면에서 만든다.

## C13 화면 자리·라우트·API·문구 등록 (U1, U3 → U2~U8)

동시에 만드는 단위(U4·U5·U6, U7·U8)가 같은 파일을 고치지 않게 하는 약속이다(작업 단위 리뷰 R-01).

```yaml
shared-schema: Registrations
owners:
  app-shell: u1-walking-skeleton      # 메뉴, 경로 표시, 라우트 목록, 상단 표시줄 자리, 문구 묶음 틀
  number-slots: u3-hierarchy-people   # 대시보드 카드·상세 요약 칸의 자리
registration:
  - 각 단위는 자기 폴더 안에 자기 등록 파일 하나를 둔다: 라우트, 메뉴 항목, API 경로, 숫자 자리 채우기, 문구(ko/en)
  - 앱 틀은 단위 폴더의 등록 파일을 모아 붙인다. 새 단위를 더해도 앱 틀 파일을 고치지 않는다
  - 문구 키는 단위 이름으로 시작한다 (예: u5.cost.title). 같은 키를 두 단위가 쓰지 않는다
  - API 경로는 위 C2~C8의 소유 단위만 등록한다. 예외: C2의 기본 경로(/orgs, /orgs/{orgKey}/projects, /projects/{projectKey}/spaces, /spaces/{spaceKey}/intents, /intents(orgKey·projectKey·spaceKey·page 매개변수만), /intents/{intentKey})는 U1이 등록하고, U3이 시작할 때 그 등록과 코드를 U3 폴더로 옮겨 소유를 넘겨받는다. U3 이후에는 U1 폴더에 C2 경로가 남지 않는다
number-slots:
  dashboard.card.elapsed: u4-decisions-time
  dashboard.card.decisions: u4-decisions-time
  dashboard.recentDecisions: u4-decisions-time
  dashboard.card.cost: u5-cost
  project.summary.elapsed: u4-decisions-time
  project.summary.cost: u5-cost
  project.summary.pluginsEnabled: u6-governance
  project.summary.versions: u6-governance
  space.intentList.elapsed: u4-decisions-time
  space.intentList.participants: u4-decisions-time
  space.intentList.cost: u5-cost
  intentList.cost: u5-cost
  intent.detail.timeline: u4-decisions-time
  intent.detail.graph: u4-decisions-time
  intent.detail.outputs: u4-decisions-time
  intent.detail.feed: u4-decisions-time
  intent.detail.documents: u6-governance
  intent.detail.version: u6-governance
  search.footer.decisionSearch: u4-decisions-time
empty-slot:
  - 채우는 단위가 아직 없으면 그 자리는 보이지 않는다 (빈 칸이나 "0"을 보여주지 않음)
```

- U1은 문구 묶음의 틀(빈 ko/en 묶음)과 상단 표시줄 자리를 처음부터 만든다. U2는 그 자리에 데이터 모드·언어·마지막 읽기를 채운다(작업 단위 리뷰 R-02).
- **U7 코드 생성에서 더함 (더하는 변경)**: 숫자 자리 `project.header.badges`(소유 u7-demo, U3 프로젝트 상세 머리의 제목 바로 아래, context `{ projectKey, sourceIds }`). 앱 틀 등록 `UnitRegistration.splitPanel?: { component, header }`(패널이 열렸을 때만 그 요소를 `AppLayout`에 넘김, 등록 단위가 하나면 그것)과 `UnitRegistration.provider?: ComponentType<{ children }>`(앱 틀이 자기 상태 안에서 라우트 화면을 감쌈). 앱 틀 상태 `ShellState.splitPanel`(open, size, position, 라우트가 바뀌어도 유지)과 단위용 훅 `useSplitPanel()` → `{ isOpen, open, close }`. U7은 샘플 모드 안내 줄을 기존 `useNotices` 자리(상단 막대 바로 아래 알림 줄)로 그린다.
- **U8 코드 생성에서 더함 (더하는 변경)**: 라우트 `/reports`와 메뉴 '보고'(U8 등록, 앱 틀 C13 자리만 씀). 숫자 자리는 쓰지 않는다.

## C14 AI-DLC 2.x 기록 읽기 계약 (External → U1, U2)

앱이 읽는 파일과 필드의 목록이다(Q6). 목록에 없는 파일·필드는 무시한다. 모든 파일은 읽기만 한다(FR1.7, NFR5). 2.x가 아닌 형식이나 해석할 수 없는 줄은 `ReadIssue`로 센다.

```yaml
shared-schema: AidlcRecordReadContract
owner: u2-ingestion
supported: "AI-DLC 2.x (상태 파일의 State Version 8 기준, 버전 표식의 frameworkVersion 2.*)"
workspace-root: "aidlc/ 폴더가 있는 곳. repos.json 묶음이면 묶음 루트"
files:
  - path: atlas-workspace.json (워크스페이스 루트, 이 앱이 정한 선택 파일)
    unit: u1
    read: [schemaVersion, remote, displayName]
    note: "있으면 remote가 Git origin보다 우선 (U1 기능 설계 BR2.1). 데모 워크스페이스와 원격이 없는 실제 워크스페이스용"
  - path: aidlc/spaces/<space>/intents/intents.json
    unit: u1
    read: [uuid, slug, dirName, scope, status]
  - path: aidlc/spaces/<space>/intents/<dirName>/aidlc-state.md
    unit: u1
    read:
      - "## Project Information: Scope, Start Date, State Version"
      - "## Phase Progress: <Phase>: <Pending|Active|Verified|Skipped>"
      - "## Stage Progress: '- [<mark>] <stage> — <EXECUTE|SKIP>' 줄"
    note: "**Project** 값(설명 미리보기)은 읽지 않는다. 설명 원문은 project-description.json에 있으나 이번 범위에서 쓰지 않음"
  - path: aidlc/spaces/<space>/intents/<dirName>/audit/<cloneId>.md
    unit: u2
    clone-id: "cloneId = 감사 기록 파일 이름에서 확장자 .md만 뺀 전체 (예: 842f57d10c7d-09802b48e168). 앞뒤 조각으로 나누지 않는다. C4·C9·C16의 cloneId도 모두 이 값이다"
    read:
      - "항목 경계: '## <제목>' 줄로 시작, '---' 줄로 끝"
      - "필드: '**<이름>**: <값>' 줄. 값 안의 '\\n'은 줄바꿈 표시로 원문 유지"
      - "모든 항목의 필수 필드는 Timestamp와 Event 둘뿐이다. 둘 중 하나라도 없거나 시각을 해석할 수 없으면 broken-line"
      - "Stage는 아래 '단계가 있는 사건'에만 필수다. 그 사건에 Stage가 없으면 broken-line"
      - "단계가 있는 사건: STAGE_STARTED, STAGE_AWAITING_APPROVAL, STAGE_REVISING, STAGE_COMPLETED, GATE_APPROVED, GATE_REJECTED, DECISION_RECORDED, QUESTION_ANSWERED, SUMMARY_CONFIRMATION_RECORDED, REVIEW_REQUESTED, REVIEW_COMPLETED"
      - "단계가 없어도 읽는 사건: QUESTION_REPLIED(Question, Reply, Options), SUBAGENT_DISPATCHED, SUBAGENT_COMPLETED, WORKFLOW_STARTED. 단계는 같은 감사 기록 파일에서 그 항목 바로 앞의 STAGE_STARTED로 정한다"
      - "그 밖의 사건(HUMAN_TURN, HOST_TURN, SENSOR_*, ARTIFACT_*, PHASE_*, PRACTICES_*, MEMORY_*, SESSION_*, ERROR_LOGGED 등)과 모르는 사건 이름은 '무시'다. 읽지 못한 기록으로 세지 않는다"
      - "질문 원문과 선택지는 QUESTION_REPLIED의 Question·Options에서 가져온다. DECISION_RECORDED의 Decision·Options는 QUESTION_REPLIED가 없을 때의 대신이다"
      - "STAGE_COMPLETED 비용 필드: Tokens In, Tokens Out, Cache Read, Cache Write, Cost USD, By Model, By Agent (Claude Code만)"
      - "GATE_APPROVED: User Input, Person Reply, Message Id, Review Finding Dispositions(JSON)"
      - "GATE_REJECTED: Feedback, Message Id"
      - "QUESTION_ANSWERED: Details, Person Reply, Message Id"
      - "REVIEW_COMPLETED: Reviewer, Iteration, Verdict"
    append-only: "뒤에 이어 쓰이는 파일로 보고 지난 위치부터 이어 읽음. 끝이 잘린 마지막 항목은 이번에 세지 않음"
    git: "이 파일을 처음 커밋한 작성자 (사람 연결, ADR-006)"
  - path: "aidlc/spaces/<space>/intents/<dirName>/<phase>/<stage>/reviews/review-NN.md, construction/<unit>/<stage>/reviews/review-NN.md"
    unit: u2
    read: "리뷰 사본(커밋됨). 엔진 내부 리뷰 기록(.aidlc-engine/)은 커밋되지 않으므로 읽지 않음"
  - path: "aidlc/spaces/<space>/intents/<dirName>/<phase>/<stage>/*, construction/<unit>/<stage>/*"
    unit: u2
    read: "단계 산출물 목록(파일 이름, 경로, Construction이면 단위 이름). 내용은 화면에서 [열기]로만"
  - path: aidlc/spaces/<space>/memory/{org,team,project}.md, memory/phases/*.md
    unit: u2
    read: "## 제목 아래의 '- ' 줄 (학습 규칙은 '(learned YYYY-MM-DD)' 표시)"
  - path: aidlc/spaces/<space>/knowledge/documentkb/index.json
    unit: u2
    read: "문서 id, 제목, 종류, 연결된 인텐트, 마지막 동기화. 문서 본문(content.md)은 읽지 않음"
  - path: <harnessDir>/tools/data/aidlc-stamp.json
    unit: u2
    read: [frameworkVersion, distribution, harnessDir]
    git: "이 파일의 커밋 이력과 그때의 frameworkVersion (인텐트별 추정 버전)"
  - path: <harnessDir>/settings.json
    unit: u2
    read: [enabledPlugins]
  - path: <harnessDir>/tools/data/harness.json
    unit: u2
    read: [plugins]
  - path: "~/.claude/plugins/installed_plugins.json (이 컴퓨터, 로컬 출처에만)"
    unit: u2
    read: "설치된 플러그인 이름 목록"
u4-additions: "U4 기능 설계에서 더함 — 읽는 사건 UNIT_STARTED·UNIT_COMPLETED(Stage·Unit 필수)·PLAN_APPROVAL_RECORDED(Stage 필수)와 필드 Unit·Plan Target·Stages·Gate Scope·Autonomous. 상태 파일 Stage Progress의 '- [<표식>] <stage> — <EXECUTE|SKIP>' 줄과 '### <PHASE> PHASE' 묶음. construction/<unit>/code-generation/source-manifest.json의 writes 배열 길이만(산출물 내용 읽기의 유일한 예외). Options는 '['로 시작하면 JSON 배열, 아니면 쉼표 분해(빈 조각·공백으로 시작하는 조각이 있으면 한 덩어리)"
not-read:
  - "aidlc/.aidlc-sessions/ (기기별, 커밋 안 됨)"
  - ".aidlc-engine/ (커밋 안 됨)"
  - "active-space, active-intent 커서 (사람별)"
harness-dirs: ".claude, .kiro, .codex, .cursor, .aidlc. Claude 외 하니스의 정확한 위치는 U6 Functional Design에서 확인 (components.md 가정)"
```

## C15 Git 호스팅 (External → U2)

```yaml
interface: git over HTTPS
owner: u2-ingestion
operations:
  clone: "앱 전용 데이터 폴더 아래에 전체 이력으로 (최초 작성자 판정에 얕은 복제는 쓰지 않음)"
  fetch: "다시 읽기 때 갱신"
auth: "출처의 tokenEnvVar가 가리키는 환경 설정 변수 값을 요청 때만 씀. U2 기능 설계(Q3)에 따라 git 명령 대신 isomorphic-git을 쓰고, 토큰은 그 인증 콜백에서만 읽어 HTTP Basic 인증(사용자 이름 x-access-token, GitLab은 oauth2)으로 보냄. 저장소 주소·설정 파일·로그에는 넣지 않음. 자체 HTTP 클라이언트가 이동 응답을 직접 처리해, 다른 호스트로 넘어가면 따라가지 않고 실패로 끝냄"
timeout: "응답 없이 30초면 timeout으로 실패 (AC1.2.3, 무응답 한도). 출처 하나의 전체 한도는 5분, 동시 동기화는 3개까지. 다른 출처는 계속 읽음. 시작 때 첫 읽기는 네트워크를 쓰지 않음 (U2 BR11.1, BR12.3)"
errors:
  auth-failed: "인증 실패 (AC1.2.2)"
  timeout: "시간 초과"
  read-error: "그 밖의 실패. 메시지는 토큰이 지워진 뒤에 남김"
retry: "자동 재시도 없음. 다음 다시 읽기 때 다시 시도 (Q5)"
```

## C16 앱 전용 데이터 폴더 (U2 → 각 단위)

```yaml
shared-schema: AppDataFolder
owner: u2-ingestion (폴더와 파일 쓰기 방식), 각 구역은 C10의 소유 단위
location: "운영체제의 사용자 앱 데이터 위치 아래 aidlc-atlas/ (저장소 밖, NFR3). 사용자 계정만 읽기·쓰기 권한"
files:
  settings.json: { schemaVersion: 1, language, theme, dataMode, autoIntervalMinutes }
  sources.json: { schemaVersion: 1, sources: [ { sourceId, kind, location, tokenEnvVar } ] }
  org-assignments.json: { schemaVersion: 1, assignments: [ { projectKey, orgKey, orgName, assignedAt } ] }   # orgName은 U3 기능 설계에서 더함. 데모 모드는 org-assignments-demo.json, people-mapping-demo.json (같은 모양)
  people-mapping.json: { schemaVersion: 1, people: [], cloneLinks: [ { cloneId, personId } ], botOverrides: [] }   # cloneId는 C14 정의 (파일 이름 전체)
  catalog.json: { schemaVersion: 1, entries: [] }
  repos/: "Git 호스팅 출처의 내려받은 저장소"
rules:
  - "각 파일에 schemaVersion을 둔다. 모르는 필드는 읽을 때 무시하고 쓸 때 보존한다"
  - "읽은 결과(스냅샷)와 읽기 상태는 저장하지 않는다 (시작할 때 다시 읽음)"
  - "파일이 깨져 읽을 수 없으면 그 구역을 비운 채 시작하고 화면에 알린다. 깨진 파일은 지우지 않고 이름을 바꿔 둔다"
```

## 계약 소유 규칙

- **제공 단위가 소유한다 (Q3)**: 위 표의 Owner가 계약을 바꾼다. 쓰는 단위는 소유 단위에 바꿔 달라고 요청한다.
- **더하는 변경은 자유**: 응답에 필드를 더하는 것은 언제든 된다. 받는 쪽은 모르는 필드를 무시한다. 요청에 선택 필드를 더하는 것도 된다.
- **깨지는 변경은 함께**: 필드 삭제·이름 변경·값 목록 축소·필수 필드 추가는 소유 단위와 쓰는 단위를 같은 작업 단위(Bolt) 안에서 함께 바꾸고, 그 Bolt의 테스트가 양쪽을 모두 확인한다(Q4).
- **동시 개발 중 고정**: U4·U5·U6(또는 U7·U8)을 동시에 만드는 동안에는 C9·C10·C11·C13을 바꾸지 않는다. 바꿔야 하면 동시 진행을 멈추고 소유 단위(U2, U3)에서 먼저 바꾼다.
- **버전 (Q4)**: `/api/v1` 하나만 유지한다. 사내 AWS 웹앱으로 옮길 때(다음 인텐트) 바깥 공개 여부와 v2를 다시 정한다.
- **기록 형식이 바뀌면**: AI-DLC가 3.x 등으로 기록 형식을 바꾸면 C14만 고친다. 다른 단위는 C9만 보므로 영향을 받지 않는다(NFR11).

## 열린 질문

| Contract | Question | Blocks |
|---|---|---|
| C12 | 서버(U8 기간 요약)와 화면(그래프)이 같은 시간 계산 모듈을 쓰려면 둘이 같은 언어여야 한다. NFR Design에서 확인하고, 만족하지 않으면 C12의 "대안 계약"으로 바꾼다 | U4, U8 |
| C14 | Claude 외 하니스(Kiro, Codex, Cursor, opencode, Copilot)의 버전 표식·플러그인 설정 파일 위치와 이름 | U6 |
| C14 | 감사 기록 항목의 Timestamp가 같을 때의 순서(파일 안 순번으로 정렬하는지, 클론 파일 사이에서는 어떻게 하는지) | U4 |
| C8 | Could 분석(bottleneck, quality, org-comparison, rule-spread, tool-links)의 응답 모양. tool-links는 플러그인이 남길 링크 형식이 아직 없음 | U8 |
| C1 | 기본 포트 4780이 이미 쓰이고 있을 때의 동작(다른 포트로 띄우고 알릴지, 실패할지) | U1 |

## Assumptions & Open Questions

None.
