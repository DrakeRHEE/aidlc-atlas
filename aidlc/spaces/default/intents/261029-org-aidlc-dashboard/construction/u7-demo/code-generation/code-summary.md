# 코드 요약 — U7 시연

> 입력: `code-generation-plan.md`(승인됨, 13단계), `unit-test-instructions.md`, `functional-design/`(entities.md, rules.md BR54~BR60, functional-spec.md W30~W33·5절 장면 표·6절 기준·9절 가장자리 경우, functional-design-questions.md Q1 B·Q2 A·Q3 A + '샘플' 표기 요청), `nfr-requirements/`, `nfr-design/`(logical-components.md의 상태 위치·변경 목록, performance-design.md, security-design.md), `infrastructure-design/`(cicd-pipeline.md의 생성기 순서·끝-끝·기존 시험 목록), `inception/contract-design/contract-summary.md`(C8과 U7 더함, C13), 이 단계에서 돌린 `npm run verify` 결과.

## 만든 것

| 영역 | 파일 | 내용 |
|---|---|---|
| 공유 계약 | `src/shared/contracts/{demo,index}.ts` | C8 `FeaturedTargets`(`mode`, `featuredProjectKey`, `featuredIntentKey`, `featuredPersonId: null`, `basis`, `selfIncluded`), `FeaturedBasis`·`FEATURED_BASES`, `DEMO_REQUIRED_FIELDS`, `DemoGuideConfig`, `MAX_DEMO_GUIDE_KEY_LENGTH`(4,096), 역할 `ROLE_IDS`·`RoleId` |
| 대표 대상 규칙 | `src/server/u7-demo/featured.ts` | BR55.1: `demo/demo-guide.json`을 `node:fs/promises` `readFile`로 한 번 느슨하게 읽음(schemaVersion 1 객체, key마다 글자·비어 있지 않음·4,096자 이하, 아니면 그 key만 null). 없음·읽기 오류·깨진 JSON·틀린 모양 → warn `demo-guide-unreadable`(이유 코드만) + 자동 고르기. 스냅샷에 없는 key → 그 값만 null(basis config). BR55.2: 점수 = U4 `humanDecisions` + (U5 `has-cost`면 5) → 마지막 활동(감사 기록 Timestamp 최댓값, `Date.parse` UTC 밀리초, 없으면 맨 뒤) → intentKey 코드 단위 순, 인텐트 없음 → none. `selfIncluded` = 스냅샷 출처에 `demo:self`(status ok) |
| 대표 대상 창구 | `src/server/u7-demo/{index,routes,register}.ts`, `src/server/main.ts` | `DemoFeatured`: 스냅샷 맞추기 반복(샘플 모드는 설정 Promise 뒤, 자동은 U4 `view()`·U5 `intentCosts()` 뒤 스냅샷 id 셋을 다시 확인, 5번 넘으면 409 `READ_IN_PROGRESS`), 자동 결과 snapshotId 한 칸 캐시, debug `demo-featured`(mode, basis, ms만). U4·U5는 구조 타입(`DecisionsDoor`, `CostDoor`)으로 받고 `main.ts`가 `u4.runtime.index`·`u5.ledger`를 넘김. `GET /demo/featured` 하나(querystring 없음, POST 등은 404). `createU7({ store, decisions, cost, logger, appRoot })`가 설정 파일을 시작 때 한 번 읽음 |
| 앱 틀 자리 | `src/web/app-shell/{registry,shell-context,App,ShellLayout}.tsx·ts` | `UnitRegistration.splitPanel?: { component, header }`, `provider?: ComponentType<{ children }>`. `ShellProvider`에 패널 상태(`open`, `size`, `position: 'side'`)와 `setSplitPanel`, `useSplitPanel()`(isOpen, open, close) — 라우트 전환에도 유지. `App.tsx`가 등록된 provider들로 `RouteOutlet`을 감쌈(첫 등록이 바깥). `ShellLayout`은 패널 요소를 열렸을 때만 넘기고(Cloudscape 기본 열기 토글 없음), 열림·환경 설정은 늘 제어 모드로 넘김(아래 계획과 다른 점 5) |
| 이 저장소 배지 자리 | `src/web/u3-hierarchy-people/{slots,ProjectDetailPage}.tsx` | SLOT_OWNERS `project.header.badges: u7-demo`, 프로젝트 상세 머리(Container header 안 제목 아래)에 `<NumberSlot id="project.header.badges" context={{ projectKey, sourceIds }} />`(sourceIds는 페이지가 가진 `sources`의 sourceId를 쉼표로) |
| 장면 | `src/web/u7-demo/scenes.ts` | 장면 8개(막, 필요한 대상, 경로 틀, 강조 선택자, 문구 키) 한 배열. 경로는 U3 `projectHref`·U4 `intentDetailHref`·U5 `COST_PATH`·U6 `pluginsHref`·`DOCUMENTS_PATH` 재사용(`encodeURIComponent`). `positionInAct`, `actNumber`, `sceneHref`(대상 없음 → null) |
| 시연 상태 | `src/web/u7-demo/guide-state.tsx` | `GuideProvider`(provider 등록): 장면 번호, `/demo/featured` 답(열쇠 `${dataVersion}\|${dataMode}`), 답을 기다리는 장면(이중 이동 막는 깃발), 이전 데이터 모드, 직전 열림 값, 강조 핸들, 낭독 문구(같은 문구도 비웠다 채움), 역할. 요청은 샘플 모드(안내 줄) 또는 패널이 열렸을 때만, 스냅샷마다 한 번. 실패는 `reportError` 없이 패널에만 U1 오류 문장. 모드 전환(첫 /status 제외, 패널 열림) → 새 답이 오면 지금 장면 화면으로 한 번 다시 이동 |
| 시연 패널 | `src/web/u7-demo/GuidePanel.tsx`, `u7.css` | 분할 패널 내용: '1막 추적 · 3/3', 제목(`tabIndex=-1`, 패널이 열린 순간에만 포커스), 발표 메모, [이전] [다음]/[끝내기] [닫기], 대상 없음 info Alert(오류 아님), 불러오는 중, 강조 실패 한 줄, Cloudscape `LiveRegion`. 패널 루트 `onKeyDown` Esc(이미 처리됨·`aria-expanded="true"` 안이면 무시) → 닫고 포커스 [시연 시작]. 장면 이동으로 패널이 다시 마운트되면 직전에 포커스가 있던 패널 버튼으로 포커스를 돌려줌 |
| 강조 | `src/web/u7-demo/highlight.ts` | rAF 한 번 조회 → 없으면 `MutationObserver`(body, childList·subtree, attributes 안 봄, 프레임당 한 번 조회), 3초 넘으면 해제 + 실패 알림, 찾으면 inline `outline`만 주황으로 바꾸고 `scrollIntoView?.({ block: 'center' })`, 취소 때 이전 inline 값으로 되돌림 |
| 상단 막대·역할 | `src/web/u7-demo/{TopBarControls,RoleSelect,role}.tsx·ts` | [▶ 시연 시작] / '시연 중'(누르면 패널 제목으로 포커스, `aria-pressed`), Cloudscape `Select`(ariaLabel '역할'), 역할 첫 화면 표, localStorage `atlas.role`(알려진 id만, 읽기·쓰기 불가면 메모리), 앱을 `/`로 열면 페이지 로드당 한 번 `history.replaceState` + popstate |
| 샘플 표기 | `src/web/u7-demo/{SampleNotice.tsx,slots/SelfRepoBadge.tsx}` | 샘플 모드 + `selfIncluded`일 때 상단 막대 바로 아래 Flashbar에 info 한 줄(`useNotices` 등록). 배지는 샘플 모드 + context.sourceIds에 `demo:self`(요청 없음) |
| 등록·문구 | `src/web/u7-demo/{register,messages,api}.ts` | topBar, splitPanel, provider, useNotices, slots, `u7.*` ko·en(장면 제목·발표 메모·강조 이름·역할·안내·배지). 라우트·메뉴 없음 |
| '샘플' 문구 | `src/web/app-shell/messages.ts`, `src/web/{u1-walking-skeleton,u2-ingestion,u3-hierarchy-people,u6-governance}/messages.ts` | '데모' 문구 값 13곳 → '샘플'(en 'demo' → 'sample'), 키·API 값 그대로 |
| 샘플 데이터 | `demo/workspaces/billing/**`, `scripts/make-demo-audit.mjs`, `demo/people-mapping.json`, `demo/demo-guide.json` | billing(remote `https://github.com/demo-platform/billing`, `.kiro` 표식 2.10.4·kiro, 인텐트 둘: 완료 `260918-invoice-pdf-export`, 진행 중 `261021-tax-rule-update`, 지어낸 상태 파일). 생성기 `DEMO_INTENTS` 맨 끝(sandbox 뒤)에 billing 둘(costs false) → 감사 기록 2개 생성. 클론 `375f3f663d24-04b071b62b64`만 지어낸 사람 Lee Jun에 연결(다른 하나 `dc3acc9516a0-1c5acbfcc8ed`는 미확인). 시연 설정 orders 프로젝트·checkout-redesign |
| 설정·문서 | `eslint.config.js`, `vitest.config.ts`, `README.md` | `src/server/u7-demo/**` 블록(쓰기 fs·process·네트워크 import, 전역 fetch 등, 동적 fs·네트워크 load, 런타임 RegExp 금지, U4·U5·U6은 index.ts만 — 앞 제한 다시 적음), U1~U3·U4·U5·U6 서버 블록과 `src/web/**`에 `u7Whole`. Vitest include만 더함(경로 기준 없음). README: 용어 '샘플', 이 저장소 기록 섞임 안내, 시연 가이드(장면 표·조작·대표 대상·모드 전환), 역할 표, '시연 전 점검', 생성기 맨 끝 규칙 |
| 시험 | `tests/u7-demo/**`, `tests/e2e/u7-demo/demo.spec.ts` | 아래 시험 표 |

전체 경로 목록은 `source-manifest.json`에 있다.

## 주요 결정

- **상태 위치**: 상단 막대·분할 패널·배지는 라우트마다 다시 마운트되는 `ShellLayout` 안에서 그려지므로, 장면·대표 대상·직전 열림 값·강조·역할은 모두 `GuideProvider`(앱 틀이 한 번만 마운트)에 두고 구성 요소는 읽기만 한다. 패널 열림·크기·위치는 U1 `ShellProvider`에 둔다(logical-components.md 그대로).
- **대표 대상 답의 열쇠**: 설계는 dataVersion별이었지만 `${dataVersion}|${dataMode}`로 잡았다. 실제 앱에서는 모드 전환이 늘 새 스냅샷이라 같은 뜻이고, 스냅샷 id가 그대로인 경우에도 모드가 바뀌면 한 번 다시 묻는다(모드 전환 → 요청 1회 → 장면 다시 이동 1회, 화면 시험).
- **U4·U5 입구**: U7 서버는 U4·U5 파일을 import하지 않고, 필요한 모양만 구조 타입(`DecisionsDoor`: `view().full().aggregates[].humanDecisions`, `CostDoor`: `intentCosts(keys).items[].status`)으로 받는다. `main.ts`가 `DecisionIndex`·`CostLedger`를 넘기고, 시험은 대역을 넘긴다. ESLint는 index.ts만 허용한다.
- **실제 모드 자동 고르기**는 스냅샷 인텐트 전부를 U5 `intentCosts`에 넘긴다(라우트의 50개 상한은 HTTP 입력용이고 함수에는 없음). 결과는 snapshotId 한 칸에 캐시한다.
- 새 실행 의존은 없다. 바인딩은 그대로 `127.0.0.1`이고 비밀 값은 코드에 없다. 저장소에 들어간 샘플 값은 모두 지어낸 값이다(`demo/` 전체 검사).

## 계약에 더한 것 (코드 생성, 더하는 변경)

- C8 `/demo/featured` 응답은 기능 설계대로 `{ mode, featuredProjectKey, featuredIntentKey, featuredPersonId: null, basis, selfIncluded }`와 C1 meta. 코드 상수 `DEMO_REQUIRED_FIELDS`, `FEATURED_BASES`, `MAX_DEMO_GUIDE_KEY_LENGTH`, `ROLE_IDS`.
- C13 앱 틀: `UnitRegistration.splitPanel { component, header(문구 키) }`, `UnitRegistration.provider`, `ShellState.splitPanel { open, size, position }`·`setSplitPanel`, `useSplitPanel()`. 분할 패널을 등록한 단위가 여럿이면 첫 등록 하나만 그린다.
- C13 숫자 자리 `project.header.badges`(소유 u7-demo)의 context는 `{ projectKey, sourceIds }`이고 `sourceIds`는 쉼표로 이은 sourceId다.
- U7은 기존 `useNotices` 등록 자리로 샘플 모드 안내 줄을 보인다(아래 계획과 다른 점 2).

`contract-summary.md` C8·C13에 이 내용을 적는 일은 이 단계 범위 밖이라 남겨 두었다(아래 열린 질문).

## 계획과 다른 점

1. **기존 감사 기록 변화 0 확인 방법**: 계획은 `git diff --stat`이었지만 이 저장소에는 아직 커밋이 하나도 없어(`main`에 commit 없음) diff 기준이 없다. 대신 `npm run demo:audit` 전에 기존 감사 기록 7개의 `shasum`을 적어 두고 뒤에 다시 쟀다. 7개 모두 해시가 같았고(예: checkout-redesign `70a4725a…`), 새 파일은 billing 2개뿐이다. `npm run demo:audit:check`도 통과.
2. **샘플 모드 안내 줄 위치**: 계획은 `SampleNotice.tsx`를 상단 막대 요소로 적었지만, 상단 막대 자리는 가로 한 줄(flex)이라 "막대 아래 한 줄"이 되지 않는다. U1 앱 틀의 기존 `useNotices` 등록(상단 막대 바로 아래 Flashbar, info, 닫기 없음)으로 그렸다. 그래서 `register.ts`에 `useNotices`가 더해졌다.
3. **파일 더함**: `src/web/u7-demo/api.ts`(`/demo/featured` 요청), `role.ts`(역할 첫 화면·저장·replace), `u7.css`(어두운 상단 막대의 버튼·제목 스타일), 시험 도우미 `tests/u7-demo/web/helpers.ts`.
4. **router.ts는 고치지 않음**: 역할의 첫 화면 `replace`는 U1 router에 함수가 없어, `history.replaceState` 뒤 `popstate` 이벤트를 보내 router가 다시 읽게 했다(U1 파일 변경 목록 밖이라).
5. **분할 패널 제어 모드**: 계획은 "패널이 열렸을 때만 `splitPanel`·`splitPanelOpen`·`splitPanelPreferences`를 넘김"이었지만, Cloudscape `AppLayout`은 `splitPanelOpen`·`splitPanelPreferences`가 비제어 → 제어로 바뀌는 것을 받지 않아(경고 후 무시) 같은 화면에서 처음 열 때 패널이 열리지 않았다. 분할 패널을 등록한 단위가 있으면 열림·환경 설정은 늘 넘기고, 패널 요소(`splitPanel`)만 열렸을 때 넘긴다. 닫힌 동안 기본 열기 토글이 그려지지 않는 것은 그대로다(시험).
6. **배지 자리 위치**: `Header`의 `description`은 `<p>`라 자리의 `<div>`가 들어갈 수 없어, Container 머리 안 `Header` 바로 아래에 두었다(같은 머리 영역, 더하기만).
7. **포커스 되돌리기(설계에 없음)**: [다음]·[이전]으로 화면이 바뀌면 `ShellLayout`과 함께 패널도 다시 마운트되어 포커스가 body로 사라졌다(키보드로 계속 [다음]·Esc를 쓸 수 없음). 이동 직전 패널 안에서 포커스를 가진 버튼의 data-testid를 기억해 새 패널에서 같은 버튼(장면 8이면 [끝내기])에 포커스를 돌려준다(1초 안에 다시 마운트될 때만). 열린 순간에만 제목으로 포커스를 주는 규칙은 그대로다.
8. **Esc 범위**: rules.md BR56.4는 "문서에서 받되…"지만 performance-design.md NFR7.16대로 패널 루트의 `onKeyDown`(포커스가 패널 안)에서만 받는다. 페이지의 Select에서 누른 Esc는 패널에 닿지 않는다(끝-끝 시험).
9. **깨진 demo-guide.json**: rules.md BR55.1의 "ReadIssue 하나(U2 방식)로 세고"는 하지 않고, 계획 Step 5대로 warn 한 줄과 자동 고르기만 한다(U7은 U2 읽기 결과를 바꾸지 않음). key 하나만 틀리면 warn `invalid-key`(수만)과 그 값 null.
10. **`main.ts` 변경 줄 수**: `createU7` 등록 한 줄에 더해, `createU5(...)` 결과를 변수 `u5`로 빼고(`u5.ledger`를 U7에 넘기려고) import 한 줄을 더했다.
11. **billing 매핑**: 연결할 사람은 새로 만들지 않고 기존 지어낸 사람 Lee Jun(`p-1f6b2d8a9c40`)에 billing 클론 하나를 이었다(사람 수 기대값을 바꾸지 않으려고).
12. **배지 시험 파일**: cicd-pipeline.md 1번은 `web/badge.test.tsx`를 적었지만 계획 Step 11대로 배지 조건은 `sample-notice.test.tsx`에서 확인했다.
13. **시험 수**: U7 Vitest 60개(계획 약 55: 서버 26, DOM 없는 화면 7, 화면 27) + Playwright 7개. U1 `demo-data.test.ts`에 시험 1개(매핑표 이름 허용 목록, AC1.4.3)를 더했다.
14. **고칠 것이 없던 기존 시험**: 계획·cicd-pipeline.md가 예상한 것 중 U1 fake-api의 `calls`를 정확히 비교하는 시험, 상단 막대 요소 수를 세는 시험, U4·U5 서버 숫자 시험, U3~U6 화면 시험은 바뀌지 않았다(그런 시험이 없거나 billing에 영향받지 않음). 대신 U5·U6 끝-끝 시험의 제외 줄·확인 불가 줄·버전 분포가 바뀌었다(아래 목록).
15. **작업 규칙 위반(결과 영향 없음)**: (a) 기존 시험 두 파일(`org-directory.test.ts`, `routes.test.ts`)의 기대값을 `node -e`로 고쳤다(지시: 파일 고치기는 파일 도구로만). 고친 내용은 아래 목록과 같고 시험으로 확인했다. (b) 빈 heredoc 명령(`cat > /dev/null`, 빈 `python3`)을 한 번, 디버그용 시험 파일을 heredoc으로 만든 뒤 파일 도구로 덮어쓰고 지웠다. (c) U6의 `source-manifest.json` 모양을 `python3`으로 한 번 읽었다(쓰기 없음). 저장소 밖에 남은 파일은 없고 사용자 파일은 바꾸지 않았다.

## 바꾼 기존 시험 (기대값만, 확인 수 유지 — 더한 확인만 있음)

| 파일 | 바뀐 것 |
|---|---|
| `tests/u1-walking-skeleton/server/demo-data.test.ts`, `helpers/demo.ts` | 검사 범위 `demo/` 전체(`SAMPLE_ROOT`), URL 허용에 `https://docs.example.com/…`, 매핑표 이름 허용 목록 시험 1개 더함, 워크스페이스 4개·팀 6·인텐트 8(진행 중 5, 완료 3)·`intents.json` 5·상태 파일 8, 표식 검사에 billing |
| `tests/u1-walking-skeleton/server/org-directory.test.ts` | demo-platform 프로젝트 2·인텐트 5, 프로젝트 목록 맨 앞 billing, 팀 6, 인텐트 합 8 |
| `tests/u1-walking-skeleton/server/routes.test.ts` | `/intents` 8건, demo-platform 프로젝트 목록에 billing |
| `tests/u1-walking-skeleton/web/app-shell.test.tsx` | 등록 단위 목록에 `u7-demo`, '데이터: 샘플', '샘플 기록을 찾지 못했습니다' |
| `tests/u1-walking-skeleton/web/helpers/fake-api.ts` | `/demo/featured` 분기(basis none, selfIncluded false, 더하기만) |
| `tests/u2-ingestion/server/demo-audit.test.ts` | 생성 파일 9, `DEMO_INTENTS` 8, 비용 없는 인텐트에 billing 둘 |
| `tests/u2-ingestion/web/first-run-i18n.test.tsx`, `top-bar.test.tsx` | 'Data: Sample', '데이터: 샘플', '전환 실패 — 아직 샘플 데이터입니다' |
| `tests/u3-hierarchy-people/server/build.test.ts`, `routes-hierarchy.test.ts` | demo-platform 2·5, 프로젝트 4·팀 6·인텐트 8·진행 중 5, facets 팀 6 |
| `tests/u3-hierarchy-people/server/demo-mapping.test.ts` | 감사 기록 클론 9, 연결 안 된 클론 셋(billing tax-rule-update 더함) |
| `tests/u3-hierarchy-people/server/routes-people.test.ts` | 미확인 클론 3(billing 더함) |
| `tests/u3-hierarchy-people/web/people.test.tsx` | 시험 이름의 '[샘플 매핑표 처음으로]'만 |
| `tests/u6-governance/server/routes.test.ts` | 버전 분포에 `2.10.4 · kiro · 1` |
| `tests/e2e/u1-walking-skeleton/skeleton.spec.ts` | 행 수 6 → 8(6곳), demo-platform 거르기 3 → 5(2곳), '데이터: 샘플' |
| `tests/e2e/u2-ingestion/ingestion.spec.ts` | 행 수 6 → 8(8곳), '데이터: 샘플', 'Data: Sample' |
| `tests/e2e/u3-hierarchy-people/hierarchy.spec.ts` | 대시보드 인텐트 8·진행 중 5, 미확인 클론 3 → 연결 뒤 2 → 처음으로 3 |
| `tests/e2e/u5-cost/cost.spec.ts` | '4건 제외 (하니스 모름 2, 다른 하니스 2)' |
| `tests/e2e/u6-governance/governance.spec.ts` | '확인 불가 9칸: 하니스 폴더 없음 8 · 아직 읽지 않는 하니스 1', 버전 묶음 3(`2.10.4 · Kiro · 1` 더함) |

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u7-demo` | 12개 파일 60개 통과(서버 26: scale 5·featured 7·demo-guide 5·routes 6·lint-boundaries 3, DOM 없는 화면 7: scenes 5·i18n 2, 화면 27: guide 8·highlight 5·role 6·sample-notice 5·shell-panel 3) |
| `npx playwright test tests/e2e/u7-demo` | 7개 통과 |
| `npx vitest run tests/u7-demo --coverage` | 시험 60개 모두 통과. `src/server/u7-demo/**` 줄 98.03%, `src/web/u7-demo/**` 줄 96.36%(slots 100%). 전체 줄 43.51%로 전체 기준 80%에서, `src/shared/time-rules/**` 36.87%·`src/server/u5-cost/ledger/**` 6.2%·`src/server/u6-governance/rules/**` 0%로 그 경로 기준 95%에서만 실패 — U7 시험만 돌려 U1~U6 파일이 덜 덮인 것(unit-test-instructions.md에 예고, 실패한 시험 아님, 기준값은 바꾸지 않음) |
| `npm run verify` | 끝까지 통과 — 린트·Prettier, 타입 검사, 샘플 감사 기록 검사('demo audit logs match the generator'), Vitest 127개 파일 720개 통과(U1~U6 660 = 기존 659 + demo-data 1, U7 60), 커버리지 줄 95.84%·문장 93.44%·분기 83.43%·함수 92.99%(기준 80%; time-rules 99.29%, u5 ledger 100%, u6 rules 98.33% — 경로 기준 95% 모두 충족; U7 서버 100%, U7 화면 96.44%, 앱 틀 95.43%), Playwright 51개 통과(U1~U6 44 + U7 7), `markdown` 청크 gzip 46.8KB(기준 150KB, 첫 화면에서 정적으로 닿지 않음) |

- **진입 묶음 크기**: `dist/web/assets/index-Dem7lPl0.js` 1,539,193바이트(약 1,503KB), gzip 423,174바이트(약 413KB). `check:bundle`은 진입 묶음을 재지 않으므로(infrastructure-specification.md) 기준 판정 없이 기록만 한다. U6 끝의 진입 크기는 기록이 없어 증가량은 비교하지 못했다.
- 샘플 기준(끝-끝·서버 시험): 장면 1~8이 차례로 각 화면 1초 안, 강조 3초 안(모두 찾음, '강조할 곳을 찾지 못했습니다' 없음), 발표 메모 보임. 3번째 장면에서 실제 모드(출처 없음)로 바꾸면 3번째('1막 추적 · 3/3')에 머물고 '이 모드에는 보여줄 데이터가 없습니다'. Esc → 패널 닫힘·[▶ 시연 시작] 포커스, 열린 역할 Select에서 Esc → 패널 그대로. 역할 '감사' → `/decisions`, '확산 담당' → `/plugins?tab=status`, 메뉴 항목 수 같음, `/`로 다시 열면 그 역할의 첫 화면. 상단 '데이터: 샘플', 라이트·다크 axe 심각·중대 0(패널 열린 상태).
- 시연 규모(AC1.4.1, 가짜 origin `https://github.com/demo-self/atlas-app`의 임시 앱 루트 + 샘플 넷): 조직 3(`demo-data`, `demo-platform`, `demo-self`) + 미분류 1, 프로젝트 5, 하니스 claude·kiro, billing 클론 하나 미확인, orders에 변경 요청(GATE_REJECTED)과 지적 처리(Review Finding Dispositions). origin 없음 → 조직 2 + 미분류 2, self 제외 → 프로젝트 4. billing을 실제 모드 로컬 출처로 등록 → 같은 프로젝트·인텐트·하니스·U4 사람 결정 수(AC1.4.2).
- 쓰고 실행하지 않은 시험은 없다. GitHub Actions 실행은 CI Pipeline 단계가 워크플로 파일을 만든 뒤라 아직 없다.

## 리뷰 뒤 고친 것 (리뷰 1회차 READY, Minor 2)

1. **영어 문구의 'Demo'**: `src/web/u7-demo/messages.ts`의 en 값 `u7.top.start` '▶ Start demo' → '▶ Start walkthrough', `u7.top.running` 'Demo running' → 'Walkthrough running', `u7.panel.header` 'Demo guide' → 'Walkthrough guide'. 그 밖의 en `u7.*` 값에는 'Demo'가 없었다. 이 글자를 확인하는 화면·끝-끝 시험은 없었다(모두 ko 글자로 확인). `tests/u7-demo/web/i18n.test.ts`의 두 번째 시험을 U1~U7로 넓혀 U7 en 값에도 단어 'demo'(단어 경계, 대소문자 무시, 키는 보지 않음)가 없음을 확인하고 '▶ Start walkthrough'를 단언한다(시험 수는 그대로 2).
2. **포커스 되돌리기 타이머 경쟁**: `guide-state.tsx`의 `move()`가 요청마다 1초 타이머를 따로 걸어, 같은 버튼을 1초 안에 두 번 누르면 앞 타이머가 뒤 요청의 값까지 지울 수 있었다. 타이머 id를 `useRef`(`restoreTimer`)에 두고 새 요청마다 앞 타이머를 `clearTimeout`한 뒤 다시 건다(마운트 해제 때도 정리). 시험 1개(`guide.test.tsx`: 같은 인텐트 화면에 머무는 장면 3 → 4 → 3 → 4에서 [다음]을 0.6초 간격으로 두 번 누르고, 첫 누름 1.2초 뒤·둘째 누름 1초 안에 레이아웃이 다시 마운트되면 포커스가 [다음]에 그대로). 고치기 전 코드로 돌리면 이 시험이 실패함을 확인했다.

다시 돌린 결과:

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u7-demo` | 12개 파일 61개 통과(60 + 새 시험 1: 화면 28) |
| `npx playwright test tests/e2e/u7-demo` | 7개 통과 |
| `npm run verify` | 끝까지 통과 — 린트·Prettier, 타입 검사, 샘플 감사 기록 검사, Vitest 127개 파일 721개 통과, 줄 커버리지 95.82%(time-rules 99.29%, u5 ledger 100%, u6 rules 98.33% — 경로 기준 95% 모두 충족; U7 화면 95.79%), Playwright 51개, `markdown` 청크 gzip 46.8KB |

- 새 파일은 없어 `source-manifest.json`은 그대로다(바뀐 파일 `messages.ts`, `guide-state.tsx`, `guide.test.tsx`, `i18n.test.ts`는 이미 목록에 있음). `traceability.json`의 대상도 그대로이고 센서를 다시 돌려 통과했다.
- `contract-summary.md` C8·C13 반영은 조정자가 맡았다(이 단계에서 고치지 않음).

## Assumptions & Open Questions

- [assumption] 실제 시연 환경에서 조직 3개·프로젝트 5개는 이 저장소에 Git 원격(origin)이 있고 `ATLAS_DEMO_SELF`가 `off`가 아닐 때만 보인다(BR54.2). 자동 시험은 가짜 origin의 임시 앱 루트로 확인했고, 실제 환경은 README '시연 전 점검'으로 사람이 확인한다.
- 열린 질문: 위 "계약에 더한 것"(C8 응답 상수, C13 `splitPanel`·`provider`·`useSplitPanel()`, `project.header.badges` context, U7의 `useNotices` 사용)을 `inception/contract-design/contract-summary.md` C8·C13에 적는 일은 조정자 몫으로 남겼다.
- 열린 질문: 좁은 화면(Cloudscape 모바일 폭)에서 패널이 아래쪽 덮개로 열리는 것은 Cloudscape 기본 동작에 맡겼고 끝-끝 시험(1280×720)으로는 확인하지 않았다.
- 열린 질문: 진입 묶음(gzip 약 413KB)에는 크기 기준이 없다. 기준을 둘지는 Build and Test 또는 다음 인텐트에서 정한다.
