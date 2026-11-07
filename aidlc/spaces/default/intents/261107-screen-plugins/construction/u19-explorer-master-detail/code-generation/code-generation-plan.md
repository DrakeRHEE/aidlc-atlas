# 코드 생성 계획 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `functional-design/{rules.md BR119~BR122, functional-spec.md, frontend-components.md}`, `nfr-requirements/*.md`(NFR1.191~NFR11.192), `nfr-design/*.md`, `infrastructure-design/*.md`, C36, `inception/units-generation/unit-of-work.md`(U19, US1.1~US1.4·US14.1), team.md.
>
> 이 단위는 화면·앱 틀만 바꾼다(서버 변경 없음 — 커밋 전 `git status --porcelain`에 `src/server/` 없음 확인). 방법은 test-after다. 각 층을 먼저 만들고, 같은 단위 안에서 그 층의 시험을 쓰고 돌린다.

## 계획

### 준비

- [x] **Step 1 — 구조와 설정 뼈대.**
  - `vitest.config.ts`: `web` include에 `tests/u19-explorer-master-detail/web/**/*.test.tsx`, `server` include에 `tests/u19-explorer-master-detail/server/**/*.test.ts`, `PATH_TARGETS`에 `src/web/u1-walking-skeleton/explorer-panel-state.ts` [u19-explorer-master-detail](25 → 26; `src/web/app-shell/split-panel-owner.ts`가 U19 단독 95%를 채우면 27 — Step 12 실측으로 확정)
  - `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값(값만, 이유는 코드 요약)
  - `vite.config.ts`: `codeSplitting.groups`에 `explorer-panel` 그룹
  - `scripts/check-bundle.mjs`: `CHART_CHUNKS`에 `explorer-panel` + 한도(제안 30,720B gzip, 실측으로 확정)
  - check-bundle 시험 영향(인프라 설계 참조): `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` 재료에 explorer-panel 청크 추가(단언 수 유지), `tests/u10-visual-kit/server/check-bundle-entry.test.ts`·`tests/u8-reports-analytics/server/check-bundle.test.ts` 영향 확인
  - 스토리: 공통
- [x] **Step 2 — 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts` 통과 확인, 단위 명령을 `unit-test-instructions.md`에 기록. 스토리: 공통

### 층 1 — 앱 틀 분할 패널 계약 (C36, BR121)

- [x] **Step 3 — 앱 틀 확장 구현.**
  - 새 순수 파일 `src/web/app-shell/split-panel-owner.ts`: owner 인자 판정(비문자열·미등록 id → 첫 등록), 가용성 인계·닫기 의미(BR121.1·121.5)
  - `registry.ts`: `SplitPanelRegistration`에 `id?`·`useAvailable?`·`switchLabel?`
  - `shell-context.tsx`: `activeOwner`(useSplitPanel 노출), `open(owner?)`
  - `ShellLayout.tsx`: activeOwner의 등록 그리기, 전환 버튼(다른 쪽 가용 시, 가려진 쪽 switchLabel), aria-live polite 1줄(BR121.3), 활성 주인 비가용 시 인계·닫기(BR121.5). 등록 하나뿐인 화면은 동작 불변(불변식)
  - 스토리: US1.4
- [x] **Step 4 — 층 1 시험 + 중간 실측.**
  - `tests/u19-explorer-master-detail/web/split-panel-owner.test.ts(x)`: 순수 함수 입력 조합, 전환 버튼 조건, open 인자 보호(클릭 이벤트), aria-live 1회, 단일 등록 불변
  - `tests/u7-demo/web/shell-panel.test.tsx` 이동(FD 7절 — `() => open(…)`, 다중 등록, 단언 수 유지)
  - `npm run build && node scripts/check-bundle.mjs` 중간 실측(여유 977B 확인)
  - 스토리: US1.4

### 층 2 — 탐색 마스터-디테일 (BR119·BR120)

- [x] **Step 5 — 공유 저장 구현.** `src/web/u1-walking-skeleton/explorer-panel-state.ts`: 검증된 선택 + 패널 데이터 조각, `useSyncExternalStore`, ExplorerPage 언마운트·범위 변경 시 비움/교체. 스토리: US1.1
- [x] **Step 6 — ExplorerPage 재배치.** 트리를 본문 좌측 페인(기본 280px, 크기 조절)으로, 사이드바는 공용 메뉴, 선택 없음 안내·없는 키 한 줄, 분할 패널 등록(`u1-explorer`, useAvailable=검증된 선택, switchLabel), 사용자 선택 시 `open('u1-explorer')` 직접 호출, 주소 복원·이력 규칙(activeOwner가 u7-demo면 가로채지 않음), F6 왕복(BR120.2). 스토리: US1.1~US1.3
- [x] **Step 7 — 패널 부품 구현.** `ExplorerPanelBoundary.tsx`(Suspense+오류 경계+다시 시도, 등록 대상), `ExplorerDetailPanel.tsx`(React.lazy 고정 import, FD 2절 수준별 표, 패널 전용 질의 훅 — reportError 미호출·오류 상태 반환, `u1/api.ts` `IntentQuery`에 선택 필드 `status`, `페이지 1`의 `meta.page.total`만 사용), 문구 `u1.panel.*`·`u7.panel.switchToGuide` ko·en. 스토리: US1.1·US1.2
- [x] **Step 8 — 층 2 시험.** `tests/u19-explorer-master-detail/web/`: 공유 저장·useAvailable(없는 키=선택 없음·화면 밖 false), 열기·이력 규칙(같은 대상 재선택 재열림, ✕ 비이력, 뒤로 가기 복원), 수준별 값(FD 2절 출처), 실패 격리(질의·자리·청크 실패 — 패널 안만, 트리·목록 유지), storage `setItem` 증가 0, fetch 카운트(`status=in-flight` URL: 범위 변경 1회·재선택 0회·dataVersion 재실행), F6(jsdom keydown). 스토리: US1.1~US1.4

### 층 3 — 시연 가이드·역할 제거 (BR121.5·BR122)

- [x] **Step 9 — 가이드·역할 구현.** `guide-state.tsx`: `running` 분리(useAvailable=running), `open('u7-demo')`를 start와 move에, isOpen 소비처 교체(TopBarControls aria-pressed→running, 포커스 효과→running+activeOwner), `useRole`·`ROLE_HOMES`·`GuideState.role/setRole` 제거. `TopBarControls.tsx`에서 RoleSelect 제거. `RoleSelect.tsx`·`role.ts` 삭제, `shared/contracts/demo.ts`의 `RoleId`·`ROLE_IDS` 삭제, `u7.role.*` 문구 ko·en 삭제. 스토리: US14.1·US1.4
- [x] **Step 10 — 층 3 시험.** running/✕ 규칙(✕가 시연을 끝내지 않음), BR121.5 인계(화면 이탈·끝내기), AC14.1.2(심은 `atlas.role` 무영향), `tests/u19-explorer-master-detail/server/static-check.test.ts`(`src/` 아래 `'atlas.role'`·`ROLE_STORAGE_KEY` 부재), 기존 `tests/u7-demo/web/role.test.tsx`·`helpers.ts`·`tests/e2e/u7-demo/demo.spec.ts` 역할 시험 이동(상자 없음 + 장면 진행, 단언 수 유지). 스토리: US14.1

### 층 4 — 끝-끝 (AC 전부, NFR1.191·NFR3.191)

- [x] **Step 11 — 끝-끝 시험.** `tests/e2e/u19-explorer-master-detail/explorer.spec.ts` 등(샘플 모드):
  - AC1.1.1~AC1.1.6(1600×1000 오른쪽/900×900 아래, 수준별 값, 선택 없음, 전체 상세 링크), AC1.2.1~AC1.2.3(주소·뒤로 가기·없는 키), F6 왕복(AC1.3.2)
  - 패널 1초: 첫 로드(청크 포함)와 데운 상태 **별도 두 시험**, `PANEL_MS = 1_000 * FACTOR`·`Date.now()` 경과 단언(필요 시 3회 중앙값)
  - 가이드 공존(AC1.4.1~AC1.4.2): 시연 중 고르기 → 상세 앞 + `[시연 가이드로]`, 8장면 전부 진행, 역할 상자 없음
  - axe 라이트·다크 × (선택 없음·선택됨·전환 버튼 보임) 0건, 기존 u1 e2e 이동(FD 7절)
  - 스토리: US1.1~US1.4·US14.1

### 마무리

- [x] **Step 12 — 전체 검증.** `npm run verify` 통과(커버리지 80% + 경로별 95%), U19 단독 커버리지로 `explorer-panel-state.ts` 95%·`split-panel-owner.ts` 소유 여부 실측(PATH_TARGETS 최종 26/27 확정 + `vitest-config.test.ts` 동기화), 진입 묶음 최종 실측(순증가 기록)과 `explorer-panel` 청크 한도 확인, 산출 CSS·청크 구조 확인. 스토리: 공통
- [x] **Step 13 — 문서와 추적.** `code-summary.md`(이동 표 + 파일별 전후 단언 수, 순증가·청크 크기, `git status --porcelain` 서버 0건, PATH_TARGETS 개수 근거, 삭제 목록), `source-manifest.json`, `traceability.json`(`aidlc engine sensor-traceability --stage code-generation --unit u19-explorer-master-detail --output-path <그 경로> --write-upstream` 뒤 전부 채움). 스토리: 공통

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

- [assumption] 데이터베이스·마이그레이션·배포 산출물은 계획에 없다(infrastructure-specification: 새 인프라 없음). 빌드 설정 변경은 Step 1의 `vite.config.ts`·`check-bundle.mjs`뿐이다.
- [assumption] 화면 전용이라 Testing Contract의 데이터 모델·저장소·API 층은 해당 없음(N/A)이고, 화면 동작 층이 층 1~4로 나뉜다.
