# 코드 요약 — U19 탐색 마스터-디테일·분할 패널 공유

> 계획: `code-generation-plan.md` Step 1~13 전부 완료. 방법은 test-after(층별 구현 → 같은 단위 안에서 그 층의 시험 작성·실행).
> 입력 설계: functional-design(BR119~BR122), nfr-design(지연 청크·PANEL_MS 2시험·패널 전용 훅·경계), nfr-requirements(NFRx.19y), infrastructure-design(중간 실측·CHART_CHUNKS 영향).

## 1. 무엇을 만들었나

- **앱 틀 분할 패널 공유(C36, BR121)**: `SplitPanelRegistration`에 선택 필드 `id`·`useAvailable`·`switchLabel`, `useSplitPanel().open(owner?)`(비문자열·미등록 id는 첫 등록 — 클릭 이벤트 보호), `activeOwner` 노출, 마지막에 연 쪽이 패널 사용. owner 판정·인계·닫기 의미는 순수 파일 `src/web/app-shell/split-panel-owner.ts`. 전환 버튼은 다른 쪽 `useAvailable()`이 true일 때만, 가려진 쪽 `switchLabel`로(Cloudscape SplitPanel에 머리 action 자리가 없어 내용 맨 위 `shell-panel-switch`에 그림). aria-live polite 1줄은 App에 한 번 마운트되는 `PanelLiveRegion`(라우트 리마운트에 재알림 없음, 닫힘 상태 빈 영역 유지). 활성 주인이 비가용해지면 인계 또는 닫기(BR121.5). 크기·위치는 기존 `SplitPanelState` 하나 그대로(BR121.4, C36 모양 불변). 등록 하나뿐인 화면은 동작 불변(시험으로 고정).
- **탐색 마스터-디테일(BR119·BR120)**: 트리는 본문 좌측 페인(기본 280px, CSS `resize: horizontal` — 구현이 작은 쪽), 사이드바는 메뉴만. 공유 저장 `explorer-panel-state.ts`(useSyncExternalStore; 검증된 선택 + FD 2절 데이터 조각; 언마운트·범위 변경 시 비움/교체)와 검증 순수 함수 `verifyExplorerSelection`. 사용자 선택(트리·본문 목록·패널 인텐트 링크)은 `open('u1-explorer')` 직접 호출, 주소 복원·이력 이동은 `activeOwner !== 'u7-demo'`일 때만 열기(진행 중 시연을 빼앗지 않음). 없는 키는 오류 알림 없이 not-found 한 줄. F6은 ExplorerPage 수준 keydown 하나(전역 리스너 없음), 키를 선택자에 넣지 않고 href 속성 비교로 트리 항목 복귀.
- **패널 부품**: 등록 대상은 `ExplorerPanelBoundary.tsx`(Suspense+오류 경계+다시 시도, F6 포커스 앵커) — `ExplorerDetailPanel.tsx`는 React.lazy 고정 `import()`의 `explorer-panel` 청크. 수준별 값은 FD 2절 출처 표 그대로(트리 집계, 본문 목록 `meta.page.total` 재사용, 진행 중 수는 기존 `GET /intents?<범위>&status=in-flight&page=1`의 total만 — `u1/api.ts` `IntentQuery`에 선택 필드 `status` 추가, 서버 무변경), 프로젝트 플러그인 칸은 기존 `project.summary.pluginsEnabled` 숫자 자리 재사용(자리가 스스로 요청·실패도 자리 안). 인텐트 핵심 숫자 행은 의도적으로 넣지 않음(FD 2절). 패널 전용 질의 훅 `panel-request.ts`는 `reportError`를 부르지 않고 오류 상태를 돌려줌 — 실패는 패널 안에만. 숫자 카드는 전부 MetricCard(U18), 로딩은 카드 스켈레톤.
- **시연 가이드·역할 제거(BR121.5·BR122)**: `running`(시연 진행)을 패널 열림과 분리 — ✕/Esc/[닫기]는 패널만 닫고 시연은 계속, [끝내기]·마지막 장면만 종료(`finish()` → 셸이 인계/닫기). `open('u7-demo')`를 start와 모든 장면 이동(move)에 호출. 위 표시줄·온보딩 버튼의 눌림·문구는 `running` 기준, 포커스 효과는 `running+activeOwner`(guideFront) 기준. `RoleSelect.tsx`·`role.ts` 삭제, `shared/contracts/demo.ts`의 `RoleId`·`ROLE_IDS` 삭제(서버 미사용 확인), `GuideState.role/setRole`·`useRole`·`ROLE_HOMES` 이동 제거, `u7.role.*` 문구 ko·en 동시 삭제. `/`는 늘 대시보드.

## 2. 검증 결과

- 로컬 `npm run verify` 통과 (lint·format, typecheck, 샘플 감사 검사, 시험+커버리지 80%/경로별 95% 27곳, 끝-끝, 묶음 검사). 중간에 한 번 기존 U9 시간 시험(trace-scale, 5,141ms vs 5,000ms)이 전체 부하에서 3% 흔들렸으나 단독·재실행 모두 통과(U19 비관련 — 서버 무변경).
- 새 시험: Vitest 7파일(서버 4: owner 순수 함수 25단언, 저장·검증 22단언, 정적 검사 4단언, explorer-panel 청크 검사 9단언; 웹 3: 앱 틀 공유 29단언, 탐색 마스터-디테일 71단언, 가이드 running 37단언) + 끝-끝 1파일(`tests/e2e/u19-explorer-master-detail/explorer.spec.ts`, 9시험 52단언).
- 끝-끝: U19 9/9, u1·u7·u3·u2 스펙 29/29 통과. PANEL_MS는 첫 로드(청크 포함)와 데운 상태(3회 중앙값) **별도 두 시험**, `PANEL_MS = 1_000 * (CI ? 2 : 1)`·`Date.now()` 경과, 한도·배수 불변.
- axe: 라이트·다크 × (선택 없음·선택됨·전환 버튼 보임) 등급 무관 0건. 기존 화면 axe(닫힘 상태의 빈 live 영역 포함) 그대로 통과.

## 3. 커버리지 (U19 단독 실행, PATH_TARGETS 실측)

| 파일 | U19 단독 줄 커버리지 | 판정 |
|---|---|---|
| `src/web/u1-walking-skeleton/explorer-panel-state.ts` | **100%** (40/40줄) | PATH_TARGETS 추가 (소유 [u19-explorer-master-detail]) |
| `src/web/app-shell/split-panel-owner.ts` | **100%** (10/10줄) | 자기 시험만으로 전체를 덮으므로 **추가 — 최종 25 → 27곳** |

`tests/u10-visual-kit/server/vitest-config.test.ts` 기대값을 27로 동기화하고 U19 범위 실행 시험을 더함(44→49단언). 전체 실행 80% + 경로별 95% 27곳은 `npm run verify`에서 확인.

## 4. 묶음 (NFR10.191)

- 진입(gzip): 이전 실측 708,633B → **최종 704,598B** (**순증가 -4,035B**, 한도 709,610B 그대로 — 여유 5,012B). 중간 실측(앱 틀 확장 직후): 709,258B.
- **설계 전제와 다른 점**: 역할 제거가 마스터-디테일 골격 추가를 상쇄하지 못해 일단 711,447B로 한도를 1,837B 초과했다. 한도는 올릴 수 없으므로(NFR10.191) U9의 기존 지연 라우트 방식으로 **탐색 화면(ExplorerPage)을 지연 청크로** 옮겼다 — 등록·공유 저장·패널 경계는 진입에 남아 `useAvailable`과 "explorer-panel 청크는 진입의 import()로만 도달" 검사가 그대로 성립한다. 이 전환으로 기존 시험 3곳을 findBy로 바꿨다(아래 표).
- `explorer-panel` 청크: `vite.config.ts` `codeSplitting.groups` + `scripts/check-bundle.mjs` `CHART_CHUNKS` 등록, 한도 **30,720B gzip**(제안값 유지 — 실측 경로 **2,739B**/3파일이라 여유 큼). `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` 재료에 청크 추가(11→12단언), `check-bundle-entry`·`u8 check-bundle` 시험은 CHART_CHUNKS를 쓰지 않아 무영향(확인함). explorer-panel 전용 통과·누락·정적 도달·한도 시험은 `tests/u19-explorer-master-detail/server/check-bundle-panel.test.ts`.

## 5. 서버 불변 (NFR2.191)

- 커밋 전 `git status --porcelain`·`git diff --name-only`에 `src/server/` 경로 **0건** (새 파일·스테이징 포함). 진행 중 수 질의는 기존 파라미터(`status`·`page`)만 사용. 샘플 데이터(demo/) 무변경(NFR4.191).

## 6. 기존 시험 이동 표 (team.md — 값·위치만, 단언 수 유지)

| 파일 | 전 → 후 단언 수(expect) | 바꾼 이유 |
|---|---|---|
| `tests/u7-demo/web/shell-panel.test.tsx` | 8 → 9 | 다중 등록·owner 경로로 같은 내용 확인(`() => open('u9-test')`), 첫 등록이 그려지지 않음 단언 추가 |
| `tests/u7-demo/web/role.test.tsx` | 16 → 22 | 역할 동작 시험을 남는 내용으로 교체: 심은 `atlas.role` 무영향·`/`는 대시보드·상자 없음·메뉴 동일·저장 값 미삭제(되돌리기 안전) |
| `tests/u7-demo/web/guide.test.tsx` | 45 → 45 | 값 2곳: Esc 뒤 재열기는 같은 장면(BR121.5 — 시연 계속), 시작 클릭을 findBy로(지연 라우트) |
| `tests/u7-demo/web/highlight.test.tsx` | (불변) | 시작 클릭만 findBy로(지연 라우트), 단언 불변 |
| `tests/u1-walking-skeleton/web/app-shell.test.tsx` | (불변) | 데이터 모드 줄 getBy→findBy(지연 라우트 — /status 보류 전제는 유지), 단언 불변 |
| `tests/u1-walking-skeleton/web/tree.test.tsx` | 24 → 24 | 팀 패널에도 같은 인텐트가 보여 클릭을 본문 목록으로 한정(within) |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 11 → 12 | CHART_CHUNKS에 explorer-panel이 생겨 재료에 청크 추가 + 그 경로 줄 단언 추가 |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 44 → 49 | PATH_TARGETS 25→27 값 동기화 + U19 범위 실행 시험 추가 |
| `tests/e2e/u7-demo/demo.spec.ts` | 34 → 37 | Esc 뒤 버튼 문구 '시연 중'(시연 계속), 열린 드롭다운은 설정 메뉴로 교체, 역할 시험 → 상자 없음·심은 값 무영향·메뉴 동일(AC14.1.x) |
| `tests/e2e/u1-walking-skeleton/skeleton.spec.ts` | 40 → 40 | **변경 없음** — 트리·intent-detail-header 단언이 새 배치(본문 페인·패널)에서 그대로 성립 |
| `tests/u1-walking-skeleton/web/helpers/fake-api.ts` | (헬퍼) | `/intents`에 기존 status 필터 재현(패널 진행 중 수의 정직한 값) |
| `tests/u7-demo/web/helpers.ts` | (헬퍼) | 변경 불필요 — 역할 의존 없음(FD 7절 표에 있었으나 실제 의존 없음 확인) |

## 7. 삭제 목록 (BR122, NFR2.193)

- `src/web/u7-demo/RoleSelect.tsx`, `src/web/u7-demo/role.ts`(`ROLE_STORAGE_KEY` 포함)
- `src/shared/contracts/demo.ts`의 `ROLE_IDS`·`RoleId`(서버 미사용 확인)
- `guide-state.tsx`의 `useRole`·`ROLE_HOMES` 이동·`GuideState.role/setRole`, `TopBarControls.tsx`의 RoleSelect
- `u7.role.*` 문구 7키 × ko·en
- 재발 방지: `tests/u19-explorer-master-detail/server/static-check.test.ts`가 `src/` 아래 `.ts`·`.tsx` 원문에서 `'atlas.role'` 문자열·`ROLE_STORAGE_KEY` 심볼 부재를 고정(tests·문서 제외 — AC14.1.2 시험이 그 값을 심음). 남은 저장 값은 지우지도 덮지도 않음(되돌리기 안전, cicd m5).

## 8. 기준·도출 메모

- PANEL_MS = `1_000 * (process.env.CI === 'true' ? 2 : 1)`, `Date.now()` 경과 단언, 첫 로드/데운 상태 분리, 데운 상태는 3회 중앙값 — 한도·배수 불변(team.md).
- explorer-panel 한도 30,720B: 설계 제안값을 실측(2,739B)으로 확인해 그대로 확정.
- 패널 머리 글자: C36 등록 필드를 늘리지 않고 앱 틀 `setTitle(owner, title)`로 "조직 · <이름>" 꼴 실현(리뷰어 확인 요청 — memory.md Interpretations).
- 새 정적 스타일시트 `src/web/u1-walking-skeleton/u1.css`(u1에 기존 CSS 파일이 없었음; 동적 style·`<style>` 삽입 없음 — NFR2.191의 뜻 유지).

## 9. 검토 반영 (코드 검토 READY, Major 1·Minor 5 — 검토 뒤 수정)

- **Major 1 수정**: (a) 로딩 틈 — 선택이 검증되는 동안 공유 저장에 `pending`을 두어 탐색이 가용으로 남는다(`setExplorerPanelPending`; 패널은 그동안 로딩 카드). 시연 중 인텐트를 골라도 패널이 가이드로 넘어가지 않는다. (b) 복원 규칙 — `activeOwner !== 'u7-demo'` 비교를 버리고 순수 함수 `shouldOpenOnRestore(panelOpen, activeOwner, own)`로 교체: **열린** 패널을 다른 주인이 쓰고 있을 때만 복원이 열지 않는다. 닫힌 패널에 남은 stale 주인은 복원을 막지 않아 시연 종료 뒤 AC1.2.1이 성립하고, u1이 u7의 id를 아는 경계 흠도 없어졌다. 회귀 시험: `tests/u19-explorer-master-detail/web/restore-rules.test.tsx`(7시험 — 두 증상 모두 고정). U19 시험 8파일 49개 통과 재확인.
- Minor 3: source-manifest에 누락 2파일(`app-shell.test.tsx`, `highlight.test.tsx`) 추가.
- Minor 4: 정적 검사를 따옴표 무관 `atlas.role` 부분 문자열로 확장.
- Minor 1(기록): F6 도착점은 Cloudscape SplitPanel 머리에 포커스 자리가 없어 **패널 내용 루트**(`explorer-panel-root`, tabIndex −1)다 — BR120.2의 "머리"에서 의도된 이탈. 전환 버튼은 루트 뒤 Tab 순서.
- Minor 2(기록): `setTitle(owner, title)`과 `open(owner?: unknown)`(클릭 이벤트 보호)은 C36 문서에 없는 확장 — **계약 문서 갱신 필요**(모두 선택 사항, 기존 호출자 무영향).
- Minor 5(기록): 지연 라우트의 첫 진입 fallback은 U9 지연 라우트와 같은 모양 — 틀 깜빡임 후속 확인 항목으로 남김.

## Assumptions & Open Questions

- [assumption] 탐색 화면의 지연 라우트 전환(4절)은 NFR10.191의 강제 한도를 지키기 위한 최소 변경이며, U9 지연 라우트와 같은 방식이라 새 패턴이 아니다 — 검토에서 타당 판정(9절).
- [assumption] 패널의 aria-live 문구는 "패널: 조직 · demo-platform" 꼴(머리 글자와 동일) — FD의 "<대상 이름> 상세" 예시와 형태는 다르나 수준·이름을 담아 뜻이 같다.
