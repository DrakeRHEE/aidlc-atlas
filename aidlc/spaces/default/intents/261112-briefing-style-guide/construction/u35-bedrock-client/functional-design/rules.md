# 업무 규칙 — U35 u35-bedrock-client

> 입력:
> - `functional-design-questions.md`(Q1~Q3 모두 A), `entities.md`
> - `inception/units-generation/unit-of-work.md`(U35 정의)
> - `inception/user-stories/stories.md`
>   - US3.5 AC3.5.1~AC3.5.4
>   - US3.6 AC3.6.1~AC3.6.3
>   - US4.3 AC4.3.1~AC4.3.5
>   - US4.5 AC4.5.1~AC4.5.2
> - `inception/requirements-analysis/requirements.md`(FR3.6, FR3.8, FR4.4, FR4.6, FR4.7, NFR2, NFR7, NFR10)
> - `inception/domain-design/components.md`(BedrockGateway, BriefingService, BriefingSettingsStore, BriefingScreens)
> - `inception/contract-design/contract-summary.md`(C50·C53·C54)
> - 참고 자료 `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md` 1장
> - 지금 코드
>   - `src/server/u11-briefing/briefing/{port,fake-port,service,prompt}.ts`
>   - `src/server/app-settings/secret-guard.ts`
>   - `src/web/u11-briefing/briefing/{BriefingCard.tsx,briefing-messages.ts}`
>   - `src/web/u2-ingestion/SettingsPage.tsx`
>   - `eslint.config.js`(Bedrock 가져오기는 `bedrock-client.ts` 한 파일만)
>
> 이 단위는 가짜 포트 자리에 실제 클라이언트를 넣는다. 그리고 그 주변(설정, 비용, 실패 안내, 로그, README)을 만든다. 켜짐·동의·미리보기·상한·샘플은 U36이다. 시험은 가짜 클라이언트만 쓴다. 실제 호출 확인은 Build and Test의 수동 1회뿐이다(팀 관행 Q3 B).

```yaml
rules:
  # BR351 — 자격 증명 (US4.3, Q1 A)
  - id: BR351.1
    statement: 자격 증명은 설정의 프로필 이름 하나에서만 얻는다.
    category: constraint
    applies_to: BedrockGateway 실제 구현(`bedrock-client.ts`)
    trigger: 호출을 만들 때마다
    logic: |
      - 공유 설정·자격 증명 파일에서 그 프로필 이름 하나를 읽는 공급자를 클라이언트에 **명시해서** 넘긴다. 그 프로필에 걸린 SSO·credential_process·assume-role은 된다.
      - 그 밖의 자격 증명·토큰 원천은 쓰지 않는다. 다음이 모두 여기에 든다.
        - 환경 변수 키: `AWS_ACCESS_KEY_ID`·`AWS_SECRET_ACCESS_KEY`·`AWS_SESSION_TOKEN`
        - Bedrock API 키 환경 변수: `AWS_BEARER_TOKEN_BEDROCK`. 서명 대신 이 토큰을 쓰는 인증 방식도 쓰지 않는다.
        - 기본 프로필(`default`)과 `AWS_PROFILE`
        - 인스턴스·컨테이너 메타데이터
      - 엔드포인트 재지정 환경 변수(`AWS_ENDPOINT_URL`, `AWS_ENDPOINT_URL_*`)와 설정 파일의 엔드포인트도 쓰지 않는다. 요청은 설정 리전의 기본 Bedrock 엔드포인트로만 간다.
      - 그래서 셸이나 기본 프로필에 관리자 권한이 있어도 앱은 지정한 최소 권한 프로필로만 부른다(참고 자료 1.1). 앱 설정에는 키 값이 없다(FR4.4).
      - 클라이언트의 `profile` 같은 설정 하나만으로는 모자랄 수 있다. 그 기본 체인이 환경 변수나 메타데이터로 넘어갈 수 있기 때문이다. 그래서 공급자는 명시로 넘긴다. 공급자와 인증 방식을 고정하는 방법은 NFR 설계가 고른 의존의 실제 코드를 읽고 정한다.
      - **NFR 설계 입구 조건:**
        - 명시 공급자를 받지 못하거나 토큰·엔드포인트 환경 변수를 끌 수 없는 후보 클라이언트는 탈락이다.
        - 프로필 공급자가 별도 패키지에 있으면, 그 패키지는 "서버 전용 의존 하나"의 일부로 다룬다. 크기·`npm audit`·대안을 함께 재고, ESLint Bedrock 경계(`BEDROCK_MODULES`)와 진입 금지 문자열(`ENTRY_FORBIDDEN_TEXTS`)에 넣는다.
        - 직접 의존이 둘이 되면 NFR 설계에서 요청자에게 묻는다(팀 관행 "실행 의존은 허락한 것만", Q1 A).
    violation: "가짜 공급자 시험. 다음 네 환경 변수가 모두 설정돼 있어도 결과가 같아야 한다: 환경 변수 키, `AWS_BEARER_TOKEN_BEDROCK`, `AWS_PROFILE=default`, `AWS_ENDPOINT_URL`·`AWS_ENDPOINT_URL_BEDROCK_RUNTIME`. 확인할 것은 셋이다. 클라이언트에 넘긴 공급자가 설정의 프로필 이름 하나를 읽는다. 요청은 서명 방식이고 토큰 머리가 없다. 엔드포인트는 설정 리전의 기본 엔드포인트다. 코드 검토로는 기본 체인 함수를 부르지 않는지 본다."
    source: AC4.3.1, FR4.4, Q1 A
  - id: BR351.2
    statement: 프로필 이름이 비었거나 없는 프로필이면 자격 증명 오류다.
    category: validation
    applies_to: BedrockGateway, BriefingService
    trigger: 호출을 만들 때
    logic: "프로필 이름이 빈 글이면 SDK를 부르지 않고 `credentials`로 끝낸다. 보내기 전 실패라 사용량이 없다. 이 경우를 횟수에 셀지는 이 단위가 정하지 않는다. U36에 넘기는 권고는 이렇다. U36 검사 순서의 보내기 전 단계에 '프로필 이름 빔 → 보내지 않음'을 넣고, 그 결과가 `credentials` 안내인지 `blocked`인지를 U36 FD가 C50의 세는 규칙과 함께 정한다. 그러면 이 경로는 U36 검사를 지나온 뒤에도 막는 방어용으로만 남는다. 없는 프로필, 만료된 SSO, 자격 증명을 못 얻은 경우도 `credentials`다. 화면은 설정으로 가는 안내를 보인다(BR357.2)."
    violation: 시험(빈 프로필 → credentials·SDK 호출 0회, 없는 프로필을 흉내 낸 공급자 오류 → credentials)
    source: AC4.3.4, Q1 A

  # BR352 — 요청 모양 (US3.6, US4.3, C54)
  - id: BR352.1
    statement: 모델 설정은 요청 때마다 설정과 고정 값으로 만든다.
    category: policy
    applies_to: BriefingService
    trigger: GET·POST /briefings마다
    logic: "`modelId`·`region`·`profileName`은 지금의 BriefingSettings에서 온다. `effort`·`maxInputTokens`·`maxOutputTokens`·`timeoutMs`는 NFR 설계가 정한 고정 값이다. 캐시 키의 `modelId`는 이 값이다(ADR-005). 그래서 모델을 바꾸면 새 브리핑이 된다. 작업은 시작할 때 만든 모델 설정을 쥐고 끝까지 쓴다. 지금 서비스가 완료 때 `options.model`을 다시 읽는 자리(응답의 `model`, 캐시 항목)도 작업이 쥔 값으로 바꾼다. 그래서 진행 중에 설정이 바뀌어도 그 작업의 모델·비용·키가 서로 맞는다. 샘플 모드는 설정이 없고 U36의 고정 샘플을 쓴다."
    violation: 서비스 시험(설정을 바꾸면 키의 modelId가 바뀜, 같은 설정이면 같은 키, 작업 중에 설정을 바꿔도 끝난 항목의 model·비용은 시작 때 값)
    source: AC4.3.5, C53, ADR-005
  - id: BR352.3
    statement: U36이 켜짐·동의를 넣기 전에는 실제 모드에서 브리핑이 꺼져 있다.
    category: constraint
    applies_to: server-entry(`main.ts`), BriefingService `enabledFor`
    trigger: 앱이 시작할 때
    logic: "U35는 실제 포트와 설정 저장소를 서비스에 넘긴다. 그러나 `enabledFor('real')`은 거짓 그대로 둔다(지금 `fakeBriefingPolicy`). 켜지면 프로필을 넣는 순간 동의·미리보기·상한 없이 사실 묶음이 나가기 때문이다(AC4.1.x는 U36 몫). 그래서 U35 구간의 실제 모드 카드는 지금의 꺼짐 안내다. 실패 안내·비용·설정 링크는 가짜 포트·가짜 SDK의 서비스·화면 시험으로 확인한다. 설정 화면의 브리핑 부분(BR357.3)은 U35부터 보이고 저장된다. 저장해도 호출은 일어나지 않는다. 켜는 일은 U36이 동의와 함께 한다."
    violation: "서비스·시작 시험: 실제 모드에서 설정을 저장해도 `enabledFor('real')` 거짓, 실제 포트 호출 0회. 시험 전용 가짜 환경 변수(U33)는 그대로"
    source: AC4.1.1(U36), FR4.1, 도메인 설계 검토(U35 검토 Major 2)
  - id: BR352.2
    statement: 요청은 고정 지시문과 데이터 칸의 사실 묶음, 구조화 출력, 명시한 effort, 출력 토큰 상한, 시간 제한을 싣는다.
    category: policy
    applies_to: BedrockGateway 실제 구현
    trigger: 호출마다
    logic: "지시문(U33/U34 `prompt.ts`)은 시스템 자리에, 사실 묶음 JSON은 사용자 데이터 자리에 따로 싣는다(AC2.2.4). 둘을 한 글로 합치지 않는다. 출력은 C56 JSON 스키마의 구조화 출력이다. effort를 명시한다(NFR10). 출력 토큰 상한을 싣는다(AC4.4.5). 호출은 `timeoutMs`와 서비스의 감시 신호(`signal`, C54 변경)로 끊긴다. 리전은 설정의 리전이다. 추론 프로필 id(`global.` 등)는 그대로 모델 id로 넘긴다. **한 번의 생성은 한 번 보낸다.** SDK가 스스로 다시 보내면 U36이 세는 '보낸 호출' 수와 비용 기록이 어긋난다. 다시 보내기를 끌지, 횟수를 얼마로 할지는 NFR 설계가 정한다. 다시 보내기를 남긴다면 그 이유와 세는 방법을 함께 적는다. 클라이언트 종류와 요청 필드 이름은 NFR 설계가 고른 의존을 따른다. NFR 설계 입구 조건: 고른 클라이언트가 이 규칙과 BR355.1·BR359.1의 값을 그대로 받는지 확인한다. 값은 셋이다. 모델 id 꼴, 기본 모델 `global.anthropic.claude-opus-5-5`, 필요한 IAM 권한 `bedrock:InvokeModel` 하나. 받지 못하면 이 FD 규칙을 다시 연다."
    violation: "가짜 클라이언트 시험(요청의 시스템 자리 = 지시문, 데이터 자리 = 묶음 JSON, effort·출력 상한·스키마가 실림, 신호가 끊기면 timeout)"
    source: FR3.1, AC4.3.5, AC4.4.5, C54

  # BR353 — 결과 코드 (US3.6, FR3.8)
  - id: BR353.1
    statement: 실패는 다섯 결과 코드로 나뉜다.
    category: calculation
    applies_to: BedrockGateway 실제 구현
    trigger: 호출이 끝날 때
    logic: |
      | 상황 | 코드 |
      |---|---|
      | 응답의 멈춘 까닭이 거부(`refusal`)이거나 서비스가 내용을 막음(가드레일 개입, 내용 걸러짐). 내용을 읽기 전에 먼저 본다 | `refusal` |
      | 시간 제한이 원인임 — 아래 판정 하나 | `timeout` |
      | 자격 증명을 얻지 못하거나 서버가 자격 증명을 받지 않음 — 아래 이름 표 | `credentials` |
      | 응답 본문이 구조화 출력이 아님(JSON이 아님, 스키마 밖, 내용 없음). 멈춘 까닭이 출력 상한·문맥 창 초과·그 밖의 끝남이 아닌 것 | `invalid-output` |
      | 그 밖의 서비스 오류(스로틀링, 네트워크·연결, 접근 권한 거부, 모델 없음, 검증 오류, 5xx, 모르는 이름) | `service-error` |

      **시간 초과 판정 하나:** 오류를 받은 때에 서비스가 넘긴 신호(`timeoutMs` 타이머 또는 감시 신호)가 이미 끊겼으면 오류 이름과 상관없이 `timeout`이다. 서버가 모델 시간 초과를 이름으로 알린 경우(`ModelTimeoutException`)도 `timeout`이다. 그 밖의 SDK 소켓·연결 시간 초과는 신호가 살아 있으면 네트워크 오류로 보고 `service-error`다.

      **오류 이름 표:** 실제 SDK의 오류 이름 목록은 NFR 설계가 고른 의존의 코드에서 확정한다. 원칙은 이렇다.

      | 이름(예) | 코드 |
      |---|---|
      | 자격 증명 공급자 오류(`CredentialsProviderError`, `TokenProviderError`), SSO 만료 | `credentials` |
      | 서버의 인증 거절(`UnrecognizedClientException`, `InvalidSignatureException`, `ExpiredTokenException`, `ExpiredToken`) | `credentials` |
      | 권한 거절(`AccessDeniedException`) | `service-error`(C54 그대로) |
      | `ThrottlingException`, `ServiceQuotaExceededException`, `ResourceNotFoundException`, `ValidationException`, `ModelNotReadyException`, `ModelErrorException`, `InternalServerException`, `ServiceUnavailableException` | `service-error` |
      | 표에 없는 이름, 이름 없음 | `service-error` |

      출력 상한으로 잘린 응답은 `invalid-output`이다. 로그 줄의 `outputTokens`가 상한과 같아 숫자로 알 수 있으므로, 멈춘 까닭을 따로 싣지 않는다(BR358.1, project.md Forbidden). 접근 권한 거부(`bedrock:InvokeModel` 없음)는 계약대로 `service-error`다(C54). 그 안내 글은 권한·모델 접근·리전을 확인하라고 말한다(BR357.2). 구조화 출력이 통과해도 C56 모양 검사(BriefingVerifier)에서 형식 오류면 `invalid-output`이다(U33 그대로). 그래서 일부를 그리지 않는다(AC3.6.3).
    violation: "시험. 가짜 SDK가 각 상황을 흉내 내면 다섯 코드가 각각 나온다. 거부 응답은 내용이 있어도 refusal이다. 신호가 끊긴 뒤 온 오류는 이름과 상관없이 timeout이다. 이름 표의 각 줄이 표대로 나뉘고, 모르는 이름은 service-error다. 잘린 응답은 invalid-output이다."
    source: AC3.6.1, AC3.6.3, FR3.8, C54
  - id: BR353.2
    statement: 실패에는 오류 이름만 싣고 메시지 원문은 버린다.
    category: constraint
    applies_to: BedrockGateway 실제 구현
    trigger: 오류를 받을 때
    logic: "던져진 오류는 이름(`name`, 없으면 클래스 이름)만 `errorName`에 담는다. 이름이 `^[A-Za-z][A-Za-z0-9_.]{0,63}$` 꼴일 때만 담고, 아니면 null이다. 서비스 오류의 이름은 응답의 오류 종류 문자열에서 올 수 있어, 길이·글자를 이렇게 막는다. 메시지·원인·응답 본문은 버리고 위로 넘기지 않는다(FR4.6). 알 수 있으면 사용량(입력·출력 토큰)을 담는다. 실제 구현 파일은 오류를 던지지 않고 늘 결과 값으로 돌려준다(서비스의 실패 흐름이 하나). `errorName`은 포트 결과(C54)에만 있다. 화면 응답과 로그 줄에는 싣지 않는다(BR358.1)."
    violation: 시험(원문 표본이 든 메시지로 던지는 가짜 SDK → 결과에 표본 0건, errorName만. 이름에 표본·공백·65자 이상이 든 오류 → errorName null)
    source: AC4.5.2, FR4.6

  # BR354 — 사용량과 추정 비용 (US3.5)
  - id: BR354.1
    statement: 추정 비용은 응답의 토큰 수 × 모델 단가이고, 정수 센트로 올림한다.
    category: calculation
    applies_to: BriefingService(성공한 호출을 캐시 항목으로 만들 때)
    trigger: 생성이 성공할 때
    logic: |
      - 단가는 ModelPrice 표에서 찾는다. 먼저 모델 id 그대로 찾고, 없으면 추론 프로필 접두(`global.`·`us.`·`eu.`·`apac.` 등)를 뗀 기준 id로 찾는다. 지역 추론 프로필의 할증처럼 접두마다 단가가 다르면, 그 차이를 표에 줄로 담을지는 NFR 설계가 단가 원천을 보고 정한다. 화면은 어느 쪽이든 '추정'이다.
      - 비용(USD) = 입력 토큰 × 입력 단가 ÷ 1,000,000 + 출력 토큰 × 출력 단가 ÷ 1,000,000. 센트로 바꿔 올림한다. 0보다 크면 최소 1센트다. 단가를 모르면 null이다(0이 아님, AC3.5.4).
      - 이 값은 처음 만들 때 계산해 캐시 항목에 저장한다. 그래서 캐시에서 나와도 같은 값이고, 단가 표가 나중에 바뀌어도 그대로다(AC3.5.3과 같은 뜻).
      - **캐시 항목 버전:** 코덱(`cache-codec.ts`)은 `ROOT_FIELDS`에 없는 필드나 다른 버전을 버린다. 그래서 U35는 다음처럼 한다.
        - `CACHE_ENTRY_VERSION`을 1에서 2로 올리고 루트 필드 `estimatedCostCents`(정수 또는 null)를 더한다.
        - 새 코덱은 버전 1 항목도 읽는다. 그 항목의 `estimatedCostCents`는 null이고, 화면은 '비용 모름'이다.
        - 되돌린 옛 앱(버전 1만 앎)은 버전 2 파일을 `version`으로 버리고 지운다. 그 범위만 다시 만들면 되므로, 옛 앱이 새 파일을 무시해야 한다는 팀 관행의 '되돌리기' 조건에 맞는다.
        - U35 구간에는 실제 모드가 꺼져 있다(BR352.3). 그래서 버려질 실제 브리핑 항목이 없다.
      - 표의 원천과 값은 NFR 설계다.
    violation: 순수 시험(올림, 0 토큰 → 0센트, 아는 id·기준 id·접두, 모르는 모델 → null), 코덱 시험(버전 2 왕복, 버전 1 항목 → null, 버전 3 → version으로 버림), 서비스 시험(캐시 적중에도 같은 값)
    source: AC3.5.2, AC3.5.3, AC3.5.4, FR3.6
  - id: BR354.2
    statement: 실패한 호출의 사용량은 로그에만 숫자로 남는다.
    category: policy
    applies_to: BriefingService
    trigger: 실패로 끝날 때
    logic: "실패는 캐시하지 않으므로(U33) 화면에 비용이 없다. 알 수 있는 사용량과 그 추정 비용은 BR358 로그 줄에 숫자로 남긴다."
    violation: 시험(실패 로그 줄에 토큰·센트 숫자, 화면 응답에 비용 없음)
    source: AC4.5.1

  # BR355 — 설정 (US4.3, Q3 A)
  - id: BR355.1
    statement: 설정의 세 필드는 정해진 꼴만 받는다.
    category: validation
    applies_to: BriefingSettingsStore, PUT /api/v1/briefings/settings(C53)
    trigger: 저장할 때
    logic: |
      | 필드 | 꼴 | 틀리면 |
      |---|---|---|
      | `profileName` | 빈 글, 또는 1~64자의 `A-Z a-z 0-9 _ . @ + = -`. 단 정확히 `default`는 거절 | `invalid` |
      | `region` | 1~32자, `^[a-z]{2,4}(-[a-z]{2,12})+-[0-9]{1,2}$`(`us-east-1`, `ap-northeast-2`, `us-gov-west-1`, `eusc-de-east-1` 등) | `unknown-region` |
      | `modelId` | 1~128자. 추론 프로필 접두(`global.`·`us.`·`eu.`·`apac.`·`jp.`·`au.`·`ca.`·`us-gov.`) 뒤 `anthropic.<글자·숫자·`.`·`-`·`:`>`, 또는 접두 없이 `anthropic.<같은 글자>` | `invalid-model` |

      - 앞뒤 공백은 지우고 검사한다. 목록에 없는 id도 꼴에 맞으면 받는다(Q3 A).
      - `default` 거절: Q1 A와 팀 관행에 따라, 관리자 권한인 기본 프로필을 앱에 쓰지 않는다. 그래서 이름으로 직접 넣는 것도 막는다. AWS 프로필 이름은 대소문자를 가리므로 정확히 `default`만 막는다. 화면 문구는 BR357.3이다.
      - 리전 꼴은 접두 2~4자로 넉넉하게 잡는다. 실제로 있는 리전인지는 보지 않는다. 없는 리전은 호출 때 `service-error`다.
      - PUT 본문에 없는 필드는 저장된 값을 그대로 둔다. 저장된 값이 없으면 기본값이다. 있는 필드만 검사한다.
      - 기본값은 셋이다. `profileName`은 빈 글, `region`은 `us-east-1`, `modelId`는 `global.anthropic.claude-opus-5-5`다.
      - 저장은 섹션 `briefing`에 app-settings 원자적 쓰기로 한다(ADR-004).
    violation: 시험(필드마다 맞는 값·틀린 값, `default` → invalid, `eusc-de-east-1`·`us-gov-west-1` 통과, 기본값, 앞뒤 공백, 일부 필드만 온 PUT → 나머지 저장값 유지, 400 응답의 details.fields)
    source: AC4.3.1, AC4.3.5, C53, Q3 A
  - id: BR355.2
    statement: 키처럼 보이는 값은 저장하지 않는다.
    category: validation
    applies_to: BriefingSettingsStore
    trigger: 저장할 때
    logic: |
      세 필드 가운데 하나라도 아래에 걸리면 400 `secret-like`이다(AC4.3.2, secret-guard 방향). 꼴 검사(BR355.1)보다 먼저 본다.
      1. AWS 접근 키 id 꼴: `AKIA`·`ASIA` + 대문자·숫자 16자.
      2. 비밀 키 꼴: `[A-Za-z0-9/+=]`만으로 이어진 40자 이상의 글. 대문자·소문자·숫자를 모두 하나 이상 담아야 걸린다. AWS 비밀 키는 40자이고 세 종류를 섞는다. 구분 문자 없는 긴 파스칼 케이스 이름은 숫자가 없으면 걸리지 않는다. 모델 id는 `.`·`-`가 끊어 40자 이음이 생기지 않는다.
      3. 환경 변수의 토큰 값과 같은 글. `secretValues`의 값, `AWS_SECRET_ACCESS_KEY`·`AWS_SESSION_TOKEN`·`AWS_BEARER_TOKEN_BEDROCK` 값이다.
      거절한 값은 응답·로그에 다시 싣지 않는다.
    violation: "시험. 세 경우는 각각 secret-like이고, 응답·로그에 그 값이 0건이다. 걸리지 않아야 하는 값도 시험한다. 숫자 없는 43자 파스칼 케이스 프로필 이름(예: `AtlasBriefingInvokeOnlyProfileForBedrockUse`), 기본 모델 id, `eusc-de-east-1`이다."
    source: AC4.3.2
  - id: BR355.3
    statement: 샘플 모드에는 이 설정이 없다.
    category: policy
    applies_to: GET·PUT /api/v1/briefings/settings
    trigger: 샘플 모드에서
    logic: "GET은 `{ sampleMode: true }`만 돌려준다. PUT은 409 `sample-mode`다(C53). 설정 화면의 브리핑 부분은 '샘플 모드에서는 바깥으로 보내지 않습니다' 한 줄만 보인다."
    violation: 라우트 시험, 화면 시험
    source: C53, mockups Q7 A

  # BR356 — 모델 이름 (US3.5, Q2 A)
  - id: BR356.1
    statement: 아는 모델 id는 이름으로 보이고, 모르는 id는 그대로 보인다.
    category: policy
    applies_to: BriefingScreens(카드 머리, 설정의 제안 목록)
    trigger: 모델을 그릴 때
    logic: "ModelName 표(코드 안)에서 모델 id를 찾아 이름을 보인다. 예: `global.anthropic.claude-opus-5-5` → 'Claude Opus 5.5'. 표에는 참고 자료 1.1의 Claude 추론 프로필들이 든다. 표에 없으면 id 글자를 그대로 보인다. U33의 `fake`와 U36의 `sample`은 지금 문구 그대로다. 이름은 화면 표시뿐이고, 캐시 키·로그·응답의 `model`은 id 그대로다."
    violation: 화면 시험(아는 id → 이름, 모르는 id → id, fake·sample 그대로)
    source: AC3.5.1, Q2 A

  # BR357 — 화면 (US3.5, US3.6, US4.3)
  - id: BR357.1
    statement: 카드 머리 오른쪽에 생성 시각·모델·추정 비용이 small로 보인다.
    category: policy
    applies_to: BriefingScreens(BriefingCard 머리, `briefing-meta`)
    trigger: done 상태를 그릴 때
    logic: "U33의 `{시각} · {모델}`에 비용을 더해 `{시각} · {모델 이름} · {비용}`이다. 비용 표기는 `estimatedCostCents`가 숫자면 '$0.15 (추정)' / '$0.15 (estimated)'이다(달러, 소수 두 자리). null이면 '비용 모름' / 'Cost unknown'이다. 시각은 처음 만든 시각이다(AC3.5.3, U33 그대로). 새 CSS 값은 없다."
    violation: 화면 시험(숫자·null·ko·en, 캐시에서 나온 브리핑의 시각)
    source: AC3.5.1, AC3.5.2, AC3.5.3, AC3.5.4
  - id: BR357.2
    statement: 실패 안내는 코드마다 다르고, 자격 증명과 접근 권한은 설정으로 이끈다.
    category: policy
    applies_to: BriefingScreens(실패 상태)
    trigger: failed 상태를 그릴 때
    logic: "U33의 코드별 문구(`failed.<code>`)는 그대로다. U35는 두 가지를 더한다. (1) `credentials`에는 '설정에서 프로필 이름을 확인하세요' 글과 설정 화면(`/settings`)으로 가는 링크를 보인다(AC4.3.4). (2) `service-error`의 문구에 '권한(bedrock:InvokeModel), 모델 id와 그 모델의 접근 허용, 리전도 확인하세요' 한 줄을 더한다. 다른 코드는 지금처럼 [다시 시도]다. 실패해도 특이점 목록과 화면의 나머지는 그대로다(AC3.6.2, U33 그대로)."
    violation: 화면 시험(다섯 코드의 글자, 자격 증명 링크, 나머지 화면 그대로), axe 두 테마
    source: AC3.6.1, AC3.6.2, AC4.3.4
  - id: BR357.3
    statement: 설정 화면의 브리핑 부분은 프로필 이름·리전·모델만 받는다.
    category: policy
    applies_to: BriefingScreens 설정 부분, web-u2 설정 화면(직접 배치, ADR-007)
    trigger: 실제 모드의 설정 화면
    logic: |
      - 설정 화면에 '브리핑' 컨테이너 하나를 둔다. 자리는 조직 기준선 부분 다음이다.
      - 입력란은 셋이다. 프로필 이름(글자 입력), 리전(글자 입력), 모델(아는 모델을 제안하는 입력란, Q3 A)이다. 키·토큰 입력란은 없다(AC4.3.1).
      - 입력란 아래 안내 한 줄: '자격 증명은 이 프로필에서만 읽습니다. 관리자 권한 프로필 대신 bedrock:InvokeModel만 가진 전용 프로필을 쓰세요(README).'
      - [저장]은 PUT이다. 400이면 필드마다 문구를 보인다(`invalid`·`unknown-region`·`invalid-model`·`secret-like`). 프로필 이름이 `default`라서 `invalid`이면 '기본 프로필(default)은 쓰지 않습니다. 전용 프로필 이름을 넣으세요' 문구다. 저장되면 '저장했습니다' 한 줄을 보인다.
      - 켜짐 스위치와 동의는 U36이 이 컨테이너에 더한다. U35 구간에는 저장해도 호출이 없다(BR352.3).
      - 이 부분은 지연 청크다(U24·U31 설정 부분과 같은 자리 방식).
      - web-u2가 가져오는 곳은 u11-briefing의 **문 파일 하나**다(U10 `boundary.tsx`의 `BaselineSettingsPlace` 선례). 파일 이름은 코드 계획이 정한다. ESLint 블록은 web-u2에서 그 파일 하나만 허용하고, 다른 u11-briefing 파일은 막는다(도메인 설계 검토 R-03).
    violation: 화면 시험(입력란 셋, 키 입력란 없음, 400 문구, `default` 문구, 저장), axe 두 테마, ESLint 경계 시험(문 파일은 허용, 다른 u11-briefing 파일은 거절)
    source: AC4.3.1, AC4.3.2, AC4.3.5, ADR-007, Q3 A

  # BR358 — 로그 (US4.5)
  - id: BR358.1
    statement: 호출 로그에는 토큰 수·추정 비용·결과 코드만 있다.
    category: constraint
    applies_to: BriefingService(`briefing-job-done` 로그 줄)
    trigger: 호출이 끝날 때마다
    logic: "U33의 `briefing-job-done` 줄에 `inputTokens`·`outputTokens`·`estimatedCostCents`(숫자 또는 null)를 더한다. 이미 있는 결과·코드·버린 수·걸린 시간은 그대로다. `errorName`은 싣지 않는다. project.md Forbidden은 바깥 모델 호출의 로그에 '토큰 수·비용·결과 코드만' 남기라고 한다. 오류 이름은 이 목록에 없으므로, 넣으려면 요청자가 그 규칙을 먼저 고쳐야 한다. 사실 묶음, 지시문, 응답 원문, 오류 메시지·이름, 멈춘 까닭, 프로필 이름, 리전 글자도 없다. 새 로그 줄 종류는 없다."
    violation: 로그 시험(성공·실패 줄의 필드 목록이 정확히 정한 것뿐, 원문 표본이 든 오류 → 0건, 오류 이름 0건)
    source: AC4.5.1, AC4.5.2, FR4.6

  # BR359 — README (US4.3)
  - id: BR359.1
    statement: README가 최소 권한 프로필을 안내한다.
    category: policy
    applies_to: README.md(요청자의 파일 — 이 단위가 고쳐야 하는 곳)
    trigger: 이 단위가 들어갈 때 한 번
    logic: "README에 '브리핑(Bedrock)' 절을 더한다. 필요한 IAM 권한은 `bedrock:InvokeModel` 하나이고, 자원은 지정 모델과 추론 프로필 ARN이다. 이 둘을 담은 정책 예를 적는다. 전용 프로필을 만드는 법(`aws configure --profile <이름>` 또는 SSO)과 설정 화면에 그 이름을 넣는 법을 적는다. 관리자 권한 기본 프로필을 쓰지 않는다는 안내도 적는다. 계정 번호·키 같은 실제 값은 적지 않는다(예시는 `<account-id>` 자리 표시). README는 요청자의 파일이다. 그래서 절의 자리와 제목을 코드 계획 승인 때 보인다. 필요한 권한이 하나인지는 NFR 설계의 클라이언트 선택이 확인한다(BR352.2 입구 조건)."
    violation: 문서 시험(README에 `bedrock:InvokeModel`, 전용 프로필, 기본 프로필 금지 문장이 있음, ARN 꼴 `arn:aws[a-z-]*:[a-z0-9-]*:[a-z0-9-]*:[0-9]{12}:`이 0건 — 자리 표시 `<account-id>`만)
    source: AC4.3.3, FR4.7
```

## 요약

| 묶음 | 규칙 | 스토리·답 |
|---|---|---|
| 자격 증명 | BR351.1~351.2 | US4.3 (AC4.3.1, AC4.3.4), Q1 A |
| 요청 모양·켜짐 | BR352.1~352.3 | US4.3 (AC4.3.5), C54, BR352.3은 U36 전 꺼짐 |
| 결과 코드 | BR353.1~353.2 | US3.6 (AC3.6.1, AC3.6.3), US4.5 (AC4.5.2) |
| 사용량·비용 | BR354.1~354.2 | US3.5 (AC3.5.2~AC3.5.4) |
| 설정 | BR355.1~355.3 | US4.3 (AC4.3.1, AC4.3.2, AC4.3.5), Q3 A |
| 모델 이름 | BR356.1 | US3.5 (AC3.5.1), Q2 A |
| 화면 | BR357.1~357.3 | US3.5, US3.6 (AC3.6.2), US4.3 |
| 로그 | BR358.1 | US4.5 (AC4.5.1, AC4.5.2) |
| README | BR359.1 | US4.3 (AC4.3.3) |
