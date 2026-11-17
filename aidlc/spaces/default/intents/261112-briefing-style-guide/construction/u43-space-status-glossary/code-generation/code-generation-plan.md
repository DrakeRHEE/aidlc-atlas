# 코드 생성 계획 — u43-space-status-glossary

## Summary

- Builds: 대시보드 맨 아래 '팀 상황' 카드, 지표 이름 옆 한 줄 풀이, 사실 묶음의 용어 id를 만든다.
  - **팀 상황:** 스페이스마다 카드 한 장이다(인텐트 없는 스페이스 포함, 스냅샷에서). 담는 것은 셋이다.
    - 진행 중·완료·막힘 수. 막힘은 승인 대기·단계 머묾 특이점이 medium 이상인 진행 중 인텐트다(Q1 A).
    - 가장 심각한 특이점 1개. U32 정렬을 쓰므로 동점에도 늘 같은 것이 나온다.
    - 오래됨 줄.
  - **카드 동작:** 순서는 급한 순(심각도 → 막힘 수 → 이름)이고 상한은 없다(Q3 A). 카드를 누르면 팀 상세로 간다. 특이점이 없으면 긍정 빈 문구를 보인다.
  - **새 경로:** GET `/api/v1/anomalies/spaces`. 쿼리는 400이고 `{ data, meta }`, `no-store`다.
  - **계산 공유:** U32 메모 칸에 스페이스별 수를 더한다. `pending` 약속을 함께 써서 두 경로를 동시에 불러도 판정은 한 번이다.
  - **용어집:** `src/shared/glossary/`에 지표 여섯의 ko·en 한 줄을 둔다(Q2 A). 표지 `atlas-glossary-v1`은 진입에 0건이어야 한다. 풀이는 새 지연 청크 `glossary`다.
  - **펼침 단추:** GlossaryPopover(진입, 다시 열 때 기억)를 넷에 단다. 히어로 라벨 넷, 인텐트 상세 지렛대 칸(`labelRef` 밖), 감사 가능성 제목(`Header` `info`), 브리핑 근거 줄(출처 이름 옆)이다.
  - **사실 묶음:** 출처가 비용·지렛대·감사 가능성이면 `termId`를 싣는다. 묶음 판은 3이 된다. 근거 줄 termId는 응답 때 정하고 캐시 코덱 판은 2 그대로다.
  - 근거: BR431~BR439, US10.1 AC10.1.1~AC10.1.4, US11.1 AC11.1.1~AC11.1.3, US11.2 AC11.2.1~AC11.2.2, FR10.1·FR11.1·FR11.2, 기능 설계 Q1~Q3 A.
- Touches:
  - **서버:**
    - 새 파일: `src/server/u11-briefing/anomalies/space-status.ts`(순수)
    - 고칠 파일: `anomalies/{service,routes}.ts`, `briefing/{fact-pack,service}.ts`
  - **공유:**
    - 새 파일: `src/shared/glossary/{glossary.ts,term-of-source.ts}`(순수)
    - 고칠 파일: `src/shared/contracts/{anomalies,briefings}.ts`
  - **웹:**
    - 새 파일: `src/web/app-shell/visual/{GlossaryPopover.tsx,glossary-text.tsx}`, `src/web/u11-briefing/anomalies/TeamStatus.tsx`
    - 고칠 파일:
      - `app-shell/visual/{HeroMetricCard,MetricCard}.tsx`(`labelAddon`), app-shell 문구
      - `u8-reports-analytics/HeroSlot.tsx`, `u10-value-insights/{boundary.tsx,GovernanceAssuranceCard.tsx}`
      - `u11-briefing/{boundary.tsx,register.ts}`, `u11-briefing/briefing/BriefingSentence.tsx`
      - `u3-hierarchy-people/{slots.tsx,Dashboard.tsx}`
  - **도구:**
    - `eslint.config.js`: 용어집 순수 블록, 웹 가져오기 패턴과 예외 블록, detect 블록에 `space-status.ts`
    - `vitest.config.ts`: include, PATH_TARGETS 81 → 84
    - `vite.config.ts`: `glossary` 그룹
    - `scripts/check-bundle.mjs`: `GLOSSARY_*`, 진입 표지
  - **시험:**
    - 새 시험: `tests/u43-space-status-glossary/{server,web}/`, e2e `tests/e2e/u43-space-status-glossary/`, U32 perf 파일 항목 둘
    - 기대값을 옮기는 기존 시험은 아래 표에 있다.
- Tests:
  - 새 단위·통합 시험은 약 70개다.
    - space-status 순수 ~14
    - glossary·term-of-source ~8
    - 서비스(동시 호출·메모·stale·409) ~9
    - 라우트 ~6
    - 사실 묶음 termId·판 3·JSON 훑기 ~6
    - 근거 줄 termId ~3
    - 린트·묶음 ~4
    - 화면(카드·펼침·히어로·KPI·감사 가능성·근거) ~20
  - e2e 명세는 하나다. 대시보드 카드·링크·axe 두 테마, 그리고 펼침 키보드·다시 열기·axe 두 테마를 본다.
  - perf 항목은 둘이다(U32 파일, perf 10파일 그대로). 기존 시험은 기대값만 바꾸고 단언 수를 유지한다.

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

**층.** 해당하는 층은 넷이다.
- **데이터 모델:** 계약 형(C49, `termId?` 둘), 용어집 표
- **비즈니스 로직(순수):** `space-status.ts`, `term-of-source.ts`, 사실 묶음 termId
- **데이터 접근·API:** 특이점 서비스 메모·`pending`, 새 경로, 근거 줄 termId
- **화면:** 카드, 펼침 단추와 그 자리 넷

**기준 문서.**
- 기능 설계 `rules.md`: BR431~BR439, 검토 반영판
- NFR 요구 여섯
- NFR 설계
  - `performance-design.md`: PD-1~PD-6, ADR-U43-1
  - `security-design.md`: SD-1~SD-7
  - `reliability-design.md`
  - `scalability-design.md`
  - `observability-design.md`
  - `logical-components.md`
- 인프라 설계: `cicd-pipeline.md` 1·2절

**작업 중 지킬 것.** `traceability.json`의 target은 **있는 파일 경로 하나**만 쓴다. 여러 경로를 ";"로 잇지 않는다(U35 교훈).

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 한다.
  - **돌려서 적을 숫자:**
    - `npm test`: 3,313개, 97.27%
    - `npm run test:e2e`: 232개
    - `npm run build` 뒤 check-bundle을 Node 26과 `npx -y node@22`·`npx -y node@24`로 돌린다. 진입 Node 22·24는 705,019B이고, 판정선은 705,419B다.
    - `anomalies`·`briefing` 경로 바이트
  - **세어 둘 개수:** `grep -c "message:" eslint.config.js`(54), PATH_TARGETS 개수(81), perf 파일 수(10)
  - **단언 수:** 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 센다.
  - **확인할 것:**
    - `service.ts`의 `Memo`·`attempt`(364~368행)와 `spacesOf(snapshot)`
    - `staleAsOfByProject`, `routes.ts` 61행의 봉투(`{ data, meta }`)
    - `HeroMetricCard`·`MetricCard`의 `labelId` 스팬
    - `LeverageCellFrame`의 `labelRef`
    - `GovernanceAssuranceCard`의 `Header`
    - `BriefingSentence.tsx`의 근거 줄과 출처 이름
    - `tests/u34-briefing-privacy/fixtures/pack-scan.ts`의 자리 표
    - `vite.config.ts` 그룹 순서
  - **러너 설정:** `vitest.config.ts`에 include 둘을 더한다.
    - server: `tests/u43-space-status-glossary/server/**/*.test.ts`
    - web: `tests/u43-space-status-glossary/web/**/*.test.tsx`
    - 빈 폴더에서는 "no test files"가 나와야 한다.
- [x] Step 2. **데이터 모델.**
  - `src/shared/contracts/anomalies.ts`: C49 형 `SpaceStatus`·`SpaceStatusList`
  - `briefings.ts`: `Fact.termId?`, `BriefingEvidence.termId?`. `*_REQUIRED_FIELDS`는 그대로다.
  - `src/shared/glossary/glossary.ts`
    - `GLOSSARY = { marker: 'atlas-glossary-v1', terms: [...] }`. 여섯 줄이고 문구는 BR436.1 표 그대로다.
    - `TermId` 형, `GLOSSARY_IDS`
- [x] Step 3. **데이터 모델 시험.** `tests/u43-space-status-glossary/server/glossary.test.ts`(~4)
  - id가 유일하고 ko·en이 비지 않는다.
  - ko ≤ 80자, en ≤ 120자, 한 줄이다.
  - 표지가 객체 안에 있다.
  - 소스를 읽어 가져오기가 없음을 단언한다.
- [x] Step 4. **비즈니스 로직(순수).**
  - `src/server/u11-briefing/anomalies/space-status.ts`
    - `spaceStatusesOf({ spaces, spaceCounts, index, inProgressKeys, staleProjects })`
    - 막힘(BR431.1): `target.key`·`target.intentKey`로 인텐트를 찾고 in-progress 집합으로 거른다.
    - 첫 특이점(버킷 `[0]`), 오래됨, 순서 넷(BR434.1, 코드 단위 비교)
  - `src/shared/glossary/term-of-source.ts`: 출처 일곱 → termId(BR438.1), `termOf(source)`. 용어집에 없는 id는 undefined다.
  - `briefing/fact-pack.ts`: `draft()`에 `termOf` 호출 한 줄, `FACT_PACK_SCHEMA_VERSION` 3
- [x] Step 5. **순수 시험.**
  - `space-status.test.ts`(~14)
    - 막힘: 둘 다 있음, low만, 완료 인텐트, 스페이스 대상 행, high 비용 급증, blocked ≤ inProgress
    - 수: archived·other 제외
    - 첫 특이점: 동점 순서, 입력을 섞어도 같음, `other` 인텐트의 특이점
    - 순서 넷, 빈 스페이스 포함
    - 오래됨
  - `term-of-source.test.ts`(~4): 출처마다 id, 없는 출처, 대응 표 ⊂ 용어집, 바꿔 넣은 용어집에서 빠짐(BR438.2)
  - `fact-pack-terms.test.ts`(~6)
    - termId 실림, 판 3, 해시 바뀜
    - U34 `pack-scan.ts` 자리 표에 `termId`를 더하고 그 시험이 녹색이다.
    - U35 `wire-request.test.ts`의 최악 묶음에 termId 실린 판을 더해 ≤ 40,000이다.
  - U33·U34 시험의 판·해시 기대값을 옮긴다. 단언 수는 유지한다.
  - `lint-u43.test.ts`(~2): 용어집 순수 블록(`Date.now()` → 오류), 다른 웹 파일의 `glossary.ts` 가져오기 → 오류
  - PATH_TARGETS에 셋을 더해 84로 만든다(소유 `u43-space-status-glossary`). `tests/u10-visual-kit/server/vitest-config.test.ts`를 고친다.
- [x] Step 6. **데이터 접근·API.**
  - `anomalies/service.ts`
    - `Memo`에 `spaceCounts`·`spaces`·`spaceStatuses` 결과를 더한다.
    - `pending: Map<key, Promise>`. 지우기는 `finally`에서 같은 약속일 때만 한다. 기다린 쪽도 스냅샷 id를 다시 본다. `builds`·로그는 공유 계산 안에 둔다(PD-1).
    - `spaceStatuses()`는 `withStableSnapshot`을 쓴다.
  - `anomalies/routes.ts`: GET `/anomalies/spaces`. 쿼리가 있으면 400, `{ data, meta }`, `no-store`다(SD-1).
  - `briefing/service.ts`: 화면 응답을 만들 때 근거 줄에 `termOf(source)`를 싣는다(BR438.3).
  - `eslint.config.js`
    - detect 블록 `files`에 `space-status.ts`
    - `src/shared/glossary/**` 순수 블록
    - `WEB_RESTRICTED_PATTERNS`에 glossary 패턴(`allowTypeImports`)과 `glossary-text.tsx` 예외 블록(SD-4)
- [x] Step 7. **API·서비스 시험.**
  - `service-spaces.test.ts`(~9)
    - `Promise.all` 두 경로 → `builds` 1, 로그 줄 1, 목록 읽기 1
    - 순차 → 1
    - 완료 수 = 디렉터리 `complete` 수
    - 팀 상세 목록 API의 `status` 필터 합계와 대조
    - 출처 하나 실패 → 그 스페이스만 stale. 전부 실패 → 200 + 모두 stale
    - 늘 다른 스냅샷 → 409
    - 메모 칸 둘
  - `routes-spaces.test.ts`(~6): 필드 정확 일치·`meta`, 쿼리 → 400, 다른 Host → 거부, `no-store`, 샘플 모드, 순서
  - `evidence-terms.test.ts`(~3): 근거 줄 termId, 캐시 파일에 termId 0건, 코덱 판 2
  - U32 perf 파일에 항목 둘: `/anomalies/spaces` cold ≤ 1,000·warm ≤ 300ms(CI ×2, 5회 중앙값), 응답 ≤ 200KB. 세계는 `anomalyWorld`다.
  - U32·U31 경계 메시지 수 단언(54 → 실제 수)을 옮긴다. 단언 수는 그대로다.
- [x] Step 8. **화면 — 펼침.**
  - `src/web/app-shell/visual/GlossaryPopover.tsx`
    - Popover `triggerType="custom"`과 `Button variant="inline-icon" iconName="status-info"`
    - `ariaLabel`은 '{name} 풀이'
    - 모듈 수준에서 지연 불러오기 약속을 기억하고, 실패하면 지운다.
    - 불러오는 중·실패·[다시 시도] 문구는 app-shell 진입 문구에 둔다(PD-2, PD-4).
  - `glossary-text.tsx`: 표를 읽어 termId·언어의 한 줄을 돌려준다. `visual/index.ts`에서 다시 내보내지 않는다.
  - `HeroMetricCard`·`MetricCard`: `labelAddon?: ReactNode`를 `labelId` 스팬 밖, 바로 뒤에 둔다.
  - `HeroSlot.tsx`: 정상 카드 넷에만 단추를 단다(불러오는 중·실패 틀에는 없음). 지렛대 보조 줄에는 두지 않는다.
  - u10 `boundary.tsx` `LeverageCellFrame`: `labelRef` 밖에 단추를 둔다. `GovernanceAssuranceCard.tsx`: `Header` `info`에 둔다.
  - `BriefingSentence.tsx`: termId가 있는 근거 줄의 출처 이름 옆에 단추를 둔다.
- [x] Step 9. **화면 — 팀 상황.**
  - `src/web/u11-briefing/anomalies/TeamStatus.tsx`
    - `useResource`로 새 경로를 부른다.
    - `Container` + `Header h2` '팀 상황', `ColumnLayout`
    - 카드마다 둔다:
      - h3 `Link`(`/spaces/${encodeURIComponent(spaceKey)}`)
      - 수 줄
      - `TintedBadge` + 종류 + 대상, 또는 빈 문구
      - 오래됨 줄
    - 문구는 `anomalies` 청크 쪽에 둔다.
  - `boundary.tsx` `DashboardTeamStatusPlace`(LazyPlace), `register.ts` 등록
  - web-u3 `slots.tsx`에 `'dashboard.team-status': 'u11-briefing'`, `Dashboard.tsx` 맨 아래 자리 줄
- [x] Step 10. **화면 시험.**
  - `glossary-popover.test.tsx`(~6)
    - 단추 이름
    - 열면 풀이(ko·en)
    - 두 번째 열기에 불러오는 중 없음
    - 불러오기 실패 → 실패 문구, 다시 시도
    - 같은 termId 두 곳이 같은 글자
  - `hero-kpi-assurance.test.tsx`(~6)
    - 히어로 네 카드에 단추
    - 불러오는 중·실패 틀에 없음
    - 카드 `aria-labelledby` 글자에 단추 글자 0
    - 지렛대 칸 단추가 `labelRef` 밖
    - 감사 가능성 h2 이름 = '감사 가능성'
  - `team-status.test.tsx`(~6)
    - 응답 순서 그대로, 링크 href 인코딩
    - 수 셋 글자, 배지·종류·대상
    - top null → 빈 문구, stale 줄
    - 스페이스 0 → 컨테이너 없음
    - 불러오는 중·실패
    - 200장 그리기
  - `evidence-popover.test.tsx`(~2): 근거 줄 출처 옆 단추, termId 없는 줄은 단추 없음
  - 기대값이 바뀌는 기존 화면 시험(히어로·KPI·근거 줄)은 기대값만 옮긴다. 단언 수는 유지한다.
- [x] Step 11. **도구.**
  - `vite.config.ts`: `glossary` 그룹(대상 `glossary-text.tsx`, `src/shared/glossary/glossary.ts`)
  - `check-bundle.mjs`: `GLOSSARY_CHUNK`·`GLOSSARY_LIMIT_BYTES` 4,096, `CHART_CHUNKS` 줄, `ENTRY_FORBIDDEN_TEXTS`에 `atlas-glossary-v1`
  - `check-bundle-u43.test.ts`(~2): 표지가 진입에 있으면 실패, 새 청크 등록
  - 기존 청크 목록 시험(U13·U32 등)의 기대값을 옮긴다.
- [x] Step 12. **e2e.** `tests/e2e/u43-space-status-glossary/team-status-glossary.spec.ts`. `watchProblems`, `channel: 'chromium'`.
  1. 대시보드 팀 상황(샘플 모드): 카드 순서, 이름 링크 → 팀 상세, 빈 문구, axe 라이트·다크
  2. 풀이 펼침: 히어로 단추를 키보드로 열기 → 풀이 → Esc 닫기 → 초점 → 다시 열기(불러오는 중 없음), axe 두 테마
  - U38 히어로 높이, U40 KPI 높이, U39 대시보드 간격 e2e가 녹색이어야 한다. U39 간격 시험에 팀 상황 컨테이너를 더한다.
- [x] Step 13. **묶음 측정과 전체 확인.**
  - `npm run build` + check-bundle(Node 26·22·24)
    - (a) 진입 ≤ 705,419B. 넘으면 **멈추고 묻는다**(몫 넓히기가 첫 길, PD-2).
    - (b) `anomalies`·`briefing` 경로 ≤ 16,384B
    - (c) `briefing` 경로 여유 ≥ 4,096B. 모자라면 카드를 `team-status` 청크로 뗀다.
    - (d) `glossary` ≤ 4,096B
    - (e) 진입 표지 0건
  - `unit-test-instructions.md`의 명령, `npm run lint`(메시지 실제 수), `npm run typecheck`, `npm run demo:audit:check`
  - `npm run verify`를 끝까지 돌린다.
- [x] Step 14. **문서·추적.**
  - `code-summary.md`에 적을 것:
    - 결정과 편차
    - 진입·청크 전/후(Node 22·24, 참고 Node 26)
    - perf 중앙값
    - 경로 커버리지
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 경계 메시지 수
    - 데모 스페이스의 카드 값(코드 요약용)
    - CI 어림
  - `source-manifest.json`과 `traceability.json`을 쓴다. target은 있는 파일 경로 하나만 쓴다.
  - 커밋은 단위 체크포인트 뒤 lead가 한다(`cicd-pipeline.md` 1절).

## 기준선 단언 수 (Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 특이점 | `tests/u32-anomalies/server/{service*,routes*,lint-boundaries,check-bundle-anomalies}.test.ts`, `tests/u32-anomalies/server/perf/anomalies.perf.test.ts` |
| 경계 | `tests/u31-read-robustness/server/boundaries.test.ts` |
| 사실 묶음·키 | `tests/u33-briefing-thread/server/{fact-pack,key-codec,contracts}.test.ts`, `tests/u34-briefing-privacy/server/{fact-pack-privacy,demo-world}.test.ts` |
| 화면 | 히어로(`tests/u12-*`·`tests/u38-*` 히어로 시험), KPI 지렛대(`tests/u40-*`·`tests/u24-*`), 감사 가능성(`tests/u22-*` 또는 U10 화면 시험), 근거 줄(`tests/u33-briefing-thread/web/briefing-card.test.tsx`), 대시보드(`tests/u39-*`). 정확한 파일은 Step 1에서 `grep -rl`로 찾는다 |
| 청크 목록 | `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`, `tests/u33-briefing-thread/server/check-bundle-briefing.test.ts`, `tests/u35-bedrock-client/server/check-bundle-u35.test.ts` |
| 설정 | `tests/u10-visual-kit/server/vitest-config.test.ts` |
| e2e | `tests/e2e/u38-shared-components/shared-components.spec.ts`, `tests/e2e/u39-screens-shell-dashboard/shell-dashboard.spec.ts` |

표 밖에서 바뀌는 시험이 나오면 먼저 세고, 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.431 |
| 2·3 | US11.1(AC11.1.2) — BR436.1·436.3, NFR5.431 |
| 4·5 | US10.1(AC10.1.1·AC10.1.4), US11.2(AC11.2.1·AC11.2.2) — BR431~BR434, BR438.1·438.2, NFR10.431, NFR9.431 |
| 6·7 | US10.1(AC10.1.1), US11.2(AC11.2.1) — BR432·BR435.3, BR438.3, BR439.1, NFR1.431·1.432, NFR2.431, NFR6.431·6.432, NFR11.431 |
| 8·10 | US11.1(AC11.1.1~AC11.1.3), US11.2(AC11.2.1) — BR436.2, BR437, NFR3.432 |
| 9·10 | US10.1(AC10.1.1~AC10.1.3) — BR435, NFR3.431, NFR1.435 |
| 11 | BR436.3, NFR8.432·8.433 |
| 12 | BR435·BR437, NFR3.431·3.432 |
| 13·14 | NFR8.431~8.433, 추적 의무 |

## Assumptions & Open Questions

- [assumption] Cloudscape `Header`의 `info` 자리는 h2 요소 밖에 그려진다. 아니라면 h2 바로 뒤의 형제 요소로 단추를 옮긴다. h2 이름 시험이 이를 드러낸다.
- [assumption] 진입 변화는 +370~550B로 어림한다. 판정선 705,419B를 넘으면 멈추고 묻는다(PD-2).
- [assumption] `briefing` 경로 여유는 4,096B 이상이다. 모자라면 카드를 `team-status` 청크로 뗀다(PD-3).
- [assumption] 시험은 바깥 모델·AWS·네트워크를 부르지 않는다. 데이터는 데모와 시험 파일 안에서 지어낸 값뿐이다.
