# 코드 생성 계획 — u39-screens-shell-dashboard

## Summary

- Builds: 상단 표시줄과 대시보드를 스타일 가이드대로 바꾼다.
  - **상단 표시줄:** 1024px 미만이면 접히고 900px 이상에서는 늘 한 줄이다. 좁은 모양에서는 데이터 모드 스위치와 "읽지 못한 기록"이 설정 메뉴로 들어가고, [설정]에 개수 배지가 붙는다. 한 단위가 항목을 여럿 등록할 수 있다(`topBarItems`).
  - **샘플 안내:** 꽉 찬 파란 줄이 없어진다. "샘플" 옆 정보 단추가 Popover로 안내를 열고, 처음 한 번만 본문 맨 위에 닫을 수 있는 `Alert`가 보인다. 닫은 기록은 localStorage에 둔다.
  - **대시보드:** 순서가 리드 → 히어로 → 자세한 숫자(접힘) → [최근 의사결정 8 | 감사 가능성 4] → [조직 목록 8 | 절감 추정 4]가 된다.
  - **대시보드 세부:** 요약 줄을 없애고 "조직 탐색 →"을 조직 목록 머리로 옮긴다. 히어로 제목을 시각 숨김으로 하고 "표로 보기"를 `TableViewToggle`로 바꾼다. 최근 의사결정은 SG-38 줄 구조다. 절감 금액은 metric 크기와 엷은 배지다. 시연 장면 1은 조직 목록을 강조한다. README도 고친다.
  - 근거: BR391~BR396, US9.1 AC9.1.1~AC9.1.5, US9.2 AC9.2.1~AC9.2.6, FR6.1·FR9.1·FR9.2.
- Touches:
  - app-shell: `registry.ts`, 새 `top-bar-items.ts`, 새 `use-top-bar-narrow.ts`, `ShellLayout.tsx`, `top-bar.css`, `messages.ts`(LC1~LC3)
  - web-u2: `TopBar.tsx`, `u2.css`, `messages.ts`(LC4)
  - web-u3: `u3.css`, `Dashboard.tsx`, `DetailedNumbers.tsx`, `slots.tsx`, `OnboardingCard.tsx`, `messages.ts`, `SummaryLine.tsx`(지움)(LC5·LC9·LC16)
  - web-u7: 새 `SampleInfoButton.tsx`, 새 `sample-notice-storage.ts`, `SampleNotice.tsx`, `guide-state.tsx`, `register.ts`, `scenes.ts`, `messages.ts`, `u7.css`(LC6~LC8)
  - web-u8: `HeroSlot.tsx`, `messages.ts`(조건부 `hero-table/`)(LC10)
  - web-u4: `slots/NumberSlots.tsx`, `u4.css`(LC11)
  - web-u10: `register.ts`, `boundary.tsx`, `SavingsCard.tsx`(LC12)
  - README(LC13), `vitest.config.ts`(조건부 `vite.config.ts`·`scripts/check-bundle.mjs`)(LC14)
  - 새 시험 `tests/u39-screens-shell-dashboard/{server,web}/`, e2e 명세 1, 옮기는 기존 시험(functional-spec.md 5절 표)
- Tests: 새 단위·화면 시험 약 75개(순수 둘 ~14, 대비 ~2, 문구 ~3, 폭 훅 ~6, 셸 ~8, U2 ~10, U7 ~10, 대시보드 ~10, 히어로 ~5, 최근 의사결정 ~4, 절감 ~3), e2e 1명세(~14). 기존 시험은 기대값만 바꾸고 단언 수를 유지한다(아래 표).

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

해당하는 층은 넷이다.

- 데이터 모델·API: 해당 없음. 서버와 계약을 바꾸지 않는다.
- 데이터 접근(브라우저 저장소): `sample-notice-storage.ts`
- 비즈니스 로직(순수): `top-bar-items.ts`(상단 항목 합치기·정렬)
- 화면: 셸 상단 표시줄·알림, U2 상단 조작, U7 정보 단추·안내·시연 장면, U3 대시보드·첫 실행 안내 포커스, U8 히어로, U4 최근 의사결정, U10 자리·절감 카드

러너는 기존 Vitest(server·web)와 Playwright다. 기준은 기능 설계(`rules.md` BR391~BR396, `functional-spec.md` 2~6절, `frontend-components.md`), NFR 설계 셋(`performance-design.md`, `security-design.md`, `logical-components.md`의 LC1~LC16), 인프라 설계 `cicd-pipeline.md` 2·3절이다. 검토 지적과 반영은 `construction/{functional-design,nfr-requirements,nfr-design,infrastructure-design}/memory.md`에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(2,906 통과 + 2 건너뜀 = 2,908, 97.2%인지), `npm run test:e2e`(199개), `npm run build` 뒤 check-bundle(Node 26과 `npx -y node@22 scripts/check-bundle.mjs`). 진입 측정 1은 U33 뒤 Node 22 705,405B다.
  - `grep -c "message:" eslint.config.js`(52), PATH_TARGETS 개수(67)를 센다.
  - 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 단언 수를 센다.
  - 러너 설정: `vitest.config.ts`에 server include `tests/u39-screens-shell-dashboard/server/**/*.test.ts`, web include `tests/u39-screens-shell-dashboard/web/**/*.test.tsx`를 더한다.
  - 단위 한정 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다.
- [x] Step 2. **뼈대와 진입 측정 2.**
  - `registry.ts`: `UnitRegistration.topBarItems?`, `ShellNotice = FlashbarProps.MessageDefinition & { placement? }`(SC-6).
  - 새 `top-bar-items.ts`(순수): `topBarEntriesOf(registrations)`(순서 → 등록 순서 → 배열 순서).
  - 새 `use-top-bar-narrow.ts`: 모듈 수준 `subscribe`·`getSnapshot`, 지연 생성한 `MediaQueryList`, 안전한 기본 false, 시험 전용 초기화 내보내기(performance-design.md 3절).
  - `ShellLayout.tsx`: 목록을 `topBarEntriesOf`로 그림. `content`를 `div[data-testid=shell-content]`(ref, `tabIndex={-1}`)로 감쌈. inline 알림 자리(아직 비어 있음).
  - **진입 측정 2:** build + check-bundle(Node 26·22). 어림 +250B이고, +500B를 넘으면 매니페스트로 원인을 찾는다.
- [x] Step 3. **순수 둘 구현과 시험.**
  - 새 `u7-demo/sample-notice-storage.ts`: `readSampleNoticeDismissed(storage?)`·`writeSampleNoticeDismissed(storage?)`(U3 `onboarding.ts` 모양, 키 `atlas.sampleNotice.dismissed`, 값 `'1'`, 예외 삼킴).
  - `tests/u39-screens-shell-dashboard/server/top-bar-items.test.ts`(~8): 두 필드 섞임, 같은 순서의 등록 순서·배열 순서, 기본 순서 50, 빈 목록, 기존 단위 순서(10·15·20·30) 그대로.
  - `sample-notice-storage.test.ts`(~6): 처음 false, 쓴 뒤 true, 다른 값 false, 읽기·쓰기 예외, 저장소 없음.
  - `vitest.config.ts` PATH_TARGETS 67 → 69(두 파일, 소유 `u39-screens-shell-dashboard`), `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값.
  - `npx vitest run --coverage tests/u39-screens-shell-dashboard`로 두 파일 ≥ 95%.
- [x] Step 4. **셸·U3 검색 구현.**
  - `ShellLayout.tsx`
    - `useNotices` 안에서 inline 항목을 나눈다. 위치는 `ariaRole` 덧붙이기 전이고, `info`만 받는다.
    - inline 항목은 본문 맨 위에 `Alert`로 그린다. 옮기는 필드는 SC-6 표대로이고, 닫기 이름은 `dismissLabel`이 먼저이고 없으면 `u1.shell.error.dismiss`다.
    - 닫은 뒤 첫 `h1`에 포커스한다(A-7).
    - 좁은 모양이면 데이터 모드 글자를 줄인다(`u1.shell.dataModeShort.*`).
  - `top-bar.css`: 줄바꿈 없음, 자르지 않음.
  - `u3.css`: 검색 320px → 최소 120px.
- [x] Step 5. **U2 상단 조작 구현.**
  - `TopBar.tsx`
    - 좁은 모양이면 스위치와 "읽지 못한 기록"을 숨긴다.
    - 메뉴에 "데이터" 묶음(체크 "실제 데이터", 지금 스위치와 같은 저장 함수)과 "읽지 못한 기록 {count}개" 항목(href 설정 화면)을 더한다.
    - [설정]에 개수 배지(띠 토큰, `aria-hidden`)와 이름(`u2.top.settingsWithUnreadable`)을 붙인다. 넓은 모양에서 전환 실패 중이면 같은 배지·이름을 쓰고 글자를 숨긴다.
    - 결과 표시·읽지 못한 기록 글자는 최소 4em까지 줄임표로 줄인다.
  - `u2.css`: `.u2-top` 줄바꿈 없앰, 쓰지 않는 `.u2-top__group` 지움, 낡은 주석 고침, 배지 클래스.
  - 새 문구 ko·en(`u2.top.dataGroup`, `u2.top.realDataItem`, `u2.top.settingsWithUnreadable`).
- [x] Step 6. **U7 구현.**
  - 새 `SampleInfoButton.tsx`: Popover(custom, 아래, medium, `dismissButton={false}`, 포털 없음). 트리거는 띠 토큰 날 단추 안의 `Icon name="status-info"`, 이름 `u7.notice.open`.
  - `register.ts`: `topBarItems: [{ id: 'sample-info', component, order: 16 }]`. 보이는 조건은 안내와 같다.
  - `SampleNotice.tsx`: `placement: 'inline'`, `dismissible`, `onDismiss`(저장 → 실패면 `GuideProvider`의 `sampleNoticeDismissed`). 글은 `u7.notice.self` + `u7.notice.reopenHint`다.
  - `guide-state.tsx`: `sampleNoticeDismissed` 상태와 설정 함수.
  - `scenes.ts`·`messages.ts`: 장면 1 선택자 `dashboard-org-table`, 강조 이름·말 ko·en(functional-spec.md 4.4절).
  - `u7.css`: 정보 단추 클래스, 쓰지 않는 `.u7-top__role` 지움.
- [x] Step 7. **셸·U2·U7 화면 시험.**
  - `tests/u39-screens-shell-dashboard/web/`
    - `top-bar-narrow.test.tsx`(~6): 폭 훅. 넓음, 좁음, 바뀜, matchMedia 없음, addEventListener 없음, 경계 안 다시 그리기 0회.
    - `shell-notices.test.tsx`(~8): inline Alert가 본문 첫 자식이고 Flashbar에는 없다. `info`만 받는다. `role` 없음, 닫기 이름 우선순위, 닫은 뒤 h1 포커스. 다른 알림은 그대로다. 감싸개 div가 있다.
    - `top-bar-u2.test.tsx`(~10): 좁은 모양에서 빠지는 항목, 메뉴 항목 순서와 체크, 저장 호출, href, [설정] 이름과 배지, 넓은 모양 전환 실패 배지, 줄임표 글자의 접근 이름.
    - `sample-info.test.tsx`(~10): 아이콘 단추 이름, 띠 색 클래스, currentColor Icon, Popover 열기·Escape·닫기 단추 없음. 안내의 세 조건, 처음 보임, 닫음 → 저장, 저장된 값, 읽기·쓰기 실패, 화면 이동.
  - `server/shell-contrast.test.ts`(~2): 포커스 윤곽 `--atlas-shell-focus` 대 `--atlas-shell-bg` ≥ 3:1. `src/web/u5-cost/format.ts`의 `contrastRatio`를 쓰고, 글자·테두리는 U37 시험을 참조한다.
  - `server/messages.test.ts`(~3): 새 7쌍 ko·en, 자리 채움은 `{count}`만.
  - 옮기는 기존 시험은 기대값만 고친다(표). 대상은 `tests/u14-polish-fixes/web/{app-shell,settings-menu}.test.tsx`, `tests/u21-polish-spread/web/settings-last-read.test.tsx`, `tests/u7-demo/web/{sample-notice,highlight,role}.test.tsx`다.
- [x] Step 8. **대시보드 구현(U3·U8·U4·U10).**
  - `Dashboard.tsx`
    - 새 순서로 그린다. 요약 줄은 그리지 않는다.
    - 자세한 숫자를 히어로 다음에 둔다.
    - Grid 두 줄(`{ default: 12, s: 8 }`/`{ default: 12, s: 4 }`)에 자리 `dashboard.assurance`·`dashboard.savings`를 둔다.
    - 조직 목록 머리 actions에 "조직 탐색 →"을 둔다.
  - `DetailedNumbers.tsx`: `ExpandableSection variant="inline"`. `SummaryLine.tsx`와 그 문구는 쓰지 않으면 지운다. `slots.tsx` `SLOT_OWNERS` 자리 둘.
  - `OnboardingCard.tsx`·`HeroSlot.tsx`: `HERO_FOCUS_ID = 'dashboard-hero'`(section `tabIndex={-1}`, 포커스 윤곽). h2는 `tabIndex` 없이 `.atlas-visually-hidden`이다(A-4).
  - `HeroSlot.tsx`: 기간 줄은 카드 아래 small이다. 그 줄의 오른쪽에 `TableViewToggle`을 두고, 카드 ↔ 주별 표를 같은 자리에서 바꾼다(표 제목 h3 그대로).
  - `NumberSlots.tsx`·`u4.css`: 줄 구조는 배지(링크 밖) → 사람 → 단계 링크(`Link variant="secondary"`) · 인텐트(보조 small) → 시각(오른쪽)이다. 두 줄까지 넘어가고 굵은 글자는 없다.
  - U10 `register.ts`·`boundary.tsx`: NumberSlot 둘. `SavingsCard.tsx`: metric 금액과 `TintedBadge`.
- [x] Step 9. **대시보드 화면 시험과 시험 이동.**
  - `tests/u39-screens-shell-dashboard/web/`
    - `dashboard-layout.test.tsx`(~10): DOM 순서, 요약 줄 없음, 조직 탐색 링크 목적지, 자세한 숫자 위치·접힘·카드 9장, 자리 id 둘, Grid 칸 정의.
    - `hero.test.tsx`(~5): h2 시각 숨김·접근 이름, 기간 줄 위치, 전환, 포커스가 단추에 남음, 알림 한 줄, 표 열·값, 첫 실행 안내 닫기 → section 포커스.
    - `recent-decisions.test.tsx`(~4): 요소 순서, 배지 무게, 링크 이름·목적지, 굵기 없음.
    - `savings.test.tsx`(~3): metric 클래스, 배지 tinted, 시험 id 그대로.
  - 준비 신호를 `dashboard-summary-line` → `dashboard-org-table`로 바꾼다. 요약 줄 내용·대시보드 순서·히어로 표·최근 의사결정 링크 단언은 새 위치로 옮긴다(functional-spec.md 5절 표, 단언 수 유지).
- [x] Step 10. **e2e.**
  - 새 `tests/e2e/u39-screens-shell-dashboard/shell-dashboard.spec.ts`(Chromium channel, 4781, ~14).
    - **가로채기:** `/status`·`/demo/featured`·`GET /settings`는 가짜 응답이다. `PUT /settings`는 가로채 그대로 돌려주어 서버 설정을 바꾸지 않는다. `beforeEach`가 가로채기를 확인한다.
    - **폭 행렬:** 불러오기 6회 × 900·1023·1024·1440에서 표시줄 높이 ≤ 56px와 위쪽 끝 차이 ≤ 8px를 본다.
    - **키보드:** A-2.
    - **axe:** 5묶음 × 라이트·다크다. 묶음 5는 창 900px에서 쌓임을 먼저 단언한다.
    - **배치:** 1440px 순서, 8:4 폭 비, 912 경계, 줄마다 높이 차이 ≤ 50%, 간격 ≥ 20px.
    - **샘플 안내:** 닫고 화면 이동, 새로 고침.
    - **시연 장면 1:** 강조 대상이 조직 목록이다.
    - `watchProblems`를 쓴다.
  - 옮기는 e2e(functional-spec.md 5절 표): 준비 신호 11파일, `u12-dashboard-hero/dashboard-hero.spec.ts`(포커스), `u18-metric-cards-dashboard/dashboard.spec.ts`, `u24-value-dashboard/value-dashboard.spec.ts`, `u7-demo/demo.spec.ts`. 단언 수를 유지한다.
  - 명세 항목별 시간 합을 잰다. 60초를 넘으면 명세를 둘로 나눈다(cicd-pipeline.md 2절).
- [x] Step 11. **README와 진입 측정 3.**
  - README: 샘플 안내 설명(10행 근처)과 수동 확인 문구(125행 근처)를 고친다.
  - **진입 측정 3(다 넣은 뒤):** Node 26·22로 재고, 판정은 Node 22다.
    - +1,400B 이하면 진행한다.
    - 넘으면 히어로 주별 표를 임시로 빼 본 빌드로 순효과를 잰다. −200B 이상 줄면 `hero-table` 청크를 만든다(`vite.config.ts` 그룹, `check-bundle.mjs` `HERO_TABLE_*`·`CHART_CHUNKS`, 로딩·실패 줄, 문구 한 쌍, 화면 시험 둘). 덜 줄면 문구·CSS를 줄인다.
    - 그 뒤 +1,800B 이하면 이유와 뒤 단위 몫 조정을 적고 진행한다. 넘으면 멈추고 묻는다.
- [x] Step 12. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌린다. 새 순수 파일 둘이 ≥ 95%인지 보고, 고친 공유 경로는 소유 단위 한정 실행에서 기존 목표를 지키는지 본다(예: U3 `onboarding.ts`는 U12).
  - `npm run lint`(경계 52 그대로), `npm run typecheck`, `npm run verify`를 끝까지 돌린다.
  - 청크 한도를 확인한다(`value-insights` 등). 정적 도달이 없어야 한다.
- [x] Step 13. **문서·추적.**
  - `code-summary.md`에 적을 것:
    - 결정과 편차
    - 진입 세 지점(Node 26·22)과 남은 여유, 뒤 단위 몫 표
    - 폭 어림과 실측(4.1절 표의 각 항목)
    - 경로 커버리지
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - CI 어림: e2e 명세 항목별 시간 합, 새 Vitest 파일 시간 합(기준 U33 푸시)
  - `source-manifest.json`과 `traceability.json`(AC9.1.1~AC9.2.6·BR391~BR396·NFRx.39y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다. 경로를 하나씩 지정하고, `git diff --cached`와 `git status`의 `??`를 대조하고, 두 커밋을 한 번에 푸시한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 준비 신호(e2e) | `tests/e2e/{u3-hierarchy-people/hierarchy,u5-cost/cost,u6-governance/governance,u8-reports-analytics/reports,u13-cost-report-charts/charts,u14-polish-fixes/polish,u21-polish-spread/spread-polish,u37-style-foundation/spacing,u46-empty-states/empty-states}.spec.ts` |
| 준비 신호(화면) | `tests/u5-cost/web/slots.test.tsx`, `tests/u19-explorer-master-detail/web/guide-running.test.tsx` |
| 요약 줄 내용 | `tests/u3-hierarchy-people/web/dashboard.test.tsx`, `tests/u18-metric-cards-dashboard/web/dashboard.test.tsx`, `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts` |
| 대시보드 순서 | `tests/u12-dashboard-hero/web/dashboard-layout.test.tsx`, `tests/u24-value-dashboard/web/dashboard-layout.test.tsx`, `tests/e2e/u24-value-dashboard/value-dashboard.spec.ts` |
| 히어로 | `tests/u12-dashboard-hero/web/hero-slot.test.tsx`, `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts` |
| 최근 의사결정 | `tests/u4-decisions-time/web/search-slots.test.tsx`, `tests/u14-polish-fixes/web/kind-badge.test.tsx` |
| 상단 표시줄·메뉴 | `tests/u14-polish-fixes/web/{app-shell,settings-menu}.test.tsx`, `tests/u21-polish-spread/web/settings-last-read.test.tsx`, `tests/e2e/u14-polish-fixes/polish.spec.ts` |
| 샘플 안내·시연 | `tests/u7-demo/web/{sample-notice,highlight,role}.test.tsx`, `tests/e2e/u7-demo/demo.spec.ts` |
| 설정 | `tests/u10-visual-kit/server/vitest-config.test.ts` |

표 밖에서 바뀌는 시험이 나오면 먼저 세고 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.391, NFR9.391·9.392 |
| 2·3 | BR391.6, BR392.3(저장소), NFR9.391, NFR2.392, NFR6.391 |
| 4·5 | US9.1(AC9.1.1~AC9.1.3) — BR391.1~391.5, BR392.4, NFR2.394, NFR3.395 |
| 6·7 | US9.1(AC9.1.4) — BR392.1~392.4, BR393.2(장면), NFR3.391~3.393·3.395·3.396, NFR4.391 |
| 8·9 | US9.2(AC9.2.1~AC9.2.6) — BR393.1~393.6, BR394.1~394.3, BR395.1·395.2, BR396.1~396.3, NFR3.394, NFR5.391 |
| 10 | AC9.1.1~AC9.1.4, AC9.2.2~AC9.2.4, NFR3.391·3.392, NFR9.392 |
| 11 | AC9.1.5 — BR392.5, NFR8.391~8.394 |
| 12·13 | NFR9.391, NFR12.391, 추적 의무 |

## Assumptions & Open Questions

- [assumption] 진입 증가는 어림 +1,100~1,450B로 목표 +1,400B 근처다. 넘으면 Step 11의 규칙을 따른다.
- [assumption] e2e 증가 어림은 약 58초로 1분 선에 가깝다. 로컬 명세 항목별 시간 합이 60초를 넘으면 명세를 나눈다(기준은 고치지 않음).
- [assumption] 1024px 넓은 모양의 영어·전환 실패·읽지 못한 기록 조합은 어림으로 16px 넘친다. 그래서 그동안 글자 대신 [설정] 배지를 쓴다(BR391.4 (3)). 실측이 다르면 코드 요약에 적는다.
- [assumption] `SummaryLine.tsx`는 대시보드 밖에서 쓰지 않는다(Step 8에서 확인). 쓰는 곳이 있으면 지우지 않고 대시보드에서만 뺀다.
