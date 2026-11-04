# 코드 생성 계획 — U6 거버넌스

## Summary

- Builds: 사내 도구·플러그인 카탈로그(등록·수정·삭제, 모드별 저장, 데모 기본), 프로젝트 × 항목 × 하니스 적용 현황(대표 클론, 켜짐·설치됨·꺼짐·미적용·확인 불가·제공 안 함), AI-DLC 버전(현재·최신보다 낮음·분포·인텐트 추정), 사내 문서, 칸 넷
- Touches: 새로 `src/server/u6-governance/**`, `src/web/u6-governance/**`, `tests/u6-governance/**`, `tests/e2e/u6-governance/**`, 데모 조각 셋; 바꿈 `src/server/record-reader/{extras,types}.ts`(disabledPlugins, 더하기만), `src/server/app-settings`(구역 `catalog-demo`), `src/server/u3-hierarchy-people/directory.ts`(C11 `listProjects()`), `src/shared/contracts/**`, `src/server/main.ts`(등록 한 줄), `eslint.config.js`, `vitest.config.ts`, `README.md`
- Tests: Vitest 단위·통합 약 100개(구성 요소 14개 × 5~8개, 성능·메모리·린트 경계 포함) + Playwright 끝-끝 8개, U1~U5 시험 537개는 그대로 통과

## 입력과 방식

> 입력: `construction/u6-governance/functional-design/`(entities.md, rules.md BR44~BR53, functional-spec.md W26~W29·C19-1~4·6절 데모 조각), `construction/u6-governance/nfr-requirements/`(NFR1.52~NFR1.59, NFR2.32~NFR2.36, NFR3.5, NFR4.4, NFR5.8, NFR6.48~NFR6.56, NFR7.14~NFR7.15, NFR8.6, NFR9.13, NFR10.8, NFR11.8), `construction/u6-governance/nfr-design/`(logical-components.md, reliability-design.md의 U6 조립 옵션, security-design.md, performance-design.md, scalability-design.md, observability-design.md), `construction/u6-governance/infrastructure-design/`(infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md), `inception/contract-design/contract-summary.md`(C7과 U6 더함, C9, C10, C11, C13), `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`(FR9, FR10), U1~U5 코드(`src/**`, `tests/**`), Claude Code 플러그인 도구 `.claude/tools/aidlc-plugin.ts`(형식만 참고).
>
> 방식: 테스트 후작성(test-after). 층마다 구현한 뒤 같은 단계 안에서 그 층의 테스트를 쓰고 돌린다. 새 실행 의존은 없다. GitHub Actions 파일은 뒤의 CI Pipeline 단계가 만든다.
>
> 다른 단위 파일을 바꾸는 것(설계에서 정한 것만): U2 `record-reader/{extras,types}.ts`(BR52.1: `disabledPlugins`, enabledPlugins 모양 오류 ReadIssue — 더하기만), U2 `app-settings`의 구역 목록에 `catalog-demo`(C10), U3 `directory.ts`에 C11 `listProjects()`(projectKey, 표시 이름, orgKey, 조직 이름, sources { sourceId, kind } — 더하기만), `src/shared/contracts/`(C7 타입), `src/server/main.ts` 등록 한 줄, `eslint.config.js`, `vitest.config.ts`, `README.md`, 데모 조각 셋(`demo/plugin-catalog.json`, `demo/workspaces/orders/.claude/settings.json`, `demo/workspaces/orders/aidlc/spaces/default/knowledge/documentkb/index.json`). U1 `http/app.ts`·`errors.ts`, U3 `routes.ts`·`mapping-store.ts`, U4·U5 소스는 고치지 않는다. `.prettierignore`도 고치지 않는다(`demo/`는 이미 빠짐).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "mvp",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(Q4 = A). 1인 + AI로 약 한 달이라는 일정과, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있다는 점에서 구현 뒤 테스트가 부담이 가장 적다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 Bolt의 정식 산출물이다. 테스트 없는 Bolt는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 이 기준은 단계를 통과시키려고 낮추지 않는다. (Q5)\n- 검사는 두 겹이다: (1) Bolt를 `main`에 병합하기 전에 로컬에서 린트·테스트·커버리지 검사를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 검사를 다시 돌린다. (Q5)\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(`discovered-rules.md`의 Forbidden 규칙, Q10).\n- 테스트·커버리지 도구는 기술 스택이 정해지는 단계에서 그 언어의 표준 도구로 정한다."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:e8035f40ac69659d050516d32264c57494c60a7a35f607150d87bce8356aebdc",
  "contract_sha256": "sha256:a9bf2f001b3b78e9cee0ff656fbd6e631dea2b2136e1b9421bbdd5e1b7955ca0"
}
```

## 단계

### Step 1: 틀, 계약 타입, 경계 설정, 데모 조각
- [x] 폴더 틀: `src/server/u6-governance/{catalog/,rules/,index.ts,routes.ts,register.ts}`, `src/web/u6-governance/{slots/,register.ts}`
- [x] `src/shared/contracts/governance.ts` + `index.ts` 내보내기: C7 `CatalogEntry`·`CatalogEntryInput`·`PluginStatusPage`(행·짧은 칸 키)·`PluginCellDetail`·`HarnessVersion`·`VersionGroup`·`IntentVersionEstimate`·`ReferenceDocument`, 상태·이유·basis 열거값, `GOVERNANCE_REQUIRED_FIELDS`, 알려진 하니스 목록
- [x] `eslint.config.js`: `src/server/u6-governance/**` 블록(쓰기 fs·`child_process`·네트워크 import, 전역 fetch·XMLHttpRequest·WebSocket, 런타임 RegExp 금지 — U1~U5 제한 다시 적음), `rules/**` 시계 선택자, 앞 단위(U1~U5 서버 블록, `src/web/**`)에 `u6Whole`, U7·U8용 `u6Internals`(index.ts만)
- [x] 데모 조각 셋(functional-spec.md 6절): `demo/plugin-catalog.json`(항목 넷, 링크 `https://docs.example.com/...`), `demo/workspaces/orders/.claude/settings.json`(`enabledPlugins`: `jira-sync@demo-market` true, `figma-handoff@demo-market` false), orders `default` 스페이스 `knowledge/documentkb/index.json`(지어낸 문서 둘, 하나는 checkout-redesign UUID에 연결, URL 없음)

### Step 2: 시험 도구 준비와 단위 범위 명령
- [x] `vitest.config.ts`: `server` include에 `tests/u6-governance/server/**/*.test.ts`·`tests/u6-governance/web/**/*.test.ts`, exclude에 `tests/u6-governance/server/memory/**`, `web` include에 `tests/u6-governance/web/**/*.test.tsx`, `memory` include에 `tests/u6-governance/server/memory/**/*.test.ts`. `thresholds`에 `'src/server/u6-governance/rules/**': { lines: 95 }`(전체 80·time-rules 95·u5 ledger 95 그대로)
- [x] `tests/u6-governance/fixtures/`: `workspaces.ts`(시험 안 임시 폴더에 워크스페이스: settings.json 모양 여럿, 깨진 JSON, harness.json, installed_plugins.json 있음·없음, isomorphic-git 커밋으로 표식 이력, 클론 둘(로컬·Git), Kiro 폴더, 문서 색인), `governance-builder.ts`(작은 스냅샷·IntentSummary·프로젝트 목록), `synth-governance.ts`(설계 한계 규모, 시드 고정)
- [x] 데모 값 확인 시험 하나(`demo-values.test.ts`)로 `npx vitest run tests/u6-governance`가 도는지 확인(unit-test-instructions.md의 명령)

### Step 3: 데이터 층 — 기록 읽기·계층 넓히기 구현 (BR52.1, C11, NFR6.53)
- [x] `record-reader/extras.ts`·`types.ts`: HarnessRecord에 `disabledPlugins`(enabledPlugins 객체의 false 키), enabledPlugins가 객체도 배열도 아니면 그 settings.json에 ReadIssue(unreadable-file). 기존 필드 그대로
- [x] `u3-hierarchy-people/directory.ts`: C11에 `listProjects()` → `{ projectKey, label, orgKey, orgName, sources: { sourceId, kind }[] }[]`(인텐트 없는 프로젝트 포함, 스냅샷 `SourceSummary.kind`와 U3 계층에서)
- [x] `app-settings`: 구역 목록에 `catalog-demo`(C10)

### Step 4: 데이터 층 — 시험
- [x] `tests/u6-governance/server/record-reader-ext.test.ts`: false 키 → disabledPlugins, 배열 모양 → 빈 목록, 글자 모양 → ReadIssue, 깨진 JSON → ReadIssue(기존), 기존 enabledPlugins·selectedPlugins·installedHere 그대로, 읽기 전후 파일 해시 같음 — 6개
- [x] `tests/u6-governance/server/directory-ext.test.ts`: 인텐트 없는 프로젝트 포함, 클론 둘의 sources·kind, 조직 지정 반영, 같은 이름 구분 글자, 스냅샷 바뀌면 새 목록 — 5개
- [x] U2·U3 시험 전체가 그대로 통과(NFR6.53)

### Step 5: 저장소 층 — 카탈로그 검사·저장 구현 (BR44.1~BR44.4, NFR2.33~NFR2.35, NFR3.5, NFR6.48, NFR6.49)
- [x] `catalog/validate.ts`: BR44.1 전부(상한, ASCII 링크·ID, 제어 글자(설명 줄바꿈만 허용), `toSafeHttpUrl`(WHATWG URL, http(s), 사용자 정보 거절), 알려진 하니스 키(`unknown-harness`), `typeof` 검사, 정규화 이름 겹침(정규식 없음), 500개, 토큰 `secretValues(settings.listSources().map(s => s.tokenEnvVar), env)`), 읽을 때 다시 검사(빠진 수·링크 비움), `Object.create(null)` 복사
- [x] `catalog/demo.ts`: `<appRoot>/demo/plugin-catalog.json` 읽기(깨지면 빈 + `demoBaseBroken`)
- [x] `catalog/store.ts`: 모드별 메모리 거울(처음 `readParsedSection` 느슨한 parse, 저장 성공 때만 교체), 저장 = 모드 확인(`settings.getSettings().dataMode !== store.get().dataMode` → 409 mode-switching) → validate → `updateSection(section, change)`의 change 안 baseUpdatedAt 비교(다르면 `HttpError(409, 'CONFLICT', { reason: 'stale-catalog' })`), 데모 첫 저장은 기본 복사, 데모 되돌리기(실제 모드면 400 not-demo-mode), `SecretInSettingsError` → 400 contains-token, ID `cat-` + 12자

### Step 6: 저장소 층 — 시험
- [x] `tests/u6-governance/server/validate.test.ts`: 이름 비움·101자, 겹침(대소문자만 다름), `javascript:`·`https://u:p@h`·비ASCII 링크, 모르는 하니스 키·`__proto__`, `name: 123`, 제어 글자, 토큰 든 칸, 읽을 때 다시 검사 — 8개
- [x] `tests/u6-governance/server/store.test.ts`: 등록·수정·삭제, 데모 기본 → 첫 저장 복사 → 되돌리기, 실제 모드 되돌리기 400, 같은 baseUpdatedAt 동시 둘 → 하나 409 그리고 그 뒤 저장 정상, 모드 전환 중 409, 깨진 구역 → 빈 + recovered, 쓰기 실패 → 이전 값, 같은 데이터 폴더로 `startServer` 두 번 기동해 유지(AC4.1.1), 한글 최대 500개 파일 2MB 이하 — 8개

### Step 7: 업무 논리 층 — 판정 구현 (BR45.1, BR46.0~BR46.4, BR48.1~BR48.3, BR49.1, BR50.1~BR50.2, BR51.1, NFR6.50)
- [x] `rules/representative.ts`: (kind 순위 local·demo → git-hosting, sourceId) 대표 클론, clonesDiffer
- [x] `rules/match.ts`: ID(정확히) → 이름(`@` 앞, NFKC·소문자), 켜짐 > 설치됨·꺼짐, pluginKey 사전순
- [x] `rules/status.ts`: BR46.1 순서(제공 안 함 → 확인 불가(하니스 폴더 없음·모르는 하니스·Claude Code 밖·settings ReadIssue) → 켜짐 → 설치됨·꺼짐 → 미적용), 이 컴퓨터 설치 독립 맞추기, 켜짐 수(판정 가능한 하니스가 없으면 확인 불가)
- [x] `rules/versions.ts`: 현재 버전(stampUnreadable), 비교(조각 0 채움, 9자리 상한, 숫자 아님 비교 안 함), 분포(unknown 묶음, 하니스마다 셈), 인텐트 추정(그 인텐트 워크스페이스 이력, basis 넷, 시각 해석 실패)
- [x] `rules/documents.ts`: scope, UUID → intentKey(같은 스페이스), unresolvedLinks, 거르기·정렬, 인텐트 두 묶음

### Step 8: 업무 논리 층 — 시험
- [x] `tests/u6-governance/server/representative.test.ts`: 로컬 우선, 설치 목록 없는 로컬도 로컬, sourceId 순, clonesDiffer, 출처 순서 섞어도 같은 결과 — 5개
- [x] `tests/u6-governance/server/match.test.ts`: ID 정확히, ID 빈 값 → 이름, 이름 대소문자·NFKC, `@` 없는 키, 두 마켓플레이스 같은 이름(켜짐 우선, pluginKey 사전순) — 5개
- [x] `tests/u6-governance/server/status.test.ts`: AC4.2.1 켜짐, AC4.2.2 설치됨·꺼짐·미적용, AC4.2.3 하니스 폴더 없음·settings 깨짐·글자 모양, Kiro 제공 true → 확인 불가·false → 제공 안 함, 이 컴퓨터 설치(설치됨·미적용 포함, Git 출처 null), 켜짐 수 1/4·카탈로그 없음·확인 불가 — 8개
- [x] `tests/u6-governance/server/versions.test.ts`: 현재·버전 정보 없음·표식 깨짐, 2.11.2 > 2.9.10·2.11 = 2.11.0·beta 비교 안 함, 분포(unknown 묶음, 하니스 둘), 추정 history·history-after-start·current-only·none, 진행 중 끝 = 지금(주입), `TZ` 두 가지 같은 추정 — 8개
- [x] `tests/u6-governance/server/documents.test.ts`: 스페이스 전체·연결, 찾지 못한 UUID 수, 삭제 표시 제외(U2), 스페이스·인텐트 거르기, 빈 스페이스, 정렬 — 6개

### Step 9: API 층 구현 (C7과 U6 더함, NFR1.52~NFR1.54, NFR2.32~NFR2.36, NFR6.51, NFR6.54~NFR6.56)
- [x] `src/server/u6-governance/index.ts`: `createU6({ store, settings, directory, logger, env, appRoot })`, 판정 캐시 한 칸(열쇠 snapshotId·카탈로그 updatedAt·스냅샷 dataMode, 상태·이유 `Uint8Array`, 진행 중 Promise 공유), 스냅샷 맞추기(5번 넘으면 409 READ_IN_PROGRESS), `plugin-status-built`/`-slow` 로그, U7·U8용 입구 함수
- [x] `src/server/u6-governance/routes.ts`: `GET/POST /catalog`, `PUT/DELETE /catalog/{id}`, `DELETE /catalog?scope=demo-section`, `GET /plugin-status`(50행 page, 짧은 칸 키, meta.page·unknownByReason), `GET /plugin-status/cell`, `GET /versions/summary`, `GET /projects/{key}/versions`, `GET /intents/{key}/version`, `GET /documents` — 쓰기 라우트 `bodyLimit: MAX_SMALL_BODY_BYTES`, 본문 스키마는 모양만, 400 `details.fields`, 404·409 모양, `catalog-saved` 로그. `register.ts`, `src/server/main.ts` 한 줄

### Step 10: API 층 — 시험
- [x] `tests/u6-governance/server/routes.test.ts`(Fastify inject): 모든 경로 모양(`GOVERNANCE_REQUIRED_FIELDS`), 쓰기 넷에 다른 Origin·Origin 없음 → 403·form 본문 → 415·64KB 넘음 → 413(C1 모양), 400 사유와 본문에 입력값 없음, 404 key 없음, `/plugin-status` 쪽 나눔·meta, `/plugin-status/cell`, GET만(설치·적용 경로 없음) — 8개
- [x] `tests/u6-governance/server/index.test.ts`: 캐시 재사용, 카탈로그 저장 뒤 새 열, 스냅샷·모드 바뀌면 새 판정, 동시 첫 요청 한 번만 만듦, 5번 뒤 409, 로그 줄 형식 — 6개
- [x] `tests/u6-governance/server/privacy-log.test.ts`: debug에서 쓰기·조회 뒤 로그에 카탈로그 내용·설정 값·이름·cloneId 0건 — 1개
- [x] `tests/u6-governance/server/demo-values.test.ts`: 데모 조각의 링크 호스트 example.com 계열, 이메일 없음, 색인에 URL 없음 — 1개
- [x] `tests/u6-governance/server/lint-boundaries.test.ts`: u6 안 쓰기 fs·`child_process`·fetch·`new RegExp` 오류, rules 안 `Date.now` 오류, U4·U5에서 U6 import 오류, U7 가상 파일 → index.ts 통과·rules 오류 — 4개
- [x] `tests/u6-governance/server/perf.test.ts`: 설계 한계 규모 `/plugin-status` 캐시 있음 300ms·없음 1초·한 쪽 4MB 이하(이유·이유 파일이 모두 붙은 최악), 카탈로그 읽기 100ms·쓰기 300ms(2MB 파일), 버전·문서 100ms·500ms (CI 2배 여유) — 4개
- [x] `tests/u6-governance/server/memory/governance.memory.test.ts`: 판정 캐시·색인 30MB 이하, 새 스냅샷 뒤 이전 캐시 풀림(WeakRef 관찰) — 2개

### Step 11: 화면 층 구현 (BR44.4, BR47.1, BR48.2~BR48.3, BR50.2~BR50.3, BR51.1, NFR1.55, NFR1.56, NFR2.34, NFR7.14, NFR7.15, NFR10.8)
- [x] `src/web/u6-governance/register.ts`: 경로 `/plugins`(메뉴 "플러그인"), `/documents`(메뉴 "사내 문서"), 문구 `u6.*` ko·en, 칸 넷(project.summary.pluginsEnabled, project.summary.versions, intent.detail.version, intent.detail.documents)
- [x] `api.ts`(DELETE는 본문·content-type 없음)·`paths.ts`(인코딩)·`format.ts`(상태 아이콘·글자, 버전 글자, 이유 글자)
- [x] `PluginsPage.tsx`(Tabs, 주소 `?tab=`) + `CatalogTab.tsx`(표, 데모 기본 표시, 되돌리기), `CatalogForm.tsx`(FormField 오류 문구, 다른 입력 유지, 비밀 값 안내, 409 다시 불러오기), `DeleteConfirm.tsx`(Modal, 포커스 복귀), `StatusTab.tsx`(서버 50행 쪽, 조직 거르기, 항목 이름 거르기, 머리 한 줄), `StatusCell.tsx`(하니스별 줄, 확인 불가 ExpandableSection → `/plugin-status/cell`), `VersionsTab.tsx`(분포 표, 줄 펼치기, 최신보다 낮음)
- [x] `DocumentsPage.tsx`(표, 스페이스 거르기 주소 유지, 빈 문구, 인텐트 링크)
- [x] `slots/GovernanceSlots.tsx`: 켜짐 수(확인 불가·카탈로그 없음), 버전 배지, 인텐트 버전(추정·근거), 인텐트 문서 두 묶음, '불러오지 못함'

### Step 12: 화면 층 — 시험
- [x] `tests/u6-governance/web/format.test.ts`(DOM 없음): 상태 글자·아이콘 다섯, 이유 글자, 버전 글자(a → b), 주소 인코딩 — 5개
- [x] `tests/u6-governance/web/catalog.test.tsx`: 등록·수정(AC4.1.1), 이름 비움 칸 아래 문구·다른 입력 유지(AC4.1.2), 삭제 확인 [취소]·[삭제]·Esc·포커스(AC4.1.3), 409 안내, 데모 되돌리기, 이름 `<img onerror>` 글자 — 7개
- [x] `tests/u6-governance/web/status.test.tsx`: 칸 글자(AC4.2.1·AC4.2.2), 확인 불가 펼치기(AC4.2.3), 설치·적용 버튼 0개(AC4.2.4), 쪽 넘김, 빈 카탈로그 안내, 머리 한 줄(NFR6.56) — 6개
- [x] `tests/u6-governance/web/versions-documents.test.tsx`: 분포·펼치기, 최신보다 낮음, 문서 표·거르기(AC4.3.1), 빈 스페이스(AC4.3.3) — 5개
- [x] `tests/u6-governance/web/slots.test.tsx`: 켜짐 수 1/4·확인 불가, 버전 배지, 인텐트 버전 추정, 문서 두 묶음(AC4.3.2), 늦은 응답에도 화면 먼저(NFR1.56), 실패하면 칸만 — 6개
- [x] `tests/u6-governance/web/i18n.test.ts`: `u6.*` ko·en 키 같음 — 1개

### Step 13: 환경·빌드 설정과 끝-끝 시험
- [x] `tests/e2e/u6-governance/governance.spec.ts`(Playwright): 플러그인 화면 1초(NFR1.55), 카탈로그 등록 뒤 새로 고침해도 보임, 이름 비움 문구, 삭제 확인과 포커스, 적용 현황 orders × jira-sync·figma-handoff·confluence-publish와 insights 확인 불가 이유, 설치·적용 버튼 없음, 버전 탭·프로젝트 상세 켜짐 수·배지, 사내 문서·인텐트 상세 두 묶음·빈 스페이스, 라이트·다크 axe 심각·중대 0. `beforeEach`·`afterEach`에서 데모 구역 되돌리기 — 8개
- [x] 데모 조각으로 영향받는 U1~U5 시험이 있으면 기대값만 고침(확인 수 유지)

### Step 14: 문서와 추적
- [x] `README.md`: 플러그인 화면(카탈로그·적용 현황·버전), 상태 뜻과 '앱은 설치·설정 변경을 하지 않음', 하니스 판정 범위(Claude Code만), 버전 추정, 사내 문서, 데모 카탈로그
- [x] `npx vitest run tests/u6-governance`, U1~U5 시험, `npm run verify`를 끝까지 돌려 통과 확인(린트, 타입, 데모 검사, 시험, 커버리지 80%·경로 기준 셋, 끝-끝, 묶음 크기)
- [x] `code-summary.md`, `source-manifest.json`, `traceability.json` 작성

## 스토리·인수 기준 → 단계

| Story / AC | 단계 |
|---|---|
| US4.1 AC4.1.1(등록·다시 켜도 유지) | Step 5, 6, 9, 10, 11, 12, 13 |
| US4.1 AC4.1.2(이름 비움 문구, 다른 입력 유지) | Step 5, 6, 11, 12, 13 |
| US4.1 AC4.1.3(삭제 확인) | Step 5, 6, 11, 12, 13 |
| US4.2 AC4.2.1(● 켜짐 (Claude Code)) | Step 3, 4, 7, 8, 9, 10, 11, 12, 13 |
| US4.2 AC4.2.2(◐ 설치됨·꺼짐, ○ 미적용) | Step 3, 4, 7, 8, 11, 12, 13 |
| US4.2 AC4.2.3(? 확인 불가와 이유) | Step 3, 4, 7, 8, 11, 12, 13 |
| US4.2 AC4.2.4(설치·설정 변경 버튼 없음) | Step 9, 10, 11, 12, 13 |
| US4.3 AC4.3.1(사내 문서 목록) | Step 7, 8, 9, 11, 12, 13 |
| US4.3 AC4.3.2(인텐트 상세 두 묶음) | Step 7, 8, 11, 12, 13 |
| US4.3 AC4.3.3(빈 스페이스 문구) | Step 7, 8, 11, 12, 13 |
| US2.4 AC2.4.1의 U6 몫(플러그인 켜짐 수) | Step 7, 8, 11, 12, 13 |
| C19-1~C19-4(버전 표시, functional-spec.md 1절) | Step 7, 8, 9, 11, 12, 13 |
| 넘기는 기준: 나머지 US2.4 기준 → U3·U4·U5 | — |
