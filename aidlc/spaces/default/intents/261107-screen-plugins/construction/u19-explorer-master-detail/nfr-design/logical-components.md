# 논리 구성 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `nfr-requirements/`, `functional-design/frontend-components.md`, C36.
>
> 화면·앱 틀 전용 단위. 새 서버 구성 요소 없음.

## 부품 지도

| 부품 | 파일 | 이 단위가 하는 일 | 실패 격리 |
|---|---|---|---|
| AppShell 등록·상태 | `app-shell/{registry.ts, shell-context.tsx}` | 등록 선택 필드(id·useAvailable·switchLabel), `open(owner?)`·`activeOwner` | 인자 오염(비문자열·미등록 id)은 첫 등록 취급(BR121.1) |
| AppShell owner 판정(새, 순수) | `app-shell/split-panel-owner.ts` | owner 인수 판정·가용성 인계·닫기 의미(BR121.1·121.5)를 순수 함수로 — PATH_TARGETS 후보(검토 m3, 실측으로 확정) | 입력 조합별 단위 시험 |
| AppShell 패널 머리 | `app-shell/ShellLayout.tsx` | 다중 등록 그리기, 전환 버튼(다른 쪽 가용 시), aria-live polite 1줄 | 등록 하나뿐이면 지금 화면 그대로 |
| ExplorerPage | `u1-walking-skeleton/ExplorerPage.tsx` | 트리 본문 페인(기본 280px)·메뉴 사이드바·안내/없는 키 줄·등록·F6·사용자 선택 시 `open('u1-explorer')` | 트리 로드 실패 → 트리 자리 오류 알림 + 다시 시도(시안 11절) |
| 공유 저장(새, 순수) | `u1-walking-skeleton/explorer-panel-state.ts` | 검증된 선택 + 패널 데이터 조각, `useSyncExternalStore` — PATH_TARGETS [u19] (25→26) | 비어 있으면 useAvailable false |
| ExplorerPanelBoundary(새, 등록 대상) | `u1-walking-skeleton/ExplorerPanelBoundary.tsx` | Suspense + 오류 경계 + 다시 시도(`LazyCostCharts`의 `ChartBoundary` 방식) — 분할 패널 등록이 가리키는 부품. 청크 로드 실패가 패널 안에만 보임(검토 M3) | 청크 실패 시험 1개(트리·목록 유지) |
| ExplorerDetailPanel(새, 지연 — React.lazy 고정 `import()`, Cloudscape 기존 부품만) | `u1-walking-skeleton/ExplorerDetailPanel.tsx` | 수준별 요약(FD 2절 표), 진행 중 수 질의(**패널 전용 요청 훅** — `reportError` 미호출, 오류 상태 반환, `u1/api.ts`의 `IntentQuery`에 선택 필드 `status` 추가), 전체 상세 링크. 문구 키 `u1.panel.*`(머리·전환·안내·없는 키)·`u7.panel.switchToGuide` ko·en | 질의·자리 실패는 패널 안 오류만, 트리·목록 유지(NFR9.191) |
| 묶음 설정 | `vite.config.ts`(`explorer-panel` 그룹), `scripts/check-bundle.mjs`(`CHART_CHUNKS`에 explorer-panel + 한도) | 이름 붙은 지연 청크와 "정적으로 닿지 않음"·청크 한도 검사(검토 M2) | `check:bundle`이 verify 안에서 걸림 |
| DemoGuide | `u7-demo/{guide-state.tsx, TopBarControls.tsx}` | `running` 분리, `open('u7-demo')`(start + move), 역할 제거 | ✕는 running을 끄지 않음(BR121.5) |
| 삭제 | `u7-demo/{RoleSelect.tsx, role.ts}`, `shared/contracts/demo.ts`의 RoleId | FR14 | 정적 검사 시험이 재발 방지 |

## 공유 자원과 파급 범위

- **ShellLayout·registry·shell-context**: 모든 화면이 지나는 앱 틀 — 등록 하나뿐인 화면은 동작 불변이 설계 불변식. 기존 전 화면 axe·끝-끝이 회귀망.
- **시험 이동 파급**: FD 7절 표(u1 끝-끝·웹, u7 demo.spec 역할 시험·role.test·helpers·shell-panel.test) — 단언 수 유지, 전후 수를 코드 요약에.
- **시연 8장면**: 선택자 불변, 가이드 fronting 추가 — `tests/e2e/u7-demo/demo.spec.ts` 그대로 통과가 기준.

## 시험 구성 (NFR9.191·192)

- `tests/u19-explorer-master-detail/web/` — 공유 저장·owner 순수 함수·열기 규칙·전환 버튼·running·실패 격리·역할 제거·storage 불변·fetch 카운트.
- `tests/u19-explorer-master-detail/server/` — 정적 검사(atlas.role·ROLE_STORAGE_KEY 부재).
- `tests/e2e/u19-explorer-master-detail/` — AC1.1.x~AC1.4.x 흐름, F6, 패널 1초 경과 단언(PANEL_MS, 예열), 8장면 재확인, axe(라이트·다크 × 선택 없음·선택됨·전환 버튼).
- `vitest.config.ts`: web(`.test.tsx`)·server(`.test.ts`) include 추가 + PATH_TARGETS **기본 26**(explorer-panel-state.ts), `split-panel-owner.ts`가 U19 단독 실행 95%를 채우면 **27** — 최종 개수를 코드 요약에 적고 `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값을 같은 수로 갱신(검토 m5).

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 3·Minor 5) 반영: ExplorerPanelBoundary·패널 전용 요청 훅·묶음 설정 행 추가, 문구 키를 부품 지도에 명기, PATH_TARGETS 개수 규칙(26 또는 27) 확정, 공유 저장 비움 규칙은 performance-design 3절.
- [assumption] F6 처리기는 ExplorerPage 수준 keydown 하나로 둔다(전역 리스너 없음 — 화면을 떠나면 함께 사라짐).
