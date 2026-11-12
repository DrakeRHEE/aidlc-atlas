# API 문서 — AIDLC Atlas

> 기준: 커밋 `6efaec8`, 2026-11-12 전체 재스캔. 경로와 메서드는 `src/server/*/routes.ts` 10개 파일 전부에서 추출했다. 요청 매개변수는 라우트 머리 주석과 JSON 스키마를 기준으로 적었다. u4·u2·u1은 본문까지 확인했다. 응답 필드의 세부는 `src/shared/contracts/`의 해당 계약 파일이 기준이다.

## 1. 공통 규칙 (C1, `src/server/http/app.ts`, `src/shared/contracts/common.ts`)

- **바인딩**: `127.0.0.1:<ATLAS_PORT>`(기본 4780)만. 설정으로 바꿀 수 없다(`config.ts` `BIND_HOST`).
- **접두사**: 모든 API는 `/api/v1`(`API_PREFIX`). 그 밖의 GET/HEAD 경로 중 UI 경로는 `index.html`로 돌아가고(`isUiRoute`), `/assets/*`는 해시 이름 파일로 1년 캐시한다.
- **Host 검사**: `Host`가 `127.0.0.1:<port>` 또는 `localhost:<port>`가 아니면 403 `FORBIDDEN_ORIGIN`. 개발 모드(`ATLAS_DEV=1`)에서는 5173도 허용한다.
- **Origin 검사**: GET/HEAD가 아닌 요청은 `Origin`이 허용 목록에 있어야 한다. 없으면 403.
- **인증·속도 제한**: 없음(로컬 전용 설계).
- **보안 헤더**(모든 응답): `content-security-policy: default-src 'self'; script-src 'self'; font-src 'self' data:; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`.
- **성공 봉투**: `{ data: T, meta: Meta }`. `Meta = { dataMode: 'demo'|'real', snapshotId, readAt, partial, failedSources[], page? }`. 여러 단위가 `meta`에 확장 필드를 더한다(예: u4 `checklist`·`hasAudit`·`pluginStages`, u5 `timeZone`·`brokenCostFields`).
- **오류 본문**: `{ error: { code, message, details: { requestId, fields?: [{ field, reason }], reason? } } }`. `code` ∈ `NOT_FOUND | INVALID_INPUT | READ_IN_PROGRESS | CONFLICT | FORBIDDEN_ORIGIN | INTERNAL`. `message`는 고정된 한국어 문장이고, 보낸 값을 되돌려주지 않는다.
- **상태 코드 대응**(`errors.ts` `codeForStatus`): 403→FORBIDDEN_ORIGIN, 404→NOT_FOUND, 409→CONFLICT 또는 READ_IN_PROGRESS(같은 스냅샷 확인을 5번 실패), 그 밖의 4xx→INVALID_INPUT, 5xx→INTERNAL.
- **키 길이**: 경로·쿼리의 키 값은 디코딩 후 최대 4,096자(`MAX_KEY_LENGTH`), Fastify `maxParamLength` 20,000. 키 모양: `projectKey`(예: `github.com/acme/web` 또는 `path:/abs/path`), `spaceKey = projectKey/스페이스`, `intentKey = spaceKey/기록폴더`. 경로에서는 URL 인코딩한다.
- **캐시**: 기록 문장이나 사람이 담긴 답, u8 히어로·추이·히트맵, u9·u10 전부는 `cache-control: no-store`.
- **요청 로그**: debug 수준에서 경로 틀(`/api/v1/projects/:projectKey`)과 상태·시간만 남긴다. URL과 쿼리는 남기지 않는다.

## 2. 엔드포인트 목록 (61개: GET 48, 쓰기 13)

### u1 — 기본 (`src/server/u1-walking-skeleton/routes.ts`)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/health` | `{ ok: true, appVersion }`(봉투 없음). e2e 서버 준비 확인에 쓴다 |

(`/status`도 이 파일에 있지만 `main.ts`가 `serveStatus: false`로 끈다.)

### u2 — 수집·설정 (`src/server/u2-ingestion/routes.ts`, C1·C3)

| 메서드 | 경로 | 요청 | 응답·동작 |
|---|---|---|---|
| GET | `/status` | — | `ReadStatus { state: idle\|reading\|failed, lastStartedAt, lastSuccessAt, lastFailureAt, autoIntervalMinutes, unreadableLines, settingsDataMode }` |
| POST | `/reload` | — | 202 `{ accepted: true }`. 이미 읽는 중이면 409 `READ_IN_PROGRESS` |
| GET | `/sources` | — | 등록 출처 목록(+ 샘플 모드의 읽기 전용 `demo:plugins` 줄) |
| POST | `/sources` | `{ kind: local\|git-hosting\|plugin-folder, location, tokenEnvVar? }` | 201 새로 만듦 / 200 이미 있음. 검증 실패는 400(`reason`, `fields`). 토큰 값이 들어 있으면 400 `contains-token` |
| DELETE | `/sources/:sourceId` | — | 204. 모르는 id는 404. 응답 뒤 다시 읽기와 복제본 삭제 |
| GET | `/settings` | — | `Settings { language, theme, dataMode, autoIntervalMinutes }` + `recoveredSections` |
| PUT | `/settings` | 위 필드 일부(언어 ko/en, 테마 light/dark, 모드 demo/real, 간격 1~1440분) | 저장 뒤 모드나 간격이 바뀌면 다시 읽기·일정 조정 |

### u3 — 계층·사람 (`src/server/u3-hierarchy-people/routes.ts`, C2·C4·C29)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/dashboard` | 대시보드 숫자와 조직 목록 |
| GET | `/orgs` | 조직 목록(미분류는 마지막) |
| GET | `/orgs/:orgKey/projects` | 조직의 프로젝트 |
| GET | `/projects/:projectKey` | 프로젝트 상세 |
| GET | `/projects/:projectKey/spaces` | 프로젝트의 팀(스페이스) |
| GET | `/spaces/:spaceKey` | 팀 상세 |
| GET | `/spaces/:spaceKey/intents` | 팀의 인텐트(`page`) |
| GET | `/intents` | 인텐트 목록. 필터 7종 + `page`(1~10,000), 20개씩 |
| GET | `/intents/facets` | 목록 필터 선택지 |
| GET | `/intents/progress` | `keys=`(쉼표 목록, 길이 제한) → 완료 단계 수(C29). 모르는 키는 빠진다 |
| GET | `/intents/:intentKey` | 인텐트 상세 머리 |
| GET | `/search` | `q`(최대 200자) 상단 검색 |
| GET | `/people` | 사람 목록(`page`, `unresolvedPage`, 50개씩), no-store |
| GET | `/people/mapping` | 현재 모드의 매핑표 |
| PUT | `/people/mapping` | 표 전체(최대 2MB) + `baseUpdatedAt`. 다른 사람이 먼저 저장했으면 409 |
| DELETE | `/people/mapping` | 샘플 매핑표로 되돌리기 |
| GET | `/org-assignments` | 조직 지정 목록 |
| PUT | `/org-assignments` | 지정 하나(64KB 제한) |
| DELETE | `/org-assignments/:projectKey` | 지정 해제 |

모드 전환 중(저장된 모드 ≠ 스냅샷 모드)에는 상태를 바꾸는 요청이 409다(BR16.8).

### u4 — 의사결정·시간 (`src/server/u4-decisions-time/routes.ts`, C5)

| 메서드 | 경로 | 요청 | 응답 |
|---|---|---|---|
| GET | `/intents/:intentKey/stages` | — | `StageRun[]`. meta에 `checklist`, `hasAudit`, `pluginStages` |
| GET | `/intents/:intentKey/events` | `stage?`, `unit?`, `personId?` | `DecisionEvent[]`, no-store |
| GET | `/intents/:intentKey/outputs` | — | 단계 산출물·리뷰 사본 목록 |
| GET | `/intents/:intentKey/outputs/content` | `path`(필수, 1~4,096자) | `{ path, text, truncated, size }`. 목록(`openable`)에 있는 경로만. 1MB에서 UTF-8 경계로 자름. 루트 밖이나 없는 파일은 404. no-store |
| GET | `/decisions/search` | `q`(≤200), `personId`, `orgKey`·`projectKey`·`spaceKey`, `stage`, `kind`(A\|R\|a\|D\|RV), `from`·`to`(YYYY-MM-DD, 실제 날짜, from ≤ to), `page` | `DecisionHit[]`(맥락 포함), 20개씩, no-store |
| GET | `/decisions/recent` | `limit` | 최근 사람 결정(A·R·a), no-store |
| GET | `/decisions/totals` | 범위 키 하나만(`orgKey`\|`projectKey`\|`spaceKey`\|`intentKey`), `perIntent` | 경과·대기 시간, 사람 결정 수, AI 리뷰 수, 참여자 수 |

### u5 — 비용 (`src/server/u5-cost/routes.ts`, C6·C21)

| 메서드 | 경로 | 요청 | 응답 |
|---|---|---|---|
| GET | `/cost/summary` | `level`(COST_LEVELS), `key?`, `from?`, `to?`, `page?` | 합계·추정 줄·표·순위·모델/에이전트 몫. 금액은 소수 둘째 자리 USD 문자열 |
| GET | `/cost/daily` | `level`, `key?`, `from?`, `to?` | 일별 센트(최대 366일) |
| GET | `/cost/intents` | `keys`(쉼표 목록, 길이 제한) | 인텐트별 전체 기간 비용(목록의 비용 칸 일괄 로더) |

### u6 — 거버넌스 (`src/server/u6-governance/routes.ts`, C7)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/catalog` | 현재 모드의 사내 플러그인 카탈로그 |
| POST | `/catalog` | 항목 추가(64KB, 필드는 `catalog/validate.ts`가 검사) |
| PUT | `/catalog/:catalogId` | 항목 수정(`baseUpdatedAt` 충돌이면 409) |
| DELETE | `/catalog/:catalogId` | 항목 삭제 |
| DELETE | `/catalog` | 샘플 카탈로그로 되돌리기 |
| GET | `/plugin-status` | 프로젝트 × 항목 × 하니스 적용 현황(50행씩) |
| GET | `/plugin-status/cell` | 한 칸의 자세한 줄 |
| GET | `/aidlc-plugins` | AI-DLC 플러그인 채택 현황(U16) |
| GET | `/versions/summary` | AI-DLC 버전 요약 |
| GET | `/projects/:projectKey/versions` | 프로젝트의 하니스별 버전·이력 |
| GET | `/intents/:intentKey/version` | 인텐트 시점의 추정 버전 |
| GET | `/documents` | 사내 문서(DocumentKB 색인 행. 내용은 읽지 않음) |

플러그인을 설치·켜기·적용하는 라우트는 없다. 워크스페이스 파일에 쓰지 않는다.

### u7 — 시연 (`src/server/u7-demo/routes.ts`, C8)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/demo/featured` | 시연 장면이 가리킬 대표 프로젝트·인텐트 키와 근거(config\|auto\|none). 키만 담는다 |

### u8 — 보고·분석·히어로 (`src/server/u8-reports-analytics/routes.ts`, C8·C19·C22·C23)

| 메서드 | 경로 | 요청 | 설명 |
|---|---|---|---|
| GET | `/reports/summary` | `from`·`to`(둘 다 있거나 둘 다 없음, 2000~2100), `timeZone?`(서버 시간대와 같아야 함) | 기간 요약. 기간이 없으면 서버가 기본 기간을 정한다 |
| GET | `/analytics/:kind` | 위와 같음(일부 kind는 기간을 받지 않음) | kind ∈ `bottleneck`, `quality`, `org-comparison`, `rule-spread`, `plugin-spread`. 그 밖은 404 |
| GET | `/reports/trend` | 기간 | 주별 추이와 변화(좋은 방향 포함), no-store |
| GET | `/reports/activity` | 기간 | 활동 히트맵, no-store |
| GET | `/metrics/hero` | — | 대시보드 핵심 지표 4개 × 8주 + 직전 8주 대비 delta, no-store |

정해진 이름 밖의 쿼리는 400. 400 답과 로그에는 필드 이름만 담는다.

### u9 — 추적 (`src/server/u9-traceability/routes.ts`, C15~C17)

| 메서드 | 경로 | 요청 | 설명 |
|---|---|---|---|
| GET | `/intents/:intentKey/trace` | — | 추적 보기: 게이지(FR·하위 FR·NFR), 뿌리 노드, 읽기 문제(인텐트 폴더 기준 상대 경로 + 이유 코드) |
| GET | `/intents/:intentKey/trace/nodes` | `path`(노드 경로 문법, ≤512자), `offset`(≤9자) | 노드의 자식(쪽 단위) |
| GET | `/trace/intents` | — | 모든 인텐트의 추적 요약 행 |

모두 no-store. 첫 요청 때 기록을 읽는다(시작·다시 읽기 때는 읽지 않음). 다른 스냅샷으로 5번 바뀌면 409.

### u10 — 가치 지표 (`src/server/u10-value-insights/routes.ts`, C40·C41)

| 메서드 | 경로 | 요청 | 설명 |
|---|---|---|---|
| GET | `/value/insights` | `intentKey?`(없으면 조직 전체) | 리드 타임, 지렛대, 규모, 절감 추정, 보증. 숫자·enum·ISO 시각만, no-store. 모르는 키는 404 |
| GET | `/value/baseline` | — | 현재 모드의 조직 기준선(없으면 미설정 상태), no-store |
| PUT | `/value/baseline` | 닫힌 스키마(64KB). 양수, 통화 목록 | 저장. 필드별 이유 코드가 담긴 400, no-store |

## 3. 공유 계약 (`src/shared/contracts/`)

| 파일 | 계약 | 핵심 내용 |
|---|---|---|
| `common.ts` | C1 | `DataMode`, `ErrorCode`, `SourceFailureReason`, `Meta`, `Envelope`, `ApiError`, `ReadStatus`, `UNREADABLE_REASONS`(7종), `API_PREFIX`, `PAGE_SIZE=20`, `MAX_KEY_LENGTH=4096` |
| `hierarchy.ts` | C2 | 조직·프로젝트·팀·인텐트 요약/상세. 응답별 `REQUIRED_FIELDS`(통합 시험이 검사) |
| `sources.ts` | C3 | 출처, 설정 기본값(`autoIntervalMinutes: 5`, 1~1440), `SOURCE_WARNING_THRESHOLD=20`, `TOKEN_ENV_VAR_PATTERN` |
| `people.ts` | C4 | 사람·매핑표·조직 지정, `PEOPLE_PAGE_SIZE=50` |
| `decisions.ts` | C5 | `StageRun`, `DecisionEvent`, 결정 글자, `DECISION_PAGE_SIZE=20`, `MAX_CONTENT_BYTES=1MB` |
| `cost.ts` | C6 | 비용 요약·행·몫(USD 문자열), `COST_PAGE_SIZE=20` |
| `governance.ts` | C7 | 카탈로그, 적용 현황(상태 코드·이유 코드), 버전, 문서, `PLUGIN_STATUS_PAGE_SIZE=50` |
| `reports.ts`, `demo.ts` | C8 | 기간 요약, `ANALYTICS_KINDS`(5), 대표 대상 |
| `records.ts` | C9·C30 | 기록 읽기 결과 모양: `AuditEntry`(recordId `sourceId:경로#번호`, fields는 원문 그대로), `AuditFile` + `GitLookupReason`(no-git·shallow·worktree·not-committed·git-timeout·git-unreadable), `ReviewCopy`, `StageOutputFile`, `StageChecklistItem`, `CodeChangeCount`, `RuleLine`, `CatalogDocument`, `HarnessRecord`, 플러그인 기록(`PluginReadIssueReason` 10종, `PluginComposeStamp`, `HarnessPluginSelection` absent-file·no-key·list·unreadable, `PluginStageNode`, `PluginContributionKey` 8종, `PluginManifestRecord`, `PluginFolderRecord`), `PLUGIN_RECORD_REQUIRED_FIELDS` |
| `trace.ts` | C15~C17 | 추적 노드·게이지·목록 행, 노드 경로 문법(`isNodePath`) |
| `value-metrics.ts` | C19 | 히어로 지표, 주, `HERO_WEEK_COUNT`, delta |
| `charts.ts` | C21~C23 | 일별 비용, 추이, 히트맵 |
| `progress.ts` | C29 | 인텐트 진행 행(4개 필드) |
| `value-insights.ts` | C40·C41 | 가치 지표, 기준선, `Delta` |
| `status-group.ts` | BR5.6 | 상태 문자열 → 표시 묶음(진행 중·완료·보관·기타) |

## 4. 내부 API(모듈 문)

| 문 | 위치 | 쓰는 곳 |
|---|---|---|
| `readSources`, `readIntentTrace`, `createSafeFs` 등 | `server/record-reader/index.ts` | snapshot, reread, U4(content), U9 |
| `SnapshotStore.get()`, `selectIntents`, `lookupKey` | `server/snapshot/index.ts` | 모든 단위 |
| `DirectoryQuery`(C11: `listIntents`, `listProjects`, `peopleView` …) | `server/u3-hierarchy-people/directory.ts` | U4~U10 |
| `DecisionIndex.view()` → `IndexSlot` | `server/u4-decisions-time/index.ts` | U7, U8, U10 |
| `CostLedger`(`summary`, `costSummary`, `intentCosts`, `weekly`, `daily`) | `server/u5-cost/index.ts` | U7, U8, U10 |
| `Governance.view()` | `server/u6-governance/index.ts` | U8 |
| `ReportsAnalytics`, `ValueMetrics`, `CoreMetricsDoor` | `server/u8-reports-analytics/index.ts` 등 | U10 |
| `TraceIndex` | `server/u9-traceability/index.ts` | U10 |
| `AppSettings`(섹션 창: `readSection`, `writeSection`, `readParsedSection`, `updateSection`) | `server/app-settings/index.ts` | U2, U3, U6, U10 |
| VisualKit | `web/app-shell/visual/index.ts` | 모든 화면 단위 |
| `apiGet`, `apiSend` | `web/api/client.ts` | 모든 화면 단위 |
| C13 등록(`UnitRegistration`) | `web/app-shell/registry.ts` | 각 `web/u*/register.ts` |
| 슬롯 틀(C13·C26·C42: `SLOT_OWNERS` 29개, `NumberSlot`, `ListSlot`, `useSlotColumns`) | `web/u3-hierarchy-people/slots.tsx` | u3·u4 화면(슬롯을 그리는 쪽), u4~u10 `register.ts`(채우는 쪽) |
| 분할 패널 주인 규칙 | `web/app-shell/split-panel-owner.ts` | 셸(`ShellLayout`, `shell-context`) |
| 탐색기 패널 저장소(`EXPLORER_PANEL_OWNER`, `useExplorerPanelAvailable`) | `web/u1-walking-skeleton/explorer-panel-state.ts` | u1 화면과 등록 |

## 5. 외부 연동

- **Git 호스팅**(유일한 외부 네트워크): isomorphic-git + 자체 HTTP 클라이언트(`source-registry/git/http.ts`). 같은 출처(origin)로만 보내고, 리다이렉트는 최대 5번, 응답 120MB, 데이터 없음 30초, 전체 5분, 로컬 처리 2분. 토큰은 `onAuth` 안에서만 `process.env[tokenEnvVar]`로 읽어 Basic 인증으로 보낸다. TLS 검증은 Node 기본값.
- **로컬 파일**: 등록된 워크스페이스 폴더, `demo/`, 이 컴퓨터의 `~/.claude/plugins/installed_plugins.json`(읽기 전용).
- 그 밖의 외부 서비스(모델 API, 클라우드, DB)는 없다.
