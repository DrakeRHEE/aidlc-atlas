# 코드 생성 계획 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단위의 `functional-design/{entities.md, rules.md BR129~BR130, functional-spec.md}`(Q1 A·Q2 A), `nfr-requirements/*.md`(NFR1.171~NFR11.172), `nfr-design/*.md`(귀속 보관 자리·`GanttRow.attribution?`·`buildGanttRows` 네 번째 인자·`!entry` 분기·묶음 머리 두 열·플러그인 색 함께 고칠 목록), `infrastructure-design/*.md`, C35·C30, `inception/units-generation/unit-of-work.md`(U17, US6.1~US6.2·US8.1·US13.1), team.md.
>
> 서버는 스냅샷 파생 귀속(선택 필드 둘), 화면은 페이즈 묶음·한 줄 행·플러그인 배지다. 샘플 데이터와 `demo/`는 건드리지 않는다. 방법은 test-after다.

## 계획

### 준비

- [x] **Step 1 — 구조와 설정 뼈대.** `vitest.config.ts`: server 프로젝트 include에 `tests/u17-gantt-plugin-stages/server/**/*.test.ts`와 `web/**/*.test.ts`(순수 함수 시험이 잡히도록 — 인프라 검토 m1), web 프로젝트에 `web/**/*.test.tsx`. `PATH_TARGETS` 29 → 31: `src/server/u4-decisions-time/timeline/plugin-attribution.ts`·`src/web/u4-decisions-time/timeline/gantt-groups.ts`를 [u17-gantt-plugin-stages] 소유로 추가(`gantt-rows.ts` 소유자는 `[u11-intent-detail]` 그대로). `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수 단언·시험 이름·주석 줄 동기화(m2). 단위 시작 커밋 sha 기록. 스토리: 공통
- [x] **Step 2 — 실행기 확인 + 기준 실측.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts` 통과 확인. `npm run build && node scripts/check-bundle.mjs`로 진입 기준값 확인(701,877B, 한도 709,610B). 단위 명령 기록. 스토리: 공통

### 층 1 — 귀속 순수 함수 (BR129.1~129.4)

- [x] **Step 3 — plugin-attribution.ts 구현.** 새 파일: 슬러그 → 노드 `Map` 1회 구성(같은 슬러그는 **첫 노드 승**), 실행·체크리스트 귀속(FR6.3 네 경우), `meta.pluginStages`는 **체크리스트·실행 슬러그와 일치하는 노드만**(NFR1.177). 총함수(던지지 않음). 계약: `src/shared/contracts/decisions.ts`에 `PluginAttribution` + `StageRun.pluginAttribution?` + `StagesMetaExtra.pluginStages?`(선택 필드, `DECISIONS_REQUIRED_FIELDS` 불변). 스토리: US6.1·US6.2
- [x] **Step 4 — 층 1 시험.** `tests/u17-gantt-plugin-stages/server/plugin-attribution.test.ts`(이 파일을 **직접 가져와** 호출 — NFR 검토 R-7): 네 경우 전부, 경계(노드 없음·필드 없음·빈 목록·중복 슬러그·빈 슬러그·빈 phase·`enabled` 생략), `pluginStages` 한정, 맵 1회·조회 횟수(노드 2,000개). 95% 소유 확인. 스토리: US6.1·US6.2

### 층 2 — 서버 배관·응답 (BR129, C35)

- [x] **Step 5 — 배관 구현.** `index.ts` `intentsOf()`가 그 워크스페이스의 `.claude` 하니스(`harnessDir === CLAUDE_HARNESS_DIR`)에서 `pluginStageNodes`를 꺼내 `TimelineIntent.pluginNodes`로 싣는다. `buildTimeline`이 귀속을 1회 계산해 `Timeline.pluginStages`(자기 필드 — `TimelineMeta` 아님, NFR 검토 R-4)와 각 `StageRun.pluginAttribution`에 담는다. `routes.ts`의 `/stages`가 그 자리에서 `meta.pluginStages`를 붙인다(`/events`·`/outputs` 불변). 스토리: US6.1·US6.2
- [x] **Step 6 — 층 2 시험.** `tests/u17-gantt-plugin-stages/server/stages-route.test.ts`: C35 응답(귀속 있는 실행·계획된 슬러그), `DECISIONS_REQUIRED_FIELDS` 불변, `/events` meta 불변, 캐시 재사용(`IndexSlot.builds` 1), 그래프 읽기 실패(귀속 0·읽기 문제 수 불변), 해시 불변(요청 전후 샘플 `stage-graph.json`·`harness.json` SHA-256). 실행. 스토리: US6.1·US6.2

### 층 3 — 묶기 순수 함수 (BR130.1~130.2)

- [x] **Step 7 — gantt-groups.ts 구현.** 새 파일: 다섯 페이즈 고정 순서 + 끝 "기타" 하나, 비교는 `trim().toLowerCase()`, 행의 묶음 페이즈는 `row.attribution?.phase ?? row.phase`. 묶음마다 key·label·meaning·rowIds·stageCount(`stage`·`head` 행만)·elapsedHours(그 행들의 막대 합 — 단위 행 제외). 빈 묶음 미생성. 총함수. 스토리: US8.1
- [x] **Step 8 — 층 3 시험.** `tests/u17-gantt-plugin-stages/web/gantt-groups.test.ts`(직접 가져와 호출, DOM 없으므로 `.test.ts`): 묶음 순서·대소문자·`null`·낯선 값 여러 개(묶음 6개 이하)·빈 묶음 생략, 단계 수·경과 합 불변식(합이 전체와 일치, 단위 행 이중 합산 없음). 95% 소유 확인. 스토리: US8.1

### 층 4 — 간트 모델·화면 (BR130.3~130.6)

- [x] **Step 9 — gantt-rows.ts 확장.** `GanttRow`에 선택 필드 `attribution?` 추가, `GanttModel`에 `groups` 추가, `buildGanttRows(runs, checklist, now, pluginStages = [])`(기본값으로 기존 세 인자 호출 보존), `!entry` 자리에서 **귀속 있는 체크리스트 전용 단계만** `bars: []`·`status` 그 행 값·`kind: 'stage'` 행으로 되살림. `axisOf`·나머지 필드 불변. 스토리: US6.2·US8.1
- [x] **Step 10 — 화면 구현.** `GanttTimeline.tsx`: 묶음 머리(버튼·`aria-expanded`·`aria-controls`·Enter·Space, `<라벨> (n)` / 접으면 `· 경과 x h`)를 **왼쪽 머리 열과 오른쪽 목록 양쪽에 같은 높이 줄**로 넣어 정렬 유지(`rows`에는 넣지 않으므로 `barMover` 불변), 보이는 행 필터에 묶음 접힘 조건 추가(접힌 행 막대는 `placed`에서 빠짐), `[모두 접기]`/`[모두 펼치기]`, 행마다 있던 페이즈 칩·이름 제거(한 줄 행), 귀속 행에 ⬢·테두리·배지·`(지금 꺼짐)`. 묶음 접힘 상태는 단계 머리 `expanded`와 독립. 스토리: US6.1·US6.2·US8.1
- [x] **Step 11 — 플러그인 색·배지 부품.** `src/web/app-shell/visual/`: `colors.ts`에 `'plugin.stage'` 의미 + `ColorRange` `'plugin'` + `row('plugin.stage','plugin','colorChartsPaletteCategorical10','colorTextBodyDefault','⬢')`, `semantic-colors.css` 라이트·다크 두 블록, `messages.ts` ko·en 이름, 배지 부품 1개. `tests/u10-visual-kit/server/semantic-colors.test.ts`: 개수 `toBe(27)` → `toBe(28)`(값만) + 토큰 구별 단언 1건 추가(인프라 검토 m3). 스토리: US6.1
- [x] **Step 12 — 층 4 시험.** `tests/u17-gantt-plugin-stages/web/`: 묶음 머리 접기(ARIA·키보드·축 불변·두 열 정렬), `[모두 접기]`, 한 줄 행(페이즈 칩 없음), ⬢·배지·`(지금 꺼짐)`, 막대 없는 계획된 행(키보드 순서에서 빠짐), 문구 ko·en. 기존 시험 이동은 FD 4절 표대로(`gantt.test.tsx` 34·`gantt-rows.test.ts` 22·`gantt-perf.test.ts` 4 — 값·선택자만, **파일별 전후 단언 수 표 필수**). `gantt-perf.test.ts`에 계획된 행 200개 케이스 추가(같은 한도) + 로컬 3회 이상 측정 기록. 실행. 스토리: US6.1~US8.1

### 층 5 — 끝-끝

- [x] **Step 13 — e2e.** `tests/e2e/u17-gantt-plugin-stages/gantt.spec.ts`: 샘플 studio `261103-prd-pilot`의 돈 플러그인 단계(배지·AC13.1.3)와 계획된 단계(막대 없는 행), 묶음 머리 한 번씩·접기·펼치기·키보드, 한 줄 행, axe 라이트·다크 × {모두 펼침, 한 묶음 접힘, 모두 접힘}. 기존 `tests/e2e/u11-intent-detail/detail-tabs.spec.ts`(39) 값 이동, `decisions.spec.ts`(44)·`demo.spec.ts`(37)는 불변 확인. 장면 7·`u4-timeline` 유지. 스토리: US6.1~US8.1·US13.1

### 마무리

- [x] **Step 14 — 전체 검증.** 문구 키·배지 추가 직후 `npm run build && node scripts/check-bundle.mjs` 중간 실측. `npm run verify` 통과(커버리지 80% + 95% 31곳), `demo/`·`package.json` diff 비어 있음 확인. 스토리: 공통
- [x] **Step 15 — 문서와 추적.** `code-summary.md`(시험 이동 표 + 파일별 전후 단언 수, 색 토큰 함께 고친 목록, PATH_TARGETS 31 근거, gantt-perf 로컬 측정값, 진입 묶음 전후, FD BR129.2 → NFR1.177 범위 정정 메모, demo/·package.json 무변경), `source-manifest.json`(`{"stage":"code-generation","unit":"u17-gantt-plugin-stages","version":1,"writes":[{"path":"..."}]}`), `traceability.json`(`aidlc engine sensor-traceability --stage code-generation --unit u17-gantt-plugin-stages --output-path <그 경로> --write-upstream` 뒤 전부 채움 — 대상은 실재 경로 1개씩). 스토리: 공통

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
- [assumption] `gantt-perf.test.ts`는 지금 자리(`server` 프로젝트)에 둔다. CI에서 한 번이라도 한도를 넘으면 한도를 올리지 않고 `perf` 그룹으로 옮긴다(인프라 설계 CI 흐름).
