# 코드 생성 계획 — U16 플러그인 카탈로그·적용 현황

> 입력: 이 단위의 `functional-design/{entities.md, rules.md BR125~BR128, functional-spec.md}`(Q1 A·Q2 A), `nfr-requirements/*.md`(NFR1.161~NFR11.162), `nfr-design/*.md`(지연 메모 필드 M-1, adoption/judge.ts M-2, plugins-tabs 청크), `infrastructure-design/*.md`, C32·C33·C34, `inception/units-generation/unit-of-work.md`(U16, US4.1~US5.4·US9.1·US13.1), team.md.
>
> 서버는 판정 순수 함수 + 응답 둘(C32 새 경로, C33 확장) + C34 게이트, 화면은 /plugins 탭 넷(지연 청크)·설정 양식·프로젝트 칸. 샘플 데이터는 건드리지 않는다(U15가 7상태 완비). 방법은 test-after다.

## 계획

### 준비

- [x] **Step 1 — 구조와 설정 뼈대.** `vitest.config.ts`: server 프로젝트 include에 `tests/u16-plugin-adoption/server/**/*.test.ts`·`web/**/*.test.ts`, web 프로젝트에 `web/**/*.test.tsx`, 시간 한도 시험용 `tests/u16-plugin-adoption/server/perf/**`는 `perf` 그룹 include + server exclude(U15 선례). `PATH_TARGETS`에 `src/server/u6-governance/adoption/judge.ts` [u16-plugin-adoption](28 → 29 — `rules/**` 글롭 밖이라 u6 단독 집계 불변). `tests/u10-visual-kit/server/vitest-config.test.ts` `toHaveLength` 29 동기화(값만). `eslint.config.js` 시계 읽기 금지 블록 `files`에 `src/server/u6-governance/adoption/**/*.ts` 추가(인프라 검토 M1). 단위 시작 커밋 sha 기록(demo/ 무변경 확인 기준). 스토리: 공통
- [x] **Step 2 — 실행기 확인 + 예비 측정.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts` 통과 확인. `tests/u6-governance/fixtures/synth-governance.ts`에 선택 파라미터(`pluginFolders`·`pluginsPerFolder`·도장/pluginSelection 분포 — 기본 없음, 기존 호출 불변) 추가 후 **2,000×50(entries 50) 케이스를 예비 측정**: cold 1,000ms·warm 300ms가 실측으로 닿는지 확인, 어긋나면 멈추고 요청자와 NFR1.162 재협의(CI 흐름 0a). 스토리: 공통

### 층 1 — 판정 순수 함수 (BR126.1~126.4)

- [x] **Step 3 — adoption/judge.ts 구현.** FR5.3 6줄 첫 일치 표(state: unknown/not-applied/칸 없음/enabled/composed-disabled, `record-unreadable` 신설), 버전 축(Q1 A — 같은 이름 2항목 이상이면 unknown, Q2 A — source-changed 없음), 유형(FR5.4 순서), 근거 키, records-disagree 양방향 1회/프로젝트×플러그인, 이름은 정확 일치. 전 입력에서 던지지 않는 총함수. 스토리: US5.1~US5.3
- [x] **Step 4 — 층 1 시험.** `tests/u16-plugin-adoption/server/judge.test.ts`: 판정표 전 조합(6줄 × 버전 축 × 유형), pluginSelection 4상태, 경계(카탈로그 항목 0/1/2, `pluginFolders` 필드 없음, 빈 plugins 배열=전부 꺼짐, 도장 읽기 실패=하니스 전체 unknown), 95% 소유 확인. `lint-boundaries.test.ts`에 adoption/ 시계 금지 적용 케이스 1개. 스토리: US5.1~US5.3

### 층 2 — 서버 배관·응답 (BR125, BR127)

- [x] **Step 5 — 카탈로그·슬롯·응답 구현.** `/aidlc-plugins`(C32: AidlcPluginView — 같은 이름 둘 다, 응답 층 자르기 C30 상한, readIssues 50 상한, 빈 상태). `index.ts`: 슬롯 **지연 메모 필드**(첫 aidlc 요청 때 계산, 키별 Promise 공유, 문자열 값 인턴 + 상태는 정수 코드, 슬롯 버림 공유 — NFR 설계 M-1). `/plugin-status?kind=aidlc`(+`/cell`): catalogId(`aidlc-`+12hex), C33 선택 필드, 400/404, **쿼리 없음 바이트 동일**. `Governance.aidlcAdoption`(C34, 같은 슬롯·409 재시도). `shared/contracts/plugins.ts`: `composed-disabled`(index 5)·`STATE_CODES`+`c`·`record-unreadable`(`ru`) — 소비처 5곳 값 추가(FD 4절 목록, 단언 유지). 스토리: US4.1·US5.1~US5.4·US9.1
- [x] **Step 6 — 층 2 시험.** server: C32 응답·빈 상태·읽기 문제, **쿼리 없음 바이트 동일 캡처 회귀**, kind=aidlc 페이지·셀, 400/404, 세 경로 값 일치(`adoption-agreement.test.ts`), org-comparison 불변, 해시 불변(요청 전후 SHA-256), 라우트는 실제 등록물로 GET만 단언, 동시 첫 요청 Promise 공유. perf(`server/perf/`, perf 그룹 홀로): 200 fixture cold/warm/bytes(NFR1.161), 2,000×50(NFR1.162), 200열 완료(NFR1.164). memory: `governance.memory.test.ts`에 2,000×50 케이스(`heapUsed+arrayBuffers` ≤ 10MB). 실행. 스토리: US4.1·US5.1~US5.4·US9.1

### 층 3 — 화면 (BR128)

- [x] **Step 7 — plugins-tabs 지연 청크 + 탭 넷.** vite 그룹(`src/web/u6-governance/plugins-tabs/` 판별) + `CHART_CHUNKS` `governance-plugins` **임시 한도 등록을 먼저**, 그 뒤 본문 분리(인프라 검토 m4). `PluginsPage` 탭 틀(aidlc 기본·status·internal·versions, 옛 URL 매핑 catalog→internal·status→status) + `React.lazy` 본문(U19 Boundary 방식): aidlc 카드(같은 이름 둘 다, 읽기 문제 상자, 빈 상태 2종), status 새 두 축 표(`u6-status-table` 유지 — 기호+글자 배지·버전·유형 덧붙임·빈 상태), internal(옛 양식 + 옛 표 `u6-internal-status-table` 내용째), versions 불변. 공유 모듈(format·messages·api·StatusCell·AdoptionBadge·GovernanceSlots)은 진입에 남김. 중간 실측(진입 여유 4,750B — 줄거나 중립, 청크 한도 실측 확정). 스토리: US4.1~US4.3·US5.1~US5.4
- [x] **Step 8 — 설정 양식 + 프로젝트 칸.** 설정 종류 메뉴 "플러그인 폴더" + 경로 오류 3문구 + 저장 로딩 + Esc 복귀(BR128.2). `GovernanceSlots` `ProjectPlugins`를 kind=aidlc로 전환 + FR9 문구('적용 n개 · …'·버전 다름·'꺼짐 n개'·'확인 불가'; 저작 버전 모름은 이름·버전만). 문구 ko·en(기존 사내 도구 키 불변). 스토리: US4.1·US9.1
- [x] **Step 9 — 층 3 시험.** `tests/u16-plugin-adoption/web/`: 탭 넷·URL 매핑, 카드, 표 두 축·유형·빈 상태·배지 글자, 셀 자세히 근거 툴팁, 설정 양식 오류·포커스, FR9 칸 문구. 기존 시험 이동은 FD 4절 표대로(카탈로그 양식→internal 탭 id만, 옛 표 단언→`u6-internal-status-table` 내용째, slots.test 문구 전환 — **파일별 전후 단언 수 표 필수**, 단언 수 유지). 실행. 스토리: US4.1~US5.4·US9.1

### 층 4 — 끝-끝

- [x] **Step 10 — e2e.** `tests/e2e/u16-plugin-adoption/`: 샘플 7상태 한 번씩(AC13.1.1 — 샘플 무변경), 플러그인 폴더 자동 등록(AC13.1.2), 장면 7(`u6-status-table`=새 표), 사내 도구 탭 보존(옛 값 전부), 설치·합성 버튼 부재, axe 라이트·다크 × 탭 4 + 설정 오류 상태(등급 무관 0건). 기존 u6 e2e 이동(값만). 스토리: US13.1·US4.3·US5.4

### 마무리

- [x] **Step 11 — 전체 검증.** `npm run verify` 통과(커버리지 80% + 95% 29곳), demo/ diff 비어 있음 확인, 번들 전후(진입·청크) 실측 기록. 스토리: 공통
- [x] **Step 12 — 문서와 추적.** `code-summary.md`(시험 이동 표 + 파일별 전후 단언 수, 캡처 회귀 위치, 청크 한도 실측 근거, PATH_TARGETS 29 근거, 예비 측정 수치, demo/ 무변경 확인), `source-manifest.json`, `traceability.json`(`aidlc engine sensor-traceability --stage code-generation --unit u16-plugin-adoption --output-path <그 경로> --write-upstream` 뒤 전부 채움 — 대상은 실재 경로 1개씩). 스토리: 공통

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

- [assumption] 화면 전용 층(3~4)과 서버 층(1~2)의 경계는 FD·NFR 설계 그대로다. 데이터베이스·배포 산출물 없음, 새 의존 없음.
- [assumption] 예비 측정(Step 2)이 한도에 닿지 않으면 그 수치를 기록만 하고 계속한다. 닿으면 멈추고 요청자와 재협의한다(NFR1.162의 재협의 경로).
