# 코드 생성 계획 — u34-briefing-privacy

## Summary

- Builds: 브리핑 사실 묶음의 개인정보와 오래됨을 만든다.
  - **바깥으로 나가는 글:** 모든 이름 글(범위·인텐트·스페이스·단계 이름, 특이점 대상 라벨 — 결정 필요 행 제목 포함)이 한 관문을 지난다. 관문은 조각 목록 정리 일곱 단계다. 남길 문자만 남기고(Q4 A), 마크업은 지우고, 모르는 이메일은 "-"로 바꾸고, 가명 경계를 지켜 120자로 자른다. 사실 묶음 JSON의 문자열은 정해진 자리·형식에만 있다.
  - **사람:** 사람별 사람 결정 수를 '사람 N' 사실로 넣는다(Q1 A, 스페이스는 8명). 라벨 속 아는 이름·이메일도 그 사람의 가명으로 바꾼다(Q2 A).
    - 가명 번호는 결정적이고, 해시는 번호와 사람의 대응까지 담는다(`people` 칸).
    - 가명표는 서버 메모리 LRU 400에만 둔다.
  - **되돌리기:** 화면 응답 직전에 '사람 N'·'Person N'을 실명으로 되돌린다(Q3 A). 가명표가 없는 이전 브리핑은 그대로 두고 카드에 안내 한 줄을 보인다(Q5 A).
  - **검증·지시문:** 응답 검증은 가명 속 숫자를 가린다. 지시문에 가명 줄을 더하고 판 `u34-1`·`schemaVersion` 2로 올린다.
  - **오래됨:** 범위 프로젝트의 출처가 오래됐으면 `stale`·`staleAsOf`를 싣고, 시간 값은 마지막 정상 시각에서 잰다.
  - **닫힌 쪽 실패:** 사람 문이 실패하면 묶음을 만들지 않는다. `BriefingPeopleDoorError`이면 500, 스냅샷이 계속 다르면 409다.
  - 근거: BR341~BR349(`change:` 줄 포함), US2.2 AC2.2.1~AC2.2.4, US2.3 AC2.3.1~AC2.3.5, US2.4 AC2.4.1~AC2.4.2, FR2.2~FR2.4, NFR2·NFR6, 기능 설계 Q1~Q5 A.
- Touches:
  - 서버 `src/server/u11-briefing/briefing/`
    - 새 파일: `privacy.ts`(순수), `people-door.ts`
    - 고치는 파일: `fact-pack.ts`, `materials.ts`, `service.ts`, `verify.ts`, `prompt.ts`
  - 계약: `src/shared/contracts/briefings.ts`(`FACT_SUBJECT_KINDS`에 `person`, `BriefingView.pseudonymsKept?`)
  - 배선: `src/server/main.ts`(U3 사람 캐시를 `guardPeopleDoor`로 감쌈)
  - 화면: `src/web/u11-briefing/briefing/{BriefingCard.tsx,briefing-messages.ts}`
  - 설정: `vitest.config.ts`(server·perf·web include, PATH_TARGETS 72 → 73), `eslint.config.js`(`BRIEFING_PURE_FILES` 다섯 → 여섯, 메시지 수 그대로)
  - 시험: 새 시험 `tests/u34-briefing-privacy/{server,web,fixtures}/`, 기대값을 옮기는 U33 시험(아래 표)
- Tests:
  - 새 단위·통합 시험 약 75개다.
    - privacy 순수 ~25, 사실 묶음 ~10, 검증 가림 ~4, 지시문·계약 ~4, 재료 ~8, 사람 문 ~4, 서비스 ~10, 데모 세계 ~5, 린트 ~2, 화면 ~3
  - perf 항목 셋이 더해진다(perf 프로젝트 10파일). 새 e2e 명세는 없다.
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

해당하는 층은 넷이다.
- **데이터 모델:** 계약(`briefings.ts`)의 대상 종류·선택 필드, 사실 묶음 판
- **비즈니스 로직(순수):** `privacy.ts`, `fact-pack.ts`의 사람 층·오래됨·해시, `verify.ts`의 가림
- **데이터 접근·API:** 재료 모음(`materials.ts`의 사람 세기·사람 문·오래됨), `people-door.ts`, `service.ts`의 가명표·되돌리기·응답 필드
- **화면:** 카드 안내 한 줄

기준이 되는 문서는 다음과 같다.
- 기능 설계: `rules.md` BR341~BR349와 `change:` 줄, `functional-spec.md`, `entities.md`
- NFR 요구 여섯
- NFR 설계: `security-design.md`(2~7절), `performance-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`
- 인프라 설계: `cicd-pipeline.md` 2·3절, `infrastructure-specification.md`

검토 지적과 반영은 각 단계의 일기(`construction/u34-briefing-privacy/*/memory.md`)에 있다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 한다.
  - **돌려서 숫자를 적는다:**
    - `npm test`: 3,124개, 97.18%인지
    - `npm run test:e2e`: 225개
    - `npm run build` 뒤 check-bundle: Node 26, `npx -y node@22 scripts/check-bundle.mjs`, `npx -y node@24 scripts/check-bundle.mjs`
    - 진입 Node 22·24는 704,755B인지 확인한다. 판정선은 기준 + 60B다.
    - `briefing` 청크 바이트
  - **U33 단독 커버리지:** `npx vitest run --coverage tests/u33-briefing-thread`. `fact-pack.ts`의 줄 %와 `Uncovered Line #s`(기준 0줄)를 적는다.
  - **개수:** `grep -c "message:" eslint.config.js`(52), PATH_TARGETS 개수(72), perf 프로젝트 파일 수(9)
  - **단언 수:** 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`
  - **확인할 것:**
    - U33 시험 세계 틀(`tests/u33-briefing-thread/fixtures/`)의 문 모양
    - U3 사람 캐시의 `people()` 답과 매핑 판(`mirror.version`)을 꺼낼 길
    - `demoSnapshot`·`loadDemoMapping`·`resolvePeople`·`tmp-data-dir.ts`의 쓰임새
    - 데모 데이터의 10자 이상 원문 수(검토 어림 17~18)
  - **러너 설정:**
    - `vitest.config.ts` server 프로젝트 `include`에 `tests/u34-briefing-privacy/server/**/*.test.ts`를 더하고, `exclude`에 `tests/u34-briefing-privacy/server/perf/**`를 더한다.
    - perf 프로젝트 `include`에 `tests/u34-briefing-privacy/server/perf/**`를 더한다.
    - web 프로젝트 `include`에 `tests/u34-briefing-privacy/web/**/*.test.tsx`를 더한다.
    - 빈 폴더에서는 "no test files"다. 첫 시험을 쓴 뒤 `.ts`·`.tsx`·perf가 각각 잡히는지 본다.
- [x] Step 2. **계약·판·지시문·린트 목록.**
  - `briefings.ts`: `FACT_SUBJECT_KINDS`에 `'person'`을 마지막으로 더한다(정렬 순서 space·intent·stage·person). `BriefingView`에 `pseudonymsKept?: boolean`을 더한다. `*_REQUIRED_FIELDS`는 그대로다.
  - `fact-pack.ts`: `FACT_PACK_SCHEMA_VERSION` 2, 출처 표에 `u4.events.humanDecisionsByPerson`을 더한다.
  - `prompt.ts`: 가명 줄 하나를 더한다(BR343.2). 문구는 이렇다: "People appear only as pseudonyms such as 사람 1: copy each pseudonym exactly as written, in any language, and never guess who it is." `PROMPT_VERSION` `u34-1`.
  - `eslint.config.js`: `BRIEFING_PURE_FILES`에 `'privacy'`를 더한다.
- [x] Step 3. **순수 `privacy.ts` 구현.** security-design.md 2~5절이 기준이다.
  - `cleanLabel(raw, matcher, preferred)`: 조각 목록을 만든다. 일곱 단계 가운데 1~5단계다. 2단계 끊기는 4단계 뒤에 한 번 더 한다. 이메일은 `@` 기점 선형 훑기다.
  - `buildNameMatcher(identities)`: 두 글자 열쇠 색인이다. 라틴 판정 `[a-z0-9 .,'_@+-]`, 라틴 3글자·경계, 그 밖 2글자. 글 전체에서 긴 맞음을 먼저 고르고, 경계에 실패하면 짧은 후보로 간다. 주인은 `preferred`를 먼저, 그다음 personKey 오름으로 고른다.
  - `assignPseudonyms`, `pseudonymDigest`(stableJson 배열의 SHA-256)
  - `renderLabel(segments, numbers)`: 가명 양옆이 글자·숫자이면 공백을 넣는다. 가명 경계에서 120자로 자르고, 빈 글이면 "-"다.
  - `personLayer`(사람 사실 묶음 조립 — 결정 수 내림·personKey 오름, 스페이스 8명)
  - `reverseText`(경계 리터럴), `pseudonymMaskLabels`, `isPseudonymLabel`
  - 모든 정규식은 리터럴이다. `g` 리터럴은 `replace`·`matchAll`에만 쓴다.
- [x] Step 4. **privacy 시험.**
  - `tests/u34-briefing-privacy/server/privacy.test.ts`(~25): security-design.md 7절의 BR342 표본 전부를 넣는다.
    - R-02 넷, R-03 셋, R-06 넷, 이메일 경계 셋
    - 지시문 표본 넷
    - 120자 경계의 '사람 12'
    - 같은 입력 같은 결과, 입력 순서 섞기
    - 대응 다이제스트(personKey만 바꾸면 다이제스트 다름)
    - 되돌리기(표에 없는 번호, `사람 3이`, `Person 2`)
    - 가림 목록
  - `lint-privacy.test.ts`(~2): `privacy.ts` 자리에서 시계·`performance`·fs 가져오기·`new RegExp`가 린트 오류인지 U33 `lint-boundaries.test.ts` 방식으로 본다.
  - 경로: `npx vitest run --coverage tests/u34-briefing-privacy`로 `privacy.ts` ≥ 95%. PATH_TARGETS에 `src/server/u11-briefing/briefing/privacy.ts`(소유 `u34-briefing-privacy`)를 더해 72 → 73. `tests/u10-visual-kit/server/vitest-config.test.ts`의 제목·`toHaveLength`·머리말 주석을 고치고 U34 한정 실행 시험을 더한다.
- [x] Step 5. **`fact-pack.ts`와 `verify.ts`.**
  - `Draft`가 라벨을 조각 목록으로 들고 가다가, 상한 적용·번호 매기기 뒤 `renderLabel`로 닫는다.
  - 층에 사람 층을 더한다. 인텐트는 [특이점, 합계, 사람], 스페이스는 [특이점, 합계, 인텐트 줄, 사람]이다.
  - 오래됨 필드를 둔다. 묶음 `stale`·`staleAsOf`, 사실마다 `stale`.
  - `packHashOf`에 `people` 칸을 더한다. 보내는 묶음에는 없다.
  - `buildFactPack` 결과에 `pseudonyms`(가명표 줄)와 `pseudonymCount`를 더한다.
  - `FactPackInput`의 새 칸은 모두 선택 칸이다(U33 시험 입력 그대로).
  - 분기 계산은 `privacy.ts`를 부르고, `fact-pack.ts`에는 부르는 줄만 둔다. 목표는 덮이지 않는 새 줄 5개 이하다.
  - `verify.ts`: `labelsOf`에 `pseudonymMaskLabels(pack)`을 더한다.
- [x] Step 6. **사실 묶음·검증·지시문 시험과 U33 기대값 이동.**
  - `fact-pack-privacy.test.ts`(~10)
    - JSON 훑기(BR341.1 표)
    - 사람 사실 모양·출처
    - 스페이스 8명·같은 수
    - 상한에서 사람 사실이 먼저 빠지고 U33 사실 수는 그대로
    - 라벨 속 이름 → 가명, 같은 사람 같은 번호
    - 결정 필요 행 제목 경로
    - 오래됨 필드(stale·정상)
    - 해시의 `people` 칸
  - `verify-pseudonyms.test.ts`(~4): '사람 3이 결정 5건'이 남음, '사람 9'가 버려짐, 'Person 2'.
  - `prompt-contracts.test.ts`(~4): 지시문의 가명 줄·판, `FACT_SUBJECT_KINDS`, `pseudonymsKept` 선택, C52 요청 필드 다섯.
  - U33 시험의 판 값·해시·사실 수 기대값 이동(아래 표). 단언 수를 유지하고, 이유는 코드 요약에 적는다.
  - `npx vitest run --coverage tests/u33-briefing-thread`로 `fact-pack.ts` ≥ 95%, `Uncovered Line #s` 5줄 이하인지 본다. 넘으면 그 줄을 `privacy.ts`로 옮긴다.
- [x] Step 7. **`people-door.ts`, `materials.ts`, `main.ts`.**
  - `people-door.ts`
    - 구조 타입 `BriefingPeopleDoor`: `snapshotId`, `mappingVersion`, 사람 `{ personId, displayName, emails }`, 클론 귀속 `{ cloneId, personId | null, gitAuthors }`
    - `guardPeopleDoor(read)`: 모든 오류를 `BriefingPeopleDoorError`(고정 메시지, cause 없음)로 바꾼다.
  - `materials.ts`
    - 사람 결정 세기: `isHumanDecision`, personKey별 Map, 인텐트는 모두, 스페이스는 8명
    - 아는 사람 글자: 바탕 색인은 서비스 메모를 쓰고, 범위 색인은 lane 이름(`미확인`·AI·`agent` 제외)으로 만든다.
    - 사람 문을 스냅샷 대조에 더한다.
    - 범위 프로젝트의 오래됨: `staleAsOfBySource` + 워크스페이스. 기준 시각은 min(지금, lastGoodAt)을 정시로 내린 값이다.
  - `main.ts`: U3 사람 캐시 `people()`의 답과 매핑 판을 구조 타입으로 바꿔 `guardPeopleDoor`로 감싸 넘긴다. u11-briefing은 U3 파일을 가져오지 않는다.
- [x] Step 8. **재료·사람 문 시험.**
  - `materials-privacy.test.ts`(~8)
    - 사람·AI·에이전트 섞인 이벤트, 미확인 둘
    - 스페이스 9명 이상
    - 사람 문 스냅샷이 다르면 RETRY
    - 출처 둘 중 하나 실패 → 그 범위만 stale, 시계를 옮겨도 해시가 같고, 돌아오면 바뀜
    - 범위 색인의 lane 이름 제외
  - `people-door.test.ts`(~4)
    - 이름 글이 든 메시지로 던짐 → `BriefingPeopleDoorError`, 메시지 고정, cause 없음
    - 정상 답은 그대로 넘김
- [x] Step 9. **`service.ts`.**
  - 가명표 LRU 400: 삽입 순서 Map, 만들기·찾기가 모두 '씀'
  - 바탕 색인 메모: 열쇠 `(snapshotId, mappingVersion)`
  - 브리핑이 든 모든 응답에서 `viewOf` 다음에 되돌리기. 가명표가 없고 가명이 하나라도 있으면 `pseudonymsKept: true`
  - 시험용 값 `pseudonymTableCount`·`matcherBuilds`
  - 생성 중 묶음을 다시 만들지 않는 U33 규칙(`packBuilds`)은 그대로다.
- [x] Step 10. **서비스·데모 세계 시험.**
  - `service-privacy.test.ts`(~10)
    - 가짜 응답 '사람 1이 결정 3건' → 화면 응답 실명, 캐시 파일은 가명
    - LRU 401번째, 찾기가 씀
    - 매핑 판이 바뀌면 색인 다시 만듦
    - 표를 비운 뒤 dataChanged → 가명 그대로 + 표시
    - 다시 켬(새 서비스, 같은 디스크 캐시) → done 실명
    - 닫힌 실패(a) 500·포트 0회·로그 `BriefingPeopleDoorError`만
    - 닫힌 실패(b) 409·포트 0회
    - 특이점 API 200
  - `fixtures/demo-world.ts`
    - `demoSnapshot('demo')`, 데모 매핑 + `resolvePeople`, U33 디스크 캐시
    - 디스크 캐시는 `tmp-data-dir.ts`의 임시 폴더에 둔다. `cleanup()`은 `afterEach`·`afterAll`에서 부른다.
    - U33 가짜 포트(요청 모음), 로그 모음
  - `demo-world.test.ts`(~5)
    - 원문 표본 20개 이상 0건: 데모에서 ≥ 10개를 고르고, 모자란 몫은 지어낸 원문으로 채운다.
    - 네 곳(묶음·포트 요청·캐시 파일 바이트·로그 줄)의 실명·이메일·personKey 0건
    - JSON 훑기
    - 데모 스페이스 둘·인텐트 둘의 사실 수·가명 수(코드 요약용)
  - 틀은 한 파일 안에서 `beforeAll`로 한 번 만든다.
- [x] Step 11. **화면.**
  - `BriefingCard.tsx`: `briefing.pseudonymsKept`이면 '데이터가 바뀜' 줄 아래에 `Box` small 한 줄을 둔다(`briefing-pseudonyms-kept`). 새 CSS는 없다.
  - `briefing-messages.ts`: `briefing.pseudonyms-kept` ko·en
  - `tests/u34-briefing-privacy/web/pseudonyms-kept.test.tsx`(~3): 있을 때 줄과 문구 ko·en, 없을 때 안 보임, axe 두 테마
- [x] Step 12. **perf.**
  - `fixtures/people-world.ts`: U33 perf 세계에 지어낸 사람 2,000명(표시 이름·이메일·Git 작성자)과 결정 이벤트를 더한다.
  - `tests/u34-briefing-privacy/server/perf/privacy.perf.test.ts`: 항목 셋을 잰다. 예열 뒤 중앙값이고, CI 여유는 ×2(`FACTOR`)다.
    1. GET 스페이스·인텐트 cold 1,000ms·warm 300ms(NFR1.341)
    2. 순수 묶음 만들기 ≤ 40ms(NFR1.342 (2))
    3. 캐시 적중 + 되돌리기 300ms(NFR1.343)
  - U33 perf가 그대로 녹색이어야 한다. U33 틀에 빈 사람 문을 더해야 하면 단언 수는 그대로 둔다.
  - 40ms가 안 되면 열쇠를 세 글자로 늘린다. 그래도 안 되면 멈추고 묻는다.
- [x] Step 13. **묶음 측정과 전체 확인.**
  - `npm run build`와 check-bundle을 Node 26·22·24로 돌린다.
    - 진입 판정: Node 22·24가 기준 + 60B 이하(기대 0B)
    - `briefing` 청크 ≤ 16,384B
  - `unit-test-instructions.md`의 명령을 돌린다.
    - `privacy.ts` ≥ 95%
    - `fact-pack.ts`는 U33 단독 ≥ 95%, 새 미덮임 5줄 이하
  - `npm run lint`(경계 52 그대로), `npm run typecheck`, `npm run demo:audit:check`
  - `npm run verify`를 끝까지 돌린다.
- [x] Step 14. **문서·추적.**
  - `code-summary.md`에 적을 것:
    - 결정과 편차
    - 진입·청크 전/후(Node 22·24, 참고 Node 26)
    - perf 중앙값 셋과 색인 방식(두 글자 또는 세 글자)
    - `privacy.ts`·`fact-pack.ts` 경로 커버리지와 미덮임 줄
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 데모 사실 수·가명 수 전/후
    - 원문 표본 수(데모 몫·지어낸 몫)
    - 시험 틀이 쓴 지어낸 이름·원문 목록
    - CI 어림: 새 Vitest 파일 시간 합 × 2.73
  - `source-manifest.json`과 `traceability.json`을 쓴다. `traceability.json`은 AC2.2.1~AC2.4.2·BR341~BR349·NFRx.34y를 실제 파일에 잇는다.
  - 커밋과 푸시는 단위 체크포인트 뒤에 `cicd-pipeline.md` 3절대로 한다.

## 기준선 단언 수 (계획 때 정한 대상 — Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 사실 묶음·계약 | `tests/u33-briefing-thread/server/{fact-pack,contracts,key-codec}.test.ts` |
| 검증 | `tests/u33-briefing-thread/server/{verify,numbers}.test.ts` |
| 서비스 | `tests/u33-briefing-thread/server/{service-cache,service-states,service-jobs,service-review,briefing-cache,routes,logs,rollback,anomaly-asof}.test.ts` |
| 경계 | `tests/u33-briefing-thread/server/{lint-boundaries,check-bundle-briefing,fake-port,fake-flag}.test.ts` |
| perf | `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts` |
| 화면 | `tests/u33-briefing-thread/web/{briefing-card,briefing-messages,briefing-a11y,briefing-slot,briefing-announce}.test.tsx` |
| e2e | `tests/e2e/u33-briefing-thread/briefing.spec.ts` |
| 설정 | `tests/u10-visual-kit/server/vitest-config.test.ts` |

표 밖에서 바뀌는 시험이 나오면 먼저 세고, 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.341, NFR9.342 |
| 2 | BR341.3, BR343.2, NFR5.341, NFR11.341 |
| 3·4 | US2.2(AC2.2.3·AC2.2.4), US2.3(AC2.3.2·AC2.3.3) — BR342, BR345.1, BR346.2, BR347.2, NFR2.346, NFR9.342 |
| 5·6 | US2.2(AC2.2.1·AC2.2.2), US2.3(AC2.3.1·AC2.3.3), US2.4 — BR341.1·341.2, BR344, BR348.1, BR349.1, NFR2.342, NFR5.341 |
| 7·8 | US2.3(AC2.3.1·AC2.3.2), US2.4(AC2.4.1·AC2.4.2) — BR344.1, BR346.1, BR349, NFR2.347, NFR6.341·6.342 |
| 9·10 | US2.3(AC2.3.4·AC2.3.5) — BR345.2, BR347, NFR2.341·2.343·2.344, NFR6.343·6.344 |
| 11 | BR347.3, NFR3.341, NFR4.341 |
| 12 | NFR1.341~1.347 |
| 13·14 | NFR8.341·8.342, NFR9.341·9.343, NFR11.341, 추적 의무 |

## Assumptions & Open Questions

- [assumption] U3 사람 캐시의 매핑 판(`mirror.version`)을 main.ts에서 꺼낼 수 있다. 지금 `people()`의 답에 `mapping` 거울이 들어 있다. 길이 없으면 U3 코드를 바꾸지 않고 그 답의 `mapping.updatedAt`을 판으로 쓴다. 그 사실을 편차로 적는다.
- [assumption] 데모 데이터에서 10자 이상 원문이 10개 이상 나온다(검토 어림 17~18). 10개 미만이면 멈추고 보고한다.
- [assumption] 진입 변화는 0B다. 웹은 계약을 `import type`으로만 가져온다. 넘으면 원인을 적고 진입 코드 변경을 되돌린다.
- [assumption] 40ms는 두 글자 열쇠 색인으로 지킨다. 안 되면 세 글자 열쇠로 늘리고, 그래도 안 되면 멈추고 묻는다.
- [assumption] 이 단위의 시험은 바깥 모델을 부르지 않는다. 실제 데이터 호출은 Build and Test의 수동 1회뿐이다.
