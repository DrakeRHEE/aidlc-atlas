<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-16T11:30:00Z — [unit u34-briefing-privacy] 코드를 조사해 보니 U33 사실 묶음에는 사람 값이 아예 없다(BR331.6). 계약 C55에는 `person` 대상과 '사람 N'이, C51에는 `pseudonymCount`가 이미 적혀 있다. 그래서 '가명으로 바꾼다'를 '어떤 사람 사실을 넣을지'의 문제로 읽고 Q1로 물었다. 요청자가 A(사람별 사람 결정 수)를 골랐다.
- 2026-11-16T11:35:00Z — [unit u34-briefing-privacy] 응답 검증(U33 `numbers.ts`)은 '사람 3'의 3도 문장 숫자로 읽는다. 그래서 가명 글자를 가리는 규칙(BR348.1)을 고를 것 없는 규칙으로 두고, 질문하지 않았다.
- 2026-11-16T11:40:00Z — [unit u34-briefing-privacy] 원래 라벨에 '사람 3명' 같은 글이 있으면 화면이 잘못 되돌릴 수 있다. 그래서 정리 2단계에서 그 꼴의 공백을 지워 끊는다(BR342.1, BR347.2).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-16T11:45:00Z — [unit u34-briefing-privacy] 단위 경계가 넓어졌다: BriefingVerifier(가명 가림), 지시문(가명 줄, `u34-1`), BriefingScreens(안내 한 줄), main.ts(U3 사람 문). `unit-of-work.md` U34 줄과 정의에 변경 메모를 남겼다. C50에 `pseudonymsKept?`를 더하는 변경 메모를 `contract-summary.md`에 남겼다(Q5 A).
- 2026-11-16T11:55:00Z — [unit u34-briefing-privacy] 검토는 READY였다(Major 2·Minor 7). 판정 뒤 모두 반영했다(Guard Policy off).
  - (Major R-01) '결정 필요 행 제목은 묶음에 없다'는 틀렸다. `decision-pending` 특이점의 대상 라벨로 이미 나간다. 요구사항 FR2.2·AC2.2.2~AC2.2.4가 이 제목을 허용 목록 글로 보고 시험하라고 하므로, 묻지 않고 계속 싣는다. 대신 BR342·BR346을 거치게 하고 시험 표본에 넣었다.
  - (Major R-02) 해시가 번호와 사람의 대응을 담지 않아, 매핑을 고치면 같은 해시에서 이름이 뒤바뀔 수 있었다. 해시 입력에 `people` 칸(번호 순서 personKey 목록의 SHA-256)을 더했다. 이 칸은 보내는 묶음에는 없다.
  - Minor 반영:
    - 조각 목록(사람 조각은 필터·2차 치환 밖)
    - 가명 경계 자르기
    - 라틴 이름은 3글자와 낱말 경계, 대소문자는 ASCII만 접음
    - 마크업은 지우고 나머지는 공백
    - 가명표 상한을 400으로 하고, 찾기도 '씀'으로 셈
    - 모르는 이메일 꼴은 "-"
    - 사람 문은 구조 타입

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-16T11:30:00Z — [unit u34-briefing-privacy] 이름 치환은 낱말 경계를 따지지 않는다. 그래서 2글자 이름이 다른 낱말 안에서도 가려질 수 있다(Q2 A). 개인정보를 먼저 지키려고 받아들였다. 화면 근거 라벨은 되돌려 보인다.
- 2026-11-16T11:30:00Z — [unit u34-briefing-privacy] 가명표가 메모리에 없는 이전 브리핑은 가명을 그대로 두고 안내 한 줄을 보인다(Q5 A). 다른 묶음의 가명표로 되돌리지 않는다. 가명표를 디스크에 쓰지 않는다는 ADR-006을 지키려는 것이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-16T11:45:00Z — [unit u34-briefing-privacy] 브리핑 하나를 만들 때마다 U3 사람 목록 색인을 읽는다. 그 시간과 크기, 그리고 안내 문구 한 쌍의 청크 바이트는 NFR 요구가 잰다.
