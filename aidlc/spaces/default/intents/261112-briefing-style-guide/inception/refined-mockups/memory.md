<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T11:22:25Z — 러프 목업이 없어(classic) 스토리·요구사항과 지금 화면 코드(Dashboard·SpaceDetailPage·SummaryTab, "표로 보기" 다섯 곳)에서 바로 그렸다. 직전 인텐트처럼 FD 열린 질문 가운데 화면 모양을 정해야 하는 것만 물었다(Q1~Q7).
- 2026-11-12T11:22:25Z — 스타일 가이드의 "17개 화면"이 무엇인지 문서에 목록이 없어(스토리 검토 R-04), 경로 15개에서 인텐트 상세를 탭 다섯으로 나눈 19곳으로 읽고 mockups.md 0.1에 적었다. 다르면 Build and Test가 이 목록을 기준으로 맞춘다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-12T11:22:25Z — ASCII 그림의 막대·농도를 처음에 블록 문자로 그렸다가 `#`·숫자로 바꿨다(ASCII 규칙). ▲▼✓● 같은 기호는 SG-20·24가 정한 화면 글자 그대로라 남겼다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T11:22:25Z — 스토리 검토 R-01·R-02·R-06을 이 단계에서 화면 모양으로 받았다: "다시 만들기"는 Q6 A, 실패는 다섯 상태("그 밖의 서비스 오류" 추가), 검사 순서와 캐시의 가명 저장은 interaction-spec 1.5에 설계안으로 적었다. 서버 규칙 확정은 FD 몫으로 남겼다.
- 2026-11-12T11:22:25Z — 모든 문장이 버려진 브리핑에서는 데이터가 같아도 "다시 만들기"를 켜 두었다. Q6 A의 "같으면 꺼짐"은 쓸 수 있는 브리핑이 있을 때의 규칙으로 읽었다. FD가 FR3.5와 맞춰 확인한다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T11:22:25Z — 대시보드의 "자세한 숫자 (9)"를 히어로 "표로 보기" 표에 합친다고 그렸다. 합칠 수 없는 숫자가 있는지 FD가 확인한다.
