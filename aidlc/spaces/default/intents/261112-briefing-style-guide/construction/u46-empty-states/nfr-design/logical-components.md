# 논리 구성 요소 — U46 u46-empty-states

> 입력: `nfr-design/{performance,security}-design.md`, `nfr-requirements/tech-stack-decisions.md`(NFR4·5·6·9·11·12), `functional-design/{functional-spec,rules,frontend-components}.md`, `inception/contract-design/contract-summary.md`(C43), `vitest.config.ts`.

## 1. 구성 요소

| ID | 구성 요소 | 파일 | 책임 | 요구 |
|---|---|---|---|---|
| LC1 | 자리 표 | `app-shell/empty-states/empty-state-places.ts` | 자리 id 24개 더함(36개), `POSITIVE`에 `orgs.unassigned`, 머리 주석 | BR461.1, BR462.1·462.2 |
| LC2 | 문구 표 | `app-shell/empty-states/empty-state-messages.ts` | 새 설명 24쌍(ko·en) | BR463.1, NFR4.461 |
| LC3 | 인텐트 상세 | u4 `graph/DecisionGraph.tsx`, `timeline/GanttTimeline.tsx`, `timeline/StageTimeline.tsx`, `outputs/StageOutputs.tsx` | 그 자리의 `Box` → `LazyEmptyState` | BR461.1 |
| LC4 | 보고 | u8 `BottleneckTab.tsx`, `QualityTab.tsx`, `OrgComparisonTab.tsx`, `RuleSpreadTab.tsx`, `spread/index.tsx`, `heatmap/ActivityHeatmap.tsx` | 표 `empty`·구역 `Box` → `LazyEmptyState`. 병목은 `<표 id>-empty` | BR461.1, BR463.2 |
| LC5 | 비용 | u5 `ShareBars.tsx`, `charts/CostShareDonut.tsx`, `charts/DailyCostLine.tsx` | 표·차트 `empty` → `LazyEmptyState`. 여러 표는 `<id>-empty` | 같음 |
| LC6 | 거버넌스 | u6 `DocumentsPage.tsx`, `plugins-tabs/{InternalCatalogSection,AidlcCatalogTab,AidlcStatusTab,InternalStatusTable,VersionsTab}.tsx` | 같음. 링크 둘은 빈 상태 아래 그대로 | 같음, SC-7 |
| LC7 | 조직 지정·프로젝트 상세 | u3 `OrgAssignmentsPage.tsx`, `ProjectDetailPage.tsx` | 같음(✓ 하나, 팀 하나 요약은 `space.intents` 재사용) | 같음 |
| LC8 | 조직 탐색 | u1 `IntentList.tsx`, `ExplorerPage.tsx` | 같음(기록 없음의 h2 없어짐) | 같음, SC-6 |
| LC9 | 시험 | U28 시험 두 파일(자리·문구), 새 `tests/u46-empty-states/web/*.test.tsx`(화면 단위별), 새 e2e `tests/e2e/u46-empty-states/*.spec.ts`, 기존 시험 기대값 | 3절 | 전부 |
| LC10 | 설정 | `vitest.config.ts`(web include 한 줄) | PATH_TARGETS 그대로 57 | NFR9.461 |

```mermaid
flowchart LR
  PLACES["empty-state-places.ts (36)"] --> CHUNK["지연 청크 empty-states"]
  MSG["empty-state-messages.ts (+24쌍)"] --> CHUNK
  LAZY["LazyEmptyState (진입, 그대로)"] -->|import()| CHUNK
  S1["u4 인텐트 상세 4"] --> LAZY
  S2["u8 보고 6"] --> LAZY
  S3["u5 비용 3"] --> LAZY
  S4["u6 거버넌스 6"] --> LAZY
  S5["u3 조직 지정·프로젝트 4"] --> LAZY
  S6["u1 조직 탐색 2"] --> LAZY
```

<!-- Text fallback: 화면 단위 여섯 묶음(인텐트 상세, 보고, 비용, 거버넌스, 조직 지정·프로젝트, 조직 탐색)의 코드 위치가 진입의 LazyEmptyState를 부른다. LazyEmptyState는 지연 청크 empty-states를 import()로 받고, 그 청크에 자리 표(36개)와 문구 표(새 설명 24쌍)가 있다. -->

## 2. 의존 방향

화면 단위는 app-shell의 `LazyEmptyState`만 가져온다(지금 그대로). 새 ESLint 경계는 없다. 지연 청크 안의 화면 코드도 같은 진입 부품을 가져온다.

## 3. 시험과 커버리지

| 폴더 | 프로젝트 | 내용 |
|---|---|---|
| `tests/u28-visual-polish/server/{empty-state-places,empty-state-messages}.test.ts` | server | S1·S2(기대값 변경, 단언 수는 늘 뿐 줄지 않음) |
| `tests/u46-empty-states/web/*.test.tsx` | web | S3(화면 단위별 묶음 여섯), S4, S5, S6 |
| `tests/e2e/u46-empty-states/*.spec.ts` | e2e(Chromium channel) | S7(닿는 자리 × 라이트·다크) |

- `empty-state-places.ts`(소유 u28)의 커버리지는 `npx vitest run --coverage tests/u28-visual-polish`로 95% 이상이다. 소유 목록은 바꾸지 않는다.
- 바뀌는 기존 시험은 functional-spec.md 5절 목록이다. 코드 생성 첫 단계에서 `expect(` 수를 센다.
