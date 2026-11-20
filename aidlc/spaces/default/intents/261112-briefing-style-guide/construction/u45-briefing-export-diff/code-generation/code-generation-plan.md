# 코드 생성 계획 — u45-briefing-export-diff

## Summary

- **만드는 것:** 보고 내보내기에 담긴 조직 브리핑(US13.1)과 직전 브리핑과의 차이(US13.2). Could 단위이고 이 인텐트의 마지막 단위다.
  - **보고 절(Q1 A, Q2 A)**
    - 보고 화면 요약 탭의 보고 영역(`u8-report-area`) 맨 아래에 '조직 브리핑' 절을 그린다. 그래서 PDF·PNG에 그대로 찍힌다. 단추는 없고 근거 id는 글자다.
    - 상태는 일곱이다(loading, shown, none-yet, generating, off, not-made, unavailable). 화면·PDF·PNG·Markdown이 같은 글자다.
    - 절은 새 지연 청크 `briefing-report`(4,096B)에 있고 자기 조회·자기 폴링을 한다(NFR Q2 A).
  - **Markdown 절:** `## 조직별` 표 뒤에 '## 조직 브리핑' 절. u11 자리는 이스케이프하지 않은 구조를 `onSection`으로 올리고, web-u8 `summaryMarkdown`이 모두 `escapeMarkdownText`로 이스케이프한다. 근거 id는 `^f-[1-9]\d{0,3}$`만 남긴다. CSV는 그대로다.
  - **차이(Q3 A):** done 응답을 만들 때 서버가 같은 (범위, 언어)의 직전 캐시 항목과 안건을 비교해 `BriefingView.diff`를 싣는다. 같은 안건은 근거 (source, 되돌린 label)이 겹치는 것이다. 카드는 '(새로)' 배지, 차이 줄, 사라진 안건 펼침을 보인다.
  - **경계:** 콜백은 `SlotProps`의 선택 필드 `onSection`이다(ADR-U45-1). web-u8은 u11을 가져오지 않는다.
  - 근거
    - 규칙: BR451~BR454
    - 스토리: US13.1 AC13.1.1~13.1.3, US13.2 AC13.2.1~13.2.2
    - 요구사항: FR13.1, FR13.2, FR6.7, U45 하위 NFR(NFR1.451~NFR12.451)
    - 요청자 선택: 기능 설계 Q1~Q3 A, NFR Q1 A(진입 몫 +500B), Q2 A(새 청크 `briefing-report`)
- **고칠 곳**
  - **공유:** `src/shared/contracts/briefings.ts`(`BriefingDiff`, `BriefingView.diff?`), `src/shared/contracts/reports.ts`(이미 있음: `ReportExportLine`, `ReportExportSection`을 더함)
  - **서버**
    - 새 파일: `src/server/u11-briefing/briefing/diff.ts`
    - 고칠 파일: `src/server/u11-briefing/briefing/service.ts`
  - **웹**
    - 새 파일: `src/web/u11-briefing/report/{ReportBriefingSection.tsx,report-section.ts,report-messages.ts}`, `src/web/u11-briefing/briefing/BriefingDiffLines.tsx`
    - 고칠 파일: `src/web/app-shell/registry.ts`(`SlotProps.onSection?`), `src/web/u3-hierarchy-people/slots.tsx`(SLOT_OWNERS 줄), `src/web/u8-reports-analytics/{SummaryTab.tsx,export/markdown.ts,messages.ts}`, `src/web/u11-briefing/{boundary.tsx,register.ts}`, `src/web/u11-briefing/briefing/{BriefingCard.tsx,briefing-messages.ts}`
  - **도구:** `vite.config.ts`(그룹 `briefing-report`, `isAnomaliesModule` 제외), `scripts/check-bundle.mjs`(상수, `CHART_CHUNKS` 줄, `forbid` 단언), `eslint.config.js`(`BRIEFING_PURE_FILES`에 `diff`), `vitest.config.ts`(include 두 줄, PATH_TARGETS 92 → 94). `ci.yml`·`playwright.config.ts`·README는 바꾸지 않는다.
  - **시험:** `tests/u45-briefing-export-diff/{server,web}/`, e2e `tests/e2e/u45-briefing-export-diff/{export-diff.spec.ts,answers.ts}`, U33 perf 파일 두 줄
- **시험**
  - 새 단위·통합 시험은 약 70개다.
    - 계약 ~3
    - 차이 순수 ~16
    - 보고 절 구조 순수 ~10
    - Markdown 절 ~8
    - 서비스 차이 ~12
    - 보고 절 부품 ~12
    - 카드 차이 ~6
    - 묶음 도구 ~4
  - perf 두 줄(파일 10 그대로), e2e 명세 하나(장면 약 7)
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
- **데이터 모델:** 공유 계약 형(`BriefingDiff`, `ReportExportSection`), `SlotProps.onSection`
- **데이터 접근:** 서비스의 슬롯 항목 → `DiffEntry`, 직전 가명표 읽기(`peekPseudonyms`)
- **비즈니스 로직(순수):** 서버 `diff.ts`, 웹 `report-section.ts`, Markdown 절 도우미
- **API:** 서비스 `decide()` done 두 갈래의 `diffFor()`(응답 `diff`)
- **화면:** 보고 절 부품(폴링·구조 올리기), 보고 화면 자리·Markdown 연결, 카드 차이 표시, 묶음 설정

**기준 문서.**
- 기능 설계: `rules.md`(BR451~BR454, 2026-11-20 변경 줄 포함), `functional-spec.md`(4·5·6·7절), `entities.md`(BriefingDiff `pseudonymsKept`)
- NFR 요구 여섯(검토 반영판)
- NFR 설계
  - `performance-design.md`: PD-1~PD-7
  - `security-design.md`: SD-1~SD-7, ADR-U45-1
  - `scalability-design.md`, `reliability-design.md`(RD-1~RD-4), `observability-design.md`
  - `logical-components.md`: LC-1~LC-18
- 인프라 설계: `infrastructure-specification.md` 1·3절(첫 서버는 읽기만, `page.route` 답, 둘째 서버 준비 도우미, 기존 보고 명세 일곱), `cicd-pipeline.md` 2절(판정 표, 새로 도는 판정, 옮기는 시험)

**작업 중 지킬 것.**
- `traceability.json`의 target은 있는 파일 경로 하나만 쓴다. 여러 경로를 ";"로 잇지 않는다.
- 새 서버 시험 파일은 첫 두 줄에서 `installNoNetwork()`를 부른다.
- 순수 시험(`diff.ts`, `report-section.ts`, Markdown 절 도우미)은 `tests/u45-briefing-export-diff/server/`에 `.ts`로 둔다. 부품 시험만 `web/`에 `.tsx`로 둔다.
- u11 `report/` 폴더는 앱 셸·visual·api·shared와 u11 `messages.ts`(`bundlesOf`)만 가져온다. `briefing/`·`anomalies/` 폴더와 u11 최상위 부품 파일(`AnomalySlot.tsx` 등)은 가져오지 않는다(PD-6).
- 보고 절은 `atlas-metric` 클래스를 쓰지 않는다(U41 e2e가 보고 영역 안 `.atlas-metric` 다섯 개를 본다).
- 화면 글자는 React 글자 자식만 쓴다. 색·크기·간격은 토큰만 쓴다.
- 파일 쓰기는 파일 도구로만 한다. 셸로 파일을 쓰지 않는다(heredoc, `sed -i`, `perl -pi`, `python3` 쓰기, 넘겨쓰기, `prettier --write` 금지). 파일 읽기와 찾기도 파일 도구로 한다.

- [x] Step 1. **기준선과 러너 준비.** 고치기 전, 바뀌지 않은 트리에서 아래를 한다.
  - **돌려서 적을 숫자**
    - `npm test`: 3,626개, 97.39%
    - `npm run test:e2e`: 257개. 보고 화면을 여는 기존 명세 일곱(U8·U13·U21·U25·U38·U41·U46)의 결과를 따로 적는다.
    - `npm run build` 뒤 check-bundle을 Node 26과 `npx -y node@22 scripts/check-bundle.mjs`·`npx -y node@24 scripts/check-bundle.mjs`로 돌린다.
      - 진입 Node 22·24는 704,973B다. 판정선은 이 실측 + 500B이고, 지금은 705,473B다.
      - `briefing` 경로 15,345B, `report-export` 경로 바이트를 적는다.
  - **세어 둘 개수:** `grep -c "message:" eslint.config.js`(56), PATH_TARGETS(92), perf 파일(10), `BRIEFING_PURE_FILES`(16)
  - **단언 수:** 아래 표의 기존 시험 파일마다 `grep -o 'expect(' <파일> | wc -l`로 센다.
  - **확인할 것**
    - `service.ts`: `Entry` 401~408, `Slot` 410~414, `keepPseudonyms`·`pseudonymsOf` 737~750, `decide()` 1386~1428, `reveal` 1431~1433, 샘플 done 1199~1234, `pruneMemory` 1711~1731
    - `privacy.ts` `hasPseudonym` 505, `org-pack.ts` `ORG_LABEL` 34
    - `use-resource.ts` 전체, `use-briefing.ts` 129~173(폴링·`shown` 덮개)
    - `registry.ts` `SlotProps` 32~36, `slots.tsx` `SLOT_OWNERS`·`useSlot` 13~75, `LazyPlace.tsx`
    - `SummaryTab.tsx` 142·260~289·320~360, `export/markdown.ts` 11~74, `export/escape.ts` 22~29, `export/pages.ts` 26~48
    - `boundary.tsx`·`register.ts`·`messages.ts`(u11), `BriefingCard.tsx` `DoneBody` 114~166, `BriefingSentence.tsx`
    - `vite.config.ts` 220~300·440~500, `check-bundle.mjs` 327~397
    - `ExpandableSection`이 진입 묶음에 있는지(진입 파일 목록에서 찾음)
    - U8을 다루는 경계·가져오기 시험이 허용 목록 방식인지(그렇다면 U8 → U3 `slots.tsx` 한 줄을 더하고 이유를 코드 요약에)
  - **러너 설정:** `vitest.config.ts`에 include 두 줄을 더한다.
    - server: `tests/u45-briefing-export-diff/server/**/*.test.ts`
    - web: `tests/u45-briefing-export-diff/web/**/*.test.tsx`
    - 빈 폴더에서는 "no test files"가 나와야 한다.
- [x] Step 2. **데이터 모델.**
  - `src/shared/contracts/briefings.ts`(LC-1, BR453.3·454.2, SD-3)
    - `BriefingDiff { previousGeneratedAt: string; newItems: readonly number[]; goneItems: readonly BriefingSentence[]; pseudonymsKept?: true }`
    - `BriefingView.diff?: BriefingDiff`. 필수 필드 목록은 그대로다.
  - `src/shared/contracts/reports.ts`(LC-2, 이미 있는 파일): `ReportExportLine { label, text, evidenceIds }`, `ReportExportSection { title, lines, evidenceWord }`를 더한다. `index.ts`는 이미 내보낸다.
  - `src/web/app-shell/registry.ts`(LC-6, ADR-U45-1): `SlotProps`에 `readonly onSection?: (section: ReportExportSection | null) => void`. `import type`만 쓴다.
- [x] Step 3. **데이터 모델 시험.** `tests/u45-briefing-export-diff/server/contracts.test.ts`(~3)
  - `diff`가 선택이고 필수 목록이 그대로다.
  - `BriefingDiff` 키 목록, `pseudonymsKept`는 선택이다.
  - `ReportExportSection` 모양(형 시험).
- [x] Step 4. **데이터 접근.** `src/server/u11-briefing/briefing/service.ts`(LC-4, PD-1, SD-4)
  - `peekPseudonyms(packHash)`: `this.pseudonyms.get()`만 한다. LRU를 건드리지 않는다.
  - 슬롯 `Entry` → `DiffEntry` 생성기: `packHash = data.key.packHash`, `allDropped = data.briefing.allDropped`. 배열을 복사하지 않는다.
- [x] Step 5. **비즈니스 로직(순수).**
  - `src/server/u11-briefing/briefing/diff.ts`(새, LC-3)
    - `DiffEntry { keyId, scopeLang, createdMs, packHash, allDropped }`
    - `pickPrevious(entries, shown)`: 한 번 훑기, 같은 `scopeLang`, 다른 `keyId`, (createdMs, keyId)가 앞섬, allDropped 아님, packHash 다름, 최댓값 하나(BR453.1)
    - `briefingDiff(current, previous, scopeLabel, previousGeneratedAt, previousTableKept)`: ItemKey(source, NFKC·앞뒤 공백 정리한 label), 합계 근거(label이 `scopeLabel`이거나 `scopeLabel + ':'`로 시작)와 '사람 N' label 빼기, 빈 모음은 정리한 글자 비교(NFKC·공백·문장부호 뺌), 두 방향, `pseudonymsKept`(BR453.2·453.3). 형이 맞지 않으면 null
    - 가져오는 것: `privacy.ts` `hasPseudonym`, 공유 형뿐이다. 시계·파일 시스템을 쓰지 않는다.
  - `src/web/u11-briefing/report/report-section.ts`(새, LC-13)
    - `sectionOf(state, t, timeZone, lang)` → `ReportBriefingSection`: 일곱 상태(functional-spec 4.3절 표), shown이면 머리 줄(기준 시각·만든 시각·데이터 바뀜), 요약(버렸으면 요약 버림 줄), 판정, 안건 n, 특이점 n, 다음 결정 n, 버린 문장 줄. 줄마다 `{ label, text, evidenceIds }`. Markdown 기호를 넣지 않는다.
    - `exportOf(section)` → `ReportExportSection`, `signatureOf(section)`(lang, timeZone, state, generatedAt, packHash, dataChanged, droppedCount)
  - `src/web/u8-reports-analytics/export/markdown.ts`(LC-9, SD-1)
    - `MarkdownOptions.briefing?: ReportExportSection | null`
    - 절 붙이기 도우미 하나: `undefined` → 붙이지 않음, null → '## ' + web-u8 제목 + 구조 없음 줄, 구조 → '## 제목' + 줄마다 '- 이름: 글자 (근거: f-n, …)'. 네 칸 모두 `escapeMarkdownText`, 근거 id `^f-[1-9]\d{0,3}$`만, 남은 id 0이면 꼬리 없음, 줄 24개 상한. 붙이는 자리는 `## 조직별` 표 뒤다.
- [x] Step 6. **순수 시험.** `tests/u45-briefing-export-diff/server/`
  - `diff.test.ts`(~16)
    - 직전 찾기: 시각 순서, 같은 시각의 keyId 순서, allDropped·같은 packHash 건너뜀, 다른 범위·언어 무시, 보이는 항목보다 늦은 항목 무시, 없음
    - 같은 안건 판정 표: 겹침, 값만 다름(같음), 사실 id만 다름(같음), 합계 근거만 겹침(다름), '사람 N' label만 겹침(다름), 빈 모음 글자 같음·다름, NFKC·공백
    - 두 방향: 하나가 둘과 같음(셋 모두 새·사라짐 아님), 지금 5·직전 5 모두 다름 → 새 5·사라짐 5
    - `pseudonymsKept` 두 갈래, 형 오류 → null
  - `report-section.test.ts`(~10): 일곱 상태 줄, shown 머리 줄·데이터 바뀜, 요약 버림 줄, 판정 넷, 버린 문장 줄, 시간대에 따른 시각 줄, 서명이 시간대·상태로 바뀜, 같은 generating 답은 서명 같음, Markdown 기호 0개
  - `markdown-section.test.ts`(~8): GFM 렌더 시험(링크·이미지·제목(절 머리 하나 말고)·표·목록 밖 줄·`script` 0개), 근거 id 꼴(`f-3` 남음, `f-0`·`f-007`·`f-x`·`[f-1](u)`·빈 글자 버림), 남은 id 0 → 꼬리 없음, 최대 구조 20줄에서 끝 줄 남음, 25줄 → 24줄, `undefined`·null·구조 세 갈래, 자리 `## 조직별` 뒤
  - PATH_TARGETS에 둘을 더한다(94). 둘 다 소유 `u45-briefing-export-diff`다.
  - `eslint.config.js` `BRIEFING_PURE_FILES`에 `diff`를 더한다. 린트 시험: `diff.ts`에 `Date.now()` → 오류.
- [x] Step 7. **API.** `service.ts`(LC-4, PD-1, RD-3)
  - `diffFor(slot, shown, place)`: 한 `try` 안에서 `pickPrevious` → `slot.entries.get(keyId)` → `revealView(viewOf(prev.data), this.peekPseudonyms(prev.packHash))` → `briefingDiff`. 던지면 diff 없음, 로그 없음.
  - `decide()`의 done 두 갈래(`current`, `latest`)에서 `briefing: diff === null ? view : { ...view, diff }`. await 없이 같은 동기 구간이다. 보이는 항목이 allDropped면 계산하지 않는다. 샘플 갈래는 그대로다.
  - `scopeLabel`은 `place.ref.label`(조직은 `ORG_LABEL`)이다.
- [x] Step 8. **API 시험.** `tests/u45-briefing-export-diff/server/service-diff.test.ts`(~12)
  - done `current`·`latest` 두 갈래의 diff, 직전 없음 → 필드 없음, 샘플 모드 → 없음
  - `diff` 키 목록 정확 일치, 직전 요약·특이점 글자가 응답 JSON에 0건
  - 가명표: 직전 packHash LRU 자리 그대로, 지금 packHash 맨 뒤. 직전 표 없음 → '사람 N' 근거 빠짐과 `pseudonymsKept`
  - 직전 `items`를 지운 슬롯 → 200, diff 없음, 로그 줄 그대로
  - 두 탭 순서 둘(한쪽 POST가 직전을 지운 뒤 GET, GET 뒤 POST): 둘 다 200, diff 온전하거나 없음
  - 다시 켠 뒤 첫 비교(직전만 가명표 없음), 캐시 형식 시험 그대로
  - perf(U33 `briefing.perf.test.ts`)에 두 줄(PD-5)
    - 직전 찾기 + 직전 되돌리기 + `briefingDiff` ≤ 20ms(5회 중앙값, FACTOR 2). 세계는 슬롯 200 = 보이는 1 + 건너뜀 198(allDropped 197, 같은 packHash 다른 모델 1) + 직전 1, 모두 같은 범위·언어, 안건 5, 근거 6, 직전 가명표 있음
    - 같은 캐시의 2,000 인텐트 세계에서 직전이 있는 done GET warm ≤ 300ms
- [x] Step 9. **화면.**
  - `src/web/u3-hierarchy-people/slots.tsx`(LC-7): `'reports.org-briefing': 'u11-briefing'`(주석에 U45, C59)
  - `src/web/u11-briefing/report/report-messages.ts`(새, LC-14, PD-7): 접두 `u11.report.`, ko·en. 판정 넷의 글자는 `briefing-messages.ts`와 같다.
  - `src/web/u11-briefing/report/ReportBriefingSection.tsx`(새, LC-12, PD-2·PD-3, RD-1, SD-7)
    - 조회: `load = useCallback(signal => apiGet(path, { signal }).then(a => a.data), [path])`, `useResource('u11-report-org:' + lang, load)`, `failureLog` 없음
    - 보이는 값 고르기(PD-2 (1)~(4)): `polled`(base·lang 같을 때), `useResource` 값, 같은 언어의 `lastShown`, loading
    - 폴링 effect: 의존 `[generating, current, path, base]`, `setTimeout(1,000)` 하나, 정리에서 `clearTimeout`·abort, 실패는 버림
    - `useLayoutEffect`로 서명이 바뀔 때만 `onSection(exportOf(section))`. 따로 `[onSection]` layout effect의 정리에서 `onSection(null)`
    - 그리기: `Container` + `Header variant="h2"` + 'AI 생성' `TintedBadge`, 줄마다 글자 자식, 근거 id 글자, 단추 없음, loading이면 `aria-busy="true"`
  - `src/web/u11-briefing/boundary.tsx`·`register.ts`(LC-11): `ReportOrgBriefingPlace({ context, onSection })` → `LazyPlace`(지금 u11 문구 셋, test id 둘), props `{ onSection, timeZone: context.timeZone }`, `load = import('./report/ReportBriefingSection.tsx')`. 등록 `'reports.org-briefing'`
  - `src/web/u8-reports-analytics/SummaryTab.tsx`(LC-8, PD-3)
    - `useSlot('reports.org-briefing')`(web-u3 `slots.tsx` 새 가져오기), `sectionRef`, `onSection = useCallback`
    - 보고 영역 `div` 안 `ReportArea` 다음에 `createElement(slot, { slotId, context: { timeZone }, onSection })`. 자리가 없으면 그리지 않는다
    - `makeBlob('markdown')`: `briefing`은 빈 기간이면 `undefined`, 자리가 없으면 `undefined`, 아니면 `sectionRef.current`
  - `src/web/u8-reports-analytics/messages.ts`(LC-10): 구조 없음 한 쌍('조직 브리핑을 불러오지 못했습니다' / 'Could not load the organization briefing')과 절 제목이 필요하면 같은 쌍 안에서 해결한다(진입 새 문구는 이 한 쌍)
  - `src/web/u11-briefing/briefing/BriefingDiffLines.tsx`(새)·`BriefingCard.tsx`·`briefing-messages.ts`(LC-15, BR453.5)
    - `DoneBody` 안건 `<ol>`의 새 안건 번호 옆 '새로' `TintedBadge`
    - 안건 목록 아래 차이 줄: '지난번(<시각>) 이후: 새 안건 n · 사라진 안건 m' 또는 '지난번(<시각>) 이후 새 안건·사라진 안건이 없습니다'
    - m > 0이면 `ExpandableSection`(처음 접힘) '사라진 안건 m', 안에 `pseudonymsKept`면 안내 줄, 문장은 `BriefingSentence`(근거 펼침)
    - `diff`가 없으면 지금 그대로
- [x] Step 10. **화면 시험.** `tests/u45-briefing-export-diff/web/`
  - `report-place.test.tsx`(~12)
    - 일곱 상태 글자, 근거 id 글자, 단추 0, 머리 h2, `<b>`·`<script>` 글자 그대로
    - 가짜 시계: generating → 1초 간격 조회, 폴링 중 loading 줄 0회, generating → done 뒤 조회 멈춤, ready면 5분 뒤에도 조회 1회
    - 구조 올림 수: generating 답 세 번 뒤 done → 2회, 시간대만 바뀐 렌더 → 1회, `dataVersion`만 올림 → loading 0회·올림 0회
    - 언마운트 → `onSection(null)`, 타이머 0개. 재시도 뒤 새 구조만. 언어 전환 직후 이전 언어 글자 0건
    - `console.*` 0건, `Storage.prototype.setItem` 0건, 요청은 첫 조회와 폴링 경로만
  - `summary-markdown.test.tsx`(~4): 보고 화면에서 Markdown 내보내기 → 절 붙음, 내보내기 추가 요청 0, 빈 기간 → 절 없음, 자리 청크 없음 → 구조 없음 줄
  - `card-diff.test.tsx`(~6): '새로' 배지 자리, 차이 줄 두 문장, 펼침 처음 접힘·열림, 가명 안내 줄, `diff` 없음 → 지금 그대로, 글자 자식
  - 문구 쌍 시험: `report-messages.ts` ko·en 키가 같음, 판정 넷 글자가 `briefing-messages.ts`와 같음
  - 기존 시험의 기대값을 옮긴다(아래 표). 단언 수는 그대로다.
- [x] Step 11. **묶음 설정.**
  - `vite.config.ts`(LC-16): `REPORT_FOLDER`, `isBriefingReportModule`, `isAnomaliesModule`에 `report/` 제외, 그룹 `briefing-report`(priority -2, `includeDependenciesRecursively: false`)
  - `scripts/check-bundle.mjs`(LC-17): `BRIEFING_REPORT_CHUNK`·`BRIEFING_REPORT_LIMIT_BYTES`(4,096), `CHART_CHUNKS` 줄 `{ name, limit, forbid: [BRIEFING_CHUNK, ANOMALIES_CHUNK] }`, `checkChartChunks`가 `forbid` 청크의 키가 이 경로의 정적 도달 키(진입 제외)에 있으면 오류
  - 시험 `tests/u45-briefing-export-diff/server/check-bundle-u45.test.ts`(~4, U43 `check-bundle-u43.test.ts` 방식): `CHART_CHUNKS`에 새 줄, 경로에 `briefing`이 닿는 가짜 manifest → 오류, 닿지 않음 → 오류 0, `vite.config.ts`의 `isAnomaliesModule`이 `report/`를 뺌
- [x] Step 12. **e2e.** `tests/e2e/u45-briefing-export-diff/export-diff.spec.ts`와 `answers.ts`. `watchProblems`와 `channel: 'chromium'`을 쓴다.
  - `answers.ts`: `doneWithDiff()`(안건 3, 새 1, 사라짐 1), `worstSize()`(문장 14, 200자, 근거 6). 반환 형은 `BriefingState`(C50)로 선언한다. 데모 낱말과 지어낸 숫자만, `source`는 `FACT_SOURCES` 안의 값을 글자로 쓴다. 서버 모듈을 가져오지 않는다.
  - 첫 서버(4781, 읽기만 — [만들기]를 누르지 않는다)
    1. 보고 화면 요약 탭: 절이 보고 영역 맨 아래, none-yet 줄. Markdown 내려받기에 '## 조직 브리핑'과 none-yet 줄
    2. `page.route`로 조직 GET → `worstSize()`. 1440px와 900px에서 보고 영역 높이와 절 높이를 재 주석으로 남기고, 높이 ≤ 7,200px, PDF 5s 안, PNG 성공('tooTall' 없음)
    3. `page.route`로 조직 GET → `doneWithDiff()`. 대시보드 조직 줄 [브리핑 보기] → 차이 줄·'새로'·사라진 안건 펼침. axe 라이트·다크(펼침 닫힘·열림). 테마는 `page.route`로 설정 답만 가로챈다
  - 둘째 서버(4782). `beforeEach`·`afterEach`는 `resetFakeBriefing`이다.
    4. `enableFakeBriefing` → 준비 도우미(GET으로 `packHash` → done이면 그대로, ready면 POST, 202면 1초 간격 GET으로 done까지, 10초 상한) → 보고 화면 절 shown → Markdown 내용(제목, 줄 이름, 근거 id `f-<n>`, 버린 문장 줄) → axe 라이트·다크
    5. 꺼짐 → 보고 화면 off 줄, PDF 5s
  - PD-4의 두 숫자(지금 높이, 절 최악 높이)는 장면 2에서 한 페이지로 잰다(영역 높이 − 절 높이 = 지금 높이). Step 6의 `pageSlices` 순수 시험 두 줄은 이 값으로 쓰고 코드 요약에 적는다. 합이 7,200px를 넘으면 **멈추고 묻는다**(안: 화면 절에서 특이점·다음 결정을 개수 한 줄로).
- [x] Step 13. **묶음 측정과 전체 확인.**
  - `npm run build` + check-bundle(Node 26·`npx -y node@22`·`npx -y node@24`)
    - (a) 진입 ≤ 705,473B. 넘으면 도우미 합침을 확인한 뒤 **멈추고 묻는다**(안: 넘친 만큼 몫을 늘림).
    - (b) `briefing-report` 경로 ≤ 4,096B, 경로에 `briefing`·`anomalies` 없음. 넘으면 문구 줄이기·매핑 합치기 뒤 **멈추고 묻는다.**
    - (c) `briefing` 경로 ≤ 16,384B. 넘으면 PD-6 후속(`briefing/diff/` 폴더, `isBriefingModule` 제외, 그룹 `briefing-diff`, check-bundle 상수·줄·`forbid: [ANOMALIES_CHUNK]`)을 한다. 그래도 넘으면 **멈추고 묻는다.**
    - (d) `report-export` ≤ 150KB, 진입 금지·서버 전용 글자 0건
  - U45 단독 실행 `npx vitest run --coverage tests/u45-briefing-export-diff`로 새 두 경로 95% 이상
  - `unit-test-instructions.md`의 명령, `npm run lint`(메시지 56 그대로), `npm run typecheck`, `npm run demo:audit:check`
  - `git diff --stat package.json package-lock.json` 0줄
  - `npm run verify`를 끝까지 돌린다.
- [x] Step 14. **문서·추적.**
  - `code-summary.md`에 적을 것
    - 결정과 편차
    - 진입·청크 전/후(Node 22·24, 참고 Node 26)와 판정선·어림 대조(PD-6)
    - 보고 영역·절 높이(1440·900px)와 `pageSlices` 쪽 수
    - perf 중앙값 두 줄
    - U45 시험 파일 수와 시험 수(새 시험이 실제로 돌았음)
    - 경로 커버리지(새 둘)
    - 기준선 단언 수 전/후, 바뀐 기대값과 이유
    - 규칙별 시험 표(BR451~BR454 → 시험 파일)
    - 경계 메시지 수, PATH_TARGETS 수, `BRIEFING_PURE_FILES` 수
    - CI 어림
  - `source-manifest.json`과 `traceability.json`을 쓴다. target은 있는 파일 경로 하나다.
  - 계약 요약 C50(`BriefingView.diff?`)·C59(자리 `reports.org-briefing`, `SlotProps.onSection`) 변경 줄은 단위 체크포인트 뒤 lead가 기록 커밋에서 단다.
  - 커밋은 단위 체크포인트 뒤 lead가 한다(`cicd-pipeline.md` 1절).

## 기준선 단언 수 (Step 1에서 `grep -o 'expect(' <파일> | wc -l`로 센다)

| 묶음 | 파일 |
|---|---|
| 보고 | `tests/u8-reports-analytics/web/{export.test.ts,reports.test.tsx,pages.test.ts,i18n.test.ts}` |
| 브리핑 서버 | `tests/u33-briefing-thread/server/*.test.ts`(서비스·캐시 형식), `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`, `tests/u34-briefing-privacy/server/*.test.ts`(가명 LRU) |
| 브리핑 화면 | `tests/u33-briefing-thread/web/*`(카드·문구 쌍), `tests/u36-briefing-controls/web/card.test.tsx`, `tests/u44-org-briefing/web/org-line.test.tsx` |
| 자리·묶음 | `tests/u39-screens-shell-dashboard/web/dashboard-layout.test.tsx`(SLOT_OWNERS), `tests/u43-space-status-glossary/server/check-bundle-u43.test.ts`, 그 밖에 `CHART_CHUNKS`를 단언하는 `check-bundle-*.test.ts` |
| e2e | U8·U13·U21·U25·U38·U41·U46 보고 화면 명세 |

표 밖에서 바뀌는 시험이 나오면 먼저 세고, 코드 요약 표에 더한다.

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | 기준선, NFR8.451, NFR9.451 |
| 2·3 | AC13.2.1, AC13.1.1 — BR453.3, BR454.1·454.2, NFR5.451 |
| 4·5·6 | AC13.2.1·13.2.2, AC13.1.1·13.1.3 — BR451.3, BR452.1, BR453.1~453.3, NFR1.455·1.456, NFR2.451·2.452·2.456, NFR11.451 |
| 7·8 | AC13.2.1·13.2.2 — BR453.4·453.6, NFR1.451, NFR2.455, NFR6.452·6.453 |
| 9·10 | AC13.1.1~13.1.3, AC13.2.1 — BR451.1·451.2·451.5, BR452.1, BR453.5, BR454.1, NFR1.452~1.454, NFR2.453·2.454, NFR3.451, NFR4.451, NFR6.451 |
| 11 | NFR8.452·8.453 |
| 12 | AC13.1.1~13.1.3, AC13.2.1 e2e — NFR1.453, NFR3.451, NFR6.451 |
| 13·14 | NFR8.451~8.454, NFR7.451, NFR9.451, NFR2.457~2.459, 추적 의무. NFR12.451은 Build and Test |

## Assumptions & Open Questions

- [assumption] 진입 변화는 +250~550B로 어림한다. 판정선 705,473B를 넘으면 PD-6 후속 뒤 멈추고 묻는다.
- [assumption] `briefing-report` 경로는 약 3.3KB, `briefing` 경로는 +650~1,050B(상단 16,395B)로 어림한다. `briefing`이 넘치면 `briefing-diff`로 뗀다.
- [assumption] 보고 영역 + 절 최악 높이는 1440px 약 1,200px 더함, 900px 약 1,900px 더함으로 어림한다. 7,200px를 넘으면 멈추고 묻는다.
- [assumption] 시험은 바깥 모델·AWS·네트워크를 부르지 않는다. 데이터는 데모 데이터와 시험 파일 안에서 지어낸 값(`page.route` 답, 200항목 캐시)뿐이다.
