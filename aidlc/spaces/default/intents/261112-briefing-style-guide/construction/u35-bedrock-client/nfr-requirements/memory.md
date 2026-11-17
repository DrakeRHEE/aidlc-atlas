<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T00:20:00Z — [unit u35-bedrock-client] 요청자 답은 Q1 A, Q2 A다.
  - Q1 A: 기본 effort·토큰 상한·시간 제한은 실제 호출 없이 문서와 토큰 실측으로 정한다. 시간 제한은 60초로 시작하고, Build and Test 1회로 확인한다.
  - Q2 A: 프로필 공급자 패키지는 직접 의존 둘째로 허락한다. 조건은 트리에 이미 있는 같은 판, 새 설치 0개, 서버 전용이다.
  - Q1은 요구사항 NFR10("샘플 사실 묶음으로 실측")과 팀 관행(실제 호출은 B&T 1회)이 부딪쳐서 물었다. Q2는 FD 검토 Major 1에서 나왔다.
- 2026-11-17T00:20:00Z — [unit u35-bedrock-client] FD Q1 A가 FR4.4·NFR2의 "SDK 기본 체인"을 좁혔다. 그런데 FD 단계에서 요구사항 변경 메모를 남기지 않았다. 그래서 이 단계에서 requirements.md FR4 절에 변경 메모를 더했다. team.md Deployment의 같은 문장은 인텐트 끝 learnings에서 맞춘다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T01:10:00Z — [unit u35-bedrock-client] 자문 검토가 NOT-READY였다(Major 3·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) NFR9.351: 바깥 호출을 두 겹으로 막는다. 하나는 주입이고, 하나는 새 도우미 `no-network.ts`다. 도우미는 fetch·http·https·net·tls 다섯 길을 막고 루프백은 통과시킨다. 도우미 자체도 시험한다. 서버 프로젝트 전체로 넓힐지는 NFR 설계가 정한다.
  - (2) NFR2.351·2.352: 가짜 SDK 대신 실제 SDK에 요청 처리기를 주입해 서명된 요청을 가로챈다. 지어낸 설정 파일과 환경 변수로 서명 방식·접근 키 id·호스트를 확인한다.
  - (3) NFR6.355: 깨진 섹션은 지금 `sections.ts` 규칙을 따른다. 이름을 바꿔 보관하고, warn 줄을 남기고, 섹션 전체를 기본값으로 둔다. 꼴 밖·키 꼴 필드도 깨진 것으로 본다.
  - Minor:
    - 로그의 기존 계측값 근거를 고쳐 적었다.
    - ARN 꼴은 공식 문서로 확인하고 출처를 적게 했다.
    - 설정 읽기 횟수와 동적 가져오기를 판정하는 방법을 정했다(세는 가짜, 불러오기 주입과 ESLint).
    - 표지 검사를 모든 JS로 넓히고, 새 청크를 목록에 더한다.
    - 선택 기준에 필수와 비교를 나누고 다시 보내기를 더했다.
    - 뒤 단위 위험 한 줄을 더했다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T00:20:00Z — [unit u35-bedrock-client] U35는 뒤 단위 몫 표에 진입 몫이 없다. 그래서 공용 여유(약 3,430B)에서 판정선 +300B를 정했다(NFR8.351). 기대값은 +150~300B로 작고, 뒤 단위 몫(합 1,428B)을 침범하지 않는다. 그래서 요청자에게 묻지 않았다. 넘으면 청크로 옮기거나 묻는다.
- 2026-11-17T00:20:00Z — [unit u35-bedrock-client] 스로틀링도 다시 보내지 않는다(NFR6.353). 다시 보내면 비용과 U36의 보낸 호출 수가 어긋난다. 대가는 일시적 스로틀링에서도 요청자가 [다시 시도]를 눌러야 한다는 것이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T00:20:00Z — [unit u35-bedrock-client] NFR 설계로 넘긴다. 클라이언트 표(후보 × 기준 여섯)를 만들고, 공급자 패키지 조건 셋은 `npm ls`와 lock 차이로 확인한다. 정할 것은 다음과 같다.
  - 토큰 인증·엔드포인트 환경 변수를 끄는 방법
  - 다시 보내기를 끄는 방법
  - SDK 오류 이름 목록
  - 토큰 세는 방법과 상한 값
  - 단가 원천과 접두별 단가
  - 설정 청크 한도
  - `bedrock-client.ts`를 경로 목표에 넣을지
