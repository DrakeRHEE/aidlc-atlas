# 코드 생성 계획 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `functional-design/{entities.md, rules.md BR107~BR114, functional-spec.md}`, `nfr-requirements/*.md`(NFR1.151~NFR11.152), `nfr-design/*.md`(security·performance·scalability·reliability·observability·logical-components), `infrastructure-design/*.md`, `inception/contract-design/contract-summary.md`(C30·C31), `inception/units-generation/{unit-of-work.md, unit-of-work-story-map.md}`(US4.1~US4.3, US13.1), `inception/requirements-analysis/requirements.md`, team.md(Testing Posture: test-after, 줄 80%·경로별 95%, axe 등급 무관 0건, 기대값만 고치고 단언 수 유지).
>
> 이 단위는 brownfield 코드에 더한다. 새 단위 폴더는 없고 시험만 `tests/u15-plugin-records/`에 둔다. 방법은 test-after다. 각 층을 먼저 만들고, 같은 단위 안에서 그 층의 시험을 쓰고 돌린다.

## 계획

### 준비

- [x] **Step 1 — 구조와 설정 뼈대.** 새 파일 `src/server/record-reader/plugins.ts`, `src/server/record-reader/harness-plugins.ts`를 만든다(내보내기 틀). 다음 다섯 곳을 고친다.
  - `vitest.config.ts`
    - `server` include에 `tests/u15-plugin-records/server/**/*.test.ts`
    - `server` exclude에 `tests/u15-plugin-records/server/memory/**`
    - `memory` include에 `tests/u15-plugin-records/server/memory/**/*.test.ts`
    - `web` include에 `tests/u15-plugin-records/web/**/*.test.tsx`
    - `PATH_TARGETS`에 두 새 파일, 소유자 [u15-plugin-records](22 → 24곳)
  - `tests/u10-visual-kit/server/vitest-config.test.ts`의 기대값(22 → 24, 값만)
  - `eslint.config.js`: 새 파일은 record-reader 블록 안이라 변경 없음을 확인
  - 스토리: 공통
- [x] **Step 2 — 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts`가 통과하는지 확인하고, 이 단위 명령을 `unit-test-instructions.md`에 적는다. 스토리: 공통

### 층 1 — 데이터 모양 (공유 계약)

- [x] **Step 3 — 공유 모양 구현.** C30·C31을 기준으로 아래 파일을 고친다(BR112.1, C30 정정 표).
  - `src/shared/contracts/records.ts`
    - `PluginComposeStamp`, `HarnessPluginSelection`, `PluginStageNode`, `PluginManifestRecord`, `PluginFolderRecord`, `PluginReadIssue` 모양을 더한다.
    - `PluginReadIssueReason` 열거를 더한다.
    - `HarnessRecord`에 선택 필드 `composeStamps`, `pluginSelection`, `pluginStageNodes`, `pluginRecordIssues`를 더한다.
  - `src/shared/contracts/sources.ts`
    - `RegisteredSourceKind`에 `plugin-folder`를 더한다.
    - `SOURCE_ID_PATTERN`이 `plugin` 접두어를 받게 한다.
    - `Source`에 선택 필드 `sample`을 더한다.
  - `src/shared/contracts/common.ts`: U9 이유 주석을 고친다.
  - `src/server/record-reader/types.ts`
    - `SourceKind`에 `plugin-folder`, `demo-plugin-folder`를 더한다.
    - `SourceReadResult`에 플러그인 성공 갈래와 `resultKind`를 더한다.
  - 스토리: US4.1, US4.2, US13.1
- [x] **Step 4 — 공유 모양 시험.** `tests/u15-plugin-records/server/contracts.test.ts`를 쓰고 돌린다. 확인할 것:
  - 필수 필드 목록
  - 지난 `HarnessRecord` fixture가 그대로 유효함
  - `SOURCE_ID_PATTERN` 맞음·틀림
  - 스토리: US4.1

### 층 2 — 기록 읽기 (RecordReader, 저장 구역)

- [x] **Step 5 — 플러그인 폴더 읽기 구현.** `plugins.ts`에 아래를 둔다.
  - 한도 상수
  - `readLimitedJson`·`readFrontmatterHead`: `openInside`, 한도 + 1바이트 읽기
  - `readPluginFolder(ctx)`
    - 루트 목록을 읽고, 점·`dist`는 버린다.
    - 후보 1,000개까지 `lstat` + `realpath`로 거르고 고리를 막는다. 루트 밖이면 `unsafe-path`.
    - 매니페스트 200개까지 읽고, 넘으면 `too-many-files`.
    - 매니페스트 해석(BR109.1~BR109.4, `dependencies` 배열, 필드별 복사, 제어 문자 빼기).
    - `stages/`·`contributions/` 하위 폴더도 실제 경로를 확인하고, `isFile`인 것만 연다.
    - frontmatter에서 `slug:`·`target:`을 읽는다(BR109.5·BR109.6).
    - 이름순은 코드 단위 비교다.
    - 파일마다 차례로 `cachedFile`을 거친다.
  - `PluginReadIssueReason` 대응(BR111.2)
  - 스토리: US4.1, US4.2, US4.3
- [x] **Step 6 — 하니스 플러그인 읽기 구현.** `harness-plugins.ts`와 `extras.ts`를 고친다.
  - `.claude`일 때만 읽는다.
  - 합성 도장: 목록, 200개 한도, 16KB 한도, `name` 기준(BR110.2).
  - `harness.json`: 지금 `readJsonFile` 결과에서 선택 네 상태를 만들고, 새 문제는 더하지 않는다(BR110.3).
  - `stage-graph.json`: 2MB 한도, 배열, 플러그인 노드만 거르고, `nodeKey`를 붙인다(BR110.4).
  - `readHarnessFields`가 결과를 `HarnessRecord` 선택 필드에 붙인다.
  - 스토리: US13.1
- [x] **Step 7 — 출처 분기와 저장 구역 구현.** 아래 파일을 고친다.
  - `record-reader/index.ts`
    - `readOneSource`에서 `readWorkspace` 전에 플러그인 폴더를 분기한다(`rootedFs(run.fs, …)`, `run.ctxCursors`).
    - `OkWithoutTime`을 좁힌다.
    - `index.ts`에서 내보낸다.
  - `app-settings/index.ts`: `parseRegistration`이 `plugin-folder`를 받게 한다.
  - `source-registry/register.ts`
    - `validateRegistration`에 `plugin-folder` 분기를 둔다(BR107.1·BR107.2).
    - `sourceIdFor` 접두어를 표로 바꾼다(BR107.3).
    - `kindRank`·`assignRoles`에서 플러그인 폴더를 뺀다.
  - `reread/manager.ts`: Git 동기화에서 뺀다.
  - `u3-hierarchy-people/directory.ts`: `ProjectSourceKind`를 정리한다.
  - 스토리: US4.1
- [x] **Step 8 — 기록 읽기 시험.** 아래 시험을 쓰고 돌린다.
  - `tests/u15-plugin-records/server/plugins.test.ts`
    - 훑기, 링크(루트 밖, 루트 안, 루트 자신, 고리, 밖을 가리키는 `stages`)
    - `plugin.json`이 폴더인 경우
    - 한도(64KB·16KB 앞부분·200개·201개·후보 1,001개·매니페스트 없는 폴더 300 + 있는 폴더 3)
    - 깨진 매니페스트 셋
    - 폴더 이름 ≠ `name`
    - `__proto__` 벡터, `stat`이 거짓말하는 fs 대역
    - 두 번째 읽기에서 해석 0번
    - 폴더 지우기 → 되살리기
  - `harness-plugins.test.ts`
    - 도장 정상·깨짐·이름 다름
    - 선택 네 상태
    - 그래프 정상·배열 아님·한도 초과
    - `.kiro`는 읽지 않음
  - `register.test.ts`
    - 등록 검사(상대 경로·NUL·긴 값·없는 폴더·토큰 변수)
    - `plugin-` id
    - 저장 → 다시 읽기 뒤 등록 유지
    - 역할 후보에서 빠짐
  - 스토리: US4.1, US4.2, US4.3

### 층 3 — 업무 계산 (스냅샷, 샘플 출처)

- [x] **Step 9 — 스냅샷·샘플 출처 구현.** 아래를 고친다.
  - `snapshot/index.ts`
    - `summarizeSources`: 플러그인 갈래는 역할이 없고, 개수가 0이다.
    - `buildSnapshot`
      - `pluginFolders`를 만든다(실패 갈래는 `folder-unreadable` 보기).
      - 워크스페이스 갈래만 계층과 `workspaceCount`에 넣는다.
      - `unreadableLines` = 지금 수 + 플러그인 쪽 `unsafe-path`(`isPluginIssue`, `.claude/tools/data/...` 정확한 경로).
  - `snapshot/load.ts`: 키·역할에서 플러그인 갈래를 뺀다.
  - `u1-walking-skeleton/demo-sources.ts`: `demo:plugins`를 더한다(폴더가 없으면 더하지 않음).
  - `main.ts`: 읽기 끝 로그에 `pluginFolders=… plugins=…`를 더한다.
  - 스토리: US4.1, US13.1
- [x] **Step 10 — 스냅샷 시험.** `tests/u15-plugin-records/server/snapshot.test.ts`를 쓰고 돌린다.
  - 스냅샷 모양
  - 문제 수 계산식 표: 파일 종류마다 +1, 링크 +1, 폴더 없음 +0·`failedSources` +1, 다른 하니스 `harness.json` 링크 +0, 두 번째 읽기 같음
  - 샘플 모드에서 플러그인 출처에 역할이 없음, `workspaceCount`가 그대로임
  - 로그 한 줄(이름·경로·오류 메시지 없음)
  - 스토리: US4.1, US4.3

### 층 4 — API

- [x] **Step 11 — 출처 경로 구현.** `u2-ingestion/routes.ts`를 고친다.
  - `registerBody` 열거와 body 타입에 `plugin-folder`를 더한다.
  - 샘플 모드 `GET /sources` 끝에 샘플 줄을 붙인다(BR113.2: 모든 필수 필드, `location: demo/plugins`, `registeredAt` = 그 읽기의 시작 시각, `sample: true`).
  - 실제 모드에서는 붙이지 않는다.
  - 스토리: US4.1, US13.1
- [x] **Step 12 — 출처 경로 시험.** `tests/u15-plugin-records/server/sources-route.test.ts`를 쓰고 돌린다.
  - 등록 200·201·400
  - 샘플 줄 모양과 응답에 앱 루트 절대 경로가 없음
  - 실제 모드에서 줄 없음
  - `DELETE /sources/demo:plugins` 404
  - 지난 `SOURCES` 필수 필드 시험이 통과함
  - 스토리: US4.1, US13.1

### 층 5 — 화면 (설정 화면 최소 변경)

- [x] **Step 13 — 설정 화면 구현.** `src/web/u2-ingestion/SettingsPage.tsx`, `messages.ts`를 고친다.
  - `u2.settings.kind.plugin-folder` 문구와 샘플 표시 문구를 ko·en으로 더한다.
  - `sample: true` 줄에는 삭제 버튼이 없다.
  - 등록 양식의 종류 목록은 U16 몫이라 그대로 둔다.
  - 스토리: US13.1
- [x] **Step 14 — 설정 화면 시험.** 아래 시험을 쓰고 돌린다.
  - `tests/u15-plugin-records/web/settings-kind.test.tsx`: 문구 키 ko·en, 샘플 줄 글자, 삭제 버튼 없음
  - `tests/e2e/u15-plugin-records/settings.spec.ts`: 샘플 모드 설정 화면, 샘플 줄이 보임, axe 라이트·다크 0건
  - 스토리: US13.1

### 샘플 데이터

- [x] **Step 15 — 샘플 데이터.** BR114.1~BR114.3대로 만든다. 모두 지어낸 값이다.
  - `demo/plugins/`
    - `prd-doc` 0.2.0: 단계 둘
    - `design-handoff` 0.1.0: 오버레이 셋
    - `review-kit` 0.3.1
    - `broken-plugin`: JSON 오류
  - `demo/workspaces/orders/.claude/tools/data/{plugin-compose-prd-doc.json, plugin-compose-design-handoff.json, harness.json(키 없음), stage-graph.json}`
  - `demo/workspaces/insights/.claude/tools/data/{plugin-compose-prd-doc.json, harness.json, stage-graph.json}`: 새 하니스 폴더다.
  - `demo/workspaces/studio/`
    - `atlas-workspace.json`, `intents.json`, 인텐트 하나의 `aidlc-state.md`
    - `.claude/tools/data/` 세 파일
  - `scripts/make-demo-audit.mjs`의 `DEMO_INTENTS` 맨 끝에 studio 인텐트를 더한다. `prd-doc-generate`는 실행, `prd-doc-review`는 체크리스트에만, 사라진 플러그인 슬러그는 실행으로 둔다.
  - `npm run demo:audit`로 감사 기록을 만든다.
  - 스토리: US13.1
- [x] **Step 16 — 샘플 데이터 시험.** `tests/u15-plugin-records/server/demo-data.test.ts`를 쓰고 돌린다.
  - 샘플을 읽으면 일곱 상태를 낼 기록이 모두 있다.
  - 저장소 검사: 실제 이름·이메일이 없고 `example.com`·`github.com/demo-*`만 있다.
  - `npm run demo:audit:check`가 통과한다.
  - 스토리: US13.1

### 성능·규모

- [x] **Step 17 — 성능·메모리 시험.** 아래 시험을 쓰고 돌린다.
  - `tests/u15-plugin-records/server/perf/plugin-read.perf.test.ts`
    - 첫 읽기: 200개 1초, 샘플 200ms
    - 다시 읽기: 200개 200ms
    - fixture는 `beforeAll`에서 만들고, 예열 뒤 5번 중앙값, CI 배수 2
  - `tests/u15-plugin-records/server/memory/plugin-memory.test.ts`: 30MB, U9 메모리 시험 조건
  - 스토리: 공통(NFR1)

### 지난 시험 기대값

- [x] **Step 18 — 영향받는 지난 시험.** 지난 시험 전체를 돌린다. 샘플이 늘어 바뀐 기대값만 값으로 고치고, 단언 수는 줄이지 않는다. 바뀐 목록과 이유는 `code-summary.md`에 남긴다. 예상되는 곳:
  - 대시보드·계층 개수
  - 감사 기록에서 나오는 합계
  - insights의 U6 판정·버전 줄
  - 출처 목록
  - `common.ts` 주석
  - `vitest-config` 시험
  - 스토리: US13.1(FR13.5)

### 마무리

- [x] **Step 19 — 단위 범위 확인.** 이 단위 시험과 커버리지(두 새 파일 95%)를 돌린다. 이어서 `npm run verify` 전체(린트·형식·타입·샘플 감사 기록·시험+커버리지·끝-끝·묶음 크기)를 돌린다. 스토리: 공통
- [x] **Step 20 — 문서와 추적.** `code-summary.md`에 바뀐 파일, 바뀐 기대값과 이유, 확인 결과를 적는다. `traceability.json`에 BR → 코드·시험 경로를 적는다. `source-manifest.json`을 남긴다. 스토리: 공통

## 스토리 → 단계 대응

| 스토리 | 단계 |
|---|---|
| US4.1 플러그인 폴더를 출처로 등록 | Step 3, 4, 5, 7, 8, 9, 10, 11, 12 |
| US4.2 매니페스트로 카탈로그 | Step 3, 5, 8 |
| US4.3 깨진 매니페스트 | Step 5, 8, 10 |
| US13.1 샘플 모드로 모든 상태 시연 | Step 3, 6, 9, 11~16, 18 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(이전 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8을 시험과 함께 끝냈고, 직전 인텐트에서도 같은 방식으로 U9~U14를 끝냈다(지금 시험 파일 257개, 끝-끝 명세 14개). 이번에도 이 방식을 바꾸자는 요청은 없었다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(`vitest.config.ts`의 경로별 95%, 지금 22곳)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다. (이번 Q2)\n- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니며, 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (이번 Q2)\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명에 \"심각·중대 0건\"처럼 더 느슨한 기준이 적혀 있어도 그것은 최소 조건으로 읽고, 이 기준을 그대로 지킨다. (Q3, 이번 Q1)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)\n- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용(숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구)은 새 위치의 시험으로 옮겨 계속 확인한다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (이번 Q3)\n- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. (이번 Q5)\n- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10)."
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
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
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
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:2f5d5061762021424beb9ff5c4cffb0fa9cd73961287d1757378ff6de93987a8",
  "contract_sha256": "sha256:43c2635620c9b062e0a4b1a1482ddad4061c9cfdf78a136c59723786bcb10a7a"
}
```

## Assumptions & Open Questions

- [assumption] 데이터베이스·마이그레이션·배포 산출물(Dockerfile, IaC)은 이 앱에 없으므로 계획에 없다(infrastructure-specification.md: 새 인프라 없음). 환경·빌드 설정 변경은 Step 1의 `vitest.config.ts`뿐이다.
