# 보안 요구 — U35 u35-bedrock-client

> 입력:
> - 이 단위 기능 설계: `functional-design/{functional-spec,rules,entities}.md`(검토 반영판, BR351~BR359), `nfr-requirements-questions.md`(Q1 A, Q2 A)
> - `inception/requirements-analysis/requirements.md`: NFR2, NFR3, NFR7, NFR9, NFR12, FR4.4(변경 메모)·FR4.6·FR4.7·FR4.8
> - `inception/contract-design/contract-summary.md`: C50·C53·C54
> - 참고 자료 `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md` 1장: 기본 프로필은 관리자 권한
> - 지금 코드: `src/server/app-settings/secret-guard.ts`, `src/server/http/`(Host·Origin 검사), `eslint.config.js`(`BEDROCK_MODULES`), `scripts/check-bundle.mjs`(`ENTRY_FORBIDDEN_TEXTS`)
> - project.md Forbidden: 기록 원문을 바깥 모델에 보내지 않음, 바깥 모델 호출 로그에는 토큰 수·비용·결과 코드만
> - 팀 관행: 자동 시험·CI는 바깥 모델을 부르지 않음, 실제 호출은 Build and Test의 수동 1회, 앱에는 `bedrock:InvokeModel`만 가진 전용 프로필
>
> 이 단위는 앱이 처음으로 AWS 자격 증명을 다루고 바깥 서비스에 요청을 만드는 곳이다. 그래서 요구 대부분은 '무엇을 쓰지 않는가'이고, 시험은 가짜 SDK로 그것을 증명한다.

## 1. 자격 증명과 권한

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.351 | 자격 증명은 설정의 프로필 이름 하나를 읽는 공급자로만 얻는다(BR351.1, FD Q1 A). 공급자는 클라이언트에 명시로 넘긴다. 다음은 쓰지 않는다. (1) 환경 변수 키 (2) Bedrock API 키 환경 변수 `AWS_BEARER_TOKEN_BEDROCK`과 토큰 인증 방식 (3) `AWS_PROFILE`과 `default` (4) 인스턴스·컨테이너 메타데이터. 요청은 늘 서명(SigV4) 방식이다. | **실제 SDK 시험**(검토 Major 2). 가짜 SDK로는 SDK 안의 동작이 보이지 않는다. 그래서 `bedrock-client.ts`의 실제 클라이언트를 만들고, 요청 처리기만 주입해 서명된 요청을 가로챈다. AWS SDK라면 `requestHandler`, Anthropic SDK라면 `fetch` 옵션이다. 처리기는 고정 응답을 돌려준다. 시험 데이터는 셋이다. (가) 시험 폴더의 지어낸 공유 설정·자격 증명 파일. 키는 AWS 문서의 예시 꼴로 지어낸 값이다. (나) 그 파일의 프로필 이름. (다) 다른 지어낸 값으로 채운 (1)~(3)의 환경 변수. 확인은 셋이다. `Authorization`이 `AWS4-HMAC-SHA256`으로 시작한다. 자격 범위의 접근 키 id가 (나) 프로필의 값이다. `Bearer` 머리가 없다. 코드 검토: 기본 체인 함수를 부르지 않는다 |
| NFR2.352 | 요청은 설정 리전의 기본 Bedrock 엔드포인트로만 간다. `AWS_ENDPOINT_URL`, `AWS_ENDPOINT_URL_*`, 설정 파일의 엔드포인트를 쓰지 않는다(BR351.1). 사실 묶음이 다른 곳으로 새는 길을 막는 요구다. | NFR2.351과 같은 실제 SDK 시험이다. 엔드포인트 환경 변수와, 시험 설정 파일의 `endpoint_url`을 다른 호스트로 둔다. 그래도 가로챈 요청의 호스트가 고른 클라이언트의 설정 리전 기본 호스트(예: `bedrock-runtime.<리전>.amazonaws.com`)다 |
| NFR2.353 | 앱 설정에는 키·토큰 값이 없다. 저장하는 것은 프로필 이름·리전·모델뿐이다(FR4.4). 키처럼 보이는 값은 저장하지 않는다(BR355.2). 프로필 이름 `default`도 받지 않는다(BR355.1). 거절한 값은 응답·로그에 다시 나오지 않는다. 지금의 secret-guard 시험도 그대로 녹색이다. | 설정 시험: 세 키 꼴 각각 → `secret-like`, `default` → `invalid`. 응답·로그에 그 값 0건. 오탐 시험 값(긴 파스칼 케이스 이름, 기본 모델 id)은 통과 |
| NFR2.354 | 최소 권한을 README가 안내한다(BR359.1, FR4.7). 정책 예는 `bedrock:InvokeModel` 하나다. 자원은 지정 모델의 추론 프로필 ARN과, 그 프로필이 보내는 기초 모델 ARN이다. 교차 리전·global 추론 프로필은 처리 리전이 여럿이라, 기초 모델 ARN의 꼴이 다를 수 있다. 예를 들어 리전 칸이 비었거나 리전 와일드카드가 들어간다. 그 꼴은 NFR 설계가 AWS 공식 문서로 확인하고, 출처를 적는다(검토 Minor). 와일드카드는 문서가 요구하는 리전 칸에만 둔다. `"Resource": "*"`는 두지 않는다. 계정 번호는 `<account-id>` 자리 표시로만 쓴다. 필요한 권한이 정말 하나인지는 NFR 설계가 고른 클라이언트로 확인한다(BR352.2 입구 조건). 둘 이상이면 FD를 다시 연다. | 문서 시험: `bedrock:InvokeModel`, 전용 프로필, 기본 프로필 금지 문장이 있고, ARN 꼴의 12자리 숫자 0건, `"Resource": "*"` 0건. NFR 설계 기록에 ARN 꼴의 출처 |
| NFR2.355 | 자격 증명을 얻지 못하면 `credentials`로 끝난다(BR351.2, BR353.1). 그 뒤 클라이언트와 공급자의 캐시를 버린다. 다음 호출은 프로필을 다시 읽는다. 그래서 요청자가 `aws sso login`으로 고친 뒤 앱을 다시 켜지 않아도 된다. | 실제 구현 시험: 공급자 오류 → `credentials`, 다음 호출에서 공급자를 새로 만든다 |

## 2. 바깥으로 나가는 것

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.356 | 요청 본문에는 세 가지만 실린다. 고정 지시문(시스템 자리), 사실 묶음 JSON(데이터 자리), 출력 스키마다(BR352.2, AC2.2.4). 여기에 effort·출력 상한 같은 요청 설정이 붙는다. 프로필 이름, 설정 파일 경로, 앱의 다른 값은 본문에 없다. 사실 묶음은 U34가 원문·실명을 걷어낸 것 그대로다. | 실제 구현 시험(가짜 SDK가 받은 요청 전체): 지시문 = `prompt.ts` 고정 글, 데이터 자리 = 묶음 JSON, 그 밖의 문자열 필드는 정해진 목록뿐. 프로필 이름 0건 |
| NFR2.357 | Bedrock 패키지와 프로필 공급자 패키지를 가져오는 파일은 `bedrock-client.ts` 하나다. ESLint `BEDROCK_MODULES`에 공급자 패키지를 더한다(Q2 A). 두 패키지의 표지 글자는 진입 묶음과 모든 지연 청크, 곧 빌드가 낸 JS 전부에서 0건이어야 한다. 지금 `checkEntryTexts`는 진입만 보므로, check-bundle에 모든 JS 파일을 훑는 서버 전용 표지 검사를 더한다(검토 Minor). 브라우저 CSP `connect-src`는 그대로다. 새 HTTP 경로는 GET·PUT `/api/v1/briefings/settings` 둘뿐이다. PUT은 변경 요청이므로 기존 Host·Origin 검사를 받는다(FR4.8). | ESLint 경계 시험(다른 파일에서 두 패키지를 가져오면 실패), check-bundle의 새 검사(모든 JS에서 표지 0건, 검사 함수 시험 포함), CSP 시험, 다른 Origin의 PUT → 거부 시험, 경로 목록 시험 |
| NFR2.358 | U36이 켜짐·동의를 넣기 전에는 실제 모드에서 아무것도 나가지 않는다(BR352.3). 설정을 저장해도 호출이 없다. | 시작·서비스 시험: 실제 모드 + 저장된 설정 → `enabledFor('real')` 거짓, 실제 포트 호출 0회 |

## 3. 로그와 오류

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.359 | `briefing-job-done` 로그 줄의 필드는 정해진 것뿐이다. U33 줄에는 이미 범위 종류·언어·해시 키·결과·코드·버린 수·걸린 시간이 있다. 이것들은 원문이 아니라 계측값이다. 종류와 언어는 고정 값 목록이고, 키는 해시다. U35는 여기에 토큰·비용 셋(`inputTokens`·`outputTokens`·`estimatedCostCents`)만 더한다(BR358.1). project.md Forbidden('토큰 수·비용·결과 코드만')은 원문·응답 대신 숫자와 코드만 남기라는 뜻으로 읽는다. 그래서 U33의 계측값은 그대로 두고, 새 글자 값은 더하지 않는다(검토 Minor). 오류 이름은 바깥 서비스가 정하는 글자라 더하지 않는다. 오류 메시지, 멈춘 까닭, 프로필 이름, 리전, 사실 묶음, 응답 원문도 없다. | 로그 시험: 성공·실패 줄의 키 목록이 정확히 일치. 원문 표본이 든 메시지·이름으로 던지는 가짜 SDK → 로그 전체에 표본 0건(AC4.5.2) |
| NFR2.360 | 포트 결과의 `errorName`은 `^[A-Za-z][A-Za-z0-9_.]{0,63}$` 꼴일 때만 담기고, 아니면 null이다(BR353.2). 메시지·원인·응답 본문은 실제 구현 파일 밖으로 나가지 않는다. 화면 응답에는 결과 코드만 있다(C50). | 실제 구현 시험: 이름에 공백·표본·65자 이상 → null. 서비스 시험: 화면 응답 JSON에 이름·메시지 0건 |

## 4. 시험과 접근성

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR9.351 | 시험은 Bedrock을 부르지 않는다. 두 겹으로 막는다(검토 Major 1). **(1) 주입:** 실제 구현 파일은 SDK 클라이언트를 만드는 함수를 주입받는다. 서비스·화면 시험은 가짜 SDK를 넘긴다. 실제 SDK 시험(NFR2.351·2.352)은 요청 처리기를 주입한다. 그래서 소켓이 열리지 않는다. **(2) 차단 도우미:** 새 시험 도우미 `tests/u35-bedrock-client/fixtures/no-network.ts`가 바깥으로 나가는 길 다섯을 막는다. `globalThis.fetch`, `node:http`·`node:https`의 `request`·`get`, `node:net`·`node:tls`의 `connect`다. 루프백(`127.0.0.1`, `::1`, `localhost`)이 아닌 목적지는 시험을 실패시키는 오류로 끊는다. AWS SDK는 `node:https`를, Anthropic SDK는 `fetch`를 쓰므로 둘 다 막힌다. U35의 서버 시험 파일은 모두 이 도우미를 먼저 부른다. 서버 프로젝트 전체의 `setupFiles`로 넓힐지는 NFR 설계가 정한다. 넓히려면 서버 시험 전체를 도우미와 함께 돌려 녹색인지 재야 한다. 도우미 자체도 시험한다. 바깥 호스트로 다섯 길을 각각 부르면 실패하고, 루프백은 통과해야 한다. CI에는 AWS 자격 증명이 없다(지금 그대로). | 도우미 시험(다섯 길 차단, 루프백 통과). U35 서버 시험 파일이 모두 도우미를 부르는지 확인하는 시험. CI 설정에 AWS 비밀 없음 |
| NFR3.351 | 설정의 브리핑 부분과 실패 안내(자격 증명 링크, 서비스 오류 한 줄)는 axe 위반이 등급과 상관없이 0건이다(라이트·다크). 필드 오류는 입력란에 이어져 읽힌다(FormField `errorText`). 링크는 키보드로 닿는다. | 화면 시험 axe(두 테마), 키보드 시험 |
| NFR12.351 | Build and Test의 실제 호출 1회는 U36이 실제 모드를 켠 뒤에 한다. 전용 최소 권한 프로필로 하고, 호출 직전 요청자 승인을 받는다. 기록에는 모델·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 남긴다(팀 관행 Q3 B, NFR12). U35 코드 생성 중에는 실제 호출이 0회다. | 코드 생성 기록에 실제 호출 0회, Build and Test 기록 |
