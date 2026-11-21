# 코드 생성 계획 — u33-briefing-thread

## Summary

- Builds: 특이점 위에서 브리핑 흐름을 가짜 클라이언트로 처음부터 끝까지 잇는다. 흐름은 순수 사실 묶음(정시 기준 시각, 상한 150/80, 결정적 id·SHA-256 해시) → `POST /api/v1/briefings`(검사 순서 0~8, (범위, 언어)마다 작업 하나, 등록 직전 다시 찾기, 감시 시간) → 가짜 포트(C54 모양 + `signal`) → 순수 응답 검증(모양 검사, 근거 id, 숫자 맞추기 4.6절 표, 버린 수·summary null·allDropped) → 메모리 색인과 실제 모드 디스크 캐시 `briefings/`(30일·200개·20 MB) → 브리핑 카드(새 지연 청크 `briefing`, 꺼짐이면 지금 특이점 목록)다. U32 특이점 서비스에 기준 시각 선택 인자와 목록 두 칸을 더한다. Bedrock 가져오기 경계를 저장소 전체에 미리 둔다. 실행 중인 앱은 브리핑 꺼짐이고, e2e 두 번째 서버(4782)만 시험 전용 변수로 가짜를 켠다. (BR331~BR339, US2.1·US3.1·US3.2·US3.3·US3.4·US4.6 AC2.1.1~AC4.6.4, FR2.1·FR2.5·FR3.1~FR3.5·FR3.7·FR4.8, C50·C52·C54 변경·C55·C56)
- Touches:
  - 계약 새 `src/shared/contracts/briefings.ts` + `index.ts` 다시 내보내기(LC1)
  - 서버 새 `src/server/u11-briefing/briefing/{fact-pack,numbers,verify,key,cache-codec,prompt,port,fake-port,materials,service,routes}.ts`, `u11-briefing/index.ts`(LC2~LC10)
  - U32 `src/server/u11-briefing/anomalies/service.ts`(선택 인자 `{ asOf }`, 목록 두 칸, LC11)
  - 새 `src/server/app-settings/briefing-cache.ts`, `app-settings/index.ts`(LC12)
  - `src/server/main.ts`(LC13)
  - 웹 새 `src/web/u11-briefing/briefing/{BriefingSlot,BriefingCard,BriefingSentence}.tsx`·`use-briefing.ts`·`briefing-messages.ts`, `boundary.tsx`·`messages.ts`(`bundlesOf` `prefix` 인자, LC14)
  - `vite.config.ts`, `scripts/check-bundle.mjs`(+`.d.mts`), `vitest.config.ts`, `eslint.config.js`, `playwright.config.ts`, README(LC15)
  - 새 시험 폴더 `tests/u33-briefing-thread/{fixtures,server,server/perf,web}/`, e2e 명세 1, U32 시험의 새 분기
- Tests: 새 단위·통합 약 170개다. 묶음 ~15, 숫자 ~30, 검증 ~15, 키·형식 ~12, 캐시 파일 ~12, 서비스·신뢰성 ~30, 특이점 서비스 ~5, 경로 ~15, 로그 ~5, 경계 ~8, 화면 ~20이다. perf 1파일(~9), e2e 1명세(~6). 기존 시험은 기대값만 바꾸고 단언 수를 유지한다(아래 표).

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

- 데이터 모델: C50·C52·C55·C56 계약 타입(LC1), 캐시 항목 형식(판 번호 1)
- 데이터 접근: app-settings `briefing-cache.ts`(폴더·원자 쓰기·lstat 읽기·정리)
- 비즈니스 로직: 순수 다섯(사실 묶음, 숫자, 검증, 키, 형식), 지시문, 포트·가짜, 재료 모으기, 서비스, U32 특이점 서비스 바꿈
- API: `GET`·`POST /api/v1/briefings`, main.ts 연결
- 화면: `briefing/` 지연 청크의 카드·문장·상태 훅·문구, `boundary.tsx` 두 자리

러너는 기존 Vitest(server·web·perf)와 Playwright다. 기준은 기능 설계(`rules.md` BR331~BR339, `functional-spec.md` 4.1~4.7절·7·8절, `frontend-components.md`), NFR 설계 다섯 문서와 `logical-components.md`(LC1~LC16), 인프라 설계 `infrastructure-specification.md` 4절·`cicd-pipeline.md` 2·3절이다. 검토 지적과 반영은 `construction/{functional-design,nfr-requirements,nfr-design,infrastructure-design}/memory.md`에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 돌린다.
  - `npm test`(2,689개·97.17%와 같은지), `npm run test:e2e`(193개), `npm run build` 뒤 check-bundle(Node 26과 `npx -y node@22 scripts/check-bundle.mjs`). 진입 측정 1로 U31 뒤 Node 22 705,342B, `anomalies` 3,453B와 같은지 본다.
  - `grep -c "message:" eslint.config.js`(50), PATH_TARGETS 개수(62), perf include 줄 수(8)를 센다.
  - 바뀔 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 단언 수를 센다(아래 표).
  - 러너 설정: `vitest.config.ts`에 server include `tests/u33-briefing-thread/server/**/*.test.ts`, server exclude `tests/u33-briefing-thread/server/perf/**`, web include `tests/u33-briefing-thread/web/**/*.test.tsx`, perf include `tests/u33-briefing-thread/server/perf/**`를 더한다.
  - 단위 한정 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다.
- [x] Step 2. **묶음·e2e 서버 등록과 첫 측정 둘.**
  - `vite.config.ts`: `isBriefingModule(id)`(폴더 `/src/web/u11-briefing/briefing/`)로 그룹 `briefing`을 더하고, `isAnomaliesModule`은 그 폴더를 뺀다.
  - `scripts/check-bundle.mjs`(+`.d.mts`): `BRIEFING_CHUNK = 'briefing'`, `BRIEFING_LIMIT_BYTES = 16_384`, `CHART_CHUNKS`에 더하고, `ENTRY_FORBIDDEN_TEXTS`에 두 패키지 이름을 더한다.
  - 빈 `briefing/BriefingSlot.tsx`(AnomalySlot만 그림)와 `boundary.tsx` 두 자리의 불러오기 바꿈, `messages.ts` `bundlesOf`의 선택 인자 `prefix`를 넣는다.
  - **첫 측정 1:** build + check-bundle(Node 26·22). 진입 몫(판정 Node 22, 목표 +300B)과 `briefing path` 줄을 본다. +300B를 넘으면 매니페스트로 진입에 새로 든 모듈을 찾아 옮긴다.
  - **첫 측정 2:** 실제 U4 슬롯(실제 `DecisionIndex`, U12 hero 세계 방식)으로 인텐트 2,000개의 `timeline()` + `aggregateOf` cold를 한 번 잰다(시험 파일 밖 임시 스크립트는 git이 무시하는 `coverage/u33-measure/`에 둔다). cold 600ms를 넘으면 재료 모으기를 U4 `scopeRuns(keys)` + 시간 규칙 함수로 짠다(performance-design.md 3절).
  - `playwright.config.ts`: `webServer`를 배열로 바꾸고 두 번째 서버를 더한다(infrastructure-specification.md 4절의 명령, `E2E_BRIEFING_PORT = 4782`와 `E2E_BRIEFING_DATA_DIR` 내보내기). 기존 `E2E_PORT`는 그대로다.
- [x] Step 3. **계약(데이터 모델) 구현과 시험.**
  - 새 `briefings.ts`: `BriefingState`(off·ready·generating·done·failed, `packHash`, `dataChanged`, `regenerateAllowed`, `sample`), `BriefingView`(판정 넷, 요약·안건·특이점 설명·다음 결정, 문장마다 근거 `{ factId, label, value, unit, source }`, `droppedCount`, `allDropped`, 생성 시각·모델·asOf), C52 요청, C55 `FactPack`·`Fact`, C56 `BriefingOutput`, 실패 코드 다섯, `*_REQUIRED_FIELDS`.
  - `tests/u33-briefing-thread/server/contracts.test.ts`(~4): 필수 필드 표, 열거 값, 기존 계약 그대로.
- [x] Step 4. **데이터 접근 구현 — 캐시 파일.**
  - 새 `app-settings/briefing-cache.ts`: `BRIEFINGS_DIR = 'briefings'`, 0700(첫 쓰기 때 만듦, 넓으면 좁힘, 링크·폴더 아님이면 디스크 끔), 이름 `^[0-9a-f]{32}\.json$`·임시 `\.tmp-`, `list()`, `load(name)`(lstat 일반 파일, 256 KiB), `write(name, text, isCurrent)`(`wx` 0600 → fsync → `isCurrent()` → rename → 폴더 fsync), `remove`, `clear`, `sweepTemp`. 경로는 바깥에 드러내지 않는다. `sections.ts`의 `FILE_MODE`·`WriteOps`를 쓴다.
- [x] Step 5. **캐시 파일 시험.**
  - `briefing-cache.test.ts`(~10): 권한·이름 꼴(S6), 넓은 모드 좁힘, 링크 폴더 → 끔, 쓰기 실패 주입 → 임시 삭제, `isCurrent` 거짓 → 임시 삭제, 256 KiB 넘음 → 지움, 링크 파일 남김, 임시 정리, 다른 이름 남김.
  - `rollback.test.ts`(~1): 지금 `prepareDataDir`가 `briefings/`와 그 파일을 남김(NFR6.337).
- [x] Step 6. **비즈니스 로직 구현 — 순수 다섯과 지시문.**
  - 새 `fact-pack.ts`: `FactPackInput`(숫자·enum·이름 글자만), 출처 표(BR331.2), 범위별 사실(BR331.3), 세 층과 줄 단위 빼기, 라벨 정리(`[\p{Cc}\p{Cf}]` 지움, 코드 포인트 120개), 정렬·`f-<n>`, 키 정렬 JSON SHA-256 `packHashOf`(asOf 제외).
  - 새 `numbers.ts`: 가리기 → 뽑기 → 후보 → 맞추기(functional-spec.md 4.6절 표가 원본). 라벨 가리기는 글자 찾기(`indexOf`)로 하고 실행 중 `RegExp`를 만들지 않는다.
  - 새 `verify.ts`: 모양 검사(모르는 필드 포함 → invalid-output), 문장 검증(근거 id → 숫자), 버린 수·summary null·allDropped, `VerifiedBriefing`.
  - 새 `key.ts`: `keyIdOf([scopeKind, scopeKey, lang, packHash, modelId, promptVersion])`(JSON 배열 SHA-256 앞 32자), `scopeLangKeyOf`.
  - 새 `cache-codec.ts`: 항목 인코딩, 엄격 디코딩(reviver 없음, 알려진 필드만 복사, 금지 키, 판 번호 1, keyId 다시 내서 이름과 비교) → 항목 또는 이유 이름.
  - 새 `prompt.ts`: 고정 지시문(숫자 규칙 문장, 판정 고르기, "이 언어로 쓴다"), `PROMPT_VERSION = 'u33-1'`, 출력 JSON 스키마(C56).
- [x] Step 7. **순수 다섯 시험.**
  - `fact-pack.test.ts`(~15): 두 범위·출처 표·C55 모양, 상한(2,000 인텐트 스페이스 → 150)·뺀 순서, 정시 셋 같은 해시·다음 정시 다른 해시, 섞인 입력 같은 해시, 값 하나 다른 해시, 라벨 정리(S3), 표본 글자 0건.
  - `numbers.test.ts`(~30): 4.6절 표의 모든 줄과 가리기·뽑기 경계.
  - `verify.test.ts`(~15): 모양 표본(맞음, 필드 없음, 판정 모름, 안건 2·6개, 200자 넘음, 근거 7개, 모르는 필드), 근거 없음·없는 id·숫자 다름 → 버린 수 3, summary null, allDropped.
  - `key-codec.test.ts`(~12): keyId 고정 값·구분자 충돌 없음, 왕복, 잘린 JSON, 모르는 필드, `__proto__`, 판 다름, keyId 다름, 길이·모양.
  - `npx vitest run --coverage tests/u33-briefing-thread`로 다섯 파일 ≥ 95%.
- [x] Step 8. **비즈니스 로직 구현 — 특이점 서비스·포트·재료·서비스.**
  - U32 `anomalies/service.ts`: `anomalies(scope, options?: { asOf?: string })`, asOf 밀리초 정규화, 목록 두 칸(가장 최근 순, 다른 스냅샷 칸 지움), `memoSnapshotId`·`memoList`·`clearMemo`·`builds` 뜻 유지.
  - 새 `port.ts`: C54 `BriefingModelPort`(+ `signal`), `BriefingModelConfig`, 결과 코드. 새 `fake-port.ts`: 묶음 앞쪽 사실을 그대로 인용하는 결정적 출력, `usage`·`stopReason`, `describeRecipient` `{ crossRegion: false }`.
  - 새 `materials.ts`: 구조 타입 문(U3·U4·U5·U6·U9·U10·U11), asOfHour(UTC 정시 내림) 다시 계산, 대기 상위 15 최소 힙, 필드 단위 복사.
  - 새 `service.ts`: GET 상태(작업 색인 먼저, 작업 중 `packHash`는 작업의 해시), POST 검사 순서 0~8, `enabledFor(dataMode)`, 호출 전 keyId(모델 설정의 `modelId`), 등록 직전 다시 찾기, 작업 `{ keyId, dataMode, token, startedAt, controller, timer }`, `setImmediate`로 호출, 감시 시간 `timeoutMs + 5초`(`unref`), 동기 `finish`, 실패 기록 15분·500개, 메모리 색인 두 칸(실제·샘플), 디스크 쓰기 줄·`persisted: false` 다시 쓰기, 정리(30일·200개·20 MB), `startLoading`(기다림 2초 상한, 합칠 때 메모리 우선), `close`, 닫힌 로그 타입 `BriefingLog`(observability-design.md 1절), `withStableSnapshot` 5회 → `BriefingRetryError`. 시계·타이머 주입.
- [x] Step 9. **비즈니스 로직 시험.**
  - `anomaly-asof.test.ts`(~5): 번갈아 부름 `builds` 2, 샘플 `builds` 1, 글자 꼴 다른 같은 시각 한 칸, 스냅샷 바뀜 → 옛 칸 없음, 인자 없으면 지금과 같음. U32 `tests/u32-anomalies/server/service.test.ts`는 그대로 녹색이어야 한다.
  - `service-states.test.ts`(~10): 상태 다섯, 검사 순서 0~8 갈래마다 응답·가짜 호출 수, regenerateAllowed, dataChanged, 언어 둘 각 한 번.
  - `service-jobs.test.ts`(~10): 같은 키 POST 둘 → 호출 1, 느린 재료 문 + 동시 POST 둘(같은 키·다른 키) → 호출 1, 작업 중 GET → 재료 문 호출 0·`generating`, 감시 시간 → failed(timeout)·늦은 응답 버림, 15분 → ready, 실패 뒤 같은 키 POST → 다시 호출, 스냅샷 다섯 번 바뀜 → 409, 작업 중 스냅샷 바뀜 → 작업 계속.
  - `service-cache.test.ts`(~10): 같은 정시 안 다시 읽기 → 호출 0, 사실 하나 바뀜 → 호출 1, 실제 모드 파일 쓰기·다시 켠 뒤 적중, 샘플 모드 폴더 없음, 쓰기 실패 → 메모리에 남음·다음 성공 때 다시 씀, 시작 정리(임시·깨진 파일·이유 이름), 정리 상한, 기다림 2초 상한, `close`.
  - `logs.test.ts`(~5): O1~O4, S5(표본 글자를 묶음 라벨·가짜 출력·범위 키에 담아 생성 성공·실패·버림 → 0건).
  - `fake-port.test.ts`(~3): e2e 가짜 출력이 검증을 모두 통과, `modelId` fake, 받은 인자 모양(S4).
- [x] Step 10. **API 구현과 시험.**
  - 새 `routes.ts`: `GET /briefings`(닫힌 질의 `spaceKey`|`intentKey`·`lang`), `POST /briefings`(`bodyLimit: 1_024`, `preValidation` 415, 본문 스키마, 핸들러 첫 줄 범위 하나 검사), 플러그인 `onSend` no-store, `{ data, meta }`. `u11-briefing/index.ts` 내보내기.
  - `main.ts`: 특이점 서비스 다음에 `createBriefingCacheStore`·가짜 포트·모델 설정·`enabledFor`(변수 한 번 읽음)로 `BriefingService`, 켜지면 `briefing-fake-enabled` 경고, `listen` 바로 다음 줄에서 `startLoading()`, 닫기에서 `close()`, 경로 등록.
  - `routes.test.ts`(~12): S1(GET 400 여섯, 404, no-store), S2(403 둘, 413, 415, 400 여섯, 404, 모든 응답 no-store, 403 기록), 409 pack-changed·regenerate-not-needed.
  - `fake-flag.test.ts`(~3): S8 세 조합과 경고 한 줄.
- [x] Step 11. **화면 구현.**
  - `briefing/use-briefing.ts`: GET(useResource), generating 동안 1초 간격 다시 읽기(그 밖 상태·화면 떠남 → 멈춤), POST(`apiPost`), 409 pack-changed → 다시 읽기 + 안내.
  - `briefing/BriefingSlot.tsx`: 상태 조회 중과 off는 `AnomalySlot`, 그 밖은 `BriefingCard`.
  - `briefing/BriefingCard.tsx`·`BriefingSentence.tsx`: 머리(제목, "AI 생성" 배지와 설명 Popover, 생성 시각·모델), 판정 배지(U38, allDropped에서 숨김), 네 항목, 문장마다 [근거](`aria-expanded`, `aria-label`에 문장 순서), 버린 수, dataChanged 줄, allDropped 줄 + 특이점 목록, 실패 코드 줄 + [다시 시도], 진행 표시(이름 있음). 시험 id는 observability-design.md 3절. 글자는 모두 React 글자 자식이다.
  - `briefing/briefing-messages.ts`: frontend-components.md 5절 문구(ko·en, `u11.briefing.` 접두사, `bundlesOf(pairs, prefix)`).
  - 색·간격은 U37 토큰과 U38 배지만 쓴다.
- [x] Step 12. **화면 시험과 e2e.**
  - `tests/u33-briefing-thread/web/`: `briefing-card.test.tsx`(~10: 상태 일곱, 판정 배지 넷·allDropped에서 숨김, 요약 빈 자리 문구, 버린 수, 마크업 글자 그대로 S10), `briefing-slot.test.tsx`(~5: 조회 중·off에 특이점 목록, 1초 간격과 멈춤, 409 다시 읽기, 조회 실패 그 자리만), `briefing-a11y.test.tsx`(~3: [근거] Enter·Space·`aria-expanded`, 진행 이름), `briefing-messages.test.ts`(~2: ko·en 쌍).
  - 새 `tests/e2e/u33-briefing-thread/briefing.spec.ts`(Chromium channel, 4782 서버, `E2E_BRIEFING_PORT`로 만든 ORIGIN만, ~6): 팀 상세·인텐트 요약에서 만들기 → 카드, 열어 두기만 → ready 그대로, 근거 펼침 키보드, axe 0건(라이트·다크, ready·generating·done), `watchProblems`, ko·en.
  - 바뀌는 기존 화면 시험(`tests/u32-anomalies/web/{anomaly-slot,anomaly-count}.test.tsx`)은 기대값만 고친다. 단언 수는 유지한다.
- [x] Step 13. **설정·경계·perf·README.**
  - `eslint.config.js`: 브리핑 순수 블록(파일 다섯, 새 메시지), Bedrock 바탕 블록(공통 블록 바로 뒤), `withBedrockBoundary(blocks)`(`'error'` 배열에 덧붙임, `'off'` 한 곳 바꿈), 맨 뒤 예외 블록(`bedrock-client.ts`, `u11ServerImportRule()`·`u11ServerSyntaxRule()` 같은 함수). 메시지 50 → 52를 다시 센다.
  - `tests/u33-briefing-thread/server/lint-boundaries.test.ts`(~6): S9의 넷(가짜 글자 네 곳·예외 파일, `calculateConfigForFile` 전부, 순수 파일 시계·fs, `.js`·`.mjs` 글자 검사). check-bundle 진입 금지 글자 시험(~2).
  - `vitest.config.ts`: PATH_TARGETS 62 → 67(새 순수 파일 다섯, 소유 `u33-briefing-thread`), perf 8 → 9. `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값.
  - U13 `check-bundle-charts.test.ts`와 U32 `check-bundle-anomalies.test.ts`의 목록·폴더 기대값(단언 수 유지).
  - 새 perf `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`(~9): performance-design.md 5절 표(예열 1회 + 5회 중앙값, CI 2배). 세계는 U32 `anomalyWorld` + U33 `fixtures/briefing-doors.ts`(runs가 든 타임라인), 한 스페이스 2,000 인텐트 변형.
  - README: 브리핑 캐시 폴더 `briefings/`(실제 모드, 30일·200개·20 MB)와 손으로 지우는 법, 시험 전용 변수는 샘플 모드에서만 듣는다는 것.
- [x] Step 14. **단위 한정 실행과 전체 확인.**
  - `unit-test-instructions.md`의 명령을 돌린다. 새 순수 파일 다섯 ≥ 95%, 공유 경로(`anomalies/service.ts`, U32 한정 실행)는 기존 목표.
  - `npm run lint`(경계 52), `npm run typecheck`, `npm run verify`를 끝까지 돌린다.
  - 진입 측정 3(다 넣은 뒤): Node 26·22, 판정 Node 22. +300B 이하면 진행한다. 넘으면 매니페스트로 새 진입 모듈을 옮기고, 그 뒤 +600B 이하면 이유를 적고 진행, 넘으면 멈추고 묻는다. `briefing` 경로 ≤ 16,384B, `anomalies` ≤ 16,384B, 정적 도달 없음, 진입 금지 글자 0.
  - **CI 푸시 전 어림**: Node 24 기준선 36분 28초 + 새 e2e 수 × 5.4초 + 새 시험 파일 로컬 Vitest 시간 × 1.6. 37분을 넘으면 푸시 전에 요청자에게 e2e 나누기를 묻는다(cicd-pipeline.md 2절).
- [x] Step 15. **문서·추적.**
  - `code-summary.md`에 다음을 적는다.
    - 결정과 편차
    - 첫 측정 둘(진입, 실제 U4 타임라인 cold)과 고른 재료 모으기 방식
    - 진입 측정 세 지점(Node 26·22), 청크 전/후
    - perf 실측(GET cold·warm 두 범위와 한 스페이스 2,000, 캐시 적중, 202, 순수 둘, 시작 색인)
    - 경로 커버리지 실측
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - CI 시간 어림(기준 U31 Node 22 Vitest 612.9초·e2e 11.0분, Node 24 986.3초·17.3분)
  - `source-manifest.json`과 `traceability.json`(AC2.1.1~AC4.6.4·BR331~BR339·NFRx.33y → 실제 파일)을 쓴다.
  - 커밋·푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다(경로를 하나씩 지정, `git diff --cached --name-only` 대조).
- [x] Step 16. **Build and Test Loop-back 2 고치기(2026-11-20).** 근거는 `construction/build-and-test/test-results.md` "Loop-Back Log" 2다. 요청자가 승인한 실제 Bedrock 확인 호출에서 Bedrock은 답했지만 `invalid-output`이었다. U35 `toWireSchema`가 구조화 출력이 받지 않는 제한(`maxLength`, `maxItems`, `minItems` 3, `pattern`, `uniqueItems`)을 빼는데, 지시문에도 그 제한이 없어서다. 검증 규칙(하나라도 넘으면 답 전체를 버림, BR332)은 바꾸지 않는다.
  - (a) **지시문.** `src/server/u11-briefing/briefing/prompt.ts`의 `COMMON_LINES`에 출력 제한을 `OUTPUT_LIMITS`에서 만든 문장으로 더한다. 숫자를 손으로 쓰지 않아 상수와 어긋나지 않게 한다. 넣을 제한은 다음과 같다.
    - 문장마다 글자 1~`textMax`(200)자
    - 근거 id 1~`factIdsMax`(6)개, 서로 다르고 `f-<숫자>` 꼴
    - 요약 문장 1개, 안건 `items` 3~5개, 특이점 `anomalyNotes` 0~5개, 다음 결정 `nextDecisions` 0~3개
    - 출력 JSON 말고 다른 말을 덧붙이지 않음(지금 줄 그대로)

    `PROMPT_VERSION`은 'u34-1' → 'u33-2', `ORG_PROMPT_VERSION`은 'u44-1' → 'u44-2'로 올린다. 판이 키에 들어가므로 이전 실제 캐시와 섞이지 않는다. 샘플 브리핑은 묶음 해시로 고르므로 바뀌지 않는다(시험으로 확인). 지시문에 '3~5'처럼 범위를 쓰지 말라는 기존 줄과 부딪치지 않게, 범위는 "at least 3 and at most 5"처럼 말로 쓴다.
  - (b) **막힌 규칙 이름.** `verify.ts`의 `checkShape`가 막은 규칙을 이름 하나로 돌려준다. 이름은 `keys`, `verdict`, `summary`, `text-length`, `fact-ids`, `items-count`, `notes-count`, `decisions-count` 가운데 하나다. `verifyBriefing`의 `invalid-output` 결과에 `shape: <이름>`을 싣는다. `service.ts`의 `briefing-job-done` 로그 줄은 `invalid-output`일 때 `shape` 키 하나를 더한다. 이름만 남기고 글자·값·id는 남기지 않는다(project.md Forbidden: 로그에는 토큰 수·비용·결과 코드만 — 결과 코드의 세부다).
  - (c) **시험.**
    - 지시문 두 판에 제한 문장 넷이 들어 있음(`OUTPUT_LIMITS` 값과 같은 숫자)과 판 번호
    - 규칙 이름마다 하나씩 막히는 가짜 출력 → 그 이름
    - `invalid-output` 로그 줄의 키 목록(`shape` 하나만 더해짐)과 글자 0건
    - 샘플 여덟 편의 해시와 버린 수 0이 그대로
    - 판 번호를 단언하는 기존 시험의 기대값을 옮긴다(`tests/u34-briefing-privacy/server/prompt-contracts.test.ts`, `tests/u44-org-briefing/server/{prompt,codec-org,service-org}.test.ts`, `tests/u35-bedrock-client/server/cache-codec-v2.test.ts`, `tests/u43-space-status-glossary/server/fact-pack-terms.test.ts`, `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`, 로그 키 목록을 단언하는 U33·U36 `logs.test.ts`). 단언 수는 줄이지 않는다.
  - (d) **확인.** `npx vitest run --coverage tests/u33-briefing-thread`(경로 95%), 위 시험 폴더들, `npm run lint`, `npm run typecheck`, `npm run verify`. 실제 Bedrock 확인 호출은 이 단계가 하지 않는다. Build and Test가 요청자 승인 뒤에 다시 한다.
  - (e) **기록.** `code-summary.md`에 "Build and Test Loop-back 2" 절(바꾼 파일, 판 번호, 기대값을 옮긴 시험과 단언 수, 규칙 이름 목록)을 더하고 `source-manifest.json`을 갱신한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 특이점 | `tests/u32-anomalies/server/service.test.ts`, `tests/u32-anomalies/server/perf/anomalies.perf.test.ts`(그대로 녹색이어야 하는 곳) |
| 브리핑 자리 | `tests/u32-anomalies/web/{anomaly-slot,anomaly-count}.test.tsx`, `tests/e2e/u32-anomalies/` 명세 |
| 묶음 | `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`, `tests/u32-anomalies/server/check-bundle-anomalies.test.ts`, `tests/u28-visual-polish/server/check-bundle-theme-values.test.ts`(진입 금지 글자 목록) |
| 설정·경계 | `tests/u10-visual-kit/server/vitest-config.test.ts`, `tests/u32-anomalies/server/lint-boundaries.test.ts`, 경계 메시지 개수를 보는 시험 |
| e2e 설정 | `E2E_PORT`를 가져오는 e2e 명세(u13·u14·u17·u24 등 — 바뀌지 않아야 함) |

표 밖에서 바뀌는 시험이 나오면 먼저 세고 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.331, NFR9.331·9.332 |
| 2 | NFR8.331~8.333, NFR1.331(첫 측정), BR337.2(e2e 서버) |
| 3 | C50·C52·C55·C56, NFR5.331 |
| 4·5 | US3.4(AC3.4.5) — BR336.2·336.5, NFR2.335·2.336, NFR6.335·6.337 |
| 6·7 | US2.1(AC2.1.1~AC2.1.4) — BR331.1~331.7, US3.2(AC3.2.1~AC3.2.4) — BR332·BR333, US3.3(AC3.3.1~AC3.3.3) — BR334, BR335.8, BR336.1, NFR1.334·1.336, NFR2.332 |
| 8·9 | US3.1(AC3.1.1~AC3.1.4), US3.4(AC3.4.1~AC3.4.6), US4.6(AC4.6.1) — BR335.1~335.7, BR336.1~336.4, BR337.1, NFR1.331~1.333·1.337~1.339, NFR2.333·2.334, NFR6.331~6.336·6.338·6.339 |
| 10 | US4.6(AC4.6.1·AC4.6.2) — BR337.2, BR338.1~338.3, NFR2.331·2.337 |
| 11·12 | US3.1(AC3.1.1·AC3.1.2·AC3.1.4), US3.3(AC3.3.1~AC3.3.3) — BR333.3, BR334.2·334.3, BR339.1~339.3, NFR3.331, NFR4.331, NFR6.340, NFR12.331, NFR2.339 |
| 13 | US4.6(AC4.6.3·AC4.6.4) — BR337.3, NFR2.338, NFR9.331·9.332, NFR11.331, NFR1.331~1.334·1.338 |
| 14·15 | NFR8.331·8.332, NFR9.331, 추적 의무 |

## Assumptions & Open Questions

- [assumption] 진입 증가는 어림 +30~150B로 목표 +300B 안이다. 새 진입 문구가 없기 때문이다.
- [assumption] 재료 모으기 cold 600ms는 어림이다. Step 2의 첫 측정 2로 확인하고, 넘으면 `scopeRuns` 방식으로 짠다. 그래도 perf 한도를 넘으면 한도를 올리지 않고 멈추고 묻는다.
- [assumption] `briefing` 청크 경로는 `anomalies` 청크를 포함해 어림 약 8.5KB다. 시작 한도 16,384B는 실측 뒤 U21처럼 줄일 수 있지만, U36이 카드를 키우므로 이 단위에서는 줄이지 않는다.
- [assumption] Playwright 1.64.1은 `webServer` 배열을 하나씩 띄운다(인프라 검토 확인). 버전이 바뀌지 않는 한 두 번째 서버 명령에 기다림을 넣지 않는다.
- [assumption] 이 단위는 실제 Bedrock을 부르지 않는다. 시험·e2e·CI 모두 가짜 포트다. 실제 클라이언트와 수동 확인 1회는 U35·Build and Test다.
