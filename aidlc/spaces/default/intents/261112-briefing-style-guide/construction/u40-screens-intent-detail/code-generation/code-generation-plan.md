# 코드 생성 계획 — u40-screens-intent-detail

## Summary

- Builds: 인텐트 상세 화면을 스타일 가이드대로 바꾼다.
  - **머리:** 키-값 4열(상태 · 플랜 · 현재 단계 · 시작) 아래에 페이즈 다섯의 가로 단계 띠(색 점 + 이름 + 상태 글자)를 둔다. 머리 카드는 1440×900에서 135px 이하다. 조직 탐색 상세 판도 같은 부품이라 함께 바뀐다.
  - **요약 탭:** KPI 줄 하나(경과 · 대기 · 비용 · 사람 결정 · 지렛대 · 추적)를 그린다. 칸마다 metric 숫자와 두 줄 고정 보조 줄이 있다. 참여자는 사람 결정 칸의 보조 줄이다. 지렛대의 규모 글자는 KPI 줄 아래 한 줄이고(NFR 설계 Q1 A), 추적 탭 링크는 추적 칸 라벨이다. 칸은 불러오는 중·없음·실패에도 그려져, 응답 전/후 줄 높이가 같다. 버전 줄은 굵지 않다.
  - **타임라인 탭:** 간트 몸통을 새 지연 청크 `gantt`로 뺀다(NFR 요구 Q1 A). 머리(h2·선택 안내·[선택 해제]·표 전환)는 진입에 남는다. 범례는 차트 아래이고 페이즈 색을 쓴다. 펼침은 Cloudscape 아이콘이고, "표로 보기"는 `TableViewToggle`이다.
  - **의사결정 탭:** 축 눈금은 가운데 셋이고 꼴은 범위에 따른다. 세로 점선을 없애고 라벨 줄 짧은 눈금을 둔다. `TableViewToggle`을 쓴다. 피드 줄은 굵지 않고 시각이 오른쪽에 있다. 묶음 개수는 칩이다.
  - 근거: BR401~BR404(변경 줄 포함), US9.3 AC9.3.1~AC9.3.5, US9.4 AC9.4.1~AC9.4.3, US9.5 AC9.5.1~AC9.5.4, US9.6 AC9.6.1~AC9.6.5, FR9.1·FR9.3, NFR 요구 Q1 A, NFR 설계 Q1 A.
- Touches:
  - app-shell: 새 `visual/phase-progress.ts`, `visual/MetricCard.tsx`, `visual/visual-kit.css`
  - web-u1: `IntentDetailHeader.tsx`, 새 `PhaseStrip.tsx`, u1 CSS·`messages.ts`
  - web-u4: `timeline/GanttTimeline.tsx`(머리), 새 `timeline/GanttBody.tsx`, 새 `timeline/gantt.css`, `timeline/gantt-groups.ts`, `SummaryTab.tsx`, `format.ts`, `feed/DecisionFeed.tsx`, `feed/FeedGroupRow.tsx`, 새 `graph/axis-ticks.ts`, `graph/layout.ts`, `graph/DecisionGraph.tsx`, `graph/LazyDecisionGraph.tsx`(문구 키 이름만), `u4.css`, `messages.ts`
  - web-u3: `slots.tsx`(`SLOT_OWNERS`에 `intent.detail.leverage`)
  - web-u9: `TraceSummaryLine.tsx`, `tree-model.ts`, `messages.ts`
  - web-u10: `LeverageLine.tsx`, `insights-view.ts`, `boundary.tsx`, `register.ts`, `messages.ts`
  - web-u6: `slots/GovernanceSlots.tsx`(`IntentVersion`)
  - 설정: `vite.config.ts`(청크 `gantt`), `scripts/check-bundle.mjs`(`GANTT_CHUNK`), `vitest.config.ts`(include, PATH_TARGETS 69 → 71)
  - 새 시험 `tests/u40-screens-intent-detail/web/`, e2e 명세 1, 옮기는 기존 시험(아래 표)
- Tests: 새 단위·화면 시험 약 70개(순수 셋 ~20, MetricCard ~5, 머리·단계 띠 ~8, KPI·칸 상태 ~14, 간트 ~10, 그래프·피드 ~10, 문구 ~3), e2e 1명세(~8). 기존 시험은 기대값만 바꾸고 단언 수를 유지한다(아래 표).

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

- 데이터 모델·API·데이터 접근: 해당 없음. 서버·계약 응답·저장소를 바꾸지 않는다(화면 자리 id 하나만 더함, C59 변경 메모).
- 비즈니스 로직(순수): `phase-progress.ts`(페이즈 맞춤), `axis-ticks.ts`(축 눈금), `tree-model.ts` `summaryCell`, `insights-view.ts` `leverageCell`
- 화면: 머리·단계 띠, MetricCard, 요약 탭 KPI 줄과 칸 셋(지렛대·추적·버전), 간트 머리/몸통, 그래프, 피드

러너는 기존 Vitest(server·web)와 Playwright다. 기준은 기능 설계(`rules.md` BR401~BR404와 `change:` 줄, `functional-spec.md` 2~6절, `frontend-components.md`), NFR 요구 셋, NFR 설계 셋(`performance-design.md`, `security-design.md`, `logical-components.md`), 인프라 설계 `cicd-pipeline.md` 2·3절이다. 검토 지적과 반영은 `construction/{functional-design,nfr-requirements,nfr-design,infrastructure-design}/memory.md`에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(2,988개, 97.17%인지), `npm run test:e2e`(212개), `npm run build` 뒤 check-bundle(Node 26, `npx -y node@22 scripts/check-bundle.mjs`, `npx -y node@24 scripts/check-bundle.mjs`). 진입 "전"은 Node 22·24 707,177B다.
  - `grep -c "message:" eslint.config.js`(52), PATH_TARGETS 개수(69)를 센다.
  - 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 단언 수를 센다.
  - **머리 카드 높이 기준선:** 샘플 서버를 띄우고 Playwright 일회용 명세로 1440×900에서 `IntentDetailHeader`의 Container 높이를 잰다. 명세는 `.aidlc-scratch/`에 두고 재고 나서 지운다. 값은 코드 요약에 적는다.
  - **다섯 밖 페이즈 이름 확인:** `demo/` 아래 기록과 이 저장소 기록의 `## Phase Progress` 이름을 모은다. 다섯 밖 이름이 있으면 코드 요약에 적고 요청자에게 알린다.
  - **사용처 확인:** `u9.summary.text`·`textNotYet`·`u9.summary.link`, `u4.gantt.tableHide`, 그래프 SegmentedControl 두 낱말, `u4.graph.retry`, `useValueInsights`가 같은 키로 요청을 나눠 쓰는지, U9 `useLoad`에 다시 불러오기가 있는지 본다.
  - **러너 설정:** `vitest.config.ts` server 프로젝트에 `tests/u40-screens-intent-detail/web/**/*.test.ts`(순수 `.ts` 시험, U27 선례)를 더한다. web 프로젝트는 `**/*.test.tsx`로 이미 잡는다. `.ts`·`.tsx` 시험이 각각 실제로 잡히는지 첫 시험을 쓴 뒤 확인한다. 빈 폴더에서는 "no test files"다.
- [x] Step 2. **간트 나누기 뼈대와 진입 측정 1.** 모양은 아직 바꾸지 않는다.
  - `vite.config.ts`: `isGanttModule`(`/u4-decisions-time/timeline/` 안이고 `/timeline/GanttTimeline.tsx`가 아닌 모듈), 그룹 `gantt`(`priority: -2`, `includeDependenciesRecursively: false`).
  - `scripts/check-bundle.mjs`: `GANTT_CHUNK = 'gantt'`, `GANTT_LIMIT_BYTES = 16_384`, `CHART_CHUNKS`에 더함.
  - `GanttTimeline.tsx`(머리, 진입): `u4-timeline` 감싸개, Container + Header(h2 `u4-gantt-title`, 선택 안내, [선택 해제], 지금 표 단추), 몸통 감싸개 `div#u4-gantt-body` 안의 `LazyPlace`(`load`를 감싸 부른 횟수를 ref에 셈, 시험 id `u4-gantt-loading`·`u4-gantt-failed`, `errorLog` `u4-gantt-failed`).
  - 새 `GanttBody.tsx`(청크): 지금 `GanttChart`와 도우미, `buildGanttRows` 모델, 빈 상태, 표 보기.
  - CSS: 간트 전용 규칙과 변수 둘을 `timeline/gantt.css`로 옮긴다. `.u4-gantt-tooltip*`, `.u4-feed-group*`는 `u4.css`에 남긴다. `FeedGroupRow`는 새 `.u4-feed-group-toggle`(지금 `.u4-gantt-group-toggle` 규칙 전체 + `:focus-visible`, 굵기만 normal)을 쓴다.
  - **진입 측정 1:** build + check-bundle(Node 26·22·24). 진입 감소 바이트와 `gantt` 청크 경로를 잰다. 감소가 2,000B보다 작으면 원인을 재서 요청자에게 알린다(NFR8.403).
  - 타임라인을 여는 기존 화면·e2e 시험(Step 9·11의 표)을 이 시점에 한 번 돌려, 청크 기다림 때문에 깨지는 곳을 먼저 찾는다.
- [x] Step 3. **순수 넷 구현과 시험.**
  - 새 `app-shell/visual/phase-progress.ts`: `PHASE_IDS`, `canonicalPhase(name)`, `phaseStripModel(phaseProgress)` → `{ items, dropped }`(없음 = Skipped, 모르는 상태 = Pending). `gantt-groups.ts`가 `canonicalPhase`를 쓰게 바꾼다.
  - 새 `u4-decisions-time/graph/axis-ticks.ts`: `axisTicks(a, b, x, lang)` → ¼·½·¾ 눈금 `{ x, label, title }`. 48시간 이상이면 날짜, 미만이면 시각, 미만인데 날짜가 바뀌면 날짜+시각이다. 겹침은 `labelWidth`로 판정하고, 겹치면 ½만 남긴다.
  - `u9-traceability/tree-model.ts`: `summaryText` → `summaryCell(gauges, brokenCount, traceState)` → `{ top, rest }`.
  - `u10-value-insights/insights-view.ts`: `leverageCell(leverage, t, lang)` → `{ multiplier, hours } | null`(`leverageText` 옆, 같은 검사).
  - 시험: `tests/u40-screens-intent-detail/web/phase-progress.test.ts`(~8), `axis-ticks.test.ts`(~8). U9 `tree-model` 시험의 `summaryText` 단언을 `summaryCell`로 옮긴다(단언 수 유지 이상). U24 `insights-view` 시험에 `leverageCell` ~4를 더한다.
  - `vitest.config.ts` PATH_TARGETS 69 → 71(두 새 파일, 소유 `u40-screens-intent-detail`), `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값.
  - 경로: `npx vitest run --coverage tests/u40-screens-intent-detail`로 두 새 파일 ≥ 95%. 소유 단위 단독 실행(U17 `gantt-groups.ts`, U9 `tree-model.ts`, U24 `insights-view.ts`) ≥ 95%.
- [x] Step 4. **MetricCard.**
  - `numberSize?: 'display' | 'metric'`, `secondaryLines?: number`. `metric`이면 루트에 `.atlas-metric--metric`, 숫자 `span`에 `testids.value`, 단위 `span`은 그 형제다. `secondaryLines`면 보조 줄 자리를 그 줄 수로 고정하고 `-webkit-line-clamp`로 자른다(보조 줄이 없어도 자리를 둠). 속성이 없으면 DOM이 지금 그대로다.
  - `visual-kit.css`: 새 규칙은 `@container (max-width: 211px)` 블록 뒤에 둔다. 값은 토큰만 쓴다.
  - 시험: U18 시험 폴더(`tests/u18-metric-cards-dashboard/web/`)에 분기 단언 ~5를 더한다. U18 단독 실행 ≥ 95%.
- [x] Step 5. **머리와 단계 띠.**
  - `IntentDetailHeader.tsx`: `KeyValuePairs columns={4}`(상태 · 플랜 · 현재 단계 · 시작). 아래에 `PhaseStrip`. Container 감싸개 `data-testid="intent-detail-header-card"`.
  - 새 `PhaseStrip.tsx`: `ul aria-label`(단계 진행), `li`마다 `aria-hidden` 묶음(색 점 `var(--atlas-g-phase-<id>)`, 이름 `u10.visual.meaning.phase.<id>`, 글자 ✓ — ●)과 `.atlas-visually-hidden` 글자 "<페이즈>: <상태>"(`u1.phase.*`). 좁으면 `flex-wrap`이다. 빈 맵이면 "—"다.
  - u1 CSS·문구(ko·en). 머리 카드 높이가 135px를 넘으면 BR401.4의 줄이는 순서를 따른다.
- [x] Step 6. **요약 탭 KPI 줄과 칸 셋.**
  - `SummaryTab.tsx`: `ColumnLayout variant="text-grid" columns={n} minColumnWidth={160}`. 칸은 경과 · 대기 · [비용] · 사람 결정(보조 줄 참여자, `u4-summary-participants`) · [`intent.detail.leverage`] · [`intent.detail.traceSummary`]다. 모든 칸에 `numberSize="metric"`과 `secondaryLines={2}`를 준다. 줄 아래에 `intent-summary.extra-line`(규모 줄), 그 아래 `intent.detail.version`이 온다. `format.ts`에 경과·대기의 숫자 부분과 단위를 나누는 함수를 둔다(`u4.hours.elapsed`는 그대로 둔다).
  - U3 `slots.tsx` `SLOT_OWNERS`에 `intent.detail.leverage`(U10)를 더한다.
  - U9 `TraceSummaryLine.tsx`: 칸 모양이다. 라벨은 링크다(값이 있을 때, `testids.link = 'u9-summary-link'`). 숫자 top + 단위 `u9.summary.topUnit`, 보조 줄 `u9.summary.rest`/`restNotYet`이다. 불러오는 중은 칸 모양 스켈레톤, 없음 `u9.none`, 실패 `u9.failed` + [다시 시도]다(다시 시도 표시가 있을 때만 라벨로 포커스).
  - U10: `register.ts`에 `intent.detail.leverage` → 지렛대 칸 자리(`boundary.tsx` `PlaceKind 'cell'`), `intent-summary.extra-line` → 규모 줄 자리를 둔다. `LeverageLine.tsx`(청크)에 지렛대 칸(라벨, ×n 또는 "—", 보조 줄 시간 글자, 404 "정보 없음", 실패 + [다시 시도])과 규모 줄(규모가 없으면 그리지 않음)을 둔다. C40 요청은 하나다.
  - U6 `IntentVersion`: `Box variant="strong"` → `Box color="text-body-secondary"`.
  - 새 문구 ko·en(logical-components.md 1절 목록). 쓰지 않게 된 `u9.summary.text`·`textNotYet`(·`link`)를 지운다.
- [x] Step 7. **머리·요약 탭 화면 시험과 시험 이동.**
  - `tests/u40-screens-intent-detail/web/`
    - `header.test.tsx`(~8): 칸 넷·순서·값, 단계 띠 다섯·글자·화면 읽기 글자 하나·색 토큰, classic 표본(건너뜀), 빈 맵, 다섯 밖 이름이 DOM에 없음, ko·en.
    - `summary-kpi.test.tsx`(~14): 칸 순서·수가 등록으로 정해짐(응답 전/후 같음), 칸마다 불러오는 중·없음·실패, 숫자 metric·단위 형제, 보조 줄 두 줄 자리, 참여자 보조 줄, 지렛대·규모 줄 나뉨, C40 요청 1회, 추적 라벨 링크·목적지, not-yet, 다시 시도 포커스(누를 때만), 버전 줄 굵기 없음.
    - `messages.test.ts`(~3): 새 문구 ko·en 쌍, 자리 채움 이름.
  - 옮기는 기존 시험은 기대값만 고친다(아래 표의 머리·요약·지렛대·추적·버전 묶음).
- [x] Step 8. **간트 몸통 모양.**
  - `GanttBody.tsx`: 범례는 차트 아래다. 순서는 나온 페이즈(색 점 + 이름) → 기타(있을 때) → 승인 대기 → 진행 중이다. 묶음 머리·단위 펼침은 Cloudscape `Icon caret-down-filled`/`caret-right-filled`이고, 묶음 머리에 색 점(기타는 중립)을 둔다. 표 보기일 때 차트는 `hidden`, 표는 보일 때만 그린다. 다시 시도로 그려지면(셈 ≥ 2) 제목 `span`(`tabIndex={-1}`)으로 포커스한다.
  - `GanttTimeline.tsx`: 표 단추 → `TableViewToggle`(`controls="u4-gantt-body"`).
  - 문구: `u4.graph.retry` → `u4.retry`(그래프와 함께 씀), `u4.gantt.legend.approval` 추가, `u4.gantt.tableHide` 지움.
- [x] Step 9. **그래프·피드.**
  - `layout.ts`·`DecisionGraph.tsx`: 눈금을 `axisTicks`로 바꾸고 `<text>` 안에 `<title>`을 둔다. 세로 점선 `line`을 라벨 줄의 8단위 실선(y 12→20)으로 바꾼다. `SegmentedControl` → `TableViewToggle`.
  - `DecisionFeed.tsx` `RowHeader`: `Box fontWeight="normal"` 안의 grid(열 `auto auto 1fr auto`, U37 간격 토큰)에 배지 → 사람 → 단계(보조 색) → 시각(오른쪽)을 둔다.
  - `FeedGroupRow.tsx`: 개수 `TintedBadge`(중립), `Icon`, 클래스 `u4-feed-group-toggle`.
- [x] Step 10. **간트·그래프·피드 화면 시험과 시험 이동.**
  - `tests/u40-screens-intent-detail/web/`
    - `gantt.test.tsx`(~10): 지연 자리 불러오는 중·실패·다시 시도 뒤 포커스(첫 불러오기에는 없음), 머리가 불러오는 중에도 있음, 범례 순서·색·기타 있음/없음, 아이콘 이름·`aria-expanded`, 표 전환(차트 숨김·상태 유지·함께 안 보임), 기타 묶음 중립, 시연 장면 6 청크 실패(`onMissing`), 콘솔 인자.
    - `graph-feed.test.tsx`(~10): 세로 점선 0·라벨 줄 눈금, 눈금 `title`, 표 전환, 피드 머리 순서·계산 굵기 400·배지 무게, 묶음 칩·굵기·아이콘.
    - `css-split.test.ts`(~2): 진입 CSS(`u4.css`)에 간트 전용 클래스가 없고 `u4-gantt-tooltip`·피드 클래스가 있음, `gantt.css`가 토큰만 씀(U37 정적 시험도 녹색).
  - check-bundle 시험: `gantt` 청크 줄(U37 `check-bundle-graph.test.ts` 방식). `CHART_CHUNKS` 길이 단언이 있으면 기대값을 고친다.
  - 옮기는 기존 시험(아래 표의 간트·그래프·피드 묶음과 U46 `intent-detail.test.tsx`의 `findByTestId`, `u4-gantt-table-toggle` → `u4-timeline` 안의 `table-view-toggle-button`).
- [x] Step 11. **e2e.**
  - 새 `tests/e2e/u40-screens-intent-detail/intent-detail.spec.ts`(Chromium channel, 4781, ~8). 언어·테마는 `GET /settings` 가짜 응답과 `PUT /settings` 가로채기로 바꾼다(U39 명세 방식, 서버 설정 그대로). `watchProblems`를 쓴다.
    - B1: 1440×900 머리 카드 높이 ≤ 135px, 단계 띠 한 줄, KPI 여섯 칸 한 줄, 보조 줄 자르기 없음(ko), axe 라이트·다크.
    - B2: 지렛대 500 + 추적 없음 한 화면, axe 라이트·다크.
    - B3: 타임라인 탭 누름 → 첫 막대 ≤ 2초, 막대 ≥ 12px·페이즈 토큰, 범례 아래·12px, 키보드 펼침, 표 전환, axe 라이트·다크.
    - B4: 의사결정 탭을 먼저 연다(간트 청크 전). 그래프 툴팁 스타일, 눈금 상자 겹침 없음, 세로 점선 없음, 피드 펼침·칩, 표 전환, axe 라이트·다크.
    - B5: 조직 탐색 상세 판 머리(좁은 폭, 단계 띠 줄넘김), axe 라이트·다크.
    - B6: `**/assets/gantt-*.js`를 붙잡은 동안 불러오는 중 상태, axe 한 번.
    - 재기: 900px KPI 줄넘김·자르기 없음(en), 지렛대·추적 응답을 늦춘 KPI 줄 높이 차이 0.
  - 옮기는 e2e(아래 표). 단언 수를 유지한다.
  - 명세 항목별 시간 합을 잰다. 합에 U39의 CI/로컬 비를 곱한 값이 60초를 넘으면 푸시 전에 겹치는 확인을 화면 시험으로 옮겨 줄인다(cicd-pipeline.md 2절).
- [x] Step 12. **진입 측정 2(다 넣은 뒤).**
  - Node 26·22·24로 잰다. 판정은 Node 22·24 진입 ≤ 707,677B다.
  - 넘으면 NFR8.403 순서로 줄인다. (1) 쓰지 않게 된 문구 키 지우기, (2) 단계 띠 글자 아이콘은 이미 씀, (3) 피드를 지연 청크로 뺄지 요청자에게 묻는다.
  - `gantt` ≤ 16,384B, `decision-graph`·`value-insights` ≤ 30,720B, 정적 도달 없음.
- [x] Step 13. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌린다. 새 순수 파일 둘 ≥ 95%, 소유 단위 단독 실행 넷(U17·U9·U24·U18) ≥ 95%.
  - `npm run lint`(경계 52 그대로), `npm run typecheck`, `npm run demo:audit:check`, `npm run verify`를 끝까지 돌린다.
- [x] Step 14. **문서·추적.**
  - `code-summary.md`에 적을 것:
    - 결정과 편차
    - 진입 측정 1·2(Node 22·24, 참고 Node 26), `gantt` 청크 바이트, 남은 여유와 뒤 단위 몫 표
    - 머리 카드 높이 기준선과 새 높이, 1440·900px KPI 칸 폭과 자르기 없음
    - 경로 커버리지(새 둘, 소유 단위 넷)
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 다섯 밖 페이즈 이름 확인 결과
    - CI 어림: e2e 명세 항목별 시간 합과 CI/로컬 비, 새 Vitest 파일 시간 합(기준 U39 푸시 43784589617)
  - `source-manifest.json`과 `traceability.json`(AC9.3.1~AC9.6.5·BR401~BR404·NFRx.40y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다. 경로를 하나씩 지정하고, `git diff --cached`와 `git status`의 `??`를 대조하고, 두 커밋을 한 번에 푸시한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 머리 | `tests/u14-polish-fixes/web/detail-header.test.tsx`, `tests/u1-walking-skeleton/web/tree.test.tsx`, `tests/u2-ingestion/web/first-run-i18n.test.tsx`, `tests/u19-explorer-master-detail/web/explorer-master-detail.test.tsx`, e2e `tests/e2e/{u1-walking-skeleton/skeleton,u14-polish-fixes/polish,u3-hierarchy-people/hierarchy,u4-decisions-time/decisions,u38-shared-components/shared-components,u19-explorer-master-detail/explorer}.spec.ts` |
| 요약 탭 숫자 | `tests/u11-intent-detail/web/summary-tab.test.tsx`, `tests/u4-decisions-time/web/detail.test.tsx`, `tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx`, e2e `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts` |
| 지렛대 | `tests/u24-value-dashboard/web/{cards,dashboard-layout}.test.tsx`, `tests/u24-value-dashboard/server/insights-view.test.ts`(또는 그 순수 시험 파일), e2e `tests/e2e/u24-value-dashboard/value-dashboard.spec.ts` |
| 추적 | `tests/u9-traceability/web/summary-line.test.tsx`, U9 `tree-model` 시험, `tests/u26-trace-before/web/unknown-fallback.test.tsx`, `tests/u20-trace-chain/web/not-yet-surfaces.test.tsx`, e2e `tests/e2e/{u9-traceability/trace,u6-governance/governance}.spec.ts` |
| 버전 | `tests/u6-governance/web/slots.test.tsx` |
| 페이즈 맞춤 | `tests/u17-gantt-plugin-stages/web/gantt-groups.test.ts` |
| 간트·타임라인 탭 | `tests/u11-intent-detail/web/{gantt,detail-tabs,router-guard}.test.tsx`, `tests/u17-gantt-plugin-stages/web/gantt-plugin-stages.test.tsx`, `tests/u46-empty-states/web/intent-detail.test.tsx`, `tests/u7-demo/web/highlight.test.tsx`, `tests/u32-anomalies/web/app-path.test.tsx`, e2e `tests/e2e/{u11-intent-detail/detail-tabs,u17-gantt-plugin-stages/gantt,u46-empty-states/empty-states,u21-polish-spread/spread-polish,u32-anomalies/anomalies,u7-demo/demo}.spec.ts` |
| 그래프 | `tests/u4-decisions-time/web/{graph,layout}.test.*`, `tests/u11-intent-detail/web/{graph-zoom,graph-a11y}.test.tsx`, `tests/u27-feed-graph/web/graph-labels.test.tsx`, `tests/u37-style-foundation/web/lazy-decision-graph.test.tsx`, e2e `tests/e2e/u27-feed-graph/feed-graph.spec.ts` |
| 피드 | `tests/u27-feed-graph/web/{decision-feed-groups,feed-group-row,feed-groups}.test.*`, `tests/u11-intent-detail/web/feed-default.test.tsx`, `tests/u14-polish-fixes/web/kind-badge.test.tsx` |
| MetricCard | `tests/u18-metric-cards-dashboard/web/` 안의 MetricCard 시험 파일들 |
| 설정·묶음 | `tests/u10-visual-kit/server/vitest-config.test.ts`, `tests/u37-style-foundation/server/check-bundle-graph.test.ts`, `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` |

표 밖에서 바뀌는 시험이 나오면 먼저 세고 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, BR401.4(기준선), NFR8.401, NFR9.401·9.403 |
| 2 | NFR8.402·8.403·8.406, NFR3.407·3.408, NFR2.402·2.404 |
| 3 | BR401.2·401.3, BR404.1, BR402.3·402.4, NFR9.401, NFR2.401 |
| 4 | BR402.6, NFR1.402 |
| 5 | US9.3(AC9.3.1~AC9.3.5) — BR401.1~401.4, NFR3.403 |
| 6·7 | US9.4(AC9.4.1~AC9.4.3) — BR402.1~402.7, NFR1.402, NFR3.402, NFR4.401, NFR5.401, NFR6.401 |
| 8 | US9.5(AC9.5.1~AC9.5.4) — BR403.1~403.4, NFR3.408 |
| 9·10 | US9.6(AC9.6.1~AC9.6.5) — BR404.1~404.6, NFR3.405·3.406, NFR8.406 |
| 11 | AC9.3.2, AC9.4.1, AC9.5.2~AC9.5.4, AC9.6.2~AC9.6.4, NFR1.401·1.402, NFR3.401·3.402·3.407, NFR9.402 |
| 12 | NFR8.401·8.403·8.404·8.405 |
| 13·14 | NFR9.401, NFR11.401, NFR12.401, 추적 의무 |

## Assumptions & Open Questions

- [assumption] 간트를 빼면 진입이 2,000B 넘게 줄어든다는 어림은 파일 하나씩 잰 크기에서 나왔다. Step 2에서 실제로 잰다. 덜 줄면 요청자에게 알린다.
- [assumption] e2e 증가 어림은 약 49초다. CI/로컬 비를 곱해 60초를 넘으면 푸시 전에 줄인다.
- [assumption] KPI 칸 보조 줄은 1440·900px, ko·en에서 두 줄 안에 든다(어림). e2e가 자르기 없음을 확인한다. 실제로 잘리면 코드 요약에 적고, 문구를 줄일지 요청자에게 묻는다.
- [assumption] U9 `useLoad`에 다시 불러오기가 없으면, 키에 시도 번호를 붙여 다시 부른다(Step 1에서 확인).
