<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] 질문은 두지 않았다. 클라이언트는 NFR 요구의 기준 일곱으로 정해졌다.
  - Mantle은 탈락했다(2). Anthropic 공식 문서상 모델 id가 `anthropic.claude-opus-5-5`이고 IAM이 `bedrock-mantle:CreateInference`라서 FD와 다르다.
  - `@aws-sdk/client-bedrock-runtime`은 기준 여섯을 모두 맞췄다. 새 패키지 27개, audit 0건이다. 공급자 패키지는 새 패키지 0개로 Q2 A 조건을 맞춘다.
  - effort·상한·시간 제한은 Q1 A대로 문서와 실측으로 정했다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] 실측을 위해 `.aidlc-scratch/`에 셋을 만들었다. 측정 스크립트 하나(`measure-pack.mts`, 파일 도구로 씀)와, lock 전용 해석 폴더 둘(`dep-probe-aws`·`dep-probe-anthropic`, 각 `package.json`·`package-lock.json`)이다. 모두 커밋하지 않는다. `npm install --dry-run`은 프로젝트 파일을 바꾸지 않았다(`git status`로 확인).
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] 구조화 출력 스키마는 지원 부분집합으로 줄여 보낸다(`toWireSchema`). 문서에 따르면 `minLength`·`maxLength`·복잡한 배열 제약은 지원하지 않고, InvokeModel은 SDK의 자동 정리가 없다. 지운 제약은 BriefingVerifier가 그대로 검사한다. FD BR352.2의 'C56 JSON 스키마의 구조화 출력'을 이렇게 읽었다.
- 2026-11-17T03:10:00Z — [unit u35-bedrock-client] 자문 검토는 READY였다(Major 2·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 인증 고정은 세 겹이다. sigv4만 돌려주는 `httpAuthSchemeProvider`, 늘 던지는 `token`, 순서다. 공급자 오류는 고정 이름 `BriefingCredentialsError` 하나로 바꾼다. 실패 경로 시험을 더했다. 하나는 없는 프로필에 토큰 환경 변수가 있는 경우, 하나는 SSO 만료다. 둘 다 처리기 0회에 `credentials`다. (가)의 정확한 모양은 코드 생성이 설치된 SDK를 읽고 맞춘다.
  - (2) `guardrail_intervened`·`content_filtered`도 refusal이다(FD BR353.1 첫 줄).
  - Minor:
    - 스키마는 허용 목록 방식이다.
    - 클라이언트는 은퇴 뒤 진행 중인 호출이 끝나면 `destroy`한다.
    - 차단 도우미에 http2, `Socket.prototype.connect`, dns를 더했다.
    - 서버 전용 표지는 `SERVER_ONLY_TEXTS`로 따로 두고 설치 뒤 확인한다. 공용 청크도 함께 본다.
    - 설정 서버 파일은 `briefing/` 폴더에 둔다. 그래서 순수 목록에 이름만 더하면 된다.
    - 토큰 어림의 비는 B&T에서 기록한다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] Anthropic 문서는 새 코드에 Mantle을 권한다. 그래도 bedrock-runtime InvokeModel을 골랐다(ADR-U35-1).
  - 이유: FD(`global.` 추론 프로필, 권한 하나)와 크기(27 대 106)
  - 대가 1: 본문의 `anthropic_version`(`bedrock-2023-05-31`)과 `output_config`의 조합을 Build and Test 1회가 처음 증명한다.
  - 대가 2: Anthropic SDK의 타입과 도우미를 쓰지 않는다.
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] 단가 원천은 Anthropic 가격표다. AWS 가격 페이지의 Claude 표는 가져오지 못했다. Bedrock 단가와 다를 수 있어 화면은 늘 '추정'이다. Build and Test 때 요청자가 청구 화면과 비교한다.
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] 출력 상한을 16,000으로 했다. U33 가짜 값은 2,000이었다. Opus 5.5는 thinking이 같은 상한을 쓰므로 2,000이면 잘린다. 대가는 최악 비용 48센트/회다. 횟수 상한(U36)이 묶는다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] Build and Test 1회에서 확인할 것은 넷이다.
  - (1) InvokeModel 본문(`anthropic_version` + `output_config`)이 400 없이 받아지는가
  - (2) 걸린 시간이 60초 안인가
  - (3) effort `medium`의 품질과 토큰
  - (4) 추정 비용과 Bedrock 청구의 차이
- 2026-11-17T02:30:00Z — [unit u35-bedrock-client] 네트워크 차단 도우미를 서버 프로젝트 전체로 넓히는 일은 deferred-backlog 후보다. U36이 다시 본다. 유럽 주권 클라우드 같은 다른 파티션의 엔드포인트 이름 규칙도 확인하지 못했다.
