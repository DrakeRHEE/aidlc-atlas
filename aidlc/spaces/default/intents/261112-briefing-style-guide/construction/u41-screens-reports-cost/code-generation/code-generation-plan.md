# 코드 생성 계획 — u41-screens-reports-cost

## Summary

- Builds: 보고·비용 화면을 스타일 가이드대로 바꾼다.
  - **보고:** 내보내기 넷을 페이지 머리의 `ButtonDropdown` "내보내기" 하나로 모은다. 상태는 요약 탭에 그대로 두고 포털로 그린다. 기간 요약은 metric, 직전 기간 대비는 display 크기다. 컨테이너 사이는 20px다.
  - **히트맵:** 최댓값을 다섯으로 나눈 단계 다섯을 쓴다(Q1 A). 단계 색은 모두 배경과 3:1 이상이다(Q2 A). 숫자는 단계 3 이상 칸에만 보인다. 그 밖에 포커스 줄, 범례, 머리 h2, `TableViewToggle`이 들어간다.
  - **비용:** 모델별·에이전트별 비중 컨테이너는 도넛이 기본이고, 비중 표는 표로 보기 안이다(진입, 청크와 상관없이 닿음). 일별 비용 컨테이너는 틀째 지연 청크다. 도넛은 조각 6 + 기타다. `<synthetic>`은 "기타(가격 모름)"다. 비중 표와 순위 표의 막대 열은 표 폭의 60%다. 순위 표는 순위 · 인텐트(맥락 보조 줄) · 비중 · 비용이다(Q4 A).
  - **그래프 점 글자:** 크기는 그대로이고, 글자 색만 레인·모드별로 지금 고정 토큰 둘 가운데 고른다(Q3 A).
  - 근거: BR411~BR417(`change:` 줄 포함), US9.7 AC9.7.1~AC9.7.5, US9.8 AC9.8.1~AC9.8.5, FR9.1·FR9.3·FR9.4, 기능 설계 Q1~Q4 A, NFR 요구 Q1 A(진입 몫 +800B).
- Touches:
  - app-shell: `shell-context.tsx`(`useShellTheme`), `visual/semantic-colors.css`, `visual/theme-values.ts`(`HEAT_COLORS`)
  - web-u8: `ReportsPage.tsx`, `SummaryTab.tsx`, `TrendLine.tsx`, `ReportCharts.tsx`, `heatmap/{ActivityHeatmap.tsx,heat-model.ts}`, `messages.ts`(·`chart-messages.ts`)
  - web-u5: `CostPage.tsx`, `LazyCostCharts.tsx`, 새 `cost-view.ts`, `format.ts`, `ShareBars.tsx`, `Ranking.tsx`, `charts/{CostCharts.tsx,CostShareDonut.tsx,DailyCostLine.tsx,donut-slices.ts,cost-chart-state.ts}`, `share-colors.ts`, u5 CSS·`messages.ts`
  - web-u4: `graph/{DecisionGraph.tsx,GraphParts.tsx}`
  - web-u7: `scenes.ts`
  - 설정: `vitest.config.ts`(include, PATH_TARGETS 71 → 72)
  - 새 시험 `tests/u41-screens-reports-cost/web/`, e2e 명세 1, 옮기는 기존 시험(아래 표)
- Tests: 새 단위·화면 시험 약 60개(순수 ~18, 대비 ~4, 드롭다운 ~8, 보고 숫자 ~4, 히트맵 ~10, 비용 컨테이너 ~10, 순위 ~6, 점 글자 ~3, 문구 ~3), e2e 1명세(6). 기존 시험은 기대값만 바꾸고 단언 수를 유지한다(아래 표).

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

- 데이터 모델·API·데이터 접근: 해당 없음. 서버·계약 응답·저장소를 바꾸지 않는다.
- 비즈니스 로직(순수): `cost-view.ts`(`toCents`·`costShell`·`rankingShare`), `heat-model.ts`(`heatStep`·`heatStepRanges`), `donut-slices.ts`(조각 6), `format.ts` `shareName`(`<synthetic>`)
- 화면: 보고(드롭다운·숫자·간격·히트맵), 비용(컨테이너·지연 자리·비중 표·순위), 그래프 점 글자, 시연 장면 5

러너는 기존 Vitest(server·web)와 Playwright다. 기준은 기능 설계(`rules.md` BR411~BR417과 `change:` 줄, `functional-spec.md` 2~6절, `frontend-components.md`), NFR 요구 셋, NFR 설계 셋(`performance-design.md`, `security-design.md`, `logical-components.md`), 인프라 설계 `cicd-pipeline.md` 2·3절이다. 검토 지적과 반영은 각 단계의 일기(`construction/{functional-design,nfr-requirements}/memory.md`, `construction/u41-screens-reports-cost/{nfr-design,infrastructure-design}/memory.md`)에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(3,064개, 97.17%인지), `npm run test:e2e`(219개), `npm run build` 뒤 check-bundle(Node 26, `npx -y node@22 scripts/check-bundle.mjs`, `npx -y node@24 scripts/check-bundle.mjs`). 진입 "전" Node 22·24 실측값을 적는다(교차 확인: 704,354B 이하가 판정선의 위쪽, cicd-pipeline.md 2절). 판정선 = 이 실측 + 800B.
  - `grep -c "message:" eslint.config.js`(52), PATH_TARGETS 개수(71), `report-charts`·`cost-charts`·`decision-graph` 경로 바이트를 적는다.
  - 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 단언 수를 센다.
  - **확인**: `centsOf`를 가져오는 곳(`grep -rn centsOf src tests`), 데모 기간의 히트맵에 다섯 단계가 다 나오는지(최댓값·건수 분포), 지우려는 문구 키(히트맵·일별 선 "표 닫기", 내보내기 묶음 이름표)의 사용처, `u5-charts-loading`·`u5-charts-failed`·`u5-share-model`·`u8-export-*`·`u8-heatmap-table-toggle`를 쓰는 시험.
  - **러너 설정:** `vitest.config.ts` server 프로젝트에 `tests/u41-screens-reports-cost/web/**/*.test.ts`, web 프로젝트에 `tests/u41-screens-reports-cost/web/**/*.test.tsx`를 더한다(U40 방식). `.ts` 하나와 `.tsx` 하나가 각각 잡히는지 첫 시험을 쓴 뒤 확인한다. 빈 폴더에서는 "no test files"다.
- [x] Step 2. **색 토큰과 진입 측정 1.**
  - `semantic-colors.css`: `--atlas-g-heat-1`~`5`, `--atlas-t-heat-strong`(라이트 `:root`, 다크 `body.awsui-dark-mode`). 값은 performance-design.md 4절이다.
  - `theme-values.ts`: 같은 값의 `HEAT_COLORS`를 `STYLE_THEME_VALUES`에 잇는다(파일 순서 시험이 둘을 맞춰 봄).
  - `shell-context.tsx`: `useShellTheme()` = `useContext(ShellContext)?.theme ?? 'light'`.
  - **진입 측정 1:** build + check-bundle(Node 26·22·24). 토큰 몫(어림 약 200B)을 잰다. 300B를 넘으면 원인을 적는다.
- [x] Step 3. **순수 넷 구현과 시험.**
  - 새 `u5-cost/cost-view.ts`: `toCents`(지금 `charts/donut-slices.ts`의 `centsOf`를 옮김. `donut-slices.ts`는 `export { toCents as centsOf } from '../cost-view.ts'`), `costShell(summary)` → `'no-record' | 'zero' | 'containers'`, `rankingShare(intentUsd, totalUsd)` → `{ fill: number | null, text: string }`(센트, 소수 한 자리, 0보다 크고 0.05% 미만 "<0.1%", 0 "0%", 합계 없음·0 이하·금액 없음·음수 "—").
  - `heatmap/heat-model.ts`: `heatStep(count, max)`(0, 또는 `ceil(count ÷ max × 5)`를 1~5로), `heatStepRanges(max)`(단계별 `{ from, to } | null`). `heatIntensity`와 `MAX_HEAT_INTENSITY`를 지운다.
  - `charts/donut-slices.ts`·`share-colors.ts`: 이름 있는 조각 최대 6(모델·에이전트).
  - `format.ts` `shareName`: 정확히 `<synthetic>`이면 `u5.share.synthetic`.
  - 시험: `tests/u41-screens-reports-cost/web/cost-view.test.ts`(~10). U13 `heat-model.test.ts`의 `heatIntensity` 단언을 `heatStep`·`heatStepRanges`로 옮기고 더함(경계, max 0·1·2·3·5·100). U13 `donut-slices.test.ts`의 9·8 → 6, 범주 5·6·7·12, 기타 합. U5 `format.test.ts`에 `<synthetic>` ko·en과 비슷한 이름.
  - `vitest.config.ts` PATH_TARGETS 71 → 72(`src/web/u5-cost/cost-view.ts`, 소유 `u41-screens-reports-cost`), `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값과 U41 한정 실행 시험(U40 방식).
  - 경로: `npx vitest run --coverage tests/u41-screens-reports-cost`로 `cost-view.ts` ≥ 95%. U13 단독 실행(`heat-model.ts`·`donut-slices.ts`) ≥ 95%.
- [x] Step 4. **보고: 드롭다운·숫자·간격.**
  - `ReportsPage.tsx`: `PageHeader actions`에 `span[data-testid=u8-header-actions]`, 그 요소를 React 문맥으로 넘김.
  - `SummaryTab.tsx`: `ExportButtons` 대신 `ButtonDropdown`(문구 `u8.export.label`, 항목 `EXPORT_FORMATS` 순서·문구 그대로, 항목을 고르면 `exportAs(format)`). 드롭다운과 숨긴 알림 줄(`u8-export-live`)을 자리로 `createPortal`, 자리가 없으면 지금 자리. 상황 여섯(BR411.1 표). 내보내기가 끝나면 조건(단추 ref 있음, 포커스가 body, 같은 요약 탭)이 맞을 때 단추로 포커스. 보고 영역 위 단추 묶음과 빈 상태의 비활성 단추를 지움.
  - 기간 요약과 `SummarySkeleton`: `ColumnLayout text-grid columns={5} minColumnWidth={160}`, 카드 `numberSize="metric"`. `TrendLine.tsx`: `numberSize="display"`.
  - `SummaryTab.tsx`·`ReportCharts.tsx`: `SpaceBetween l`.
- [x] Step 5. **히트맵.**
  - `ActivityHeatmap.tsx`: 컨테이너 머리 `Header variant="h2"` + actions(사람 활동만 토글, `TableViewToggle` — 불러오는 중·실패·빈 상태에는 그리지 않음). 칸 `data-step`, 채움 `var(--atlas-g-heat-<n>)`(불투명, 0은 칠하지 않음), 단계 3 이상 숫자(`--atlas-t-heat-strong`), 1·2·0은 숫자를 시각적으로 숨김. `title`은 `aria-hidden` 채움 `span`에. 포커스 줄 `u8-heatmap-focus`(`aria-hidden`, small, 기억한 칸의 글). 격자 아래 범례(적음/많음, 견본 다섯, 화면 읽기 글자 범위·해당 없음). 표 보기에서 격자 `hidden`(기억한 칸 유지), 표는 그 자리.
  - 문구 ko·en(범례 넷). 쓰지 않게 된 "표 닫기"를 지움(다른 사용처가 없으면).
- [x] Step 6. **보고 화면 시험과 시험 이동.**
  - `tests/u41-screens-reports-cost/web/`
    - `export-dropdown.test.tsx`(~8): 항목 넷·순서, 상황 여섯, 포털 자리·자리 없음, 숨긴 알림 줄 위치, 끝난 뒤 포커스, 다른 탭에서 없음.
    - `report-numbers.test.tsx`(~4): 기간 요약 metric·`minColumnWidth`·스켈레톤, 직전 기간 대비 display, "+3366%" → 크게 늘어남과 정확한 값.
    - `heatmap.test.tsx`(~10): `data-step`과 채움 변수, 단계별 숫자 보임, title 위치, 포커스 줄, 범례(다섯·범위·해당 없음), 머리 h2, 토글 전환·격자 hidden·함께 안 보임·포커스 단추, 실패·빈 상태 토글 없음.
  - 옮기는 기존 시험(아래 표의 내보내기·숫자·히트맵 묶음).
- [x] Step 7. **비용: 컨테이너·지연 자리·비중 표·순위.**
  - `CostPage.tsx`: `costShell(summary)`가 `no-record`·`zero`면 지금 문구의 상태 상자 하나(시험 id `u5-charts-no-record`·`u5-charts-zero` 그대로). 아니면 모델별·에이전트별 컨테이너(Grid `{ default: 12, s: 6 }`, `u5-share-model-card`·`-agent-card`, `Container` + `Header h2` + `TableViewToggle`), 차트 보기는 지연 자리, 표 보기는 `ShareBars`. 그 아래 일별 비용 지연 자리. 순위 아래의 `ShareBars` 둘을 지운다.
  - `LazyCostCharts.tsx`: `loadCostCharts()`(성공한 약속만 기억) 하나와 자리 셋(`ModelDonutView`·`AgentDonutView`·`DailyCostCard`를 고름), 시험 id `u5-chart-<model|agent|daily>-chunk-loading`·`-failed`, 자리마다 다시 시도.
  - `charts/CostCharts.tsx`·`CostShareDonut.tsx`·`DailyCostLine.tsx`: `ModelDonutView`·`AgentDonutView`(컨테이너·`Box h3` 제목 없는 보기, 같은 자원 키로 일별 응답을 나눠 받아 `costChartState`로 `unpriced-only` 등 문구), `DailyCostCard`(틀·h2·`TableViewToggle`·선·일별 표·일별 요청). 지금 차트 컨테이너 하나는 없어진다.
  - `ShareBars.tsx`: `variant="embedded"`, 머리 없음, 막대 열 `width: '60%'`, 막대 길 = 열 폭 + 구분선 색 바탕, 이름 칸 `overflow-wrap: anywhere`(u5 CSS 새 클래스).
  - `Ranking.tsx`: 순위 · 인텐트(링크 + 맥락 보조 줄, `overflow-wrap: anywhere`) · 비중(`width: '60%'`, 막대 `aria-hidden` + `rankingShare` 글자) · 비용. 고정 열 2, 쪽 넘기기 그대로.
  - `u7-demo/scenes.ts`: 장면 5 강조 대상 `u5-share-model-card`.
  - 문구 ko·en(`u5.share.synthetic`, `u5.ranking.column.share`, 컨테이너 머리 — 지금 비중 표 머리 문구를 쓰면 새 키 없음).
- [x] Step 8. **비용 화면 시험과 시험 이동.**
  - `tests/u41-screens-reports-cost/web/`
    - `cost-containers.test.tsx`(~10): `costShell` 세 갈래의 그림, 상태 표 여섯 줄(BR414.1), 기본 도넛·표 전환·함께 안 보임, 청크 실패·불러오는 중에도 비중 표 보기, 제목 h2 하나·비중 표 머리 없음, 자리마다 시험 id, `<synthetic>` 가짜 응답의 표 보기 행, Grid 칸 정의.
    - `ranking.test.tsx`(~6): 열 순서·고정 열·맥락 보조 줄, 막대 `aria-hidden`·글자, `width` 60%·`overflow-wrap`.
  - 옮기는 기존 시험(아래 표의 도넛·비중 표·준비 신호·시연·U46 비용 빈 상태·순위 묶음).
- [x] Step 9. **그래프 점 글자.**
  - `GraphParts.tsx`·`DecisionGraph.tsx`: `MARK_TEXT_TONE`(테마 × 아홉 레인, security-design.md 2절 표), `useShellTheme()`, 결정 점·묶음 원 글자 fill을 `var(--atlas-g-mark-outline)` 또는 `var(--atlas-g-mark-text-on-auto)`로. 자율 점 글자와 점 테두리는 그대로.
- [x] Step 10. **대비·그래프·문구 시험.**
  - `tests/u41-screens-reports-cost/web/contrast.test.ts`(~4): 히트맵 단계 다섯 × 두 모드(배경 ≥ 3.0, 단계 1 ≥ 3.1, 이웃 ≥ 1.3, 단계 3~5 글자 ≥ 4.5), 점 글자 아홉 × 두 모드(표의 쪽 ≥ 4.5). 값은 두 토큰 파일에서 읽는다(U37 대비 시험 방식, `contrastRatio`).
  - `mark-text.test.tsx`(~3): 라이트·다크·제공자 없음에서 글자 fill 변수.
  - `messages.test.ts`(~3): 새 문구 ko·en 쌍, 자리 채움 이름, 지운 키 없음.
  - 기존 그래프 시험(U4·U11·U27·U37·U40)이 `ShellProvider` 없이 녹색인지 돌린다.
- [x] Step 11. **e2e.**
  - 새 `tests/e2e/u41-screens-reports-cost/reports-cost.spec.ts`(Chromium channel, 4781, 시험 6). 언어·테마는 `GET /settings` 가짜 응답과 `PUT /settings` 가로채기(U39·U40 방식). `watchProblems`를 쓴다.
    - B1 보고 1440: 드롭다운 열기·키보드·끝난 뒤 포커스, 기간 요약 24px·직전 기간 대비 32px, 컨테이너 사이 ≥ 20px, 히트맵 다섯 단계 단언(없으면 활동 응답 가짜)·범례·포커스 줄·표 보기, axe 6(요약+드롭다운, 격자+포커스 줄, 표 보기 × 두 테마).
    - B2 보고 다른 탭: 드롭다운 없음.
    - B3 비용 1440 기본: 도넛 둘·선·순위 막대 열 비율 ≥ 0.6·가로 스크롤 없음, axe 2.
    - B4 비용 표 보기: 비중 표 막대 열 비율 ≥ 0.6, 일별 표, axe 2.
    - B5 비용 900: 순위·비중 표 비율과 가로 스크롤, 긴 이름 가짜 응답(인텐트 60자, 맥락 40자, 금액 "$12,345.67 · 일부 가격 모름", 모델 40자). 실패 메시지에 폭·언어·비율·`clientWidth`·`scrollWidth`.
    - B6 비용 `unpriced-only`(가짜 응답): 차트 문구 + 표 보기의 `<synthetic>` 행, axe 2.
  - 옮기는 e2e(아래 표). 단언 수를 유지한다.
  - 명세 항목별 시간 합을 잰다. 합 × 2.73이 60초를 넘으면 푸시 전에 겹치는 확인을 화면 시험으로 옮겨 줄인다.
- [x] Step 12. **진입 측정 2(다 넣은 뒤).**
  - Node 26·22·24로 잰다. 판정은 Node 22·24 진입 ≤ Step 1 기준 + 800B다.
  - 넘으면 NFR8.412와 performance-design.md 1절의 순서로 줄인다. 그래도 넘으면 멈추고 묻는다.
  - `report-charts` ≤ 10,905B, `cost-charts` ≤ 153,600B, `decision-graph` ≤ 30,720B, 정적 도달 없음.
- [x] Step 13. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌린다. `cost-view.ts` ≥ 95%, U13 단독 실행 ≥ 95%.
  - `npm run lint`(경계 52 그대로), `npm run typecheck`, `npm run demo:audit:check`, `npm run verify`를 끝까지 돌린다.
- [x] Step 14. **문서·추적.**
  - `code-summary.md`에 적을 것:
    - 결정과 편차
    - 진입 측정 1·2와 기준(Node 22·24, 참고 Node 26), 세 청크 바이트, 남은 여유와 뒤 단위 몫 표
    - 히트맵 단계 색 대비 표, 점 글자 아홉 색 대비 표(토큰 파일 값으로 잰 것)
    - 1440·900px 막대 열 비율(보통·긴 이름)
    - 경로 커버리지(`cost-view.ts`, U13 둘)
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 가짜 응답 이름 목록(NFR2.415)
    - CI 어림: e2e 명세 항목별 시간 합과 × 2.73, 새 Vitest 파일 시간 합(기준 U40 CI 수정 실행 43819534899)
  - `source-manifest.json`과 `traceability.json`(AC9.7.1~AC9.8.5·BR411~BR417·NFRx.41y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 내보내기 | `tests/e2e/u8-reports-analytics/reports.spec.ts`, `tests/u8-reports-analytics/web/reports.test.tsx`, `tests/u8-reports-analytics/web/export.test.ts`, `tests/u8-reports-analytics/web/pages.test.ts` |
| 보고 숫자 | `tests/u13-cost-report-charts/web/report-charts.test.tsx`, `tests/u25-report-chips/web/report-cards.test.tsx`, `tests/e2e/u25-report-chips/report-chips.spec.ts`, `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts` |
| 히트맵 | `tests/u13-cost-report-charts/web/{heat-model,contrast,report-charts}.test.*`, `tests/e2e/u13-cost-report-charts/charts.spec.ts`, `tests/u46-empty-states/web/reports.test.tsx`, `tests/e2e/u46-empty-states/empty-states.spec.ts` |
| 도넛 | `tests/u13-cost-report-charts/web/{donut-slices,cost-charts,cost-chart-state}.test.*`, `tests/u46-empty-states/web/cost.test.tsx` |
| 비중 표·순위 | `tests/u5-cost/web/cost-page.test.tsx`, `tests/u5-cost/web/format.test.ts`, `tests/u14-polish-fixes/web/share-bars-color.test.tsx`, `tests/u28-visual-polish/web/share-colors.test.ts`, `tests/e2e/u28-visual-polish/visual-polish.spec.ts`, U38 표 규칙 시험(순위 고정 열) |
| 준비 신호 | `tests/e2e/u5-cost/cost.spec.ts`, `tests/e2e/u14-polish-fixes/polish.spec.ts`, `tests/e2e/u37-style-foundation/spacing.spec.ts`, `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts` |
| 시연 장면 5 | `tests/u7-demo/web/highlight.test.tsx`, `tests/e2e/u7-demo/demo.spec.ts` |
| 그래프 | `tests/u4-decisions-time/web/graph.test.tsx`, `tests/u37-style-foundation/web/lazy-decision-graph.test.tsx`, `tests/u27-feed-graph/web/graph-labels.test.tsx` |
| 설정 | `tests/u10-visual-kit/server/vitest-config.test.ts`, `tests/u37-style-foundation/server/static-styles.test.ts`, U37·U38 색 순서·대비 시험 |

표 밖에서 바뀌는 시험이 나오면 먼저 세고 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.411, NFR9.411·9.413 |
| 2 | BR413.2, BR417.1, NFR2.414, NFR8.411 |
| 3 | BR413.1·413.5, BR414.2·414.3, BR415.1, NFR9.411 |
| 4 | US9.7(AC9.7.1~AC9.7.3) — BR411.1·411.2, BR412.1~412.3, NFR3.412 |
| 5·6 | US9.7(AC9.7.4·AC9.7.5) — BR413.1~413.5, NFR3.413·3.415 |
| 7·8 | US9.8(AC9.8.1~AC9.8.5) — BR414.1~414.4, BR415.1, BR416.1·416.2, NFR1.412, NFR6.411 |
| 9·10 | BR417.1, NFR3.414, NFR4.411 |
| 11 | AC9.7.2~AC9.7.4, AC9.8.2·AC9.8.4, NFR3.411, NFR9.412·9.414 |
| 12 | NFR8.411~8.414 |
| 13·14 | NFR9.411, NFR11.411, NFR12.411, 추적 의무 |

## Assumptions & Open Questions

- [assumption] 진입 어림은 +650~800B로 판정선에 가깝다. Step 2에서 토큰 몫을 먼저 잰다. 넘으면 줄이는 순서를 따르고, 그래도 넘으면 요청자에게 묻는다.
- [assumption] 데모 기간의 히트맵에 다섯 단계가 다 나오지 않으면, e2e는 활동 응답을 가짜로 만든다(Step 1에서 확인).
- [assumption] 폭 판정은 CI 리눅스 글꼴이 판정한다. 로컬 통과 뒤 CI가 실패하면 기준을 낮추지 않고 `CI fixes:` 한 번으로 열 내용·줄바꿈을 고친다.
- [assumption] Cloudscape `ButtonDropdown` 항목의 시험 id는 `li`에 붙는다(조사). 시험은 항목 글자나 역할로 고르는 쪽으로 옮긴다.
