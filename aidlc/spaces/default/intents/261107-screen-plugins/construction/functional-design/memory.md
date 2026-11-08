<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-07 — [u19] 요청자 질문 0건: 열린 결정 두 가지 중 패널 우선 규칙은 시안 Q1 A가 이미 정했고, AC1.3.2의 키는 interaction-spec 후보(F6)를 그대로 확정(기술 선택). ui 단위라 rules.md 대신 functional-spec 안의 yaml 규칙 블록(BR119~BR122)이 원본.
- 2026-11-07 — [u19] scenes.ts의 둘째 인자 `act`는 역할(RoleId)이 아니라 장면 묶음 이름임을 코드에서 확인 — 역할 상자 제거(FR14)가 8장면에 영향 없음(BR122.2).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-07 — [u19] 시안 1.1절의 인텐트 "핵심 숫자(경과·사람 차례·비용)"를 패널에 넣지 않기로 함: AC1.1.5의 확정 목록에 없고 지난 화면 머리(IntentDetailHeader)에도 없는 값이라 "같은 값" 원칙과 충돌(검토 M1). 전체 상세 보기 링크가 그 숫자로 이끔.
- 2026-11-07 — [u19] 검토(NOT-READY, Major 4·Minor 6) 반영: 패널 필드·출처 표(진행 중 수는 기존 status=in-flight 질의의 meta.page.total — 범위당 요청 1개 추가), 가이드 running을 패널 열림과 분리 + 닫기·대체 규칙(BR121.5 신설), 사용자 선택은 open('u1-explorer') 직접 호출·이력 복원은 가이드를 가로채지 않음, web-u1 공유 저장(useSyncExternalStore)으로 패널·useAvailable 데이터 경로 확정, RoleId 공유 타입 삭제 확정(서버 미사용).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-08 — [u20] 검토(NOT-READY, Major 4·Minor 6) 반영: 판정 불리언을 index.ts의 자기 캐시 기록 네 경로에 싣는 배관과 경로 기준·200개 상한 경계를 규칙화(M1), traceState는 서버가 항상 채우고 routes.test의 정확 일치 단언 2곳을 "필수 전부·순서 + 선택 필드 허용"으로 값만 이동(M2), 줄 클릭=펼침·이동은 링크로 분리하고 AC1.4.2 단언 이동(M3), not-yet 표면별 표시 단일 표(목록 비율 열 문구 포함 — FR7.3의 "상위 FR 0/8" 바로 그 자리, M4). 샘플 261020-refund-automation이 not-yet 사례임을 확인(샘플 불변 유지).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
