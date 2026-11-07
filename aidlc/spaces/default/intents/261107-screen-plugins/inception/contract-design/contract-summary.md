# 계약 요약 — 화면 재구성·플러그인 인텐트

> 입력:
> - `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(U15~U21, 통합 지점 표, 같은 파일을 고치는 곳)
> - `inception/domain-design/components.md`(엔터티 모양), `decisions.md`(ADR-001~006)
> - `inception/requirements-analysis/requirements.md`(FR4~FR7·FR9·FR10, FR1.4, NFR2·NFR5~NFR7)
> - `inception/refined-mockups/`(상태·빈 상태·읽기 문제 표시)
> - `aidlc/spaces/default/codekb/aidlc-atlas/api-documentation.md`(C1~C29 지금 규칙과 경로 57개)
> - 지금 코드 `src/shared/contracts/{governance,sources,decisions,trace,records}.ts`
> - 이 단계의 `contract-design-questions.md`(Q1 A `kind=aidlc` 쿼리, Q2 A 새 경로, Q3 A 수와 목록)
>
> 모든 계약은 한 프로세스 안에 있다. **바깥에 여는 API는 없다**(`127.0.0.1`만, 인증 없음, 지난 인텐트 그대로). 비동기 이벤트도 없다.
>
> 새 HTTP 경로와 바뀌는 경로는 모두 지금 C1 규칙을 따른다(`/api/v1`, `{ data, meta }` 봉투, 오류 모양, Host/Origin 검사). 플러그인·출처 이름처럼 기록에서 온 값이 들어 있으므로 **모두 `cache-control: no-store`**다.
>
> 응답 모양은 `src/shared/contracts/`에 더하고, 새 모양마다 `*_REQUIRED_FIELDS`를 둔다. 기록에서 온 글자는 화면이 글자로만 그린다(NFR2). 계약 번호는 지난 인텐트(C29)에 이어 **C30부터** 붙인다.

## 계약 목록

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C30 | U15(RecordReader, SnapshotStore) | U16(AidlcPluginCatalog, PluginAdoption), U17(StageTimeline) | 공유 모양(`records.ts`), 같은 프로세스 안 스냅샷 읽기 | U15 |
| C31 | U15(SourceRegistry, DemoSources) | U16 화면(SourceSettingsScreen) | 동기 HTTP `GET`·`POST /sources`(필드·열거 값 추가) | U15 |
| C32 | U16 서버(AidlcPluginCatalog) | U16 화면(GovernanceScreens: AI-DLC 플러그인 탭) | 동기 HTTP `GET /aidlc-plugins`(새 경로) | U16 |
| C33 | U16 서버(PluginAdoption) | U16 화면(적용 현황 탭, 프로젝트 플러그인 칸) | 동기 HTTP `GET /plugin-status?kind=aidlc`, `GET /plugin-status/cell?kind=aidlc`(선택 쿼리·필드·열거 값 추가) | U16 |
| C34 | U16 서버(PluginAdoption) | U21 서버(ReportsAnalytics) | 모듈 문(`u6-governance/index.ts`), 공유 모양 | U16 |
| C35 | U17 서버(StageTimeline) | U17 화면(IntentDetailScreens 간트) | 동기 HTTP `GET /intents/:intentKey/stages`(선택 필드 추가) | U17 |
| C36 | U19(AppShell 분할 패널) | U19 화면(ExplorerMasterDetail), U19 DemoGuide | 앱 틀 등록(C13) 계약, 선택 필드·인자 추가 | U19 |
| C37 | U18(VisualKit MetricCard), U16(적용 상태 배지), U17(플러그인 단계 배지) | 모든 화면 단위 | 화면 모듈 가져오기(부품 props) | 부품마다 만든 단위(U18·U16·U17) |
| C38 | U20 서버(TraceIndex) | U20 화면(TraceScreens) | 동기 HTTP `GET /intents/:intentKey/trace`, `GET /trace/intents`(선택 필드 추가) | U20 |
| C39 | U21 서버(ReportsAnalytics) | U21 화면(ReportsScreens 플러그인 확산 탭) | 동기 HTTP `GET /analytics/plugin-spread`(지금 `:kind`에 값 추가) | U21 |

- `/status`(U2)의 "읽지 못한 기록 수"에는 플러그인 폴더·합성 도장·그래프·`harness.json`을 읽다 생긴 문제가 더해진다(Q3 A). 응답 모양은 바뀌지 않는다.
  - **소유와 방법**: U15다. U15 기능 설계(BR111.1)로 계산식을 정했다: `unreadableLines` = (스냅샷 `issues` 중 `UNREADABLE_REASONS`에 든 것) + (플러그인 폴더 출처·`.claude` 하니스 세 파일에서 온 `unsafe-path` 수). `pluginFolders[].issues`와 `pluginRecordIssues`는 같은 문제의 다른 보기라 따로 더하지 않는다. 폴더를 나열하지 못한 경우(`folder-unreadable`)는 출처 실패(`failedSources`)로만 세고 이 수에 넣지 않는다. `/status`는 지금처럼 그 값을 읽기만 한다.
  - `records-disagree`는 U16이 판정할 때 생기는 값이라 `/status`에 세지 않는다(낮은 번호가 높은 번호에 기대지 않게). 이 값은 C33의 `meta.readIssues`에만 나온다.
- U21 → U18, U21 → U19 의존은 API 계약이 아니라 같은 화면 파일(대시보드 배치, 위 표시줄)을 이어서 고치는 일이다. U21은 U18·U19가 남긴 화면을 기준으로 시험하고, 새 계약을 쓰지 않는다.
- 탐색 화면 주소 질의(`?orgKey=&projectKey=&spaceKey=&intentKey=`)는 지금 계약 그대로다(FR1.3). 이 인텐트에서 바뀌지 않으므로 새 번호를 두지 않는다.
- 대시보드 재배치(U18)와 역할 상자 제거(U19)는 화면 안의 일이다. API 계약을 바꾸지 않는다.

## 공통 정의

- **AI-DLC 플러그인 이름**: 매니페스트 `name` 또는 합성 도장 `name` 글자 그대로다(대소문자 구분).
- **열 id**(`catalogId`): `aidlc-` + 이름의 SHA-256 앞 12자(16진수)다. 지금 `cellQuery`의 `catalogId` `maxLength: 64` 안에 들어간다. 이름은 `entries[].name`으로 따로 싣는다.
- **같은 이름이 두 폴더에 있을 때**: 카탈로그(C32)에는 둘 다 나온다. 적용 현황(C33)의 열은 이름마다 하나다. 저작 버전 비교에 쓰는 폴더는 U16 Functional Design의 규칙 하나로 정하고, 그 폴더를 `catalogPluginDir`로 싣는다.
- **읽기 문제 이유 코드**(`PluginReadIssueReason`, 열거):
  - `manifest-invalid-json`, `manifest-missing-field`, `manifest-too-large`: 매니페스트 문제.
  - `contribution-invalid`: 오버레이 frontmatter를 읽지 못함.
  - `symlink-outside-root`: 출처 루트 밖을 가리키는 링크.
  - `folder-unreadable`: 폴더를 읽지 못함.
  - `compose-invalid`, `graph-invalid`, `harness-invalid`: 하니스 파일 문제.
  - `records-disagree`: `harness.json`과 그래프 노드 `enabled`가 어긋남. PluginAdoption이 판정할 때 세고, C33 `meta.readIssues`에만 싣는다(`/status` 수에는 넣지 않음).
- **글자 길이 상한**: 이름 200자, 버전 64자, 설명 1,000자, 작성자 200자, 단계 이름 200자. RecordReader는 파일 크기 상한 안에서 글자를 그대로 두고, **U16 응답 층(C32·C33)이 자르고** `truncated: true`를 단다. 비교·판정은 자르기 전 값으로 한다. 파일 크기 상한은 NFR Requirements에서 정한다.
- **모르는 쿼리 이름·값**: 지금 규칙대로 400 `INVALID_INPUT`이다. `details.fields`만 싣고, 값은 되돌리지 않는다.

## C30 스냅샷의 플러그인 기록 (공유 모양)

```yaml
# shared-schema: src/shared/contracts/records.ts (additions only)
HarnessRecord:
  # existing fields unchanged: harness, harnessDir, stamp, stampHistory, enabledPlugins,
  # disabledPlugins?, selectedPlugins, installedHere
  added_optional:
    composeStamps:        # from tools/data/plugin-compose-*.json; [] when none
      type: array
      items: { $ref: PluginComposeStamp }
    pluginSelection:      # from tools/data/harness.json
      $ref: HarnessPluginSelection
    pluginStageNodes:     # stage-graph.json nodes that carry a `plugin` field; [] when none
      type: array
      items: { $ref: PluginStageNode }
    pluginRecordIssues:   # files of this harness that could not be read
      type: array
      items: { $ref: PluginReadIssue }
PluginComposeStamp:
  required: [stampFile, name, version, sourceHash]
  properties:
    stampFile: { type: string, description: harness-relative path }
    name: { type: string }
    version: { type: string }
    sourceHash: { type: string }
HarnessPluginSelection:
  required: [state]
  properties:
    state: { enum: [absent-file, no-key, list, unreadable] }  # no-key = all composed are on (FR5.3 row 4)
    plugins: { type: array, items: { type: string }, description: 'only when state = list' }
PluginStageNode:
  required: [slug, plugin, name, phase, enabled]
  properties:
    slug: { type: string }
    plugin: { type: string }
    name: { type: string }
    phase: { type: string }
    leadAgent: { type: [string, 'null'] }
    produces: { type: array, items: { type: string } }
    scopes: { type: array, items: { type: string } }
    enabled: { type: boolean }
Snapshot:
  added_optional:
    pluginFolders:
      type: array
      items: { $ref: PluginFolderRecord }
PluginFolderRecord:
  required: [sourceId, label, sample, status, plugins, issues]
  properties:
    sourceId: { type: string }
    label: { type: string, description: folder base name }
    sample: { type: boolean }
    status: { enum: [ok, failed], description: 'added by U15 functional design: failed = folder could not be listed (issues then holds folder-unreadable)' }
    plugins: { type: array, items: { $ref: PluginManifestRecord } }
    issues: { type: array, items: { $ref: PluginReadIssue } }
PluginManifestRecord:
  required: [pluginDir, folderName, name, version, contributionKeys, overlayTargets]
  properties:
    pluginDir: { type: string, description: source-relative path }
    folderName: { type: string }
    name: { type: string }
    version: { type: string }
    description: { type: [string, 'null'] }
    authorName: { type: [string, 'null'] }
    dependencies: { type: array, items: { type: string }, description: 'U15 functional design: measured manifests use a list (["core"]); an object gives its key names' }
    contributionKeys:
      type: array
      items: { enum: [stages, overlays, agents, scopes, sensors, knowledge, tools, memory] }
    addedStages:   # U15 functional design: frontmatter slug (else file name) and phase folder of stages/<phase>/*.md; [] when none
      type: array
      items: { type: object, required: [slug, phase], properties: { slug: { type: string }, phase: { type: string } } }
    overlayTargets:   # frontmatter target: of contributions/<phase>/<file>.md
      type: array
      items: { type: object, required: [phase, target], properties: { phase: { type: string }, target: { type: string } } }
PluginReadIssue:
  required: [file, reason]
  properties:
    file: { type: string, description: source-relative path, never absolute }
    reason: { $ref: PluginReadIssueReason }
```

- **노드를 얻는 규칙**(ADR-003): U17은 인텐트 기록이 들어 있는 워크스페이스의 `harness === 'claude'` 기록에 있는 `pluginStageNodes`만 쓴다.
- **판정 위치**: U16은 대표 클론의 하니스 기록을 지금 규칙(`rules/representative.ts`)으로 고른다.
- **실패**: 파일 하나가 깨지면 그 필드만 비고 `pluginRecordIssues`에 하나 더한다. 스냅샷 만들기는 멈추지 않는다(NFR6).
- **읽기 문제 수**: 계약 목록 아래의 계산식을 따른다(U15 BR111.1). `pluginFolders[].issues`와 `pluginRecordIssues`는 따로 더하지 않는다.
- **`StageChecklistItem`**(`records.ts`)은 바꾸지 않는다. 체크리스트 줄의 플러그인 귀속은 C35의 `meta.pluginStages`로 싣는다.
- **`RegisteredSourceKind`에 `plugin-folder`를 더할 때 고치는 곳**(U15): `src/server/main.ts`, `reread/manager.ts`, `source-registry/register.ts`, `record-reader/types.ts`, `app-settings`(sources 구역 검사), `u3-hierarchy-people/directory.ts`(출처 종류를 U6에 줌), `u6-governance/rules/representative.ts`(플러그인 폴더 출처는 대표 클론 후보가 아님), `web/u2-ingestion/SettingsPage.tsx`. 플러그인 폴더 출처는 워크스페이스 읽기·계층·대표 클론 선택에서 빠진다.

## C31 출처 등록과 목록 (`/sources`)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas sources (C31, extends C3), version: v1 }
paths:
  /api/v1/sources:
    post:
      summary: Register a source; kind plugin-folder added
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required: [kind, location]
              properties:
                kind: { enum: [local, git-hosting, plugin-folder] }   # plugin-folder added
                location: { type: string, maxLength: 2048 }
                tokenEnvVar: { type: string, description: 'git-hosting only; 400 for plugin-folder' }
      responses:
        '201': { description: 'Source (C3 shape). sourceId = plugin-<12 hex> for plugin-folder' }
        '200': { description: 'Already registered (C3 rule unchanged)' }
        '400':
          description: >
            INVALID_INPUT. details.reason for plugin-folder: invalid-path (empty, not absolute,
            outside allowed roots, inside the app data folder or repository rule), not-found
            (missing folder). no-aidlc-records is never returned for plugin-folder.
    get:
      summary: Registered sources (C3 shape, plus fields)
      responses:
        '200':
          description: >
            Source.kind may be plugin-folder. Added optional field `sample: true` on the sample
            plugin folder row in demo mode (DemoSources, FR13.4). plugin-folder rows have
            projectKey null and role null.
```

- `SOURCE_ID_PATTERN`을 `^(?:local|git|plugin)-[0-9a-f]{12}$`로 넓힌다. 받는 값만 늘어난다.
- 샘플 모드의 샘플 플러그인 폴더는 저장되지 않는 고정 출처다. 삭제 요청(`DELETE /sources/:sourceId`)에는 지금 샘플 출처와 같은 답을 준다(U15 Functional Design에서 확인).

## C32 AI-DLC 플러그인 카탈로그 (`GET /aidlc-plugins`)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas AI-DLC plugin catalog (C32), version: v1 }
paths:
  /api/v1/aidlc-plugins:
    get:
      summary: Plugins read from every active plugin-folder source (read only)
      responses:
        '200':
          description: >
            No plugin-folder source → folders [] and plugins [] (screen shows the empty state).
            A folder that fails to read stays in folders with its issues; the others still show.
            cache-control no-store.
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  data:
                    type: object
                    required: [folders, plugins]
                    properties:
                      folders:
                        type: array
                        items:
                          type: object
                          required: [sourceId, label, sample, pluginCount]
                          properties:
                            sourceId: { type: string }
                            label: { type: string }
                            sample: { type: boolean }
                            pluginCount: { type: integer, minimum: 0 }
                      plugins:
                        type: array
                        items: { $ref: '#/components/schemas/AidlcPluginView' }
                  meta:
                    type: object
                    description: C1 Meta plus readIssues
                    required: [readIssues, readIssuesTruncated]
                    properties:
                      readIssues:
                        type: array
                        maxItems: 50
                        items:
                          type: object
                          required: [sourceLabel, file, reason]
                          properties:
                            sourceLabel: { type: string }
                            file: { type: string }
                            reason: { type: string, description: PluginReadIssueReason }
                      readIssuesTruncated: { type: boolean }
        '409': { description: READ_IN_PROGRESS (existing retry rule) }
components:
  schemas:
    AidlcPluginView:
      type: object
      required: [name, folderName, pluginDir, sourceLabel, version, description, authorName, dependencies, contributionKeys, pluginType, addedStages, overlayTargets, truncated]
      properties:
        name: { type: string }
        folderName: { type: string }
        pluginDir: { type: string }
        sourceLabel: { type: string }
        version: { type: string }
        description: { type: [string, 'null'] }
        authorName: { type: [string, 'null'] }
        dependencies: { type: array, items: { type: string } }
        contributionKeys: { type: array, items: { enum: [stages, overlays, agents, scopes, sensors, knowledge, tools, memory] } }
        pluginType: { enum: [stages, overlays, both, other] }
        addedStages: { type: array, items: { type: object, properties: { slug: { type: string }, phase: { type: string } } } }
        overlayTargets: { type: array, items: { type: object, properties: { phase: { type: string }, target: { type: string } } } }
        truncated: { type: boolean }
```

- 쓰기 경로는 없다(GET만). 설치·합성·켜기 경로도 없다(FR5.6).
- 지금 `/catalog`(사내 도구) 응답은 바뀌지 않는다(Q2 A).

## C33 AI-DLC 플러그인 적용 현황 (`/plugin-status?kind=aidlc`)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas plugin status (C33, extends C7), version: v1 }
paths:
  /api/v1/plugin-status:
    get:
      parameters:
        - { name: kind, in: query, required: false, schema: { enum: [aidlc] }, description: 'absent = internal tool catalog (current behaviour)' }
        - { name: orgKey, in: query, required: false, schema: { type: string } }
        - { name: projectKey, in: query, required: false, schema: { type: string } }
        - { name: page, in: query, required: false, schema: { type: integer, minimum: 1 } }
      responses:
        '200':
          description: >
            Same PluginStatusPage shape (entries, rows) and meta (page, unknownByReason).
            With kind=aidlc: entries = one column per AI-DLC plugin name, the union of catalog
            names and compose-stamp names (catalogId = "aidlc-" + first 12 hex of SHA-256(name)); rows = projects
            (50 per page, same order); cells = one line per harness.
            Without kind: byte-for-byte today's answer (internal tool catalog, today's rules,
            including installed-disabled from a key written as false in the committed
            settings). cache-control no-store.
  /api/v1/plugin-status/cell:
    get:
      parameters:
        - { name: kind, in: query, required: false, schema: { enum: [aidlc] } }
        - { name: projectKey, in: query, required: true, schema: { type: string } }
        - { name: catalogId, in: query, required: true, schema: { type: string, maxLength: 64 }, description: 'aidlc-<12 hex> when kind=aidlc' }
      responses:
        '200': { description: 'PluginCell[] (same shape) plus optional fields below when kind=aidlc' }
components:
  schemas:
    PluginState:
      description: 'append only; index 5 added'
      enum: [enabled, installed-disabled, not-applied, unknown, not-offered, composed-disabled]
    StateCodes:
      description: 'STATE_CODES: e, d, n, u, x, plus c for composed-disabled'
    UnknownReason:
      description: 'append record-unreadable (a compose stamp or harness.json could not be read; a stage-graph.json failure does not change the state); REASON_CODES adds ru'
      enum: [no-harness-folder, settings-unreadable, unknown-harness, harness-unsupported, record-unreadable]
    PluginCellLineAdded:
      description: 'optional short fields on PluginCellLine when kind=aidlc'
      properties:
        v: { type: string, description: composed version }
        a: { type: string, description: 'authored version (catalog); absent = unknown' }
        m: { enum: [same, diff, unknown], description: 'version mark; present only for enabled and composed-disabled lines (absent = not applicable)' }
        t: { enum: [s, o, b, x, '?'], description: 'type: stages, overlays, both, other, unknown' }
        g: { type: array, items: { type: string }, description: 'added stages as "<slug>|<phase>" (phase empty when unknown: "<slug>|"), same order as PluginCell.addedStages; stage type only' }
    PluginCellAdded:
      description: 'optional fields on PluginCell when kind=aidlc'
      properties:
        composedVersion: { type: [string, 'null'] }
        authoredVersion: { type: [string, 'null'] }
        versionMark: { enum: [same, diff, unknown, 'null'], description: 'null unless state is enabled or composed-disabled' }
        pluginType: { enum: [stages, overlays, both, other, unknown] }
        catalogPluginDir: { type: [string, 'null'] }
        addedStages: { type: array, items: { type: object, properties: { slug: { type: string }, phase: { type: string } } }, description: 'graph nodes of this plugin when present; otherwise manifest stage names (slug = name, phase from manifest or null)' }
        evidence: { type: string, description: 'message key of the deciding record, e.g. harness-plugins-listed' }
    PluginStatusRowAdded:
      description: 'optional field on PluginStatusRow when kind=aidlc (FR9 project cell)'
      properties:
        adoption:
          type: object
          required: [enabled, disabledCount, unknown]
          properties:
            enabled:
              type: array
              items:
                type: object
                required: [name, version, versionMark]
                properties:
                  name: { type: string }
                  version: { type: string }
                  versionMark: { enum: [same, diff, unknown] }
                  authoredVersion: { type: [string, 'null'] }
            disabledCount: { type: integer, minimum: 0 }
            unknown: { type: boolean }
    PluginStatusMetaAdded:
      description: 'optional meta fields when kind=aidlc (Q3 A)'
      properties:
        readIssues: { type: array, maxItems: 50, description: 'same item shape as C32 meta.readIssues' }
        readIssuesTruncated: { type: boolean }
```

- **쿼리 검사**: 지금 `u6-governance/routes.ts`의 두 쿼리 스키마(`/plugin-status`, `/plugin-status/cell`)는 `additionalProperties: false`다. 그래서 U16이 두 스키마에 `kind: { enum: [aidlc] }`를 더해야 한다. 다른 값은 400 `INVALID_INPUT`이다.
- **어긋난 쿼리**: `kind` 없이 `aidlc-` id로 칸을 묻거나, `kind=aidlc`로 사내 도구 id를 물으면 404 `NOT_FOUND`다.
- **유형 판정**(FR5.4): `contributionKeys`에 `stages`가 있으면 단계 추가형, `overlays`만 있으면 오버레이형, 둘 다면 둘 다, 그 밖의 키만 있거나 키가 없으면 기타(`other`)다. 매니페스트에 없는 키(8개 밖)는 RecordReader가 버린다.
- **쿼리 없는 경로**: 지금 응답과 한 글자도 다르지 않다(Q1 A, NFR7).
  - 지금 `installed-disabled`는 커밋된 `settings.json`에 false로 적힌 키에서 나오는 값이다(`rules/status.ts` 4번 규칙). 기기 전용 값이 아니므로 사내 도구 판정에는 그대로 둔다.
  - FR5.2의 "`installed-disabled`를 더 이상 내지 않음"은 AI-DLC 칸에 적용한다. 보고의 조직 비교(`org-comparison.ts`)는 쿼리 없는 판정을 쓰므로 숫자가 바뀌지 않는다.
- **`kind=aidlc` 응답의 기존 필수 필드 값**(필수 목록을 그대로 채움):
  - `PluginCell.matchedBy`: `null`(이름으로 잇지 않고 도장 이름 그대로임).
  - `PluginCell.pluginKey`: 합성 도장이 있으면 그 `name`, 없으면 `null`.
  - `PluginCell.installedHere`: 늘 `null`(기기 설치를 보지 않음).
  - `PluginCell.reason`·`reasonFile`: `unknown`일 때만. `reasonFile`은 읽지 못한 파일(`record-unreadable`, `settings-unreadable`)의 하니스 기준 경로.
  - `PluginCell.clonesDiffer`: 대표 클론과 다른 클론의 합성 도장 이름·버전이나 `plugins` 선택이 다르면 `true`(지금 규칙과 같은 방식).
  - `PluginStatusRow.summary`(`PluginRowSummary`): `enabled` = 어느 하니스에서든 켜짐인 플러그인 수, `offered` = 그 프로젝트에 칸이 있는 열 수(합성 도장 있음 또는 미합성), `unknownReason` = 모든 하니스가 확인 불가일 때의 이유. FR9 화면은 이 요약 대신 `adoption`을 쓴다.
- **하니스 파일 상태별 판정**:
  - `harness.json` 없음(`absent-file`)과 `plugins` 키 없음(`no-key`): 합성된 전부가 켜짐(FR5.3 4번 줄, 공식 문서의 선택 파일 규칙).
  - `harness.json` 읽기 실패(`unreadable`): 그 하니스의 모든 열이 `unknown` + `record-unreadable`.
  - 합성 도장 하나라도 읽지 못함(이름을 모름): 그 하니스의 모든 열이 `unknown` + `record-unreadable`. 어느 열의 도장인지 알 수 없으므로 하니스 전체를 확인 불가로 둔다.
  - `stage-graph.json` 읽기 실패: 적용 상태에는 영향이 없다(그래프는 확인용). 유형 판정은 카탈로그만 쓰고, 없으면 "유형 모름"이다.
- **AI-DLC 칸의 값 대응**(FR5.3·FR5.7):
  - 켜짐 → `enabled`
  - 합성됨·꺼짐 → `composed-disabled`(새 값)
  - 미합성 → `not-applied`
  - 확인 불가 → `unknown` + 이유
  - 칸 없음 → 칸 줄이 빈 배열
  - `installed-disabled`와 `not-offered`는 AI-DLC 칸에 나오지 않는다.
- **열거 값 추가가 미치는 곳**(검토 지적). 각 단위가 함께 고친다.
  - U15 `RegisteredSourceKind`: C30 끝의 목록.
  - U21 `ANALYTICS_KINDS`에 `plugin-spread`: `PERIOD_ANALYTICS`(기간 분석 목록에는 넣지 않음), `AnalyticsData` 합집합, `ReportsPage`의 탭 목록, 모르는 종류 404 시험(값만 바꾸고 단언 수 유지).
  - U16 `PluginState`·`UnknownReason`:
  - `PLUGIN_STATES`, `PLUGIN_STATE_INDEX`(5), `STATE_CODES`(`c`)
  - `org-comparison.ts`처럼 `PLUGIN_STATES`를 도는 코드: 새 값은 쿼리 없는 판정에 나오지 않으므로 그 수는 늘 0이다. 도는 코드가 새 값에서 깨지지 않는지 시험한다.
  - `UNKNOWN_REASONS`, `REASON_CODES`(`ru`)
  - `unknownByReason`의 키 하나 추가
  - 서버의 `Uint8Array` 칸 상태 코드 범위
  - 화면의 코드 → 상태 풀기 표와 문구 키(ko·en)
  - 이 표들을 고정해 확인하는 지난 시험의 기대값(값만, 이유 기록)
- **필수 필드 시험**: `GOVERNANCE_REQUIRED_FIELDS`의 기존 목록은 그대로 통과한다. 새 필드는 선택이고, `kind=aidlc`용 필수 목록(`AIDLC_STATUS_REQUIRED_FIELDS`)을 따로 둔다.
- **판정 한 칸 위치**: 칸 판정은 `u6-governance/rules/` 안의 순수 함수다(NFR11).

## C34 프로젝트별 적용 요약 문 (U16 → U21)

```yaml
# module gate: src/server/u6-governance/index.ts (additions only)
Governance:
  added_method:
    aidlcAdoption:
      signature: "(snapshotId: string) => Promise<AidlcAdoptionSummary> | AidlcAdoptionSummary"
      returns:
        AidlcAdoptionSummary:
          required: [snapshotId, plugins, projects]
          properties:
            snapshotId: { type: string }
            plugins: { type: array, items: { type: string }, description: column names }
            projects:
              type: array
              items:
                type: object
                required: [projectKey, orgKey, unknown, enabled]
                properties:
                  projectKey: { type: string }
                  orgKey: { type: string }
                  unknown: { type: boolean, description: 'no harness of the project can be judged' }
                  enabled: { type: array, items: { type: string }, description: 'plugin names in state enabled' }
      errors: 'retries internally like the other Governance methods (snapshot id check, at most 5 times), then throws the existing HttpError(409, READ_IN_PROGRESS). U8 lets it through as its own 409 answer, the same way it handles Governance.statusPage today.'
```

- 코드에는 단위 공통 `SnapshotChanged` 신호가 없다. 각 단위의 지금 재시도 오류를 그대로 쓴다.
- 같은 스냅샷 캐시 슬롯을 C33과 함께 쓴다. 그래서 프로젝트 칸(FR9)과 확산(FR10)의 숫자가 어긋나지 않는다.

## C35 간트의 플러그인 귀속 (`GET /intents/:intentKey/stages`)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas stage runs (C35, extends C5), version: v1 }
paths:
  /api/v1/intents/{intentKey}/stages:
    get:
      responses:
        '200':
          description: >
            Same StageRun[] and meta (checklist, hasAudit). Added optional field
            `pluginAttribution` (PluginAttribution) on StageRun, and optional meta field
            `pluginStages` (PluginAttribution[] keyed by slug) so the screen can mark checklist-only
            (planned) rows. Absent = ordinary stage (no node with that slug in the intent
            workspace's .claude stage graph, or the graph could not be read).
            Existing StageRun.phase and checklist phase keep today's source (state file groups);
            the node phase travels in PluginAttribution.phase and the gantt groups a plugin row by it.
components:
  schemas:
    PluginAttribution:
      type: object
      required: [slug, plugin, phase, enabledNow]
      properties:
        slug: { type: string }
        plugin: { type: string, description: node plugin field, never guessed from the slug }
        phase: { type: string, description: node phase (FR6.4) }
        enabledNow: { type: boolean, description: node enabled; false → badge adds "(지금 꺼짐)" }
```

- `DECISIONS_REQUIRED_FIELDS`는 그대로다. `pluginAttribution`과 `meta.pluginStages`는 선택 필드이고, 모양은 `decisions.ts`에 둔다(U17 소유). `records.ts`의 `StageChecklistItem`은 바꾸지 않는다.
- 그래프를 읽지 못하면 모든 행이 귀속 없이 나온다. 읽기 문제는 C30 `pluginRecordIssues`로 센다(AC6.2.5).

## C36 분할 패널 등록 (앱 틀, C13 확장)

```yaml
# web module contract: src/web/app-shell/registry.ts and shell-context (additions only)
SplitPanelRegistration:
  existing: { component: ComponentType, header: string }
  added_optional:
    id: { type: string, description: 'unique among registrations; absent = treated as first-registered owner' }
    useAvailable: { type: hook, signature: '() => boolean', description: 'runs inside the registering unit provider; true = has content to show (guide: tour running, explorer: a selection exists); absent = always available' }
    switchLabel: { type: string, description: 'message key of the header switch button text ("시연 가이드로" / "선택한 대상 상세로")' }
useSplitPanel:
  open:
    signature: '(owner?: string) => void'
    rule: 'the last owner that called open uses the panel; absent owner = first registration (today behaviour)'
  close: unchanged
  added_optional:
    activeOwner: { type: [string, 'null'] }
SplitPanelState:
  existing: { open: boolean, size: number, position: 'side' | 'bottom' }
  note: size and position stay one shared value for every owner
```

- 앱 틀은 다른 쪽 등록의 `useAvailable()`이 true일 때만 머리에 전환 버튼을 보인다. 바꾼 내용은 aria-live polite 한 줄로 알린다.
- 지금 web-u7 호출부는 `open('u7-demo')`로 바뀐다. 인자 없는 호출도 지금처럼 동작한다. 이 호출부 수정은 U19가 한다(U19가 web-u7 DemoGuide를 함께 고침).

## C37 화면 공용 부품 (VisualKit)

```yaml
# web module contract: src/web/app-shell/visual/index.ts
MetricCard:             # owner U18
  props_existing: [label, value, secondary, href]
  props_added_optional:
    unit: { type: string, description: 'drawn smaller than value' }
  rules: 'value line never wraps; font 28 → 24 → 20 px to fit; then secondary moves to the next line; height 96–144 px; content never clipped'
HeroMetricCard:         # owner U18
  note: 'same frame as MetricCard plus sparkline; existing props unchanged'
AdoptionBadge:          # owner U16
  props: { state: 'enabled' | 'composed-disabled' | 'not-applied' | 'unknown' | 'version-diff' | 'version-unknown' | 'effect-unknown', text: string }
  rules: 'symbol ●◐○?⚠ⓘ plus text, never colour alone'
PluginStageBadge:       # owner U17
  props: { plugin: string, enabledNow: boolean }
  rules: 'hexagon icon plus text "<plugin> 플러그인이 추가한 단계"; adds "(지금 꺼짐)" when enabledNow is false; plugin-stage colour token (graphic contrast 3:1 light and dark)'
```

- 지금 MetricCard props는 그대로 받는다. 그래서 U18 없이도 다른 단위의 카드가 지금처럼 그려진다(unit-of-work-dependency.md의 의존을 두지 않은 근거).

## C38 추적 상태 (`/intents/:intentKey/trace`, `/trace/intents`)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas trace state (C38, extends C15 and C17), version: v1 }
components:
  schemas:
    TraceState:
      enum: [traced, not-yet, none]
      description: >
        not-yet: the intent is not complete and no unit has
        construction/<unit>/code-generation/traceability.json (FR7.3).
        none: no trace file at all (screen keeps "추적 정보 없음").
        traced: every other case (chain rules unchanged).
    TraceViewAdded:
      properties:
        traceState: { $ref: '#/components/schemas/TraceState' }
    TraceListRowAdded:
      properties:
        traceState: { $ref: '#/components/schemas/TraceState' }
```

- 끊김 수와 게이지 값은 지금처럼 응답에 그대로 실린다. `not-yet`일 때 숨기는 것은 화면의 일이다.
- `TRACE_REQUIRED_FIELDS`와 `TRACE_LIST_REQUIRED_FIELDS`는 그대로다. `traceState`는 선택 필드다.

## C39 플러그인 확산 (`GET /analytics/plugin-spread`)

```yaml
openapi: 3.1.0
info: { title: AIDLC Atlas plugin spread (C39, extends C8 analytics), version: v1 }
paths:
  /api/v1/analytics/plugin-spread:
    get:
      summary: Adoption rate per (organization, AI-DLC plugin); current state, no period
      parameters:
        - { name: from, in: query, required: false, schema: { type: string }, description: 'checked like the other analytics kinds (bad value → 400 INVALID_INPUT), then not used: adoption is current state' }
        - { name: to, in: query, required: false, schema: { type: string }, description: same as from }
        - { name: timeZone, in: query, required: false, schema: { type: string }, description: 'same rule as /reports/summary: 400 when it differs from the server time zone' }
      responses:
        '200':
          description: cache-control no-store
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  data:
                    type: object
                    required: [rows]
                    properties:
                      rows:
                        type: array
                        items:
                          type: object
                          required: [orgKey, orgName, plugin, adopted, judgeable, unknownCount]
                          properties:
                            orgKey: { type: string }
                            orgName: { type: string, description: U3 organization display name (DirectoryQuery) }
                            plugin: { type: string }
                            adopted: { type: integer, minimum: 0 }
                            judgeable: { type: integer, minimum: 0, description: '0 → screen shows "—"' }
                            unknownCount: { type: integer, minimum: 0 }
                  meta: { description: 'ReportMeta as the other analytics kinds (C1 Meta plus required timeZone); no page' }
        '409': { description: READ_IN_PROGRESS }
```

- 지금 `/analytics/:kind`의 모르는 값은 404이고, 이 규칙은 그대로다. 받는 값에 `plugin-spread`만 더한다.
- 합성 기록이 하나도 없으면 `rows`는 빈 배열이다. 화면은 "합성된 플러그인 없음"을 보인다.

## 계약 소유와 바꾸는 규칙

- 각 계약의 모양은 표의 Owner 단위가 소유한다. 그 단위의 코드 생성이 `src/shared/contracts/`(또는 앱 틀 등록 파일)에 모양을 더한다.
- **더하는 변경만 한다**(NFR7).
  - 새 필드는 선택 필드로 더한다. 소비자는 모르는 필드를 무시한다.
  - 열거 값은 끝에 더한다. 코드 표(`STATE_CODES`, `REASON_CODES`)도 끝에 더한다. 소비자는 모르는 값을 "알 수 없음"으로 그린다.
  - 기존 필드의 이름·뜻·타입은 바꾸지 않고, `*_REQUIRED_FIELDS`의 기존 목록은 줄이지 않는다.
- **깨는 변경**(이름 바꾸기, 지우기, 뜻 바꾸기)은 이 인텐트에서 하지 않는다. 필요해지면 제공·사용 단위를 같은 커밋에서 함께 바꾸고, 요청자 승인을 받는다(1인 개발, PR 없음).
- **오류와 재시도**:
  - 모든 HTTP 경로는 지금 오류 모양을 쓴다. 스냅샷이 바뀌는 중이면 409 `READ_IN_PROGRESS`(서버 5번 재시도 뒤)이고, 화면은 지금 오류 알림과 [다시 시도]를 보인다.
  - 모듈 문(C34)은 안에서 지금 규칙대로 다시 해 보고, 그래도 바뀌면 지금 `HttpError(409, READ_IN_PROGRESS)`를 던진다.
  - 시간 한도는 지금 api-client의 10초다.
  - 읽기 문제는 오류가 아니다. 200 안의 목록이나 수로 알린다(NFR6).

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C30·C32 | 매니페스트·합성 도장·그래프·frontmatter 파일 크기 상한 값 | U15(NFR Requirements에서 정함) |
| C32·C33 | 같은 이름 플러그인이 여러 폴더에 있을 때 저작 버전 비교에 쓸 폴더 규칙 | U16 |
| C33 | `source-changed`(소스 변경됨)를 판정할지. 우선안은 "버전 다름"만이고, 판정하면 `versionMark`에 값을 더함 | U16 |
| C33 | 오버레이 효과 문구가 "기록에서 확인할 수 없음"으로 고정인지(플러그인 자료의 열린 질문) | U16 |
| C31 | 샘플 플러그인 폴더 행의 삭제 요청 답(지금 샘플 출처와 같은지) | U15 |
| C36 | 트리 → 상세 패널 포커스 이동 키(F6 후보)가 Cloudscape·브라우저 단축키와 겹치는지 | U19 |
| C35 | 노드 `enabled`와 `harness.json`이 어긋날 때 간트 배지에 무엇을 보일지 | U17 |
| C33 | `clonesDiffer` 비교에 합성 도장 `sourceHash`까지 넣을지 | U16 |
| C31 | 플러그인 폴더 출처의 경로 허용 범위(로컬 출처와 같은 "허용 루트" 규칙인지) | U15 |
| C30 | 플러그인 폴더 읽기의 시간 한도(지금 출처마다 10초·동시 파일 작업 2개를 같이 쓸지)와 폴더당 플러그인 수 한도 | U15(NFR Requirements) |
| C33 | 지금 캐시 슬롯(키 `snapshotId|카탈로그 updatedAt|모드`, 칸 `Uint8Array`)에 AI-DLC 열을 얹는 방법(같은 슬롯에 둘지 따로 둘지) | U16 |

## Assumptions & Open Questions

- 두 번째 검토(READY, Major 2·Minor 6) 반영: `installed-disabled` 정정을 요구사항(FR5.2·FR5.7)·스토리(AC5.1.6)·구성 요소·작업 단위 문서에 맞췄다. 그래프 읽기 실패는 적용 상태에 영향 없음으로 한 갈래로 정하고 FR5.3 1행을 합성 도장·`harness.json`으로 한정했다. 그 밖에 C34 오류 문장, C39 `ReportMeta`·`orgName` 출처, `m`·`g` 표기, 유형 판정 규칙, 어긋난 쿼리 404, 열린 질문 두 개, ADR-001 표현을 고쳤다.
- 첫 검토(NOT-READY, Major 6·Minor 6) 반영:
  - 쿼리 없는 `/plugin-status`는 지금 그대로다. `installed-disabled`는 사내 도구 판정에 남는다. 질문 Q1 A의 설명 중 "installed-disabled만 더 이상 나오지 않음"은 이 정정으로 대신한다.
  - `kind=aidlc` 응답의 기존 필수 필드 값과 하니스 파일 상태별 판정을 정했다.
  - C35는 `pluginAttribution` 객체와 `meta.pluginStages`로 정했고, 기존 `phase`의 출처는 바꾸지 않는다.
  - 열 id를 `aidlc-<12 hex>`로 바꾸고, 두 쿼리 스키마에 `kind`를 더한다(`additionalProperties: false`).
  - 읽기 문제 수의 소유(U15 SnapshotStore)를 정하고, `records-disagree`를 `/status` 수에서 뺐다.
  - 열거 값 영향 목록(출처 종류, 분석 종류, `PLUGIN_STATES` 순회)을 채웠다.
  - Minor: C34 오류, 짧은·긴 필드 일치, `versionMark` null, `contributionKeys` 열거, 자르는 층, C39 쿼리·meta, U21 간선 설명, web-u7 호출부 소유.
- [assumption] 지금 실제 모드에는 합성된 플러그인이 없다(요구사항 5절). 그래서 C33 `kind=aidlc`와 C39는 실제 모드에서 빈 결과가 정상이다.
- [assumption] C33 `kind=aidlc`의 열 순서는 이름 오름차순이고, 행 순서와 쪽 나누기는 지금 규칙(조직 이름 → 프로젝트)과 같다.
- 열린 질문은 위 표에 있고, 각 단위의 Functional Design 또는 NFR Requirements에서 정한다.
