<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-16T14:50:00Z — [unit u35-bedrock-client] 포트·가짜 클라이언트·실패 코드 다섯·카드 실패 문구는 U33에 이미 있다. 그래서 U35는 그 자리에 실제 구현을 넣고 주변을 만든다. 주변은 설정, 비용, 안내, 로그, README다. 동의 화면의 계정 확인(`accountId`)은 U36 FD가 방법을 정하는 항목이라(unit-of-work U36 메모), U35는 `crossRegion`만 채운다.
- 2026-11-16T14:50:00Z — [unit u35-bedrock-client] 요청자 답은 Q1~Q3 모두 A다.
  - Q1: 자격 증명은 설정의 프로필 하나에서만 얻는다.
  - Q2: 아는 모델 id는 이름으로 보인다.
  - Q3: 모델은 제안 입력란에 꼴 검사를 둔다.
  - Q1은 기본 프로필이 관리자 권한이라는 참고 자료 1.1의 사실에서 나온 질문이다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-16T15:30:00Z — [unit u35-bedrock-client] 자문 검토는 READY였다(Major 2·Minor 9). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) BR351.1: 프로필 공급자를 명시로 넘긴다. Bedrock API 키 환경 변수(`AWS_BEARER_TOKEN_BEDROCK`), 엔드포인트 재지정 환경 변수, `AWS_PROFILE`도 쓰지 않는다. 시험 판정에 이 경우를 더했다. 공급자 패키지는 의존 하나의 일부로 NFR 설계에 넘긴다. 명시 공급자를 못 받는 후보는 탈락이다.
  - (2) 새 BR352.3: U36 전에는 실제 모드가 꺼져 있다(`enabledFor('real')` 거짓). 실패·비용·설정 링크는 가짜 포트·가짜 SDK로 시험한다.
  - Minor 반영:
    - 빈 프로필의 횟수는 U36 권고로 넘겼다.
    - 키 꼴은 40자 이상이면서 세 종류를 섞은 글로 좁혔다.
    - 리전 접두는 2~4자다. PUT 본문의 일부만 오면 나머지는 저장값이다. `default`는 거절한다.
    - 시간 초과 판정은 하나로 정했다. 오류 이름 표를 두고, 가드레일·걸러짐은 refusal이다. 한 번의 생성은 한 번 보낸다.
    - 캐시 항목은 버전 2다. 버전 1은 null로 읽는다. 작업은 시작 때 설정을 끝까지 쥔다. 접두별 단가는 NFR 설계에 넘겼다.
    - `errorName`은 꼴을 제한하고, 로그에는 싣지 않는다.
    - NFR 입구 조건(권한 하나, 기본 모델 id)을 적었다. README 판정은 ARN 꼴로 좁혔다.
    - 설정은 문 파일 하나로 가져온다. 안내에 모델 접근 허용을 더했다. `crossRegion` 지역 프로필은 U36에 넘겼다.
    - traceability target을 고쳤다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-16T14:50:00Z — [unit u35-bedrock-client] 접근 권한 거부(`bedrock:InvokeModel` 없음)는 계약대로 `service-error`다. 다만 그 안내 글에 권한·리전 확인 한 줄을 더했다. 코드를 하나 더 만들면 계약 C50·C54가 바뀐다.
- 2026-11-16T15:30:00Z — [unit u35-bedrock-client] 검토는 `errorName`을 로그에 실어도 된다고 봤다. 그래도 싣지 않기로 했다. project.md Forbidden이 바깥 모델 호출 로그에 "토큰 수·비용·결과 코드만" 남기라고 적었기 때문이다. 대가가 있다. 권한 거부와 스로틀링이 로그에서 둘 다 `service-error`로만 보인다. 넣으려면 요청자가 먼저 그 규칙을 고쳐야 한다.
- 2026-11-16T15:30:00Z — [unit u35-bedrock-client] 프로필 이름 `default`를 직접 넣는 것도 거절한다(Q1 A, 팀 관행). 기본 프로필을 전용 최소 권한 프로필로 쓰는 사람은 막히지만, 관리자 기본 프로필로 부를 위험이 더 크다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-16T14:50:00Z — [unit u35-bedrock-client] 빈 프로필로 끝난 `credentials`는 보내기 전 실패다. 그런데 계약은 다섯 코드를 '보낸 호출의 실패(횟수에 셈)'라고 적었다. 횟수에 셀지는 U36 검사 순서가 다시 본다.
- 2026-11-16T15:30:00Z — [unit u35-bedrock-client] NFR 설계로 넘긴다.
  - 입구 조건 둘: 명시 공급자를 받고 토큰·엔드포인트 환경 변수를 끌 수 있는가, 권한 하나와 기본 모델 id를 그대로 받는가.
  - 자격 증명 공급자 패키지가 직접 의존 둘째가 되면 요청자에게 묻는다.
  - 그 밖에 정할 것: 다시 보내기, SDK 오류 이름 목록, 접두별 단가.
  - U36 FD로 넘긴다: 빈 프로필의 세는 규칙, 지역 추론 프로필의 동의 문구.
