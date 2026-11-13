# 코드 생성 계획 — u32-anomalies

## Summary

- Builds: 서버 규칙으로 특이점 여덟 종류를 찾는 순수 판정, 스페이스 deferred-backlog의 "결정 필요" 행 읽기, `GET /api/v1/anomalies`(조직·스페이스·인텐트), 화면 자리 셋을 만든다. 화면 자리는 팀 상세 목록, 요약 탭 목록, 대시보드 개수다. (BR321~BR329, US1.1~US1.5, FR1.1~FR1.6, FR7.4, C48·C59·C60)
- Touches:
  - 새 서버 폴더 `src/server/u11-briefing/anomalies/`(`detect.ts`, `scope.ts`, `service.ts`, `routes.ts`)와 `src/server/u11-briefing/index.ts`
  - record-reader: 새 `deferred-backlog.ts`, `extras.ts`·`types.ts`·스페이스 읽기 호출
  - U7 `featured.ts`(`loadAnomalyAsOf`), `src/server/main.ts`
  - 새 계약 `src/shared/contracts/anomalies.ts`
  - 새 웹 폴더 `src/web/u11-briefing/`
  - 웹 u3 `slots.tsx`·`SpaceDetailPage.tsx`·`Dashboard.tsx`, 웹 u4 `SummaryTab.tsx`
  - 데모 두 파일
  - `vite.config.ts`, `scripts/check-bundle.mjs`(+`.d.mts`), `vitest.config.ts`, `eslint.config.js`
  - 새 시험 폴더 `tests/u32-anomalies/`, e2e 명세 1
- Tests: 새 단위·통합 약 90개(판정 ~40, 범위·읽기 상태 ~10, 읽기·해석 ~12, 서비스·경로·로그 ~16, 화면 ~14, 경계·묶음 ~5), perf 1파일(~5), e2e 1명세(~6). 기존 시험은 기대값만 바꾸고 단언 수를 유지한다(아래 표).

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

- 데이터 모델: C48 계약 타입, `SpaceRecord.decisionRows`
- 데이터 접근: deferred-backlog 읽기·해석, 고정 시각 읽기, 데모 파일
- 비즈니스 로직: 순수 판정, 범위·읽기 상태
- API: 서비스, 경로, main 연결
- 화면: 자리 셋, 부품

러너는 기존 Vitest(server·web·perf)와 Playwright다. 기준은 기능 설계(`rules.md` BR321~BR329), NFR 설계 여섯 문서(검토 뒤 고친 판, `logical-components.md` 4절의 "다른 점" 셋), 인프라 설계 `cicd-pipeline.md` 3절이다. 검토 지적은 `construction/{nfr-requirements,nfr-design,infrastructure-design}/memory.md`에 있다. `ci.yml` 제한은 이미 `9514f8e`로 따로 바뀌었으니 이 계획에서는 손대지 않는다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(시험 수 2,302·줄 커버리지 97.05%와 같은지 확인)
  - `npm run test:e2e`(165개)
  - `npm run build` 뒤 `node scripts/check-bundle.mjs`와 `npx -y node@22 scripts/check-bundle.mjs`. 진입 "전" 숫자이고, U37 뒤 701,283B(Node 26)·701,788B(Node 22)와 같은지 확인한다.
  - 아래 기준선 표의 `expect(` 수를 `grep -o 'expect(' <파일> | wc -l`로 다시 센다. 표는 계획 때 줄 수로 센 어림이다.
  - 데모 파일 영향 확인: `orders` 워크스페이스의 스페이스 문서 수·파일 수·읽기 문제 수를 단언하는 기존 시험을 찾는다(`grep -rn "demo-platform/orders" tests`로 대상을 고른 뒤 각 파일의 숫자 단언을 읽음). 바뀔 것이 있으면 표에 더한다.

  러너 설정은 이렇다.
  - `vitest.config.ts` server include에 `tests/u32-anomalies/server/**/*.test.ts`를, web include에 `tests/u32-anomalies/web/**/*.test.tsx`를 더한다.
  - perf include에 `tests/u32-anomalies/server/perf/**/*.test.ts`를 더하고, server exclude에도 같은 경로를 더한다(인프라 검토).
  - PATH_TARGETS에 `['src/server/u11-briefing/anomalies/detect.ts', ['u32-anomalies']]`와 `['src/server/record-reader/deferred-backlog.ts', ['u32-anomalies']]`를 더한다(53 → 55). `tests/u10-visual-kit/server/vitest-config.test.ts`의 `toHaveLength(53)`을 55로 바꾸고 단언 수는 유지한다.
  - 단위 한정 명령(`unit-test-instructions.md`)이 빈 폴더에서 "no test files"로 끝나는지 확인한다.
- [x] Step 2. **데이터 모델 구현.**
  - 새 `src/shared/contracts/anomalies.ts`: `AnomalyKind`(여덟), `AnomalySeverity`(`high`·`medium`·`low`), `AnomalyTargetKind`(C48 그대로 `space`·`intent`·`stage`·`person`), `AnomalyTarget`, `AnomalyEvidence`(unit 열거 값), `AnomalyOrigin`, `Anomaly`, `AnomalyScopeRef`, `AnomalyCounts`, `AnomalyList`(`items`·`total`·`counts?`·`readState`·`scope`).
  - `ANOMALY_REQUIRED_FIELDS`(목록 `scope·items·total·readState`, 항목 `anomalyId·kind·severity·target·evidence·detailPath·stale`)와 `ANSWER_ITEMS_LIMIT = 500`을 둔다. `index.ts`에서 다시 내보낸다. 기존 `*_REQUIRED_FIELDS`는 건드리지 않는다.
  - `src/server/record-reader/types.ts`: `DecisionRow { rowKey, title, location }`, `SpaceRecord.decisionRows?: readonly DecisionRow[]`(C60).
- [x] Step 3. **데이터 모델 시험.** `tests/u32-anomalies/server/contract.test.ts`(~5)
  - 필수 필드 상수의 값
  - 표본 답이 모든 필수 필드를 가짐
  - `items.length ≤ total`
  - 심각도·종류 열거 값
  - 다시 내보내기
- [x] Step 4. **데이터 접근 구현.**
  - 새 `src/server/record-reader/deferred-backlog.ts`(순수, 가져오기 없음): `DECISION_ROWS_MAX_BYTES = 65_536`, `parseDecisionRows(text, sourceId, rel)`.
    - 표 줄(`|`로 시작)만 본다. 머리 줄과 구분 줄(`---`)은 건너뛴다.
    - 첫 칸만 읽는다. 강조(`**`·`__`·백틱)를 지운 뒤 "결정 필요"로 시작하는 행만 남긴다.
    - 제목은 제어 문자를 지우고, 공백을 하나로 줄이고, 120자로 자른다.
    - `rowKey`는 `sourceId:rel#title`이고, 같은 제목이 두 번째로 나오면 `~2`, 세 번째면 `~3`을 붙인다(BR329.1). `location`은 `rel#줄`이다.
    - 메모 칸은 값으로 만들지 않는다(SC-2).
  - `extras.ts`에 `readSpaceDecisionRows(ctx, space)`를 둔다.
    - 경로는 `aidlc/spaces/<space>/knowledge/aidlc-shared/deferred-backlog.md`다.
    - 읽는 순서는 `ctx.fs.openInside` → `stat` → 크기 65,536B 초과면 `too-large` → min(size, limit+1)B 읽기 → 길게 읽히면 `too-large` → 엄격 UTF-8 해독이다. 해독이 실패하면 `unreadable-file`이다.
    - 없으면 빈 목록이고, 루트 밖은 `unsafe-path`다. 결과는 `cachedFile`로 둔다(SC-1).
    - 스페이스 읽기에서 `readSpaceRules`를 부르는 곳 옆에 한 줄로 부르고, 빈 목록이 아니면 `decisionRows`를 싣는다.
  - `src/server/u7-demo/featured.ts`에 `loadAnomalyAsOf(appRoot, logger)`를 둔다. `loadReportPeriod`와 같은 방식이다. `anomalyAsOf`가 UTC ISO 8601이고 2000~2100년 안의 실제 시각이면 그 문자열이고, 아니면 null이다. 키가 있는데 잘못됐으면 `demo-guide-unreadable { reason: 'invalid-anomaly-as-of' }`를 남긴다. `index.ts`에서 다시 내보낸다.
  - 데모(BR328.1):
    - `demo/demo-guide.json`에 `"anomalyAsOf": "2026-11-04T00:00:00Z"`를 더한다.
    - 새 `demo/workspaces/orders/aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`를 만든다. 표에 `**결정 필요** — 내보내기 파일 보관 기간` 행(메모 칸에 지어낸 글자), 보통 행 하나, 표 밖 메모를 둔다. 실명·이메일은 없다.
- [x] Step 5. **데이터 접근 시험.**
  - `tests/u32-anomalies/server/deferred-backlog-parse.test.ts`(~6): S4. 첫 칸·"결정 필요"만, 강조·제어 문자, 120자, 같은 제목 `~2`·`~3`, 메모 칸 글자 0건, 표가 없는 글.
  - `tests/u32-anomalies/server/deferred-backlog-read.test.ts`(~5): S1~S3. 65,536B와 65,537B, stat 뒤 커짐, 루트 밖 링크, 없는 파일은 문제 아님, 해독 실패.
  - `tests/u32-anomalies/server/demo-records.test.ts`(~3): 데모 스냅샷의 `orders` 스페이스에 결정 필요 행이 하나(AC1.4.2), `demo:self`에 둘(AC1.4.3, U26 R-11·U23 절감 근거). `loadAnomalyAsOf`의 정상·없음·잘못된 값·범위 밖(R6)도 본다.
  - 바뀐 기존 시험은 기대값만 고친다(Step 1 확인 결과).
- [x] Step 6. **비즈니스 로직 구현.**
  - 새 `src/server/u11-briefing/anomalies/detect.ts`(순수, 시계·fs·net 없음):
    - 입력 타입(`AnomalyInput`·`IntentFacts`·`RunFacts`·`FindingFacts`·`SpaceFacts`, entities.md)과 `ANOMALY_RULES` 상수 표(Q2 A 임계값)
    - 종류별 함수 여덟(BR321.1~321.9)과 겹침 규칙(BR324.1)
    - 좁은 타입 `DetectedTarget`(space·intent·stage만, SC-4)
    - id = SHA-256(`kind|target.kind|target.key|originKey`)의 앞 16자(`node:crypto`, BR323.2)
    - 정렬: 심각도 → 종류 → 키 → id(BR323.3)
    - 유일성 검사(`AnomalyIdCollisionError`, 메시지는 종류 이름만)
    - `detailPath`: 경로 조각마다 `encodeURIComponent`(BR327.2)
  - 새 `src/server/u11-briefing/anomalies/scope.ts`(순수):
    - 범위 색인 `bySpace`·`byIntent`(performance-design.md 3절)
    - `filterScope`(BR322.2), `readStateOf(scope, sources, issues)`(BR322.3)
    - `countsOf`
    - `ANSWER_ITEMS_LIMIT` 자르기(`total`·`counts`는 자르기 전 값)
- [x] Step 7. **비즈니스 로직 시험.**
  - `tests/u32-anomalies/server/detect-kinds.test.ts`(~24): 종류 여덟 × (맞음, 바로 아래, 경계 ≥)(AC1.1.1·AC1.1.2).
    - 비용: `hasUnpriced`·`cents null` 제외, 비용 있는 인텐트 3개 미만이면 판정 안 함, 중앙값 0이면 건너뜀
    - 추적: `none`·`not-yet` 제외
    - 결정 대기: "승인 대기가 아닌 열린 실행은 결정 대기가 아님"
    - 지적: 최신 처리가 이긴다
  - `tests/u32-anomalies/server/detect-rules.test.ts`(~10):
    - 겹침 (a)(b)(c)(AC1.4.5)
    - 완료 인텐트 제외(BR322.1)
    - asOf 뒤 기록은 0으로 자름
    - 결정성(두 번 계산이 바이트 같음, AC1.5.1)
    - id 모양·유일성 오류(R5)
    - 정렬
    - 사람 대상 없음(S6 일부)
    - 근거 필드(AC1.1.3)
  - `tests/u32-anomalies/server/scope.test.ts`(~10):
    - 조직 = 스페이스 합(AC1.2.1), 인텐트 ⊂ 스페이스(AC1.2.2)
    - BR322.3 결정표 줄마다(R1, AC1.2.3)
    - 500줄 자르기와 `total`·`counts`
  - 단위 한정 커버리지로 `detect.ts`·`deferred-backlog.ts` 95% 이상을 확인한다(AC1.5.3).
- [x] Step 8. **API 구현.**
  - 새 `src/server/u11-briefing/anomalies/service.ts`: `AnomalyService`.
    - 받는 것: 문 구조 타입(U3 `listIntents`, U4 `view()`, U5 `intentCosts`, U9 `list()`), store, `sampleAsOf: Promise<string | null>`, `AnomaliesLogger { debug, warn }`
    - 시도 본문은 reliability-design.md 3절 그대로다. `lookupKey`, 목록 키 `snapshotId|mappingVersion|dataMode|asOf`, 넣기 조건(현재 스냅샷일 때만)을 따른다.
    - 로그 넷(observability-design.md), 시험용 `clearMemo()`·`builds`·`memoSnapshotId`
    - 409는 `AnomaliesRetryError`, 404는 `AnomaliesNotFoundError`다.
  - 새 `routes.ts`: `GET /api/v1/anomalies`.
    - 닫힌 질의(`spaceKey`·`intentKey`, 둘 다 400, 빈 값·긴 값 400, 필드 이름 고정, SC-3)
    - 모든 답에 `cache-control: no-store`(SC-6)
    - `{ data, meta }` 봉투
  - 새 `src/server/u11-briefing/index.ts`가 둘을 내보낸다.
  - `main.ts`: U10 다음에 `AnomalyService`를 만들고(`sampleAsOf: loadAnomalyAsOf(appRoot, logger)`, 기다리지 않음) 경로를 U10 다음에 등록한다.
- [x] Step 9. **API 시험.**
  - `tests/u32-anomalies/server/routes.test.ts`(~7): S5(모르는 이름, 둘 다, 빈 값, 긴 값, `__proto__`·`constructor`·`toString` → 404), S8(200·400·404·409 no-store), R3(409·5회), R4(404·문 호출 0).
  - `tests/u32-anomalies/server/service.test.ts`(~6):
    - 같은 스냅샷 두 번째 요청은 계산 안 함
    - mappingVersion이 바뀌면 다시 계산
    - 동시 요청 둘의 답이 바이트 같음(NFR1.327)
    - 계산 중 스냅샷이 바뀌면 지난 목록이 남지 않음
    - 실제/샘플 asOf와 폴백
    - 재료가 문뿐(AC1.1.5: 서비스 파일의 가져오기 목록 정적 확인)
  - `tests/u32-anomalies/server/logs.test.ts`(~3): O1~O3과 S7·O5(로그 인자의 문자열이 고정 이벤트 이름과 readState 값뿐, 데모 행 제목·라벨·키 표본 0건).
  - `tests/u32-anomalies/server/demo-api.test.ts`(~3): 데모 세계를 `createApp`으로 띄운다.
    - 고정 데모 워크스페이스의 특이점 수
    - "결정 필요" 행의 제목과 위치만 있고 메모 칸 글자 0건(AC1.4.2)
    - 승인 게이트 단계가 결정 대기(AC1.4.1)
    - 사람 매핑표 이름·이메일 0건(S6)
- [x] Step 10. **화면 구현.**
  - **진입 흉내 먼저**(performance-design.md 6절):
    1. 새 `src/web/u11-briefing/{register.ts,boundary.tsx,messages.ts}`를 둔다. 자리 셋, LazyPlace 감싸개 셋, 진입 문구 `u11.anomalies.loading`·`failed`·`retry` ko·en, 빈 부품 `AnomalySlot`·`AnomalyCount`가 든다.
    2. `slots.tsx` `SLOT_OWNERS`에 `space-detail.briefing`·`intent-summary.briefing`·`dashboard.lead-anomalies`(→ `u11-briefing`)를 더한다.
    3. `SpaceDetailPage.tsx`(머리 아래, 인텐트 표 위), `SummaryTab.tsx`(맨 위), `Dashboard.tsx`(`dashboard.lead` 아래)에 `NumberSlot`을 한 줄씩 넣는다.
    4. vite 그룹 `anomalies`(Step 12 내용 중 그룹만 먼저)를 더한다.
    5. `npm run build` + check-bundle(Node 26·22)로 진입 증가를 잰다. 600B를 넘으면 줄이는 순서 1→2를 적용하고, 그래도 넘으면 멈추고 묻는다.
  - 부품(청크 `anomalies`):
    - `AnomalySlot`·`AnomalyList`(5줄 + "모두 보기(n)" `aria-expanded`, 잘림 안내 `u11.anomalies.truncated`)
    - `AnomalyRow`(심각도 배지 글자 + 의미 색, 종류, 대상 라벨, 근거 숫자 `atlas-number`, 상세 링크. 결정 버튼 없음, AC1.4.6)
    - `AnomalyCount`("특이점 n건 · 높음 k", 일부·읽지 못함·실패)
    - `EnableLink`(`/settings#briefing`)
    - 0건은 U28 `LazyEmptyState` 긍정 톤(AC1.1.6·AC1.3.3)
  - `part-messages.ts`(U24 `PART_MESSAGES`·`usePartT` 방식, 접두사 `u11.anomalies.`)
  - `use-anomalies.ts`: `useResource('anomalies:' + 범위 키, load, { failureLog: 'u11-anomalies-failed' })`
  - 새 `app-path.ts`: `isAppPath`(SC-8)
  - 모르는 심각도·종류는 중립 배지와 원래 글자로 그린다. 직접 CSS는 없다(U37 정적 시험).
- [x] Step 11. **화면 시험.**
  - `tests/u32-anomalies/web/anomaly-slot.test.tsx`(~8):
    - 불러오는 중, 1건 이상(5줄·모두 보기·접기·포커스), 0건 + 켜는 링크(AC1.3.1·AC1.3.3)
    - 일부(읽기 문제 링크), 읽지 못함, 요청 실패 + 다시 시도(R7, 셸 Flashbar 0)
    - 잘림 안내, 결정 버튼 없음(AC1.4.6), 모르는 열거 값은 중립
  - `tests/u32-anomalies/web/anomaly-count.test.tsx`(~4):
    - 개수·높음, 0건과 읽지 못함이 다름(AC1.2.3)
    - 실패해도 대시보드의 다른 자리가 그대로(R8)
    - 콘솔 인자 두 개(O4)
  - `tests/u32-anomalies/web/app-path.test.tsx`(~2): S10 표본 전부(web include가 `.test.tsx`만 받음).
  - `tests/u32-anomalies/web/messages.test.tsx`(~2): ko·en 쌍, 접두사.
  - 바뀐 기존 시험(자리가 생겨 배치가 바뀌는 화면 시험)은 기대값만 고친다.
- [x] Step 12. **환경·빌드 설정과 그 시험.**
  - `vite.config.ts`: `isAnomaliesModule(id)`로 청크 파일 목록을 정한다(Step 10에서 먼저 넣은 그룹을 마무리).
  - `scripts/check-bundle.mjs`(+`.d.mts`): `ANOMALIES_CHUNK = 'anomalies'`, `ANOMALIES_LIMIT_BYTES = 16_384`를 `CHART_CHUNKS`에 넣는다. 기존 청크 시험의 가짜 빌드 세계에 `anomalies` 청크를 더한다(기준선 표).
  - `eslint.config.js`: 메시지 여섯(security-design.md 2절: `u11Whole`·`u11ServerWhole`·`u11WebWhole`·`u11ScreenBoundary`·`u11ReadOnlyMessage`·`u11PureMessage`)과 블록 셋(서버 u11, `detect.ts`, 웹 u11)을 더한다. 공용 서버·웹 패턴에도 넣는다.
  - `tests/u32-anomalies/server/lint-boundaries.test.ts`(~6): S9. 금지 가져오기 여섯이 각 메시지로 실패하고, `detect.ts`에서 `Date.now()`를 쓰면 실패한다(AC1.5.2).
  - `tests/u32-anomalies/server/check-bundle-anomalies.test.ts`(~3): 등록, dynamicImports로만, 한도.
- [x] Step 13. **perf와 e2e.**
  - `tests/u32-anomalies/fixtures/anomaly-world.ts`와 `tests/u32-anomalies/server/perf/anomalies.perf.test.ts`(~5)는 performance-design.md 5절 그대로다.
    - 세계가 판정을 지나는지: 종류 여덟 각각 0이 아니고, `counts` 합 > 500
    - 조직·스페이스·인텐트 cold 1,000ms·warm 300ms
    - 판정 100ms, 1,000 대비 2,000 비 2.5 이하
    - 조직 답 `items` 500·1 MB 이하, `builds` 수(CI ×2)
  - `npx vitest list --project server`에 새 perf 경로가 없고 `--project perf`에는 있는지 확인한다(인프라 검토).
  - e2e `tests/e2e/u32-anomalies/anomalies.spec.ts`(~6, `test.use({ channel: 'chromium' })`, 샘플 모드):
    - 팀 상세(`orders`) 목록에 결정 대기 행(AC1.4.2)과 승인 게이트가 보인다(AC1.4.1).
    - 링크를 누르면 상세 화면으로 간다(AC1.1.4, 키보드 Enter 포함).
    - 요약 탭 목록과 켜는 링크(AC1.3.1)
    - 대시보드 개수
    - ko·en 전환
    - axe 0건(라이트·다크), `watchProblems`, `ensureNavigationOpen`
- [x] Step 14. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌려 두 경로의 커버리지 95% 이상을 확인한다.
  - `npm run lint`로 경계 메시지가 47개인지 본다. 블록 안의 `message:` 개수를 코드 요약 표로 센다.
  - `npm run verify`를 끝까지 돌린다.
  - "후" 숫자는 `npm run build` 뒤 check-bundle(Node 26·22)이다. 판정은 다음과 같다.
    - Node 22 진입 증가 ≤ 600B면 목표 안이다.
    - 넘으면 코드 요약에 적는다.
    - 709,610B를 넘으면 한도를 올리지 않고 멈춰 요청자에게 묻는다.
- [x] Step 15. **문서·추적.**
  - `code-summary.md`에 다음을 적는다.
    - 결정과 편차(NFR 설계 "다른 점" 셋 포함)
    - 측정: 진입 전·흉내·후(로컬·Node 22), `anomalies` 청크 바이트, perf 중앙값
    - 경로 커버리지 실측
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 데모 파일 영향 확인 결과
    - perf 파일 수 6 → 7, 경계 메시지 41 → 47, PATH_TARGETS 53 → 55
    - 범위 밖: AC1.3.2는 U33, `stale`은 U31, `/settings#briefing` 대상은 U35
  - `source-manifest.json`과 `traceability.json`(AC1.x·BR32x·NFRx.32y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 4절대로 한다. 첫 푸시 뒤 `gh run view --log`로 verify 구간별 시간을 나눠 deferred-backlog 표에 올린다(인프라 설계 2절).

## 기준선 단언 수 (계획 때 줄 수로 센 어림 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 다시 셈)

| 시험 파일 | 바뀔 까닭 | `expect(` 줄 |
|---|---|---|
| tests/u10-visual-kit/server/vitest-config.test.ts | PATH_TARGETS 53 → 55 | 84 |
| tests/u13-cost-report-charts/server/check-bundle-charts.test.ts | 가짜 빌드 세계에 `anomalies` 청크 | 17 |
| tests/u19-explorer-master-detail/server/check-bundle-panel.test.ts | 같은 까닭(세계가 CHART_CHUNKS 전부를 담는다면) | 9 |
| tests/u24-value-dashboard/web/check-bundle-value.test.ts | 같은 까닭 | 7 |
| tests/u25-report-chips/server/check-bundle-chip.test.ts | 같은 까닭 | 14 |
| tests/u28-visual-polish/server/check-bundle-empty.test.ts | 같은 까닭 | 16 |
| tests/u37-style-foundation/server/check-bundle-graph.test.ts | 같은 까닭 | 15 |

화면 배치 시험(대시보드·팀 상세·요약 탭의 자리 순서, U24·U28 e2e 등)과 데모 수치 시험은 Step 1에서 찾아 이 표에 더한다. 바뀌지 않으면 그대로 둔다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | NFR9.321, NFR5.321, 기준선 |
| 2·3 | US1.1(AC1.1.3) — C48, NFR5.321 |
| 4·5 | US1.4(AC1.4.2~AC1.4.4) — BR325.1·325.2·328.1·329.1, NFR2.321·2.323·2.327, NFR6.322·6.326 |
| 6·7 | US1.1(AC1.1.1~AC1.1.3), US1.2(AC1.2.1~AC1.2.3), US1.4(AC1.4.1·AC1.4.5), US1.5(AC1.5.1·AC1.5.3) — BR321.1~321.9·322.1~322.3·323.1~323.3·324.1·329.1, NFR1.322, NFR9.321·9.322, NFR6.321·6.325 |
| 8·9 | US1.1(AC1.1.3·AC1.1.5), US1.4(AC1.4.1·AC1.4.2) — BR327.1·327.2, NFR1.326·1.327, NFR2.322·2.324·2.325·2.328·2.329, NFR6.323 |
| 10·11 | US1.1(AC1.1.4·AC1.1.6), US1.2(AC1.2.3), US1.3(AC1.3.1·AC1.3.3), US1.4(AC1.4.6) — BR326.1~326.3, NFR3.321, NFR4.321, NFR6.324, NFR2.330, NFR8.321 |
| 12 | US1.5(AC1.5.2) — NFR2.326, NFR8.322, NFR11.321 |
| 13 | NFR1.321·1.323·1.324·1.325, NFR3.321, AC1.1.4 |
| 14·15 | NFR8.321, NFR12.321, 추적 의무 |

## Assumptions & Open Questions

- [assumption] AC1.3.2(꺼짐일 때 가짜 클라이언트 호출 0)는 U33이 확인한다. 이 단위에는 클라이언트가 없다(FD 가정, 단위 검토 R-02).
- [assumption] 데모 deferred-backlog 파일은 U6 문서 목록(documentkb `index.json`만 읽음)에 세어지지 않을 것으로 본다. Step 1에서 확인하고, 세어지면 기대값을 이유와 함께 고친다.
- [assumption] 진입 증가가 600B를 넘을 가능성은 낮다고 본다(여유 7,822B). 넘으면 줄이는 순서를 적용하고, 그래도 넘으면 잰 숫자를 가지고 묻는다.
- [assumption] 켜는 링크 `/settings#briefing`의 대상 화면은 U35가 만든다. 그 전에는 설정 화면 맨 위로 간다.
