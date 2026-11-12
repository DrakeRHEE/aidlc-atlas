# 코드 생성 계획 — u30-shared-helpers

## Summary

- Builds: 서버 재시도 헬퍼 `withStableSnapshot`과 화면 요청 훅 `useResource`, 지연 자리 부품 `LazyPlace`. 서버 9개 파일 19곳의 재시도 루프와 화면 6개 파일(쌍둥이 두 쌍)을 이 셋으로 옮긴다. 동작·응답 모양·문구는 그대로다. (BR301~BR305, US8.1)
- Touches: `src/server/snapshot/`(새 `stable.ts`, `index.ts` 다시 내보내기), 서버 9개 파일(u3 캐시·u4·u5·u6·u7·u8·u8 value-metrics·u9·u10의 `index.ts`/`cache.ts`), `src/web/app-shell/`(새 `use-resource.ts`·`LazyPlace.tsx`), 화면 6개 파일(U4·U6 `slots/use-load.ts`, U5 `charts/use-chart-request.ts`·`LazyCostCharts.tsx`, U8 `chart-request.ts`·`ReportChartsSlot.tsx`), `vitest.config.ts`(include·PATH_TARGETS +3), `tests/u30-shared-helpers/`(새 폴더), `tests/u10-visual-kit/server/vitest-config.test.ts`(기대값 48 → 51)
- Tests: 새 단위·통합 약 30개(서버 헬퍼 ~9, 가져오기 정적 시험 ~3, useResource ~12, LazyPlace ~6). 기존 시험 24개 파일은 단언 수를 그대로 두고 녹색이어야 한다. e2e는 새로 만들지 않고 기존 161개(비용·보고 차트, 숫자 자리 포함)로 확인한다.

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

이 단위에 해당하는 층은 둘이다. 비즈니스 로직 층에는 서버 재시도 헬퍼(순수)와 그것을 쓰는 서버 문 19곳이 있다. 화면 층에는 요청 훅과 지연 자리가 있다. 데이터 모델·저장소·DB 층은 없다. API 층은 응답 모양이 그대로이므로 기존 경로 시험으로 확인한다. 러너는 기존 Vitest(server·web 프로젝트)와 Playwright다.

- [x] Step 1. **기준선과 러너 준비**(brownfield 안전장치, 인프라 설계 검토 R-02·R-03). 코드를 고치기 전, 바뀌지 않은 작업 트리에서 아래를 돌린다.
  - `npm test`: 전체 시험 수와 줄 커버리지를 적는다.
  - `npm run test:e2e`: 161개를 이번에 다시 잰다.
  - `npm run build` 뒤 `node scripts/check-bundle.mjs`와 `npx -y node@22 scripts/check-bundle.mjs`: 진입과 cost-charts·report-charts 경로 바이트의 "전" 숫자를 적는다. `node@22`는 npm 캐시에 실행 파일만 받는다. 프로젝트 의존과 lockfile은 바뀌지 않는다.

  기존 시험 단언 수 기준선은 아래 "기준선 단언 수" 표다(계획을 쓸 때 셌다). 러너 설정은 이렇게 바꾼다.
  - `vitest.config.ts` server include에 `tests/u30-shared-helpers/server/**/*.test.ts`를 더한다. web include에는 `tests/u30-shared-helpers/web/**/*.test.tsx`를 더한다.
  - PATH_TARGETS에 세 곳(`src/server/snapshot/stable.ts`, `src/web/app-shell/use-resource.ts`, `src/web/app-shell/LazyPlace.tsx`)을 95%, 소유 `u30-shared-helpers`로 더한다.
  - 설정 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`)의 기대값을 48에서 51로 바꾼다. 단언 수는 84 그대로다.
  - 단위 한정 명령이 도는지 확인한다(`unit-test-instructions.md`).
- [x] Step 2. **서버 재시도 헬퍼 구현**(BR301.1·301.3·301.4, NFR6.301).
  - `src/server/snapshot/stable.ts`에 `RETRY`(unique symbol)와 `withStableSnapshot(attempt, { exhausted, maxAttempts = 5 })`를 둔다. 가져오기가 없는 순수 파일이다.
  - 흐름: `maxAttempts`가 1보다 작거나 정수가 아니면 곧바로 RangeError를 던진다. 그다음 `const result = await attempt()`를 하고, RETRY가 아니면 그 값을 바로 return한다. 사이에 await나 비교가 없다. 끝까지 RETRY면 `throw policy.exhausted()`다. `catch`는 없다.
  - **설계 규칙(NFR 설계 검토 R-01 (a))**: 헬퍼의 인자에는 저장소·스냅샷 id가 없다. 그래서 헬퍼는 다시 비교할 수 없다. 비교는 시도 몸통에만 있다. 이 규칙을 파일 머리 주석에 적는다.
  - `snapshot/index.ts`에서 `RETRY`와 `withStableSnapshot`을 다시 내보낸다. 서버 단위들은 지금처럼 `../snapshot/index.ts`에서 가져온다.
- [x] Step 3. **서버 헬퍼 시험**: `tests/u30-shared-helpers/server/stable.test.ts`(~9).
  - 첫 시도에 값이면 같은 객체(`toBe`)를 돌려주고 시도는 1번이다(보안 설계 S10, 검토 R-01 정정 — "값 객체를 그대로 돌려줌과 시도 1회").
  - 세 번째에 값이면 그 값이고 시도는 3번이다.
  - RETRY 뒤 값이면 시도 2번이다(S11 정정 — "RETRY 뒤 다시 시도").
  - 다섯 번 RETRY면 `exhausted()`가 만든 오류를 그대로 던진다(`rejects.toBe`, S7). 시도 5번, `exhausted` 1번이다.
  - 시도가 두 번째에 던지면 같은 객체로 거절한다. 세 번째 시도는 없고 `exhausted`도 0번이다(S8).
  - `maxAttempts: 2`면 시도 2번 뒤 오류다.
  - `maxAttempts` 0·−1·1.5면 RangeError이고 시도는 0번이다.
  - 시도 안의 가짜 저장소 경쟁(시도 몸통이 첫 await 사이에 id가 바뀐 것을 보고 RETRY): 두 번째 시도의 값이다.
  - 헬퍼 함수의 인자 수가 2이고 정책 키는 `exhausted`·`maxAttempts`뿐이다(설계 규칙 고정).
- [x] Step 4. **서버 문 19곳 옮기기**(BR301.2·301.3, NFR5.301). 루프 몸통을 `attempt` 화살표 함수로 옮긴다. `continue` 자리는 `return RETRY`가 된다. 몸통 안의 "비교부터 return까지 await 없음" 구간은 한 글자도 바꾸지 않는다. 자리마다 `MAX_ATTEMPTS` 상수를 지운다. 다 떨어졌을 때의 오류는 자리마다 지금 그대로다. 순서는 이렇다(파일 하나를 옮길 때마다 그 파일의 기존 시험을 돌린다).
  - V1: `u5-cost/index.ts`(1곳, HttpError 409), `u8-reports-analytics/index.ts`(2곳, ReportRetryError), `u8-reports-analytics/value-metrics/index.ts`(5곳, HeroRetryError·ReportRetryError 자리마다 그대로), `u10-value-insights/index.ts`(1곳, InsightsRetryError), `u6-governance/index.ts` 1136행(1곳)
  - V2: `u4-decisions-time/index.ts` `DecisionIndex.view`(1곳, 일반 Error 메시지 그대로)
  - V3: `u3-hierarchy-people/cache.ts`(3곳), `u6-governance/index.ts` view·catalogView(2곳)
  - V4: `u9-traceability/index.ts`(2곳, TraceRetryError). 시도 몸통이 중지 오류를 잡아 RETRY를 돌려주고, 다른 오류는 그대로 던진다.
  - V5: `u7-demo/index.ts` featured(1곳, HttpError 409). 시작 시각은 헬퍼 호출 밖에 그대로 둔다. `demo-featured` 로그는 지금 루프 안에서 값을 돌려주기 직전에 있다. 헬퍼 호출 뒤로 옮기되 내용(이벤트·mode·basis·ms)은 그대로 둔다(검토 R-04).
  - **대상이 아닌 것**: `u6-governance/catalog/store.ts` 208행의 `for (let attempt` 루프는 새 카탈로그 id를 뽑는 루프다(20회, 스냅샷 재시도가 아님). 옮기지 않는다(검토 R-04).
- [x] Step 5. **서버 회귀 확인**. 기준선 표의 서버 18개 시험 파일을 돌린다. 단언 수는 그대로이고, `MAX_ATTEMPTS`는 `src/server`에 0건이어야 한다(`catalog/store.ts`의 id 루프는 상수 이름이 다르다 — 확인해서 적는다). 코드 요약에 **V1·V2 자리별 "비교부터 return까지 await 없음" 표**를 만든다(u4·u5·u6 1136행·u8 2곳·u8-value 5곳·u10). 각 줄에는 파일·행, 구간이 바뀌지 않았다는 확인, 그 구간을 덮는 기존 경쟁 시험 이름을 적는다(검토 R-01 (b)). 헬퍼 때문에 시도가 끝난 뒤 호출자가 값을 받기까지 마이크로태스크 hop이 1~2개 늘어난다. u4 `view()`가 돌려주는 값은 그 스냅샷 id에 묶여 있고 부르는 쪽이 같은 id로 다시 확인하므로 결과가 같다. 이 근거를 코드 요약에 적는다.
- [x] Step 6. **화면 훅·지연 자리 구현**(BR302.1~302.4·303.1, NFR2.301·2.302).
  - `src/web/app-shell/use-resource.ts`: `useResource(key, load, { share?, failureLog? })` → `{ value, failed, reload }`. 실제 키는 `key#dataVersion#reloadTick`이고 기능 명세 3절의 상태 전이 표를 그대로 따른다.
    - share가 아니면 키가 바뀌거나 자리가 사라질 때 이전 요청을 중지한다.
    - share 모드는 모듈 Map 하나(최대 200, 실패하면 지움)에서 같은 promise를 나눠 받고 중지하지 않는다.
    - 실패 처리 앞에서 `signal.aborted` 또는 `ApiAbortedError`이면 아무것도 하지 않는다.
    - `failureLog`가 있을 때만 `console.error(failureLog, errorName)`를 부르고, 없으면 콘솔 0건이다.
    - 화면 값은 상태의 키가 지금 실제 키와 같을 때만 낸다.
  - `src/web/app-shell/LazyPlace.tsx`: `LazyPlace({ load, texts: { loading, failed, retry }, testIds: { loading, failed }, errorLog, props })`. 지금 쌍둥이와 같은 동작이다. 시도마다 새 `lazy(load)`, Suspense(aria-live polite), 자리마다 오류 경계, [다시 시도], 콘솔에는 `errorLog`와 오류 이름만 남긴다.
  - 화면 6개 파일을 얇게 바꾼다. 부르는 쪽(`NumberSlots.tsx`·`GovernanceSlots.tsx`·`CostCharts.tsx`·`ReportCharts.tsx`·`ActivityHeatmap.tsx`·`CostPage.tsx`·`SummaryTab.tsx`)은 고치지 않는다.
    - U4 `slots/use-load.ts`: `useSlotLoad(key, load)`를 `useResource(key, load, { share: true })` 한 줄 위임으로 바꾼다. `SlotLoad` 타입은 남긴다. `sharedRequest`는 다른 곳에서 쓰지 않으므로 훅 안으로 옮기고 내보내기에서 뺀다.
    - U6 `slots/use-load.ts`: `useGovernanceLoad`를 `useResource` 위임으로 바꾼다.
    - U5 `charts/use-chart-request.ts`·U8 `chart-request.ts`: `useChartRequest(key, load)`를 `useResource(key, load, { failureLog: 'u13-chart-request-failed' })` 위임으로 바꾼다. `ChartRequest` 타입은 남긴다.
    - U5 `LazyCostCharts.tsx`·U8 `ReportChartsSlot.tsx`: 자기 `import()` 경로·문구 키·testid·`errorLog: 'u13-charts-failed'`를 넘기는 얇은 부품으로 바꾼다. 청크 경로는 자리 파일에 그대로 둔다(청크 이름 유지). `TWIN FILE` 주석 4곳을 지운다.
  - **U4·U6 load는 signal을 받지 않는 채로 둔다**(검토 R-06). 그래서 실제 요청을 중지하지 않는다. 늦은 답과 실패를 버리는 것만 지금과 같다. 호출 모양과 서버 부하는 바뀌지 않는다. 바뀌는 것은 U4 share 표 키 끝에 `#0`(reload 순번)이 붙는 것뿐이다. 이를 코드 요약에 적는다.
- [x] Step 7. **화면 시험**.
  - `tests/u30-shared-helpers/web/use-resource.test.tsx`(~12):
    - key null이면 load 0번이다.
    - 값 도착, 실패(S1·S2 — 인자 정확히 `[failureLog, 이름]`, 표본 글자 `U30-SECRET-SAMPLE` 0건)
    - `failureLog` 없음(S3 — share 켬·끔 둘 다 콘솔 error·warn·log 0건, failed true)
    - 키가 바뀌면 이전 요청을 중지하고 늦은 답을 버린다(S4 — ApiAbortedError, 콘솔 0, failed false).
    - dataVersion이 오르면 다시 요청한다.
    - reload하면 다시 요청하고, 새 키 동안 이전 값은 null이다.
    - 자리가 사라지면 중지한다(share 아님).
    - share: 두 자리가 load 1번을 나눠 받고 중지하지 않는다. 실패한 뒤 **같은 실제 키로 다시 마운트**하면 load가 다시 불린다(표에서 지워짐 — 검토 R-02).
    - share: 키 201개를 넣으면 가장 오래된 키가 지워져, 그 키로 다시 마운트하면 load가 다시 불린다(검토 R-02).
    - 옮기기 전 U4·U6 훅과 같은 결과를 내는 상태 표 대조
  - `tests/u30-shared-helpers/web/lazy-place.test.tsx`(~6): 불러오는 동안 aria-live와 testid가 보인다. 불러온 뒤 props가 전달된다. 청크 실패면 실패 문구·버튼이 보이고, [다시 시도]가 새 lazy를 만들어 그린다. 그리기에서 던지면 콘솔에 `['u13-charts-failed', 'Error']`만 남고 표본 글자는 0건이다(S5). 두 자리는 서로 따로 실패한다. ko·en 문구 키를 그대로 넘긴다.
  - `tests/u30-shared-helpers/server/helper-imports.test.ts`(~3, 검토 R-03 — S6을 정적 시험 하나로 확정): 세 헬퍼 파일의 소스에 `fetch(`·`XMLHttpRequest`·`WebSocket`·`'node:`·`child_process`가 없다. `stable.ts`에는 import가 0개다. `src`에 `TWIN FILE` 문자열이 0건이다(NFR11.301).
  - 기존 화면 시험 6개 파일과 e2e `tests/e2e/u13-cost-report-charts/charts.spec.ts`, `tests/e2e/u4-decisions-time`, `tests/e2e/u6-governance`를 돌린다. 단언 수는 그대로다. 기대값이 바뀌면 이유를 적고 기대값만 고친다.
- [x] Step 8. **단위 한정 실행과 전체 확인**.
  - `unit-test-instructions.md`의 명령을 돌린다. 새 세 파일은 경로 커버리지 95% 이상이어야 하고, 실측을 코드 요약에 적는다.
  - `npm run lint`(경계 메시지 41개 그대로)와 `npm run verify`를 끝까지 돌린다.
  - "후" 숫자: `npm run build` 뒤 `node scripts/check-bundle.mjs`와 `npx -y node@22 scripts/check-bundle.mjs`(필수 — 추정 여유가 약 830B다)를 돌린다. Node 22 숫자는 근삿값이고 판정은 CI 숫자다.
  - 진입이 709,610B를 넘거나 Node 22 여유가 1,000B보다 작으면 원인을 먼저 본다. manifest의 진입 정적 도달에 청크 모듈이 새로 끌려왔는지 확인하고, 그렇다면 `import()`를 자리 파일로 되돌린다. 그래도 넘으면 한도를 올리지 않는다. 멈추고 잰 숫자를 가지고 요청자에게 묻는다(논리 구성 요소 4절, 검토 R-05로 대응 2번 삭제).
- [x] Step 9. **문서·추적**.
  - `code-summary.md`에 아래를 적는다.
    - 결정
    - 실측: 진입 전/후(로컬·Node 22), 여유, 두 청크 경로 전/후, 새 파일 커버리지, 시험 수
    - 기준선 단언 수 표의 전/후
    - 바뀐 기대값과 이유
    - V1·V2 무-await 구간 표와 마이크로태스크 근거
    - C58 문구와의 차이(뒤 단위는 U30 기능 명세 2·3절을 따름)
    - 이번에 옮기지 않은 같은 모양 목록(U5 `CostSlots.tsx`, U3 `use-request`, U8 `use-report-request`, U9 `api`, U1 `panel-request`·`use-explorer-data`, U5 `intent-cost-loader`, U10 `use-value-insights` — deferred-backlog 후보)
    - 편차
  - `source-manifest.json`과 `traceability.json`(AC8.1.1~8.1.5·BR30x·NFRx.30y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 4절대로 한다.

## 기준선 단언 수 (계획 작성 때 셈 — `grep -o 'expect(' <파일> | wc -l`)

| 시험 파일 | 덮는 곳 | `expect(` 수 |
|---|---|---|
| tests/u3-hierarchy-people/server/cache.test.ts | u3 cache.ts | 35 |
| tests/u4-decisions-time/server/index.test.ts | u4 index.ts | 31 |
| tests/u4-decisions-time/server/events.test.ts | u4 index.ts | 33 |
| tests/u5-cost/server/index.test.ts | u5 index.ts | 26 |
| tests/u6-governance/server/index.test.ts | u6 index.ts | 22 |
| tests/u7-demo/server/routes.test.ts | u7 index.ts | 18 |
| tests/u8-reports-analytics/server/routes.test.ts | u8 index.ts | 48 |
| tests/u8-reports-analytics/server/period.test.ts | u8 index.ts | 48 |
| tests/u13-cost-report-charts/server/snapshot-retry.test.ts | u5·u8 재시도 | 14 |
| tests/u13-cost-report-charts/server/routes.test.ts | u5·u8 차트 경로 | 48 |
| tests/u12-dashboard-hero/server/retry.test.ts | u8 value-metrics | 17 |
| tests/u12-dashboard-hero/server/routes.test.ts | u8 value-metrics | 32 |
| tests/u23-value-server/server/routes.test.ts | u8 value-metrics·u10 | 109 |
| tests/u23-value-server/server/hero-consistency.test.ts | u8 value-metrics·u10 | 11 |
| tests/u25-report-chips/server/hero-delta-route.test.ts | u8 value-metrics | 29 |
| tests/u21-polish-spread/server/spread-route.test.ts | u8 value-metrics | 28 |
| tests/u16-plugin-adoption/server/adoption-agreement.test.ts | u6·u8 | 20 |
| tests/u9-traceability/server/trace-index.test.ts | u9 index.ts | 32 |
| tests/u13-cost-report-charts/web/cost-charts.test.tsx | U5 LazyCostCharts·차트 요청 | 25 |
| tests/u13-cost-report-charts/web/report-charts.test.tsx | U8 ReportChartsSlot·차트 요청·히트맵 | 49 |
| tests/u6-governance/web/slots.test.tsx | U6 use-load | 19 |
| tests/u11-intent-detail/web/summary-tab.test.tsx | U4 숫자 자리 | 15 |
| tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx | U4 숫자 자리 | 24 |
| tests/u10-visual-kit/server/vitest-config.test.ts | PATH_TARGETS 수 | 84 |

이 밖에 옮긴 코드에 닿는 시험이 더 나오면 코드 요약 표에 같은 방식으로 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | NFR9.301, NFR8.301(전 숫자), brownfield 기준선 |
| 2·3 | US8.1(AC8.1.1·AC8.1.2) — BR301.1·301.3·301.4, NFR6.301 |
| 4·5 | US8.1(AC8.1.2·AC8.1.5) — BR301.2·301.3, BR304.1, NFR5.301·NFR1.301 |
| 6·7 | US8.1(AC8.1.3·AC8.1.4·AC8.1.5) — BR302.1~302.4·303.1·304.1, NFR2.301~2.304·NFR5.302·NFR11.301 |
| 8 | NFR8.301·NFR9.301 — BR304.2 |
| 9 | BR305.1(뒤 단위 규칙 기록), 추적 의무 |

## Assumptions & Open Questions

- [assumption] 루프 19곳 모두를 옮긴다. 데이터 모드 거울을 기다리는 V3(u3 캐시 3곳, u6 view·catalogView 2곳)도 포함한다. 범위를 줄이고 싶으면 이 계획을 승인할 때 V3를 빼라고 하면 된다. 그러면 그 5곳은 지금 루프로 남는다.
- [assumption] U5 `CostSlots.tsx` 안의 같은 모양 훅은 FR8.1 목록 밖이라 이번에는 옮기지 않는다. 같이 옮기길 원하면 승인 때 말하면 된다. 같은 시험 규칙(단언 수 유지)으로 Step 6·7에 더한다.
