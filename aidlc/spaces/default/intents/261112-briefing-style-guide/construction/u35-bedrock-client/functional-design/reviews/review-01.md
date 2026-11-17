## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/functional-design/rules.md:27 > BR351.1 | 프로필 하나에서만 얻는다는 규칙이 환경 변수 키 세 개와 기본 프로필만 막는다. AWS SDK는 Bedrock API 키 환경 변수(`AWS_BEARER_TOKEN_BEDROCK`)가 있으면 서명 자격 증명보다 먼저 그것을 쓸 수 있다. 엔드포인트 재지정 환경 변수(`AWS_ENDPOINT_URL*`)도 있다. 두 후보 클라이언트(Mantle 클라이언트, `client-bedrock-runtime`) 모두 이 경로가 열려 있을 수 있다. 시험이 "AWS_ACCESS_KEY_ID가 있어도 쓰지 않음"만 확인하면 통과하고 최소 권한 우회가 남는다. 또 `fromIni`(프로필 이름을 받는 공급자)는 `@aws-sdk/credential-providers` 또는 `credential-provider-ini`에 있다. 이것은 의존 하나 허용 범위, ESLint `BEDROCK_MODULES`(지금 두 패키지), 진입 금지 문자열 목록에 들어 있지 않다. | BR351.1에 "프로필 공급자를 명시로 넘기고, 그 밖의 어떤 자격 증명·토큰 원천(Bedrock API 키 환경 변수 포함)과 엔드포인트 환경 변수도 쓰지 않는다"를 적는다. 시험 판정에 `AWS_BEARER_TOKEN_BEDROCK`와 `AWS_ENDPOINT_URL`이 설정돼도 요청이 프로필 서명이고 기본 엔드포인트임을 확인하는 항목을 더한다. 자격 증명 공급자 패키지를 "의존 하나"의 일부로 NFR 설계에 넘기고, ESLint 경계와 진입 금지 문자열에 넣는다고 적는다. 두 후보 중 명시 공급자를 못 받는 쪽은 NFR 설계에서 탈락시킨다고 못 박는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/functional-design/functional-spec.md:16, :54-58 > 흐름 3.2 / server-entry | 지금 `enabledFor`는 샘플 모드와 시험용 가짜 환경 변수일 때만 참이고 실제 모드는 꺼짐이다(`service.ts` 156-162, `main.ts` 253). FD는 실제 포트와 설정 저장소를 서비스에 넘긴다고 쓰면서, U36 전에 실제 모드가 켜지는지 쓰지 않는다. 켜진다면 프로필을 넣는 순간 동의·미리보기·상한 없이 사실 묶음이 Bedrock으로 간다(AC4.1.x는 U36 몫). 꺼진 채라면 실패 안내(BR357.2)와 설정 링크가 실제 모드에서는 닿지 않는다. | U35 구간의 실제 모드 켜짐 규칙을 한 줄로 정한다. 권고는 U36이 동의·켜짐을 넣을 때까지 `enabledFor('real')`을 거짓으로 두고, U35의 실패·비용·설정 시험은 가짜 포트와 가짜 SDK로 하는 것이다. 어느 쪽이든 서비스 시험 판정에 넣는다. | New |
| R-03 | Minor | rules.md:35 > BR351.2, functional-spec.md:146 > Assumptions | 빈 프로필의 `credentials`를 "횟수에 세지 않는다"고 사실처럼 쓰고, 같은 줄에서 "U36 검사 순서가 정함"이라고 한다. C50은 앞의 다섯 코드를 보낸 호출의 실패로 세는 것으로 적었다. 두 문장이 서로 맞지 않는다. | 경계를 한쪽으로 닫는다. 권고는 U36 검사 순서에 "프로필 이름 빔 → `blocked`(세지 않음)"을 넣도록 넘기는 것이다. 이 경우 `credentials`의 빈 프로필 경로는 방어용으로만 남는다고 쓴다. 규칙 본문에서 단정은 뺀다. | New |
| R-04 | Minor | rules.md:121 > BR355.2 (2) | "32자 이상의 이어진 base64 꼴"은 알파벳이 정해지지 않았다. 구분 문자 없는 32자 이상 파스칼 케이스 프로필 이름(예: SSO 역할 이름을 그대로 쓴 이름)이 `secret-like`로 막힌다. 반대로 AWS 비밀 키(40자, `/` 포함)는 프로필 꼴 정규식이 이미 막는다. | 알파벳과 길이를 정한다. 예를 들어 40자 전후이고 대문자·소문자·숫자를 모두 포함할 때만 키 꼴로 본다. 정상 이름이 걸리지 않는 시험 값(긴 파스칼 케이스 프로필, 기본 모델 id)을 시험 판정에 넣는다. | New |
| R-05 | Minor | rules.md:107 > BR355.1 | 리전 꼴이 "소문자 두 글자"로 시작한다. 두 글자가 아닌 접두를 쓰는 파티션의 리전이 막힐 수 있다. 앞뒤 공백을 지우고 검사하지만 PUT 본문에서 일부 필드만 오면 저장값을 유지할지 기본값으로 되돌릴지 쓰지 않았다. 프로필 이름으로 `default`를 직접 넣는 것도 허용돼, 관리자 권한 기본 프로필을 막으려던 의도(team.md, 참고 자료 1.1)와 어긋난다. | 리전 접두 길이를 넉넉하게 하거나 NFR에서 실측하도록 넘긴다. PUT 부분 본문은 "없는 필드는 저장값 유지"로 정한다. `default` 입력은 거절하거나 설정 화면에서 경고 한 줄을 보이는 쪽 중 하나로 정하고, 정하지 않는다면 그 사실을 Assumptions에 쓴다. | New |
| R-06 | Minor | rules.md:63 > BR353.1 | 코드 표에 빠진 경우가 있다. (a) 서버가 돌려주는 자격 증명 오류(만료 토큰, 서명 불일치, 알 수 없는 키)가 `credentials`인지 `service-error`인지 이름 기준이 없다. 표는 "만료·서명을 못 함"을 `credentials`에 두면서 접근 거부는 `service-error`에 둔다. (b) SDK 자체 시간 초과·연결 시간 초과가 `timeout`인지 `service-error`("네트워크")인지 겹친다. (c) 출력 상한으로 잘린 응답이 `invalid-output`으로 보이면 사용자가 상한 문제임을 모른다. (d) SDK 기본 재시도가 보낸 호출을 여러 번 보내면 U36의 "보낸 호출만 센다"와 비용 기록이 어긋난다. (e) 표의 `refusal` 외 멈춘 까닭(컨텍스트 초과, 가드레일 등)이 없다. | 오류 이름 기준 표(어떤 이름이 어느 코드인가)를 한 줄씩 더하고, 모르는 이름은 `service-error`로 닫는다. 시간 초과 판정 기준을 하나로 정한다. 잘림은 `invalid-output`으로 두되 로그에 멈춘 까닭을 넣을지(숫자·코드 범위 안) 정한다. 재시도 횟수는 NFR 설계가 정하도록 넘기고 FD에는 "한 번의 생성 = 한 번 보냄"을 적는다. | New |
| R-07 | Minor | rules.md:89 > BR354.1, entities.md > BriefingRecord, aidlc/spaces/default/intents/261112-briefing-style-guide/../../../../../src/server/u11-briefing/briefing/cache-codec.ts:42 | 비용을 캐시 항목에 저장한다고 하나, 캐시 코덱은 `ROOT_FIELDS`에 없는 필드가 있으면 파일을 버리고(`unknown-field`), 버전이 다르면 버린다. 필드를 더하는 방법(버전 올림 또는 선택 필드)과 이전 항목·되돌리기 때의 동작(team.md 되돌리기 규칙)이 FD에 없다. `entities.md`는 `required: true`로 쓰는데 이전 항목에는 값이 없다. 또 "추론 프로필 접두를 뗀 기준 id" 단가는 지역 접두(`us.`·`eu.`) 프로필의 할증을 반영하지 못해 낮게 추정될 수 있다. 서비스는 지금 완료 시점의 `options.model`을 쓰므로(`service.ts` 약 843행), 설정을 요청마다 만들 때 진행 중 작업이 옛 설정 값을 쥐어야 모델·비용이 맞는다. | 코덱 버전 정책과 이전 항목 처리(null)를 규칙에 적고 `required`를 고친다. 작업이 시작 때의 모델 설정을 쥐고 끝까지 쓴다고 적는다. 접두별 단가 차이는 NFR 설계 단가 표의 결정 항목으로 넘기고 화면은 "추정"을 유지한다. | New |
| R-08 | Minor | rules.md:182 > BR358.1, aidlc/spaces/default/memory/project.md > Forbidden(로그) | `errorName` 추가는 괜찮은 방향이다(원문이 아니라 이름이고, `briefing-cache-write-failed`에 선례가 있으며 C54에 이미 있다). 다만 project.md 문장은 "토큰 수·비용·결과 코드만"이다. SDK 서비스 오류의 `name`은 응답의 오류 종류 문자열에서 올 수 있어 길이·글자 제한이 없다. 시험이 메시지만 확인하고 이름은 확인하지 않는다. | `errorName`을 `^[A-Za-z][A-Za-z0-9_.]{0,63}$` 꼴일 때만 싣고 아니면 null로 둔다고 쓴다. 시험에 이름에 표본이 든 경우를 더한다. 승인 때 project.md 문장에 `errorName`을 허용 목록으로 더할지 요청자에게 묻는다. | New |
| R-09 | Minor | rules.md:192 > BR359.1, rules.md:53 > BR352.2, rules.md:107 > BR355.1 | README의 "IAM 권한은 `bedrock:InvokeModel` 하나"와 기본 모델 id `global.anthropic...`, 모델 id 꼴이 클라이언트 선택(NFR)보다 먼저 굳어 있다. 후보 중 Mantle 쪽은 엔드포인트·모델 id 꼴·필요 권한이 다를 수 있다(참고 자료 1.2: `anthropic.` 접두). 또 12자리 숫자 0건 판정은 README의 다른 숫자(해시·날짜)에서 오탐할 수 있다. | NFR 설계 입구 조건으로 "선택한 클라이언트가 BR352.2·BR355.1·BR359.1의 값(권한 한 개, 기본 모델 id)을 그대로 받는지 확인하고 아니면 FD 규칙을 다시 연다"를 적는다. 계정 번호 판정은 정책 예시 블록의 `arn:aws:...:<12자리>:` 꼴로 좁힌다. README는 요청자의 파일이므로 승인 때 절의 자리와 제목을 보여 준다. | New |
| R-10 | Minor | rules.md:165 > BR357.3, rules.md:157 > BR357.2 | web-u2가 가져오는 범위를 "설정 부분"으로만 적었다. U10 기준선 선례처럼 단일 문 파일(`boundary.tsx`) 하나만 열어야 ESLint 블록이 좁아진다. 실패 안내 `service-error` 한 줄은 권한·리전만 말하고 모델 id(접근 허용 여부)는 말하지 않는다. `crossRegion`은 `global.`만 참인데 지역 추론 프로필(`us.` 등)도 다른 리전에서 처리될 수 있다. | 문 파일 하나와 ESLint 허용 대상을 그 파일로 한정한다고 쓴다. 안내 한 줄에 "모델 id와 모델 접근 허용"을 더한다. `crossRegion` 판정은 C53 주석대로 두되, 지역 프로필 처리는 U36 동의 문구에서 다룰지 넘김 항목으로 적는다. | New |
| R-11 | Minor | traceability.json | 14개 수용 기준이 모두 규칙에 연결됐고 빠진 것은 없다. 다만 AC3.6.1의 "다섯 코드가 서로 다른 안내"는 규칙에 거부·시간 초과·형식·자격 증명 문구를 그대로 두고 `service-error`만 바꾼다. 문구 존재 확인이 시험 판정(BR357.2)에만 있다. 위 BR351.2·BR353.1 항목이 닫히면 BR353.1과 BR357.2의 시험 판정에 매핑이 더 필요하다. | 두 지적을 고친 뒤 traceability의 target에 해당 규칙을 더한다(AC4.3.1, AC3.6.1). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 실행한 검증 도구 | 없음 | 이 단계 정의에 검증 도구가 지정되지 않았다. 코드·계약은 직접 읽어 대조했다. 외부 조회와 AWS 호출은 하지 않았다. |

### Summary

핵심 위험은 두 가지다. 자격 증명 원천 차단이 환경 변수 키 세 개에만 한정돼 Bedrock API 키 환경 변수 등으로 최소 권한을 우회할 수 있는 점, U36 전 실제 모드의 켜짐 규칙이 빠져 동의 없이 전송되거나 실패 화면이 닿지 않을 수 있는 점이다. 이 둘과 Minor 9개를 고치면 개발자가 추가 질문 없이 구현할 수 있다. 결과 코드 표·비용·로그·README 설계는 계약과 대체로 맞는다.
