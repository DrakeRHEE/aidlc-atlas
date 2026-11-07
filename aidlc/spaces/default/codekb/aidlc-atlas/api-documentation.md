# API 문서 — AIDLC Atlas

> 기준: 커밋 `b4c9bec7905b79d70bd2d6aab6a88e6a4e7414b8`. 서버 라우트는 `src/server/u*/routes.ts`, 응답 모양은 `src/shared/contracts/*.ts`. 계약 번호(C1~C29)는 코드 주석이 쓰는 이름이다.

## 공통 규칙 (http-boundary, C1)

- **주소**: `http://127.0.0.1:<ATLAS_PORT, 기본 4780>`, API 접두 `/api/v1`(`API_PREFIX`). 개발 모드(`ATLAS_DEV=1`)는 Vite `5173`도 허용.
- **인증**: 없음. 대신 모든 요청의 `Host`가 `127.0.0.1:<port>`·`localhost:<port>`여야 하고, GET·HEAD가 아닌 요청은 `Origin`도 같은 목록이어야 한다. 아니면 403 `FORBIDDEN_ORIGIN`.
- **응답 봉투**: 성공 `{ data, meta }`. `meta`는 `dataMode`(`demo`|`real`), `snapshotId`, `readAt`, `partial`, `failedSources[]`, 필요하면 `page`(page, pageSize, totalRows) 등 단위별 추가 필드.
- **오류**: `{ error: { code, message, details: { requestId, … } } }`. 코드 `NOT_FOUND`(404), `INVALID_INPUT`(400, `details.fields[{field, reason}]`), `READ_IN_PROGRESS`(409, 스냅샷이 계속 바뀜), `CONFLICT`(409, `details.reason`), `FORBIDDEN_ORIGIN`(403), `INTERNAL`(500). 보낸 값은 되돌려 주지 않는다.
- **보안 머리**: CSP(`default-src 'self'; script-src 'self'; font-src 'self' data:; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`), `x-content-type-options: nosniff`, `referrer-policy: no-referrer`. 사람·추적 응답은 `cache-control: no-store`.
- **본문 한도**: 매핑표 2MB, 그 밖의 POST·PUT 64KB(`MAX_SMALL_BODY_BYTES`). JSON만.
- **로그**: 요청 줄에는 라우트 틀만(질의·경로 값 없음).
- **정적 파일**: `/assets/*`는 1년 캐시, `index.html`은 `no-cache`. `/api` 밖의 확장자 없는 GET은 `index.html`(SPA).

## 경로 목록 (등록되는 경로·메서드 57개)

### U1·U2 — 상태와 출처, 설정 (C1, C3)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/health` | `{ ok, appVersion }` |
| GET | `/status` | 읽기 상태(`idle`·`reading`·`failed`), 마지막 시작·성공·실패 시각, 자동 주기, 읽지 못한 기록 수, 저장된 데이터 모드 |
| POST | `/reload` | 다시 읽기 요청. 읽는 중이면 409 |
| GET | `/sources` | 등록한 출처와 상태·역할·프로젝트 키 |
| POST | `/sources` | 본문 `{ kind: 'local'|'git-hosting', location, tokenEnvVar? }`. 로컬은 절대 경로 + `aidlc/spaces/` 필요, Git은 https만 |
| DELETE | `/sources/:sourceId` | 출처 삭제(Git 복제본 정리) |
| GET | `/settings` | 데이터 모드, 자동 주기, 언어, 테마 |
| PUT | `/settings` | 위 값 바꾸기(부분) |

### U3 — 계층, 검색, 사람, 조직 지정 (C2, C4, C29)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/dashboard` | `DashboardCounts`(조직·프로젝트·팀·인텐트·진행 중·미분류 프로젝트 수, 조직 목록) |
| GET | `/orgs` | 조직 목록(미분류 마지막) |
| GET | `/orgs/:orgKey/projects` | 조직의 프로젝트 |
| GET | `/projects/:projectKey` | 프로젝트 상세(조직, 매핑 근거, 저장소, 출처, 하니스, 팀) |
| GET | `/projects/:projectKey/spaces` | 프로젝트의 팀(스페이스) |
| GET | `/spaces/:spaceKey` | 팀 상세 |
| GET | `/spaces/:spaceKey/intents?page=` | 팀의 인텐트 |
| GET | `/intents?orgKey&projectKey&spaceKey&status&scope&harness&from&to&page` | 인텐트 목록(20개씩) |
| GET | `/intents/facets` | 목록 필터 선택지 |
| GET | `/intents/progress?keys=` | C29 인텐트 진행도(끝난 단계 n / m) 여러 개 |
| GET | `/intents/:intentKey` | 인텐트 상세(이름, 범위, 상태, 현재 단계, 시작, 페이즈 진행) |
| GET | `/search?q=` | 조직·프로젝트·팀·인텐트·사람 검색(200자) |
| GET | `/people?page&unresolvedPage` | 사람과 미확인 클론(50개씩, no-store) |
| GET | `/people/mapping` | 현재 모드 매핑표 |
| PUT | `/people/mapping` | `{ mapping, baseUpdatedAt }`, 겹친 저장은 409 |
| DELETE | `/people/mapping` | 매핑표 지우기 |
| GET | `/org-assignments` | 관리자 조직 지정 |
| PUT | `/org-assignments` | `{ projectKey, orgKey? , orgName? }` |
| DELETE | `/org-assignments/:projectKey` | 자동 조직으로 되돌리기 |

키 모양: `projectKey` = 정규화한 `host/path` 또는 `path:<실제 경로>`, `spaceKey` = `projectKey/스페이스`, `intentKey` = `spaceKey/기록 폴더 이름`. 경로에는 `encodeURIComponent`로 한 조각에 넣는다(최대 4096자, `maxParamLength` 20000).

### U4 — 단계 실행, 의사결정, 산출물 (C5, C6)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/intents/:intentKey/stages` | `StageRun[]`(단계·단위·페이즈·시작·대기 구간·완료·결과·산출물·코드 변경 수), `meta.checklist`(상태 파일 Stage Progress 줄), `meta.hasAudit` |
| GET | `/intents/:intentKey/events?stage&unit&personId` | 의사결정 사건(질문·답·승인 대기·승인·수정 요청·리뷰·지적 처리) |
| GET | `/intents/:intentKey/outputs` | 산출물·리뷰 사본 목록 |
| GET | `/intents/:intentKey/outputs/content?path=` | 목록에 정확히 있는 경로만, 워크스페이스 안쪽 실제 경로, 1MB까지 |
| GET | `/decisions/search?orgKey&projectKey&spaceKey&q&personId&stage&kind&from&to&page` | 의사결정 찾기(범위, 글자, 사람, 단계, 종류 글자, 기간) |
| GET | `/decisions/recent?limit=` | 최근 사람 결정 |
| GET | `/decisions/totals?orgKey&projectKey&spaceKey&intentKey&perIntent` | 경과·대기·사람 결정·AI 리뷰 합계 |

### U5 — 비용 (C20, C21)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/cost/summary?level&key&from&to&page` | 범위 × 기간 합계, 추정치, 인텐트 순위, 모델·에이전트 비중 |
| GET | `/cost/daily?level&key&from&to` | 날짜별 비용(최대 366일) |
| GET | `/cost/intents?keys=` | 목록 칸용 인텐트 비용 여러 개 |

### U6 — 플러그인 카탈로그, 적용 현황, 버전, 문서 (C7, C19)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/catalog` | 현재 모드의 카탈로그 `CatalogView { entries, updatedAt, isDemoBase }`, `meta.droppedEntries`, `meta.demoBaseBroken` |
| POST | `/catalog` | 항목 더하기 `{ entry: CatalogEntryInput, baseUpdatedAt }` |
| PUT | `/catalog/:catalogId` | 항목 고치기(같은 본문) |
| DELETE | `/catalog/:catalogId?baseUpdatedAt=` | 항목 지우기 |
| DELETE | `/catalog?scope=demo-section` | 샘플 카탈로그를 기본값으로 되돌리기(샘플 모드만) |
| GET | `/plugin-status?orgKey&projectKey&page` | 적용 현황 표(50개 프로젝트씩): 행 = 프로젝트, 열 = 카탈로그 항목, 칸 = 하니스 줄마다 짧은 상태·이유 코드, 행 요약 "켜짐 n/m", `meta.unknownByReason` |
| GET | `/plugin-status/cell?projectKey&catalogId` | 한 칸의 하니스 줄 전체 `PluginCell[]`(상태, 맞춘 방법 id/name, 맞은 키, 이 컴퓨터 설치 여부, 이유, 이유 파일, 클론마다 다름) |
| GET | `/versions/summary` | (하니스, 버전) 묶음별 프로젝트 |
| GET | `/projects/:projectKey/versions` | 프로젝트 × 하니스 현재 버전, 최신보다 낮음 |
| GET | `/intents/:intentKey/version` | 인텐트 추정 버전(표식 이력) |
| GET | `/documents?spaceKey&intentKey` | DocumentKB 색인 행(내용은 읽지 않음) |

`CatalogEntry`: `catalogId`(`cat-` + 12자), `name`(100자, NFKC·소문자로 겹치면 안 됨), `tool`(100자), `harnessAvailability`(6개 하니스 → boolean), `pluginIds`(하니스 → id, 100자), `description`(500자), `docLink`(http/https, 사용자 정보 금지, 500자), `updatedAt`. 항목 500개까지.

`PluginState`: `enabled` | `installed-disabled` | `not-applied` | `unknown` | `not-offered`. `UnknownReason`: `no-harness-folder` | `settings-unreadable` | `unknown-harness` | `harness-unsupported`. 맞추기: 하니스의 plugin id가 있으면 설정 키와 정확히 같을 때, 없으면 키의 `@` 앞부분이 항목 이름과 NFKC·소문자로 같을 때. 판정은 Claude Code의 커밋된 `settings.json` `enabledPlugins`만 쓴다. **설치·켜기·적용 경로는 없다.**

### U7 — 시연 (C8)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/demo/featured` | 시연 대표 프로젝트·인텐트(샘플 모드는 `demo/demo-guide.json`, 실제 모드는 사람 결정 수 + 비용 점수) |

### U8 — 보고, 분석, 핵심 지표 (C8, C19, C22, C23)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/reports/summary?from&to&timeZone` | 기간 요약(완료·진행 중, 경과·대기, 비용, 사람 결정, 조직별). 기간이 없으면 서버가 기본 기간을 고름 |
| GET | `/analytics/:kind?from&to` | `bottleneck` | `quality` | `org-comparison` | `rule-spread`(그 밖은 404) |
| GET | `/reports/trend?from&to` | 직전 기간 대비 증감 + 8주 추이(no-store) |
| GET | `/reports/activity?from&to&humanOnly` | 요일 × 시간 활동 히트맵(no-store) |
| GET | `/metrics/hero?timeZone` | 대시보드 핵심 지표 4개와 8주 값(no-store) |

### U9 — 추적 (C15, C16, C17)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/intents/:intentKey/trace` | `TraceView`: hasTrace, 게이지(상위 FR·하위 FR 연결, NFR Met), 끊긴 연결 수, 읽기 문제, 알 수 없는 값 수, 뿌리 노드와 첫 단계 자식 |
| GET | `/intents/:intentKey/trace/nodes?path&offset` | 한 노드의 자식(200개 넘으면 100개씩) |
| GET | `/trace/intents` | 모든 인텐트의 추적 요약 행(끊김 많은 순) |

## 내부 계약 (서버 안)

| 계약 | 위치 | 쓰는 곳 |
|---|---|---|
| C14 기록 읽기 `readSources(sources, options)` → `ReadOutcome` | `record-reader/index.ts` | reread-manager, snapshot/load |
| C18 추적 읽기 `readIntentTrace(target, options)`, `statIntentTrace` | `record-reader/index.ts` → `trace.ts` | server-u9 |
| C9 기록 모양 `WorkspaceRecord`/`SpaceRecord`/`IntentRecord`/`HarnessRecord` | `record-reader/types.ts`, `shared/contracts/records.ts` | snapshot, 각 단위 |
| C11 `DirectoryQuery`: `intentContext`, `listIntents`, `resolveClone`, `person`, `peopleView`, `listProjects` | `u3-hierarchy-people/directory.ts` | U4·U5·U6·U8·U9 |
| U4 `DecisionIndex.view()` | `u4-decisions-time/index.ts` | U7·U8 |
| U5 비용 장부(`summary`, `weekly`, `daily`, `intentCosts`) | `u5-cost/index.ts` | U7·U8 |
| U6 `Governance`(`view`, `statusPage`, `cell`, `versionSummary`, `projectVersions`, `intentVersion`, `documents`) | `u6-governance/index.ts` | U8(조직 비교) |
| U7 `loadReportPeriod` | `u7-demo/index.ts` | main → U8 |
| C10 구역 파일 `readParsedSection`·`updateSection` | `app-settings/index.ts` | U2·U3·U6 |
| C12 시간 규칙 | `shared/time-rules/index.ts` | U4·U8 서버, U4·U8 화면 |

## 화면 확장 계약 (C13, C25, C26)

- `UnitRegistration { unit, routes[{path, component, titleKey?}], menu[{textKey, href, order?}], messages{ko, en}, topBar?, topBarOrder?, useNotices?, slots?, splitPanel?{component, header}, provider? }`(`app-shell/registry.ts`). 경로 패턴은 `:name` 한 조각, 정확한 경로가 먼저.
- 숫자 자리 25개(`u3-hierarchy-people/slots.tsx` `SLOT_OWNERS`): `dashboard.card.{elapsed,decisions,cost}`, `dashboard.recentDecisions`, `dashboard.hero`, `dashboard.onboarding.demo`, `project.summary.{elapsed,cost,pluginsEnabled,versions}`, `project.header.badges`, `space.intentList.{elapsed,participants,cost}`, `intentList.cost`, `intent.detail.{timeline,graph,outputs,feed,documents,version,trace,traceSummary,cost}`, `search.footer.decisionSearch`. 자리 부품은 `{ slotId, context }`를 받는다.
- 분할 패널: `splitPanel`을 등록한 첫 단위만 그린다. 열기·닫기는 `useSplitPanel()`.
- VisualKit(C25) 문: `src/web/app-shell/visual/index.ts`.
