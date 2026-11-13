# 코드 생성 계획 — u38-shared-components

## Summary

- Builds: 모든 화면이 함께 바뀌도록 공용 부품을 고친다. 본문 폭 1440px와 공용 PageHeader(15개 화면), 히어로 카드(136px 고정 틀)·스파크라인(두 겹)·델타 칩(부호 없는 표기, 1000% 이상은 크게), 배지 두 무게와 엷은 판 색(대비 4.5:1, 라이트·다크), 표 규칙(변형, 숫자 열, "—", 한 줄에 한 번 이유, 게이지 한 줄, 첫 열 고정), TableViewToggle 부품을 만든다. (BR381~BR387, US6.1~US6.4, FR6.1~FR6.3·FR6.5)
- Touches:
  - `src/web/app-shell/`: `ShellLayout.tsx`, 새 `PageHeader.tsx`
  - `src/web/app-shell/visual/`: `HeroMetricCard`·`MetricCard`·`Sparkline`·`DeltaChip`·`delta-format`·`DecisionKindBadge`·`StatusBadge`·`colors.ts`·`semantic-colors.css`·`theme-values.ts`·`visual-kit.css`·`messages.ts`, 새 `TintedBadge`·`NumberCell`·`GaugeCell`·`TableViewToggle`·`table-cells.ts`·`gauge-text.ts`
  - 화면 15곳의 페이지 파일과 표 사용처(functional-spec.md 3·4절 표), 각 단위 `messages.ts`(설명 8쌍)
  - `vitest.config.ts`
  - 새 시험 폴더 `tests/u38-shared-components/`, e2e 명세 1
- Tests: 새 단위·통합 약 70개(server ~20, web ~50)와 e2e 1명세(~8). 기존 시험 약 45개 파일은 기대값만 바꾸고 단언 수를 유지한다. u22·u18 소유 경로의 새 분기는 그 단위 시험에 기대값을 더한다.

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

- 비즈니스 로직(순수): `delta-format.ts`의 크게 규칙, `table-cells.ts`, `gauge-text.ts`, 판 hex 계산(시험 도우미)
- 화면: 공용 부품(app-shell, visual-kit)과 그것을 쓰는 화면 15곳, 표 사용처
- 환경·빌드 설정: `vitest.config.ts`, 색 변수 파일

데이터·저장소·API 층은 없다(서버를 바꾸지 않음). 러너는 기존 Vitest(server·web)와 Playwright다. 기준은 기능 설계(`rules.md` BR381~BR387, `functional-spec.md` 3·4·8절의 표), NFR 설계 세 문서(`security-design.md` 2절의 판·판 글자 표), 인프라 설계 `cicd-pipeline.md` 2절이다. 검토 지적은 `construction/{functional-design,nfr-requirements,nfr-design,infrastructure-design}/memory.md`에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(2,415개·97.14%와 같은지), `npm run test:e2e`(172개), `npm run build` 뒤 check-bundle(Node 26·22, U32 뒤 Node 22 702,031B와 같은지) — 진입 측정 1
  - `functional-spec.md` 8절 표의 파일마다 `grep -o 'expect(' <파일> | wc -l`로 단언 수를 센다.
  - `grep -rn "<Table" src/web`의 결과를 `functional-spec.md` 4절 표와 대조한다. 표에 없는 곳은 같은 규칙으로 정하고 코드 요약에 더한다.
  - 러너 설정: `vitest.config.ts` server include에 `tests/u38-shared-components/server/**/*.test.ts`, web include에 `tests/u38-shared-components/web/**/*.test.tsx`. PATH_TARGETS에 `['src/web/app-shell/visual/table-cells.ts', ['u38-shared-components']]`, `['src/web/app-shell/visual/gauge-text.ts', ['u38-shared-components']]`(55 → 57). `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수 기대값 55 → 57(단언 수 유지).
  - 단위 한정 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다.
- [x] Step 2. **순수 로직 구현.**
  - `delta-format.ts`:
    - 표시 글자에서 숫자 앞 부호를 뺀다(`12%`·`4.6%p`).
    - 크게 규칙(BR386.4): 단위 `pct`이고 반올림한 절댓값 ≥ 1000이면 `stateKey`가 `u10.visual.delta.bigUp`/`bigDown`이고 `pctText`는 없다. 새 필드 `exactText`(부호 있는 정확한 값, 예 "+5285%")를 둔다.
    - `%p`에는 쓰지 않는다. 기간 표시 자리는 그대로다.
  - 새 `visual/table-cells.ts`: `EMPTY_CELL = '—'`, `cellText(value)`(null·undefined·'' → `EMPTY_CELL`), 숫자 칸 판별 도우미.
  - 새 `visual/gauge-text.ts`: `gaugeText(n, m)` → "n/m · p%"(p = round(n/m×100)), m = 0이면 `EMPTY_CELL`. `gaugeAria(n, m)`은 지금 ProgressBar와 같은 값과 글자다.
- [x] Step 3. **순수 로직 시험.**
  - u22 소유 `tests/u22-value-kit/web/delta-format.test.ts`의 기대값을 새 표기로 바꾼다(단언 수 유지). 새 분기는 기대값을 더한다. 999.4 → "999%", 999.5 → 크게, 1000 → 크게, −1000 → 크게 줄어듦, `%p` 2000 → "2000.0%p", `exactText`가 대상이다.
  - `tests/u38-shared-components/server/table-cells.test.ts`(~5), `gauge-text.test.ts`(~5): 빈 값 셋, 숫자, m = 0, 반올림, aria 글자.
  - 소유 단위 한정 실행으로 `delta-format.ts` ≥ 95%(`npx vitest run --coverage tests/u22-value-kit`), 이 단위 실행으로 새 두 파일 ≥ 95%를 확인한다.
- [x] Step 4. **색 변수와 공용 배지·칩 구현.**
  - `semantic-colors.css`의 `:root`와 `body.awsui-dark-mode` 두 블록에 다음을 같은 순서로 선언한다.
    - `--atlas-tint-<의미>` 22개
    - `--atlas-tint-text-<의미>` 11개(`security-design.md` 2절 표의 hex)
  - `theme-values.ts`에 같은 표(`TINT_THEME_VALUES`: `[변수, 라이트, 다크]`)를 둔다. 판 hex는 `round(bg + 0.14 × (g − bg))`로 계산한 값이다(배경 `#ffffff`·`#161d26`).
  - `colors.ts`: `TINT_TEXT_OWN` 집합(11개), `semanticColor(m)`에 `.tint`·`.tintText` var() 참조. `theme-values.ts`는 가져오지 않는다.
  - `DecisionKindBadge`: R·D 채움 그대로, A·a·RV·자동 엷음.
  - `StatusBadge`: 기본 엷음, `weight?: 'filled' | 'tinted'`, 채움 글자 변수가 없는 의미는 엷음으로 그림. `trace.cannot-judge`는 1px 점선.
  - `DeltaChip`: 엷음 무게. 크게면 상태 말이 보이고, 정보 아이콘 Popover에 정확한 값 줄(메모가 있으면 그 아래 메모 줄)이 있다.
  - 새 `TintedBadge`(의미 기본 `neutral`).
  - `visual-kit.css`: `atlas-badge--tinted`, `atlas-badge--filled`, `atlas-num-cell`. `var()`만 쓴다.
  - 새 문구 `u10.visual.delta.bigUp`·`bigDown`·`exact`(ko·en).
- [x] Step 5. **색·배지·칩 시험.**
  - 바뀌는 기존 시험:
    - `tests/u10-visual-kit/server/semantic-colors.test.ts`: 선언 목록에 판 쌍이 더해진다(단언 수 유지).
    - `tests/u28-visual-polish/server/meaning-colors.test.ts`
    - 배지 시험: `decision-kind-badge`, `status-badge`, `kind-badge`, `feed-group-row`, `trace-tab`, `icons`
    - `DeltaChip.test.tsx`
    - 모두 기대값만 바꾸고 단언 수를 유지한다.
  - 새 `tests/u38-shared-components/server/tint-colors.test.ts`(~8):
    - S3: CSS 두 블록 = `TINT_THEME_VALUES`
    - S4: 판 hex = `tintOf`(시험 도우미)
    - S5: 대비 ≥ 굳힌 최솟값(22 × 2). 글자 hex는 `semanticColor(m).tintText`가 가리키는 변수의 값이다.
    - 같은 hex를 두 번 적은 쌍의 일치
    - R·D 채움 대비
    - `theme-values.ts`를 진입 코드가 가져오지 않음
  - 새 `tests/u38-shared-components/web/badges.test.tsx`(~7): 무게별 스타일, 점선, `weight` 대체, `TintedBadge`, 사람 화면 출처 둘의 모양 같음, `<b>` 글자 그대로(S1).
  - 새 `tests/u38-shared-components/web/delta-chip.test.tsx`(~5): 크게 칩의 상태 말, Popover 정확한 값 줄, 메모와 함께, 기간 표시 자리, 접근 이름.
- [x] Step 6. **페이지 틀과 화면 머리 구현.**
  - `ShellLayout`: `CONTENT_MAX_WIDTH = 1440`을 기본값으로 둔다. 대시보드의 `DASHBOARD_MAX_WIDTH`는 지운다.
  - 새 `src/web/app-shell/PageHeader.tsx`(h1, description, actions, counter).
  - `functional-spec.md` 3절 표의 15곳에 적용한다.
    - 이동 경로 첫 항목을 "대시보드"로 한다(설정 화면).
    - 조직 탐색에 페이지 h1을 두고, 표 머리는 h2로 바꾼다.
    - 프로젝트 상세·인텐트 상세의 h1을 컨테이너 밖으로 옮긴다.
    - 인텐트 목록·추적·문서는 `PageHeader` → `full-page` 표(머리 h2)다.
    - 추적 목록의 쌓기는 `size="l"`이다.
  - 새 설명 8쌍을 각 단위 `messages.ts`(그 단위 접두사)에 둔다. 표 머리 "목록"과 "값 없음" 문구도 더한다.
- [x] Step 7. **페이지 틀 시험.**
  - 바뀌는 기존 시험(8절 표 "폭"·"이동 경로·머리·h1" 줄)은 기대값만 고친다.
  - 새 `tests/u38-shared-components/web/page-header.test.tsx`(~6): 순서, 설명, 행동, 글자 자식(S1), 표 머리 h2.
  - 새 `tests/u38-shared-components/web/page-h1.test.tsx`(~3): S9. 추적 목록 요청 실패, 인텐트 목록 불러오는 중에서 h1 하나.
  - 새 `tests/u38-shared-components/server/descriptions.test.ts`(~2): S2. 새 설명 키 8개의 ko·en 값이 비어 있지 않고 `{`가 없음.
- [x] Step 8. **히어로 카드·스파크라인 구현.**
  - `HeroMetricCard`: 순서, 의미 줄 → 시각 숨김 + `aria-describedby`(testid 그대로).
  - `visual-kit.css`: 히어로 틀 `block-size: 136px`, flex 열, 스파크라인 `margin-block-start: auto`, 보조 한 줄 말줄임.
  - `MetricCard`: 히어로가 아닌 카드는 지금 규칙 그대로다.
  - `Sparkline`:
    - 선 겹은 그대로다.
    - 점 겹은 viewBox 없는 SVG에 `circle cx="%"`로 그린다.
    - 마지막의 비어 있지 않은 값에 `data-last="true"`를 단다.
    - 나머지 점은 `opacity: 0`이고, `:hover`·`:focus-visible` 때 1이다.
    - 틀은 `tabIndex=0`이고 포커스 테두리가 있다.
    - `max-width: 160px`를 지운다.
- [x] Step 9. **히어로·스파크라인 시험.**
  - 바뀌는 기존 시험은 기대값만 고친다: `hero-metric-card`, `metric-card`, `card-replacements`, `hero-slot`(u12·u25), `report-cards`. u18 소유 `MetricCard.tsx`의 새 분기는 u18 시험에 기대값을 더하고, 소유 단위 한정 실행에서 95% 이상을 확인한다.
  - 새 `tests/u38-shared-components/web/hero-card.test.tsx`(~5): 순서(AC6.2.1), 숫자 밖 두 줄, 의미 `aria-describedby`, 스파크라인 없는 상태도 같은 틀.
  - 새 `tests/u38-shared-components/web/sparkline.test.tsx`(~5): 두 겹, 점 수 그대로, 마지막 비어 있지 않은 점 하나만 `data-last="true"`, 속 빈 점, `tabIndex`(S10a).
- [x] Step 10. **표 사용처 구현.**
  - `functional-spec.md` 4절 표대로 한다.
    - 변형 셋을 `full-page`로 바꾼다.
    - 첫 열을 고정한다(인텐트 목록·조직 탐색 1, 추적·비용 순위 2).
    - 숫자 열은 `NumberCell`·`NumberHeader`로 감싼다.
    - 빈 칸은 `cellText`/`EMPTY_CELL`로 바꾼다.
    - 추적 목록 두 상태는 이름 옆 배지 하나 + "—"다. 도입 전은 배지만 엷게 하고 값은 그대로다.
    - 추적 NFR Met 칸은 `GaugeCell`이다.
    - 조직 탐색 "소속" 열은 `wrapLines`, 다른 열은 최소 폭이다.
  - 배지 사용처를 바꾼다. 사람 화면 출처·봇, 설정 샘플, `SelfRepoBadge`는 `TintedBadge`다. 출처 글자의 괄호를 뺀다.
  - 새 `visual/NumberCell.tsx`, `visual/GaugeCell.tsx`.
- [x] Step 11. **표 시험.**
  - 바뀌는 기존 시험(8절 표 "추적 목록"·"다른 표" 줄)은 기대값만 고친다. "추적 정보 없음" 4회는 배지 1회 + "—" 넷으로 바뀌고, ProgressBar 글자는 GaugeCell 글자로 바뀐다. 단언 수는 유지한다.
  - 새 `tests/u38-shared-components/web/tables.test.tsx`(~7): 변형 셋(AC6.4.1), 숫자 칸 클래스, 빈 칸 "—"와 "값 없음", 첫 열 고정 값, 한 줄에 한 번 이유(두 상태), 도입 전 값 그대로.
  - 새 `tests/u38-shared-components/web/gauge-cell.test.tsx`(~4): 한 줄 글자, meter 이름(S8), m = 0, 이름 없는 meter 0건.
- [x] Step 12. **TableViewToggle 구현과 시험.**
  - 새 `visual/TableViewToggle.tsx`: `Button variant="inline-link"`, 글자 전환(`aria-pressed` 없음), `nativeButtonAttributes`의 `aria-controls`, `aria-live` 한 줄, 초점 유지. 문구 넷(ko·en)을 둔다.
  - 새 `tests/u38-shared-components/web/table-view-toggle.test.tsx`(~5): 글자, 키보드 Enter·Space, 초점 유지, `aria-controls`, 알림 한 줄(S10a).
- [x] Step 13. **e2e.**
  - 새 `tests/e2e/u38-shared-components/shared-components.spec.ts`(Chromium channel, 샘플 모드, ~8). 다음을 본다.
    - 15개 화면: 이동 경로 → h1 하나 → 설명(AC6.1.1), axe 0건(라이트·다크), `watchProblems`, `ensureNavigationOpen`
    - 1920px 본문 폭 ≤ 1440(AC6.1.2)
    - 인텐트 목록·추적·비용 순위의 첫 열 고정과 가로 스크롤(AC6.1.3)
    - 히어로 카드 높이 같음·≤ 136(900·1280·1600 × ko·en, AC6.2.3)
    - 스파크라인 폭 100%·32px·맨 아래, 포커스 때 점 opacity 1과 테두리 2px(AC6.2.2, S10b)
    - 추적 목록 한 줄에 이유 하나(AC6.4.2)와 게이지 한 줄(AC6.4.3)
    - 1440px 조직 탐색 "소속" 열(AC6.4.4)
  - 바뀌는 기존 e2e는 기대값만 고친다. 대상은 `u24` 폭 ≤ 1280 → ≤ 1440, `u25` 카드 높이 144 → 136·"+2685%" → "크게 늘어남", 추적·머리 명세다.
- [x] Step 14. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌린다. 새 두 파일과 소유 단위 두 경로(u22·u18)가 95% 이상인지 본다.
  - `npm run lint`(경계 메시지 47개 그대로)를 돌리고, `npm run verify`를 끝까지 돌린다.
  - 진입 측정 2(판·부품만 넣은 뒤, Step 4·10 뒤)와 측정 3(다 넣은 뒤)은 Node 26·22로 잰다. 판정은 Node 22다.
    - 증가가 +2,500B 이하면 진행한다.
    - 넘으면 쓰지 않는 판 변수와 같은 값의 다크 덮어쓰기를 지운다. 그 뒤 +3,500B 이하면 진행하고 이유를 적는다.
    - 그래도 넘거나 709,610B를 넘으면 멈추고 묻는다.
  - 카드 높이가 136을 넘으면 올리지 않고 멈추고 묻는다.
- [x] Step 15. **문서·추적.**
  - `code-summary.md`에 다음을 적는다.
    - 결정과 편차
    - 진입 측정 세 지점(Node 26·22)과 문구 몫, 청크 경로 전/후
    - 카드 높이 실측, 판 대비 최솟값(굳힌 값)
    - 경로 커버리지 실측(새 두 파일, u22·u18 경로)
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - `<Table` 대조 결과
    - PATH_TARGETS 55 → 57
    - 범위 밖: TableViewToggle 걸기는 U39~U42, 단계 띠는 U40, 내보내기는 U41, 기여 배지는 U42, 절감 "(추정)"은 U39, 심각도 배지
  - `source-manifest.json`과 `traceability.json`(AC6.x·BR38x·NFRx.38y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

대상은 `functional-spec.md` 8절 표의 파일 전부다(폭, 이동 경로·머리·h1, 추적 목록, 다른 표, 배지 무게, 판 색 선언 목록, 히어로·스파크라인·칩, 게이지). 여기에 `tests/u10-visual-kit/server/vitest-config.test.ts`(PATH_TARGETS 55 → 57)를 더한다. 표 밖에서 바뀌는 시험이 나오면 먼저 세고 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | NFR9.381, NFR5.382, 기준선 |
| 2·3 | US6.2(AC6.2.4·AC6.2.5) — BR386.3·386.4, US6.4(AC6.4.2·AC6.4.3 일부) — BR384.3·384.5, NFR9.381·9.382 |
| 4·5 | US6.3(AC6.3.1~AC6.3.3) — BR385.1~385.3, NFR3.382·3.383, NFR2.383, NFR8.383 |
| 6·7 | US6.1(AC6.1.1·AC6.1.2) — BR381.1~381.3, NFR3.381·3.387, NFR2.382, NFR4.381 |
| 8·9 | US6.2(AC6.2.1~AC6.2.3) — BR386.1·386.2, NFR3.384·3.385 |
| 10·11 | US6.1(AC6.1.3), US6.4(AC6.4.1~AC6.4.4) — BR381.4, BR384.1~384.6, BR385.2 |
| 12 | BR387.1(TableViewToggle), NFR3.384 |
| 13 | 모든 e2e AC, NFR3.381 |
| 14·15 | NFR8.381·8.382, NFR12.381, 추적 의무 |

## Assumptions & Open Questions

- [assumption] 진입 증가는 어림 약 2,400B로 목표 +2,500B 근처다. 화면 설명이 한글이라 문구 몫이 더 클 수 있다. 구간 규칙을 따른다.
- [assumption] 카드 내용 합 132px는 틀 136px 안이다. 실측이 넘으면 멈추고 묻는다.
- [assumption] 특이점·거버넌스 심각도 배지는 두 무게 표 밖이다(FD 가정). Build and Test 캡처 때 요청자가 확인한다.
- [assumption] "17개 화면"은 관찰 캡처의 수이고, 시험 대상은 경로 15개다.
