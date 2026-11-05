# API 문서 — AIDLC Atlas

> 기준: 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`. 근거는 `src/server/*/routes.ts`와 `src/shared/contracts/`다. 모양 이름은 `src/shared/contracts/`의 TypeScript 형식이다.

## 공통 규칙 (C1, `src/server/http/app.ts`, `src/shared/contracts/common.ts`)

- 접두: `/api/v1` (`API_PREFIX`). 한 버전만 유지한다.
- 바인딩: `127.0.0.1:<ATLAS_PORT, 기본 4780>`. Host 머리가 `127.0.0.1:<port>`·`localhost:<port>`(개발 모드는 5173 포함)가 아니면 403 `FORBIDDEN_ORIGIN`. GET·HEAD가 아닌 요청은 Origin 머리도 같은 목록이어야 한다.
- 인증: 없음(이 컴퓨터 전용, Host/Origin 검사가 경계). 요청 속도 제한: 없음.
- 응답 봉투: `Envelope<T> = { data: T, meta: Meta }`, `Meta = { dataMode, snapshotId, readAt, partial, failedSources[], page? }`. 목록은 `meta.page = { page, pageSize, total }`(기본 20개).
- 오류: `{ error: { code, message, details? } }`, `code ∈ NOT_FOUND | INVALID_INPUT | READ_IN_PROGRESS | CONFLICT | FORBIDDEN_ORIGIN | INTERNAL`. 400은 `details.fields: [{ field, reason }]`만 주고 보낸 값을 되돌려 주지 않는다. 500은 `details.requestId`.
- 보안 머리(모든 응답): `content-security-policy: default-src 'self'; script-src 'self'; font-src 'self' data:; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`.
- 키 경로 매개변수: URL 인코딩된 한 조각(`%2F` 포함), 디코딩 뒤 4096자까지(`MAX_KEY_LENGTH`). 키 모양: `projectKey`(정규화한 원격 `host/owner/repo` 또는 `path:<실제 경로>`), `spaceKey = projectKey + '/' + space`, `intentKey = spaceKey + '/' + 기록 폴더 이름`.
- 사람·기록 원문이 담긴 응답은 `cache-control: no-store`.
- 화면 파일: API가 아닌 GET 중 마지막 조각에 점이 없거나 `%`가 있으면 `index.html`(no-cache), `/assets/*`는 1년 캐시. 나머지(예: `/favicon.ico`)는 404 JSON.

## 엔드포인트 목록

### U1 (`src/server/u1-walking-skeleton/routes.ts`)

| 메서드 | 경로 | 질의 / 본문 | 응답 |
|---|---|---|---|
| GET | `/health` | — | `Health { ok: true, appVersion }` (봉투 없음) |

### U2 (`src/server/u2-ingestion/routes.ts`) — 읽기 상태와 출처

| 메서드 | 경로 | 질의 / 본문 | 응답 |
|---|---|---|---|
| GET | `/status` | — | `ReadStatus { state: idle|reading|failed, lastStartedAt, lastSuccessAt, lastFailureAt, autoIntervalMinutes, unreadableLines, settingsDataMode }` |
| POST | `/reload` | — | 202 시작 / 409 `READ_IN_PROGRESS` 읽는 중 |
| GET | `/sources` | — | `Source[]` (토큰 변수 이름만) |
| POST | `/sources` | `{ kind: local|git-hosting, location, tokenEnvVar? }` | 201 새로 등록 / 200 이미 있음, `Source`, 400 `details.fields` |
| DELETE | `/sources/:sourceId` | — | 204 (로컬 폴더는 지우지 않음, Git 복제본만 지움) |
| GET | `/settings` | — | `SettingsView` (language, theme, dataMode, autoIntervalMinutes …) |
| PUT | `/settings` | `Partial<Settings>` | 저장 후 다시 읽기 예약 |

### U3 (`src/server/u3-hierarchy-people/routes.ts`) — 계층과 사람 (C2, C4)

| 메서드 | 경로 | 질의 / 본문 | 응답 |
|---|---|---|---|
| GET | `/dashboard` | — | `DashboardCounts { orgCount, projectCount, spaceCount, intentCount, inFlightCount, unassignedProjectCount, orgs: OrgSummary[] }` |
| GET | `/orgs` | — | `OrgSummary[]` |
| GET | `/orgs/:orgKey/projects` | — | `ProjectSummary[]` |
| GET | `/projects/:projectKey` | — | `ProjectDetail` (조직 매핑 근거, repositories, sources, spaces) |
| GET | `/projects/:projectKey/spaces` | — | `SpaceSummary[]` |
| GET | `/spaces/:spaceKey` | `page` | `SpaceDetail` (첫 쪽 intents 포함) |
| GET | `/spaces/:spaceKey/intents` | `page` | `IntentSummary[]` |
| GET | `/intents` | `orgKey, projectKey, spaceKey, status(in-flight|complete|archived|other), scope, harness, from, to (YYYY-MM-DD), page` | `IntentSummary[]` (기본 정렬, 20개씩) |
| GET | `/intents/facets` | — | `IntentFacets` (지금 스냅샷에 있는 값들) |
| GET | `/intents/:intentKey` | — | `IntentDetail` (`IntentSummary` + `phaseProgress`) |
| GET | `/search` | `q` (200자까지) | `SearchHit[]` (종류마다 5개) |
| GET | `/people` | `page, unresolvedPage` | `PeopleView` (50개씩) |
| GET | `/people/mapping` | — | `PeopleMapping` |
| PUT | `/people/mapping` | `{ mapping, baseUpdatedAt }` (2MB) | 409 `stale-mapping` / `mode-switching` |
| DELETE | `/people/mapping` | — | 샘플 구역 매핑표 지움 |
| GET | `/org-assignments` | — | `OrgAssignment[]` |
| PUT | `/org-assignments` | `{ projectKey, orgKey? , orgName? }` | 저장된 지정 |
| DELETE | `/org-assignments/:projectKey` | — | 자동으로 되돌리기 |

`IntentSummary` 필드: `intentKey, spaceKey, label, scope, status, currentStage, startedAt, harness, projectKey, orgKey, orgName, projectName, spaceName`. 단계 목록·진행률·완료 시각은 없다.

### U4 (`src/server/u4-decisions-time/routes.ts`) — 시간과 의사결정 (C5)

| 메서드 | 경로 | 질의 | 응답 |
|---|---|---|---|
| GET | `/intents/:intentKey/stages` | — | `StageRun[]`, `meta.checklist: StageChecklistItem[]`, `meta.hasAudit` |
| GET | `/intents/:intentKey/events` | `stage?, unit?, personId?` | `DecisionEvent[]`, `meta.unplacedEvents`, `meta.brokenDispositions` (no-store) |
| GET | `/intents/:intentKey/outputs` | — | `IntentOutputs { groups: OutputGroup[], units, codeChanges, documents, paths }` |
| GET | `/intents/:intentKey/outputs/content` | `path` (목록에 있는 경로만) | `OutputContent { path, text, truncated, size }` (1MB까지, no-store) |
| GET | `/decisions/search` | `q, personId, orgKey, projectKey, spaceKey, stage, kind (A|R|a|D|RV), from, to, page` | `DecisionHit[]` 최신순 20개 |
| GET | `/decisions/recent` | `limit` (기본 5, 최대 50) | `DecisionHit[]` |
| GET | `/decisions/totals` | `orgKey | projectKey | spaceKey | intentKey` (하나만), `perIntent` | `Totals { elapsedHours, waitHours, humanDecisions, aiReviews, participants, unresolvedParticipants }` 또는 `IntentTotals[]` |

- `StageRun`: `stageRunId, intentKey, stage, unit, phase, startedAt, awaitingApprovalAt, waitIntervals[{start,end,closedBy}], completedAt, outcome(in-progress|awaiting-approval|revising|approved|skipped), outputs[{path,kind,name}], codeChanges`.
- `DecisionEvent`: `eventId, stage, unit, stageRunId, kind, subkind(question-reply|question-answered|summary-confirmation|plan-approval|gate|autonomous), letter(A|R|a|D|RV|null), occurredAt, actorKind(human|ai-reviewer|agent), personKey, personId, personBasis, displayName, isBot, reviewer, questionText, options, answerText, feedback, verdict, iteration, findingDispositions[], dispositionsRaw, mergedReplyIds, relatedOutputs`.
- 시간 값은 반올림하지 않은 시간(h). 화면이 `formatHours`로 소수 첫째 자리까지 그린다.
- 없는 것: 사람 참여 시간(work 구간) 합, 자동 승인 수, 날짜·주·요일×시간별 묶음.

### U5 (`src/server/u5-cost/routes.ts`) — 비용 (C6)

| 메서드 | 경로 | 질의 | 응답 |
|---|---|---|---|
| GET | `/cost/summary` | `level (org|project|space|intent, 필수), key?, from?, to?, page` | `CostSummary { level, key, period, totalUsd, isEstimate, includedIntentCount, excludedIntentCount, excludedByReason, inProgressIntentCount, hasUnpriced, hasCostEver, byModel: ShareRow[], byAgent: ShareRow[], roundingDiffUsd, agentRoundingDiffUsd, rows: CostRow[], ranking: RankRow[] }`, `meta.timeZone`, `meta.brokenCostFields`, `meta.nonMonotonicCostStages` |
| GET | `/cost/intents` | `keys` (쉼표, 50개·8,000자까지) | `IntentCostItem[] { intentKey, status, noInfoReason, usd, inProgress, hasUnpriced }` |

금액은 문자열(`"12.34"`)이다. 기간은 서버 시간대의 날짜로 나눈다. 날짜별 추이를 한 번에 주는 경로는 없다.

### U6 (`src/server/u6-governance/routes.ts`) — 플러그인·버전·문서 (C7)

| 메서드 | 경로 | 질의 / 본문 | 응답 |
|---|---|---|---|
| GET | `/catalog` | — | `CatalogView` |
| POST | `/catalog` | `SaveCatalogRequest` (64KB) | 저장된 항목 |
| PUT | `/catalog/:catalogId` | `SaveCatalogRequest` | 저장된 항목, 409 `stale-catalog` |
| DELETE | `/catalog/:catalogId` | `baseUpdatedAt?` | 204 |
| DELETE | `/catalog` | `scope=demo-section` | 샘플 기본값으로 되돌리기 |
| GET | `/plugin-status` | `orgKey?, projectKey?, page` | `PluginStatusPage` (50 프로젝트씩) |
| GET | `/plugin-status/cell` | `projectKey, catalogId` | `PluginCell` |
| GET | `/versions/summary` | — | `VersionGroup[]` |
| GET | `/projects/:projectKey/versions` | — | `HarnessVersion[]` |
| GET | `/intents/:intentKey/version` | — | `IntentVersionEstimate` |
| GET | `/documents` | `spaceKey?, intentKey?` | `ReferenceDocument[]` (본문 없음) |

### U7 (`src/server/u7-demo/routes.ts`) — 시연 (C8)

| 메서드 | 경로 | 질의 | 응답 |
|---|---|---|---|
| GET | `/demo/featured` | — | `FeaturedTargets { mode, featuredProjectKey, featuredIntentKey, featuredPersonId: null, basis, selfIncluded }` (키만) |

### U8 (`src/server/u8-reports-analytics/routes.ts`) — 보고·분석 (C8)

| 메서드 | 경로 | 질의 | 응답 |
|---|---|---|---|
| GET | `/reports/summary` | `from?, to?` (둘 다 또는 둘 다 없음, 2000~2100), `timeZone?` (서버 시간대와 같아야 함) | `PeriodSummary { period, dataMode, generatedAt, hasActivity, totals: SummaryMetrics, byOrg: OrgSummaryRow[], completedWithoutTime }`, `meta.timeZone`, `meta.defaultPeriod` |
| GET | `/analytics/:kind` | `kind ∈ bottleneck | quality | org-comparison | rule-spread` (그 밖은 404, `tool-links` 포함), 기간 질의는 bottleneck·quality만 | `BottleneckAnalytics` / `QualityAnalytics` (주·월 묶음, `coverage: 'none'`) / `OrgComparisonAnalytics` / `RuleSpreadAnalytics` |

`SummaryMetrics`: `completedIntents, inFlightIntents, elapsedHours, waitHours, costUsd, costExcludedIntents, decisionCount`. 전 기간과의 비교 값은 없다(화면이 두 번 부르면 만들 수 있다).

## 내부 계약 (모듈 사이)

| 계약 | 제공 | 쓰는 곳 | 내용 |
|---|---|---|---|
| record-reader 진입 | `src/server/record-reader/index.ts` | reread, snapshot, U4 content, 시험 | `readSources(sources, options): ReadOutcome`, 파서 함수들(`parseAuditChunk`, `parseState`, `parseRules`, `parseDocumentIndex`, `parseRepoBundle`), `createSafeFs` |
| C9 기록 모양 | `src/shared/contracts/records.ts` + `record-reader/types.ts` | U3~U8 | `WorkspaceRecord → SpaceRecord → IntentRecord { auditEntries, auditFiles, reviewCopies, stageOutputs, stageChecklist, codeChanges, … }` (더하는 필드는 선택 필드로) |
| C11 DirectoryQuery | `src/server/u3-hierarchy-people/directory.ts` | U4, U5, U6, U8 | `listIntents`, `listProjects`, `peopleView().resolve(projectKey, cloneId)` 등 |
| C12 TimeRules | `src/shared/time-rules/index.ts` | U4 서버, U8 서버, 화면 | `runTotal`, `stageTotals`, `intentTotal`, `periodRunTotal`, `periodIntentTotal`, `participationSegments`, `runWaits`, `waitEntries`, `laneSummary`, `formatHours`, `elapsedLabel` |
| U4 문 | `src/server/u4-decisions-time/index.ts` | U7, U8 | `DecisionIndex.view()` → 슬롯(`timeline`, `aggregate`, `full()`), `isHumanDecision`, `sumAggregates` |
| U5 문 | `src/server/u5-cost/index.ts` | U7, U8 | `CostLedger.summary`, 인텐트 비용 |
| U6 문 | `src/server/u6-governance/index.ts` | U8 | `Governance.view()` |
| U7 문 | `src/server/u7-demo/index.ts` | main, U8 | `loadReportPeriod`, `DemoFeatured` |
| C13 화면 등록 | `src/web/app-shell/registry.ts` | 웹 단위 전부 | `UnitRegistration { unit, routes, menu, messages, topBar?, useNotices?, slots?, splitPanel?, provider? }` |
| C13 숫자 자리 | `src/web/u3-hierarchy-people/slots.tsx` | U4, U5, U6, U7 | 자리 id 20개(`dashboard.card.elapsed|decisions|cost`, `dashboard.recentDecisions`, `project.summary.*`, `project.header.badges`, `space.intentList.*`, `intentList.cost`, `intent.detail.timeline|graph|feed|outputs|documents|version`, `search.footer.decisionSearch`) |

## C14 기록 읽기 계약 중 이번 인텐트와 관련된 부분

- 지금 읽는 단계 산출물: 단계 폴더와 `construction/<unit>/<stage>/`의 파일 **이름·경로**(`StageOutputFile`), `reviews/review-NN.md` 이름, 그리고 내용 예외 하나 — `construction/<unit>/code-generation/source-manifest.json`의 `writes` 배열 길이(256KB 한도).
- 지금 읽지 않는 것: `*/traceability.json` 내용, build-and-test 단계의 결과 표(Target Verification Matrix), 단계 산출물 본문(화면 [열기] 때만 1MB까지 원문 그대로).
- 계약 소유 규칙: 응답·기록 모양에 필드를 더하는 것은 자유, 삭제·이름 변경·필수 필드 추가는 제공·사용 단위를 같은 Bolt에서 함께 바꾼다. 기록 형식이 바뀌면 C14(record-reader)만 고친다.
