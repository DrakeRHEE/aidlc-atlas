# 논리 구성 요소 — u28-visual-polish

> 입력: `construction/u28-visual-polish/nfr-design/{performance,security}-design.md`, `construction/u28-visual-polish/nfr-requirements/tech-stack-decisions.md`, `construction/u28-visual-polish/functional-design/{functional-spec,frontend-components}.md`, `inception/contract-design/contract-summary.md`(C25·C43).

## 1. 구성 요소 목록

| 구성 요소 | 자리 | 신설/변경 | 책임 | 경로별 기준 소유 |
|---|---|---|---|---|
| 공용 색 목록 | `src/web/app-shell/visual/{colors.ts,semantic-colors.css}` | 변경 | 범위 `agent`·8색·`agentColor`, 세 가족 행 불변 | — |
| visual-kit 공개 목록 | `src/web/app-shell/visual/index.ts` | 변경 | `EmptyStateKit` 값 재내보내기 제거(타입만) | — |
| 비용 색 규칙 | `src/web/u5-cost/share-colors.ts` | 변경 | `shareColors(rows, side)`, 쪽별 이름 붙은 개수 | — |
| 도넛 조각 | `src/web/u5-cost/charts/donut-slices.ts` | 변경 | `side`에 따라 같은 규칙·개수 | u13(시험은 U13 폴더) |
| 비용 막대·도넛 부품 | `src/web/u5-cost/{ShareBars.tsx,charts/CostShareDonut.tsx}` 등 | 변경 | 자기 쪽(side)을 넘김 | — |
| 지연 경계 | `src/web/app-shell/empty-states/LazyEmptyState.tsx` | **신설**(진입) | 대체 줄 + `lazy` + `Suspense` + 자리마다 오류 경계 | — |
| 지연 빈 상태 부품 | `src/web/app-shell/empty-states/EmptyStates.tsx` | **신설**(`empty-states`) | 자리 id → `EmptyStateKit` | — |
| 자리 표 | `src/web/app-shell/empty-states/empty-state-places.ts` | **신설 순수**(`empty-states`) | 열한 자리의 제목·설명 키·긍정 | u28 (100% 실측) |
| 문구 표 | `src/web/app-shell/empty-states/empty-state-messages.ts` | **신설**(`empty-states`) | ko·en `u1.shell.empty.*` | — |
| 빈 상태 열한 자리 | 기능 설계 3절의 화면 파일 10개(그중 `ExplorerDetailPanel.tsx`는 `explorer-panel` 지연 묶음) | 변경 | 빈 슬롯에 `LazyEmptyState`(마운트마다 새 lazy — 실패 뒤 다음 마운트에 재시도) | — |
| 묶음 설정 | `vite.config.ts`, `scripts/check-bundle.mjs`(+ `.d.mts`) | 변경 | 그룹 `empty-states`, 이름 붙은 묶음 목록·경로 한도 4,096B | — |
| 시험 | `tests/u28-visual-polish/**`, 소유 폴더 추가분, 기존 기대값 이동 | 신설/변경 | 합격 시험·색 시험·빈 상태 화면·e2e | — |

## 2. 실패 영역과 영향 범위

- **빈 상태 묶음 적재 실패**: 자리마다 오류 경계가 그 자리만 대체 줄(지금 문구 + 있던 행동 버튼)로 둔다 — 표·화면의 나머지와 다른 빈 상태 자리는 그대로.
- **색**: 상수 표라 실행 중 실패가 없다. 모르는 값은 기존 중립 폴백.
- **공유 부품**: `EmptyStateKit`(U22)은 바꾸지 않는다 — 소비 방법(지연 묶음에서 직접 가져오기)만 정한다.

## 3. 의존 방향

```mermaid
flowchart LR
    Screens["screens u1 u2 u3 u4 u5 u9<br/>(empty slots)"]
    Lazy["app-shell/empty-states/LazyEmptyState<br/>(entry)"]
    Chunk["empty-states chunk<br/>(EmptyStates, places, messages)"]
    Kit["visual-kit EmptyStateKit<br/>(imported only by the chunk)"]
    Colors["visual-kit colors.ts<br/>(agent range)"]
    Cost["u5-cost share-colors / donut-slices"]
    Screens --> Lazy
    Lazy -. "import()" .-> Chunk
    Chunk --> Kit
    Cost --> Colors
```

<!-- Text fallback: 여러 화면(u1·u2·u3·u4·u5·u9)의 빈 슬롯은 진입 묶음의 app-shell LazyEmptyState를 쓰고, LazyEmptyState는 empty-states 지연 묶음(EmptyStates·자리 표·문구 표)을 import()로만 불러오며, 그 묶음만 visual-kit의 EmptyStateKit을 가져온다. 비용 화면의 share-colors와 donut-slices는 visual-kit colors.ts의 새 agent 범위를 쓴다. app-shell은 화면을 가져오지 않는다. -->

## Assumptions & Open Questions

- 없음.
