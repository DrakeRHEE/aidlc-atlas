# 보안 설계 — U35 u35-bedrock-client

> 입력:
> - 이 단위 NFR 요구 `nfr-requirements/security-requirements.md`(NFR2.351~2.362, NFR3.351, NFR9.351, NFR12.351, 검토 반영판), `tech-stack-decisions.md`(NFR7.351~7.353)
> - 기능 설계 `functional-design/{functional-spec,rules}.md`(BR351~BR359, BR352.3)
> - 계약 `inception/contract-design/contract-summary.md`(C50·C53·C54)
> - 바깥 문서(2026-11-17 확인)
>   - Anthropic "Claude on Amazon Bedrock (bedrock-runtime)": Opus 5.5는 `InvokeModel`로 닿는다. 구조화 출력을 지원한다. `AWS_BEARER_TOKEN_BEDROCK`를 SDK가 자동으로 읽는다.
>   - Anthropic "Claude in Amazon Bedrock (bedrock-mantle)": 모델 id는 `anthropic.` 접두이고, 권한은 `bedrock-mantle:CreateInference`다. 넘긴 자격 증명이 없으면 토큰 환경 변수가 먼저다.
>   - AWS "Global cross-Region inference": 세 부분 IAM 정책
>   - `@aws-sdk/client-bedrock-runtime` 3.1170.0의 `dist-cjs/index.js`: `authSchemePreference: config?.authSchemePreference ?? loadConfig(...)`, 토큰 공급자는 `fromEnvSigningName({ signingName: "bedrock" })`로 대신한다.
>
> 이 단위는 앱이 처음으로 AWS 자격 증명을 다루고, 바깥 서비스에 요청을 만드는 곳이다.

## SD-1. 클라이언트 선택과 입구 조건 (NFR7.351, FD BR351.1·BR352.2)

| 기준 | `@anthropic-ai/bedrock-sdk` 1.1.2 (`AnthropicBedrockMantle`) | `@aws-sdk/client-bedrock-runtime` 3.1170.0 (`InvokeModelCommand`) |
|---|---|---|
| (1) 명시 공급자, 토큰·엔드포인트 환경 변수 끔 | 넘긴 자격 증명을 쓴다(문서). 다만 넘기지 않으면 `AWS_BEARER_TOKEN_BEDROCK`이 먼저다. 기본 주소 덮기는 Anthropic SDK 환경 변수가 따로 있다 | 맞춤. `credentials`에 공급자를 넘기고, `authSchemePreference: ['sigv4']`를 명시한다. 명시값이 있으면 환경 변수를 읽지 않는다(`??`, 코드 확인). `endpoint`를 명시한다 |
| (2) 모델 id `global.anthropic.claude-opus-5-5`, 권한 `bedrock:InvokeModel` 하나 | **못 맞춤.** Mantle의 모델 id는 `anthropic.claude-opus-5-5`이고 `global.` 접두가 없다. 권한은 `bedrock-mantle:CreateInference`다 | 맞춤. bedrock-runtime `InvokeModel`에 추론 프로필 id를 그대로 넘긴다. 권한은 `bedrock:InvokeModel` 하나다(SD-6) |
| (3) 구조화 출력·effort | 맞춤(Messages API 그대로) | 맞춤. 본문은 Anthropic Messages 모양 JSON이고, `output_config`를 그대로 싣는다(SD-4) |
| (4) 중지 신호 | 맞춤 | 맞춤(`send(cmd, { abortSignal })`) |
| (5) 다시 보내기 끔 | 맞춤(`maxRetries: 0`) | 맞춤(`maxAttempts: 1`) |
| (6) `npm audit` high 이상 0 | 0건(lock 전용 해석 156개 의존, 모든 등급 0) | 0건(28개, 모든 등급 0) |
| (7) 크기 | 프로젝트에 새 패키지 106개(dry-run). smithy v2·v3·v4가 겹친다 | 프로젝트에 새 패키지 27개(dry-run) |
| **판정** | **탈락((2))** | **선택** |

`@anthropic-ai/bedrock-sdk`에는 bedrock-runtime용 옛 클래스 `AnthropicBedrock`도 있다. 그러나 이 패키지가 `@aws-sdk/client-bedrock-runtime`·`@aws-sdk/credential-providers`·`@anthropic-ai/sdk`를 모두 가져오므로, (7)에서 진다. 그래서 FD 규칙은 다시 열지 않는다. 남는 사실이 하나 있다. Anthropic 문서는 새 코드에 Mantle을 권한다. 그래서 다른 방식으로 부르는 쪽을 골랐다는 것을 ADR로 적는다(SD-9).

## SD-2. 자격 증명 (NFR2.351, NFR2.355, Q2 A)

```ts
// bedrock-client.ts (interface-level sketch)
const client = new BedrockRuntimeClient({
  region, endpoint: endpointFor(region),                    // SD-3
  credentials: fixedCredentialsError(fromIni({ profile })), // one error name (below)
  authSchemePreference: ['sigv4'],
  httpAuthSchemeProvider: sigv4Only,  // returns only the aws.auth#sigv4 option
  token: noBearerToken,               // throws: the bearer path never gets a token
  maxAttempts: 1,
  requestHandler: deps.requestHandler ?? { connectionTimeout: 5_000 },
});
```

**인증 방식은 세 겹으로 고정한다(검토 Major 1).** `authSchemePreference`는 후보의 순서만 바꾼다. 그래서 목록에 없는 bearer 방식이 뒤 후보로 남을 수 있다. 그래서 겹 셋을 둔다.
- (가) `httpAuthSchemeProvider`를 명시한다. 이 함수는 sigv4 하나만 돌려준다.
- (나) `token`에 늘 던지는 공급자를 넘긴다. 그러면 SDK의 대체 경로(`fromEnvSigningName`)가 불리지 않는다.
- (다) 순서를 `['sigv4']`로 둔다.

(가)의 정확한 모양(옵션의 `schemeId`, `signingProperties`)은 정하지 않았다. 코드 생성 첫 단계에서 설치된 `@aws-sdk/client-bedrock-runtime`의 `httpAuthSchemeProvider`와 `httpAuthSchemeMiddleware`를 읽고 맞춘다. 그 파일과 줄을 코드 요약에 적는다.

**자격 증명 오류의 이름 하나.** `fixedCredentialsError(provider)`는 공급자 오류를 모두 이름이 `BriefingCredentialsError`인 고정 오류로 바꿔 던진다. 메시지도 고정이다. 이렇게 하는 까닭은 SDK가 여러 후보의 실패를 합친 일반 `Error`를 던지면 원래 이름이 사라지기 때문이다. 그러면 `credentials`가 `service-error`로 잘못 나간다. 판정표(SD-5)는 이 이름을 `credentials`로 본다.

**실패 경로 시험(SD-8 (3)에 더함).** 두 상황을 만든다. 하나는 시험 설정 파일에 그 프로필이 없고 `AWS_BEARER_TOKEN_BEDROCK`이 설정된 경우다. 다른 하나는 공급자가 SSO 만료를 흉내 내 던지는 경우다. 두 경우 모두 처리기 호출이 0회이고, 결과는 `credentials`다. 그래서 요청이 bearer로 나가지 않았음을 증명한다.

**의존.**
- `@aws-sdk/credential-provider-ini@^3.973.30`을 직접 의존 둘째로 적는다(Q2 A).
- 조건 확인(dry-run): 클라이언트만 넣을 때 27개, 둘을 함께 넣을 때도 27개 → 새 패키지 0개. 판은 `credential-provider-node@3.972.97`이 요구하는 `^3.973.30`과 같다.
- 코드 생성은 설치 뒤 `npm ls @aws-sdk/credential-provider-ini`로 한 판뿐인지 다시 확인한다.

**`fromIni`가 하는 일.**
- `~/.aws/config`·`~/.aws/credentials`에서 그 프로필 하나를 읽는다. SSO, credential_process, assume-role(source_profile)은 그 프로필이 정한 대로 쓴다.
- 환경 변수 키·`AWS_PROFILE`·메타데이터로 넘어가지 않는다. 기본 체인(`credential-provider-node`)과 다른 점이다.
- 예외가 하나 있다. 프로필 스스로가 `credential_source = Environment`·`Ec2InstanceMetadata`를 적은 경우다. 이것은 요청자가 고른 프로필의 설정이므로 그대로 둔다. README에 한 줄로 적는다.

**빈 프로필.** 이름이 비면 클라이언트를 만들지 않고 `credentials`다(BR351.2).

**자격 증명 오류 뒤.** 공급자 오류(`BriefingCredentialsError`)나 서버의 인증 거절(SD-5 표)이 나면 그 클라이언트를 은퇴시킨다(신뢰성 설계 RD-7). 다음 호출은 새 클라이언트와 새 `fromIni`로 파일을 다시 읽는다. 그래서 `aws sso login` 뒤 앱을 다시 켤 필요가 없다.

## SD-3. 엔드포인트와 리전 (NFR2.352)

- `endpointFor(region)`은 `https://bedrock-runtime.<region>.amazonaws.com`이다. `cn-`으로 시작하는 리전만 `.amazonaws.com.cn`이다.
- 명시한 `endpoint`는 SDK의 설정 엔드포인트보다 앞선다. 설정 엔드포인트는 `AWS_ENDPOINT_URL`, `AWS_ENDPOINT_URL_BEDROCK_RUNTIME`, 설정 파일의 `endpoint_url`이다.
- 그 밖의 파티션(예: 유럽 주권 클라우드)은 이름 규칙을 확인하지 못했다. 그 리전은 꼴 검사(BR355.1)는 통과해도 호출은 연결 실패(`service-error`)다. 정확한 규칙이 필요해지면 그때 표에 더한다.
- 리전은 설정 값만 쓴다. `AWS_REGION`·`AWS_DEFAULT_REGION`은 읽지 않는다(명시 `region`).

## SD-4. 요청 본문 (NFR2.356, BR352.2)

`wire-request.ts`(순수)가 본문을 만든다. 본문은 `InvokeModelCommand({ modelId, contentType: 'application/json', accept: 'application/json', body })`에 싣는다.

| 필드 | 값 |
|---|---|
| `anthropic_version` | `bedrock-2023-05-31`(InvokeModel 문서의 본문 값) |
| `max_tokens` | `maxOutputTokens`(16,000) |
| `system` | `BRIEFING_INSTRUCTIONS` 고정 글(U33/U34) |
| `messages` | `[{ role: 'user', content: [{ type: 'text', text: JSON.stringify({ lang, pack }) }] }]`. 사실 묶음과 언어만 싣는다. 지시문과 섞지 않는다 |
| `output_config` | `{ effort: 'medium', format: { type: 'json_schema', schema: toWireSchema(OUTPUT_SCHEMA) } }` |

**`toWireSchema`(순수, 허용 목록 방식 — 검토 Minor).**
- 허용 목록에 있는 키만 남기고 나머지는 모두 지운다. 그래서 새 제약이 스키마에 더해져도 400으로 새지 않는다.
- 허용 목록: `type`, `properties`, `required`, `additionalProperties`(값 `false`만), `items`, `enum`, `const`, `anyOf`, `allOf`, `description`, `minItems`(값 0·1만).
- 문서의 "Not supported: numerical constraints, string constraints, complex array constraints"가 근거다. 지금 스키마에서 지워지는 것은 `minLength`, `maxLength`, `pattern`, `uniqueItems`, `maxItems`, 1보다 큰 `minItems`다.
- 지운 제약은 BriefingVerifier(U33)가 그대로 검사한다. 어기면 `invalid-output`이다. 그래서 안전이 줄지 않는다.
- 판정 시험이 둘이다. 남은 키가 허용 목록뿐인지 본다. 원래 제약을 어긴 출력은 검증에서 `invalid-output`인지 본다.

**본문의 문자열 필드.** `system`·`messages[0].content[0].text`·스키마 안의 글자뿐이다. 프로필 이름·경로·리전은 본문에 없다. 리전은 엔드포인트 호스트에만 들어간다.

## SD-5. 결과 코드와 오류 이름 (NFR2.360, BR353)

`gateway-errors.ts`(순수)가 판정한다.

1. 신호(서비스 신호 + `AbortSignal.timeout(timeoutMs)`를 `AbortSignal.any`로 묶은 것)가 끊겼으면 `timeout`이다.
2. 아니면 이름 표로 판정한다.

| 오류 이름 | 코드 |
|---|---|
| `BriefingCredentialsError`(SD-2의 고정 오류), `CredentialsProviderError`, `TokenProviderError`, `UnrecognizedClientException`, `InvalidSignatureException`, `ExpiredTokenException`, `ExpiredToken`, `IncompleteSignatureException`, `MissingAuthenticationTokenException` | `credentials` |
| `ModelTimeoutException` | `timeout` |
| `AccessDeniedException`, `ThrottlingException`, `ServiceQuotaExceededException`, `ResourceNotFoundException`, `ValidationException`, `ModelNotReadyException`, `ModelErrorException`, `InternalServerException`, `ServiceUnavailableException`, 그 밖의 이름과 이름 없음 | `service-error` |

**응답을 받은 경우**(`stop_reason` 먼저 본다).

| `stop_reason` | 코드 |
|---|---|
| `refusal`, `guardrail_intervened`, `content_filtered` | `refusal`(FD BR353.1 첫 줄: 서비스가 내용을 막은 경우도 거부. 검토 Major 2) |
| `max_tokens`, `model_context_window_exceeded`, 그 밖의 값 | `invalid-output` |
| `end_turn` | 첫 `text` 블록을 `JSON.parse`한다. 실패하거나 블록이 없으면 `invalid-output`이고, 아니면 `ok` |

본문이 JSON이 아니면 `invalid-output`이다.

**`safeErrorName`.** `^[A-Za-z][A-Za-z0-9_.]{0,63}$` 꼴일 때만 이름을 돌려주고, 아니면 null이다. 메시지·`cause`·`$response` 본문은 읽지 않는다. 사용량은 응답의 `usage.input_tokens`·`output_tokens`가 정수일 때만 담는다.

## SD-6. 최소 권한과 README (NFR2.354, BR359.1)

README 절 '브리핑(Bedrock)'의 정책 예는 AWS "Global cross-Region inference"의 세 부분 정책을 그대로 따른다. 동작은 모두 `bedrock:InvokeModel` 하나다.

1. `arn:aws:bedrock:<region>:<account-id>:inference-profile/global.anthropic.claude-opus-5-5`, 조건 `aws:RequestedRegion` = `<region>`
2. `arn:aws:bedrock:<region>::foundation-model/anthropic.claude-opus-5-5`, 조건 `aws:RequestedRegion` = `<region>`과 `bedrock:InferenceProfileArn` = 1의 ARN
3. `arn:aws:bedrock:::foundation-model/anthropic.claude-opus-5-5`, 조건 `aws:RequestedRegion` = `unspecified`와 `bedrock:InferenceProfileArn` = 1의 ARN

- 리전 칸이 빈 3의 꼴은 문서가 요구하는 것이다("intentional and required"). `*` 와일드카드는 쓰지 않는다.
- 지역 프로필(`us.` 등)을 쓰는 사람을 위해, 같은 꼴에서 1의 접두를 바꾸는 법을 한 줄로 적는다. 지역 프로필은 리전이 여럿이라 2를 처리 리전마다 둔다. 그 목록은 AWS 문서 링크로 대신한다.
- 출처 링크 둘을 README에 적는다. AWS "Global cross-Region inference"와 Anthropic "Claude on Amazon Bedrock (bedrock-runtime)"이다.
- 계정 번호는 `<account-id>`뿐이다. 문서 시험은 ARN 꼴 12자리 숫자 0건, `"Resource": "*"` 0건을 단언한다.
- README에 Bedrock 모델 호출 로깅 안내도 한 줄 적는다. 요청자의 AWS 계정에서 그 로깅을 켜 두면, 보낸 사실 묶음(가명)이 그 계정의 CloudWatch·S3에 남는다. 앱 밖의 설정이므로 확인하라는 안내다.

## SD-7. 설정과 키 거절 (NFR2.353, BR355)

- 순수 `settings-rules.ts`가 꼴 검사와 키 꼴 검사를 한다(BR355.1·355.2). 섹션 해석 함수도 같은 검사를 쓴다(NFR6.355).
- 키 꼴 (3)의 환경 변수 값은 `process.env`를 그 자리에서 읽지 않는다. 시작할 때 main.ts가 넘긴 값 목록으로 비교한다. 순수 파일에는 시계·환경이 없다.
- 거절 응답의 `details.fields[]`에는 필드 이름과 이유만 있다. 값은 없다.
- 로그 줄 `briefing-settings-rejected`는 만들지 않는다. 기존 HTTP 오류 처리기의 400 줄(경로·코드)만 남는다.
- PUT 본문의 크기 한도는 기존 Fastify 한도 그대로다.

## SD-8. 시험과 네트워크 차단 (NFR9.351, NFR2.358)

**(1) 주입.**
- `bedrock-client.ts`는 `createBedrockPort(deps)`로 만든다.
- `deps`에는 셋이 든다. `requestHandler`(선택), `credentialsFor`(선택, 기본 `fromIni`), `trustedSecretValues`다.
- 서비스·화면 시험은 U33 가짜 포트를 쓴다.
- 실제 SDK 시험은 `requestHandler`에 가짜 처리기를 넘긴다. 처리기는 `handle(request)`가 받은 `HttpRequest`를 모으고, 고정 응답을 돌려준다.

**(2) 차단 도우미 `tests/u35-bedrock-client/fixtures/no-network.ts`.**
- `installNoNetwork()`가 바깥 길 여덟을 바꾼다(검토 Minor로 셋 더함).
  - `globalThis.fetch`
  - `http.request`·`get`, `https.request`·`get`
  - `http2.connect`
  - `net.connect`·`createConnection`과 `net.Socket.prototype.connect`. 마지막 것이 다른 길로 만든 소켓까지 덮는다.
  - `tls.connect`
  - `dns.lookup`과 `dns.promises.lookup`
- 바꾼 함수는 루프백이 아니면 `NoNetworkError`를 던진다. 루프백은 `127.0.0.1`, `::1`, `localhost`다.
- `afterAll`에서 원래 함수로 되돌린다.
- U35 서버 시험 파일은 모두 첫 줄에서 이 도우미를 부른다. 시험 `no-network-coverage.test.ts`가 `tests/u35-bedrock-client/server/**`의 모든 파일을 읽어 그 줄이 있는지 단언한다.
- 서버 프로젝트 전체(`setupFiles`)로 넓히는 일은 이번에 하지 않는다. 기존 3,195개 시험의 환경을 바꾸는 일이라, deferred-backlog에 남기고 U36이 다시 본다.

**(3) 실제 SDK 시험의 환경.**
- 시험마다 임시 폴더에 지어낸 설정 파일을 둔다(`[profile atlas-test]`, 지어낸 키).
- `AWS_CONFIG_FILE`·`AWS_SHARED_CREDENTIALS_FILE`로 그 파일을 가리킨다.
- 부딪치게 할 환경 변수도 지어낸 값으로 둔다. `AWS_ACCESS_KEY_ID`·`AWS_BEARER_TOKEN_BEDROCK`·`AWS_PROFILE=default`·`AWS_ENDPOINT_URL*`이다.
- 끝나면 원래대로 되돌린다.
- 키 값은 AWS 문서의 예시 꼴(`AKIAIOSFODNN7EXAMPLE` 꼴)을 따르되, 시험 안에서 지어낸 글자다. 실제 값이 아니다.

**(4) 실제 모드 꺼짐.** `enabledFor`는 U33 `fakeBriefingPolicy` 그대로다. U35는 실제 포트를 만들어 넘기기만 한다.

## SD-9. ADR-U35-1 — Bedrock 클라이언트로 `@aws-sdk/client-bedrock-runtime` InvokeModel을 쓴다

- **맥락.** 이번 인텐트의 새 실행 의존은 하나다(NFR7). FD는 세 가지를 정했다. 모델 id `global.` 추론 프로필, 권한 `bedrock:InvokeModel` 하나, 자격 증명은 프로필 하나(Q1 A)다.
- **결정.**
  - `@aws-sdk/client-bedrock-runtime`의 `InvokeModelCommand`로 Anthropic Messages 모양 본문을 보낸다.
  - 프로필은 `@aws-sdk/credential-provider-ini`의 `fromIni`로 읽는다(Q2 A의 둘째 의존, 새 패키지 0개).
  - 인증은 SigV4로 고정하고, 엔드포인트를 명시하고, 다시 보내기는 끈다.
- **결과.**
  - 새 패키지는 27개이고, audit은 0건이다.
  - 구조화 출력 스키마는 지원 부분집합으로 줄여 보낸다(SD-4).
  - Anthropic SDK의 편의 기능(타입, `parse`, 클라이언트 쪽 거부 대체 미들웨어)은 쓰지 않는다. 거부 대체는 FD에 없다.
  - 본문의 `anthropic_version`은 Bedrock 값으로 직접 적는다. 한 번의 실제 호출(Build and Test)이 이 조합을 처음 증명한다. 400이 나면 그 자리에서 고친다.
- **버린 대안.**
  - Mantle 클라이언트: 모델 id 꼴과 IAM 동작이 FD와 다르다. FD를 다시 열어야 하고 패키지도 106개다.
  - `@anthropic-ai/bedrock-sdk`의 옛 `AnthropicBedrock`: 같은 InvokeModel 경로지만 위 세 패키지를 모두 가져온다.
  - `Converse` API: 구조화 출력·effort 같은 Anthropic 본문 필드를 그대로 싣지 못한다.
- **보안 영향.**
  - 인증 방식·엔드포인트·자격 증명 원천을 모두 명시로 고정한다. 그래서 환경이 바뀌어도 앱은 지정 프로필의 서명으로만 지정 엔드포인트에 간다. 실제 SDK 시험이 이를 증명한다(SD-8 (3)).
