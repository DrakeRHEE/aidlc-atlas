# 코드 생성 계획 — U20 추적 사슬 트리

> 입력: 이 단위의 `functional-design/{entities.md, rules.md BR123~BR124, functional-spec.md}`, `nfr-requirements/*.md`(NFR1.201~NFR11.202), `nfr-design/*.md`, `infrastructure-design/*.md`, C38, `inception/units-generation/unit-of-work.md`(U20, US7.1~US7.3), team.md.
>
> 서버는 파생 값 하나(순수 함수 + 배관), 화면은 `/trace` 마스터-디테일. `chain/**`과 샘플 데이터는 건드리지 않는다. 방법은 test-after다.

## 계획

### 준비

- [x] **Step 1 — 구조와 설정 뼈대.** `vitest.config.ts`: `server`·`web` include에 `tests/u20-trace-chain/{server,web}` 패턴, `PATH_TARGETS`에 `src/server/u9-traceability/trace-state.ts` [u20-trace-chain](27 → 28). `tests/u10-visual-kit/server/vitest-config.test.ts` `toHaveLength` 28 동기화(값만). 단위 시작 커밋 sha를 코드 요약에 적어 둠(chain/ 무변경 확인 기준). 스토리: 공통
- [x] **Step 2 — 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts` 통과 확인, 단위 명령 기록. 스토리: 공통

### 층 1 — 판정 순수 함수 (BR123.1)

- [x] **Step 3 — trace-state.ts 구현.** `isCodeGenTraceabilityPath(relativePath)`(unit 인자 없음 — `construction/<한 마디>/code-generation/traceability.json` 꼴 판정)와 `decideTraceState({completed, hasTrace, hasCodeGenTraceability})`(none → not-yet → traced 순서, 던지지 않음). 스토리: US7.3
- [x] **Step 4 — 층 1 시험.** `tests/u20-trace-chain/server/trace-state.test.ts`: 판정표 전 조합, 적대 경로(접두 유사·`../`·대소문자·빈 마디·깊이 다른 경로·역슬래시·절대 경로·끝 슬래시·빈 문자열 → 전부 false), 경계(잘림·실패 결과 상태). 95% 소유 확인. 스토리: US7.3

### 층 2 — 서버 배관·응답 (BR123.2, NFR6.204)

- [x] **Step 5 — index.ts·routes.ts·계약 구현.** `shared/contracts/trace.ts`에 `TraceState` enum + 선택 필드(상수 불변). `index.ts`: 읽기 시점에 불리언 계산(`files` 소비 직전), 보관 지점 둘(`IntentTraceSummary`에 필드 — `EMPTY_SUMMARY` false, `CachedChain`에 필드), `cached()`·`readChain()`·`view()` 반환형에 동반. `routes.ts`: C15·C17에 traceState 항상 채움 — completed는 응답 시점 스냅샷 값(목록은 기존 `toStatusGroup`, 상세는 스냅샷 인텐트 상태 조회). 스토리: US7.3
- [x] **Step 6 — 층 2 시험.** `tests/u20-trace-chain/server/index-paths.test.ts`(네 경로 값 일치 + 재사용 적중·완료 전환), `routes.test.ts` 보강 + 기존 `tests/u9-traceability/server/routes.test.ts` 정확 일치 단언 2곳을 "필수 전부·순서 + traceState 허용"으로 값만 이동(FD 4절), `readIntentTrace` 수준 상한 fixture 1개(201번째 코드 생성 파일 → not-yet). 실행. 스토리: US7.3

### 층 3 — /trace 마스터-디테일 (BR124)

- [x] **Step 7 — TraceListPage 구현.** 줄 토글(첫 칸, `aria-expanded`·`aria-controls`, Enter·Space), 줄 클릭=토글(이동은 인텐트 링크 + 펼침 영역 "전체 상세 보기" 링크), 표 아래 라벨 영역: TraceGauge 3개 + TraceTree(그 intentKey C15 1회·재펼침도 1회, C16 지연 노드) + 실패 시 영역 안 오류·다시 시도. 표면별 not-yet 표시(목록 비율 열 문구·끊김 열 비움). 문구 ko·en. 스토리: US7.1·US7.2·US7.3
- [x] **Step 8 — TraceTab·TraceSummaryLine not-yet 분기.** 표면별 표대로: 게이지 자리 문구, 끊김 배지 제거, summaryText 변형(링크 유지). 다른 상태 불변. 스토리: US7.3
- [x] **Step 9 — 층 3 시험.** `tests/u20-trace-chain/web/`: 토글·펼침(게이지·트리·링크·키보드), 표면별 not-yet(목록 열·탭·요약 줄), fetch 정확 1회·재펼침 1회, 실패 격리, storage 0. 기존 `trace-list` AC1.4.2 단언을 링크 이동으로(값만), `trace-tab`·`summary-line` 시험 값 이동(단언 수 유지). 실행. 스토리: US7.1~US7.3

### 층 4 — 끝-끝

- [x] **Step 10 — e2e.** `tests/e2e/u20-trace-chain/trace.spec.ts`: 줄 펼침 흐름(펼침·교체·재선택 접힘), 키보드, 링크 이동, 샘플 not-yet 줄(`261020-refund-automation` — 문구·끊김 숨김), 완료 인텐트 끊김 n 유지, axe 라이트·다크 × {접힘, traced 펼침, not-yet 펼침}. 기존 u9 e2e 이동(값만). 샘플 줄 기대값 갱신(FD 4절 — 이유는 코드 요약). 스토리: US7.1~US7.3

### 마무리

- [x] **Step 11 — 전체 검증.** 문구 키 추가 직후 `npm run build && node scripts/check-bundle.mjs` 중간 실측. `npm run verify` 통과(커버리지 80% + 95% 28곳), `trace-scale` 전후 `prebuildMs` 기록, 진입 순증가(목표 +1,000B 이하) 기록. 스토리: 공통
- [x] **Step 12 — 문서와 추적.** `code-summary.md`(이동 표+단언 수, chain/ 무변경 diff·porcelain 확인, prebuildMs 전후, 순증가, PATH_TARGETS 근거), `source-manifest.json`, `traceability.json`(`aidlc engine sensor-traceability --stage code-generation --unit u20-trace-chain --output-path <그 경로> --write-upstream` 뒤 전부 채움 — 대상은 실재 경로 1개씩). 스토리: 공통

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
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(이전 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8을 시험과 함께 끝냈고, 직전 인텐트에서도 같은 방식으로 U9~U14를 끝냈다(지금 시험 파일 257개, 끝-끝 명세 14개). 이번에도 이 방식을 바꾸자는 요청은 없었다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(`vitest.config.ts`의 경로별 95%, 지금 22곳)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다. (이번 Q2)\n- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니며, 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (이번 Q2)\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명에 \"심각·중대 0건\"처럼 더 느슨한 기준이 적혀 있어도 그것은 최소 조건으로 읽고, 이 기준을 그대로 지킨다. (Q3, 이번 Q1)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)\n- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용(숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구)은 새 위치의 시험으로 옮겨 계속 확인한다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (이번 Q3)\n- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. (이번 Q5)\n- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10)."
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
  "input_sha256": "sha256:2f5d5061762021424beb9ff5c4cffb0fa9cd73961287d1757378ff6de93987a8",
  "contract_sha256": "sha256:43c2635620c9b062e0a4b1a1482ddad4061c9cfdf78a136c59723786bcb10a7a"
}
```

## Assumptions & Open Questions

- [assumption] 화면 전용 층(3~4)과 서버 층(1~2)의 경계는 FD·NFR 설계 그대로다. 데이터베이스·배포 산출물 없음.
