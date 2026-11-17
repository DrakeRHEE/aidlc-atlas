<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T03:30:00Z — [unit u35-bedrock-client] AWS 자원을 만들지 않으므로 IaC는 두지 않았다. 요청자가 손으로 준비하는 것은 README가 안내한다. IAM 세 부분 정책, 전용 프로필, 모델 접근, 호출 로깅 확인이다. 이것은 인프라 명세 2절에 적었다. 앱을 AWS에 배포하는 일이 아니라는 팀 관행 Deployment를 그대로 읽었다. 질문은 두지 않았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T04:00:00Z — [unit u35-bedrock-client] 자문 검토는 READY였다(Major 2·Minor 4). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 계정 번호는 기억 대신 도구로 막는다. `.gitignore`에 세 줄을 더한다. 참고 자료 파일 경로, `.aidlc-scratch/`, `.DS_Store`다. 참고 자료 파일은 요청자의 것이라 내용은 고치지 않고, 그 줄은 코드 계획 승인 때 보인다. 추적 파일 전체를 훑는 `no-account-ids.test.ts`도 둔다. 지금 추적 파일은 0건이다(`git grep`).
  - (2) traceability에 빠진 NFR ID 열을 더했다. 모니터링 표 줄에도 ID를 붙였다.
  - Minor:
    - U34 CI 재실행에 기다리는 법을 적었다. 푸시 금지, 결제 미수정이면 U35를 커밋하지 않고 기다림, 빨강이면 CI fixes 먼저다.
    - 진입 판정선 숫자 705,047B를 적었다.
    - 표지를 고르는 기준 넷을 정했다.
    - 문서 시험 파일 경로를 적었다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T03:30:00Z — [unit u35-bedrock-client] CI 설정은 바꾸지 않는다. 새 의존은 `npm ci`로 들어오고, 실제 SDK 시험은 처리기 주입이라 네트워크가 필요 없다. 대가가 있다. CI는 실제 Bedrock과의 호환을 증명하지 못한다. 본문 버전·`output_config` 조합이 그렇다. 그것은 Build and Test 수동 1회의 몫이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T03:30:00Z — [unit u35-bedrock-client] U35 커밋 전에 U34 CI(43884964850)를 다시 돌려야 한다. 요청자의 GitHub 결제 수정이 먼저다.
