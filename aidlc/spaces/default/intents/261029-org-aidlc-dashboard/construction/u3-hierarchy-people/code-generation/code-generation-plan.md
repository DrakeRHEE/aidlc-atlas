# 코드 생성 계획 — U3 계층과 사람

## Summary

- Builds: 조직 → 프로젝트 → 팀 → 인텐트 계층 완성(자동 매핑·미분류·관리자 지정·repos.json 묶음), 사람 연결(매핑표 → 최초 Git 작성자 → 미확인, 봇, 근거, 묶기 제안, 데모 매핑표), 대시보드·프로젝트/팀 상세·인텐트 거르기·상단 검색·사람 화면·조직 지정 화면, 숫자 자리와 C11 조회 창구
- Touches: 새로 `src/server/u3-hierarchy-people/**`, `src/server/record-reader/repos-json.ts`, `src/web/u3-hierarchy-people/**`, `src/shared/contracts/people.ts`, `demo/people-mapping.json`, `tests/u3-hierarchy-people/**`, `tests/e2e/u3-hierarchy-people/**`; 바꿈 `src/server/app-settings/index.ts`(U2 창구 둘 더함), `src/server/http/app.ts`·`src/server/log.ts`(로그 모양), `src/server/u1-walking-skeleton/routes.ts`·`src/server/org-directory/`(C2 경로·계층 코드를 U3로 옮김), `src/server/record-reader/{types,index}.ts`, `src/server/main.ts`, `src/shared/contracts/{hierarchy,index}.ts`, `src/web/u1-walking-skeleton/**`·`src/web/app-shell/**`(첫 화면·탐색 경로), `eslint.config.js`, `vitest.config.ts`, U1·U2 시험 중 경로·로그 기대값, `README.md`
- Tests: Vitest 단위·통합 약 120개(구성 요소 20개 × 3~8개, 합성 스냅샷 성능·메모리·개인 정보 로그 시험 포함) + Playwright 끝-끝 8개, U1·U2 시험 202개는 경로·필드 이름만 바꿔 그대로 통과

## 입력과 방식

> 입력: `construction/u3-hierarchy-people/functional-design/`(entities.md, rules.md BR16~BR25, functional-spec.md W11~W16), `construction/u3-hierarchy-people/nfr-requirements/`(tech-stack-decisions.md 등), `construction/u3-hierarchy-people/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `construction/u3-hierarchy-people/infrastructure-design/`(infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md), `inception/contract-design/contract-summary.md`(C2, C4, C9, C10, C11, C13, C14, C16), `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, U1·U2 코드(`src/**`, `tests/**`).
>
> 방식: 테스트 후작성(test-after). 층마다 구현한 뒤 같은 단계 안에서 그 층의 테스트를 쓰고 돌린다. GitHub Actions 파일은 뒤의 CI Pipeline 단계가 만든다.
>
> 다른 단위 파일을 바꾸는 것(설계에서 정한 것만): U2 `app-settings/index.ts`에 `readParsedSection`·`updateSection` 창구(NFR6.24, NFR6.26), U1 공용 HTTP 훅·로거의 로그 모양(NFR2.17), U1 C2 경로·계층 코드의 U3 이전(BR24.1), 기존 시험의 경로·로그 필드 이름(NFR9.7 — 확인 내용은 줄이지 않음).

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

### Step 1: 틀, 다른 단위 창구, 운영 설정
- [x] `src/server/app-settings/index.ts`: `AppSettings`에 `readParsedSection<T>(name, parse, defaults)`(= `SectionStore.read`)와 `updateSection<T>(name, parse, defaults, change)`(= `SectionStore.update`)를 더한다. `OWN_SECTIONS`(settings, sources)는 두 함수에서도 거부. 기존 `readSection`·`writeSection`은 그대로
- [x] `src/server/http/app.ts`: 요청 로그(`onResponse` debug 줄)와 500 줄의 `path: pathOf(req.url)`을 모든 경로에서 `route: req.routeOptions.url ?? '(unmatched)'`로. 알 수 없는 500 오류는 `err.name`만. `src/server/log.ts` `REDACT_PATHS`에 `*.email`, `*.emails`, `*.displayName`, `*.cloneId`(보조)
- [x] `eslint.config.js`: `src/server/org-directory/` import 금지(옮김 확인), U4~U8 폴더에서 `u3-hierarchy-people/` 내부 파일 import 금지(`directory.ts`만 허용), `src/server/u3-hierarchy-people/**`에서 `new RegExp(`·`RegExp(` 금지(`no-restricted-syntax`)
- [x] `src/shared/contracts/`: `hierarchy.ts` 넓히기(`OrgSummary.displayName`·`kind`, `ProjectDetail.autoOrgKey`·`unassignedReason`·`repositories`·`sources`, `DashboardCounts`, `IntentFacets`, `SearchHit`), 새 `people.ts`(`Person`, `PeopleMapping`, `CloneAttribution`, `MergeSuggestion`, `OrgAssignment`, 요청 모양). 타입마다 `REQUIRED_FIELDS` 상수(NFR9.8). `records.ts` `WorkspaceRecord.repositories`
- [x] 폴더 틀: `src/server/u3-hierarchy-people/{directory/,people/,routes.ts,cache.ts,directory.ts,register.ts}`, `src/web/u3-hierarchy-people/`

### Step 2: 시험 도구 준비와 단위 범위 명령
- [x] `vitest.config.ts`: `server` include에 `tests/u3-hierarchy-people/server/**/*.test.ts`(exclude `tests/u3-hierarchy-people/server/memory/**`), `web` include에 `tests/u3-hierarchy-people/web/**/*.test.tsx`, `memory` include에 `tests/u3-hierarchy-people/server/memory/**/*.test.ts`. 커버리지 `lines: 80` 그대로
- [x] `tests/u3-hierarchy-people/fixtures/`: `synth-directory.ts`(설계 한계 규모 스냅샷을 메모리 객체로: 프로젝트 200, 팀 600, 인텐트 2,000, 클론 2,000, 감사 기록 파일 4,000(작성자 80%·봇 5%·없음 15%), 사람 500, 클론 연결 500, 시드 고정), `snapshot-builder.ts`(작은 스냅샷 손으로 만들기), `settings-double.ts`(임시 데이터 폴더의 실제 `AppSettings`)
- [x] 빈 시험 한 개로 `npx vitest run tests/u3-hierarchy-people`이 도는지 확인(unit-test-instructions.md의 명령)

### Step 3: 데이터 층 — repos.json 읽기와 데모 매핑표 구현 (BR17.1, BR17.2, BR18.8, NFR2.21, NFR4.3, NFR5.5, NFR11.4)
- [x] `src/server/record-reader/repos-json.ts`: 1MB 상한, 상태 기계 JSONC 주석 제거(닫히지 않은 주석·글자열 = 깨진 파일), 모양 검사, 항목 1,000개 상한, `name` 안전 검사(U1 `isSafeSegment`), 주소 = `url` 또는 `readInsideRoot(<root>/<name>/.git/config)`(256KB 상한, U1 `remote.ts` origin 해석 재사용), 사용자 정보 제거. `record-reader/index.ts`에서 `WorkspaceRecord.repositories`를 채운다(repos.json 없으면 빈 배열)
- [x] `demo/people-mapping.json`: functional-spec.md 6절 표대로 지어낸 사람(Kim Minji, Lee Jun, Park Seoyeon, park seoyeon)과 U2 데모 감사 기록 파일 이름(cloneId) 연결. refund-automation의 클론 하나와 sandbox 클론은 연결 없음. 이메일은 `example.com`만

### Step 4: 데이터 층 — 시험
- [x] `tests/u3-hierarchy-people/server/repos-json.test.ts`: url 항목, `.git/config` origin 항목, 주소 없는 항목, 주석 있는 JSONC, 깨진 JSON·닫히지 않은 `/*`·1MB 초과·1,001개 → `unreadable-file`, `name: "../x"` → 빠지고 `unsafe-path`, `core.fsmonitor` 명령 미실행 + 읽기 전후 해시 같음(NFR5.5), 5MB 주석 파일 100ms 안 — 8개
- [x] `tests/u3-hierarchy-people/server/demo-mapping.test.ts`: 파일이 C4 모양, 이메일·URL 허용 규칙(NFR4.3), cloneId가 모두 데모 감사 기록 파일 이름에 있음, 연결 없는 데모 클론이 둘, 묶기 제안이 뜨는 이름 쌍이 있음 — 5개

### Step 5: 저장소 층 — 조직 지정·매핑표 저장 구현 (BR16.3~BR16.5, BR16.8, BR18.6, BR18.8, NFR3.3, NFR3.4, NFR6.24, NFR6.26)
- [x] `src/server/u3-hierarchy-people/directory/assignments.ts`: `parseAssignments`, 모드별 구역 이름, 거울(값 + 버전) 처음 읽기는 `readParsedSection`, 저장·되돌리기는 `updateSection` 한 번(그 프로젝트 줄만), `validateAssignment`(BR16.3 표: orgKey 우선, 저장 orgName, 같은 slug 표기), slug(NFKC·소문자·공백→`-`), 저장 성공 뒤 거울·버전 같은 동기 단계에서 갱신
- [x] `src/server/u3-hierarchy-people/people/mapping-store.ts`: `parseMapping`, 모드별 구역, 데모 모드는 `demo/people-mapping.json` 위에 데모 구역 얹기(깨지면 빈 표 + `demoMappingBroken`), `validateMapping`(BR18.6, `{ field, reason }`), `updateSection`의 `change` 안 `baseUpdatedAt` 비교 → `HttpError(409)`, 데모 구역 지우기, 거울·버전

### Step 6: 저장소 층 — 시험
- [x] `tests/u3-hierarchy-people/server/assignments.test.ts`: 기존 조직 고르기(orgName 무시·저장값), 새 관리자 조직 slug, 같은 slug 다른 표기 → 먼저 저장된 이름, 'unassigned'·없는 조직 400, 되돌리기·없는 지정 404, 서로 다른 프로젝트 동시 지정 둘 다 남음(NFR6.26), 데모 저장이 실제 구역을 바꾸지 않음(NFR3.4), 저장 위치·600(NFR3.3) — 8개
- [x] `tests/u3-hierarchy-people/server/mapping-store.test.ts`: 검사 사유(이메일 형식·두 사람에 같은 이메일·없는 personId·같은 cloneId 두 번), 400에 틀린 값 없음, 낡은 baseUpdatedAt → 409 + 파일 그대로, 데모 기본 표 + 데모 구역 얹기·지우기, 깨진 데모 표 → 빈 표, 깨진 구역 파일 → 이름 바꾸고 `recovered()`에 오름(NFR6.24), 저장 성공 뒤에만 버전 오름 — 8개
- [x] U2 `tests/u2-ingestion/server/sections.test.ts`에 `readParsedSection`·`updateSection` 시험 3개(OWN_SECTIONS 거부, change가 던지면 쓰지 않음, 깨진 파일 복구)

### Step 7: 업무 논리 층 — 계층·사람·캐시·조회 창구 구현 (BR16.1, BR16.2, BR16.6, BR16.7, BR18.1~BR18.5, BR18.7, BR18.9, BR19.1, BR20, BR21.1, BR22.1, BR25.1, NFR1.24, NFR1.27, NFR6.23, NFR6.28, NFR8.3)
- [x] `src/server/u3-hierarchy-people/directory/build.ts`: U1 `org-directory/build.ts`를 옮겨 넓힘(U1 동작 그대로 + 아래). 동기 순수 함수 `buildDirectory(snapshot, assignments)`: 주소 정규화(U1 `normalizeRemote`), 자동 조직(모든 저장소 같은 호스트/owner, 미분류 이유), 지정 반영, 관리자 조직, 이름 구분(BR16.6 예 셋), 합계 검사 → `directory-invariant-failed` 줄, `startedLocalDate`, 거르기 값, 종류별 검색 배열(이름순, 정규화 글자)
- [x] `src/server/u3-hierarchy-people/directory/query.ts`: `dashboard`, `projectDetail`, `spaceDetail`, `filterIntents`(AND, 날짜 글자 비교, 쪽 나눔, 마지막 쪽 넘으면 빈 목록), `facets`, `search`(끝까지 훑기 → 앞부분/부분 일치 → 종류별 5개, `includes`만)
- [x] `src/server/u3-hierarchy-people/people/resolve.ts`: 동기 순수 함수 `resolvePeople(snapshot, mapping)`: auditFiles 한 번 훑기, 매핑표 연결(전역 cloneId, isBot=false), Git 작성자(파일 수 최다 → 이메일 사전순), 봇 판별 + botOverrides, 이메일 → 매핑표 사람 묶기, Git 사람 `git:<email>`, 근거 글자(authorUnknownReason 여섯 가지), 묶기 제안, 미확인·봇 수
- [x] `src/server/u3-hierarchy-people/cache.ts`: 칸 둘, 열쇠 (snapshotId, 버전). 처리기 순서 고정(스냅샷 + 거울 동기 집기 → 조회 → 없으면 만들기)
- [x] `src/server/u3-hierarchy-people/directory.ts`(C11): `intentContext`, `listIntents`, `resolveClone`(displayName 포함), `person`

### Step 8: 업무 논리 층 — 시험
- [x] `tests/u3-hierarchy-people/server/build.test.ts`: 자동 조직(AC2.3.1), 원격 없음·여러 Git 조직 → 미분류와 이유(AC2.3.2), repos.json 묶음 하나의 프로젝트에 저장소 둘(AC2.4.2), 지정 우선·되돌리면 자동(AC2.3.3), 이름 구분 예 셋(AC2.3.4), 같은 이름 다른 프로젝트 팀(AC2.5.2), 무작위 조합 300번 합계 일치(시드 고정, AC2.2.3), 합계가 어긋난 입력 → error 줄, U1 org-directory 시험의 기대값 유지(옮긴 코드) — 8개
- [x] `tests/u3-hierarchy-people/server/query.test.ts`: 거르기 일곱 조건 AND(AC2.6.1), 20개씩 "48개 중 1~20"(AC2.6.2), 빈 결과, 날짜 `TZ=Asia/Seoul`·`TZ=UTC` 자정 근처(NFR8.3), 마지막 쪽 넘음 → 빈 목록, 검색 순위(앞부분 일치 먼저, 종류별 5개), 이메일로만 맞는 사람, `(a+)+$` 입력 빠름(NFR2.19) — 8개
- [x] `tests/u3-hierarchy-people/server/resolve.test.ts`: 매핑표 연결(AC2.9.1), 최초 작성자(AC2.8.1), 나중 커밋 무시(AC2.8.2), 봇·이력 없음 → 미확인과 근거(AC2.8.3), 작성자 여럿 → 파일 수, botOverrides, 이메일 묶기 → 한 사람(AC2.9.2), 묶기 제안 — 8개
- [x] `tests/u3-hierarchy-people/server/cache.test.ts`: 두 번째 호출이 캐시, 스냅샷·지정·매핑표 바뀌면 새로(NFR6.23), GET 처리 도중 PUT이 끝나도 다음 GET이 새 값, 저장 실패면 버전 그대로, C11 `resolveClone`이 같은 결과 — 5개
- [x] `tests/u3-hierarchy-people/server/perf.test.ts`: 설계 한계 규모에서 계층 300ms(NFR1.24), 사람 연결 300ms(NFR1.27), `/dashboard`·`/intents`·`/search`·`/people` 캐시 있음·없음 목표(NFR1.23, NFR1.25~NFR1.27) — 6개 (CI 2배 여유)
- [x] `tests/u3-hierarchy-people/server/memory/directory.memory.test.ts`: 색인 메모리 50MB 이하(gc 뒤 세 번 최소값, NFR1.31), 매핑표 최대 크기 2MB 이하 저장·읽기(NFR1.32) — 2개

### Step 9: API 층 구현 (C2, C4, BR16.3, BR16.4, BR16.8, BR18.6, BR19~BR22, BR24.1, NFR2.16, NFR2.17, NFR2.20, NFR2.22, NFR6.29~NFR6.32)
- [x] `src/server/u3-hierarchy-people/routes.ts`: U1 `u1-walking-skeleton/routes.ts`의 C2 경로(`/orgs`, `/orgs/:orgKey/projects`, `/projects/:projectKey/spaces`, `/spaces/:spaceKey/intents`, `/intents`, `/intents/:intentKey`)를 옮기고 `/dashboard`, `/projects/:projectKey`, `/spaces/:spaceKey`, `/intents/facets`, `/search`, `/people`, `/people/mapping`(GET·PUT·DELETE), `/org-assignments`(GET·PUT), `/org-assignments/:projectKey`(DELETE)를 더한다. JSON 스키마(q 1~200, query 4096자, 날짜, page 1~10000), 경로 변수 4096자, `bodyLimit`(매핑표 2MB, 그 밖 64KB), 모드 전환 중 409, 의미 검사 400은 `details.fields: [{ field, reason }]`, `no-store`(`/people`, `/people/mapping`, `/search`), 저장 줄(NFR6.29), `meta.unresolvedClones`·`unresolvedBots`(NFR6.31)
- [x] `src/server/u1-walking-skeleton/routes.ts`에서 C2 경로를 지우고(`/health`·`/status` 관련만 남김), `src/server/org-directory/`를 지운다. `src/server/main.ts`·스냅샷 연결은 U3 등록을 쓰게

### Step 10: API 층 — 시험
- [x] `tests/u3-hierarchy-people/server/routes-hierarchy.test.ts`(Fastify `inject`): `/dashboard` 필드와 합계, `/projects/:key` 200·404·200자 키(NFR2.16), `/spaces/:key`, `/intents` 400 사유와 빈 결과, `/intents/facets`, `/search` 400(빈 q·201자)·결과, 응답이 `REQUIRED_FIELDS`를 가짐(NFR9.8), U1 등록에 C2 경로 없음(NFR11.3) — 8개
- [x] `tests/u3-hierarchy-people/server/routes-people.test.ts`: `/people` 응답과 meta 수, PUT 매핑표 성공·400·409·2MB 초과 413, DELETE 매핑표(데모만, 실제 모드 404), PUT·DELETE 지정, 모드 전환 중 409, 네 경로 다른 Origin·Origin 없음 403(NFR2.20), `no-store` 머리글(NFR2.22) — 8개
- [x] `tests/u3-hierarchy-people/server/privacy-log.test.ts`: `ATLAS_LOG_LEVEL=debug`에서 이메일로 검색·400·409·저장·사람 연결 뒤 로그 전체에 시험 이름·이메일·cloneId 0건, 요청 줄에 `route`만 있고 query·경로 변수 없음, 400 본문에 틀린 값 없음(NFR2.17) — 3개
- [x] U1·U2 시험 고치기: `tests/u1-walking-skeleton/server/{routes,http,main,org-directory}.test.ts`의 import 경로(옮긴 코드)와 요청 로그 필드(`path` → `route`)만 바꾼다. `expect` 수를 줄이지 않는다(NFR9.7). U1·U2 시험 202개 통과 확인

### Step 11: 화면 층 구현 (BR16.3, BR18.5, BR18.7, BR19~BR23, BR24.2, US2.1~US2.9, NFR2.18, NFR7.5~NFR7.8, NFR10.5)
- [x] `src/web/u3-hierarchy-people/register.ts`: 경로 `/`(대시보드), `/explore`, `/projects/:projectKey`, `/spaces/:spaceKey`, `/intents`, `/people`, `/settings/orgs`, 메뉴(대시보드, 조직 탐색, 인텐트, 사람, 설정), 문구 `u3.*` ko·en
- [x] U1 탐색 화면을 `/explore`로 옮기고(U1 `register.ts` 경로만 바꿈), 트리는 `TreeView` 그대로 두고 BR23.1 차이만 메움(Space로 고르기, Home·End는 `TreeView`가 못 하면 감싼 요소의 `onKeyDown`), 고른 프로젝트·팀 요약에 [프로젝트 상세]·[팀 상세] 링크
- [x] `Dashboard.tsx`(카드, 조직 목록, 기록 없음 안내, 카드 이동), `ProjectDetail.tsx`(조직·매핑 출처 글자, [조직 바꾸기] `Modal`·[자동으로 되돌리기], 저장소, 출처, 하니스, 팀 목록/팀 요약/팀 없음), `SpaceDetail.tsx`, `IntentListPage.tsx`(거르기 `Select`·`DateRangePicker`, 주소 query 유지, "48개 중 1~20", 빈 결과 + 필터 지우기)
- [x] `SearchBox.tsx`: Cloudscape `Autosuggest` `filteringType="manual"`, 제어 `value`·`options`, 200ms 기다림 + `AbortController` + 요청 번호, 종류별 그룹, `statusType`·`empty`·`enteredTextLabel`, 앱 틀 상단 자리에 등록
- [x] `PeoplePage.tsx`(사람 목록 50개씩, 미확인 클론·봇 표시, 묶기 제안 [묶기], [사람 연결], [봇 아님]/[봇으로], 409·400 문장, [데모 매핑표 처음으로]), `OrgAssignmentsPage.tsx`(미분류 목록, 지정 목록, 스냅샷에 없는 것 표시·[지정 지우기]), 근거 글자 `Popover`(evidence)
- [x] `slots.tsx`: `NumberSlot`·`slotColumns`(C13 id 표, 등록 없으면 그리지 않음). 모든 이름은 글자로만(NFR2.18), 모든 상호작용 요소에 `data-testid`

### Step 12: 화면 층 — 시험
- [x] `tests/u3-hierarchy-people/web/dashboard.test.tsx`: 계층 카드 숫자, 조직 목록 미분류 맨 끝, 카드 누르면 이동(AC2.1.3), 기록 없음 안내, 숫자 자리 등록 없으면 카드 없음, `<script>` 조직 이름이 글자로 — 6개
- [x] `tests/u3-hierarchy-people/web/details.test.tsx`: 프로젝트 매핑 출처 글자 세 가지, 저장소 둘(AC2.4.2), 팀 하나면 요약(AC2.4.3), 팀 없음 문구, 팀 상세 프로젝트 이름 표시(AC2.5.2), 빈 팀 문구(AC2.5.3) — 6개
- [x] `tests/u3-hierarchy-people/web/intent-filters.test.tsx`: 조건이 주소 query에 남음, 선택지가 facets, 쪽 문구, 빈 결과 + 필터 지우기, from > to 칸 오류, 1쪽으로 돌아가기 — 6개
- [x] `tests/u3-hierarchy-people/web/search.test.tsx`: 200ms 뒤 요청(가짜 시계), 늦은 응답 버림, 이메일로만 맞는 사람이 보임(filteringType manual), 결과 누르면 이동(AC2.7.1), 결과 없음 문구, 결과 아래 자리 — 6개
- [x] `tests/u3-hierarchy-people/web/people.test.tsx`: 근거 글자 "(git)"·"(매핑표)"·"미확인"(NFR7.7), 미확인 클론 연결 → PUT 요청 모양, 묶기 제안 [묶기], 409 문장 + 새로 고침, 400 칸 오류, 데모 처음으로 버튼(데모 모드만), 미확인 수 머리 — 7개
- [x] `tests/u3-hierarchy-people/web/org-assign.test.tsx`: 조직 바꾸기 창(기존 조직 고르기·새 이름), 자동으로 되돌리기, 스냅샷에 없는 지정 표시 — 3개
- [x] `tests/u3-hierarchy-people/web/i18n.test.ts`: `u3.*` ko·en 키 집합 같음(NFR7.8) — 1개
- [x] U1 화면 시험(`app-shell.test.tsx`, `tree.test.tsx`)의 첫 화면·경로 가정만 고친다(`expect` 수 유지)

### Step 13: 환경·빌드 설정과 끝-끝 시험
- [x] `tests/e2e/u3-hierarchy-people/hierarchy.spec.ts`(Playwright, 저장은 데모 모드 구역에만 하고 끝에 되돌림): 대시보드 3초(NFR1.22, AC2.1.2), 대시보드 → 조직 → 프로젝트 → 팀 → 인텐트 각 1초와 경로 표시(NFR1.28, AC2.2.1), 트리 키보드 일곱 키(BR23.1, AC2.2.2), 검색 combobox 키보드와 결과 이동(NFR7.6, AC2.7.1), 세 번 안 도달(AC2.7.3), 미분류 프로젝트 지정 → 관리자 지정·미분류 수 감소 → 되돌리기(AC2.3.3), 미확인 클론을 매핑표로 연결 → "(매핑표)"(AC2.9.1) → 데모 처음으로, U3 화면 여섯 개 라이트·다크 axe 심각·중대 0(NFR7.5) — 8개
- [x] U1 `skeleton.spec.ts`, U2 `ingestion.spec.ts`의 `goto('/')` 등 경로만 고친다(`expect` 수 유지)

### Step 14: 문서와 추적
- [x] `README.md`: 대시보드·조직 탐색·사람 화면 사용법, 조직 지정(모든 프로젝트, 되돌리기), 사람 매핑표(근거, 묶기 제안, 데모 매핑표는 데모 모드에서만), 매핑표·지정 저장 위치(데이터 폴더의 구역 파일)
- [x] `npx vitest run tests/u3-hierarchy-people`, U1·U2 시험, `npm run verify`를 끝까지 돌려 통과 확인(린트, 타입, 데모 검사, 시험, 커버리지 80%, 끝-끝)
- [x] `code-summary.md`, `source-manifest.json`, `traceability.json` 작성

## 스토리·인수 기준 → 단계

| Story / AC | 단계 |
|---|---|
| US2.1 AC2.1.1(계층 숫자·조직 목록)·AC2.1.2(3초)·AC2.1.3(카드 이동) | Step 7, 8, 9, 10, 11, 12, 13 |
| US2.2 AC2.2.2(트리 키보드)·AC2.2.3(합계) | Step 7, 8, 11, 13 |
| US2.3 AC2.3.1~AC2.3.4(자동 매핑, 미분류, 지정, 같은 이름 조직) | Step 3, 5, 6, 7, 8, 9, 11, 13 |
| US2.4 AC2.4.1~AC2.4.3(프로젝트 상세, repos.json 묶음, 팀 하나) | Step 3, 4, 7, 8, 11, 12 |
| US2.5 AC2.5.1~AC2.5.3(팀 상세, 같은 이름 팀, 빈 팀) | Step 7, 8, 11, 12 |
| US2.6 AC2.6.1~AC2.6.3(거르기, 쪽 나눔, 빈 결과) | Step 7, 8, 9, 11, 12 |
| US2.7 AC2.7.1·AC2.7.3(검색, 세 번 안) | Step 7, 8, 9, 11, 12, 13 |
| US2.8 AC2.8.1~AC2.8.3(최초 작성자, 나중 커밋 무시, 봇·이력 없음) | Step 7, 8 |
| US2.9 AC2.9.1~AC2.9.4(매핑표 연결, 이메일 묶기, 저장 유지, 데이터 폴더) | Step 3, 5, 6, 7, 8, 9, 11, 12, 13 |
| US1.6 AC1.6.3(조직 지정을 프로젝트 키로 유지) | Step 5, 6 |
| 넘기는 기준: AC2.1.1의 경과 시간·의사결정·비용·최근 의사결정, AC2.4.1의 경과 시간·비용·플러그인, AC2.5.1의 경과 시간·비용·참여자 수, AC2.7.2 → U4·U5·U6(숫자 자리, C13). AC2.2.1의 트리·경로 표시는 U1 | — |
