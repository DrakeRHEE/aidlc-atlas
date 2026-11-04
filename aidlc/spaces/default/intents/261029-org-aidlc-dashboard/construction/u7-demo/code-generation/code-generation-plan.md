# 코드 생성 계획 — U7 시연

## Summary

- Builds: 8장면 시연 가이드(분할 패널, 이동·강조·발표 메모, 모드 전환에 머묾, Esc), 대표 대상 API, 역할별 첫 화면, 샘플 데이터 완성(Kiro 워크스페이스 billing + 이 저장소 기록), 화면 문구 '데모' → '샘플'과 이 저장소 기록 안내·배지
- Touches: 새로 `src/server/u7-demo/**`, `src/web/u7-demo/**`, `src/shared/contracts/demo.ts`, `demo/workspaces/billing/**`, `demo/demo-guide.json`, `tests/u7-demo/**`, `tests/e2e/u7-demo/**`; 바꿈 U1 앱 틀(`registry.ts`, `shell-context.tsx`, `App.tsx`, `ShellLayout.tsx`, 더하기만), U3 `slots.tsx`·`ProjectDetailPage.tsx`(자리 하나), U1~U6 `messages.ts` 문구 값, `scripts/make-demo-audit.mjs`, `demo/people-mapping.json`, `src/server/main.ts`, `eslint.config.js`, `vitest.config.ts`, `README.md`, 기대값이 바뀌는 U1~U6 시험
- Tests: Vitest 단위·통합 약 55개(구성 요소 9개 × 5~8개, 시연 규모·린트 경계 포함) + Playwright 끝-끝 7개, U1~U6 시험 659개는 기대값만 고쳐 통과

## 입력과 방식

> 입력: `construction/u7-demo/functional-design/`(entities.md, rules.md BR54~BR60, functional-spec.md W30~W33·장면 표·6절 기준), `construction/u7-demo/nfr-requirements/`(NFR1.60~NFR1.62, NFR2.37~NFR2.40, NFR4.5, NFR5.9, NFR6.57~NFR6.62, NFR7.16~NFR7.17, NFR8.7, NFR9.14, NFR10.9, NFR11.9), `construction/u7-demo/nfr-design/`(logical-components.md의 상태 위치·변경 목록, performance-design.md, security-design.md), `construction/u7-demo/infrastructure-design/`(infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md의 생성기 순서·기존 시험 목록), `inception/contract-design/contract-summary.md`(C8과 U7 더함, C13), `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`(FR11, FR12, FR15), U1~U6 코드·시험, 이 단계의 `functional-design-questions.md`(Q1 B, Q2 A, Q3 A + '샘플' 표기 요청).
>
> 방식: 테스트 후작성(test-after). 층마다 구현한 뒤 같은 단계 안에서 그 층의 테스트를 쓰고 돌린다. 새 실행 의존은 없다. GitHub Actions 파일은 뒤의 CI Pipeline 단계가 만든다.
>
> 다른 단위 파일을 바꾸는 것(설계에서 정한 것만, 더하기만): U1 `src/web/app-shell/{registry.ts,shell-context.tsx,App.tsx,ShellLayout.tsx}`(분할 패널·제공자 자리), U3 `src/web/u3-hierarchy-people/{slots.tsx,ProjectDetailPage.tsx}`(`project.header.badges` 자리, context에 sourceIds), U1~U6 `messages.ts`의 문구 값(키 그대로), `scripts/make-demo-audit.mjs`(billing 항목을 맨 끝에), `demo/people-mapping.json`(billing 클론 한 줄), `src/server/main.ts`(등록 한 줄), `eslint.config.js`, `vitest.config.ts`, `README.md`, U1 시험 도우미 `fake-api.ts`(`/demo/featured` 분기)와 `demo-data.test.ts`(검사 범위), 기대값이 바뀌는 U1~U6 시험(확인 수 유지). 코드 식별자·API 값(`dataMode: demo`, 구역 이름, `demo/` 폴더, `ATLAS_DEMO_SELF`)은 바꾸지 않는다.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "mvp",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(Q4 = A). 1인 + AI로 약 한 달이라는 일정과, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있다는 점에서 구현 뒤 테스트가 부담이 가장 적다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 Bolt의 정식 산출물이다. 테스트 없는 Bolt는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 이 기준은 단계를 통과시키려고 낮추지 않는다. (Q5)\n- 검사는 두 겹이다: (1) Bolt를 `main`에 병합하기 전에 로컬에서 린트·테스트·커버리지 검사를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 검사를 다시 돌린다. (Q5)\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(`discovered-rules.md`의 Forbidden 규칙, Q10).\n- 테스트·커버리지 도구는 기술 스택이 정해지는 단계에서 그 언어의 표준 도구로 정한다."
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
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:e8035f40ac69659d050516d32264c57494c60a7a35f607150d87bce8356aebdc",
  "contract_sha256": "sha256:a9bf2f001b3b78e9cee0ff656fbd6e631dea2b2136e1b9421bbdd5e1b7955ca0"
}
```

## 단계

### Step 1: 틀, 계약 타입, 경계 설정
- [x] 폴더 틀: `src/server/u7-demo/{featured.ts,index.ts,routes.ts,register.ts}`, `src/web/u7-demo/{slots/,register.ts}`
- [x] `src/shared/contracts/demo.ts` + `index.ts` 내보내기: `FeaturedTargets`(mode, featuredProjectKey, featuredIntentKey, featuredPersonId: null, basis, selfIncluded), `DemoGuideConfig`, `RoleId` 목록, `DEMO_REQUIRED_FIELDS`
- [x] `eslint.config.js`: `src/server/u7-demo/**` 블록(쓰기 fs·`child_process`·네트워크·전역 fetch·런타임 RegExp 금지, U4·U5는 입구만 — U1~U6 제한 다시 적음), 앞 단위(U1~U6 서버, U7 밖 `src/web/**`) 블록에 `u7Whole`(단위 폴더 밖 `main.ts`는 대상 아님)

### Step 2: 시험 도구 준비와 단위 범위 명령
- [x] `vitest.config.ts`: `server` include에 `tests/u7-demo/server/**/*.test.ts`·`tests/u7-demo/web/**/*.test.ts`, `web` include에 `tests/u7-demo/web/**/*.test.tsx`(경로 기준은 더하지 않음, 기존 기준 그대로)
- [x] `tests/u7-demo/fixtures/`: `self-root.ts`(임시 앱 루트: 가짜 `.git/config` origin `https://github.com/demo-self/atlas-app`, `.claude` 폴더, 최소 인텐트 하나), `u7-setup.ts`(샘플·실제 스냅샷, U4·U5 입구 대역)
- [x] 장면 목록 확인 시험 하나(`scenes.test.ts`)로 `npx vitest run tests/u7-demo`가 도는지 확인(unit-test-instructions.md의 명령)

### Step 3: 데이터 층 — 샘플 데이터 완성 구현 (BR54.1~BR54.4, NFR4.5, NFR6.59)
- [x] `demo/workspaces/billing/`: `atlas-workspace.json`(remote `https://github.com/demo-platform/billing`), `.kiro/tools/data/aidlc-stamp.json`(2.10.4, kiro, `.kiro`), `aidlc/spaces/default/` 스페이스·`intents/intents.json`(인텐트 둘: 완료 하나, 진행 중 하나)·각 인텐트 상태 파일(지어낸 값)
- [x] `scripts/make-demo-audit.mjs`: DEMO_INTENTS **맨 끝(sandbox 뒤)** 에 billing 둘(costs false) → `npm run demo:audit` → `git diff --stat`으로 기존 감사 기록 파일 변화 0 확인 → 생성된 billing clone ID 하나를 `demo/people-mapping.json`에 연결(다른 하나는 미확인) → `npm run demo:audit:check`
- [x] `demo/demo-guide.json`(schemaVersion 1, featuredProjectKey = orders 프로젝트, featuredIntentKey = orders/default/261015-checkout-redesign)

### Step 4: 데이터 층 — 시험
- [x] `tests/u7-demo/server/scale.test.ts`: self 출처(임시 앱 루트) + 샘플 출처 넷 → 조직 3·프로젝트 5·하니스 2종(claude, kiro)·미분류 1, 미확인 참여자(billing) 1명 이상, 변경 요청과 지적 처리 인텐트(orders) 있음(AC1.4.1), origin 없는 앱 루트 → 조직 2·미분류 2, self 제외 → 프로젝트 4, billing을 로컬 출처로 실제 모드 등록 → 같은 프로젝트·인텐트·숫자(AC1.4.2) — 5개
- [x] U1 `demo-data.test.ts` 검사 범위를 `demo/` 전체로 넓힘(이메일 example.com, URL `https://github.com/demo-*`·`https://docs.example.com/…`만, 기존 확인 그대로) + `people-mapping.json` 이름이 지어낸 이름 허용 목록 안(AC1.4.3)
- [x] billing으로 기대값이 바뀌는 U1~U6 서버 시험 고침(cicd-pipeline.md 7번 목록: `demo-audit.test.ts`, `demo-data.test.ts`, `org-directory.test.ts`, `routes.test.ts`, U3~U6 숫자 시험 — 확인 수 유지)

### Step 5: 업무 논리 층 — 대표 대상 구현 (BR55.1~BR55.2, NFR6.58, NFR8.7, NFR2.40)
- [x] `src/server/u7-demo/featured.ts`: 샘플 모드 = `demo-guide.json`(시작 때 한 번 느슨하게 읽음, key는 글자·4,096자 이하·지금 스냅샷에 있을 때만, 깨지면 warn `demo-guide-unreadable` + 자동), 실제 모드 = 점수(U4 `DecisionIndex.view().full().aggregates[].humanDecisions` + U5 `intentCosts(keys)[].status === 'has-cost'`면 5) → 마지막 활동 시각(감사 기록 최대 Timestamp, `Date.parse`) → intentKey, `selfIncluded`(스냅샷 출처에 `demo:self`), `demo-featured` debug 로그(mode, basis, ms)

### Step 6: 업무 논리 층 — 시험
- [x] `tests/u7-demo/server/featured.test.ts`: 샘플 설정 그대로(basis config), 설정 key가 스냅샷에 없음 → 그 값 null, 실제 모드 점수·동률 처리(마지막 활동 → intentKey), 인텐트 없음 → none, selfIncluded 참·거짓, UTC 비교 — 7개
- [x] `tests/u7-demo/server/demo-guide.test.ts`: 파일 없음·깨진 JSON·글자 아닌 key·4,097자 key → 자동 또는 null, 경고 로그에 key 없음 — 5개

### Step 7: API 층 구현 (C8과 U7 더함, NFR1.61, NFR5.9)
- [x] `src/server/u7-demo/index.ts`: 스냅샷 맞추기 반복(5번 넘으면 409 READ_IN_PROGRESS), 실제 모드 결과 snapshotId 한 칸 캐시. `routes.ts`: `GET /demo/featured`(querystring 없음). `register.ts`(`createU7({ store, decisions, cost, logger, appRoot })`), `src/server/main.ts` 한 줄

### Step 8: API 층 — 시험
- [x] `tests/u7-demo/server/routes.test.ts`(Fastify inject): 응답 모양(`DEMO_REQUIRED_FIELDS`), 이름·제목 없음, 샘플·실제 모드, `POST` 404, 5번 뒤 409, 캐시 재사용·새 스냅샷 — 6개
- [x] `tests/u7-demo/server/lint-boundaries.test.ts`: u7 서버 안 쓰기 fs·`child_process`·fetch 오류, U4·U5 내부 import 오류, 앞 단위에서 U7 import 오류 — 3개

### Step 9: 화면 층 — 앱 틀 자리 구현 (BR59.1, NFR1.62)
- [x] U1 `registry.ts`: `UnitRegistration.splitPanel?: { component, header }`, `provider?: ComponentType<{ children }>`
- [x] U1 `shell-context.tsx`: 패널 상태(open, size, position)와 `useSplitPanel()`(open, close, isOpen) — 라우트 전환에도 유지
- [x] U1 `App.tsx`: `ShellProvider` 안에서 등록된 provider들로 `RouteOutlet`을 감쌈
- [x] U1 `ShellLayout.tsx`: 패널이 열렸을 때만 `AppLayout`에 `splitPanel`·`splitPanelOpen`·`splitPanelPreferences`(provider 상태)를 넘김
- [x] U3 `slots.tsx`(SLOT_OWNERS `project.header.badges: u7-demo`), `ProjectDetailPage.tsx` 머리에 `<NumberSlot id="project.header.badges" context={{ projectKey, sourceIds }} />`

### Step 10: 화면 층 — 시연·역할·샘플 표기 구현 (BR56.1~BR56.4, BR57.1~BR57.2, BR58.1~BR58.2, NFR7.16~NFR7.17, NFR2.37~NFR2.39, NFR10.9, NFR11.9)
- [x] `src/web/u7-demo/scenes.ts`: 장면 8개(functional-spec 5절 표의 경로 틀·선택자·문구 키)
- [x] `guide-state.tsx`(`GuideProvider`, provider 등록): sceneIndex, `/demo/featured` 결과(dataVersion별), 직전 열림 값, 이전 dataMode, 이중 이동 막는 플래그. 모드 전환 = `statusMeta.dataMode` 이전 값(null 아님) 대비 변경 → 한 번 다시 받고 다시 이동
- [x] `GuidePanel.tsx`(splitPanel 등록): 막 이름·'1막 추적 · 3/3'·제목·발표 메모·[이전] [다음]/[끝내기] [닫기], 대상 없음 info Alert, 강조 실패 한 줄, 열린 순간에만 제목 포커스, 패널 루트 `onKeyDown` Esc(`defaultPrevented`·`aria-expanded="true"` 안이면 무시) → 닫고 [시연 시작] 포커스
- [x] `highlight.ts`: 선택자 찾기(rAF 한 번 → MutationObserver childList·subtree, 프레임당 한 번 조회, 최대 3초, 장면 바뀜·닫힘이면 해제), inline `outline`만 바꾸고 되돌림, `scrollIntoView?.()`, LiveRegion '강조됨: <이름>'(반복이면 비웠다 채움)
- [x] `TopBarControls.tsx`([▶ 시연 시작]/'시연 중'), `RoleSelect.tsx`(Select, 알려진 id만, localStorage 'atlas.role' 쓸 수 없으면 메모리, 고르면 첫 화면, 앱을 / 로 열면 페이지 로드당 한 번 `replace`), `SampleNotice.tsx`(샘플 모드이고 `selfIncluded`면 안내 줄, 요청 실패면 숨김), `slots/SelfRepoBadge.tsx`(샘플 모드 + context.sourceIds에 `demo:self`)
- [x] `register.ts`(topBar, splitPanel, provider, slots, 문구), `messages.ts`(`u7.*` ko·en: 장면 제목·발표 메모·역할 이름·안내)
- [x] U1~U6 `messages.ts`의 '데모' 문구 값 13곳을 '샘플'로(en 'Demo' → 'Sample', 키 그대로)

### Step 11: 화면 층 — 시험
- [x] `tests/u7-demo/web/scenes.test.ts`(DOM 없음): 장면 8개 막·순서·경로 인코딩(`/`가 든 key)·대상 필요 여부 — 5개
- [x] `tests/u7-demo/web/guide.test.tsx`: 시작 → 장면 1, 다음·이전·끝내기, 대상 없음 문구, 모드 전환에 장면 유지·한 번 다시 이동(첫 응답 제외), 라우트 바뀌어도 패널·장면 유지, 열린 순간에만 제목 포커스, Esc → 포커스 [시연 시작]·aria-expanded 안 Esc 무시 — 8개
- [x] `tests/u7-demo/web/highlight.test.tsx`: 바로 찾음, 늦게 나타남(MutationObserver), 3초 넘음 → 실패 한 줄·해제, 장면 바뀜 → 이전 outline 되돌림, LiveRegion 문구 — 5개
- [x] `tests/u7-demo/web/role.test.tsx`: 역할별 첫 화면 다섯, 모르는 값 → 없음, localStorage 막힘 → 메모리, / 로 열면 한 번 replace·다른 주소면 이동 없음, 메뉴 항목 수 같음(AC5.4.2) — 6개
- [x] `tests/u7-demo/web/sample-notice.test.tsx`: 샘플 + selfIncluded → 안내, self 제외 → 없음, 실제 모드 → 요청 없음, 요청 실패 → 숨김·오류 알림 없음, 배지 조건(sourceIds) — 5개
- [x] `tests/u7-demo/web/shell-panel.test.tsx`: 닫힘에 `splitPanel` 안 넘김(기본 토글 없음), 열면 넘김, 라우트 전환에도 열림 유지 — 3개
- [x] `tests/u7-demo/web/i18n.test.ts`: `u7.*` ko·en 키 같음, U1~U6 문구에 '데모' 없음 — 2개
- [x] 기대값이 바뀌는 기존 화면 시험 고침: U1 `app-shell.test.tsx` 등록 목록, U1 `fake-api.ts`에 `/demo/featured` 분기(selfIncluded false)와 `calls` 비교 시험, 상단 막대 요소 수, '데모' 글자 확인 시험 5파일(확인 수 유지)

### Step 12: 환경·빌드 설정과 끝-끝 시험
- [x] `tests/e2e/u7-demo/demo.spec.ts`(Playwright, CI 시간 2배): 장면 1~8 차례로 이동 1초·강조 찾음·발표 메모(AC5.1.1), 3번째 장면에서 실제 모드 → 3번째 유지·'이 모드에는 보여줄 데이터가 없습니다'(AC5.1.2), Esc → 닫힘·포커스 [시연 시작](AC5.1.3), 열린 Select에서 Esc → 패널 그대로, 역할 '감사' → /decisions·'확산 담당' → /plugins?tab=status·메뉴 수 같음(AC5.4.1, AC5.4.2), 상단 '데이터: 샘플', 라이트·다크 axe 심각·중대 0. `beforeEach`·`afterEach`에서 `PUT /settings`로 샘플 모드로 되돌림 — 7개
- [x] 기대값이 바뀌는 U1~U6 끝-끝 시험 고침(`skeleton.spec.ts`·`ingestion.spec.ts` 행 수, demo-platform 거르기, `hierarchy.spec.ts` 카드, U5·U6 숫자, '데모' 글자 3파일 — 확인 수 유지)

### Step 13: 문서와 추적
- [x] `README.md`: '샘플 데이터'로 용어 바꿈, 시연 가이드(장면 8개·조작), 역할별 첫 화면, '시연 전 점검'(이 저장소 origin 있음 + ATLAS_DEMO_SELF가 off가 아님 → 조직 3·프로젝트 5), 샘플 모드에 이 저장소 실제 기록이 섞임
- [x] `npx vitest run tests/u7-demo`, U1~U6 시험, `npm run verify`를 끝까지 돌려 통과 확인(린트, 타입, 샘플 감사 기록 검사, 시험, 커버리지 80%·경로 기준 셋, 끝-끝, 묶음 크기). 진입 묶음 크기를 기록
- [x] `code-summary.md`(바꾼 기존 시험 목록 포함), `source-manifest.json`, `traceability.json` 작성

## 스토리·인수 기준 → 단계

| Story / AC | 단계 |
|---|---|
| US1.4 AC1.4.1(시연 규모) | Step 3, 4 |
| US1.4 AC1.4.2(실제처럼 등록해도 같은 화면) | Step 3, 4 |
| US1.4 AC1.4.3(실제 사내 정보 없음) | Step 3, 4 |
| US5.1 AC5.1.1(8장면 이동·강조·메모) | Step 5, 6, 7, 8, 9, 10, 11, 12 |
| US5.1 AC5.1.2(모드 전환에 장면 유지, 데이터 없음 문구) | Step 5, 6, 10, 11, 12 |
| US5.1 AC5.1.3(Esc·포커스) | Step 9, 10, 11, 12 |
| US5.4 AC5.4.1(역할별 첫 화면) | Step 10, 11, 12 |
| US5.4 AC5.4.2(권한 그대로) | Step 10, 11, 12 |
| 요청자 '샘플' 표기(BR58.1~BR58.2) | Step 9, 10, 11, 12, 13 |
