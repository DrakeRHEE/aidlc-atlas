# 성능 설계 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `nfr-requirements/performance-requirements.md`(NFR1.191~NFR10.191), `functional-design/`(BR119~BR122, 2절 출처 표), 실측 진입 묶음 708,633B(여유 977B), 기존 지연 묶음 방식(`LazyCostCharts`, `ReportChartsSlot`).

## 1. 지연 패널 (NFR10.191, NFR1.191)

- `ExplorerDetailPanel`은 기존 지연 차트 방식: 고정 경로 `import()` + `React.lazy`, 로딩 동안 카드 스켈레톤.
- **이름 붙은 청크 + 검사 등록(검토 M2 반영 — 자동이 아님)**: `vite.config.ts`의 `codeSplitting.groups`에 `explorer-panel` 그룹을 더하고, `scripts/check-bundle.mjs`의 `CHART_CHUNKS`에 `explorer-panel`을 한도와 함께 등록한다(제안 한도 30,720B gzip — 카드·목록뿐이라 여유 큼, 코드 생성 실측으로 확정). 그래야 "진입에서 정적으로 닿지 않음" 검사와 청크 자체 한도가 걸린다. `check-bundle` 기대값을 확인하는 기존 시험이 있으면 값만 갱신(단언 수 유지).
- **청크 실패 경계(검토 M3)**: 등록되는 패널 부품은 `u1-walking-skeleton/` 안의 래퍼(`ExplorerPanelBoundary` — Suspense + 오류 경계 + 다시 시도, `LazyCostCharts`의 `ChartBoundary` 방식)다. 청크 로드 실패는 패널 안에만 보이고 트리·목록은 유지된다.
- 진입에 남는 것: 앱 틀 확장(전환 버튼·aria-live·owner 판정), ExplorerPage 골격(트리 페인·목록·안내 줄), 등록·래퍼 코드. 빼는 것: `RoleSelect`·`role.ts`·역할 문구 ko·en.
- **중간 실측**: 앱 틀 확장 커밋 전 단계에서 `node scripts/check-bundle.mjs` 1회(한도 초과를 일찍 드러냄 — cicd 흐름에도 반영).

## 2. 1초 경과 단언 설계 (NFR1.191)

- 기존 방식 그대로: `const PANEL_MS = 1_000 * FACTOR;`(FACTOR = `process.env.CI === 'true' ? 2 : 1`), 측정 구간 = "트리에서 프로젝트 클릭(`Date.now()` 시작) → 패널 내용(`explorer-detail-panel` 안 첫 카드) 보임".
- **두 시험으로 분리(검토 m1)**: (1) 첫 로드 시험 — 새 페이지에서 첫 선택(청크 로드 포함)을 잰다. (2) 데운 상태 시험 — 별도 시험에서 예열 선택 1회 뒤 두 번째 선택을 잰다(흔들리면 3회 중앙값). 둘 다 PANEL_MS 한도, 한도 값·배수 불변(team.md 안정화 규칙).

## 3. 요청 절약 설계 (NFR1.192, NFR1.193)

- 공유 저장(`explorer-panel-state.ts`)은 ExplorerPage가 이미 받은 응답 조각을 담는다 — 패널은 그걸 읽기만 한다. 패널 자체 요청은 두 가지뿐: 진행 중 수와 프로젝트 플러그인 자리(자리 부품이 스스로, 기존 방식).
- **진행 중 수 질의(검토 M1·M3 반영)**: `GET /intents?<범위 키>&status=in-flight&page=1`(기존 파라미터만 — `pageSize`는 서버 스키마에 없어 쓰지 않음, 최대 20행 응답에서 `meta.page.total`만 읽음). 클라이언트 `u1/api.ts`의 `IntentQuery`에 선택 필드 `status`를 더한다(서버는 이미 받음 — 서버 무변경). 요청 훅은 **패널 전용**(새·u1 안, `reportError`를 부르지 않고 오류 상태를 돌려줌) — 실패는 패널 안에만 보인다(NFR9.191). 재실행 조건: 범위 키가 바뀔 때, 그리고 다시 읽기(`dataVersion` 증가) 때 — 둘을 시험에서 구분해 단언한다(범위 변경 1회 / dataVersion 불변·같은 대상 재선택 0회).
- 같은 대상 재선택: 주소 불변 → 데이터 키 불변 → 요청 0. `open('u1-explorer')`만 다시 불린다.
- 장면 이동의 `open('u7-demo')`는 상태 갱신뿐(요청 0).
- **공유 저장 수명(검토 m3)**: ExplorerPage 언마운트와 범위 변경 시 저장을 비우거나 교체한다 — 화면을 떠나면 비므로 `useAvailable()`이 false가 되고, 오래된 조각으로 가용 판정되지 않는다(비움 시험 1개).

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 3·Minor 5) 반영: `pageSize` 가정 삭제(서버 스키마 `additionalProperties:false` — M1), `IntentQuery.status` 클라이언트 확장 명시(M1), 이름 붙은 `explorer-panel` 청크 + `CHART_CHUNKS` 등록(M2), 패널 전용 요청 훅과 `ExplorerPanelBoundary` 오류 경계(M3), 첫 로드·데운 상태 시험 분리(m1), 저장 비움 규칙(m3), dataVersion 재실행 구분(m4).
- [assumption] 진행 중 수 질의의 20행 응답 본문은 로컬 호출이라 비용이 무시 가능하다.
