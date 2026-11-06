# 계약 요약 — 시각화 개선 인텐트

> 입력: `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(U9~U14와 연결 지점 표), `inception/domain-design/components.md`(엔티티 모양: TraceChain·TraceNode·CoverageGauge·TraceListRow·HeroMetric·PeriodDelta·ActivityHeatmap·DailyCostPoint·SemanticColor), `decisions.md`(ADR-002·004·005·006·007), `inception/requirements-analysis/requirements.md`(FR1.3~FR1.5, FR6.3·FR6.4, FR8.2, NFR1·NFR2·NFR6·NFR7·NFR8), `inception/refined-mockups/`(상태·빈 상태·쪽 나누기), `aidlc/spaces/default/codekb/aidlc-atlas/api-documentation.md`(C1~C14 지금 규칙), 이 단계의 `contract-design-questions.md`(Q1 A 새 경로로만 더함, Q2 A 트리는 펼칠 때마다 부름), 첫 리뷰(`reviews/review-01.md`, R-01~R-13)와 요청자의 변경 요청(리뷰 지적을 모두 반영).
>
> 모든 계약은 한 프로세스 안이다. **바깥에 여는 API는 없다**(`127.0.0.1`만, 인증 없음 — 지난 인텐트 그대로). 비동기 이벤트도 없다. 새 HTTP 경로는 모두 지금 C1 규칙(`/api/v1`, `{ data, meta }` 봉투, 오류 모양, Host/Origin 검사)을 따르고 **모두 `cache-control: no-store`**다(인텐트·조직·프로젝트 이름이나 지금 시각에 따라 바뀌는 값이 들어 있음). 새 응답 모양은 `src/shared/contracts/`의 새 파일(`trace.ts`, `metrics.ts`)과 기존 `cost.ts`·`reports.ts`·`hierarchy.ts`에 더하고, 지금처럼 `*_REQUIRED_FIELDS`를 둔다. 기록에서 온 글자는 화면이 글자로만 그린다(NFR2).

## 계약 목록

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C15 | U9 서버(TraceIndex) | U9 화면(TraceScreens) | 동기 HTTP `GET /intents/:intentKey/trace` | U9 |
| C16 | U9 서버(TraceIndex) | U9 화면(TraceScreens) | 동기 HTTP `GET /intents/:intentKey/trace/nodes` | U9 |
| C17 | U9 서버(TraceIndex) | U9 화면(메뉴 "추적") | 동기 HTTP `GET /trace/intents` | U9 |
| C18 | U9 RecordReader(`readIntentTrace`) | U9 TraceIndex | 모듈 문(`record-reader/index.ts`), 공유 모양 | U9 |
| C19 | U12 서버(ValueMetrics, U8) | U12 화면(히어로 자리) | 동기 HTTP `GET /metrics/hero` | U12 |
| C20 | U12(U4·U5 `index.ts`에 더하는 문), U13(U5 `daily`) | U12·U13 ValueMetrics, U13 CostLedger 경로 | 모듈 문, 공유 모양 | U12(U5 `daily`는 U13) |
| C21 | U13 서버(CostLedger, U5) | U13 화면(비용) | 동기 HTTP `GET /cost/daily` | U13 |
| C22 | U13 서버(ValueMetrics, U8) | U13 화면(보고 요약) | 동기 HTTP `GET /reports/trend` | U13 |
| C23 | U13 서버(ValueMetrics, U8) | U13 화면(보고 히트맵) | 동기 HTTP `GET /reports/activity` | U13 |
| C24 | U10(TimeRules 추가, `shared/time-rules/index.ts`) | U11, U12, U13 | 순수 함수 모듈, 공유 모양 | U10 |
| C25 | U10(VisualKit, 앱 틀 안) | U9, U11, U12, U13, U14 | 화면 모듈 가져오기(부품 props, 색 이름) | U10(아바타·스켈레톤 구현은 U14) |
| C26 | U10(U3 숫자 자리 표 `SLOT_OWNERS`) | U9, U11, U12 | C13 숫자 자리(자리 id + 문맥 키) | U10 |
| C27 | U11(인텐트 상세 주소) | U9 화면, U7 시연 가이드, U14 | 주소 query 계약(`?tab=`, `?focus=`) | U11 |
| C28 | U12(ValueMetrics 서버 모듈, U8 안) | U13 ValueMetrics 확장(C22·C23) | 모듈 문(U8 안 `value-metrics/index.ts`), 캐시 슬롯 | U12 |
| C29 | U14 서버(U3, 인텐트 진행률) | U14 화면(인텐트 목록·상세 머리) | 동기 HTTP `GET /intents/progress` | U14 |

- U14가 U12·U13 화면을 고치는 의존(unit-of-work-dependency.md)은 단위 사이 계약이 아니라 같은 화면 파일을 고치는 일이다. 그 화면이 쓰는 계약은 C19·C21~C23 그대로이고, U14는 C25 부품으로 모양만 바꾼다.

## 공통 정의

- **완료 인텐트**: `toStatusGroup(IntentSummary.status) === 'complete'`(지금 `src/shared/contracts/status-group.ts`의 공백 제거·소문자 규칙 그대로). C17 `completed`(U9)와 C29(U14)가 각자 이 공유 함수를 쓴다 — 서로 의존하지 않는다.
- **시간대**: 서버 시간대 하나(지금 `CostLedger.timeZone`·U8과 같은 값). 새 경로는 모두 `meta.timeZone`을 싣는다. `timeZone` 쿼리는 `/reports/summary`처럼 받고, 서버 시간대와 다르면 400이다.
- **모르는 쿼리 이름**: 지금 U8 경로처럼 400 `INVALID_INPUT`(details.fields만, 값은 되돌리지 않음).
- **글자 길이 상한**: `label` 500자, `upstreamId` 200자, `statusDetail` 300자. 넘으면 서버가 자르고 `truncated: true`를 단다.

## C15 인텐트 추적 보기

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas trace view (C15), version: v1 }
paths:
  /api/v1/intents/{intentKey}/trace:
    get:
      summary: 게이지(상태별 수 포함), 읽기 문제, 상위 줄과 그 바로 아래 한 층
      parameters:
        - { name: intentKey, in: path, required: true, schema: { type: string, maxLength: 4096 } }
      responses:
        '200':
          description: >
            추적 기록이 없으면 hasTrace=false이고 gauges의 수는 모두 0, roots는 빈 배열이다(오류 아님, FR1.7).
            파일·줄을 읽지 못해도 200이며 readIssues에 담는다(NFR6). cache-control no-store.
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  data: { $ref: '#/components/schemas/TraceView' }
                  meta: { $ref: '#/components/schemas/Meta' }
        '404': { description: 'NOT_FOUND — 지금 스냅샷에 없는 인텐트' }
        '409': { description: 'READ_IN_PROGRESS — 스냅샷이 계속 바뀜(기존 5번 재시도 규칙)' }
components:
  schemas:
    Meta:
      description: 기존 C1 Meta(dataMode, snapshotId, readAt, partial, failedSources). page 없음.
      type: object
    TraceView:
      type: object
      required: [intentKey, hasTrace, gauges, readIssueCount, readIssues, readIssuesTruncated, unknownValueCount, roots]
      properties:
        intentKey: { type: string }
        brokenCount: { type: integer, minimum: 0, description: 'U9 코드 생성에서 더함(선택 필드): 서로 다른 끊긴 기록 고리 수(BR91.6) — 탭 배지·요약 줄용' }
        hasTrace: { type: boolean }
        gauges:
          type: object
          required: [topFr, subFr, nfr]
          properties:
            topFr: { $ref: '#/components/schemas/FrGauge' }
            subFr: { $ref: '#/components/schemas/FrGauge' }
            nfr: { $ref: '#/components/schemas/NfrGauge' }
        readIssueCount: { type: integer, minimum: 0, description: '읽기 문제 전체 수(잘리지 않음)' }
        readIssues:
          type: array
          maxItems: 200
          description: 처음 200건. 화면 "읽기 문제 n"의 n은 readIssueCount + unknownValueCount
          items:
            type: object
            required: [filePath, reason]
            properties:
              filePath: { type: string, description: '인텐트 기록 폴더 기준 상대 경로(TraceIndex가 워크스페이스 기준 경로에서 인텐트 폴더 앞부분을 떼어 냄)' }
              line: { type: [integer, 'null'] }
              reason: { $ref: '#/components/schemas/TraceReadReason' }
        readIssuesTruncated: { type: boolean }
        unknownValueCount: { type: integer, minimum: 0, description: '형식은 읽혔지만 뜻을 모르는 status·verdict 수' }
        roots:
          type: array
          description: >
            상위 FR·NFR 줄 + 끝 묶음 셋(팀·계약 목표, 상위 NFR을 찾지 못한 상세 NFR, 스토리를 알 수 없는 인수 기준).
            각 상위 줄은 바로 아래 한 층의 children을 싣는다(아래 자식 규칙).
          items: { $ref: '#/components/schemas/TraceNodeView' }
    TraceReadReason:
      type: string
      description: '기존 ReadIssueReason 중 쓰는 값 + 이번에 더하는 값. 새 값도 읽기 상태 unreadableLines에 센다(UNREADABLE_REASONS에 더함)'
      enum: [unreadable-file, unsafe-path, broken-line, too-large, invalid-json, matrix-row-shape, too-many-files]
    FrGauge:
      type: object
      description: 'numerator = 코드·시험 연결, denominator = 전체 − 해당 없음 − 판정할 수 없음(FR1.3)'
      required: [numerator, denominator, notApplicable, cannotJudge, inProgress, broken]
      properties:
        numerator: { type: integer, minimum: 0 }
        denominator: { type: integer, minimum: 0 }
        notApplicable: { type: integer, minimum: 0 }
        cannotJudge: { type: integer, minimum: 0 }
        inProgress: { type: integer, minimum: 0 }
        broken: { type: integer, minimum: 0 }
    NfrGauge:
      type: object
      description: 'numerator = Met 줄, denominator = 판정 줄 전체(N/A·알 수 없는 판정 포함, FR1.3)'
      required: [numerator, denominator, notMet, unverified, notApplicable, unknown]
      properties:
        numerator: { type: integer, minimum: 0 }
        denominator: { type: integer, minimum: 0 }
        notMet: { type: integer, minimum: 0 }
        unverified: { type: integer, minimum: 0 }
        notApplicable: { type: integer, minimum: 0 }
        unknown: { type: integer, minimum: 0 }
    TraceNodeView:
      type: object
      required: [nodePath, kind, label, status, childCount, rollup]
      properties:
        nodePath: { type: string, maxLength: 512, description: 'C16 문법(아래). 같은 기록 내용이면 다시 읽어도 같은 값' }
        kind: { type: string, enum: [fr, sub-fr, story, component, unit, ac, br, nfr, nfr-detail, verdict, file, group] }
        upstreamId: { type: [string, 'null'], maxLength: 200, description: 'FR2.1, US2.1, AC2.1.2 같은 기록 ID(글자 그대로)' }
        label: { type: string, maxLength: 500, description: 기록 글자 그대로 }
        truncated: { type: boolean, description: 'label·upstreamId·statusDetail 중 하나라도 잘렸으면 true' }
        status: { type: string, enum: [linked, partial, broken, deferred, not-applicable, cannot-judge, in-progress, unknown, unit-not-found, met, not-met, unverified] }
        statusDetail: { type: [string, 'null'], maxLength: 300, description: '끊김의 단계 이름, 미룸·해당 없음의 target, 알 수 없는 원래 값' }
        unitName: { type: [string, 'null'] }
        fileKind: { type: [string, 'null'], enum: [code, test, other, null] }
        childCount: { type: integer, minimum: 0 }
        rollup:
          description: >
            이 줄의 합계 글자("일부 1/3", "이어짐 9/9", "충족 1/5")용. 서버가 FR1.3과 같은 분모 규칙으로 계산한다
            (FR 줄은 하위 FR·스토리 기준 연결/분모, NFR 줄은 판정 Met/전체). 합계가 뜻이 없는 줄(file, verdict 등)은 null.
          type: [object, 'null']
          required: [numerator, denominator]
          properties:
            numerator: { type: integer, minimum: 0 }
            denominator: { type: integer, minimum: 0 }
        children:
          type: array
          description: >
            자식 규칙(FR1.4): childCount ≤ 200이면 자식 전부, 200을 넘으면 처음 100개(나머지는 C16).
            C15에서는 상위 줄에만 있고, 그 자식 항목에는 children이 없다(한 층만).
          items: { $ref: '#/components/schemas/TraceNodeView' }
        nextOffset: { type: [integer, 'null'], description: 'children이 잘렸으면 다음 offset(100), 아니면 null' }
```

**status → 공통 색(C25) 대응**: `kind`가 `verdict`이거나 `nfr`·`nfr-detail`의 판정 줄이면 `met`·`not-met`·`unverified`·`not-applicable`을 `verdict.*`로, 그 밖은 `trace.*`로 바꾼다(`linked`→`trace.linked`, `unit-not-found`→`trace.unit-not-found`, `unknown`→`trace.unknown` 등). 바꾸는 함수는 U9 화면이 갖고 C25의 `SemanticMeaning`만 쓴다.

## C16 추적 줄 펼치기

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas trace nodes (C16), version: v1 }
paths:
  /api/v1/intents/{intentKey}/trace/nodes:
    get:
      summary: 한 줄의 자식(200개 이하면 전부, 넘으면 100개씩)
      parameters:
        - { name: intentKey, in: path, required: true, schema: { type: string, maxLength: 4096 } }
        - { name: path, in: query, required: true, schema: { type: string, maxLength: 512 }, description: C15·C16이 준 nodePath 그대로 }
        - { name: offset, in: query, required: false, schema: { type: integer, minimum: 0, default: 0 } }
      responses:
        '200':
          description: cache-control no-store. 응답의 children 항목에는 children이 없다(한 층만).
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  data:
                    type: object
                    required: [nodePath, children, total, nextOffset]
                    properties:
                      nodePath: { type: string }
                      children: { type: array, maxItems: 200, items: { $ref: 'C15#/components/schemas/TraceNodeView' } }
                      total: { type: integer, minimum: 0 }
                      nextOffset: { type: [integer, 'null'], description: '더 없으면 null([더 보기] 숨김)' }
                  meta: { type: object, description: 'C1 Meta(snapshotId 포함), page 없음' }
        '400': { description: 'INVALID_INPUT — path가 아래 문법에 맞지 않거나 offset이 음수·정수 아님' }
        '404': { description: 'NOT_FOUND — 인텐트가 없거나, 문법은 맞지만 지금 사슬에 그 줄이 없음' }
        '409': { description: 'READ_IN_PROGRESS' }
```

**nodePath 문법**

```yaml
shared-schema: nodePath (C15·C16)
grammar: 'segment ( "/" segment )*'
segment: 'kind ":" id [ "@" unit ]'
kind: 'C15 TraceNodeView.kind 값 중 하나'
id: 'pct(기록 ID 또는 파일 경로 또는 묶음 이름)'
unit: 'pct(단위 폴더 이름) — 단위별 기록 파일(construction/<unit>/…)에서 나온 줄에는 늘 붙인다(중복 여부와 상관없음)'
pct: 'encodeURIComponent 뒤 ! * '' ( ) 도 %21 %2A %27 %28 %29로 바꾼 값 — 결과 글자는 [A-Za-z0-9%._~-]뿐'
max_length: 512
long_form: >
  위 문법으로 만든 글자가 512자를 넘으면 그 줄의 nodePath는 'h:' + base64url(SHA-256(긴 글자)) (45자)이다.
  서버는 사슬을 만들 때 긴 글자 → 줄을 같이 색인해 두므로 h: 형식도 같은 규칙으로 찾는다. 같은 내용이면 같은 해시다.
examples:
  - 'fr:FR2/sub-fr:FR2.1/story:US2.1/ac:AC2.1.2@u12-dashboard-hero/file:src%2Fserver%2Fu8-reports-analytics%2Fhero.ts@u12-dashboard-hero'
  - 'group:team-targets/verdict:T-NFR6.22'
validation: '정규식 ^(h:[A-Za-z0-9_-]{43}|[a-z-]+:[A-Za-z0-9%._~-]+(@[A-Za-z0-9%._~-]+)?(/[a-z-]+:[A-Za-z0-9%._~-]+(@[A-Za-z0-9%._~-]+)?)*)$ 이고 512자 이하, kind는 정해진 값'
rules:
  - 순번이 아니라 기록 ID로 만든다. 같은 기록 내용이면 다시 읽어 스냅샷이 바뀌어도 같은 nodePath다.
  - 서버는 nodePath를 지금 사슬 안의 조회 키로만 쓴다. 파일 시스템에 닿지 않는다(ADR-004 보안).
  - 문법(validation)에 맞지 않으면 400, 맞지만 사슬에 없으면 404.
  - 같은 부모 아래 같은 kind·id·unit이 여러 기록 파일(같은 단위의 traceability.json 여럿)에서 나오면 한 줄로 합친다. 자식은 합집합, 상태는 가장 나쁜 쪽(끊김 > 알 수 없음 > 진행 중 > 미룸 > 이어짐 순). 그래서 형제 nodePath는 겹치지 않는다.
```

- **C1 `meta.page` 예외 이유**: 트리 자식은 C15에서 받은 줄 아래 이어 붙이는 것이라 "쪽 번호"가 없고, offset으로 이어 받는다.
- **다시 읽기 뒤**: 화면은 `meta.snapshotId`가 바뀐 것을 `dataVersion`으로 알면 C15를 다시 부르고, 펼쳐 둔 nodePath들(ID 기반이라 같음)을 다시 펼친다. 다시 펼치기에서 404가 난 줄만 접는다. 펼침 상태는 그대로 남는다.

## C17 인텐트별 추적 목록

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas trace list (C17), version: v1 }
paths:
  /api/v1/trace/intents:
    get:
      summary: 지금 데이터 모드의 모든 인텐트 추적 요약(한 번에 전체)
      responses:
        '200':
          description: >
            cache-control no-store. 쪽 나누기는 화면이 한다(시안 3절, 50줄). 인텐트 2,000개에서 줄 하나 약 200바이트라
            응답은 수백 KB다. 추적 기록이 없는 인텐트도 hasTrace=false 줄로 들어간다.
            정렬: 끊김 수 많은 순, 같으면 인텐트 이름순.
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  data:
                    type: array
                    items:
                      type: object
                      required: [intentKey, label, orgName, projectName, spaceName, hasTrace, completed, brokenCount]
                      properties:
                        intentKey: { type: string }
                        label: { type: string }
                        orgName: { type: [string, 'null'] }
                        projectName: { type: string }
                        spaceName: { type: string }
                        hasTrace: { type: boolean }
                        completed: { type: boolean, description: '공통 정의: IntentSummary.status = complete' }
                        topFr: { $ref: 'C15#/components/schemas/FrGauge' }
                        subFr: { $ref: 'C15#/components/schemas/FrGauge' }
                        nfrMet: { $ref: 'C15#/components/schemas/NfrGauge' }
                        brokenCount: { type: integer, minimum: 0 }
                  meta: { type: object, description: 'C1 Meta, page 없음' }
        '409': { description: 'READ_IN_PROGRESS' }
```

- **C1 `meta.page` 예외 이유**: 시안에서 정렬·쪽 나누기를 화면이 하기로 했고(2,000줄), 같은 응답을 캐시 하나로 쓴다. 성능 목표와 첫 요청 방식은 NFR 설계가 정한다(아래 열린 질문).

## C18 인텐트 하나의 추적 기록 읽기 (모듈 문)

```yaml
shared-schema: record-reader readIntentTrace (C18, src/server/record-reader/index.ts)
signature: >
  readIntentTrace(target: { sourceId, workspaceRoot, intentDirRelative }, options: { signal?: AbortSignal })
  : Promise<IntentTraceRecords>
rules:
  - target은 TraceIndex가 SnapshotStore의 IntentRecord에서 만든다. 요청에서 받지 않는다.
  - 읽는 경로는 intentDirRelative 아래 정해진 단계 폴더뿐(FR1.1 목록). 안전 fs(출처 루트 밖 실제 경로 거부 → unsafe-path, 읽기 전용).
  - 한도 - traceability.json 하나 1MB, build-and-test-summary.md 하나 2MB, 인텐트 하나에서 traceability.json 200개(넘으면 too-many-files 하나, 앞 200개만).
  - 인텐트 하나의 총 읽기 바이트 상한과 동시 파일 작업·시간 한도 값은 NFR 설계가 정한다(열린 질문). 그때까지 지금 reader 규칙(출처마다 동시 2개)을 같이 받는다.
  - 실패는 던지지 않고 issues에 담는다. signal이 끊기면 AbortError를 던진다(스냅샷 교체 때).
IntentTraceRecords:
  files:
    - relativePath: string          # 인텐트 기록 폴더 기준
      stage: string                 # 파일의 stage 값(없으면 폴더 이름)
      unit: string | null           # construction/<unit>/ 폴더 이름
      ids: [{ id, kind, of }]       # requirements-analysis만
      upstreamIds: string[]
      coverage: [{ id, status, target }]   # 글자 그대로, 모르는 필드는 버림
  matrix:
    relativePath: string | null
    rows: [{ lineNumber, targetId, source, expected, actual, evidence, owningStage, verdict }]
  unitFolders: string[]             # U9 기능 설계에서 더함: construction/ 아래 단위 폴더 이름(단계 이름 폴더 제외, 단위 단계 폴더가 하나 이상 있는 것, 이름순) — U{n} 짧은 이름 대응용
  issues: ReadIssue[]               # 기존 모양 { sourceId, filePath(워크스페이스 기준), line, reason }
  reason_values: 'C15 TraceReadReason과 같은 목록(기존 ReadIssueReason에 too-large·invalid-json·matrix-row-shape·too-many-files를 더함)'
```

## C19 히어로 지표

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas hero metrics (C19), version: v1 }
paths:
  /api/v1/metrics/hero:
    get:
      summary: 최근 8주 히어로 숫자 넷과 주별 점(지금 데이터 모드 전체)
      parameters:
        - { name: timeZone, in: query, required: false, schema: { type: string }, description: '서버 시간대와 같아야 함(공통 정의)' }
      responses:
        '200':
          description: 'cache-control no-store. meta.timeZone 포함. 사람 이름은 없음. 8주 = 오늘이 속한 주(partial)와 그 앞 7주'
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  data:
                    type: object
                    required: [weeks, metrics]
                    properties:
                      weeks:
                        type: array
                        minItems: 8
                        maxItems: 8
                        items: { type: object, required: [weekStart, partial], properties: { weekStart: { type: string, format: date }, partial: { type: boolean } } }
                      metrics:
                        type: array
                        minItems: 4
                        maxItems: 4
                        items:
                          type: object
                          required: [kind, value, numerator, denominator, points, emptyReason]
                          properties:
                            kind: { type: string, enum: [human-share, cost, trace-rate, automation-rate] }
                            value: { type: [number, string, 'null'], description: '비율 0~1, 비용은 "12.34" 문자열(U5 규칙), 분모 0이거나 비용 정보 없음이면 null' }
                            numerator: { type: [number, 'null'], description: '사람 대기 시간(h)·추적된 결정 수·자동 승인 수, 비용은 null' }
                            denominator: { type: [number, 'null'], description: '전체 경과(h)·사람 결정 수·승인 수, 비용은 null' }
                            points: { type: array, minItems: 8, maxItems: 8, items: { type: [number, string, 'null'] } }
                            emptyReason: { type: [string, 'null'], enum: [no-runs, no-human-decisions, no-approvals, no-cost-ever, null] }
                            isEstimate: { type: boolean, description: 비용만 true }
                  meta: { type: object }
        '400': { description: 'INVALID_INPUT — 모르는 쿼리, 다른 시간대' }
        '409': { description: 'READ_IN_PROGRESS' }
```

- **캐시 키**: (snapshotId, 사람 매핑 버전, 오늘이 속한 주의 시작 날짜). 같은 주 안에서 진행 중 단계의 경과는 요청 때마다 "지금"까지로 계산한다(지난 U8 기간 경과와 같은 방식). 캐시 없음 1초 목표는 NFR 설계에서 측정한다.

## C20 ValueMetrics가 쓰는 U4·U5 문 (모듈 문)

```yaml
shared-schema: value-metrics inputs (C20)
u4-decisions-time/index.ts (U12가 더함):
  add: >
    DecisionIndex.view().scopeRuns(intentKeys?): readonly StageRun[]
    DecisionIndex.view().scopeEvents(intentKeys?): readonly DecisionEvent[]
    # (U13 기능 설계에서 지움) DecisionIndex.view().scopeAuditTimes — 두지 않음
    # U13 기능 설계에서 바꿈: U8 안 새 모듈 calc/inputs.ts가 지난 intentsOf·auditTimesOf를 내보내고 ReportsAnalytics·ValueMetrics가 함께 쓴다. scope().auditTimes = 인텐트별 Map<intentKey, Float64Array>(오름차순). U4 변경 없음
    isHumanDecision   # 이미 u4 index.ts에서 내보내는 함수를 그대로 씀
  rules:
    - 기존 StageRun·DecisionEvent 모양 그대로(C5). 사람 여부는 기존 isHumanDecision.
    - 기존 응답·합계 값은 바뀌지 않는다(NFR7).
u5-cost/index.ts:
  add_by_U12: 'CostLedger.weekly(weekStarts: string[], lastDay: string): Promise<{ snapshotId, hasCostEver: boolean, weeks: { weekStart, usdCents, knownCount, unknownCount }[] }>   # 주 i = weekStarts[i]~그 주 일요일, 마지막 주는 lastDay까지. 포함 규칙은 summary({ level: org, from, to })와 같음(U12 기능 설계 BR88.5에서 모양을 정함)'
  add_by_U13: 'CostLedger.daily({ level, key, from?, to? }): Promise<DailyAnswer | null>   # summary와 같은 객체 쿼리. DailyAnswer = { daily: { from, to, clipped, hasCostEver, points }, view, timeZone, 범위 수 }. key를 모르면 null → 404 (U13 코드 생성에서 모양 확정)'
  rules:
    - 시간대 인수는 받지 않는다. CostLedger.timeZone(단일 출처)을 쓴다.
    - 단계가 끝난 날(서버 시간대) 기준, 아는 금액만, 센트 정수(기존 U5 규칙).
```

U5 `index.ts`를 U12와 U13이 함께 고치므로 나중 단위가 먼저 들어간 `main` 위에서 다시 검사한다(unit-of-work-dependency.md 규칙).

## C21 날짜별 비용

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas daily cost (C21), version: v1 }
paths:
  /api/v1/cost/daily:
    get:
      parameters:
        - { name: level, in: query, required: true, schema: { type: string, enum: [org, project, space, intent] } }
        - { name: key, in: query, required: false, schema: { type: string, maxLength: 4096 } }
        - { name: from, in: query, required: false, schema: { type: string, format: date } }
        - { name: to, in: query, required: false, schema: { type: string, format: date } }
      responses:
        '200':
          description: >
            cache-control no-store. 기간·범위 규칙은 기존 /cost/summary와 같다(기본 기간도 같음).
            points는 기간의 모든 날짜를 빠짐없이 싣는다(조밀, 비용이 없는 날은 usd "0.00").
            기간은 최대 366일. 기록이 하나도 없으면 hasCostEver=false(빈 상태 문구는 화면).
            U13 기능 설계 보충: 열린 끝은 from = 범위의 첫 단계 끝난 날, to = 오늘로 정하고, 366일을 넘으면 to에서 366일만 싣고 data.clipped=true(더하는 필드). from·to를 둘 다 주었는데 넘을 때만 400.
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: object
                    required: [level, key, from, to, clipped, hasCostEver, points]
                    properties:
                      level: { type: string, enum: [org, project, space, intent], description: '요청한 범위 수준(기존 /cost/summary와 같은 값)' }
                      key: { type: [string, 'null'] }
                      from: { type: [string, 'null'], format: date, description: '열린 끝을 채운 첫날. points가 없으면 null' }
                      to: { type: [string, 'null'], format: date, description: '열린 끝을 채운 마지막 날. points가 없으면 null' }
                      clipped: { type: boolean }
                      hasCostEver: { type: boolean }
                      points: { type: array, maxItems: 366, items: { type: object, required: [date, usd, knownCount, unknownCount], properties: { date: { type: string, format: date }, usd: { type: string }, knownCount: { type: integer }, unknownCount: { type: integer } } } }
                  meta: { type: object, description: 'meta.timeZone' }
        '400': { description: 'INVALID_INPUT — 기존 /cost/summary와 같은 검사 + 기간 366일 초과' }
        '404': { description: 'NOT_FOUND — 모르는 key(기존 /cost/summary와 같음)' }
        '409': { description: 'READ_IN_PROGRESS' }
```

## C22 보고 증감과 주간 추이

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas report trend (C22), version: v1 }
paths:
  /api/v1/reports/trend:
    get:
      parameters:
        - { name: from, in: query, required: false, schema: { type: string, format: date } }
        - { name: to, in: query, required: false, schema: { type: string, format: date } }
        - { name: timeZone, in: query, required: false, schema: { type: string } }
      responses:
        '200':
          description: >
            cache-control no-store. 허용 쿼리는 from·to·timeZone뿐(모르는 이름은 400). 기간 규칙은 /reports/summary와 같다
            (둘 다 또는 둘 다 없음, 없으면 같은 기본 기간). current 값은 /reports/summary의 totals와 같은 계산이다.
            weekly 8주 = period.to가 속한 주와 그 앞 7주(월요일 시작, 서버 시간대). partial = 그 주가 기간 끝이나 지금에서 잘림(아직 안 끝난 주 또는 기간 끝에서 잘린 주, U13 기능 설계).
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: object
                    required: [period, previousPeriod, deltas, weekly]
                    properties:
                      period: { type: object, required: [from, to], properties: { from: { type: string, format: date }, to: { type: string, format: date } } }
                      previousHasData: { type: boolean, description: 'U13 기능 설계에서 더함: 직전 기간 끝이 범위의 첫 감사 기록보다 앞이거나 REPORT_MIN_DATE 앞이면 false(화면 "직전 자료 없음")' }
                      costHasUnpriced: { type: boolean, description: 'U13 기능 설계에서 더함: 지금·직전 비용에 금액 모름이 있음' }
                      previousPeriod: { type: [object, 'null'], required: [from, to], description: '직전 같은 길이 기간(같은 날 수). 직전 기간이 REPORT_MIN_DATE(2000-01-01) 앞에서 시작하면 null', properties: { from: { type: string, format: date }, to: { type: string, format: date } } }
                      deltas:
                        type: array
                        items:
                          type: object
                          required: [metric, current, previous, change, isNew]
                          properties:
                            metric: { $ref: '#/components/schemas/TrendMetric' }
                            current: { type: [number, string, 'null'], description: 'costUsd는 문자열, 비용 정보 없음이면 null' }
                            previous: { type: [number, string, 'null'] }
                            change: { type: [number, 'null'], description: '(current − previous) ÷ previous. previous가 0이거나 둘 중 하나가 null이면 null' }
                            isNew: { type: boolean, description: 'previous = 0이고 current > 0일 때만 true(null이 끼면 false)' }
                      weekly:
                        type: array
                        minItems: 8
                        maxItems: 8
                        items:
                          type: object
                          required: [weekStart, partial, metrics]
                          properties:
                            weekStart: { type: string, format: date }
                            partial: { type: boolean }
                            metrics:
                              type: object
                              description: 'TrendMetric 여섯 키 모두. 값 모양은 deltas.current와 같고, 그 주에 값이 없으면 null'
                              required: [completedIntents, inFlightIntents, elapsedHours, waitHours, costUsd, decisionCount]
                              additionalProperties: false
                  meta: { type: object, description: 'meta.timeZone' }
        '400': { description: 'INVALID_INPUT — /reports/summary와 같은 검사 + 모르는 쿼리' }
        '409': { description: 'READ_IN_PROGRESS' }
components:
  schemas:
    TrendMetric:
      type: string
      enum: [completedIntents, inFlightIntents, elapsedHours, waitHours, costUsd, decisionCount]
```

## C23 활동 히트맵

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas activity heatmap (C23), version: v1 }
paths:
  /api/v1/reports/activity:
    get:
      parameters:
        - { name: from, in: query, required: false, schema: { type: string, format: date } }
        - { name: to, in: query, required: false, schema: { type: string, format: date } }
        - { name: timeZone, in: query, required: false, schema: { type: string } }
        - { name: humanOnly, in: query, required: false, schema: { type: boolean, default: false } }
      responses:
        '200':
          description: >
            cache-control no-store. 허용 쿼리는 from·to·timeZone·humanOnly뿐. 기간 규칙은 /reports/summary와 같다.
            활동(humanOnly=false) = 범위 안 인텐트의 감사 기록 항목 하나(IntentRecord.auditEntries의 한 줄, 사람·AI·모든 사건 종류,
            FR6.4), 그 항목 시각의 칸에 센다. 감사 항목에는 행위자 종류가 없으므로,
            사람 활동(humanOnly=true) = 범위 안의 사람 결정 사건 하나(DecisionEvent 중 U4 isHumanDecision이 참인 것 —
            사람의 승인·변경 요청·답, 자동 승인 제외, 히어로 추적률과 같은 모집단), occurredAt의 칸에 센다.
            두 모집단이 다르다는 것을 화면 토글 옆 한 줄로 알린다("사람 활동 = 사람이 한 결정").
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: object
                    required: [period, humanOnly, cells, max, total]
                    properties:
                      max: { type: integer, description: '가장 큰 칸 값(모두 0이면 0)' }
                      period: { type: object, required: [from, to], properties: { from: { type: string, format: date }, to: { type: string, format: date } } }
                      humanOnly: { type: boolean }
                      cells:
                        description: '[요일 0=월 … 6=일][시 0~23] 활동 수, 서버 시간대 벽시계(NFR8, FR6.4 서머타임 규칙)'
                        type: array
                        minItems: 7
                        maxItems: 7
                        items: { type: array, minItems: 24, maxItems: 24, items: { type: integer, minimum: 0 } }
                      total: { type: integer, minimum: 0 }
                  meta: { type: object, description: 'meta.timeZone' }
        '400': { description: 'INVALID_INPUT — /reports/summary와 같은 검사 + 모르는 쿼리' }
        '409': { description: 'READ_IN_PROGRESS' }
```

## C24 시간 규칙 추가 (모듈 문)

```yaml
shared-schema: time-rules additions (C24, src/shared/time-rules/index.ts)
types:
  Interval: '기존 튜플 [start: number, end: number] (ms, end > start) — 기존 segments.ts·mergeIntervals와 같은 모양. 지금은 segments.ts 안 지역 타입이라 index.ts에서 내보낸다'
  inputs: '기존 RunInput·EventInput(Pick 타입)만 받는다'
add:
  humanWaitIntervals: >
    (runs: RunInput[], events: EventInput[], now: number) => Interval[]
    # 기존 runWaits의 승인 대기 구간 ∪ 질문 받음→답 구간(기존 participationSegments의 질문 대기 정의), 겹침은 기존 mergeIntervals로 하나로
  splitByWeeks: >
    (intervals: Interval[], weeks: { startMs: number }[], endMs: number) => number[]   # 주마다 겹치는 시간(ms)
  weekStartsOf: >
    (endInstant: number, timeZone: string, count: 8) => { weekStart: string, startMs: number, partial: boolean }[]
    # 월요일 0시 시작(서버 시간대), 마지막 주는 endInstant가 그 주 끝보다 앞이면 partial
  wallClockCell: >
    (instant: number, timeZone: string) => { weekday: 0..6, hour: 0..23 }
    # 서머타임으로 두 번 오는 시각은 같은 칸, 없는 시각은 생기지 않음
rules:
  - 순수 함수, 시계를 읽지 않음
  - 기존 함수의 결과는 바뀌지 않음(기존 시험 그대로 통과)
  - '기존 waitHours(대시보드·U8 "대기")는 승인 대기만 센다. 히어로 "사람을 기다린 시간"은 여기에 질문 답 대기를 더해 겹침을 한 번만 센 값이라, 같은 기간에서 waitHours 이상이다(FR2.1 Q1 A).'
```

## C25 공통 시각 부품 (화면 모듈 문)

```yaml
shared-schema: visual-kit (C25, src/web/app-shell/ 문)
exports:
  semanticColor: "(meaning: SemanticMeaning) => { graphic: string, text: string, glyph: string, labelKey: string }"
  SemanticMeaning: >
    phase.initialization | phase.ideation | phase.inception | phase.construction | phase.operation
    | trace.linked | trace.partial | trace.broken | trace.deferred | trace.not-applicable | trace.cannot-judge
    | trace.in-progress | trace.unknown | trace.unit-not-found
    | verdict.met | verdict.not-met | verdict.unverified | verdict.not-applicable | verdict.unknown
    | kind.A | kind.R | kind.a | kind.D | kind.RV | kind.autonomous | series.value | neutral
  modelAgentColor: "(index: number) => string   # 범주색 7~10, 16~20, 그 뒤는 neutral"
  components:
    HeroMetricCard: interaction-spec.md HeroMetricCard props
    Sparkline: "{ points: (number|null)[], currentWeekPartial: boolean, label: string }"
    TraceGauge: interaction-spec.md TraceGauge props
    StatusBadge: "{ meaning: SemanticMeaning, text: string }"
    DecisionKindBadge: "{ letter: A|R|a|D|RV, autonomous: boolean }"
    Avatar: "{ name: string | null, unresolved: boolean }   # 선언은 U10, 구현은 U14(그 전에는 이름 글자만 그리는 기본 구현)"
    Skeleton: "{ shape: card | row | chart, busyLabel: string }   # 선언은 U10, 구현은 U14(그 전에는 Cloudscape spinner)"
    MetricCard: "{ label, value, secondary?, href?, testids? }   # U14가 더함(더하는 변경, FR7.1). HeroMetricCard가 같은 틀 위에 스파크라인을 더함"
    RelativeTime: "{ instant: string | null, focusable?: boolean, testid? }   # U14가 더함(더하는 변경, FR8.3). now는 앱 틀의 공유 1분 틱(useNow)"
  format:
    formatDateTime: "(instant, language: ko|en, timeZone) => string"
    formatRelative: "(instant, now, language) => string"
rules:
  - 데이터를 부르지 않음. 앱 틀의 언어·테마·문구만 읽음(ESLint)
  - 토큰 값은 design-system-mapping.md 2절, 대비 시험이 지킴
  - 'Avatar·Skeleton은 U10이 이름과 props를 선언하고 기본 구현을 두며, U14가 같은 props로 구현을 바꾼다. C25 안의 예외는 이 둘뿐이다(props를 바꾸려면 U10 계약 변경). 전체 예외 목록은 아래 계약 소유 규칙.'
```

## C26 새 숫자 자리 (C13)

```yaml
shared-schema: number slots (C26, src/web/u3-hierarchy-people/slots.tsx)
SLOT_OWNERS_add:            # 지금 모양 그대로: 자리 id → 채우는 단위 이름(as const)
  'dashboard.hero': 'u8-reports-analytics'
  'intent.detail.trace': 'u9-traceability'
  'intent.detail.traceSummary': 'u9-traceability'
  'intent.detail.cost': 'u5-cost'        # U11 기능 설계에서 더함(요약 탭 비용 숫자, 기존 /cost/summary?level=intent)
  'dashboard.onboarding.demo': 'u7-demo' # U12 기능 설계에서 더함(안내 카드의 [시연 시작] 버튼 — U3 화면은 U7을 가져올 수 없음)
context_keys:               # NumberSlot을 그리는 쪽이 SlotProps.keys로 넘김(기존 방식)
  'dashboard.hero': {}
  'dashboard.onboarding.demo': {}
  'intent.detail.trace': { intentKey }
  'intent.detail.traceSummary': { intentKey }
  'intent.detail.cost': { intentKey }
rules:
  - 채우는 단위가 없으면 그리지 않음(기존 규칙). intent.detail.trace를 아무도 채우지 않으면 추적 탭을 숨김
  - 자리 부품은 자기 불러오기·빈·오류 상태를 스스로 그림(기존 자리와 같음)
```

## C27 인텐트 상세 주소

```yaml
shared-schema: intent detail URL (C27)
path: /intents/:intentKey
query:
  tab: summary | timeline | decisions | outputs | trace   # 모르는 값·없음 → summary, replaceState
  focus: first-A        # decisions 탭에서만 뜻이 있음(시연 장면 3), 탭을 바꾸면 지움
  existing: stage, unit, event, output   # 지난 U4 query 그대로 유지
consumers:
  - U9 목록 줄 → ?tab=trace
  - U7 장면 3 → ?tab=decisions&focus=first-A, 장면 4 → ?tab=timeline, 장면 6 → ?tab=outputs
  - U14 인텐트 목록 이름 → /intents/:intentKey (summary)
```

## C28 ValueMetrics 서버 모듈 (U8 안)

```yaml
shared-schema: value-metrics module (C28, src/server/u8-reports-analytics/value-metrics/index.ts)
owner: U12
exports:
  ValueMetrics: >
    class, U8의 기존 ReportsAnalytics 캐시 슬롯 옆에 snapshotId·매핑 버전 키 슬롯 하나
  scope(): '{ intentKeys: string[], runs: StageRun[], events: DecisionEvent[] }   # 지금 데이터 모드 전체(C20 문으로 얻음). U13이 auditTimes 필드를 더함(C23)'
  weekWindow: '(endInstant: number) => ReturnType<weekStartsOf>   # C24 weekStartsOf(서버 시간대, 8)'
  hero: '(now: number) => HeroMetrics   # C19 data'
consumers:
  - 'U13이 같은 모듈에 trend(period)·activity(period, humanOnly)를 더하며 scope()·weekWindow()를 쓴다(C22·C23).'
rules:
  - 'U13은 scope()에 auditTimes 필드를 더하는 것(더하는 변경) 말고는 scope()·weekWindow()·hero()의 기존 필드·뜻을 바꾸지 않는다. 바꾸려면 U12 계약 변경(같은 커밋에서 C19 쪽과 함께).'
  - 기존 U8 응답(/reports/summary, /analytics/*)의 값은 바꾸지 않는다(NFR7).
```

## C29 인텐트 진행률

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas intent progress (C29), version: v1 }
paths:
  /api/v1/intents/progress:
    get:
      summary: 목록 줄·상세 머리의 "✓ 완료 · 끝난 단계 n / m"(FR8.2), 지난 /cost/intents와 같은 일괄 로더 방식
      parameters:
        - { name: keys, in: query, required: true, schema: { type: string, maxLength: 8000 }, description: '쉼표로 나눈 intentKey, 50개까지' }
      responses:
        '200':
          description: 'cache-control no-store. 모르는 key는 결과에서 빠진다(오류 아님).'
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items:
                      type: object
                      required: [intentKey, completed, doneStages, totalStages]
                      properties:
                        intentKey: { type: string }
                        completed: { type: boolean, description: '공통 정의: status = complete' }
                        doneStages: { type: integer, minimum: 0, description: 'IntentRecord.stageChecklist에서 mark가 x 또는 X(지난 타임라인 MARK_STATUS와 같음)이고 mode가 SKIP이 아닌 줄 수. mode는 대소문자를 가리지 않고 비교' }
                        totalStages: { type: integer, minimum: 0, description: '같은 목록에서 mode가 SKIP(대소문자 무시)이거나 mark가 S 또는 s인 줄을 뺀 수(AC8.2.1). 목록이 없으면 doneStages·totalStages 모두 0이고 화면은 "✓ 완료"만 보인다' }
                  meta: { type: object }
        '400': { description: 'INVALID_INPUT — keys 비었거나 50개·8,000자 초과' }
```

- 계산은 U3 서버에서 한다(스냅샷의 `stageChecklist`). 상세 머리는 이미 받는 `/intents/:intentKey/stages`의 `meta.checklist`로 같은 규칙을 화면에서 세지 않고, 이 경로를 key 하나로 부른다(계산 위치를 한 곳으로).

## 오류·시간 한도·재시도

| 경계 | 오류 | 시간 한도 | 재시도 |
|---|---|---|---|
| 새 HTTP 경로(C15~C17, C19, C21~C23, C29) | 기존 C1: 400 `INVALID_INPUT`(details.fields만), 404 `NOT_FOUND`, 409 `READ_IN_PROGRESS`, 500 `INTERNAL`(requestId). 추적 기록을 읽지 못해도 200 + readIssues(NFR6) | 화면 api-client 10초(기존) | 자동 재시도 없음. 화면은 오류 알림 + [다시 시도](기존 U1 방식). 스냅샷이 바뀌면 `dataVersion`으로 다시 부름(C16은 위 "다시 읽기 뒤" 규칙) |
| C18 readIntentTrace | 던지지 않고 issues에 담음. 스냅샷 교체 때만 AbortError | 지금 reader 규칙을 받음(값은 NFR 설계) | TraceIndex가 같은 스냅샷에서는 다시 읽지 않음(캐시) |
| 모듈 문(C20, C24~C26, C28) | 타입으로 막음. 순수 함수는 잘못된 입력에 빈 결과(시험으로 지킴) | — | — |
| C27 주소 | 모르는 값 → 기본값(오류 아님) | — | — |

## 계약 소유 규칙

- 각 계약의 주인은 위 표의 Owner 단위다. 공유 모양은 `src/shared/contracts/`(HTTP)와 제공 단위의 `index.ts`(모듈 문)에 둔다.
- **더하는 변경**(새 경로, 새 선택 필드, enum 값 추가)은 주인 단위가 혼자 한다. 소비자는 모르는 필드를 무시한다(지금 화면 규칙). enum을 쓰는 화면은 모르는 값을 "알 수 없음"으로 그린다. 예외는 넷: C25의 Avatar·Skeleton 구현과 MetricCard·RelativeTime 더하기(U14, U14 기능 설계에서 더함 — 기존 부품 props는 그대로), C20의 `CostLedger.daily`(U13), C28 모듈에 `trend`·`activity`·`auditTimes`를 더하는 일(U13) — 모두 위에 적은 대로이고, 주인이 정한 기존 모양은 바꾸지 않는다.
- **깨는 변경**(필드 삭제·이름 바꾸기·필수 필드 추가·뜻 바꾸기)은 제공·사용 단위를 **같은 커밋**에서 함께 바꾼다(지난 인텐트 규칙). `/api/v1`은 하나만 유지한다(새 버전 경로 없음).
- **기존 경로의 응답은 바꾸지 않는다**(Q1 A, NFR7). 새 숫자는 모두 새 경로다.
- 계약 시험: 새 경로마다 `*_REQUIRED_FIELDS` 검사와 봉투·오류 모양 시험, `no-store` 머리 시험을 둔다. nodePath는 문법 시험 벡터(맞음·400·404)를 둔다.

## 열린 질문

| Contract | Question | Blocks |
|---|---|---|
| C17 | 목록 첫 요청 2초를 지킬 방식(다시 읽기 뒤 미리 만들기 대 첫 요청 때 만들기, 동시 읽기 수) | U9(NFR 설계) |
| C18 | 인텐트 하나의 총 읽기 바이트 상한(최악 200 × 1MB를 막을 값), 시간 한도, 동시 파일 작업 수 | U9(NFR 설계) |
| C15·C16 | 상세 사슬 캐시 정책: 목록용 요약은 모든 인텐트, 상세 사슬은 최근 연 인텐트 몇 개까지(LRU 크기) — 메모리 60MB(NFR1) 안에서 | U9(NFR 설계) |
| C15 | 첫 응답 크기 상한(상위 줄 수 × 자식 최대 200). 넘으면 상위 줄의 자식을 100개로 줄이는지 등 | U9(NFR 설계) |
| C19 | 히어로 응답 캐시 없음 1초를 인텐트 2,000개에서 지키는지 측정, 주 단위 캐시 키가 충분한지 | U12(NFR 설계) |
