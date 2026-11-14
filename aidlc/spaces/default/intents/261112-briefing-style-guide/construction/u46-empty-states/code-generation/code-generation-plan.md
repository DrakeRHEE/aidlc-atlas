# 코드 생성 계획 — u46-empty-states

## Summary

- Builds: 나머지 빈 상태를 U28 `LazyEmptyState`로 옮긴다. 자리 id는 25행이고 그 가운데 24개가 새 id다. 부르는 코드 위치는 28곳, 화면에 그려지는 자리는 31곳이다. 자리 표는 12개에서 36개가 되고, ✓ 톤 자리 하나(조직 지정 "미분류 없음")가 더해진다. 새 설명 24쌍(ko·en)은 지연 청크 `empty-states`에 둔다. 제목은 지금 문구 키 그대로이고, 청크가 오기 전이나 실패했을 때는 오늘의 한 줄 문구가 보인다. (BR461.1~BR464.1, US12.1 AC12.1.1~AC12.1.4, C43)
- Touches:
  - `src/web/app-shell/empty-states/empty-state-places.ts`, `empty-state-messages.ts`(LC1·LC2)
  - u4 `graph/DecisionGraph.tsx`, `timeline/GanttTimeline.tsx`, `timeline/StageTimeline.tsx`, `outputs/StageOutputs.tsx`(LC3)
  - u8 `BottleneckTab.tsx`, `QualityTab.tsx`, `OrgComparisonTab.tsx`, `RuleSpreadTab.tsx`, `spread/index.tsx`, `heatmap/ActivityHeatmap.tsx`(LC4)
  - u5 `ShareBars.tsx`, `charts/CostShareDonut.tsx`, `charts/DailyCostLine.tsx`(LC5)
  - u6 `DocumentsPage.tsx`, `plugins-tabs/{InternalCatalogSection,AidlcCatalogTab,AidlcStatusTab,InternalStatusTable,VersionsTab}.tsx`(LC6)
  - u3 `OrgAssignmentsPage.tsx`, `ProjectDetailPage.tsx`(LC7), u1 `IntentList.tsx`, `ExplorerPage.tsx`(LC8)
  - `vitest.config.ts`: web include 한 줄(LC10). PATH_TARGETS는 57 그대로다.
  - 새 시험 폴더 `tests/u46-empty-states/web/`, e2e 명세 1(`tests/e2e/u46-empty-states/`)
- Tests: 새 화면 시험 약 38개(화면 단위 여섯 묶음 + 청크 늦춤·실패 1파일), e2e 1명세(~6). U28 시험 두 파일(자리·문구)은 기대값을 바꾼다. 단언 수는 늘 뿐 줄지 않는다. 기존 시험 약 17개 파일은 기대값만 바꾸고 단언 수를 유지한다(아래 표).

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

해당하는 층은 셋이다.

- 비즈니스 로직(순수 표): `empty-state-places.ts`(자리 id·✓ 목록·제목 규칙), `empty-state-messages.ts`(설명 문구)
- 화면: 부르는 곳 28곳(진입 15곳, 지연 청크 안 13곳)
- 환경·빌드 설정: `vitest.config.ts` include, 묶음 측정

데이터·저장소·API 층은 없다(서버를 바꾸지 않음). 러너는 기존 Vitest(server·web)와 Playwright다. 기준은 기능 설계(`rules.md` BR461.1~BR464.1, `functional-spec.md` 3절 자리 표·5절 시험 목록), NFR 설계 세 문서(`performance-design.md` 2·3절 측정과 구간 규칙, `security-design.md` 2절 e2e 도달 표·4절 S1~S8, `logical-components.md` LC1~LC10), 인프라 설계 `cicd-pipeline.md` 2절이다. 검토 지적은 `construction/{functional-design,nfr-requirements,nfr-design,infrastructure-design}/memory.md`에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(2,493개·97.16%와 같은지), `npm run test:e2e`(181개), `npm run build` 뒤 check-bundle(Node 26과 `npx -y node@22 scripts/check-bundle.mjs`) — 진입 측정 1. U38 뒤 Node 22 704,790B와 같은지 본다(CI 수정 커밋 `6bceabc` 위). `empty-states` 2,006B와 다른 지연 청크 다섯(decision-graph, plugin-spread, report-charts, cost-charts, governance-plugins)의 값도 적는다.
  - `functional-spec.md` 5절 목록의 파일마다 `grep -o 'expect(' <파일> | wc -l`로 단언 수를 센다.
  - 자리 표 25행의 file:line을 지금 코드로 다시 확인한다(조사 때 줄 번호라 어긋날 수 있음). 진입 15곳과 지연 청크 안 13곳의 구분도 확인한다.
  - 자리마다 화면에 나타나는 조건을 코드에서 확인해 `security-design.md` 2절 e2e 도달 표를 채운다. 확인할 것은 보고 기간 선택기의 입력 방식, 몫 막대가 그려지는 조건(`hasCost`), 기록이 거의 없는 데모 인텐트가 있는지, 거버넌스 자리의 조건, 조직 지정·프로젝트 상세·조직 탐색 자리의 조건이다. 닿지 않는 자리는 화면 시험만으로 확인한다고 적는다.
  - 러너 설정: `vitest.config.ts` web include에 `tests/u46-empty-states/web/**/*.test.tsx`를 더한다. include 목록이나 개수를 단언하는 기존 시험이 있으면 기대값만 바꾼다(단언 수 유지).
  - 단위 한정 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다.
- [x] Step 2. **자리 표 구현(LC1).**
  - `EMPTY_PLACE_IDS`에 새 자리 id 24개를 `functional-spec.md` 3절 표 순서로 더한다(36개). `space.intents`는 U28 자리를 그대로 쓴다.
  - `POSITIVE`에 `orgs.unassigned`를 더한다(셋: `people.unresolved`, `anomalies.none`, `orgs.unassigned`).
  - `OWN_TITLE`은 그대로다(새 자리는 모두 'fallback').
  - 머리 주석의 자리 수를 고친다.
- [x] Step 3. **문구 표 절반과 청크 측정(LC2).**
  - 새 설명 12쌍(자리 표 1~12행)을 `u1.shell.empty.<자리 id>.description`(ko·en)으로 더한다. 자리 채움(`{…}`)과 기록 글자는 쓰지 않는다.
  - `npm run build` 뒤 `npx -y node@22 scripts/check-bundle.mjs`로 `empty-states` 청크를 잰다(판정은 Node 22).
    - 2,800B 이하면 그대로 간다.
    - 2,801~2,950B면 그대로 가되, 요청자에게 물을 선택지 둘(한도 조정, 예: 6,144B / 설명 표를 두 번째 지연 청크로 나누기)을 준비한다.
    - 2,950B를 넘으면 나머지 12쌍은 한글 설명을 한 줄 30자 안, 영어 설명을 짧은 문장으로 쓴다. 필요하면 자리 id 문자열도 짧게 한다.
- [x] Step 4. **문구 표 나머지와 청크 측정 2.**
  - 나머지 12쌍(13~25행, `space.intents` 제외)을 더한다.
  - 다시 Node 22로 잰다. 4,096B 이하여야 한다. 넘으면 한도를 바꾸지 않고 문구를 줄인다(뜻은 그대로). 그래도 넘으면 멈추고 Step 3에서 준비한 선택지로 요청자에게 묻는다.
- [x] Step 5. **순수 표 시험(S1·S2).**
  - U28 `tests/u28-visual-polish/server/empty-state-places.test.ts`: 자리 36개 순서, ✓ 셋, 제목 규칙(새 24개는 fallback). 기대값을 바꾸고 단언 수는 늘 뿐 줄지 않는다.
  - U28 `tests/u28-visual-polish/server/empty-state-messages.test.ts`: 필요한 키 수 17 → 41, ko·en 쌍, 빈 값 없음, `{` 없음, 접두사 `u1.shell.empty.`, 등록 문구 묶음과 키가 겹치지 않음.
  - `npx vitest run --coverage tests/u28-visual-polish`로 `empty-state-places.ts`(소유 u28) ≥ 95%를 확인한다. 소유 목록은 바꾸지 않는다.
- [x] Step 6. **진입 화면 호출 구현(15곳)과 진입 측정 2.**
  - 대상: u4 간트·타임라인·산출물, u8 병목(두 표)·품질·조직 비교·규칙, u5 몫 막대(두 표), u6 문서, u3 조직 지정 둘·프로젝트 요약·팀 없음, u1 인텐트 목록·기록 없음.
  - 표의 `empty` 칸은 `empty={<LazyEmptyState place=… fallback={t(지금 키)} testId=… />}`로 바꾼다. 구역 전체를 바꾸던 `Box`는 `LazyEmptyState`로 바꾸고, 감싸던 `Container`는 그대로 둔다.
  - 기존 test id는 감싸개에 그대로 둔다. 없던 자리는 자리 표의 새 id를 쓴다. 여러 표 자리는 `<표 id>-empty`다(예: `u8-bottleneck-stage-empty`, `u8-bottleneck-org-empty`, `u5-share-model-empty`, `u5-share-agent-empty`).
  - 조직 탐색 "기록 없음"의 `Box variant="h2"`는 없어진다(페이지 h1은 U38 그대로).
  - `npm run build` 뒤 Node 26·22로 진입을 잰다(측정 2, 판정 Node 22). +900B 이하면 진행한다. 넘으면 같은 모양의 호출을 그 화면 단위 안의 작은 감싸개 하나로 모은다(예: 보고 탭 넷의 `ReportEmpty({ place, key })`). 그 뒤 +1,500B 이하면 이유를 적고 진행한다. 넘으면 멈추고 묻는다.
- [x] Step 7. **지연 청크 안 호출 구현(13곳).**
  - 대상: u4 그래프(decision-graph), u8 확산(plugin-spread)·히트맵(report-charts), u5 도넛(두 도넛)·일별(cost-charts), u6 거버넌스 다섯 파일 8곳(governance-plugins: 카탈로그, AI-DLC 폴더 없음·카드 없음, 도입, 상태 프로젝트 둘, 사내 상태, 버전).
  - 차트의 `empty` 칸(도넛·일별)은 부품을 넘긴다. 도넛 test id는 `<도넛 id>-empty`다.
  - 링크 둘(AI-DLC 폴더 없음의 설정 링크, 사내 상태의 "카탈로그로" `u6-status-to-catalog`)은 행동으로 옮기지 않고 빈 상태 바로 아래에 지금 그대로 둔다.
  - 청크끼리 정적으로 가져오지 않는다. 화면 코드는 진입의 `LazyEmptyState`만 가져온다(새 ESLint 경계 없음).
- [x] Step 8. **화면 시험(S3~S6)과 기존 시험 기대값.**
  - 새 `tests/u46-empty-states/web/` 파일들. 각 자리마다 그 test id 안에 `empty-state`(청크 뒤) 또는 `empty-state-fallback`(청크 전)이 있고, 제목이 지금 문구인지 본다.
    - `intent-detail.test.tsx`(~5): 그래프, 간트, 타임라인, 산출물
    - `reports.test.tsx`(~7): 병목 두 표(`<표 id>-empty` 구분), 품질, 조직 비교, 규칙, 확산, 히트맵
    - `cost.test.tsx`(~5): 몫 막대 둘, 도넛 둘, 일별
    - `governance.test.tsx`(~8): 문서(두 키), 카탈로그, 폴더 없음·카드 없음, 도입, 상태 프로젝트 둘, 사내 상태, 버전. 링크 둘은 role link·href·빈 상태 밖(S5)
    - `orgs-project.test.tsx`(~5): 미분류 없음 ✓(장식 aria-hidden + 화면 읽기 "좋은 상태"), 지정 없음, 프로젝트 요약(`space.intents`), 팀 없음
    - `explorer.test.tsx`(~4): 인텐트 목록 두 키, 기록 없음, h1 하나·h2 없음(S6)
    - `lazy-states.test.tsx`(~4, S4): 늦춘 청크 → fallback 먼저 → kit, 실패 청크 → fallback 남음·다른 자리 그대로·콘솔 인자 셋(`u28-empty-state-failed`, 자리 id, 오류 이름), 인텐트 목록 "쪽 범위 밖"(`u3-intent-beyond`) 그대로(AC12.1.4). 청크 가짜는 U28 시험의 방식을 따른다.
  - 바뀌는 기존 시험(`functional-spec.md` 5절 목록)은 기대값만 고친다. 단언 수는 유지하고, 바뀐 이유를 코드 요약에 적는다.
  - U37 정적 스타일 시험이 0건인지 본다(S8, 새 색·간격 값 없음).
- [x] Step 9. **e2e(S7).**
  - 새 `tests/e2e/u46-empty-states/empty-states.spec.ts`(Chromium channel, 샘플 모드, ~6). Step 1에서 채운 도달 표의 자리를 본다.
    - 닿는 방법은 데모 데이터나 `page.route` 가짜 응답이다(보고 탭, 비용 도넛·일별, 필요하면 인텐트 상세·거버넌스).
    - 자리마다 그 test id 안의 `empty-state`와 `empty-state-title`이 보일 때까지 기다린 뒤 axe를 돌린다(라이트·다크, 등급과 상관없이 0건). `empty-state-fallback`만 보이는 동안에는 돌리지 않는다.
    - `watchProblems`, `ensureNavigationOpen`, 다크는 `settings.ts`로 바꾼다.
    - 링크 둘의 role link·href, 조직 탐색 기록 없음의 h1 하나를 본다.
  - 바뀌는 기존 e2e(`u11-intent-detail/detail-tabs`, `u21-polish-spread/spread-polish`, `u13-cost-report-charts/charts`, `u6-governance/governance`)는 기대값만 고친다.
- [x] Step 10. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌린다. `empty-state-places.ts` ≥ 95%(u28 한정 실행)를 본다.
  - `npm run lint`(경계 메시지 47개 그대로), `npm run typecheck`(`EmptyPlaceId`에 새 id 24개)를 돌리고, `npm run verify`를 끝까지 돌린다.
  - 진입 측정 3(다 넣은 뒤)은 Node 26·22로 잰다. 판정은 Node 22다. 진입 ≤ 709,610B, 증가 ≤ +900B(구간 규칙은 Step 6), `empty-states` ≤ 4,096B, 다른 지연 청크 한도 안, 정적 도달 없음.
- [x] Step 11. **문서·추적.**
  - `code-summary.md`에 다음을 적는다.
    - 결정과 편차
    - 진입 측정 세 지점(Node 26·22), 청크 측정 두 번(절반·다 넣은 뒤), 다른 지연 청크 전/후
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 자리별 확인 표(화면 시험·e2e axe 여부, e2e로 닿지 않은 자리의 이유)
    - 옮기지 않은 넷과 이유(검색 상자, 저장소 주소, 폴더마다 한 줄, 쪽 범위 밖)
    - 목록 밖 약 35곳은 `functional-spec.md` 부록에 있고 인텐트 끝에 deferred-backlog로 옮긴다
  - `source-manifest.json`과 `traceability.json`(AC12.1.x·BR46x·NFRx.46y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다. U38 CI 시간(실행 43398203269)은 U46 기록 커밋에서 deferred-backlog CI 시간 행에 더한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

대상은 `functional-spec.md` 5절 목록의 파일 전부다.

| 묶음 | 파일 |
|---|---|
| 인텐트 상세 | `tests/u4-decisions-time/web/{graph,outputs}.test.tsx`, `tests/u11-intent-detail/web/{graph-zoom,gantt}.test.tsx` |
| 보고 | `tests/u21-polish-spread/web/spread-tab.test.tsx`, `tests/u13-cost-report-charts/web/report-charts.test.tsx` |
| 거버넌스 | `tests/u6-governance/web/{versions-documents,internal-status}.test.tsx`, `tests/u16-plugin-adoption/web/plugins-tabs.test.tsx` |
| 조직 탐색·프로젝트 | `tests/u1-walking-skeleton/web/{intent-list,app-shell}.test.tsx`, `tests/u3-hierarchy-people/web/details.test.tsx` |
| U28 표 | `tests/u28-visual-polish/server/{empty-state-places,empty-state-messages}.test.ts`(단언 수는 늘 수 있음) |
| e2e | `u11-intent-detail/detail-tabs`, `u21-polish-spread/spread-polish`, `u13-cost-report-charts/charts`, `u6-governance/governance` |

표 밖에서 바뀌는 시험이 나오면 먼저 세고 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | NFR8.461, NFR12.461, 기준선, NFR3.461(도달 표) |
| 2 | US12.1(AC12.1.1·AC12.1.2) — BR461.1, BR462.1·462.2, NFR3.462 |
| 3·4 | US12.1(AC12.1.1·AC12.1.3) — BR463.1, NFR4.461, NFR8.463, NFR2.461 |
| 5 | BR462.1·462.2, BR463.1, NFR4.461, NFR9.461 |
| 6 | US12.1(AC12.1.1) — BR461.1·461.2, BR463.2, NFR5.461, NFR8.461·8.462, NFR3.463 |
| 7 | BR461.1, BR463.2, NFR8.464, NFR11.461, NFR3.464 |
| 8 | AC12.1.1·AC12.1.3·AC12.1.4 — BR461.2, NFR1.461, NFR6.461, NFR3.462~3.464, NFR2.462, NFR9.462 |
| 9 | NFR3.461, NFR2.463 |
| 10·11 | NFR8.461~8.464, NFR9.461, NFR12.461, BR464.1, 추적 의무 |

## Assumptions & Open Questions

- [assumption] 진입 증가는 어림 약 600~900B로 목표 +900B 근처다. 넘으면 Step 6의 구간 규칙을 따른다.
- [assumption] `empty-states` 청크는 다 넣은 뒤 약 3,700~4,000B로 한도 4,096B에 아주 가깝다. 그래서 절반에서 한 번 잰다(Step 3).
- [assumption] 몫 막대 둘은 `hasCost`일 때만 그려져 e2e로 닿지 않을 수 있다. 닿지 않으면 화면 시험만으로 확인하고 이유를 적는다.
- [assumption] 조직 탐색 "기록 없음"의 h2가 없어져도 페이지 h1(U38)이 있어 제목 순서가 깨지지 않는다. S6와 axe로 확인한다.
