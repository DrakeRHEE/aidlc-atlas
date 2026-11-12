<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T10:40:00Z — 요청서가 범위·제외·제약을 이미 정했고, 참고 자료의 열린 질문은 FD·NFR Design 몫이라 질문을 네 개로 좁혔다(범위 단위·결정 대기 원천·실명 스위치·실제 호출 대체). 아이디에이션 산출물이 없어 요구 출처를 요청서 번호·참고 자료 번호·질문 답으로 달았다.
- 2026-11-12T10:40:00Z — Q4는 요청자 원문 "그냥 실제 호출 해 상관없어. 이거 프로덕션 소프트웨어 아니야."를 그대로 남겼다. 그 답을 팀 관행 Q3 B의 1단계(외부 전송 확인)를 요청자가 확인한 것으로 기록했다. 허락 범위는 이 1회·가명 사실 묶음으로 한정했다(검토 반영).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-12T10:40:00Z — 요청서는 브리핑 범위를 스페이스·인텐트로 정했으나 요청자가 Q1 B로 조직 전체 브리핑을 더했다. 우선순위는 "최후 — Could와 함께 가장 먼저 뺀다"로 FR3.10 제목에 직접 적었고, 뺄 때의 대시보드 모습도 정했다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T10:40:00Z — 검토 READY의 Major 2건(사실 묶음 문자열 허용 목록, 감사 파일 상한 초과 동작)과 Minor 9건을 판정 기록 전에 반영했다. 규칙의 모양(허용 목록·부분 커서·횟수 세기·동시 요청 합치기·오래됨 기준 시각)은 이 단계에서 정했다. 값(목록 내용·상한·N KB)은 FD로 넘겼다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T10:40:00Z — FR3.5 캐시 키: 요청서는 snapshotId + 사실 묶음 해시인데, 5분 자동 다시 읽기가 내용이 같아도 새 snapshotId를 만든다. 통과 조건("같은 내용이면 다시 부르지 않음")을 정했고, 키 규칙이 요청서와 달라지면 FD가 이유를 기록한다.
