# 코드 생성 계획 — u37-style-foundation

## Summary

- Builds: 간격·글자 토큰(`tokens.css`·`tokens.ts`)과 규격 판정 함수·정적 스타일 시험을 만든다. 색 값을 두 파일로 모은다(11개 파일 60곳). 사람 레인 새 8색, 모델 4번, 중립 데이터 색을 다시 고른다. 장식 움직임과 이모지 열한 곳(⚠·⚙·▶·⏸ → Cloudscape 아이콘)을 없앤다. 사람·비용 화면의 컨테이너 간격을 20px로 맞추고, 의사결정 그래프를 지연 청크 `decision-graph`로 뺀다. (BR371~BR376, US5.1~US5.4)
- Touches: `src/web/app-shell/visual/`(새 `tokens.css`·`tokens.ts`·`style-rules.ts`, `semantic-colors.css`·`theme-values.ts`·`colors.ts`·`visual-kit.css`·`AdoptionBadge.tsx`), CSS 8파일, 색·인라인 값이 있는 TSX·TS 약 20파일, u4 graph(새 `LazyDecisionGraph.tsx`·`graph.css`, `register.ts`, `GraphParts.tsx`·`DecisionGraph.tsx`), u2 TopBar, u7·u9 메시지, `vite.config.ts`, `scripts/check-bundle.mjs`(+`.d.mts`), `vitest.config.ts`, 시험 도우미 `tests/u10-visual-kit/helpers/cloudscape-tokens.ts`, `tests/u37-style-foundation/`(새 폴더)와 e2e 명세 1
- Tests: 새 단위·통합 약 45개(판정 함수 ~16, 토큰 ~6, 색 ~14, 그래프 지연 자리·묶음 ~7, 도우미 ~4)와 e2e 1명세(~4, 컨테이너 간격과 axe 라이트·다크). 기존 시험 약 30개 파일은 기대값만 바꾸고 단언 수를 유지한다.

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
- 비즈니스 로직 층: 토큰 표, 규격 판정 함수, 색 조건. 모두 순수 함수다.
- 화면 층: 값 교체, 아이콘, 컨테이너 간격, 그래프 지연 자리.
- 빌드 설정 층: vite 청크 그룹, check-bundle.

데이터·저장소·API 층은 없다. 러너는 기존 Vitest(server·web)와 Playwright다. 기준은 NFR 설계 검토 지적(`construction/nfr-design/memory.md`)과 인프라 검토 지적(`construction/infrastructure-design/memory.md`)이다. 기능 설계 BR374.2의 (c)는 NFR3.371이 좁혔다(요청자 NFR 요구 Q1 A). 이 계획은 NFR3.371을 따른다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(시험 수·줄 커버리지)
  - `npm run test:e2e`(161개를 이번에 다시 잰다)
  - `npm run build` 뒤 `node scripts/check-bundle.mjs`와 `npx -y node@22 scripts/check-bundle.mjs`. 진입 "전" 숫자이고, U30 뒤 CI 708,993B와 같은지 확인한다.
  - `u4-graph` testid를 쓰는 시험을 훑어 "그래프를 직접 그림 / 등록 자리를 거침"으로 나눈 목록을 만든다(NFR 설계 검토).
  - 아래 기준선 표 밖에서 바뀔 기존 시험이 나오면 `grep -o 'expect(' <파일> | wc -l`로 먼저 센다.

  러너 설정은 이렇다.
  - `vitest.config.ts`의 server include에 `tests/u37-style-foundation/server/**/*.test.ts`를, web include에 `tests/u37-style-foundation/web/**/*.test.tsx`를 더한다.
  - PATH_TARGETS에 `src/web/app-shell/visual/tokens.ts`와 `src/web/app-shell/visual/style-rules.ts`를 95%, 소유 `u37-style-foundation`으로 더한다(51 → 53). `tests/u10-visual-kit/server/vitest-config.test.ts`의 기대값을 51에서 53으로 바꾸고, 단언 수 84는 유지한다.
  - 단위 한정 명령이 도는지 확인한다.
- [x] Step 2. **의사결정 그래프 지연 분리 구현**(성능 설계 1절, NFR8.372).
  - 새 `src/web/u4-decisions-time/graph/LazyDecisionGraph.tsx`가 U30 `LazyPlace`에 아래를 넘긴다.
    - `load = () => import('./DecisionGraph.tsx').then((m) => ({ default: m.DecisionGraph }))`
    - 문구 `u4.loading`·`u4.slotFailed`와 새 `u4.graph.retry`(ko "다시 시도", en "Retry")
    - testid `u4-graph-loading`·`u4-graph-failed`
    - errorLog `u4-graph-failed`
  - `register.ts`의 `'intent.detail.graph'`는 `LazyDecisionGraph`가 된다.
  - 그래프 전용 CSS 규칙(`u4-graph-*`·`u4-minimap-*`)을 `graph/graph.css`로 옮기고 `DecisionGraph.tsx`가 가져오게 한다.
  - **같은 단계에서**(인프라 검토) 다음을 더한다.
    - `vite.config.ts` 그룹 `decision-graph`. priority −2, `includeDependenciesRecursively: false`, test는 `u4-decisions-time/graph/` 아래 `LazyDecisionGraph.tsx`를 뺀 파일이다.
    - `scripts/check-bundle.mjs`(+`.d.mts`)의 `DECISION_GRAPH_CHUNK`를 `CHART_CHUNKS`에 둔다. 시작 한도는 30,720B다.
  - 그다음 `npm run build`와 check-bundle(Node 26·22)로 "분리 뒤" 숫자, 감소량, `decision-graph` 경로 바이트, 정적 도달 없음을 잰다.
- [x] Step 3. **그래프 지연 분리 시험.**
  - `tests/u37-style-foundation/web/lazy-decision-graph.test.tsx`(~4): 불러오는 중 문구·testid, 불러온 뒤 그래프 testid, 청크 실패 → 문구·[다시 시도] → 성공, 콘솔 인자 `['u4-graph-failed', 이름]`만.
  - `tests/u37-style-foundation/server/check-bundle-graph.test.ts`(~3): 청크 이름이 등록되어 있고, dynamicImports로만 닿고, 한도 상수가 있다.
  - Step 1 목록 중 "등록 자리를 거침" 시험과 e2e(u4·u7·u11·u27)는 비동기 찾기로 바꾼다. 단언 수는 유지한다.
  - 시연 강조 3초 창(`HIGHLIGHT_TIMEOUT_MS`)과 청크 로딩이 겹치는 e2e(u7 시연 3장면) 한 건이 녹색인지 확인한다.
  - 메시지 쌍 시험(u4 ko·en)에 새 키가 들어간다.
- [x] Step 4. **토큰과 도우미 구현**(BR371).
  - `src/web/app-shell/visual/tokens.css`는 간격 7과 글자 4쌍이다. semantic-colors.css를 진입에 불러오는 곳에서 함께 불러온다.
  - `tokens.ts`는 `SPACE`·`TYPE` 표다. 표 객체 안에 `id: 'atlas-token-table-v1'`을 둔다. 따로 내보내는 상수가 아니라 표 안의 값이라 트리 셰이킹으로 사라지지 않는다(NFR 설계 검토).
  - `ENTRY_FORBIDDEN_TEXTS`에 `{ what: 'spacing and type token table (tokens.ts)', text: 'atlas-token-table-v1' }`를 더한다.
  - 시험 도우미 `kebabOf`를 고친다. 정규식 `Blue([12])(\d{3,4})$` → `blue-$1-$2`.
- [x] Step 5. **토큰·도우미 시험.**
  - `tests/u37-style-foundation/server/tokens.test.ts`(~6): 간격 7단계 이름·값(스타일 가이드 2.1), 글자 표의 일곱 이름(변수 넷 + 머리 셋 = `'cloudscape-header'`), 값(2.2), tokens.ts ↔ tokens.css 값 일치, 표지가 소스에 한 번 있음, 표지가 표 객체 안의 값임.
  - `tests/u37-style-foundation/server/kebab.test.ts`(~4): Blue11200 → `blue-1-1200`, Blue1300 → `blue-1-300`, Blue1700 → `blue-1-700`. 기존 이름(PaletteCategorical7, Green700, Red800, Yellow500, StatusMedium)은 바뀌지 않는다.
  - 기존 check-bundle 시험의 금지 문자열 수를 1에서 2로 바꾼다(단언 수 유지).
- [x] Step 6. **규격 판정 함수 구현**(`src/web/app-shell/visual/style-rules.ts`, 순수, 앱은 가져오지 않음; BR372.1·373.1·374.1·375.2·375.3 + NFR 설계 검토).
  - `checkCss(file, text)`와 `checkSource(file, text)`가 `Finding[]`(file·line·kind·value)를 돌려준다.
  - 주석 지우기:
    - 줄 번호를 지키려고 주석을 같은 수의 빈칸으로 바꾼다.
    - TS에서는 문자열·템플릿 글자 안의 `//`·`/*`를 주석으로 보지 않는다.
  - 간격 속성:
    - 대상 속성은 `/^(margin|padding)(-.+)?$|^(row-|column-)?gap$/`이다.
    - 항마다 판정한다.
      - 통과: `var(--atlas-space-*)`, `var(--u<n>-*)`(대체값 없이), 이들만 쓴 `calc()`(단위 없는 배수만), `0`·`0px`, `auto`, `inherit`
      - 실패: 날 길이(px·em·rem·%·vw·vh), 음수 날 길이, `var(…, 7px)` 대체값
    - `0 6px`는 file이 `visual-kit.css`이고 padding일 때만 통과한다.
  - 글자 크기: `font-size`와 `font` 줄임의 크기 항은 `var(--atlas-font-*-size)`나 `inherit`만 통과한다.
  - 색:
    - 판정 대상은 `(?<![\w#])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\w])`(대소문자 무시)와 `rgba?(`·`hsla?(`다.
    - 두 허용 파일은 건너뛴다. TS·TSX는 문자열 글자 안만 본다.
  - 움직임: `box-shadow`, `-gradient(`, `@keyframes`, `animation*`, `transition*` 속성이다. `animation: none`도 막는다. 지금 그 블록은 깜빡임과 함께 지운다.
  - 이모지: `\p{Extended_Pictographic}`(주석 밖)이다.
  - TS·TSX 인라인 style:
    - 대상은 `style={{ … }}` 객체 글자와, `CSSProperties` 타입이 붙은 상수 객체다. `style={HEAD}`처럼 이름으로 넘기는 것도 포함한다.
    - 키는 접두사 `/^(margin|padding|gap|rowGap|columnGap|font)/`로 고른다.
    - 문자열 값은 CSS와 같은 규칙으로 보고, 숫자 값은 0만 통과한다.
    - 템플릿 글자(`${}`)가 든 객체도 중괄호 짝을 바르게 찾는다.
  - SVG JSX 속성은 보지 않는다(U41). Cloudscape `Box fontSize="body-s"` 같은 이름 속성도 보지 않는다.
- [x] Step 7. **판정 함수 시험**(`tests/u37-style-foundation/server/style-rules.test.ts`, ~16, 규칙별 표본).
  - 실패 표본:
    - 두 파일 밖 hex(3·6·8자리 각 하나)
    - `font-size: 13px`
    - `margin: 6px`
    - `padding-left: 1.25em`
    - `var(--u4-x, 7px)`
    - `gap: 10%`
    - `box-shadow`
    - `animation: none`
    - ⚠
    - 다른 파일의 `0 6px`
    - 인라인 `{ marginBottom: '8px' }`
    - `CSSProperties` 상수의 `fontSize: '12px'`
    - 숫자 `{ gap: 8 }`
    - 템플릿 글자 객체 안의 `padding: '4px'`
  - 통과 표본:
    - 토큰 `var()`
    - `calc(var(--u4-minimap-handle-width) / -2)`
    - visual-kit의 `0 6px`
    - `font: inherit`
    - `#0` 키 접미사와 `#${…}`
    - 문자열 안 `//` URL
    - 두 허용 파일의 hex
    - 템플릿 글자 객체 안의 `left: \`${x}%\``(간격 키 아님)
  - 각 실패 표본은 정확히 한 건, 각 통과 표본은 0건이다. 경로 95% 이상이다.
- [x] Step 8. **색 구현**(BR374, NFR3.371~3.373).
  - `semantic-colors.css`와 `theme-values.ts`에 다음을 더한다.
    - `--atlas-shell-*` 7개(한 번만 정의, `--atlas-shell-interactive: #7fc4ff`)
    - `--atlas-tooltip-*`(라이트·다크)
    - 그림 중립(`gridline`·`handle`·`mark-outline`·`mark-text-on-auto`·`auto`)
    - `--atlas-g-data-neutral`(`colorTextColumnHeader` `#424650`/`#b4b4bb`)
    - `--atlas-g-data-track`(`colorBackgroundContainerContent` `#ffffff`/`#161d26`)
    - `--atlas-g-person-1..8`(NFR3.371 순서와 값)
    - `--atlas-focus-ring`, `--atlas-demo-highlight`
    - 두 모드에서 같은 값은 :root에 한 번만 둔다.
  - 모델 4번은 `colorChartsPaletteCategorical45` `#983c02`/`#fca572`로 바꾼다.
  - 11개 파일 60곳을 바꾼다.
    - top-bar.css, visual-kit.css, u2.css, u4.css, u7.css는 변수로 바꾼다.
    - GraphParts·DecisionGraph의 칠은 `style={{ fill: 'var(…)' }}`로 바꾼다. GraphParts에 "의사결정 탭 전용(Q1 A)" 주석을 단다.
    - u5 format.ts의 막대는 data-neutral, 바탕은 data-track으로 바꾼다.
    - QualityTab은 리뷰를 data-neutral, NOT-READY를 나쁨, 지적을 주의 의미 변수로 바꾼다.
    - u7 highlight.ts는 `var(--atlas-demo-highlight)`로 바꾼다.
    - u8 export/render.ts의 WHITE는 theme-values.ts 상수로 바꾼다(지연 청크).
- [x] Step 9. **색 시험.**
  - **먼저 굳힌 hex로 최솟값을 다시 재고, 내림 값을 기대값으로 고정한다**(NFR 설계 검토 Major). 시작값은 대비 라이트 3.0100, 다크 3.7324, ΔE 의미 색 10.079다. 16.623·23.012는 다시 재서 소수 셋째 자리에서 내림한다. "기준 3:1·ΔE 10 위에 있는 실측 최소"라고 주석을 단다.
  - `tests/u37-style-foundation/server/person-colors.test.ts`(~8): 토큰 이름·순서, 굳힌 hex가 설치된 테마의 그 토큰 값과 같음, (a)(b)(c 플러그인)(d)(e) 각각. 머리 주석에 (c)를 좁힌 범위와 그 이유를 적는다.
  - `tests/u37-style-foundation/server/new-colors.test.ts`(~6): 모델 4번 조건, data-neutral 대비·ΔE·겹침, shell 글자·경고 글자 4.5:1, `top-bar.css`가 글자에 `--atlas-shell-text`, 배경에 `--atlas-shell-bg`를 쓰는지(소스 시험, 보안 설계 검토), 충돌 셋 해소.
  - 기존 시험 기대값을 바꾼다.
    - U10 색 목록 시험: 모델 4번 토큰 이름. 겹침 범위에 person·model 4를 더하되, 이미 있던 겹침 둘은 범위 밖이다.
    - U28 의미 색 시험: 허용 목록 2 → 0. 반복 단언은 대체 단언 2로 바꾼다. 대체 단언은 "`#c33d69`·`#2ea597`이 두 파일 밖에 없다"이다.
    - 비용·품질 탭 색 기대값
- [x] Step 10. **값 교체와 화면.**
  - 간격·글자: CSS 8파일과 인라인 style을 기능 설계 3절 표대로 바꾼다. 히트맵 `HEAD`의 `12px` → small 변수다.
  - 위치 값: `--u4-*` 크기 변수를 쓴다.
  - 화면 읽기 전용 글자: `visual-kit.css`와 `EstimateAmount.tsx`의 `VISUALLY_HIDDEN`을 clip-path 방식으로 바꾼다(margin 없음).
  - 히어로: 32/40, 좁은 폭 24/30, 단위 body다.
  - 움직임: 깜빡임, reduced-motion 블록, 전환 둘을 지운다.
  - 아이콘(BR375.3):
    - TopBar 설정 버튼은 `iconName="settings"`다.
    - AdoptionBadge와 추적 배지는 `Icon status-warning`·`status-pending`이다.
    - u9 'u9.badge.readIssues'와 u7 'u7.top.start'·'u7.onboarding.start' ko·en에서 기호를 지운다.
    - 시연 시작 버튼들은 `iconName="caret-right-filled"`다.
  - 컨테이너 간격: 사람·비용 화면에서 붙는 자리를 e2e로 찾아 페이지 수준 `SpaceBetween size="l"`로 바꾼다.
  - 의사결정 그래프 SVG 축·레인 글자: 이름 붙인 상수 `SMALL_TEXT_PX = 12`로 바꾼다. 점 안 글자는 U41 몫이다.
  - 바뀐 기존 시험은 기대값만 고치고 단언 수를 유지한다(아래 표).
- [x] Step 11. **정적 훑기와 e2e.**
  - `tests/u37-style-foundation/server/static-styles.test.ts`(~3): `src/web`·`src/shared`의 `.ts`·`.tsx`·`.css`를 훑어 Finding 0건, 훑은 파일 수 ≥ 250, 허용 목록 빈 배열과 머리 주석("항목을 더하려면 요청자 승인", BR376.2).
  - `tests/u37-style-foundation/server/helper-imports.test.ts`(~2): `style-rules.ts`·정적 시험 파일의 가져오기는 읽기뿐이다(보안 설계 SC-2).
  - e2e `tests/e2e/u37-style-foundation/spacing.spec.ts`(~4): 대시보드·비용·사람 화면의 컨테이너 세로 간격 ≥ 20px(라이트·다크), axe 0건(라이트·다크), `watchProblems`, `ensureNavigationOpen`, `test.use({ channel: 'chromium' })`.
- [x] Step 12. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌리고, 새 두 파일의 경로 커버리지 ≥ 95%를 확인한다.
  - `npm run lint`(경계 메시지 41개 그대로)를 돌리고, `npm run verify`를 끝까지 돌린다.
  - "후" 숫자는 `npm run build` 뒤 check-bundle(Node 26·22)이다.
  - 판정: Node 22 진입 ≤ 709,393B면 목표 안이다. > 709,393B면 코드 요약에 적는다. > 709,610B면 한도를 올리지 않고 멈춰 요청자에게 묻는다.
- [x] Step 13. **문서·추적.**
  - `code-summary.md`에 다음을 적는다.
    - 결정
    - 측정 세 지점(전, 그래프 분리 뒤, 후; 로컬·Node 22)과 여유, `decision-graph`와 다른 청크 경로 전/후
    - 색 실측값과 고정 최솟값
    - 기준선 단언 수 전/후
    - 바뀐 기대값과 이유
    - Step 1의 그래프 시험 목록
    - 범위 밖 목록
      - 이미 있던 값 겹침 둘(trace.in-progress 글자 = 상호작용 파랑, `#0f141a` 모드 교차)
      - 점 안 글자(U41), 알약 모양(U39), 절감 카드 display-l(U39)
      - 기능 설계의 둥근 모서리 캡처 확인
    - 편차
  - `source-manifest.json`과 `traceability.json`(AC5.x·BR37x·NFRx.37y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다.

## 기준선 단언 수 (계획 작성 때 셈 — `grep -o 'expect(' <파일> | wc -l`)

| 시험 파일 | 바뀔 까닭 | `expect(` 수 |
|---|---|---|
| tests/u10-visual-kit/server/vitest-config.test.ts | PATH_TARGETS 51 → 53 | 84 |
| tests/u10-visual-kit/server/semantic-colors.test.ts | 모델 4번, 겹침 범위 | 37 |
| tests/u10-visual-kit/web/status-badge.test.tsx | 글리프 → 아이콘 | 14 |
| tests/u28-visual-polish/server/meaning-colors.test.ts | 허용 목록 2 → 0, 대체 단언 | 17 |
| tests/u28-visual-polish/server/check-bundle-theme-values.test.ts | 금지 문자열 1 → 2 | 18 |
| tests/u13-cost-report-charts/server/check-bundle-charts.test.ts | CHART_CHUNKS에 decision-graph | 17 |
| tests/u14-polish-fixes/web/settings-menu.test.tsx | ⚙ → iconName | 21 |
| tests/u14-polish-fixes/web/kind-badge.test.tsx | 그래프 지연 | 14 |
| tests/u16-plugin-adoption/web/format.test.ts | ⚠ 문구 | 30 |
| tests/u18-metric-cards-dashboard/web/metric-card.test.tsx | 히어로 글자 크기 | 40 |
| tests/u12-dashboard-hero/web/demo-start.test.tsx | ▶ 문구 | 10 |
| tests/u12-dashboard-hero/web/onboarding-card.test.tsx | ▶ 문구 | 16 |
| tests/u19-explorer-master-detail/web/guide-running.test.tsx | ▶ 문구 | 37 |
| tests/u7-demo/web/guide.test.tsx | ▶ 문구 | 45 |
| tests/u7-demo/web/i18n.test.ts | ▶ 문구 | 9 |
| tests/u7-demo/web/role.test.tsx | ▶ 문구 | 22 |
| tests/u7-demo/web/scenes.test.ts | 그래프 지연(3장면) | 17 |
| tests/u4-decisions-time/web/detail.test.tsx | 그래프 지연 | 26 |
| tests/u4-decisions-time/web/graph.test.tsx | 사람 레인 색·지연 | 22 |
| tests/u11-intent-detail/web/graph-a11y.test.tsx | 그래프 지연 | 22 |
| tests/u11-intent-detail/web/graph-zoom.test.tsx | 그래프 지연 | 26 |
| tests/u27-feed-graph/web/graph-labels.test.tsx | 그래프 지연, 축 글자 | 37 |
| tests/u9-traceability/web/trace-tab.test.tsx | 인라인 값, ⚠ 문구 | 22 |
| tests/u9-traceability/web/status-meaning.test.ts | ⏸·⚠ 글리프 | 24 |
| tests/e2e/u4-decisions-time/decisions.spec.ts | 그래프 지연 | 45 |
| tests/e2e/u11-intent-detail/detail-tabs.spec.ts | 그래프 지연 | 40 |
| tests/e2e/u11-intent-detail/graph-zoom.spec.ts | 그래프 지연 | 6 |
| tests/e2e/u27-feed-graph/feed-graph.spec.ts | 그래프 지연 | 48 |
| tests/e2e/u7-demo/demo.spec.ts | ▶ 문구, 그래프 지연 | 37 |
| tests/e2e/u14-polish-fixes/polish.spec.ts | ▶·⚙ | 42 |

이 표 밖에서 바뀌는 시험이 나오면 Step 1의 방법으로 먼저 세고, 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | NFR9.371, NFR5.371, 기준선 |
| 2·3 | NFR8.371·8.372, NFR4.371, NFR6(성능 설계 1절) |
| 4·5 | US5.1(AC5.1.1), US5.4(AC5.4.4) — BR371.1·371.2·376.3, NFR8.373, NFR3.371(도우미) |
| 6·7 | US5.4(AC5.4.1·AC5.4.2·AC5.4.3) — BR372.1·373.1·374.1·375.2·375.3·376.1, NFR9.372 |
| 8·9 | US5.2(AC5.2.1~AC5.2.5) — BR374.1~374.5, NFR3.371~3.373, NFR5.373 |
| 10·11 | US5.1(AC5.1.2~AC5.1.5), US5.3(AC5.3.1~AC5.3.3) — BR372.2~372.4·373.2·373.3·375.1~375.3·376.2, NFR3.374, NFR2.371~2.373 |
| 12·13 | NFR8.371, NFR12.371, 추적 의무 |

## Assumptions & Open Questions

- [assumption] 정적 시험은 Step 10 뒤에 0건이어야 한다. Step 6~7에서 판정 함수만 먼저 만들고 표본으로 확인한다. 저장소 전체 훑기(Step 11)는 값 교체가 끝난 뒤에 켠다.
- [assumption] 진입이 709,610B를 넘을 가능성은 그래프 분리 뒤라 낮다고 본다. 넘으면 멈추고 잰 숫자를 가지고 묻는다.
