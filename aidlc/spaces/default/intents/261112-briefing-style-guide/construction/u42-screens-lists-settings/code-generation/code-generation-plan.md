# 코드 생성 계획 — u42-screens-lists-settings

## Summary

- **만드는 것:** 스타일 가이드 4장의 다섯 화면(추적·플러그인·사람·조직 탐색·설정)을 다듬는다. UI 단위다. 숫자의 의미·계산·API 응답·서버는 바꾸지 않는다(NFR5).
  - **추적·사람:** 코드는 바꾸지 않는다. U37·U38이 이미 고쳤다. 기존 시험이 AC를 덮는지 대조한다. 추적에는 분모 0 게이지 '—'를 보는 e2e 단언 하나만 더한다(BR421.2).
  - **플러그인**
    - `Cards`를 `variant="full-page"`로 바꾼다. 그러면 머리만 담은 바깥 상자가 없어진다(BR422.1).
    - 기여 배지는 `TintedBadge` neutral이다(BR422.2).
    - 프로젝트 카드 버전 배지는 `TintedBadge` info·warning이다(BR422.3).
  - **조직 탐색**
    - 첫 화면 안내와 찾지 못함 줄을 인텐트 표 컨테이너 안, 표 머리 아래로 옮긴다. 자리는 `Table` `filter`다(Q3 다시 물음 B, BR424.1, PD-6).
    - 트리 쪽은 처음 320px이고, 오른쪽에 칸 높이 전체로 1px 구분선이 있다(Q4 A, BR424.2).
  - **설정**
    - 대상 입력란은 모두 480px이다(Q1 A, BR425.1). 새 visual-kit 부품 `FieldWidth`와 토큰 `--atlas-size-field`로 준다.
    - 컨테이너마다 저장 단추는 하나이고 오른쪽 아래다. 읽기 주기의 [저장]은 `Form` actions로 옮긴다(BR425.2).
    - 실제 모드 브리핑은 [저장] 하나로 프로필·리전·모델·횟수 상한을 저장한다. [상한 저장]은 없앤다(Q2 A, BR425.3).
      - 통제 모듈이 부품 다섯과 `needsConsent`를 내보낸다. 설정 부분이 폼 상태의 주인이다.
      - 동의는 사람이 본 값에만 한다(SD-1).
      - 불러오기 상태는 셋이다. 실패하면 [다시 시도]가 있다(PD-3).
  - 근거
    - 규칙: BR421~BR426
    - 스토리: US9.9 AC9.9.1~9.9.4, US9.10 AC9.10.1~9.10.4, US9.11 AC9.11.1~9.11.3, US9.12 AC9.12.1~9.12.4, US9.13 AC9.13.1~9.13.4
    - 요구사항: FR9.1, FR9.4, NFR3, NFR5, 그리고 U42 하위 NFR(NFR1.421~NFR12.421)
    - 요청자 선택: 기능 설계 Q1 A, Q2 A, Q3 B(다시 물음), Q4 A
- **고칠 곳**
  - **visual-kit(진입)**
    - 새 파일: `src/web/app-shell/visual/FieldWidth.tsx`
    - 고칠 파일: `visual-kit.css`, `visual/index.ts`, `visual/tokens.css`, `visual/tokens.ts`
  - **플러그인:** `src/web/u6-governance/plugins-tabs/AidlcCatalogTab.tsx`, `slots/GovernanceSlots.tsx`
  - **조직 탐색:** `src/web/u1-walking-skeleton/{ExplorerPage.tsx,IntentList.tsx,u1.css}`
  - **설정**
    - `src/web/u2-ingestion/SettingsPage.tsx`
    - `src/web/u10-value-insights/BaselineSettingsSection.tsx`
    - `src/web/u11-briefing/settings/{BriefingSettingsPart.tsx,BriefingControls.tsx,boundary.tsx,api.ts,settings-messages.ts,consent-messages.ts}`
  - **도구:** `vitest.config.ts`(`include` 두 줄만, PATH_TARGETS 89 그대로). `ci.yml`·`playwright.config.ts`·`eslint.config.js`·README는 바꾸지 않는다.
  - **시험**
    - 새 시험: `tests/u42-screens-lists-settings/{server,web}/`, e2e `tests/e2e/u42-screens-lists-settings/screens-lists-settings.spec.ts`
    - 공용 도우미: `tests/e2e/helpers/briefing.ts`(`resetFakeBriefing`)
    - 기대값을 옮기는 기존 시험은 아래 표에 있다.
- **시험**
  - 새 단위·화면 시험은 약 45개다.
    - 토큰·FieldWidth·정적 ~6
    - `needsConsent`·`limitOf` ~8
    - 플러그인 ~4
    - 탐색 ~6
    - 설정(읽기 주기·기준선) ~4
    - 브리핑 설정 ~17: 일곱 갈래, 400·409, 불러오기 상태, failed 저장
  - e2e 명세는 하나다(장면 약 9). perf 항목은 없다(perf 10파일 그대로).
  - 기존 시험은 기대값만 바꾸고 단언 수를 유지한다.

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

**층.** 해당하는 층은 셋이다.
- **설정·구조(토큰):** `tokens.ts`·`tokens.css`의 크기 묶음, visual-kit `FieldWidth`와 class
- **비즈니스 로직(순수):** 통제 모듈의 `limitOf`(있음), `needsConsent`(새, SD-1 표)
- **화면:** 플러그인, 조직 탐색, 설정(읽기 주기·기준선·브리핑)

**해당하지 않는 층**
- **데이터 모델:** 계약 형과 데이터 파일이 바뀌지 않는다(C53 그대로).
- **데이터 접근:** 저장소와 섹션이 바뀌지 않는다.
- **API:** 서버를 바꾸지 않는다. 그래서 U36 서버 시험이 녹색이면 NFR2.422가 확인된다.

**기준 문서.**
- 기능 설계 `rules.md`: BR421~BR426
- `functional-spec.md` 3절: 지금 코드의 줄
- `frontend-components.md`
- NFR 요구: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`
- NFR 설계
  - `performance-design.md`: PD-1~PD-6
  - `security-design.md`: SD-1~SD-5
  - `logical-components.md`: LC-1~LC-14
- 인프라 설계: `infrastructure-specification.md` 3절, `cicd-pipeline.md` 1·2절. 둘째 서버를 같이 쓰는 명세, 첫 서버 정리, 불러오기 실패 e2e가 여기 있다.

**작업 중 지킬 것.**
- `traceability.json`의 target은 있는 파일 경로 하나만 쓴다. 여러 경로를 ";"로 잇지 않는다.
- 색·글자 크기·간격·너비 값은 토큰 파일에서만 온다. 인라인 크기 값은 쓰지 않는다(team.md Code Style, BR425.1).
- 설정 부분(`BriefingSettingsPart.tsx`)은 통제 모듈에서 값을 정적으로 가져오지 않는다. 타입만 `import type`으로 쓴다. 함수와 부품은 불러온 모듈 객체로만 쓴다(SD-3, NFR11.421).

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 한다.
  - **돌려서 적을 숫자**
    - `npm test`: 3,499개, 97.31%
    - `npm run test:e2e`: 243개
    - `npm run build` 뒤 check-bundle을 Node 26과 `npx -y node@22`·`npx -y node@24`로 돌린다.
      - 진입 Node 22·24는 705,807B다. 판정선은 이 실측 + 500B이고, 지금은 706,307B다.
      - 경로 바이트: `briefing-settings` 3,742B, `briefing-controls` 3,610B, `governance-plugins` 15,546B, `value-insights` 7,596B, `explorer-panel` 2,839B, 탐색 화면(lazy) 청크
  - **세어 둘 개수:** `grep -c "message:" eslint.config.js`(56), PATH_TARGETS(89), perf 파일(10)
  - **단언 수:** 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 센다.
  - **확인할 것**
    - `AidlcCatalogTab.tsx`: Cards 101~110, 기여 `Badge` 157
    - `GovernanceSlots.tsx`: 113
    - `ExplorerPage.tsx`: 안내 234~241, F6 188~209, 패널 141~152
    - `IntentList.tsx`: `Table` 속성과 흐림(`atlas-dimmed`·`aria-busy`)의 자리
    - `u1.css`: 15~22
    - `SettingsPage.tsx`: 270~301, 350~367
    - `BaselineSettingsSection.tsx`: 167~201
    - `BriefingSettingsPart.tsx`: `fieldErrorsOf` 55, `useControls` 244~259, 폼 330 이후
    - `BriefingControls.tsx`: `ControlsReason`·`limitOf`·`BriefingControls`·[상한 저장] 90~104
    - `settings/boundary.tsx`: `loadBriefingControls`
    - U43 `GlossaryPopover`: 약속 기억과 실패 지우기
    - `vite.config.ts`: `briefing-settings`·`briefing-controls` 그룹 판정
    - U37 `tokens.test.ts`: 58행 `toHaveLength(15)`
  - **e2e 훑기:** 인프라 설계에서 훑은 결과(U32·U33·U35·U36, 2026-11-18)를 지금 트리로 다시 확인한다. 특히 U36 `renewal()` 50~58행과 81행 `briefing-settings-limit-save`를 본다.
  - **러너 설정:** `vitest.config.ts`에 include 두 줄을 더한다(cicd-pipeline.md 2절, 검토 R-01).
    - server: `tests/u42-screens-lists-settings/server/**/*.test.ts`
    - web: `tests/u42-screens-lists-settings/web/**/*.test.tsx`
    - 빈 폴더에서는 "no test files"가 나와야 한다.
- [x] Step 2. **설정·구조(토큰과 FieldWidth).** (LC-1·LC-2, PD-4)
  - `visual/tokens.ts`: `TOKEN_TABLE`에 `size: { field: '30rem', explorerTree: '20rem' }`를 더한다. `tokenVariables()`가 `--atlas-size-field`·`--atlas-size-explorer-tree`를 만든다.
  - `visual/tokens.css`: 그 출력 두 줄을 더한다. U37 시험이 `tokenVariables()` 출력과 같은지 본다.
  - `visual/FieldWidth.tsx`(새): `<div className="atlas-field-width" data-testid="field-width">{children}</div>`. `tokens.ts`는 가져오지 않는다(PD-1).
  - `visual-kit.css`: `.atlas-field-width { width: var(--atlas-size-field); max-width: 100%; }`
  - `visual/index.ts`: `FieldWidth`를 다시 내보낸다.
- [x] Step 3. **설정·구조 시험.** `tests/u42-screens-lists-settings/server/`, `web/`
  - `tokens-size.test.ts`(~3)
    - `tokenVariables()`에 두 줄이 있다.
    - 값 글자는 '30rem'·'20rem'이다.
    - `tokens.css`에도 같은 두 줄이 있다.
  - `static-widths.test.ts`(~2)
    - `30rem`·`20rem`이 토큰 파일 밖 `src/web`에 없다.
    - `u1.css`에 px 너비 글자가 없고 `var(--atlas-size-explorer-tree)`를 쓴다(PD-4).
  - `field-width.test.tsx`(~1): class·test id를 확인하고, 자식이 그려지는지 본다.
  - U37 `tokens.test.ts` 58행 `toHaveLength(15)` → 17. 기대값 이동이므로 이유를 코드 요약에 적는다.
- [x] Step 4. **비즈니스 로직(순수).** 통제 모듈 `BriefingControls.tsx`(LC-10, SD-1)
  - `needsConsent({ action, enabled, consentState, recipientChanged })`
    - `enable`: `consentState !== 'valid' || recipientChanged`
    - `save`, 켜진 채: `recipientChanged`
    - `save`, 꺼진 채: `false`
  - `recipientChanged`는 설정 부분이 계산해 넘긴다. 폼의 프로필·리전·모델을 GET의 저장된 셋과 글자 그대로 비교한다.
  - `limitOf`는 지금 그대로다(1~200 정수, `not-positive`·`limit`).
- [x] Step 5. **순수 시험.** `tests/u42-screens-lists-settings/web/needs-consent.test.tsx`(~8)
  - `needsConsent` 표 여섯 칸
    - enable: valid + 그대로, valid + 바뀜, needs-renewal + 그대로, none + 그대로
    - save: 켜짐 + 바뀜, 켜짐 + 그대로(needs-renewal이어도 거짓), 꺼짐 + 바뀜
  - `limitOf`: '0', '1.5', '201', '20'
- [x] Step 6. **화면 구현.**
  - **플러그인**(LC-3·LC-4)
    - `AidlcCatalogTab.tsx`: `Cards`에 `variant="full-page"`를 준다. `stickyHeader`는 쓰지 않는다. 기여 `Badge` → `TintedBadge` neutral, 글자는 그대로다.
    - `GovernanceSlots.tsx`: 버전 배지 파랑 → `TintedBadge` info, severity-medium → warning이다.
  - **조직 탐색**(LC-5·LC-6, PD-6)
    - `IntentList.tsx`: `notice?: ReactNode`를 받아 `Table` `filter`로 넘긴다. 흐림(`atlas-dimmed`·`aria-busy`)은 줄 영역에만 건다. 고르지 않음 + 0건이면 `empty`만 보이고 `notice`는 숨긴다.
    - `ExplorerPage.tsx`: 표 위의 `LazyEmptyState place="explorer.first"`와 not-found 줄을 없앤다. 그 둘을 `notice`로 넘긴다. 패널·F6은 그대로다.
    - `u1.css`
      - `.u1-explorer-tree-pane`: `width: var(--atlas-size-explorer-tree)`, `border-inline-end: 1px solid var(--atlas-shell-border)`
      - `.u1-explorer-body`: `align-items: stretch`
      - 최소 200px·최대 50%와 `resize`는 그대로다.
  - **설정(읽기 주기·출처 추가·기준선)**(LC-7·LC-8)
    - `SettingsPage.tsx`
      - 읽기 주기를 `Form` actions [저장]으로 옮긴다. 저장 동작·검증·문구는 그대로다.
      - 출처 추가의 종류 Select, 주소·경로 Input, 토큰 변수 이름 Input을 `FieldWidth`로 감싼다. 읽기 주기 Input도 감싼다.
    - `BaselineSettingsSection.tsx`: 비율 Input, 통화 Select, 시간 Input을 `FieldWidth`로 감싼다.
    - 감싸는 것은 `FormField` 안의 입력 하나다(PD-4).
  - **브리핑 설정**(LC-9·LC-10·LC-10a, BR425.3, SD-1, PD-3)
    - `settings/boundary.tsx`: `loadBriefingControls`가 약속 하나를 모듈 수준에 기억한다. 실패하면 기억을 지운다(U43 방식).
    - `BriefingControls.tsx`: 한 덩어리 `BriefingControls` 대신 다섯을 내보낸다. 그리고 `needsConsent`를 더한다.
      - `BriefingSwitch`(`settings`, `formValues`, `onPut`, `onAsk`): 라디오. 켜기는 Step 4 판정을 따른다. 끄기는 PUT `{enabled: false}`만 보낸다.
      - `PeriodLimitField`(`value`, `onChange`, `error`): 상한 입력과 그 오류 문구를 직접 그린다. 문구 키는 `consent-messages.ts`다. '기간: 최근 1일'은 `FormField` `secondaryControl` 또는 `description`에 둔다. `FieldWidth` 안이다.
      - `ConsentLine`(`consent`, `onRenew`), `ConsentModal`(U36 그대로), `limitOf`
      - [상한 저장]과 그 PUT, 그 문구 키를 없앤다.
    - `BriefingSettingsPart.tsx`
      - 폼 상태의 주인이다: `{ profileName, region, modelId, periodLimit }`.
      - `useControls`는 loading·loaded·failed 셋이다.
        - failed: 컨테이너 안에 '브리핑 설정 일부를 불러오지 못했습니다'와 [다시 시도]를 보인다. 두 번째 실패면 '페이지를 새로 고쳐 다시 시도해 주세요'다. 콘솔에 오류 이름을 남기지 않는다.
      - 그리는 순서: 스위치 → 프로필 → 리전 → 모델 → 상한 → 동의 줄 → [저장]
      - [저장]
        - loading이면 꺼짐이다.
        - loaded면 상한 검사 → `needsConsent('save')` → PUT 한 번(바뀐 폼 값)이다.
        - failed면 상한을 빼고 보낸다. 켜진 채 받는 곳을 바꾸려 하면 '…지금은 받는 곳을 바꿀 수 없습니다'를 보이고 보내지 않는다.
      - 400·409는 SD-1 표대로 처리한다. 400의 필드 오류 넷(profileName·region·modelId·periodLimit)은 함께 보인다. periodLimit 이유는 `PeriodLimitField`에 코드로 넘긴다.
      - 프로필 Input, 리전 Input, 모델 Autosuggest를 `FieldWidth`로 감싼다.
    - `settings-messages.ts`
      - `REASONS`에 `empty`('프로필 이름을 넣어 주세요')·`not-positive`를 더한다.
      - 불러오기 실패 문구 셋을 ko·en으로 더한다.
    - `consent-messages.ts`: 상한 오류 문구를 이쪽에 둔다(PD-2). [상한 저장] 키는 없앤다.
  - **첫 빌드 측정(PD-1·PD-2).** 이 Step이 끝나면 시험을 쓰기 전에 `npm run build` + check-bundle(Node 22·24)을 돌린다.
    - (a) 진입이 706,307B를 넘으면 **멈추고 묻는다.**
    - (b) `briefing-settings`가 4,096B를 넘으면 기본 길로 간다. 상한 상태, 상한 검사, `saveBodyOf`, 400 필드 오류 매핑을 통제 모듈로 옮기고 다시 잰다. 묻지 않는다.
    - (c) 옮긴 뒤에도 `briefing-settings`나 `briefing-controls`가 4,096B를 넘으면 **멈추고 묻는다.** 선택지는 셋째 청크, 문구 표 줄이기, 한도 바꾸기다.
- [x] Step 7. **화면 시험.** `tests/u42-screens-lists-settings/web/`
  - `plugins.test.tsx`(~4)
    - Cloudscape test-utils로 Cards가 full-page variant인지 본다. 머리 h2 글자와 개수도 본다.
    - 기여 배지가 TintedBadge neutral이고 글자는 그대로다.
    - 버전 배지 두 경우가 info·warning이다.
    - 이름·기여 종류에 `<b>x</b>`를 넣으면 글자 그대로 보이고 `b` 요소가 0개다(NFR2.423).
  - `explorer.test.tsx`(~6)
    - 고르지 않음: 안내가 표 컨테이너 안에 있고, DOM 순서가 h2 → 안내 → 첫 줄이다. 표 밖에는 안내가 없다.
    - 고름: 안내가 없다.
    - not-found 줄이 같은 자리에 있다.
    - 고르지 않음 + 0건: `empty`만 있고 안내는 없다.
    - 불러오는 중: 흐림이 줄에만 걸린다.
    - 안내 글자에 태그를 넣으면 글자 그대로다(NFR2.423).
  - `settings-containers.test.tsx`(~4)
    - 읽기 주기 [저장]이 Form actions 안에 있고, 컨테이너마다 '저장' 단추가 하나다.
    - 출처 추가·읽기 주기·기준선의 대상 입력이 `field-width` 안에 있다. 대상 밖(라디오, 표 칸)은 감싸지 않는다.
  - `briefing-save.test.tsx`(~17). 불러오기 함수와 PUT을 주입한다.
    - 갈래 (a)~(g)(NFR2.421)
      - (a) 켜진 채 모델을 바꾸고 [저장] → 모달이 먼저 뜬다. PUT의 consentFor는 모달 값이다.
      - (b) 모델을 바꾼 채(저장 안 함) 켜기 → 모달의 모델이 바꾼 값이다. PUT에 그 모델과 consentFor가 있다.
      - (c) 상한만 바꾸고 [저장] → 모달 없이 PUT 한 번(periodLimit)이다.
      - (d) valid + 상한만 바꾼 채 켜기 → 모달 없이 PUT `{enabled: true, periodLimit}`이다.
      - (e) 상한이 틀린 채 켜기 → 이유가 보이고, PUT 0회, 꺼진 채다.
      - (f) 켜기 모달 [취소] → PUT 0회, 꺼진 채, 폼 수정 그대로다.
      - (g) 끄기 → PUT `{enabled: false}`만 나가고, 폼 수정 그대로다.
    - needs-renewal + 켜진 채 상한만 [저장] → 모달 없음
    - 상한 '0'으로 [저장] → 오류, PUT 0회
    - 400 두 필드 → 두 오류. `empty` → '프로필 이름을 넣어 주세요'
    - 409 consent-stale → 새 값으로 모달 다시 열기. 409 consent-required → 모달
    - 불러오기 상태
      - 오기 전에 [저장]이 꺼져 있고 `aria-busy`다.
      - 온 뒤 켜진다.
      - 실패 → 안내·[다시 시도]가 보이고 [저장]은 상한 없이 쓸 수 있다.
      - [다시 시도] 성공 → 부품이 보인다.
      - 두 번째 실패 → 새로 고침 안내다.
      - failed + 켜진 채 받는 곳 바꿈 → 저장하지 않고 안내를 보인다.
    - 오류 이유 글자에 태그를 넣으면 글자 그대로다(NFR2.423).
    - 새 문구·바뀐 문구의 ko·en 쌍. [상한 저장] 키가 없다(NFR4.421).
  - `boundary.test.tsx`(~2)
    - 두 번 부르면 같은 약속이다.
    - 실패한 뒤 부르면 새로 불러온다.
  - **기존 시험의 기대값을 옮긴다(아래 표).** 단언 수는 그대로다.
    - U19·U28: 안내 자리
    - U6·U16: Cards variant·배지
    - U2: 읽기 주기 [저장] 자리
    - U35·U36 `settings-part.test.tsx`: [상한 저장] → [저장]. U36 94·99행이 여기 든다.
    - U37 `tokens.test.ts`
- [x] Step 8. **e2e.**
  - `tests/e2e/helpers/briefing.ts`: `resetFakeBriefing`의 PUT을 `{enabled: false, periodLimit: 200, profileName: '', region: 'us-east-1', modelId: DEFAULT_MODEL}`로 바꾼다. 맨 위 주석도 고친다.
  - U36 `briefing-controls.spec.ts`
    - `renewal()`의 PUT에 `profileName: E2E_PROFILE`을 더한다. 그러면 '모델만 다름'이 유지되고, 86행 단언은 그대로다.
    - 81행 `briefing-settings-limit-save`를 브리핑 컨테이너의 [저장]으로 바꾼다. 이유 글자 단언은 그대로다.
  - 고친 직후 U32·U33·U35·U36 명세만 먼저 따로 돌린다(cicd-pipeline.md 2절).
  - `tests/e2e/u42-screens-lists-settings/screens-lists-settings.spec.ts`(새). `watchProblems`, `channel: 'chromium'`을 쓴다.
    - 첫 서버(4781)
      1. 플러그인 탭: 머리 h2 하나, axe 라이트·다크
      2. 조직 탐색 첫 화면: 안내가 표 컨테이너 안에 있다. axe 라이트·다크
      3. 1440px 트리 칸
         - 폭 320px±2, 오른쪽 테두리 1px
         - 칸 높이 = 표 쪽 칸 높이 ±2px
         - 표 마지막 열 머리가 표 안에 있다
      4. 추적: 분모 0인 줄의 게이지 칸 글자가 '—'이고 막대가 없다(BR421.2). 데모에 그런 줄이 없으면 추적 정보 없는 줄의 게이지 칸을 본다.
      5. 설정(샘플)
         - 1440px에서 `field-width` 모두 478~482px, 첫 트리거도 같다.
         - 600px 창에서 감싼 요소 ≤ 컨테이너 내용 폭, 가로 넘침 0
      - 테마는 `page.route`로 설정 응답만 가로채 바꾸는 것을 먼저 쓴다. 서버 설정을 바꾸면 `afterEach`에서 demo·ko·light로 되돌린다(검토 R-03).
    - 둘째 서버(4782). `beforeEach`·`afterEach`는 `resetFakeBriefing`이다.
      6. 설정(흉내): 입력란 폭(1440·600). 브리핑 컨테이너의 '저장' 단추는 하나다.
      7. 꺼짐·켜짐·입력 오류(상한 0) axe 라이트·다크. 시작 상태는 'none 또는 needs-renewal'로 본다.
      8. 불러오기 실패
         - `page.route`로 `briefing-controls` 청크를 막는다.
         - 안내와 [저장] 상태를 보고, axe 라이트·다크를 돌린다.
         - 막기를 푼 뒤 Tab으로 [다시 시도]에 가서 Enter를 누른다. 부품이 보인다.
- [x] Step 9. **묶음 측정과 전체 확인.**
  - `npm run build` + check-bundle(Node 26·22·24)
    - (a) 진입 ≤ 706,307B. 넘으면 **멈추고 묻는다.**
    - (b) `briefing-settings` ≤ 4,096B. 넘었으면 Step 6 기본 길대로 옮겼는지 확인한다.
    - (c) `briefing-controls` ≤ 4,096B. 넘으면 **멈추고 묻는다.**
    - (d) `governance-plugins` ≤ 61,440B, `value-insights` ≤ 30,720B, `explorer-panel` ≤ 30,720B. 탐색 화면 청크는 전/후만 적는다.
    - (e) 진입 금지·서버 전용 문자열 0건
    - (f) `briefing-settings` 경로 파일 목록에 `briefing-controls` 청크가 없다(NFR11.421).
  - `unit-test-instructions.md`의 명령, `npm run lint`(메시지 56 그대로), `npm run typecheck`, `npm run demo:audit:check`
  - `package.json`·`package-lock.json` 차이 0줄(NFR7.421)
  - `npm run verify`를 끝까지 돌린다.
- [x] Step 10. **문서·추적.**
  - `code-summary.md`에 적을 것
    - 결정과 편차(PD-2 기본 길을 탔는지 포함)
    - 진입·청크 전/후(Node 22·24, 참고 Node 26)와 판정선 대조
    - U42 시험 파일 수와 시험 수(새 시험이 실제로 돌았음)
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - U36 `renewal()` 한 줄의 이유
    - 경계 메시지 수, PATH_TARGETS 수
    - 추적·사람 대조 결과(BR421·BR423, AC마다 덮는 기존 시험)
    - CI 어림
  - `source-manifest.json`과 `traceability.json`을 쓴다. target은 있는 파일 경로 하나다.
  - 커밋은 단위 체크포인트 뒤 lead가 한다(`cicd-pipeline.md` 1절).
- [x] Step 11. **Build and Test Loop-back 1 고치기(2026-11-20).** 근거는 `construction/build-and-test/test-results.md` "Loop-Back Log" 1이다. 앱 코드는 바꾸지 않는다. 기준 값·단언 수·`PATH_TARGETS` 소유 목록도 바꾸지 않는다.
  - (a) **설정 너비 e2e 기다림.** `tests/e2e/u42-screens-lists-settings/screens-lists-settings.spec.ts` `checkWidths`의 600px 두 단언을 같은 조건의 `expect.poll(...)`로 바꾼다. 하나는 칸마다 `right ≤ limit + 1`이고, 하나는 `document.documentElement.scrollWidth <= window.innerWidth`다. 창 크기를 바꾼 뒤 배치가 끝날 때까지 기다리게 하는 것이고, 기다림 상한은 Playwright 기본(5s)이다. 1440px 단언은 그대로다. 단언 수는 그대로다.
  - (b) **U35 소유 경로 시험.** `tests/u35-bedrock-client/web/`에 `loadBriefingControls`의 실패-잊기 시험 하나를 더한다. `controlsLoader.load`를 한 번 거부하게 바꾸면 첫 호출이 거부되고, 둘째 호출은 다시 불러 성공한다. 시험이 끝나면 `controlsLoader.load`를 되돌린다. 그래서 `npx vitest run --coverage tests/u35-bedrock-client`에서 `src/web/u11-briefing/settings/boundary.tsx`가 95% 이상이 된다(지금 81.81%, 35~36줄).
  - (c) **확인.** `npx playwright test tests/e2e/u42-screens-lists-settings`를 세 번 연달아 돌려 모두 통과하는지 본다. `npx vitest run --coverage tests/u35-bedrock-client`에서 경로 기준 오류가 없는지(전체 80% 기준 오류만 남음) 본다. `npm run lint`, `npm run typecheck`, `npm run verify`를 돌린다.
  - (d) **기록.** `code-summary.md`에 "Build and Test Loop-back 1" 절을 더하고(바꾼 시험 둘, 단언 수 전/후, 세 번 실행 결과, 경로 커버리지), `source-manifest.json`에 두 시험 파일을 더한다.

## 기준선 단언 수 (Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 플러그인 | `tests/u6-governance/web/{catalog,slots}.test.tsx`, `tests/u16-plugin-adoption/web/{plugins-tabs,tabs-boundary}.test.tsx` |
| 탐색 | `tests/u19-explorer-master-detail/web/explorer-master-detail.test.tsx`, `tests/u1-walking-skeleton/web/intent-list.test.tsx`, `tests/u3-hierarchy-people/web/intent-filters.test.tsx`, `tests/u38-shared-components/web/tables.test.tsx` |
| 빈 상태 | `tests/u28-visual-polish/web/{empty-places,lazy-empty-state}.test.tsx`, `tests/u28-visual-polish/server/empty-state-places.test.ts` |
| 설정 | `tests/u2-ingestion/web/settings.test.tsx`, `tests/u35-bedrock-client/web/settings-part.test.tsx`, `tests/u36-briefing-controls/web/{settings-part,consent-modal}.test.tsx` |
| 토큰 | `tests/u37-style-foundation/server/tokens.test.ts` |
| 청크·경계 | `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`, `tests/u35-bedrock-client/server/lint-boundaries-u35.test.ts`, `tests/u31-read-robustness/server/boundaries.test.ts` |
| e2e | `tests/e2e/u19-explorer-master-detail/explorer.spec.ts`, `tests/e2e/u28-visual-polish/visual-polish.spec.ts`, `tests/e2e/u16-plugin-adoption/adoption.spec.ts`, `tests/e2e/u6-governance/governance.spec.ts`, `tests/e2e/u35-bedrock-client/briefing-settings.spec.ts`, `tests/e2e/u36-briefing-controls/briefing-controls.spec.ts`, `tests/e2e/u38-shared-components/shared-components.spec.ts` |

표 밖에서 바뀌는 시험이 나오면 먼저 세고, 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.421, NFR9.421 |
| 2·3 | US9.12 AC9.12.1, US9.13 AC9.13.2 — BR424.2, BR425.1, NFR3.421·3.422 |
| 4·5 | US9.13 AC9.13.4 — BR425.3, NFR2.421 |
| 6·7 | US9.10 AC9.10.1~9.10.4, US9.12 AC9.12.1~9.12.4, US9.13 AC9.13.1~9.13.4 — BR422, BR424, BR425, NFR1.422, NFR2.421·2.423, NFR3.423, NFR4.421, NFR5.421, NFR6.421 |
| 8 | US9.9 AC9.9.3, US9.10·9.12·9.13 e2e — BR421.2, BR424.2·424.3, BR425.1, NFR3.421~3.423, NFR9.421 |
| 9 | NFR8.421~8.424, NFR7.421, NFR11.421 |
| 10 | US9.9 AC9.9.1·9.9.2·9.9.4, US9.11 AC9.11.1~9.11.3 대조(BR421·BR423), BR426.1·NFR12.421은 Build and Test, 추적 의무 |

## Assumptions & Open Questions

- [assumption] Cloudscape `Table`의 `filter` 자리는 필터 UI가 없어도 표 머리와 줄 사이에 그려진다(PD-6). 키보드 순서나 axe에 문제가 생기면 표 컨테이너 안에서 표 앞에 두는 방식으로 바꾸고, 코드 요약에 적는다(functional-spec 가정).
- [assumption] 진입 변화는 +190~380B로 어림한다. 판정선 706,307B를 넘으면 멈추고 묻는다(PD-1).
- [assumption] 두 브리핑 청크는 한도에 가깝다(어림 3,850~4,050B / 3,650~3,900B). 첫 빌드에서 바로 재고 PD-2 순서를 따른다.
- [assumption] U36 `renewal()`의 PUT에 프로필을 더하는 것은 기대값 이동이 아니다. 바뀐 공용 도우미 아래에서 같은 뜻('모델만 다름')을 지키는 준비 줄이다. 단언은 바뀌지 않는다.
- [assumption] 시험은 바깥 모델·AWS·네트워크를 부르지 않는다. 데이터는 데모와 시험 파일 안에서 지어낸 값뿐이다.
- 캡처 전/후(BR426.1, NFR12.421)는 이 단위가 아니라 Build and Test에서 찍는다.
