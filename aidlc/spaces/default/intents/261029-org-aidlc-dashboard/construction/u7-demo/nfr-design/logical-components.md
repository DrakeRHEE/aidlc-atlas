# 논리 구성 요소 — U7 시연

> 입력: `construction/u7-demo/nfr-requirements/`(tech-stack-decisions.md 경계 규칙, performance·security 요구), `construction/u7-demo/functional-design/functional-spec.md`(W30~W33, 장면 표), `inception/domain-design/components.md`(DemoGuide, DemoDataset, WebUI), `inception/contract-design/contract-summary.md`(C8, C13), 지금 코드(`src/web/app-shell/{ShellLayout.tsx,registry.ts,shell-context.tsx}`, `src/server/u1-walking-skeleton/demo-sources.ts`의 `SELF_SOURCE_ID = 'demo:self'`·`listDemoSources`, `src/web/u3-hierarchy-people/{slots.tsx,ProjectDetailPage.tsx}`, `scripts/make-demo-audit.mjs`, `tests/u1-walking-skeleton/server/demo-data.test.ts`).
>
> U1~U6 구성 요소는 그대로 쓰고 아래를 더한다. 다른 단위 파일 변경은 BR60.1의 목록만(더하기만).

| 논리 구성 요소 | 위치 | 도메인 구성 요소 | 하는 일 | 실패 영역 |
|---|---|---|---|---|
| 샘플 워크스페이스 billing | `demo/workspaces/billing/**`(atlas-workspace.json, `.kiro/tools/data/aidlc-stamp.json`, `aidlc/spaces/default/intents/**`) | DemoDataset | Kiro 하니스, 조직 demo-platform, 인텐트 둘 | 없음(파일) |
| 감사 기록 생성기 | `scripts/make-demo-audit.mjs`(U2 파일, DEMO_INTENTS에 billing 둘 더함) | DemoDataset | 시드 고정으로 billing 감사 기록, `demo:audit:check`가 지킴 | 시험(병합 막음) |
| 시연 설정·매핑표 | `demo/demo-guide.json`, `demo/people-mapping.json`(billing 클론 하나 줄) | DemoDataset | 대표 대상, 미확인 참여자 | 없음 |
| 대표 대상 | `src/server/u7-demo/{featured,index,routes,register}.ts` | DemoGuide | BR55: 샘플은 설정 파일(key를 스냅샷과 대조), 실제는 자동(U4 `DecisionIndex.view().full().aggregates[].humanDecisions` + U5 `intentCosts(keys)[].status === 'has-cost'`), 스냅샷 맞추기 반복, `demo-featured` 로그. 응답에 `selfIncluded`(지금 스냅샷 출처에 `demo:self`가 있음 — 서버만 앎) | 요청 하나 |
| 앱 틀 분할 패널·제공자 자리 | `src/web/app-shell/{registry.ts,shell-context.tsx,App.tsx,ShellLayout.tsx}`(U1 파일, 더하기만) | WebUI | `UnitRegistration.splitPanel?: { component, header }`와 `UnitRegistration.provider?: ComponentType<{ children }>`. 패널 상태(open, size, position)는 라우트마다 다시 마운트되는 `ShellLayout`이 아니라 한 번만 마운트되는 `ShellProvider`(shell-context.tsx)가 갖고 `useSplitPanel()`(open, close, isOpen)로 연다. `App.tsx`는 `ShellProvider` 안에서 등록된 provider들로 `RouteOutlet`을 감싼다(U7 `GuideProvider`가 장면 상태를 라우트 전환에도 유지). `ShellLayout`은 패널이 열렸을 때만 `AppLayout`에 `splitPanel`·`splitPanelOpen`을 넘기고(닫힌 동안은 넘기지 않아 Cloudscape 기본 열기 토글이 그려지지 않음, [▶ 시연 시작]과 겹치지 않게) `splitPanelPreferences`를 provider 상태로 | 앱 틀(오류 경계로 패널만 실패) |
| 시연 패널 | `src/web/u7-demo/{GuidePanel.tsx,scenes.ts,highlight.ts,guide-state.tsx}` | DemoGuide | `GuideProvider`(provider 등록: sceneIndex, 이전 dataMode, 이중 이동 막는 플래그를 라우트 전환에도 유지), 장면 8개(고정 데이터), 이동(`encodeURIComponent`), 강조(outline + MutationObserver 최대 3초, 해제), LiveRegion, 모드 전환 감지(`statusMeta.dataMode` 이전 값 대비 변경, 첫 응답은 제외), Esc(패널 안 포커스일 때만), 포커스(열린 순간에만 제목으로) | 패널 하나 |
| 상단 막대 | `src/web/u7-demo/{TopBarControls.tsx,RoleSelect.tsx,SampleNotice.tsx}` + `register.ts`(topBar) | WebUI | [▶ 시연 시작]('시연 중'), [역할 ▾](localStorage, 페이지 로드당 한 번 replace 이동), 샘플 모드 안내 줄(`statusMeta.dataMode === 'demo'`일 때 `dataVersion`마다 `/demo/featured`를 한 번 받아 `selfIncluded`면 보임) | 상단 막대 하나 |
| 이 저장소 배지 | U3 `slots.tsx`(SLOT_OWNERS에 `project.header.badges: u7-demo`), `ProjectDetailPage.tsx` 머리에 `<NumberSlot id="project.header.badges" context={{ projectKey, sourceIds: <ProjectDetail.sources의 sourceId를 쉼표로> }} />`(더하기만, 페이지가 이미 가진 값) + `src/web/u7-demo/slots/SelfRepoBadge.tsx` | WebUI | 샘플 모드이고 context.sourceIds에 `demo:self`가 있으면 '이 앱의 실제 작업 기록'(요청 없음) | 칸 하나 |
| '샘플' 문구 | U1~U6 `messages.ts`의 값(키 그대로), `README.md` | WebUI | BR58.1 확인표(13곳) | 없음 |

상태 위치: `topBar`·`splitPanel` 구성 요소는 라우트마다 다시 마운트되는 `ShellLayout` 안에서 그려지므로, `/demo/featured` 결과(그 dataVersion), 지금 장면, 패널이 직전에 열려 있었는지(열린 순간 판단용)는 모두 `GuideProvider`에 두고 구성 요소는 읽기만 한다.

## 경계 규칙

- 장면 목록·선택자는 `src/web/u7-demo/scenes.ts`에만(NFR11.9). 대표 대상은 `src/server/u7-demo/`.
- 이 단위가 고치는 다른 단위·설정 파일(더하기만): U1 `app-shell/{registry.ts,shell-context.tsx,App.tsx,ShellLayout.tsx}`, U3 `slots.tsx`·`ProjectDetailPage.tsx`, U1~U6 `messages.ts` 문구 값, `scripts/make-demo-audit.mjs`, `demo/people-mapping.json`, `src/server/main.ts`(`createU7` 등록 한 줄), `eslint.config.js`(`src/server/u7-demo/**` 블록, 앞 단위 블록의 `u7Whole` — 단위 폴더 밖인 `main.ts`는 대상 아님), `vitest.config.ts`(include), `src/shared/contracts/demo.ts`(`/demo/featured` 응답 타입), U1 `demo-data.test.ts`(검사 범위), 등록 목록을 정확히 비교하는 U1 `app-shell.test.tsx` 기대값
- `src/server/u7-demo/**`: 쓰기 fs·`child_process`·네트워크 금지, U4·U5는 입구(`u4-decisions-time/index.ts`, `u5-cost/index.ts`)로만(ESLint, U1~U6 제한 목록 다시 적음). 다른 단위는 U7을 import하지 않는다(앞 단위 블록에 `u7Whole`).
- 강조는 다른 단위 DOM의 속성 중 inline `outline`만 잠깐 바꾸고 끝나면 원래 값으로 되돌린다(다른 속성은 바꾸지 않음). 옵저버는 `attributes`를 관찰하지 않는다.

## 공유 자원

| 자원 | 소유 | 쓰는 곳 | 접근 |
|---|---|---|---|
| 분할 패널 자리 | U1 앱 틀(U7이 더함) | U7(앞으로 U8도 가능) | 등록 + `useSplitPanel()` |
| 상단 막대 자리 | U1 | U2, U7 | topBar 등록 |
| `project.header.badges` 자리 | U3 (C13, U7이 더함) | U7 | 등록 파일 |
| U4 집계·U5 intentCosts | U4·U5 | U7 서버 | 입구 함수 |
| 샘플 데이터 | DemoDataset(U1~U7) | 모두 | 읽기만 |

## Assumptions & Open Questions

None.
