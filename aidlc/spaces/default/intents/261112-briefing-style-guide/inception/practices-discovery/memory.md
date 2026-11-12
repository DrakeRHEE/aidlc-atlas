<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T10:10:00Z — 다시 돈 단계라 team.md의 확정 관행을 기준선으로 이었다. 숫자만 최신 실측으로 바꿨다(경로별 기준 48곳, 시험 358파일 2,203개·끝-끝 161개, 경계 메시지 41개, perf 6파일, 진입 CI 708,832B, 시연 태그 v0.5.0). 질문은 이번에 처음 들어오는 것(실행 의존·외부 모델·AWS 자격 증명·스타일 토큰) 11개로 좁혔다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-12T10:10:00Z — 요청자가 두 곳에서 추천과 다르게 골랐다. Q3 B: 실제 Bedrock 호출 1회는 샘플이 아니라 요청자가 고른 실제 데이터 사실 묶음(가명)으로 한다. Q4 B: AWS 자격 증명·프로필은 금지 규칙 없이 배포 관행으로만 둔다. Q3 B에는 회사 데이터 외부 전송 허용 확인이 선행 조건으로 붙는다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T10:10:00Z — 외부 전송 원칙은 두 줄(원문 전송 금지, 로그에 원문 금지)만 영구 금지 규칙으로 올렸다(Q6 B). 기본 꺼짐·동의 화면·가명 기본은 기능 설계의 열린 질문이라 이번 요구사항으로 남겼다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T10:10:00Z — Q3 B의 선행 조건(회사 데이터를 Bedrock에 보내도 되는지)이 확인되지 않으면 샘플로 대신할지, 수동 확인을 미룰지는 아직 정하지 않았다. 요구사항 단계나 Build and Test 직전에 요청자에게 다시 묻는다.
