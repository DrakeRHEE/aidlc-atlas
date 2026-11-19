# 코드 생성 계획 — u44-org-briefing

## Summary

- **만드는 것:** 조직 전체 브리핑(US3.8, Could). 대시보드 리드 문장 아래 한 줄로 요약을 보이고, 그 자리에서 조직 브리핑 카드를 펼친다. 검증·캐시·실패·샘플·켜짐·동의·미리보기·횟수 규칙은 스페이스·인텐트와 같다(AC3.8.2).
  - **범위 `org`**
    - `scope=org`(GET·미리보기)와 `scope: 'org'`(POST)로 부른다. 키와 함께 오거나 다른 값이면 400이다.
    - 응답 범위는 `{ kind: 'org', label: 'organization' }`이고 key가 없다.
    - 캐시·작업 키는 ('org','org',lang)이다. 조직 지시문 판은 'u44-1'이고, 스페이스·인텐트는 'u34-1' 그대로다.
  - **조직 사실 묶음(Q1 A, Q3 A, Q4 A)**
    - 층은 셋이다. 합계(18개 이하, 빼지 않음), 조직 특이점(20묶음), 스페이스 요약(팀 상황 순서, 스페이스마다 다섯 사실)이다. 상한은 150이다.
    - 진행 중·완료는 label에 ':in-progress'·':complete'를 붙인다.
    - 사람 사실은 없다. 라벨 속 이름은 지금처럼 '사람 N'이 된다.
    - 묶음 판은 3 그대로다. 새 source는 둘이다(`u11.spaceStatus.blocked`, `u4.timeline.waitMax`).
    - 같은 이름 스페이스는 최종 글자로 가린다(이름 → 프로젝트/이름 → ' #k').
  - **성능:** 조직 묶음 메모 한 칸. 키는 (snapshotId, mappingVersion, dataMode)다. 적중하면 가명표 LRU를 되살리고, 지금 키일 때만 담는다. 스페이스 상황은 `spaceStatuses({ asOf })`로 같은 특이점 메모 칸을 쓴다.
  - **샘플:** `demo/briefing-samples.json`에 조직 ko·en 두 편을 더한다(여섯 → 여덟).
  - **화면(Q2 A)**
    - 자리 `dashboard.org-briefing`이 리드 문장과 특이점 개수 사이에 든다.
    - 한 줄은 상태 표대로 그린다: 만들기 / 만드는 중 / 요약 / 버림 / 실패 / 팀 링크.
    - [브리핑 보기]를 누르면 바로 아래 카드가 펼쳐진다(h3).
    - 조회는 하나이고 `BriefingPanel`을 떼어 내 공유한다.
    - '팀별 브리핑 보기'를 누르면 팀 상황 머리로 초점이 간다.
  - 근거
    - 규칙: BR441~BR449
    - 스토리: US3.8 AC3.8.1~3.8.3
    - 요구사항: FR3.10, FR1.3, FR2.1~FR2.4, U44 하위 NFR(NFR1.441~NFR12.441)
    - 요청자 선택: 기능 설계 Q1~Q4 A, NFR Q1 A(진입 몫 +300B)
- **고칠 곳**
  - **공유:** `src/shared/contracts/briefings.ts`
  - **서버**
    - 새 파일: `briefing/fact-drafts.ts`, `briefing/org-pack.ts`
    - 고칠 파일: `briefing/{fact-pack,materials,service,routes,prompt,cache-codec,sample-briefings}.ts`, `anomalies/service.ts`
  - **데이터:** `demo/briefing-samples.json`
  - **웹**
    - 새 파일: `briefing/{OrgBriefingLine.tsx,BriefingPanel.tsx,org-line-state.ts}`
    - 고칠 파일: `briefing/{BriefingSlot,BriefingCard}.tsx`, `briefing/{use-briefing,briefing-messages}.ts`, `u11-briefing/{boundary.tsx,register.ts}`, `anomalies/TeamStatus.tsx`, `u3-hierarchy-people/{slots.tsx,Dashboard.tsx}`
  - **도구:** `eslint.config.js`(`BRIEFING_PURE_FILES` 이름 둘), `vitest.config.ts`(include 두 줄, PATH_TARGETS 89 → 92). `ci.yml`·`playwright.config.ts`·`vite.config.ts`·`check-bundle.mjs`·README는 바꾸지 않는다.
  - **시험:** `tests/u44-org-briefing/{server,web,fixtures}/`, e2e `tests/e2e/u44-org-briefing/org-briefing.spec.ts`, U33 perf 파일 항목 셋
- **시험**
  - 새 단위·통합 시험은 약 75개다.
    - 계약 ~3
    - org-pack·fact-drafts ~14
    - 줄 상태 ~10
    - 재료·특이점 문 ~8
    - 경로 ~6
    - 서비스(메모·동시·셈·되돌리기·로그·샘플) ~18
    - 화면 ~16
  - perf 항목은 셋이다(파일 10 그대로). e2e 명세는 하나다(장면 약 6).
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
- **데이터 모델:** 공유 계약 형, 샘플 파일
- **비즈니스 로직(순수):** `fact-drafts.ts`(옮김), `org-pack.ts`, `prompt.ts`, 웹 `org-line-state.ts`
- **데이터 접근:** 재료 모으기 org 갈래, 특이점 서비스 `spaceStatuses({ asOf })`, 샘플 읽기, 캐시 형식
- **API:** 경로 `scope`, 서비스(범위·키·묶음 메모·응답 범위)
- **화면:** `use-briefing`, `BriefingPanel`, `BriefingCard`, `OrgBriefingLine`, 문·등록·자리·대시보드, `TeamStatus`

**기준 문서.**
- 기능 설계: `rules.md`(BR441~BR449), `functional-spec.md`(4~8절, 9-1절), `entities.md`
- NFR 요구 여섯
- NFR 설계
  - `performance-design.md`: PD-1~PD-7
  - `security-design.md`: SD-1~SD-7
  - `scalability-design.md`, `reliability-design.md`, `observability-design.md`
  - `logical-components.md`: LC-1~LC-28, LC-7a, LC-12a·12b
- 인프라 설계: `infrastructure-specification.md` 1·3절(읽기만 하는 첫 서버, 새는 상태), `cicd-pipeline.md` 2절(판정 표, 새로 도는 판정, 옮기는 시험)

**작업 중 지킬 것.**
- `traceability.json`의 target은 있는 파일 경로 하나만 쓴다. 여러 경로를 ";"로 잇지 않는다.
- 새 서버 시험 파일은 첫 두 줄에서 `installNoNetwork()`를 부른다.
- org만 쓰는 코드는 `org-pack.ts`에 모은다. U33이 소유하는 `fact-pack.ts`·`fact-drafts.ts`에서 org만 지나는 줄은 둘을 합쳐 10줄 이하로 한다(cicd-pipeline.md 2절).
- 순수 시험은 `tests/u44-org-briefing/server/`에 `.ts`로 둔다. 부품 시험만 `web/`에 `.tsx`로 둔다.
- 화면 글자는 React 글자 자식만 쓴다. 색·크기·간격은 토큰만 쓴다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 한다.
  - **돌려서 적을 숫자**
    - `npm test`: 3,548개, 97.37%
    - `npm run test:e2e`: 251개
    - `npm run build` 뒤 check-bundle을 Node 26과 `npx -y node@22`·`npx -y node@24`로 돌린다.
      - 진입 Node 22·24는 704,938B다. 판정선은 이 실측 + 300B이고, 지금은 705,238B다.
      - `briefing` 경로 13,968B, `anomalies` 경로 바이트를 적는다.
    - U33 단독 실행 `npx vitest run --coverage tests/u33-briefing-thread`의 `fact-pack.ts` 줄 커버리지를 적는다(옮기기 전 기준).
  - **세어 둘 개수:** `grep -c "message:" eslint.config.js`(56), PATH_TARGETS(89), perf 파일(10), `BRIEFING_PURE_FILES`(14)
  - **단언 수:** 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 센다.
  - **e2e 훑기:** U44 뒤에 도는 명세 여섯(`u46-empty-states`, `u5-cost`, `u6-governance`, `u7-demo`, `u8-reports-analytics`, `u9-traceability`)이 대시보드 리드 영역의 높이·글자·순서를 단언하는지 훑어 목록을 만든다(infrastructure-specification.md 3절).
  - **확인할 것**
    - `service.ts`: `buildPack` 1219~1242, `placeOf` 610~620, `keyOf` 1203~1217, `keepPseudonyms` 690~696, `clearMemo`, `fixedTokensOf` 483~489, `gateOf` 1037~1057
    - `materials.ts`: `gatherMaterials` 381~470, `scopeStaleAsOf` 319~334, `spaceInputOf` 524~591, `timeFactsOf` 207~229, `peopleInputOf` 345~378
    - `fact-pack.ts`: `spaceTotals` 349~378, `limitLayers` 394~402, `buildFactPack` 471~517, `FACT_SOURCES` 56~84
    - `anomalies/service.ts`: `held` 421~444, `spaceStatuses` 372~387, `MEMO_SLOTS`, `pending`, `asOfKeyOf`
    - `space-status.ts`: `spaceStatusesOf` 86~103
    - `routes.ts`: `scopeFrom` 47~57, 닫힌 이름 33~40
    - `cache-codec.ts`: `keyOf` 136~148
    - `sample-briefings.ts`: 48~55
    - `use-briefing.ts`: 34~47·129·149~173
    - `BriefingSlot.tsx`: 37~94
    - `BriefingCard.tsx`: 머리 378~386
    - `boundary.tsx`: 15~73
    - `TeamStatus.tsx`: 111~139
    - `Dashboard.tsx`: 161~188
    - `slots.tsx`: 13~64
  - **러너 설정:** `vitest.config.ts`에 include 두 줄을 더한다.
    - server: `tests/u44-org-briefing/server/**/*.test.ts`
    - web: `tests/u44-org-briefing/web/**/*.test.tsx`
    - 빈 폴더에서는 "no test files"가 나와야 한다.
- [x] Step 2. **데이터 모델.**
  - `src/shared/contracts/briefings.ts`(LC-1, BR449.1)
    - `BriefingScopeKind`에 org, `BriefingScopeRef.key` 선택
    - `FactPack.scope.kind` org, `FACT_LIMITS.org` 150, `FACT_SUBJECT_KINDS` org
    - `BriefingRequest.scope?: 'org'`
    - `*_REQUIRED_FIELDS`는 그대로다.
  - `demo/briefing-samples.json`: 조직 ko·en 두 편을 더한다(kind org, key 'org'). 문장은 데모 기준 시각의 데모 조직 묶음 사실로 쓴다. 먼저 묶음의 사실 id·값을 시험 실행 출력으로 읽고(파일 쓰기 없음), 파일은 파일 도구로 쓴다. 각 편의 `packHash`를 적는다. 사람은 나오지 않는다.
- [x] Step 3. **데이터 모델 시험.** `tests/u44-org-briefing/server/contracts.test.ts`(~3)
  - 새 필드가 선택이고 필수 목록이 그대로다.
  - org 상수 값을 본다.
  - 샘플 파일의 org 두 편이 형식 검사를 지난다.
- [x] Step 4. **비즈니스 로직(순수).**
  - `briefing/fact-drafts.ts`(새, LC-7a)
    - `fact-pack.ts`에서 `Draft`, `draft()`, `limitLayers`, 결정·비용 사실 도우미를 옮겨 내보낸다.
    - 합계 도우미는 subject를 받고, 상태 접미사는 선택 인자다.
    - `fact-pack.ts`는 이 파일을 가져온다. 동작·이름은 그대로다.
  - `briefing/org-pack.ts`(새, LC-7)
    - `fact-drafts.ts`만 가져온다.
    - `orgLayersOf(input)`은 층 1(합계, 상태 접미사, 18개 이하)과 [층 2 특이점 묶음(묶음 하나 ≤ 5), 층 3 스페이스 요약(팀 상황 순서, 다섯 사실)]을 돌려준다.
    - 스페이스마다 후보 라벨 둘(이름, 프로젝트/이름)을 낸다.
    - 최종 글자로 라벨 고르기 함수도 둔다. 이름 → 프로젝트/이름 → `120 − 접미사` 자르기 + ' #k'. 'organization'과 같으면 프로젝트/이름을 쓴다.
  - `briefing/fact-pack.ts`(LC-8)
    - `FactPackInput`에 org 갈래를 둔다.
    - org면 `orgLayersOf` → `limitLayers([층 2, 층 3], 150 − 층 1)` → 층 1을 앞에 → 후보 라벨을 이름표 묶음에 넣음 → 라벨 고르기다. 이 갈래는 몇 줄의 호출로만 둔다.
    - `FACT_SOURCES`에 `u11.spaceStatus.blocked`, `u4.timeline.waitMax`를 더한다. 판 3은 그대로다.
  - `briefing/prompt.ts`(LC-9): `promptFor(kind)` → { version, instructions }. 기존 상수 `PROMPT_VERSION`('u34-1')·`BRIEFING_INSTRUCTIONS`는 그대로다. 조직 상수 둘(판 'u44-1', 조직 지시문)을 더한다.
  - 웹 `u11-briefing/briefing/org-line-state.ts`(새, LC-20): GET 답과 조회 상태 → { state(9), dataChanged, showOpen, showTeamLink }(functional-spec 6.2절 표).
- [x] Step 5. **순수 시험.** `tests/u44-org-briefing/server/`
  - `org-pack.test.ts`(~10)
    - 층 순서
    - 합계 ≤ 18, 특이점 묶음 ≤ 5, 층 1+2 ≤ 118
    - 넘칠 때 덜 급한 스페이스부터 빠짐, 스페이스 200개에서 150 이하, 합계 그대로
    - 상태 접미사, 가장 긴 대기(진행 중 없으면 없음)
    - 라벨 고르기: 같은 이름 둘, 'organization', 프로젝트까지 같음, 앞 120자가 같은 두 라벨(접미사가 상한 안에 남음)
  - `fact-drafts.test.ts`(~4): 옮긴 도우미 동작이 그대로다. 접미사 선택 인자 두 갈래.
  - `prompt.test.ts`(~2): `promptFor('org')`는 'u44-1', space·intent는 'u34-1'이다.
  - `org-line-state.test.ts`(~10): 표 아홉 줄과 dataChanged 셋.
  - PATH_TARGETS에 셋을 더한다(92). `fact-drafts.ts`의 소유는 `u33-briefing-thread`이고, `org-pack.ts`·`org-line-state.ts`의 소유는 `u44-org-briefing`이다.
  - `eslint.config.js` `BRIEFING_PURE_FILES`에 `fact-drafts`·`org-pack`을 더한다.
- [x] Step 6. **데이터 접근.**
  - `anomalies/service.ts`(LC-11): `spaceStatuses(options?: { asOf?: string })`. 인자가 없으면 지금 그대로다. `asOf`가 있으면 `held(first, sampleAsOf, asOf)` 칸으로 `spaceStatusesOf`를 부르고 `statuses`에 담는다.
  - `briefing/materials.ts`(LC-6)
    - `BriefingAnomalyDoor`에 선택 메서드 `spaceStatuses`를 둔다.
    - org 갈래
      - 범위 안 인텐트는 전부다.
      - 합계 입력, 스페이스별 가장 긴 대기(`timeFactsOf` 값)
      - `anomalies({ kind: 'org' }, { asOf })`와 `spaceStatuses({ asOf })`를 같은 정시로 부르고, 둘 다 일관성 대조 목록에 넣는다.
      - 사람 문은 이름 대조기에만 쓴다.
      - 문에 메서드가 없으면 `BriefingDoorMissingError`다.
    - `scopeStaleAsOf`에 org 갈래(가장 이른 마지막 정상 시각)를 둔다.
  - `briefing/cache-codec.ts`(LC-5): `keyOf`가 scopeKind org를 받는다.
  - `briefing/sample-briefings.ts`(LC-10): kind org, key 'org'를 받는다.
- [x] Step 7. **데이터 접근 시험.**
  - `tests/u44-org-briefing/fixtures/org-world.ts`(LC-24, PD-5)
    - `briefingWorld()`를 감싼다.
    - 사람 300명을 넣고, 인텐트 라벨 10%에 이름을 넣는다.
    - 선택 인자로 스페이스·프로젝트 이름, 이메일 꼴 글자를 넣는다.
  - `materials-org.test.ts`(~6)
    - 합계 = 스페이스 합계의 합
    - 스페이스 요약 막힘·진행 중·완료 = 같은 정시의 `spaceStatuses({ asOf })` 값(특이점 600개 세계에서 색인 기준)
    - 같은 정시 두 번째 호출에서 판정 0회
    - 오래됨(출처 하나 → stale, 가장 이른 시각)
    - 문 메서드 없음 → 오류
  - `codec-org.test.ts`(~2): org 키 왕복. U36 판 `keyOf` 고정 사본은 org를 corrupt로 판정한다.
  - `samples-org.test.ts`(~3): 여덟 편 모두 지금 데모 묶음 해시 = 파일 packHash, 버린 수 0, 데모 글자 훑기, 32KB 이하.
  - 기존 U36 `sample-briefings.test.ts` 60(org 버림 → 받음)과 샘플 수(6 → 8)의 기대값을 옮긴다. U33 캐시 형식 시험의 기대값도 옮긴다.
- [x] Step 8. **API.**
  - `briefing/routes.ts`(LC-2): `scopeFrom`에 `scope` 갈래(SD-1 표), 닫힌 질의·본문 이름에 `scope`를 더한다.
  - `briefing/service.ts`(LC-3)
    - 범위 형 `{ org: true }`
    - `placeOf` org → `{ kind: 'org', key: 'org', label: 'organization' }`
    - 응답 scope는 org일 때 key를 지운다(한 곳).
    - `keyOf`·요청·`fixedTokensOf`(종류마다 한 번)가 `promptFor(kind)`를 쓴다.
    - 조직 묶음 메모(PD-1)
      - 키는 (snapshotId, mappingVersion, dataMode), 칸 하나, 진행 중 약속이다.
      - 성공한 시도의 `snapshotId`가 지금 키일 때만 담는다.
      - 적중해도 `keepPseudonyms`를 부른다. `packBuilds`는 만들 때만 센다.
      - `clearMemo()`가 이 칸도 비운다.
- [x] Step 9. **API 시험.** `tests/u44-org-briefing/server/`
  - `routes-org.test.ts`(~6)
    - `scope=org` 200
    - 다른 값·키와 함께·두 번 → 400 scope/query
    - POST `scope: 'org'`, 다른 Origin 403
    - 응답 scope에 key 없음, label 'organization'
  - `service-org.test.ts`(~14)
    - 메모 넷: 같은 정시 두 번째 재료 모으기 0회, 스냅샷 바뀜 1회, 정시 넘김 1회, 언어만 0회
    - 늦게 끝난 만들기가 새 키 칸을 덮지 않음
    - 적중 때 가명 LRU 되살림
    - 같은 (org, 언어) 동시 POST 5 → 포트 1
    - 다른 범위 동시 POST(한도 잔여 1) → 포트 1, 다른 하나 count-limit
    - U36 셈 표의 org 줄(보낸 호출만 셈)
    - 미리보기 `pseudonymCount` = 라벨 가명 수(사람 300명 세계), 사람 사실 0건
    - 모든 라벨 출처 실명 0건(인텐트·스페이스·프로젝트·'#2'·이메일 꼴), 원문 표본 0건
    - 되돌리기: 서비스 경로에서 이전 판 형식이면 org 파일만 지움
    - 판 3·기존 샘플 여섯 해시 그대로
    - 토큰 최악(PD-7): 150개, 120자 라벨, 조직 지시문 → ≤ 40,000, 값을 코드 요약에
  - `logs-org.test.ts`(~2): org 호출의 줄마다 키 목록이 그대로이고, 표본 글자는 0건이다.
  - perf(U33 `briefing.perf.test.ts`)에 항목 셋을 더한다. 사람 300명 세계에서 다음을 잰다.
    - 조직 GET cold ≤ 1,000ms·warm ≤ 300ms
    - 미리보기 cold·warm
    - 캐시 적중 GET·POST ≤ 300ms
  - cold 경로 부분별 시간을 한 번 재서 코드 요약 표로 둔다(PD-4). 합이 800ms를 넘으면 완화 수단을 먼저 쓴다.
  - 기존 U33·U35 경로 시험의 닫힌 이름 목록 기대값을 옮긴다.
- [x] Step 10. **화면.**
  - `briefing/use-briefing.ts`(LC-16): 범위 형 `{ org: true }`. 경로 `?scope=org&lang=`, 미리보기, POST `{ scope: 'org', … }`, 자원 키가 org 갈래를 쓴다.
  - `briefing/BriefingPanel.tsx`(새, LC-17)
    - `BriefingSlot`에서 떼어 낸다.
    - 속성은 훅 결과, `headingLevel`, `fallback`이다.
    - 카드·모달을 그리고, 지금 슬롯 규칙대로 `fallback`을 그린다.
  - `briefing/BriefingSlot.tsx`: 훅을 부르고 `BriefingPanel`에 `fallback={<AnomalySlot scope=…/>}`를 넘긴다. 동작·test id는 그대로다.
  - `briefing/BriefingCard.tsx`(LC-18): `headingLevel`(기본 2). 머리 span에 `useId()` id를 단다.
  - `briefing/OrgBriefingLine.tsx`(새, LC-19)
    - `useBriefing({ org: true })` 하나를 쓰고, 줄 상태는 `org-line-state.ts`로 고른다.
    - [브리핑 보기]·[브리핑 접기]는 `Button variant="inline-link"`, `ariaExpanded`·`ariaControls`다.
    - 펼치면 `BriefingPanel headingLevel={3} fallback={<AnomalySlot scope={null} …/>}`를 `role="region"` `aria-labelledby`로 그린다.
    - 팀 링크는 SD-7 동작이다(대상 찾기, 줄임 동작, 없으면 `/explore`).
    - 불러오는 중에는 한 줄 높이를 비워 두고 `aria-busy`를 단다. 조회 실패면 팀 링크만 남는다(`onError: 'inline'`).
  - `briefing/briefing-messages.ts`(LC-21): 15쌍(PD-6 내역, 새 source 둘의 `source.<이름>` 포함)
  - `u11-briefing/boundary.tsx`(LC-13): `DashboardOrgBriefingPlace`(LazyPlace로 OrgBriefingLine을 불러옴)
  - `u11-briefing/register.ts`(LC-14): 자리 `dashboard.org-briefing` 등록
  - `u3-hierarchy-people/slots.tsx`·`Dashboard.tsx`(LC-15): SLOT_OWNERS 줄, 순서 lead → org-briefing → lead-anomalies
  - `anomalies/TeamStatus.tsx`(LC-22): 머리 글자 span에 `id="atlas-team-status"`·`tabIndex={-1}`
- [x] Step 11. **화면 시험.** `tests/u44-org-briefing/web/`
  - `org-line.test.tsx`(~12)
    - 상태 표 아홉 줄의 글자·단추·링크
    - dataChanged 꼬리
    - 펼침·접힘, `aria-expanded`, 카드 머리 h3, region 이름
    - 조회 요청 1회(펼쳐도 늘지 않음), generating 중 1초 타이머 하나
    - 5분 뒤 POST 0회(가짜 시계)
    - 조회 실패 → 팀 링크만, 콘솔 오류 0
    - 요약 글자에 `<b>`를 넣어도 글자 그대로
  - `team-link.test.tsx`(~3): 대상 있음 → 스크롤·초점, 대상 없음 → `/explore`, 줄임 동작 두 갈래
  - `panel.test.tsx`(~2): `BriefingSlot`이 패널로 나뉜 뒤에도 같은 test id·동작, `headingLevel` 기본 h2
  - 기존 시험의 기대값을 옮긴다(아래 표). 단언 수는 그대로다.
- [x] Step 12. **e2e.** `tests/e2e/u44-org-briefing/org-briefing.spec.ts`. `watchProblems`와 `channel: 'chromium'`을 쓴다.
  - 첫 서버(4781, 읽기만 — [만들기]를 누르지 않는다)
    1. 1440px 순서: 리드 y < 조직 줄 y < 특이점 개수 y
    2. [브리핑 보기] 펼침·접힘. 펼친 카드 머리 h3. axe 라이트·다크(접힘·펼침). 테마는 `page.route`로 설정 응답만 가로챈다
    3. '팀별 브리핑 보기' → 팀 상황 머리 초점
  - 둘째 서버(4782). `beforeEach`·`afterEach`는 `resetFakeBriefing`이다.
    4. 꺼짐 → '팀별 브리핑 보기'만
    5. `enableFakeBriefing` → 펼침 → [만들기] → 미리보기 모달(범위 '조직 전체') → [보내기] → 결과 줄 '(AI 생성) 조직 브리핑: …'. axe 라이트·다크
  - Step 1 훑기에서 대시보드 리드 영역을 단언한 뒤 명세가 있으면, 첫 서버 기본 상태('조직 브리핑 만들기')를 기대값에 넣는다.
- [x] Step 13. **묶음 측정과 전체 확인.**
  - `npm run build` + check-bundle(Node 26·22·24)
    - (a) 진입 ≤ 705,238B. 넘으면 **멈추고 묻는다.**
    - (b) `briefing` 경로 ≤ 16,384B. 코드 요약은 PD-6 어림(+1,000~1,400B)과 대조한다. 넘으면 **멈추고 묻는다.** 새 청크는 만들지 않는다.
    - (c) `anomalies` 경로 ≤ 16,384B
    - (d) 진입 금지·서버 전용 글자 0건
  - U33 단독 실행으로 `fact-pack.ts`·`fact-drafts.ts` 둘 다 95% 이상인지 본다. 안 되면 org 줄을 `org-pack.ts`로 더 옮긴다. 그래도 안 되면 멈추고 알린다.
  - `unit-test-instructions.md`의 명령, `npm run lint`(메시지 56 그대로), `npm run typecheck`, `npm run demo:audit:check`
  - `git diff --stat package.json package-lock.json` 0줄
  - `npm run verify`를 끝까지 돌린다.
- [x] Step 14. **문서·추적.**
  - `code-summary.md`에 적을 것
    - 결정과 편차
    - 진입·청크 전/후(Node 22·24, 참고 Node 26)와 판정선 대조
    - perf 중앙값과 cold 부분별 시간 표
    - 토큰 최악 어림 값
    - U44 시험 파일 수와 시험 수(새 시험이 실제로 돌았음)
    - 경로 커버리지(새 셋, U33 단독의 `fact-pack.ts`·`fact-drafts.ts`)
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 규칙별 시험 표(NFR9.442)
    - 경계 메시지 수, PATH_TARGETS 수
    - 샘플 두 편의 요약(언어·문장 수·packHash)
    - CI 어림
  - `source-manifest.json`과 `traceability.json`을 쓴다. target은 있는 파일 경로 하나다.
  - 커밋은 단위 체크포인트 뒤 lead가 한다(`cicd-pipeline.md` 1절).

## 기준선 단언 수 (Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 브리핑 서버 | `tests/u33-briefing-thread/server/*.test.ts`(경로·캐시 형식·서비스·묶음), `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts` |
| 샘플·통제 | `tests/u36-briefing-controls/server/{sample-briefings,samples,counting,rollback}.test.ts` |
| 경로·설정 | `tests/u35-bedrock-client/server/*routes*.test.ts`(닫힌 이름을 단언하는 것, Step 1에서 `grep -rl`) |
| 개인정보 | `tests/u34-briefing-privacy/server/*.test.ts`(JSON 자리 표) |
| 화면 | `tests/u33-briefing-thread/web/*`(슬롯·카드·문구 쌍), `tests/u36-briefing-controls/web/card.test.tsx` |
| 대시보드 | `tests/u39-screens-shell-dashboard/web/dashboard-layout.test.tsx`, `tests/u24-value-dashboard/web/dashboard-layout.test.tsx`, `tests/u12-dashboard-hero/web/dashboard-layout.test.tsx`, `tests/u32-anomalies/web/anomaly-count.test.tsx`, `tests/u43-space-status-glossary/web/team-status.test.tsx` |
| e2e | Step 1 훑기 목록(U44 뒤 여섯 명세 가운데 대시보드를 단언하는 것) |

표 밖에서 바뀌는 시험이 나오면 먼저 세고, 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.441, NFR9.441 |
| 2·3 | AC3.8.2 — BR441.2, BR444.1, BR449.1, NFR5.441 |
| 4·5 | AC3.8.2 — BR442.1~442.7, BR443.1, BR446.2, NFR1.445, NFR10.441 |
| 6·7 | AC3.8.2 — BR442.3·442.8, BR444.1, BR445.1, NFR1.446, NFR2.442·2.448, NFR6.443·6.444 |
| 8·9 | AC3.8.2 — BR441.1~441.4, BR443.1, NFR1.441·1.442·1.447~1.449, NFR2.441~2.447, NFR6.445, NFR10.442 |
| 10·11 | AC3.8.1, AC3.8.3 — BR446.1~446.6, BR447.1, BR448.1, NFR1.443·1.444, NFR3.441·3.442, NFR4.441, NFR6.441·6.442 |
| 12 | AC3.8.1, AC3.8.3 e2e — BR446.1·446.3·446.4, NFR3.441, NFR2.443 |
| 13·14 | NFR8.441~8.443, NFR7.441, NFR11.441, NFR9.442, 추적 의무. NFR12.441은 Build and Test |

## Assumptions & Open Questions

- [assumption] 진입 변화는 +120~250B로 어림한다. 판정선 705,238B를 넘으면 멈추고 묻는다(PD-6).
- [assumption] `briefing` 경로는 +1,000~1,400B로 어림한다. 16,384B를 넘으면 멈추고 묻는다.
- [assumption] cold 경로 합은 430~890ms로 어림한다. 넘을 기미가 보이면 PD-4 완화 수단을 쓰고, 한도는 올리지 않는다.
- [assumption] 조직 샘플 두 편의 문장은 데모 조직 묶음의 사실 값으로 쓴다. 시험이 해시·버린 수 0을 본다. 데모 기록을 바꾸지 않는다.
- [assumption] 시험은 바깥 모델·AWS·네트워크를 부르지 않는다. 데이터는 데모와 시험 파일 안에서 지어낸 값(사람 300명 세계 포함)뿐이다.
