<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-10T12:00:00Z — [unit u25-report-chips] 수치 목표는 전부 기존 한도의 상속(U12 히어로 500ms·1초·200ms·12배, U18 96~144px, 진입 몫 +1,200B, report-charts 10,905B)이라 질문 없음. 검토 NOT-READY(Major 3·Minor 2)의 지적은 판정 기록 전에 전부 반영: 16주 규모 세계에서 같은 한도를 따로 재기, 히어로 칩의 가로 넘침·세로 중심 기준과 "값 Box 안" DOM 조건, 서버 소유 경로(u12 metrics/weeks, u13 trend/activity) 추가, C40 0회 단언은 web-u8 jsdom 시험으로, 계약 요약 정정은 NFR 설계 단계에서.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-11T00:10:00Z — [unit u28-visual-polish] 검토 NOT-READY(Critical 1): 기능 설계의 에이전트 색 조건(9색, 모델 색과 ΔE ≥ 20)이 설치된 테마로 불가(≥ 20은 1색뿐) — 질문 없이 넘어간 것이 잘못이라 BR262.1 멈춤 조건대로 요청자에게 물어 **8색 + ΔE ≥ 10**(토큰 21·26·30·32·34·36·38·40)으로 확정. Minor 3(ΔE 계산 방법 고정, index.ts의 EmptyStateKit 값 재내보내기 제거·empty-states를 이름 붙은 묶음 목록에, 자리마다 오류 경계)도 판정 기록 전에 반영.
- 2026-11-11T01:10:00Z — [unit u28-visual-polish] 코드 생성 Step 2에서 되돌아옴: 범주 40번 라이트 `#cc5f21` = `colorChartsStatusMedium`(값 겹침) — 첫 실측이 범주 토큰만, 상태 색과의 값 겹침은 보지 않았다. 요청자가 "8색 조합 다시 찾기"를 골라 NFR 요구를 다시 열었다(U28만). 차트 토큰 155개 전부를 다시 재 Q2 A(범주 36·노랑 900·범주 32·초록 1200·범주 34·노랑 500·초록 700·빨강 800)로 확정. 승인된 기능 설계 문서(BR262.1·기능 명세 흐름·5절·요약, 부품 문서)도 이 단계에서 정정했다(단계 재개 범위 밖이지만 토큰 목록이 낡으면 시험 기준이 어긋남). 검토 READY의 Minor 4(BR262.1 첫 문단 이력화, (d) 중립 포함 명시, (e) agent 행 제외·모드 가로지름, 라이트 대비 여유 0.01일 때 멈춤)는 판정 기록 전에 반영.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-11T01:10:00Z — [unit u28-visual-polish] 40번만 바꾸는 안(초록 900, 고칠 곳 최소) 대신 처음부터 다시 고른 안을 추천·채택 — 8개 중 5개가 범주가 아닌 이름 붙은 팔레트 토큰이 되지만, 서로 ΔE 10.38 → 20.71, 고정 의미 색 근접 3.75 → 10.88로 NFR 설계 Q1 A에서 받아들였던 근접 쌍까지 없어진다. 대가는 NFR 설계·코드 계획 수정과 계획 재승인.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
