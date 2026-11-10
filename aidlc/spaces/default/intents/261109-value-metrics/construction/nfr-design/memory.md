<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-10T12:10:00Z — [unit u25-report-chips] 계약 요약 정정을 코드 생성 대신 이 단계에서 했다(NFR 요구 검토 지적) — C19 확장 행·절, C40·C43 `unit`, C44 server-u8 행, C47 좋은 방향 값·어댑터 정밀화, 소유 규칙 예외 목록, 열린 항목 닫힘.
- 2026-11-11T01:30:00Z — [unit u28-visual-polish] 다시 연 NFR 설계(코드 생성에서 40번 값 겹침으로 되돌아옴): 색 시험을 NFR3.282 (a)~(e)로 바꾸고, ΔE 도우미 상수와 외부 기준 표본(`#ffffff`↔`#000000` = 100 ±0.001, `#ff0000` Lab)을 적었다. Q1 A(근접 쌍 받아들임)는 대체됨으로 표시했다. 검토 READY의 Major(추적 기록 NFR3.282 행이 첫 조합을 가리킴)와 Minor 2(표본 기대값, U10 겹침 시험은 plugin·agent만 — 모델 4번 다크 `#f89256` = 상태 Medium 기존 겹침은 범위 밖 목록에)를 판정 기록 전에 반영했다.
- 2026-11-10T12:10:00Z — [unit u25-report-chips] 검토 지적으로 NFR1.251의 측정 세계 문장을 바로잡음 — "두 창 각각에 설계 규모"는 데이터 전체 4,000 인텐트라 NFR1(시연 규모 2,000) 밖. 16주에 설계 규모 전체를 나눈 세계 + 기존 8주 세계(가장 붐비는 현재 창)로 같은 한도를 잼. 한도는 그대로.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-10T12:10:00Z — [unit u25-report-chips] DeltaChip·delta-format이 아직 진입 묶음에 없어(트리 셰이킹) 히어로가 그대로 쓰면 약 0.8KB가 처음 들어와 몫 +1,200B를 넘기 쉬움 → 히어로 칩을 처음부터 지연 경계 뒤로(vite 그룹 `delta-chip`, U24 선례). 대가는 칩이 숫자보다 조금 늦게 나타나는 것(값 줄 안이라 높이 변화 없음).
- 2026-11-11T00:20:00Z — [unit u28-visual-polish] 빈 상태 부품·문구를 지연 묶음 `empty-states`(app-shell, 접두사 `u1.shell.empty.`)로 — 묶음이 오기 전·실패 시 지금 문구 한 줄. 검토 Major로 lazy를 마운트마다 만들게 고침(React.lazy가 실패한 import를 기억 — U24·U25 모양). 에이전트 8색이 다른 고정 의미 색(kind.a 3.75 등)과 가까운 쌍은 요청자가 받아들이고 기록(NFR 설계 Q1 A — 조각 8개 유지).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
