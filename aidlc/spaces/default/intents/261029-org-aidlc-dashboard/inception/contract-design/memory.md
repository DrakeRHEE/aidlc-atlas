<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-02T07:05:00Z — 작업 단위 리뷰의 R-01(동시 개발 충돌)·R-02(문구 틀)·R-03(내보내기 위치)을 C13 등록 계약과 C8·C12로 풀었다; 승인 때 위험으로 받아들인 지적이지만 계약 단계가 바로 그 경계를 정하는 곳이라 반영했다.
- 2026-11-02T07:05:00Z — 내보내기(PDF·CSV·Markdown·PNG)는 화면이 만들고, 기간 요약 숫자는 서버(U8)가 C12 공유 모듈로 계산한다고 정했다; 서버·화면 같은 언어라는 기술 스택 제약을 열린 질문으로 남겼다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-02T07:05:00Z — 127.0.0.1 바인딩만으로는 다른 웹 페이지가 브라우저를 통해 부르는 것(DNS 재바인딩, 사이트 간 요청)을 못 막아 Host·Origin 검사를 C1에 넣었다; 실제 사내 기록을 다루므로 비용 대비 가치가 크다.
- 2026-11-02T07:05:00Z — 엔진 내부 리뷰 기록(.aidlc-engine/)은 gitignore라 Git 호스팅 출처에서 못 읽으므로, 읽기 계약은 커밋되는 reviews/review-NN.md 사본과 GATE_APPROVED의 지적 처리 필드를 쓰게 했다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
