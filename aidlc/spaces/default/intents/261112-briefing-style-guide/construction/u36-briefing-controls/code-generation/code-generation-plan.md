# 코드 생성 계획 — u36-briefing-controls

## Summary

- **만드는 것:** 실제 모드 브리핑을 처음으로 켤 수 있게 한다. 동시에 사람이 켤 때와 보낼 때마다 확인하게 하고, 비용에 상한을 둔다. 샘플 모드에는 고정 샘플을 두고, 브리핑 카드 규격을 마친다.
  - **켜기와 동의**
    - 실제 모드는 기본으로 꺼져 있다.
    - 설정의 스위치를 켤 때 동의 모달이 뜬다. 모달은 보내는 것·받는 곳·남는 것·비용을 보인다. 계정 번호는 확인하지 않는다(Q2 A).
    - 받는 곳(프로필·리전·모델)이나 사실 묶음 판이 바뀌면 다시 묻는다(Q1 A).
    - 동의는 모달이 보인 값과 같을 때만 기록한다(`consentFor`). 다르면 409 `consent-stale`이다.
    - 켜짐·상한·동의는 새 섹션 `briefing-controls`에 둔다. `briefing.json`은 그대로다(되돌리기 안전).
  - **보내기 직전 미리보기**
    - 새 경로 GET `/api/v1/briefings/preview`가 보낼 묶음 그대로(가명)를 돌려준다.
    - 모달에는 사실 종류별 개수, 어림 토큰, 이번 기간 횟수가 있고, 전체 JSON은 펼침이다.
    - [보내기]일 때만 POST한다.
  - **상한**
    - 기간 생성 횟수는 하루(최근 24시간) 20회가 기본이고 최대 200회다(NFR Q1 A).
    - 입력 토큰은 요청 전체 어림으로 40,000이 상한이다.
    - 막히면 보내지도 세지도 않는다. 카드 안에 경고가 보인다.
  - **횟수 장부**
    - 새 섹션 `briefing-usage`에 보낸 시각을 남긴다.
    - POST의 (11)에서 동기 구간에 미리 적고 작업 칸을 등록한다. 202를 돌려준 뒤 쓰기를 기다린다.
    - (13)에서 두 설정을 한 번 읽어 작업과 대조하고, (14)에서 보낸다.
    - 나가지 않은 호출(서명 전 credentials, 클라이언트 불러오기 실패)은 장부에서 지운다.
    - 보내기 전에 끝나는 길은 `abortBeforeSend` 하나다.
  - **샘플**
    - `demo/briefing-samples.json`에 시연 범위 셋 × ko·en 여섯 편을 둔다(Q3 A).
    - 같은 검증기를 지나 돌려주고, 바깥 호출·동의·횟수는 없다.
    - 샘플 없는 범위는 '이 범위에는 샘플 브리핑이 없습니다'다.
  - **시험 흉내:** `ATLAS_E2E_FAKE_BRIEFING=1` + 샘플 데이터면, 실제 모드 통제를 가짜 클라이언트로 흉내 낸다(Q4 A). 실제 모드에서는 무시한다.
  - **카드 규격**
    - 머리: 'AI 생성' 배지는 제목 옆이고, 생성 정보와 [다시 만들기]는 오른쪽 actions다.
    - 본문 순서: 요약 → 판정(중립) → 안건 → 특이점 → 다음 결정 → 버린 수(늘)다.
  - 근거
    - 규칙: BR361~BR369(검토 반영판)
    - 스토리: US3.7 AC3.7.1~3.7.5, US4.1 AC4.1.1~4.1.4, US4.2 AC4.2.1~4.2.2, US4.4 AC4.4.1~4.4.5, US6.5 AC6.5.1~6.5.6
    - 요구사항: FR3.9, FR4.1~FR4.6, FR6.6·6.7, NFR1~NFR12의 U36 하위 요구
    - 요청자 선택: 기능 설계 Q1~Q4 A, NFR Q1 A
- **고칠 곳**
  - **서버**
    - 새 파일: `src/server/u11-briefing/briefing/{consent-rules,usage-window,sample-briefings,mode}.ts`(순수), `{controls-store,usage-ledger}.ts`, `src/server/u7-demo/briefing-samples.ts`
    - 고칠 파일: `briefing/{service,routes,settings-store,settings-rules,settings-routes}.ts`, `src/server/main.ts`, `src/server/u7-demo/index.ts`, `src/server/app-settings/index.ts`(`SECTION_OWNERS`)
  - **공유:** `src/shared/contracts/briefings.ts`(선택 필드와 상수만)
  - **데이터:** `demo/briefing-samples.json`(새)
  - **웹**
    - 새 파일: `src/web/u11-briefing/briefing/PreviewModal.tsx`, `settings/{ConsentModal.tsx,consent-messages.ts}`
    - 고칠 파일: `briefing/{BriefingCard.tsx,use-briefing.ts,briefing-messages.ts}`, `BriefingSlot.tsx`·`AnomalySlot.tsx`, `settings/{BriefingSettingsPart.tsx,api.ts,settings-messages.ts,boundary.tsx}`
  - **도구:** `vite.config.ts`(`briefing-consent` 그룹), `scripts/check-bundle.{mjs,d.mts}`, `eslint.config.js`(`BRIEFING_PURE_FILES` 넷, U7 메시지 글자), `vitest.config.ts`(include, PATH_TARGETS 84 → 89), `playwright.config.ts`(주석 하나), `README.md`(다섯 곳)
  - **시험**
    - 새 시험: `tests/u36-briefing-controls/{server,web}/`, e2e `tests/e2e/u36-briefing-controls/`, 공용 `tests/e2e/helpers/briefing.ts`, U33 perf 파일 항목 셋
    - 기대값을 옮기는 기존 시험은 아래 표에 있다.
- **시험**
  - 새 단위·통합 시험은 약 110개다.
    - 순수 넷 ~32
    - 저장소 둘·되돌리기 ~12
    - 설정 라우트 ~14
    - 미리보기·POST·동시성·셈·중단 ~24
    - 샘플 ~8
    - 흉내·실제 ~4
    - 로그 훑기 ~4
    - 화면 ~30
  - e2e 명세는 하나다(장면 다섯). perf 항목은 셋이다(U33 파일, perf 10파일 그대로).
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

**층.** 해당하는 층은 다섯이다.
- **데이터 모델:** 계약 형, 샘플 파일
- **비즈니스 로직(순수):** `consent-rules`, `usage-window`, `sample-briefings`, `mode`
- **데이터 접근:** 두 저장소, u7-demo 읽기, 설정 라우트
- **API:** 서비스의 14단계·미리보기·샘플·중단, 미리보기 경로
- **화면:** 카드, 미리보기 모달, 설정 부분, 동의 모달

**기준 문서.**
- 기능 설계 `rules.md`: BR361~BR369, 검토 반영판
- NFR 요구 여섯
- NFR 설계
  - `performance-design.md`: PD-1·PD-1a~PD-7
  - `security-design.md`: SD-1~SD-7
  - `reliability-design.md`: RD-1~RD-6
  - `scalability-design.md`
  - `observability-design.md`: OD-1 여덟 줄
  - `logical-components.md`: LC-1~LC-31
- 인프라 설계: `infrastructure-specification.md` 4절(e2e 상태 나누기), `cicd-pipeline.md` 1·2절

**작업 중 지킬 것.**
- `traceability.json`의 target은 있는 파일 경로 하나만 쓴다. 여러 경로를 ";"로 잇지 않는다(U35 교훈).
- U36 서버 시험 파일은 첫 두 줄에서 `installNoNetwork()`(U35 `tests/u35-bedrock-client/fixtures/no-network.ts`)를 부른다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 한다.
  - **돌려서 적을 숫자:**
    - `npm test`: 3,382개, 97.29%
    - `npm run test:e2e`: 237개
    - `npm run build` 뒤 check-bundle을 Node 26과 `npx -y node@22`·`npx -y node@24`로 돌린다. 진입 Node 22·24는 705,738B이고, 판정선은 706,138B다.
    - `briefing`·`briefing-settings` 경로 바이트
  - **세어 둘 개수:** `grep -c "message:" eslint.config.js`(56), PATH_TARGETS(84), perf 파일(10)
  - **단언 수:** 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 센다.
  - **e2e 훑기:** `tests/e2e/` 전체에서 `anomaly-enable-link`, 브리핑 카드의 off 상태, 둘째 서버(`E2E_BRIEFING_PORT`)를 쓰는 명세를 찾아 목록을 만든다(infrastructure-specification.md 4절).
  - **확인할 것:**
    - `service.ts` `generate` 647~683, `start` 842~882, `call` 884~900, `Job` 302~318
    - `settings-rules.ts` `LATER_FIELDS`·`mergeUpdate`·`parseBriefingSettings`
    - `sections.ts` `updateSection`·`readParsedSection`
    - `gateway-errors.ts` `CREDENTIAL_ERROR_NAMES`
    - `u7-demo/featured.ts` `loadAnomalyAsOf`
    - `BriefingCard.tsx` 머리(306~315)·본문(107~158)
    - `settings/boundary.tsx`
    - `vite.config.ts` 그룹 판정 함수
  - **러너 설정:** `vitest.config.ts`에 include 둘을 더한다.
    - server: `tests/u36-briefing-controls/server/**/*.test.ts`
    - web: `tests/u36-briefing-controls/web/**/*.test.tsx`
    - 빈 폴더에서는 "no test files"가 나와야 한다.
- [x] Step 2. **데이터 모델.**
  - `src/shared/contracts/briefings.ts`: 모두 선택 필드이고 `*_REQUIRED_FIELDS`는 그대로다.
    - `BriefingUsage { used, limit, periodDays, nextAt? }`
    - outcome의 `estimatedInputTokens?`·`maxInputTokens?`
    - `BriefingPreview`(C51 + `running?`, `blocked?`)
    - 설정 뷰에 enabled·periodLimit·periodDays·consent `{state, changed?, consentedAt?, …}`·recipient `{…, routing, crossRegion}`
    - PUT 필드 `consentFor`
    - `BRIEFING_CONFLICT_REASONS`에 `consent-stale`
    - `BRIEFING_SETTINGS_CONFLICTS`(`consent-required`, `sample-mode`)
    - reasons에 `not-positive`·`empty`
  - `demo/briefing-samples.json`
    - `{ schemaVersion: 1, marker: 'atlas-briefing-samples-v1', samples: [...] }`이고 여섯 편이다.
    - 문장은 그 범위의 데모 묶음(데모 기준 시각)을 보고 쓴다. 먼저 묶음의 사실 id·값을 시험 실행 출력으로 읽고(파일 쓰기 없음), 파일은 파일 도구로 쓴다.
    - 사람은 '사람 N'·'Person N'이다. 각 편의 `packHash`를 적는다.
- [x] Step 3. **데이터 모델 시험.** `tests/u36-briefing-controls/server/contracts.test.ts`(~3)
  - 새 필드가 선택이다.
  - `*_REQUIRED_FIELDS`가 그대로다.
  - 상수 목록 값을 본다.
- [x] Step 4. **비즈니스 로직(순수).**
  - `briefing/consent-rules.ts`(LC-1)
    - `parseControls`(U35 모양 검사 + isSecretLike, 켜짐 + 빈 프로필 → 꺼짐)
    - `consentStateOf`(BR362.2)
    - `routingOf`(BR363.1)
    - `mergeControlsUpdate`(닫힌 필드, consentFor 대조, 빈 프로필, 상한 1~200 정수, 동의 판정 대상 PUT만)
  - `briefing/usage-window.ts`(LC-2)
    - `normalize`, `countInWindow`, `nextAtOf`, `pruneWindow`(창 밖·200개)
    - `wasNotSent`(허용 목록 셋)
    - 상수: 기본 20, 기간 1일, 최댓값 200
  - `briefing/sample-briefings.ts`(LC-3): `parseSampleFile`(편마다 검사), `sampleKeyOf`, 표지 상수
  - `briefing/mode.ts`(LC-6): `briefingModeOf({dataMode, fakeFlag})`
- [x] Step 5. **순수 시험.**
  - `consent-rules.test.ts`(~12)
    - 상태 셋, `changed` 넷 각각
    - 리전 표기: global, us., 모르는 앞머리, anthropic.
    - PUT 판정: 동의 없이 켬, consentFor 다름, 빈 프로필, 상한만, 끔, 본문에 consent
    - 키 모양 값은 parse null
  - `usage-window.test.ts`(~10)
    - 창 경계(시작은 밖, 지금은 안)
    - 23시간 뒤는 그대로, 1년 뒤는 당김
    - nextAt, 200개 자르기, 1,000개 넣기
    - `wasNotSent` 표 여섯 줄과 모르는 이름
  - `sample-briefings.test.ts`(~6): 정상, JSON 아님, 판 다름, 편 하나 깨짐, 같은 키 둘, 표지
  - `mode.test.ts`(~3)
  - `lint-u36.test.ts`(~2): 순수 넷에서 `Date.now()` → 오류, 경계 메시지 수 56
  - PATH_TARGETS에 넷을 더한다(`usage-ledger`는 Step 7에서). 소유는 `u36-briefing-controls`다.
- [x] Step 6. **데이터 접근.**
  - `briefing/controls-store.ts`(LC-4): 섹션 `briefing-controls`, `open/current/save`
  - `briefing/usage-ledger.ts`(LC-5)
    - `open/usage(now)/reserve(now)/persist()/release(token)`
    - 깨짐이면 빈 장부 + `briefing-usage-reset`. 당김이면 `briefing-usage-clock`
  - `app-settings/index.ts`: `SECTION_OWNERS` 두 줄
  - `u7-demo/briefing-samples.ts` + `u7-demo/index.ts` 다시 내보내기(LC-7). 실패면 null이다.
  - `settings-rules.ts`(`LATER_FIELDS` 없앰), `settings-store.ts`, `settings-routes.ts`
    - 키 나누기 → 두 merge → 동의 판정 → 쓰기 순서(`briefing` → `briefing-controls`)
    - 뷰에 enabled·periodLimit·periodDays·consent·recipient
    - 모드 판정은 `briefingModeOf`
  - `main.ts`: 두 저장소 열기, `loadBriefingSamples` 넘기기, 플래그 넘기기. `fakeBriefingPolicy`를 없앤다.
- [x] Step 7. **데이터 접근 시험.**
  - `controls-store.test.ts`(~4): 기본값, 저장·다시 열기, 깨진 파일, 키 모양 값
  - `usage-ledger.test.ts`(~6): reserve·persist·release, 쓰기 실패 주입, 깨진 파일, 당김 로그, 200개
  - `rollback.test.ts`(~2): U35 고정 사본(키 넷·판 1·값 모양·isSecretLike)으로 저장 뒤 `briefing.json` 판정, `SECTION_OWNERS` 두 줄
  - `settings-routes.test.ts`(~14)
    - GET: real·sample·simulated
    - PUT 행렬: 켬, 켬+동의, consent-stale, 같은 받는 곳 껐다 켬, 켜진 채 모델 바꿈(동의 없음·있음), 꺼진 채 바꿈, 상한만(needs-renewal), 상한 0·1.5·201, 빈 프로필, 본문 consent, sample-mode 409
    - 두 번째 섹션 쓰기 실패 → 500
    - 다른 Origin → 403
  - `u7-briefing-samples.test.ts`(~2): 원본 읽기, 없는 파일 null
  - PATH_TARGETS에 `usage-ledger.ts`를 더한다(89).
  - 기존 U35 `settings-rules`·`startup` 시험의 기대값을 옮긴다. 단언 수는 그대로다.
- [x] Step 8. **API.**
  - `briefing/service.ts`(LC-9)
    - 모드 정책
    - 14단계: (11)은 동기 구간에서 장부·작업 칸·202, (12)는 defer 안에서 `persist`, (13)은 두 `current()` 한 틱 + 대조, (14)는 `call()`
    - `abortBeforeSend` reason 여섯
    - 나가지 않은 호출이면 `release`
    - `preview()`: 도는 작업이면 running, 막힘 셋, 통과
    - 샘플 GET(ready·done·off+sample)·POST
    - 시험 흉내
    - 새 로그 줄 여덟(필드 상수)
  - `briefing/routes.ts`: GET `/briefings/preview`(닫힌 질의, `no-store`, 샘플 400)
- [x] Step 9. **API 시험.**
  - `preview.test.ts`(~6): 여섯 갈래, pack = 보낸 데이터 영역(가짜 포트가 받은 것 대조), 실명 0건, 응답 ≤ 160KB(토큰 상한 바로 아래 묶음)
  - `generate-order.test.ts`(~10)
    - 막힘 셋·캐시·합류에서 장부 그대로
    - 같은 (범위, 언어) N=5 → 포트 1회·+1
    - 다른 범위 N=5·r=2 → 202 둘
    - 쓰는 동안 끔, 쓰는 동안 모델 바꿈+동의, 쓰는 동안 모드 바꿈 → 포트 0회·장부 되돌림·reason
    - 쓰기 실패 → service-error·합류도 같음
    - 감시 시간·close → 장부 지움
  - `counting.test.ts`(~6)
    - 결과 다섯과 서버 인증 거절 → +1
    - `BriefingCredentialsError`·빈 프로필·`BriefingClientLoadError` → 그대로
    - 입력 상한 40,000 통과, 40,001 막힘
    - 요청 본문 `max_tokens` 16,000(`captureHandler`)
  - `samples.test.ts`(~6)
    - 여섯 편 모두 지금 데모 묶음 해시 = 파일 packHash
    - 버린 수 0, 안건 3~5
    - 샘플 POST 포트·네트워크 0회, GET 세 상태
    - 파일 없음·깨짐
    - 샘플 파일 글자 데모 세계 훑기(U34 `demoWorld`·`stringViolations`), 크기 ≤ 32KB
  - `simulation.test.ts`(~4): 플래그 + demo → 설정 sampleMode false·기본 off·동의 뒤 ready·가짜 포트. real + 플래그 → 가짜 0회. demo → real 전환. 흉내에서 `real-port` 불러오기 0회
  - `logs.test.ts`(~4): 줄마다 키 목록. 표본 글자를 메시지에 담아 던지는 주입(장부·설정·샘플 쓰기·읽기 실패, 합류 뒤 실패)에서 로그 전체 표본 0건
  - perf(U33 `briefing.perf.test.ts`)에 항목 셋: 미리보기 cold·warm, 막힘 POST warm, 샘플 POST cold·warm
  - 기존 U33 `fake-flag`·서비스 시험의 기대값을 옮긴다. 실제 모드 무시는 그대로다.
- [x] Step 10. **화면.**
  - `briefing/BriefingCard.tsx`
    - 머리: 제목 옆 배지, actions에 생성 정보 + [다시 만들기]. description은 쓰지 않는다.
    - 본문 순서, 판정 중립, 버린 수 늘 보임
    - 막힘 경고 넷, 샘플 머리 한 줄
  - `briefing/PreviewModal.tsx`(새, BR364.3)
  - `briefing/use-briefing.ts`: 미리보기 → 모달 → POST, running·pack-changed(한 번)·막힘 답 들고 있기
  - `briefing/briefing-messages.ts`: 새 문구 ko·en
  - `BriefingSlot.tsx`·`AnomalySlot.tsx`: off + sample → '샘플 없음', 링크 없음
  - `settings/BriefingSettingsPart.tsx`
    - 스위치, 상한 입력, '기간: 최근 1일'
    - 동의 상태 줄·[다시 동의]
    - 켤 때·켜진 채 받는 곳 저장 때 동의 모달, consent-stale이면 다시 열기
  - `settings/api.ts`, `settings/settings-messages.ts`
  - `settings/ConsentModal.tsx`·`consent-messages.ts`(새): `settings/`의 다른 파일을 정적으로 가져오지 않는다(`import type`만)
  - `settings/boundary.tsx`: `loadConsentModal = () => import('./ConsentModal.tsx')`를 속성으로 넘긴다.
- [x] Step 11. **화면 시험.**
  - `card.test.tsx`(~10): 머리(h2, 배지 글자, actions 안 순서), 본문 순서, 판정 넷+모르는 값 중립, 버린 수 0도, 마크업 셋 글자 그대로, 다시 만들기 세 경우와 툴팁, 샘플 머리
  - `preview-modal.test.tsx`(~6): 첫 문장 숫자, 표, 횟수 줄, 펼침 JSON, 취소 → POST 0회, 미리보기 실패
  - `blocked.test.tsx`(~4): 코드 넷 문구·링크, 특이점 목록 유지
  - `settings-part.test.tsx`(~6): 스위치 켬 → 모달(불러오기 함수 주입), 취소 → PUT 0회, 상한 오류 문구, 상태 줄 셋, 켜진 채 저장 → 모달, consent-stale → 다시 열기
  - `consent-modal.test.tsx`(~4): 네 줄, 리전 표기 셋, 빈 프로필이면 단추 꺼짐, Esc
  - 기존 U33·U35 화면 시험의 기대값을 옮긴다(본문 순서, 판정 의미, 데이터 바뀜 줄 단추). 단언 수는 그대로다.
- [x] Step 12. **도구·문서.**
  - `vite.config.ts`: `briefing-consent` 그룹, `briefing-settings`에서 두 파일 뺌
  - `check-bundle.mjs`·`.d.mts`: `BRIEFING_CONSENT_*`, `CHART_CHUNKS`, `SERVER_ONLY_TEXTS`에 `atlas-briefing-samples-v1`
  - 고정 빌드·목록 시험: U13 `check-bundle-charts`, U35 `check-bundle-u35`(SERVER_ONLY 목록), `check-bundle-u36.test.ts`(~2, 새 청크 등록과 표지)
  - `eslint.config.js`: `BRIEFING_PURE_FILES` 넷, U7 메시지 글자('demo/ 파일만'). 그 글자를 단언하는 시험의 기대값을 고친다.
  - `playwright.config.ts`: 주석 하나
  - `README.md`: 50·254·257·261행과 브리핑 절의 계정 한 줄
- [x] Step 13. **e2e.**
  - `tests/e2e/helpers/briefing.ts`: `enableFakeBriefing`(빈 프로필이면 `atlas-e2e-demo`), `resetFakeBriefing`
  - U33·U35 둘째 서버 명세: `beforeEach`/`afterEach`로 켜고 끈다.
  - U32 `anomalies.spec.ts`: 켜는 링크 단언 셋을 둘째 서버의 꺼진 상태로 옮기고, 첫 서버에는 샘플 상태 단언을 둔다.
  - Step 1 훑기에서 찾은 다른 명세도 같은 방식으로 고친다.
  - `tests/e2e/u36-briefing-controls/briefing-controls.spec.ts`. `watchProblems`, `channel: 'chromium'`.
    1. 흉내: 설정 세 상태 axe(꺼짐, 상한 0 오류, needs-renewal)
    2. 흉내: 동의 모달(needs-renewal로), 초점·Esc·초점 복귀·axe 두 테마 → 동의하고 켜기
    3. 흉내: 상한 200 → [만들기] → 미리보기 모달(초점·Esc·axe) → 보내기 → 결과 카드 axe
    4. 흉내: 상한 = 지금 used → 다른 범위 만들기 → 횟수 경고
    5. 첫 서버: 고른 인텐트 샘플(모달 없음, 머리 한 줄, 근거 펼침), 샘플 없는 범위 문구
    - `afterEach`: `resetFakeBriefing`
- [x] Step 14. **묶음 측정과 전체 확인.**
  - `npm run build` + check-bundle(Node 26·22·24)
    - (a) 진입 ≤ 706,138B. 넘으면 **멈추고 묻는다.**
    - (b) `briefing` 경로 ≤ 16,384B이고 남는 몫 ≥ 2,048B. 모자라면 `briefing-preview`로 뗀다. 불러오기는 진입 `u11-briefing/boundary.tsx`에 둔다.
    - (c) `briefing-settings` ≤ 4,096B. 넘으면 **멈추고 묻는다**(추천 (a): 새 부분을 동의 청크로).
    - (d) `briefing-consent` ≤ 4,096B
    - (e) 진입 금지·서버 전용 문자열 0건
  - `unit-test-instructions.md`의 명령, `npm run lint`(메시지 실제 수), `npm run typecheck`, `npm run demo:audit:check`
  - `npm run verify`를 끝까지 돌린다.
- [x] Step 15. **문서·추적.**
  - `code-summary.md`에 적을 것:
    - 결정과 편차(`BriefingClientLoadError`를 지움 목록에 넣은 것 포함)
    - 진입·청크 전/후(Node 22·24, 참고 Node 26)
    - perf 중앙값, 경로 커버리지
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 경계 메시지 수
    - 샘플 여섯 편의 요약(범위·언어·문장 수·packHash)
    - CI 어림
  - `source-manifest.json`과 `traceability.json`을 쓴다. target은 있는 파일 경로 하나다.
  - 커밋은 단위 체크포인트 뒤 lead가 한다(`cicd-pipeline.md` 1절).

## 기준선 단언 수 (Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 브리핑 서버 | `tests/u33-briefing-thread/server/*.test.ts`(특히 `fake-flag`, 서비스·라우트), `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts` |
| Bedrock·설정 | `tests/u35-bedrock-client/server/{startup,settings-rules,settings-routes,settings-store,check-bundle-u35}.test.ts` |
| 경계 | `tests/u31-read-robustness/server/boundaries.test.ts`, `tests/u32-anomalies/server/lint-boundaries.test.ts`, U7 메시지를 단언하는 시험(Step 1에서 `grep -rl`) |
| 화면 | `tests/u33-briefing-thread/web/*`(카드·슬롯), `tests/u35-bedrock-client/web/*`(설정 부분), `tests/u34-briefing-privacy/web/*`(가명 줄) |
| 청크 목록 | `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`, `tests/u28-visual-polish/server/check-bundle-theme-values.test.ts`, `tests/u33-briefing-thread/server/check-bundle-briefing.test.ts` |
| 설정 | `tests/u10-visual-kit/server/vitest-config.test.ts`, app-settings `SECTION_OWNERS` 시험(Step 1에서 `grep -rl SECTION_OWNERS tests`) |
| e2e | `tests/e2e/u32-anomalies/anomalies.spec.ts`, `tests/e2e/u33-*`, `tests/e2e/u35-*`, Step 1 훑기 목록 |

표 밖에서 바뀌는 시험이 나오면 먼저 세고, 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.361 |
| 2·3 | C50~C53 — NFR5.361 |
| 4·5 | US4.1(AC4.1.1~4.1.4), US4.4(AC4.4.2·4.4.3) — BR361.1·361.2, BR362, BR363.1, BR366.1~366.6, BR368.1, NFR6.368, NFR10.361, NFR10.363 |
| 6·7 | US4.1(AC4.1.1~4.1.3) — BR361, BR362.3, BR366.4·366.5, NFR2.363·2.364, NFR6.362·6.363·6.365 |
| 8·9 | US4.2, US4.4, US3.7 — BR364, BR365, BR366.3, BR367, BR368.2~368.9, NFR1.361~1.369, NFR2.361·2.362·2.365·2.366·2.368·2.369, NFR10.362 |
| 10·11 | US6.5, US4.1·4.2 화면 — BR363.3, BR364.3, BR368.3·368.6·368.7, BR369, NFR3.361~3.363, NFR4.361 |
| 12 | NFR8.362~8.364, NFR11.361, NFR2.370 |
| 13 | NFR3.361~3.363, NFR6.361 |
| 14·15 | NFR8.361~8.364, NFR9.361, 추적 의무 |

## Assumptions & Open Questions

- [assumption] Cloudscape `Header`의 actions는 좁은 폭에서 제목 아래로 내려간다(BR369.1). 캡처 점검에서 본다.
- [assumption] 진입 변화는 +60~120B로 어림한다. 판정선 706,138B를 넘으면 멈추고 묻는다(PD-3).
- [assumption] `briefing-settings`는 4,096B 안에 든다(어림 3,700~3,950B). 넘으면 멈추고 묻는다(PD-4).
- [assumption] 고정 샘플 여섯 편의 문장은 데모 묶음의 사실 값으로 쓴다. 시험이 해시·버린 수 0을 본다. 데모 기록을 바꾸지 않는다.
- [assumption] 시험은 바깥 모델·AWS·네트워크를 부르지 않는다. 데이터는 데모와 시험 파일 안에서 지어낸 값뿐이다.
