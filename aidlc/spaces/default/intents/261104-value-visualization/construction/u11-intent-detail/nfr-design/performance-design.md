# 성능 설계 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`(NFR1.11~NFR1.15, NFR10.11, NFR9.11), `construction/u11-intent-detail/functional-design/{rules.md BR85.1·BR86.1·BR86.2·BR86.6·BR86.7, functional-spec.md}`, `inception/contract-design/contract-summary.md`(새 API 없음), 지금 코드 `src/web/u4-decisions-time/graph/layout.ts`(timeRange, personOrder, colorIndexes, 연결선 `points.slice(i+1).find`), `tests/e2e/u4-decisions-time/decisions.spec.ts`(buildWorkspace·sources 등록·실제 모드 패턴).

## 1. 그래프 계산 (NFR1.11, BR86.7가)

| 단계 | 설계 | 비용 |
|---|---|---|
| 전체 배치(한 번) | `layoutGraph(input)`의 레인·사람 색·전체 범위·점 시각 x(전체 기준)를 사건이 바뀔 때만 계산하고 `useMemo`로 들고 있다 | O(N log N)(시각 정렬) |
| 범위 적용(확대마다) | 범위 [a, b]의 점만 이분 탐색으로 잘라 x를 범위 기준으로 다시 잰다(레인별 정렬 배열) | O(log N + k) |
| 묶음 | 레인마다 `clusterLane`(BR86.1) 한 번 훑기 + 스택 합치기 | O(k) |
| 연결선 | 전체 배치에서 R 점마다 "같은 단계의 다음 점" 색인을 한 번 훑어 미리 정함(레인·단계별 다음 점 표) — 지금 `slice(i+1).find`(O(N²)) 대체. 범위 적용 때는 양 끝 표시를 색인으로 찾음 | O(N) 한 번 + O(k) |
| 단계 경계선 | 실행 시작 시각 정렬 배열에서 범위 안만 이분 탐색 | O(log R + m) |

- 성능 시험(`tests/u11-intent-detail/server/graph-perf.test.ts`): 고정 시드 2,000점·레인 8·단계 15, 워밍업 2회 뒤 7회 "범위 적용 + 묶음 + 연결선" 중앙값 ≤ 30ms(CI `CI` 환경 변수면 60ms).

## 2. 그래프 다시 그리기 (NFR1.12, BR86.7나)

- 그리기는 표시 수(레인당 ≤ 32 × 레인 수)에 비례해 2,000점에서도 DOM 노드가 수백 개를 넘지 않는다(묶음 덕분). 점 상세는 열린 하나만.
- 확대 버튼 핸들러는 동기적으로 viewport 상태만 바꾸고, React 렌더 한 번에 머리 "표시:" 범위 글자와 SVG가 함께 바뀐다.
- 시험(`tests/e2e/u11-intent-detail/graph-zoom.spec.ts`): `decisions.spec.ts`와 같은 패턴 — 임시 작업 폴더에 시험 생성 함수(`tests/u11-intent-detail/fixtures/big-intent.ts`, 고정 시드, 사람 8명, 결정 2,000개, 단계 15개)로 기록을 만들어 `POST /api/v1/sources` 등록 → 실제 모드 대기 → `?tab=decisions` 열기 → 사전 단언(`/events` 2,000개, 표시 그려짐) → 페이지 안 `page.evaluate`로 MutationObserver를 범위 글자 노드에 붙이고 클릭 직전·변화 감지 시각을 `performance.now()`로 잼 → 워밍업 1회 뒤 5회 중앙값 ≤ 100ms(CI 200ms) → 끝에 샘플 모드·출처 되돌림. 기록 파일은 커밋하지 않는다(실행 때 생성).

## 3. 간트 (NFR1.14)

- `buildGanttRows(runs, checklist, now)`: 지난 `buildTimelineRows`의 순서를 받고 실행을 (stage, unit)으로 한 번 묶은 뒤 각 줄의 막대를 시작순으로 정렬 — O(R log R).
- 성능 시험(`tests/u11-intent-detail/server/gantt-perf.test.ts`): 실행 500개(단위 20 × Construction 단계 5 × 재실행 평균 5, 고정 시드), 워밍업 2회 뒤 7회 중앙값 ≤ 20ms(CI 40ms).

## 4. 탭과 요청 (NFR1.13, NFR1.15)

- C5 네 요청은 지금처럼 `IntentDetailPage`가 페이지 열 때 한 번 보내고 결과를 `DetailContext`로 탭 내용에 준다. 탭 내용 부품은 요청하지 않는다. 그래서 탭을 바꿔도 네 요청은 다시 가지 않는다.
- 자리 부품은 탭을 다시 열면 다시 그려져 자기 요청을 다시 낼 수 있다(허용).
- 화면 시험: 네 경로의 api 대역 호출 수가 탭 넷을 차례로 바꾼 뒤에도 각 1.
- 끝-끝: 탭마다 누른 뒤 첫 내용 1초 안(지난 다섯 영역 1초 시험을 탭별로 나눔, 같은 영역 수).

## 5. 진입 묶음 (NFR10.11)

- 새 코드는 U4 화면 묶음(진입에 있음) 안. 큰 라이브러리 없음. 증가분을 코드 요약에 적고 합계는 `ENTRY_GZIP_LIMIT`가 강제.

## 6. 리뷰 반영 (구현 이름과 측정 절차)

- **범위 적용 이름**: `layoutGraph`는 둘로 나눈다 — `layoutFull(input): FullLayout`(레인·색·전체 범위·점 시각·연결선 색인·구간 선 정렬 배열, 사건이 바뀔 때 한 번)과 `applyRange(full, range): RangeLayout`(범위 안 점 이분 탐색 자르기, 구간 선 이분 탐색 + 범위로 자르기 O(log S + s), 레인별 `clusterLane`, 점 → 표시 대응표 `markOf: Map<eventId, markId>`로 연결선 양 끝 찾기). 기존 `layoutGraph(input)`는 `applyRange(layoutFull(input), full range)`로 남겨 지난 호출·시험이 그대로 돈다. 기능 설계 BR86.2의 "layoutGraph에 range 입력"은 이 둘로 읽는다.
- **node 성능 시험이 재는 호출**: `applyRange(full, range)` 한 번(`layoutFull`은 준비 단계로 재지 않음).
- **e2e 측정 절차**: 시작 시각은 페이지 안 [확대] 버튼의 click 캡처 단계 수신기에서 `performance.now()`, 끝은 그래프 머리 "표시:" 범위 글자 노드 하나만 지켜보는 MutationObserver(characterData·childList, 그 노드 글자가 클릭 전과 달라진 첫 변화)에서 `performance.now()`. 반복마다 [확대 해제]로 전체 범위에 돌아온 뒤 다음 클릭. 워밍업 1회 + 5회 중앙값.
- **큰 인텐트 생성기**: `tests/u11-intent-detail/fixtures/big-intent.ts`가 같은 시드로 (1) 감사 기록 텍스트(`STAGE_STARTED`·`APPROVAL_REQUESTED`·`DECISION_*` 등 지난 U4가 읽는 사건, 사람 8명의 `actor`, 단계 15개)와 (2) node 시험용 `StageRun[]`·`DecisionEvent[]`를 함께 만든다.
