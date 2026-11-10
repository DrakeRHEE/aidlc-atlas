<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-09T06:49:50Z — FD로 넘긴 열린 질문 13건 중 화면 모양을 정해야 목업을 그릴 수 있는 8건(지렛대 표기 형태, 절감 카드 위치, 최대 폭, 리드 문장 기간, 피드 묶기 단위, 라벨 겹침 방식, 기준선 라벨·통화, 델타 분모 불성립 표기)만 이 단계에서 묻기로 함. 수식·판정 규칙·메타데이터 위치는 화면 모양과 무관하므로 FD에 남김 — 요구사항의 "FD에서 확정" 지정과 충돌하지 않게, 여기서 정하는 것은 화면 형태이고 수식은 그 형태를 따른다고 명시.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-09T07:29:05Z — 요청자 변경 요청(검토 R-01~R-10 반영)으로 수정: 히어로 지렛대 보조 문구를 일 병기 없는 한 줄 축약형으로 좁힘(US10.3의 병기 적용 범위를 리드 문장+인텐트 상세로 축소 — FD가 AC 문구 갱신), US1.2 규모의 대시보드 자리를 접힌 "표로 보기"로 확정, 쌓임 경계는 기존 900px 재사용(1440은 최대 폭일 뿐), 도입 전 줄의 "추적 기록 없음" 문구 제거(R-11 정의 의존 회피).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-09T06:49:50Z — 대시보드 오른쪽 열 순서를 보증 → 절감 → 조직으로 정함(가치 주장 우선). 절감 카드를 히어로에 넣는 대안은 U18 4카드 유지 제약과 충돌해 버림. 에이전트 도넛은 농도 스케일을 권장하되 합격 기준(첫 세 조각 순서 다름)만 고정해 구현 자유도를 남김.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
