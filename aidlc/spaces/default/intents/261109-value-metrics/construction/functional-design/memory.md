<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-10T15:00:00Z — [unit u28-visual-polish] 화면 훑기로 결정 종류·페이즈·플러그인 색은 이미 전 화면이 공용 변수로 그림을 확인 — 단위 정의의 "로컬 참조 치환"은 할 것이 없어 합격 시험 고정으로(Q1 A). 요청자는 빈 상태를 필수 3자리 + 자주 보는 표 8곳(Q3 B)으로 넓힘 — 묶음 몫 어림(약 1.2~1.5KB)이 몫을 넘어 빈 상태 부품·문구를 처음부터 지연 묶음 `empty-states`로(대체 문구 = 지금 문구). 검토 지적으로 에이전트 9색에 "모델 9색과 ΔE ≥ 20, 서로 ΔE ≥ 10" 기준을 더하고 토큰 구간 제한을 풂(21~30번 일부가 모델 색과 ΔE 3.7~5.8), 값 겹침 두 곳(그래프 사람 레인 `#c33d69` = 인셉션, 설정 스위치 `#2ea597` = 컨스트럭션)은 시험 허용 목록 + 범위 밖 목록으로.
- 2026-11-10T01:45:00Z — [unit u26-trace-before] R-11 위임대로 요청자에게 묻지 않고 FD가 확정: "추적 기록" = 코드 생성 추적 파일(U20 not-yet과 같은 신호), 판정 = 완료+기록 있음+추적 기록 없음 → before-tracing, 값 이름 = `before-tracing`(배지 "Before tracing"과 동일 단어). 넓은 정의(모든 기록)는 실측 사례를 영원히 도입 전으로 만들 수 없어 AC6.2.1과 충돌하므로 기각.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-10T11:20:00Z — [unit u25-report-chips] 단위 정의·도메인 설계의 "히어로 지렛대·델타 값은 U23(C40)에서"를 요청자 승인(Q1 A)으로 바꿈 — 히어로 응답(C19)에 지표별 선택 필드 `delta`를 더하고 지렛대 문구는 히어로 응답의 사람 차례 분자·분모(같은 원천·같은 창)로 계산. U23의 `leverage.delta`는 응답에 남고 히어로만 쓰지 않음.
- 2026-11-10T11:20:00Z — [unit u25-report-chips] 목업 1절의 "보조 영역 2줄(문구+칩)"은 실측(카드 132px + 칩 22px ≈ 156px > 상한 144px)으로 불가 — 요청자 승인(Q2 A)으로 칩을 큰 숫자 옆 같은 줄에 둠(높이 변화 0).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-10T11:20:00Z — [unit u25-report-chips] 히어로 비교 창을 U23 지렛대의 "직전 꽉 찬 8주"가 아니라 "8주 앞 같은 시점까지의 8주"로 정함(BR231.1) — 지금 주가 덜 지난 현재 창과 꽉 찬 직전 창을 비교하면 합계 지표(비용)가 주초마다 줄어든 것처럼 보이는 편향을 없앰. 대가는 서버가 비교 창의 마지막 주도 매 요청 다시 계산해야 한다는 것(캐시 분할은 NFR 설계).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-10T11:45:00Z — [unit u25-report-chips] 검토 READY(Major 2·Minor 5) — 판정 전에 추가 질문 Q5~Q7(전부 A)로 반영: 비교 창은 "8주 앞 같은 시점(비용은 같은 날짜)까지"로 확정, 비율 카드는 %p(Delta `unit` 선택 필드·DeltaChip %p 표기), 칩 배치는 히어로 값 옆(기간은 기간 줄로)·보고 보조 줄(136→142px). 남은 넘김: U23 BR216.1·216.2와 계약 C40 열린 항목의 정정 메모, 계약 요약의 C19·C44·예외 목록 갱신(코드 생성), AC10.3.1이 히어로 지렛대 문구에 적용되지 않음(Build and Test 요약), 최악 폭·U18 (a) 판정의 실측 확인(NFR).
- 2026-11-10T01:45:00Z — [unit u26-trace-before] 실측 사례(starter-kit-polish 류)가 정말 코드 생성 추적 파일이 없는 모양인지는 요청자의 실제 데이터에서만 확인 가능 — 가정으로 두고, 어긋나면 R-11 지정대로 FR6.1 표시 완화로만 다루고 요구 충돌을 보고한다.
- 2026-11-09T15:09:25Z — [unit u22-value-kit] 검토 READY의 열린 지적 4건(Major 1): pct 부호 규약(어댑터 change×100은 음수 가능 — "▼ --52%" 위험)·반올림 책임·pct 누락/0% 표기, 상태 문구 ko·en 키, 형식 함수 경계 입력(음수 센트·KRW 소수 자릿수·24h 표기), AC5.2.2 사유에 C47 경로 보완. **이 단위의 코드 생성 계획에서 전부 확정해 계획 승인으로 받는다** — pct는 부호 있는 값+칩이 정수 반올림(half-up)+절댓값 표기(기호가 방향 전달), 누락 시 기호+글자만, 반올림 0은 "0%" 그대로가 초안.
