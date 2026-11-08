# 코드 생성 계획 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `functional-design/{entities.md, rules.md BR131~BR133, functional-spec.md}`(Q1 A·Q2 A·Q3 A), `nfr-requirements/*.md`(NFR1.211~NFR11.212), `nfr-design/*.md`(문·가짜 셋 확장, 네 가지 측정, 새 청크 등록 순서, `secondaryText`, 폭 판정), `infrastructure-design/*.md`(CI 흐름·위험 항목), C39·C34, `inception/units-generation/unit-of-work.md`(U21, US10.1·US11.1·US12.1), team.md.
>
> 서버는 분석 종류 하나(C39), 화면은 보고 다섯째 탭(지연 청크)·좁은 화면 정리·콘솔 확인 확장이다. 샘플 데이터와 `demo/`는 건드리지 않는다. 방법은 test-after다.

## 계획

### 준비

- [x] **Step 1 — 기준선 측정(먼저).** 폭 900에서 **지금 있는 세 화면**(`/`, `/explore`, 플러그인 적용 현황 탭)의 문서 가로 넘침(`scrollWidth`/`clientWidth`)과 `[시연 시작]` 한 줄 여부를 재어 코드 요약에 적는다 — **폭은 `goto` 전에** 정한다(폭 판정이 마운트 때 한 번). `npm run build && node scripts/check-bundle.mjs`로 진입 기준값 확인(702,963B / 한도 709,610B). 단위 시작 커밋 sha 기록. 스토리: 공통
- [x] **Step 2 — 구조와 설정 뼈대.** `vitest.config.ts`: server include(`tests/u21-polish-spread/server/**/*.test.ts` + `web/**/*.test.ts`)·web include(`web/**/*.test.tsx`)·**`server/perf/**`는 `perf` 그룹**(server exclude + perf include). `PATH_TARGETS` 31 → 32(`src/server/u8-reports-analytics/plugin-spread.ts`를 [u21-polish-spread] 소유로; `calc/**` 소유자 불변). `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수(31→32)·시험 이름·주석 표 동기화. 스토리: 공통

### 층 1 — 확산 순수 함수 (BR131.1~131.2)

- [x] **Step 3 — plugin-spread.ts 구현.** 새 파일(`calc/**` 밖): `spreadRows(summary, orgNameOf)` — 프로젝트를 한 번 돌아 조직별 `judgeable`·`unknownCount`와 (조직,플러그인) `adopted`를 모으고, **두 분기**로 줄을 낸다 — (가) `adopted >= 1`인 쌍, (나) `judgeable === 0 && unknownCount > 0`인 조직은 C34 `plugins` 열 목록대로 한 줄씩(adopted 0·judgeable 0). 정렬 `orgName` → `plugin`. 조직 이름을 못 찾으면 기존 "조직 없음" 라벨. 총함수. 계약: `src/shared/contracts/reports.ts`에 `ANALYTICS_KINDS` + `plugin-spread`, `AnalyticsData`에 C39 모양 추가. 스토리: US10.1
- [x] **Step 4 — 층 1 시험.** `tests/u21-polish-spread/server/plugin-spread.test.ts`(이 파일을 **직접 가져와** 호출): 두 분기, 경계(프로젝트 0·조직 0·`plugins` 빈 목록·전원 unknown·조직 이름 없음·중복 이름·도장에서 온 이름), 정렬, 순수 접기 2,000×50(NFR1.212 한도 안). 95% 소유 확인. 스토리: US10.1

### 층 2 — 서버 배관·응답 (BR131.3, C39)

- [x] **Step 5 — 배관·라우트 구현.** `GovernanceDoor`에 `aidlcAdoption` 추가, `index.ts` 종류 분기에 `plugin-spread`(규칙 확산처럼 `decisions.view()` 건너뜀, 호출은 `listProjects()` **앞**, 스냅샷 재확인). `takesPeriod` 식(237행)은 **건드리지 않아** `from`·`to`가 있으면 400. **가짜 문 셋 확장**: `tests/u8-reports-analytics/fixtures/u8-setup.ts`의 `DoorOptions`에 요약 선택 필드 + 가짜 `governance.aidlcAdoption`(즉시 반환), `fixtures/synthetic.ts`의 `SyntheticWorld`에 결정적 요약 선택 필드, `scale.test.ts`의 `setupOf`가 그 값을 넘김 — 세 곳 모두 선택 필드라 기존 호출 불변. 스토리: US10.1
- [x] **Step 6 — 층 2 시험.** `tests/u21-polish-spread/server/spread-route.test.ts`: C39 응답(두 분기 줄·정렬), 400(`from`·`to`·`timeZone`)·404·409, 기존 분석 종류 응답 불변, 두 경로 값 일치(`/plugin-status?kind=aidlc`와), 해시 불변, **교차 순서 `aidlcBuilds` 1**(/plugins 먼저 / 확산 먼저 두 순서). 기존 `scale.test.ts`가 새 종류까지 통과함을 확인. 실행. 스토리: US10.1
- [x] **Step 7 — perf 시험.** `tests/u21-polish-spread/server/perf/spread.test.ts`(perf 그룹): 실제 U6 + `synth-governance.ts`로 2,000 프로젝트 × 플러그인 50개(조직 10개, 한 조직은 전원 unknown — U3가 조직 이름을 뽑음), 첫 확산 요청 **cold 1,000ms·warm 300ms·응답 4MB 이하**(U16과 같은 값, CI ×2). 로컬 3회 이상 측정값을 코드 요약에. 스토리: US10.1

### 층 3 — 확산 탭 (BR131.4, 지연 청크)

- [x] **Step 8 — 청크 등록 먼저, 그 뒤 탭 본문.** `vite.config.ts`에 `src/web/u8-reports-analytics/spread/` 경로 판정 함수 + 그룹 하나, `scripts/check-bundle.mjs`의 `CHART_CHUNKS`에 `{name:'plugin-spread', limit: 61_440}`(임시) — **같은 변경에 함께**(`namedChunk`는 이름 청크가 정확히 하나가 아니면 오류). `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`의 가짜 manifest에 진입 `dynamicImports`·이름 청크·파일 내용을 더하고 경로 줄 단언 1건 추가(기존 단언 수 유지). 그 뒤 탭 본문 `spread/`(줄 형식 `3/4 (75%)`·`— (분모 0)`·확인 불가, 빈 상태, 오류·다시 시도)와 `ReportsPage.tsx`의 `React.lazy` 경계(Suspense + 오류 경계 + 다시 시도, U16 방식). `paths.ts`·`messages.ts` ko·en. 분리 직후 `npm run build && node scripts/check-bundle.mjs` 중간 실측 → **한도를 실측값으로 조이고 근거를 코드 요약에**. 스토리: US10.1
- [x] **Step 9 — 층 3 시험.** `tests/u21-polish-spread/web/`: 탭 다섯·경로(새로 고침 유지), 줄 형식 네 경우·퍼센트 반올림, 빈 상태, 오류·다시 시도, 지연 경계 로딩/실패/재시도, 문구 ko·en. 기존 `tests/u8-reports-analytics/web/{reports.test.tsx,pages.test.ts,i18n.test.ts}`는 탭 다섯으로 값만(단언 수 유지). 실행. 스토리: US10.1

### 층 4 — 좁은 화면 (BR132.1~132.2)

- [x] **Step 10 — 폭 판정·사이드바.** `ShellLayout.tsx`의 `useState(true)`를 지연 초기화로 바꿔 `matchMedia('(min-width: 1600px)')`를 **한 번만** 읽는다(리스너 없음, `matchMedia`가 없거나 던지면 펼침). 스토리: US11.1
- [x] **Step 11 — 표시줄·표.** `[시연 시작]` 줄바꿈 금지·축소 금지(`src/web/u7-demo/u7.css`의 `.u7-top__control`). 마지막 읽기를 `[다시 읽기]` 항목의 **`secondaryText`**로 옮긴다(`description`은 효과 없음) — 같은 문구·같은 "읽은 적 없음" 대체값, **test id는 붙일 수 없으므로** 옮긴 시험은 열린 메뉴 안 글자로 확인. 표는 열 여섯 개 유지, 필요한 경우에만 표 컨테이너 안 가로 스크롤을 보장(Step 1 기준선에서 문서가 넘친 원인을 고친다). 스토리: US11.1
- [x] **Step 12 — 층 4 시험.** `tests/u21-polish-spread/web/`: 폭 판정 호출 1회·리스너 0회·`matchMedia` 없음, 설정 메뉴의 마지막 읽기(메뉴 열기 포함). 기존 `tests/u2-ingestion/web/top-bar.test.tsx`·`tests/u14-polish-fixes/web/settings-menu.test.tsx` 값·절차만 이동(단언 수 유지). 실행. 스토리: US11.1

### 층 5 — 끝-끝·콘솔

- [x] **Step 13 — 공용 감시기 이사 + e2e.** `watchProblems`를 `tests/e2e/helpers/`로 꺼내고 `polish.spec.ts`가 그것을 가져오게 한다(그 파일의 단언 불변). **`ensureNavigationOpen(page)`** 헬퍼를 같은 폴더에 두고, `shell-navigation` 링크를 쓰는 **여섯 파일**(`u14-polish-fixes`·`u9-traceability`·`u2-ingestion`·`u7-demo`·`u3-hierarchy-people`·`u19-explorer-master-detail`, u20이 같은 흐름이면 함께)이 링크 사용 **직전에** 부르게 한다(값·절차만, 단언 수 유지). `tests/e2e/u21-polish-spread/`: 확산 탭 흐름, **900px 네 화면**(문서 가로 넘침 0·표 안 스크롤·`[시연 시작]` 한 줄·사이드바 접힘 — `goto` 전에 폭 지정), 콘솔 오류 0건(바뀐 화면 전부, `test.use({channel:'chromium'})`), axe 라이트·다크. 스토리: US10.1·US11.1·US12.1
- [x] **Step 14 — 위험 항목 확인.** `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts`(카드 배치 `tops` 둘·가로 넘침 하나)와 `tests/e2e/u19-explorer-master-detail/explorer.spec.ts`의 900×900 시험을 **다시 돌려** 확인하고, 깨지면 값만 이동(단언 수 유지)하며 이유를 코드 요약에. 장면 8개·시연 선택자 통과 확인. 스토리: US11.1

### 마무리

- [x] **Step 15 — 전체 검증.** `npm run verify` 통과(커버리지 80% + 95% 32곳), `demo/`·`package.json`·`.github` diff 비어 있음 확인, 진입 묶음·새 청크 전후 실측 기록. 스토리: 공통
- [x] **Step 16 — 문서와 추적.** `code-summary.md`(Step 1 기준선 수치, 시험 이동 표 + **파일별 전후 단언 수**, 청크 한도 실측 근거, PATH_TARGETS 32 근거, perf 로컬 측정값 3회 이상, 남은 콘솔 **경고 목록**, `demo/`·`package.json` 무변경), `source-manifest.json`(`{"stage":"code-generation","unit":"u21-polish-spread","version":1,"writes":[{"path":"..."}]}` — 기록 경로는 넣지 않는다), `traceability.json`(`aidlc engine sensor-traceability --stage code-generation --unit u21-polish-spread --output-path <그 경로> --write-upstream` 뒤 전부 채움 — 대상은 실재 경로 1개씩). 스토리: 공통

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

- [assumption] 서버 층(1~2)과 화면 층(3~4)의 경계는 FD·NFR 설계 그대로다. 데이터베이스·배포 산출물 없음, 새 실행 의존 없음.
- [assumption] Step 1의 기준선에서 문서가 이미 넘치지 않으면 표 쪽은 확인만 하고 고치지 않는다(그 사실을 코드 요약에 적는다).
- [assumption] 콘솔 **경고**는 통과 기준이 아니다(Q3 A) — 남은 목록만 코드 요약에 적는다.
