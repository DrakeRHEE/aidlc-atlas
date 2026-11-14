# 코드 생성 계획 — u31-read-robustness

## Summary

- Builds: 기록 읽기가 실패하거나 오래 걸려도 마지막 정상 데이터를 오래됨과 함께 남기고, 큰 출처는 진척이 있는 한 끝까지 읽으며 진행 막대를 보인다. 감사 파일은 4 MiB 조각으로 끝까지 읽고 끝 16 KiB·inode로 검증한다. 64 MiB를 넘는 파일만 빼고 설정에서 눌러 읽게 한다. 실제 모드 디스크 읽기 캐시로 다시 켜도 이어 읽고, 켜자마자 캐시 데이터를 오래됨으로 보인다. 설정에서 캐시를 지울 수 있다. 특이점은 오래된 출처를 마지막 정상 읽기 시각으로 계산하고 오래됨을 표시한다. 오류 로그는 이름·코드·종류만 남긴다. (BR311~BR318, US7.1~US7.5 AC7.1.1~AC7.5.4, FR7.1~FR7.6, C57 변경)
- Touches:
  - 계약 `src/shared/contracts/{common,sources}.ts`(LC14)
  - record-reader `index.ts`·`limit.ts`·`safe-fs.ts`·`cursor.ts`·`audit.ts`·`state.ts`·`intents.ts`·`extras.ts`·`types.ts`, 새 `progress.ts`·`audit-chunks.ts`·`limits.ts`(LC4~LC6)
  - snapshot `index.ts`·`load.ts`, 새 `freshness.ts`(LC1·LC2), u1~u11 `routes.ts`의 `metaOf`(LC3)
  - reread `manager.ts`, 새 `cache-codec.ts`·`log-events.ts`(LC7·LC8)
  - app-settings 새 `read-cache.ts`, `sections.ts`의 새 부분 `large-files`(LC9·LC10)
  - u2 `routes.ts`(LC11), u11 `anomalies/{detect,service}.ts`(LC12)
  - 새 `src/server/error-fields.ts`, `src/server/main.ts`(LC13)
  - 웹 `app-shell/{ShellLayout.tsx,messages.ts}`(LC15), u2 `SettingsPage.tsx`와 새 `read-settings/`(LC16), u11 특이점 줄(LC17)
  - `vitest.config.ts`, `eslint.config.js`, `vite.config.ts`, `scripts/check-bundle.mjs`(+`.d.mts`), README(LC18)
  - 새 시험 폴더 `tests/u31-read-robustness/{server,server/perf,web}/`, e2e 명세 1, 소유 단위 u32 시험의 새 분기
- Tests: 새 단위·통합 약 110개(record-reader ~25, 상태 표·스냅샷·meta ~15, 캐시 형식·저장소·허락 ~20, 관리자 ~25, 특이점 ~5, 경로 ~10, 로그 ~6, 화면 ~10), perf 1파일(~3), e2e 1명세(~6). 기존 시험은 기대값만 바꾸고 단언 수를 유지한다(아래 표).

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
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(첫 인텐트 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤에 시험을 쓰는 쪽이 부담이 가장 적다. 이 방식으로 U1~U8, U9~U14, U15~U21에 이어 직전 인텐트에서 U22~U28까지 시험과 함께 끝냈다. 지금 단위·통합 시험은 358파일 2,203개, 끝-끝 시험은 161개(명세 26파일)다(직전 Build and Test `test-results.md`·`build-and-test-summary.md`, 파일 수는 `find`). 이번 인터뷰에서도 이 방식을 바꾸자는 요청은 없었다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다(지금 97%, 직전 Build and Test). 설계에서 정한 경로별 기준도 지킨다. `vitest.config.ts`의 `PATH_TARGETS`가 경로마다 95%를 요구하며, **지금 48곳**이다. 직전 인텐트에서 32곳에서 48곳으로 늘었고, 새로 만든 순수 파일들은 실측 100%로 들어왔다(`vitest.config.ts` 항목 수, 직전 `build-and-test-summary.md`). 이 기준들은 단계를 통과시키려고 낮추지 않는다. 이번 인텐트의 새 순수 파일(특이점 규칙, 사실 묶음, 응답 검증, 토큰 정의)도 경로 목표 95% 이상으로 올린다(인텐트 설명 제약). (이전 인텐트 Q2)\n- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니다. 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (이전 인텐트 Q2)\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명이나 스타일 가이드 6장처럼 \"심각·중대 0건\"이라는 더 느슨한 기준이 적혀 있어도, 그것은 최소 조건으로 읽고 이 기준을 그대로 지킨다. (첫 인텐트 Q3, 이전 인텐트 Q1)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. 이번 인텐트는 화면 전체를 다시 스타일링하므로 이 규칙이 가장 많이 쓰일 것이다. (첫 인텐트 Q5)\n- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용은 새 위치의 시험으로 옮겨 계속 확인한다. 숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구가 여기에 든다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (이전 인텐트 Q3)\n- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. 시간 시험은 perf 프로젝트에 모아 한 번에 한 파일씩 돌리며(`fileParallelism: false`, `sequence: { groupOrder: 1 }`), **지금 6파일**이다(U9 trace-scale, U15·U16·U21·U23·U25 perf, `vitest.config.ts`). 직전 Build and Test는 8주 세계 히어로 시험의 여유가 줄었다고 적었다(223ms/500ms). 이 시험이 흔들리면 같은 원칙대로 perf 프로젝트로 옮긴다. (이전 인텐트 Q5)\n- 검사는 두 겹이다. (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`를 돌린다. 린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사가 들어 있다(`package.json`). (2) `main`을 GitHub에 푸시하면 GitHub Actions가 같은 `verify`를 Node 22·24로 다시 돌리고, `npm audit`(high 이상)도 따로 돌린다(`.github/workflows/ci.yml`).\n- **끝-끝 공용 헬퍼**는 `tests/e2e/helpers/`에 있다.\n  - `problems.ts`의 `watchProblems`는 콘솔 오류·페이지 오류·4xx/5xx 응답이 0건임을 단언한다. 경고는 `watchWarnings`로 기록만 한다.\n  - `navigation.ts`의 `ensureNavigationOpen`은 1600px 미만에서 접힌 사이드바를 링크 사용 전에 연다.\n  - 그 밖에 `axe.ts`·`csp.ts`·`settings.ts`가 있다.\n  - 콘솔 오류 감시가 필요한 명세는 `test.use({ channel: 'chromium' })`으로 실제 Chromium 빌드에서 돈다(U14·U21·U24~U28 명세가 선례, 직전 `build-instructions.md`).\n  - 이번 인텐트의 새 화면과 바꾼 화면도 같은 헬퍼로 검사한다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다. (`aidlc-state.md`)\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 묶음 크기 검사(`scripts/check-bundle.mjs`)도 verify의 일부다. 직전 Build and Test 실측으로 **진입 묶음은 로컬(Node 26) 708,244B, CI(Node 22·24) 708,832B이고, 한도는 709,610B다. CI 기준 여유는 778B다**(`build-and-test-summary.md`, `test-results.md`, CI 실행 42933897291). 진입에 들어가면 안 되는 문자열은 `ENTRY_FORBIDDEN_TEXTS`·`checkEntryTexts`로 막는다(지금 1개: 색 토큰 표). 서버 전용 Bedrock 클라이언트도 이 검사로 막는다. 넘치면 직전 인텐트처럼 지연 청크로 나눈다.\n- **진입 묶음 몫은 CI 숫자로 정한다.** 한도를 판정하는 것은 CI(Node 22·24)다. `zlib.gzipSync(level 9)` 결과가 Node 버전마다 달라, 로컬 Node 26은 같은 파일을 CI보다 약 570~590B 작게 잰다(직전 `build-instructions.md` \"Node 버전 차이\"). 그래서 로컬 Node 26 숫자에는 약 600B를 더해 판단한다. 그렇게 잰 여유가 1,000B보다 작으면, 커밋 전에 Node 22나 24로 `node scripts/check-bundle.mjs`를 한 번 더 돌린다. 직전 인텐트에서 로컬로는 한도 안이었던 진입이 CI에서 넘쳤다(`92eb913`). 이 규칙은 재는 기준만 정한다. 예산 방식 자체를 바꾸는 일은 코드 리뷰 3장의 범위 밖 항목이다(Q10). (Q8 A)\n- **자동 시험과 CI는 바깥 모델을 부르지 않는다.** 이 규칙은 도구로 강제한다.\n  - 바깥 모델 클라이언트는 전용 모듈 한 곳에서만 가져온다. 다른 곳에서 가져오지 못하도록 `eslint.config.js` 경계로 막는다.\n  - 단위·통합 시험은 가짜 클라이언트로 계약·검증·캐시·실패·거부 경로를 시험하고, e2e도 가짜 응답을 쓴다.\n  - 샘플 모드는 AWS 없이 고정 샘플 브리핑으로 돈다(`demo-guide.json` 패턴).\n  - GitHub Actions에는 AWS 자격 증명을 두지 않는다.\n  - 이렇게 도구가 막으니 사람이 기억에 기댈 필요가 없다. 이 규칙이 깨지면 시험마다 비용이 들고 결과가 흔들린다. (Q5 A)\n- **실제 바깥 모델 호출 확인은 요청자가 그 자리에서 승인한 수동 확인 1회로 한다.** 이번 인텐트에서는 Build and Test 단계에서 이렇게 한다. (Q3 B)\n  1. **먼저 회사 데이터를 바깥(Amazon Bedrock)으로 보내도 되는지 확인한다.** 요청자가 확인하고, 확인했다는 사실을 기록한다. 확인되지 않으면 실제 데이터로 부르지 않는다.\n  2. 요청자가 **실제 데이터 사실 묶음 하나**를 고른다. 사실 묶음은 가명 처리 기본값을 그대로 적용해, 실명이나 이메일을 담지 않는다.\n  3. 요청자가 호출 직전에 그 자리에서 명시적으로 승인하면 1회 부른다.\n  4. 기록에는 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남긴다. 응답 원문·사실 묶음·자격 증명은 저장소에 남기지 않는다. 실제 사내 데이터는 저장소에 넣지 않는다는 project.md Forbidden 규칙 그대로다.\n- **스타일 가이드 6장의 검증**은 이번 인텐트의 Build and Test 완료 조건이다. 정적 시험(hex·`font-size`·간격), 대비 시험(4.5:1/3:1, 라이트·다크), e2e, 화면 캡처 전/후 표가 여기에 든다. **화면 캡처는 샘플 모드로만 찍고 git이 무시하는 폴더(예: `test-results/`)에 둔다.** Build and Test 기록에는 표(화면·폭·테마)와 파일 이름·해시만 남긴다. 캡처는 전/후 합쳐 약 80장이라, 커밋하면 이미지가 git 이력에 영구히 남아 저장소가 커진다. 다시 보려면 같은 명령으로 다시 찍는다. (Q11 B)\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, 첫 인텐트 Q10)."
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
  "input_sha256": "sha256:ebc86f884a40baabb3b86bb96c069bbfdd23f9dac4a1e03c4ac59fcd52c433f0",
  "contract_sha256": "sha256:d3ee01a38f9c99ca3770e87196d9f294cd856c0453214ec8ca341c579de80a44"
}
```

## 계획 단계 (test-after — 층마다 구현한 뒤 같은 단위 안에서 그 층을 시험)

해당하는 층은 다섯이다.

- 데이터 모델: C57 계약 더하기(`Meta.staleSources?`, `SourceStatus` reading, `ReadStatus.progress?`, `Source.largeFiles?`)
- 데이터 접근: record-reader(손잡이·진척 시계·조각 읽기·끝 16 KiB·inode·크기 상한), 캐시 저장소·큰 파일 허락(app-settings)
- 비즈니스 로직: 상태 표(freshness), 스냅샷·공용 meta, 캐시 형식·검증, 다시 읽기 관리자(SourceResult 표·이어 읽기·세대·표식·교체 함수·캐시 쓰기 줄·시작 sweep), 특이점 기준 시각, 오류 로그 필드
- API: u2 경로(status progress, sources reading·largeFiles, POST large-files, POST read-cache/clear), 모든 경로의 meta
- 화면: 화면 위 알림 둘, 설정의 reading 글자와 지연 청크 `read-settings`, 특이점 오래됨 배지

러너는 기존 Vitest(server·web·perf)와 Playwright다. 기준은 기능 설계(`rules.md` BR311~BR318, `functional-spec.md` 4.0~4.8절·9절), NFR 설계 다섯 문서와 `logical-components.md`(LC1~LC18), 인프라 설계 `cicd-pipeline.md` 2절이다. 검토 지적과 반영은 `construction/{functional-design,nfr-requirements,nfr-design,infrastructure-design}/memory.md`에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(2,531개·97.17%와 같은지), `npm run test:e2e`(187개), `npm run build` 뒤 check-bundle(Node 26과 `npx -y node@22 scripts/check-bundle.mjs`) — 진입 측정 1. U46 뒤 Node 22 704,918B와 같은지, `anomalies` 3,292B를 본다.
  - `grep -c "message:" eslint.config.js`(47), PATH_TARGETS 개수(57), perf 파일 수(7)를 센다.
  - 바뀔 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 단언 수를 센다(아래 표).
  - 러너 설정: `vitest.config.ts`에 server include `tests/u31-read-robustness/server/**/*.test.ts`, server exclude `tests/u31-read-robustness/server/perf/**`, web include `tests/u31-read-robustness/web/**/*.test.tsx`, perf include `tests/u31-read-robustness/server/perf/**`를 더한다.
  - 단위 한정 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다.
- [x] Step 2. **계약(데이터 모델) 구현과 시험.**
  - `common.ts`: `StaleSource { sourceId, lastGoodAt, cause: 'failed' | 'reading' | 'cached' }`, `Meta.staleSources?`, `ReadProgress`, `ReadStatus.progress?`. `sources.ts`: `SourceStatus`에 `'reading'`, `Source.largeFiles?: { relPath, size }[]`.
  - 시험: 기존 `*_REQUIRED_FIELDS` 불변, 새 필드는 선택임(타입 시험·모양 시험).
- [x] Step 3. **record-reader 구현(데이터 접근).**
  - 새 `limits.ts`: 64 MiB, 256 MiB, 조각 4 MiB, 하위 읽기 1 MiB, 줄 4 MiB, 끝 16 KiB 상수.
  - 새 `progress.ts`(순수): `ProgressClock`(주입한 `now`·타이머, 시작 = 첫 진척, `tick()`, `isStalled(at)`, 정지 뒤 `tick` 무시)과 진행 값 셈(`filesSeen`·`filesDone`·`bytesSeen`·`bytesDone`, 자르기).
  - `limit.ts`: 작업을 놓을 때 tick, 출처 시간 제한을 "10초 진척 없음"으로 바꿈(`SOURCE_STALL_MS`), 정지 뒤 늦은 작업 무시.
  - `index.ts`: 출처마다 읽기 손잡이(약속·진행·중단)를 돌려주는 `startSourceReads()`를 더하고, 지금 `readSources()`는 손잡이를 모두 기다리는 얇은 감싸개로 둔다(기존 부르는 곳·시험 그대로). 실패한 출처도 고정한 `next` 커서와 이전 커서를 합쳐 돌려준다(BR312.5). `ReadOptions.allowLarge`(허락 목록)를 받는다.
  - `safe-fs.ts`: `FileInfo.ino`(bigint stat → 10진 글자), `lstat`가 필요하면 더함.
  - 새 `audit-chunks.ts`(순수): (남은 바이트, 새 조각, 상태) → (끝난 줄들, 남은 바이트, 새 상태, broken-line 수). 줄 4 MiB 상한, 조각 사이 상태(위치·BOM·줄 번호·항목 수·마지막 단계).
  - `cursor.ts`·`audit.ts`: `prefixDigest` → `tailDigest`(끝 16 KiB)·`tailLength`·`ino`. 열지 않는 재사용은 크기·mtime·ino가 같을 때만이고, 캐시에서 온 커서는 첫 읽기에서 한 번 연다. 조각 4 MiB를 1 MiB 하위 읽기 넷으로 채우고(하위 읽기마다 진척), 조각마다 임시 커서. 64 MiB 넘고 허락 없으면 빼고 `too-large` + LargeFile.
  - `state.ts`·`intents.ts`·`extras.ts`(memory·documentkb): stat → 상한 + 1 바이트 읽기(허락 없음 64 MiB, 있음 min(크기×2, 256 MiB)) → 넘으면 `too-large` + LargeFile.
- [x] Step 4. **record-reader 시험.**
  - `tests/u31-read-robustness/server/`: `progress.test.ts`(~8: tick, isStalled 경계, 정지 뒤 무시, 진행 자르기), `audit-chunks.test.ts`(~8: 경계 줄, 4 MiB 줄 broken-line, 줄바꿈 없는 조각, BOM, CRLF), `reader-handles.test.ts`(~6: 손잡이, 느리지만 진척 ok, 멈춤 timeout, 부분 커서 파일·조각, 늦은 작업 무시), `audit-tail.test.ts`(~6: 끝 16 KiB 읽은 범위, 다시 씀, 줄어듦, inode 다름, 크기·시각 같고 inode 다름, 가장 큰 할당 ≤ 8 MiB), `size-caps.test.ts`(~6: 64 MiB와 +1, stat 뒤 커짐, 허락 2배, 256 MiB, 전에 읽은 파일이 커짐 — 모두 가짜 stat·핸들).
  - 바뀌는 기존 시험(`tests/u2-ingestion/server/{cursor,audit}.test.ts`, `tests/u1-walking-skeleton/server/limit.test.ts`)은 기대값만 고친다(prefixDigest → tailDigest, 전체 시간 → 진척 없음 10초). 단언 수 유지.
  - `npx vitest run --coverage tests/u31-read-robustness`로 `progress.ts`·`audit-chunks.ts` ≥ 95%.
- [x] Step 5. **스냅샷·상태 표·공용 meta 구현.**
  - 새 `snapshot/freshness.ts`(순수): SourceResult 표 + 이번 읽기 상태 + 이어 읽기 + 캐시 표시 → 출처 상태, `failedSources`, `partial`, `staleSources`, `SourceFreshness[]`(functional-spec.md 4.0절 표).
  - `snapshot/index.ts`·`load.ts`: 표로 스냅샷 만들기(`snapshotFromTable`), BR311.5(새 결과가 오래된 결과보다 앞섬), 스냅샷에 `partial`·`freshness`, 공용 `metaOf(snapshot)`(staleSources는 있을 때만).
  - u1~u11 `routes.ts`의 `metaOf`를 공용 함수로 바꾼다.
- [x] Step 6. **스냅샷 시험.**
  - `freshness.test.ts`(~8: 표 여섯 경우, partial, cause 셋), `snapshot-table.test.ts`(~4: BR311.5, 모드 바꾸기, 모두 실패), `meta-all-routes.test.ts`(~3: 오래된 출처 하나를 만든 뒤 meta가 있는 모든 GET 경로를 돌며 staleSources 같음, 없을 때 필드 없음).
  - 바뀌는 기존 시험(`tests/u1-walking-skeleton/server/snapshot.test.ts` 등 스냅샷 모양을 단언하는 곳)은 기대값만 고친다.
  - `freshness.ts` ≥ 95%.
- [x] Step 7. **캐시 형식·저장소·큰 파일 허락 구현.**
  - 새 `reread/cache-codec.ts`(순수): 직렬화(Map → [키, 값] 배열, Set → 배열, 시각 → ISO), 해석(reviver 없음) + 검증(알려진 필드만 복사, 자유 키 맵의 금지 키, 범위) → 새 객체 또는 이유(`version-mismatch`·`invalid`·`path-mismatch`), 64 MiB 판정.
  - 새 `app-settings/read-cache.ts`: `read-cache/` 0700(있으면 좁힘, 링크면 끔), `load`(lstat 일반 파일, 64 MiB), `write(sourceId, text, isCurrent)`(원자 쓰기, 이름 바꾸기 직전 `isCurrent()`), `remove`, `clear`, `sweep`(임시·고아 삭제, 다른 이름·링크 무시).
  - `app-settings/sections.ts`: 새 부분 `large-files`(schemaVersion 1, `{ sourceId, relPath, size, allowedAt }[]`, secret-guard 통과).
- [x] Step 8. **캐시·허락 시험.**
  - `cache-codec.test.ts`(~10: 왕복, 버전, 잘린 JSON, 타입, 범위, 금지 키, 알 수 없는 필드, 경로 다름, 64 MiB), `read-cache.test.ts`(~10: 권한, 이름 모양, 원자 쓰기 실패 주입, isCurrent 거짓 → 임시 삭제, sweep 임시·고아·다른 이름·링크, 넓은 모드 좁힘, 샘플 모드 폴더 없음), `large-files-section.test.ts`(~4), `rollback.test.ts`(~1: 지금 `prepareDataDir`가 `read-cache/`와 `large-files` 파일을 남김).
  - `cache-codec.ts` ≥ 95%.
- [x] Step 9. **다시 읽기 관리자·로그 구현.**
  - `reread/manager.ts`: SourceResult 표, 출처별 읽기 상태, 이어 읽기 표(`{ generation, token, abort, handle }`), 전체 세대, 출처별 표식, 교체 함수 `applyResults`(동기, `this.current =`와 표 변경은 여기와 생성자만, 지금 `execute()`·`markFailed`의 교체를 합침), 제때 시점(시작 + 10초, 한 번의 동기 단계에서 `isStalled` 먼저), 이어 읽기 반영·버림, 다음 다시 읽기에서 이어 읽는 출처 건너뜀, 버튼 busy는 제때 구간만, 캐시 쓰기 줄(교체 뒤, 바뀜 판정, 출처 사이 setImmediate), 시작 순서(서버 열린 뒤 sweep → load → 첫 스냅샷 cached → 첫 읽기), 캐시 지우기(세대 올림 → 중단 → 줄 비움 기다림 → clear → full 읽기), 출처 삭제(표식 새로 발급 → 그 줄 기다림 → remove), 큰 파일 허락 → sources-change 다시 읽기.
  - 새 `reread/log-events.ts`: 로그 줄 이름·필드 표(observability-design.md 1절).
  - 새 `src/server/error-fields.ts`(순수): `errorFields(x)` → `{ name, code, kind }`. `main.ts`의 `unhandledRejection`·`uncaughtException`·시작·종료 오류 줄, 관리자 `logError`, 새 경로가 이것만 쓴다.
- [x] Step 10. **관리자·로그 시험.**
  - `manager-freshness.test.ts`(~8: R1 여섯 경우, 실패 → 성공, 삭제, 모드, 처음부터 실패), `manager-continuation.test.ts`(~8: R2 제때 시점·같은 틱·이어 읽기 반영·건너뜀·버튼 busy, R3 세대·표식·늦은 결과·오류 → failed + unhandledRejection 0회), `manager-structure.test.ts`(~2: R4 구조), `manager-cache.test.ts`(~8: 시작 cached, 바뀐 것 없음 쓰기 0, 쓰기 실패, 쓰기 중 지우기·삭제·재추가 → 파일 없음, 꺼진 동안 바뀐 파일, 64 MiB 넘음), `error-fields.test.ts`(~5: Error·코드 거르기·문자열·일반 객체·null), `log-lines.test.ts`(~3: O1 줄 이름·필드, O2 줄 수, 표본 글자 0건).
  - 바뀌는 기존 시험(`tests/u2-ingestion/server/reread.test.ts`의 모두 실패·로그 줄, `tests/u1-walking-skeleton/server/main.test.ts`)은 기대값만 고친다.
  - `error-fields.ts` ≥ 95%.
- [x] Step 11. **특이점 기준 시각 구현과 시험.**
  - `anomalies/detect.ts`·`service.ts`: 인텐트별 기준 시각 min(asOf, lastGoodAt), 대상의 출처로 `stale`·`staleAsOf`. id·정렬·상한 그대로.
  - 소유 단위 u32 시험 `tests/u32-anomalies/server/`에 새 분기 기대값을 더한다(~5, 단언 수는 늘기만). 소유 단위 한정 실행으로 `detect.ts` ≥ 95%. U32 perf 그대로.
- [x] Step 12. **API 구현과 시험.**
  - `u2-ingestion/routes.ts`: `GET /status`에 progress(있을 때만), `GET /sources`에 status reading·largeFiles, `POST /sources/:sourceId/large-files`(bodyLimit 1 KiB, JSON만, 목록과 정확 비교, 202·400·404·409), `POST /read-cache/clear`(202·409). Host·Origin 검사는 지금 앱 훅 그대로.
  - `tests/u31-read-robustness/server/routes.test.ts`(~10: S6 일곱 경우, 허락 뒤 읽힘·다시 켜도 남음, 지우기 뒤 파일 없음, 응답 모양).
- [x] Step 13. **화면 구현.**
  - `app-shell/ShellLayout.tsx`·`messages.ts`: 실패 알림 줄에 "마지막 정상 데이터 {시각} 기준", 읽는 중 알림(출처마다 `ProgressBar`, "파일 n/m", 시각), 진행이 있으면 1초 간격 상태 읽기. 새 문구 ko·en.
  - `u2-ingestion/SettingsPage.tsx`: 상태 reading 글자, `read-settings` 자리(`LazyPlace` 방식, 실제 모드만).
  - 새 `u2-ingestion/read-settings/{load.ts,ReadSettings.tsx,messages.ts}`: 큰 파일 목록·[이 파일 읽기]·[읽기 캐시 지우기]·결과 알림.
  - u11 특이점 줄: `stale`이면 `TintedBadge`(neutral) "오래됨" + "{시각} 기준".
  - 진입 측정 2(알림·문구·설정 글자만 넣은 뒤, Node 26·22).
- [x] Step 14. **화면 시험과 e2e.**
  - `tests/u31-read-robustness/web/`: `notices.test.tsx`(~5: 실패 줄 시각, 읽는 중 알림 진행 값·파일 수·bytesSeen 0, 사라짐, 1초 간격), `read-settings.test.tsx`(~5: 목록·단추·loading·결과 알림·409), `anomaly-stale.test.tsx`(~2).
  - 새 `tests/e2e/u31-read-robustness/read-robustness.spec.ts`(Chromium channel, 샘플 모드, `page.route`로 `/status`·`/sources` 가짜 응답, ~6): 읽는 중 알림·실패 줄·설정의 큰 파일 목록과 두 단추, axe 0건(라이트·다크), `watchProblems`, 키보드.
  - 바뀌는 기존 화면 시험(셸 알림 시험 등)은 기대값만 고친다.
- [x] Step 15. **설정·묶음·perf·README.**
  - `eslint.config.js`: B1(record-reader 블록·safe-fs 블록의 patterns에 더함), B2(순수 파일 다섯 새 블록, 앞 블록 값 되풀이 + `clockSelectorsWith`), B3(web 블록 patterns에 `['**/read-settings/*', '!**/read-settings/load.ts']`). 메시지 47 → 50을 다시 센다. 경계 시험 S11.
  - `vite.config.ts`: `read-settings` 청크 이름 묶음(U32 `anomalies`와 같은 단계).
  - `scripts/check-bundle.mjs`(+`.d.mts`): `READ_SETTINGS_CHUNK`·`READ_SETTINGS_LIMIT_BYTES = 4_096`, 경로 목록. U13 check-bundle 시험 기대값(단언 수 유지).
  - `vitest.config.ts`: PATH_TARGETS 57 → 62(새 순수 파일 다섯, 소유 `u31-read-robustness`), perf 7 → 8. `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값.
  - 새 perf `tests/u31-read-robustness/server/perf/read-cache.perf.test.ts`(~3: 캐시 시작 2초, 64 MiB parse+검증 1초, stringify 1초, 예열 1회 + 5회 중앙값, CI 2배). 넘으면 캐시 상한 32 MiB로(한도는 올리지 않음).
  - README: "읽기 캐시와 지우는 법"(앱 데이터 폴더의 `read-cache/`, 설정의 [읽기 캐시 지우기], 손으로 지우기, `large-files.broken-*`).
- [x] Step 16. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌린다. 새 순수 파일 다섯 ≥ 95%, 공유 경로(소유 단위 한정 실행) ≥ 95%.
  - `npm run lint`(경계 50), `npm run typecheck`, `npm run verify`를 끝까지 돌린다.
  - 진입 측정 3(다 넣은 뒤)은 Node 26·22로 잰다. 판정은 Node 22다. +800B 이하면 진행한다. 넘으면 읽는 중 알림의 내용 부품을 `read-settings`로 옮기고, 그 뒤 +1,200B 이하면 이유를 적고 진행한다. 넘으면 멈추고 묻는다. `read-settings` ≤ 4,096B, `anomalies` ≤ 16,384B, 정적 도달 없음.
- [x] Step 17. **문서·추적.**
  - `code-summary.md`에 다음을 적는다.
    - 결정과 편차
    - 진입 측정 세 지점(Node 26·22), 청크 전/후
    - perf 실측(캐시 시작, parse+검증, stringify)과 캐시 상한(64 또는 32 MiB)
    - 경로 커버리지 실측
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - CI 시간 예상 증가(시험 파일·e2e 증가분으로 어림, 기준 U46 Vitest Duration 749.9초·e2e 12.7분)
    - 1 MiB 하위 읽기의 느린 저장소 위험(약 100 KB/s 미만)
  - `source-manifest.json`과 `traceability.json`(AC7.x·BR31x·NFRx.31y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 읽기 | `tests/u2-ingestion/server/{cursor,audit,reread,routes,perf}.test.ts`, `tests/u1-walking-skeleton/server/{limit,snapshot,main}.test.ts` |
| 스냅샷·도우미 | `tests/u15-plugin-records/server/snapshot.test.ts`, `tests/u30-shared-helpers/server/stable.test.ts`, `tests/u13-cost-report-charts/server/snapshot-retry.test.ts` |
| 크기 상한 선례 | `tests/u32-anomalies/server/deferred-backlog-read.test.ts`, `tests/u15-plugin-records/server/plugins.test.ts` |
| 특이점 | `tests/u32-anomalies/server/` 판정·서비스 시험(새 분기 기대값을 더하는 곳) |
| 설정·묶음 | `tests/u10-visual-kit/server/vitest-config.test.ts`, U13 check-bundle 시험, 경계 메시지 개수를 보는 시험 |
| 화면 | 셸 알림을 보는 web 시험(`tests/u1-walking-skeleton/web/app-shell.test.tsx` 등), 설정 화면 시험 |

표 밖에서 바뀌는 시험이 나오면 먼저 세고 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.311, NFR9.311·9.312 |
| 2 | C57 변경, NFR5.311 |
| 3·4 | US7.2(AC7.2.1) — BR312.1·312.5·312.6, US7.3(AC7.3.1~AC7.3.5) — BR313.1~313.3, BR314.1·314.2, NFR1.314, NFR2.317 |
| 5·6 | US7.1(AC7.1.1·AC7.1.3·AC7.1.5) — BR311.1·311.2·311.4·311.5·311.8, BR317.1 |
| 7·8 | US7.5(AC7.5.1~AC7.5.4) — BR315.1·315.4·315.6, BR314.3, NFR2.312~2.314, NFR6.316·6.324 |
| 9·10 | US7.1(AC7.1.4), US7.2(AC7.2.2), US7.4(AC7.4.1·AC7.4.2), US7.5 — BR311.3·311.6·311.7, BR312.2~312.4·312.7·312.8, BR315.2·315.3·315.5, BR318.1·318.2, NFR6.311~6.315·6.323, NFR6.320~6.322 |
| 11 | US7.1(AC7.1.2) — BR316.1·316.2 |
| 12 | AC7.3.5, AC7.5.3 — BR314.3, BR315.5, NFR2.315 |
| 13·14 | AC7.1.1·AC7.1.2·AC7.2.3 — BR317.2·317.3, NFR3.311, NFR4.311, NFR8.311, NFR12.311 |
| 15 | NFR1.315·1.316, NFR8.313, NFR9.311, NFR11.311 |
| 16·17 | NFR8.311·8.312, NFR9.311, 추적 의무 |

## Assumptions & Open Questions

- [assumption] 진입 증가는 어림 약 +670~820B로 목표 +800B 근처다. 넘으면 Step 16의 구간 규칙을 따른다.
- [assumption] 64 MiB 캐시의 parse+검증은 실측 해석 97~250ms에 복사 검증을 더해 약 0.3~1.0초로 어림한다. perf가 1초(CI 2초)를 넘으면 한도를 올리지 않고 캐시 상한을 32 MiB로 낮춘다.
- [assumption] 지금 `readSources()`를 부르는 곳은 관리자와 시험이다. 감싸개로 두어 기존 시험은 그대로 돈다.
- [assumption] 이 단위의 변경 범위가 넓어(서버 읽기 경로 전체), 코드 생성이 오래 걸릴 수 있다. 계획의 단계 순서(데이터 모델 → 읽기 → 스냅샷 → 캐시 → 관리자 → API → 화면)를 지키면 층마다 시험이 녹색인 채로 나아간다.
