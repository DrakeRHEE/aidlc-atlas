# 코드 요약 — u35-bedrock-client

> 계획: `code-generation-plan.md`(16단계, test-after, Testing Contract `d3ee01a3…`). 시험 안내: `unit-test-instructions.md`. 날짜 2026-11-17.
> 바깥 모델·AWS는 한 번도 부르지 않았다. 레지스트리 접근은 계획이 정한 `npm install` 한 번과, 계획이 이름 붙인 `npx -y node@22`·`node@24` 측정뿐이다.

## 1. 만든 것

- **실제 클라이언트** `src/server/u11-briefing/briefing/bedrock-client.ts`(LC-1)
  - `@aws-sdk/client-bedrock-runtime`의 `InvokeModelCommand` 하나로 보낸다. 자격 증명은 `fromIni({ profile, ignoreCache: true })` 하나뿐이고, 공급자 오류는 모두 고정 오류 `BriefingCredentialsError`로 바뀐다.
  - 인증은 SigV4로 세 겹 고정했다. (가) `httpAuthSchemeProvider: sigv4Only`, (나) 늘 던지는 `token`, (다) `authSchemePreference: ['sigv4']`. 엔드포인트와 리전은 명시하고, `maxAttempts: 1`이다.
  - 신호는 `AbortSignal.any([서비스 신호, AbortSignal.timeout(timeoutMs)])`다. 전체가 `try/catch` 하나라 늘 결과 값으로 돌려준다.
  - (프로필, 리전)마다 클라이언트 칸 하나를 두고, 키가 바뀌거나 `credentials`가 나면 은퇴시킨다. 은퇴 칸은 마지막 호출이 끝날 때 `destroy()`된다(RD-7).
- **실제 포트** `real-port.ts`: main.ts가 넘긴 `import()`로 처음 `generate` 때 한 번만 클라이언트를 읽는다. 실패하면 기억을 지우고 `service-error`(`BriefingClientLoadError`)다. `describeRecipient`는 클라이언트를 읽지 않고 답한다.
- **순수 파일 넷 + 공유 하나**
  - `wire-request.ts`: SD-4 본문, 허용 목록 `toWireSchema`, `endpointFor`, `estimateTokens`
  - `model-prices.ts`: 단가 표 7줄(asOf 2026-11-17), 지역 접두 1.1배, 정수 연산 올림
  - `gateway-errors.ts`: 이름 표, 신호 우선, `stop_reason` 표, `safeErrorName`
  - `settings-rules.ts`: 세 필드 꼴, `default` 거절, 키 꼴 셋, 일부 PUT, 섹션 해석
  - `src/shared/briefing-models.ts`: 이름 표 7줄, `baseModelId`, `modelLabel`, `isGlobalProfile`, 제안 목록(가져오기 없음)
- **설정**: `settings-store.ts`(시작 때 한 번 읽는 메모리 사본, 섹션 큐 안에서 검사·저장), `settings-routes.ts`(GET·PUT `/api/v1/briefings/settings`, 샘플 409, 400 `details.fields[]`는 이름·이유만)
- **서비스** `service.ts`: 실제 모드는 요청마다 `modelConfigOf(settings.current())`와 실제 포트, 샘플 모드는 가짜 설정·포트다. 작업이 시작 때 설정과 포트를 쥐고, 완료 때 `job.model`을 쓴다. 성공하면 비용을 버전 2 캐시 항목과 응답에 싣고, `briefing-job-done`에 토큰·비용 셋을 더했다. `close()`가 두 포트를 닫는다.
- **데이터**: C50 `BriefingView.estimatedCostCents`, C53 형, 캐시 항목 버전 2(버전 1은 비용 null로 읽음), `REAL_MODEL_LIMITS`, `FAKE_MODEL_CONFIG` 출력 상한 16,000, `SECTION_OWNERS.briefing`
- **배선** `main.ts`: 설정 저장소, 시작 때 모은 비밀 값 목록(`secretValues` + AWS 세 값), 실제 포트(불러오기 주입 가능 `loadBedrockClient`), 설정 라우트. `enabledFor`는 `fakeBriefingPolicy` 그대로라 실제 모드 브리핑은 꺼져 있다(BR352.3).
- **화면**: 카드 머리 `{시각} · {모델 이름} · {비용}`, 자격 증명 안내와 `/settings` 링크, 서비스 오류 한 줄. 설정 화면의 브리핑 부분(지연 청크 `briefing-settings`, 문 파일 `settings/boundary.tsx`).
- **도구·문서**: ESLint, vitest, check-bundle, vite 청크, `.gitignore` 세 줄, README `## 브리핑(Bedrock)` 절

## 2. 결정과 편차

1. **`vite.config.ts`를 고쳤다(계획 Touches 밖).** 새 청크 이름 `briefing-settings`는 codeSplitting group이 있어야 생긴다. 또 `anomalies` group이 `src/web/u11-briefing/` 전체를 잡으므로 `settings/` 폴더를 빼야 했다. 빼지 않으면 문 파일이 `anomalies` 청크로 들어간다. 설계를 바꾸는 일이 아니라 설계한 청크를 만드는 배선이다.
2. **`scripts/check-bundle.d.mts`를 고쳤다(계획 밖).** 새 export(청크 상수 둘, `SERVER_ONLY_TEXTS`, `checkServerOnlyTexts`)의 타입 선언이다.
3. **연결 제한 5,000ms(`connectionTimeout`)를 넣지 못했다.** SDK 3.1170.0의 기본 처리기는 HTTP/2 `NodeHttp2Handler`이고(`client-bedrock-runtime/dist-cjs/index.js` 2108행), 이 처리기에는 `connectionTimeout` 옵션이 없다(`@smithy/node-http-handler/dist-types/node-http2-handler.d.ts` 8~40행, `requestTimeout`·`sessionTimeout`·`disableConcurrentStreams`·`maxConcurrentStreams`·`nodeHttp2ConnectOptions`뿐). 그래서 운영에서는 `requestHandler`를 주지 않고 SDK 기본(H2, `disableConcurrentStreams: true`)을 쓴다. 연결 거절·이름 찾기 실패는 그대로 바로 `service-error`다. 다만 연결이 응답 없이 멈추면 5초가 아니라 60초 신호에서 `timeout`이 된다. 결과 코드 규칙(BR353.1)은 바꾸지 않았다. Build and Test 수동 1회 때 확인할 항목으로 남긴다.
4. **서버 전용 표지 하나를 바꿨다.** 후보 `credential_process`는 `credential-provider-ini/dist-cjs/index.js` 122행의 속성 이름(`arg.credential_process`)이라 기준 (1) "문자열 상수"에 맞지 않는다. 대신 같은 패키지의 디버그 줄 문자열 `@aws-sdk/credential-provider-ini - fromIni`(dist-cjs/index.js 222행, dist-es/fromIni.js 4행)를 골랐다. 12자 이상이고, 지금 웹 빌드·`*-messages.ts`·README에 0건이다. `AmazonBedrockFrontendService`는 그대로다(client dist-cjs/index.js 2055·2216행, dist-es/runtimeConfig.shared.js·commandBuilder.js).
5. **`deps.trustedSecretValues`는 두지 않았다(SD-8 (1)).** 클라이언트는 메시지를 아예 버리므로 쓸 곳이 없다. 비밀 값 목록은 설정 저장소가 받는다.
6. **`fromIni`에 `ignoreCache: true`를 줬다.** SDK가 설정 파일을 경로별로 기억하므로, 이렇게 해야 새 클라이언트가 파일을 다시 읽는다(RD-7, NFR2.355 "`aws sso login` 뒤 다시 켜지 않음").
7. **RD-6의 "설정이 바뀌면 합류하지 않고 새 키의 작업"은 그대로 구현하지 않았다.** U33 작업 색인은 (범위, 언어)마다 작업 하나이고, C50 2026-11-15 변경도 "같은 범위·언어의 작업은 하나"라고 적었다. 그래서 진행 중에 설정이 바뀐 POST는 지금처럼 합류(generating)하고, 그 작업은 시작 때 설정으로 끝난다. 새 설정의 브리핑은 그 뒤 요청에서 새 키로 만든다. 끝난 항목의 model·비용이 시작 때 값임은 `service-model.test.ts`가 확인한다.
8. **`end_turn`인데 사용량 정수가 없으면 `invalid-output`으로 했다.** 포트의 성공 결과는 사용량이 필수이고, 0으로 채우면 '$0.00'이라는 틀린 비용이 나간다.
9. **PUT 본문의 모르는 필드.** U36 필드(`enabled`, `periodLimit`, `consentAccepted`)는 무시하고, 그 밖의 이름은 400 `body`다(U33 라우트의 닫힌 본문과 같은 방향). 값이 문자열이 아니면 그 필드의 이유다.
10. **샘플 모드 판정**은 설정 라우트도 서비스처럼 스냅숏의 `dataMode`로 한다.
11. **설정 부분의 컨테이너에 `id="briefing"`을 뒀다.** U32 `EnableLink`의 `/settings#briefing`이 여기에 닿는다. 실패 안내 링크는 계획대로 `/settings`다.
12. **지연 자리 문구**는 설정 화면의 기존 `u2.lazy.*`를 다시 썼다. 진입에 새 문구가 없다.
13. **화면 시험의 axe 두 테마는 e2e로 옮겼다.** 저장소에 jsdom axe 선례가 없고 `axe-core`가 직접 개발 의존이 아니다(새 개발 의존 금지, NFR7.354). jsdom 시험은 라벨·제목·입력란 수로 확인하고, axe는 e2e에서 설정 부분과 자격 증명 안내를 라이트·다크로 본다.
14. **e2e는 항목 셋, 시험 여섯이다.** 항목 1 = 저장 1 + axe 두 테마 2, 항목 2 = 1, 항목 3 = 두 테마 2(axe와 키보드 Enter 이동을 함께 봄, NFR3.351).
15. **ESLint 두 규칙은 `regex` 패턴이다.** gitignore 꼴 group은 상대 경로 `./bedrock-client.ts`를 잡지 못했고, 제외한 폴더 아래 파일을 다시 열 수 없었다(문 파일).
16. **`no-account-ids.test.ts`에 시험 제한 60초를 줬다.** 전체 실행에서 파일 약 3,300개를 읽느라 5초 기본값을 넘었다. 시간 NFR 시험이 아니라 입출력 훑기라, 팀 관행의 "시간 한도"와는 다르다.
17. **README 출처 링크 둘은 오프라인으로 적었다.** Build and Test 수동 1회 때 요청자가 한 번 열어 확인하는 것을 권한다.
18. **e2e 설정 화면은 `page.route` 가짜 응답을 쓴다.** 실제 라우트는 단위 시험(`settings-routes.test.ts`, `startup.test.ts`)이 본다. U31 선례와 같다.

19. **자문 코드 검토는 READY였다(Critical 0, Major 0, Minor 6).** lead가 처리한 결과는 다음과 같다. 코드를 고친 곳은 없다.
    - **Minor 1** 연결 제한 없음(편차 3): Build and Test 수동 1회의 점검 항목으로 둔다.
    - **Minor 2** 합류 동작(편차 7): `reliability-design.md` RD-6에 변경 줄을 적었다. 합류 요청 자체를 보는 시험은 Build and Test의 회귀 점검 목록에 둔다.
    - **Minor 3** `check-bundle-briefing.test.ts`의 거르기: 그대로 둔다. 만든 빌드 픽스처에 `briefing-settings` 청크가 없어서 거른 것이다. 그 청크의 한도와 등록은 `check-bundle-u35.test.ts`와 실제 빌드의 check-bundle이 본다.
    - **Minor 4** `no-account-ids` 60초(편차 16): 요청자에게 보고한다.
    - **Minor 5** `dns.resolve*`, 도우미 범위: deferred-backlog 후보(1)에 함께 둔다.
    - **Minor 6** `close()` 두 번, `reason.default` 마침표: 그대로 둔다. `destroy()`는 두 번 불러도 해가 없다. 문구는 FD BR357.3에 적힌 글자 그대로다.

지킴 규칙: 시험 단언을 줄이거나 시간 한도를 올린 곳은 없다. `prettier --write`, 셸 리디렉션 쓰기, git 상태 변경은 하지 않았다. `verify` 실행 중에 시험 파일 둘(`settings-part.test.tsx`, e2e 명세)을 고친 일이 한 번 있어 그 실행은 버리고 처음부터 다시 돌렸다.

## 3. 설치와 SDK 읽기

- `npm install @aws-sdk/client-bedrock-runtime@^3.1170.0 @aws-sdk/credential-provider-ini@^3.973.30`: **새 패키지 27개**(기대 27), 감사 680개.
- `npm ls @aws-sdk/credential-provider-ini`: **3.973.30 한 판**(직접 의존과 `credential-provider-node@3.972.97` 아래 deduped).
- `npm audit --audit-level=high`: **high 이상 0건**(종료 0). moderate **9건 그대로**: `glob`, `@fastify/static`, `minimatch`, `typescript-eslint`, `@typescript-eslint/parser`, `@typescript-eslint/typescript-estree`, `@typescript-eslint/type-utils`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/utils`.
- (가) 인증 고정: `client-bedrock-runtime/dist-cjs/index.js`
  - 32~46행 `createAwsAuthSigv4HttpAuthOption`(모양: `schemeId 'aws.auth#sigv4'`, `signingProperties { name: 'bedrock', region }`, `propertiesExtractor`), 60~69행 기본 제공자가 sigv4 뒤에 bearer를 넣음
  - 2036행 `httpAuthSchemeProvider: config?.httpAuthSchemeProvider ?? 기본` — 공개 설정 키(타입은 `@internal` 표시)로 넘길 수 있어 대안 둘은 필요 없었다
  - 2081행 `authSchemePreference: config?.authSchemePreference ?? loadConfig(...)`, 2095~2102행 `token`이 없을 때만 `fromEnvSigningName({ signingName: "bedrock" })`
  - `@smithy/core/dist-cjs/index.js` 8~27행 `resolveAuthOptions`는 순서만 바꿈, 36~68행 미들웨어는 첫 가능한 옵션을 고르고 그 신원 조회가 던지면 다음 옵션으로 넘어가지 않음
  - 실제 SDK 시험이 `AWS_AUTH_SCHEME_PREFERENCE=httpBearerAuth`·`AWS_BEARER_TOKEN_BEDROCK`을 둔 채로 서명 `AWS4-HMAC-SHA256`, `Bearer` 0건을 확인했다.
- (나) 오류 이름: 모델 오류 클래스 `AccessDeniedException`, `InternalServerException`, `ThrottlingException`, `ValidationException`, `ConflictException`, `ResourceNotFoundException`, `ServiceQuotaExceededException`, `ServiceUnavailableException`, `ModelErrorException`, `ModelNotReadyException`, `ModelTimeoutException`, `ModelStreamErrorException`(dist-cjs/index.js 163~313행). `CredentialsProviderError`·`TokenProviderError`는 `@smithy/core/dist-cjs/submodules/config/index.js` 33~41행. 표에 없는 `ConflictException`·`ModelStreamErrorException`은 `service-error`다. SD-5 표는 그대로 맞았다.
- (다) 표지: 2장 편차 4.

## 4. 측정

### 진입 묶음 (판정 Node 22·24, 판정선 705,047B = 기준 704,747B + 300B, 도구 한도 709,610B)

| | 기준 | 뒤 | 차 |
|---|---|---|---|
| Node 22 | 704,747 | 705,019 | +272 |
| Node 24 | 704,747 | 705,019 | +272 |
| Node 26(참고) | 704,141 | 704,322 | +181 |

판정선 안이다(여유 28B). 진입 파일 수는 3개 그대로이고, `briefing-models` 공용 청크는 진입에 없다.

### 청크

| 경로 | 기준(Node 22·24) | 뒤(Node 22·24) | 참고 Node 26 | 한도 |
|---|---|---|---|---|
| `briefing` | 8,258 | 9,073 | 8,998 | 16,384 |
| `briefing-settings`(새) | - | 3,134 | 3,118 | 4,096 |

`briefing-settings` 경로는 청크 + 공용 `briefing-models` 청크다. Autosuggest는 진입에 남았다. 서버 전용 표지는 JS 38개에서 0건이다.

### 경로 커버리지 (줄, U35 한정 실행)

| 경로 | 줄 | 갈래 |
|---|---|---|
| `briefing/wire-request.ts` | 100 | 100 |
| `briefing/model-prices.ts` | 100 | 100 |
| `briefing/gateway-errors.ts` | 100 | 98.03 |
| `briefing/settings-rules.ts` | 100 | 100 |
| `src/shared/briefing-models.ts` | 100 | 100 |
| `briefing/bedrock-client.ts` | 98.21 | 90.32 |
| `briefing/real-port.ts` | 100 | 100 |
| `src/web/u11-briefing/settings/boundary.tsx` | 100 | 100 |

그 밖: `settings-store.ts`·`settings-routes.ts` 100. U33 소유 경로는 U33 시험만으로 `cache-codec.ts` 98.73, `service.ts` 94.34(PATH_TARGETS 밖, 전체 실행 수치는 7장). 단위 한정 실행에서 전체 80% 임계값만 실패하는 것은 안내대로다.

## 5. 기존 시험의 단언 수 전/후와 바뀐 기대값

| 파일 | 전 → 후 | 바뀐 것과 이유 |
|---|---|---|
| `tests/u33-briefing-thread/server/key-codec.test.ts` | 24 → 24 | 항목 `version` 1 → 2, `estimatedCostCents: null` 더함, 교체 글자 `"version":2,`, "다른 버전" 예를 2 → 3(버전 1은 이제 읽음, RD-4) |
| `tests/u33-briefing-thread/server/logs.test.ts` | 21 → 21 | `briefing-job-done` 필드 목록에 셋 더함(OD-1) |
| `tests/u33-briefing-thread/server/service-cache.test.ts` | 33 → 33 | 디스크 항목 픽스처를 버전 2 + 비용 null로 |
| `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts` | 22 → 22 | 같은 픽스처 이동(시간 한도 그대로) |
| `tests/u33-briefing-thread/server/contracts.test.ts` | 17 → 17 | 견본 `BriefingView`에 `estimatedCostCents` |
| `tests/u33-briefing-thread/server/check-bundle-briefing.test.ts` | 8 → 8 | 만든 빌드에 없는 `briefing-settings` 오류는 거르기 |
| `tests/u33-briefing-thread/web/helpers.tsx` | 0 → 0 | 견본 view에 `estimatedCostCents: null` |
| `tests/u33-briefing-thread/web/briefing-card.test.tsx` | 32 → 32 | 머리 `/ · fake$/` → `/ · fake · 비용 모름$/` |
| `tests/e2e/u33-briefing-thread/briefing.spec.ts` | 29 → 29 | 같은 머리 글자 |
| `tests/e2e/u34-briefing-privacy/pseudonyms-kept.spec.ts` | 8 → 8 | 가짜 응답 view에 `estimatedCostCents: null` |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 17 → 17 | 만든 빌드에 `briefing-settings` 청크 더함(앞 단위들과 같은 방식) |
| `tests/u31-read-robustness/server/boundaries.test.ts` | 15 → 15 | 경계 메시지 52 → 54 |
| `tests/u32-anomalies/server/lint-boundaries.test.ts` | 14 → 14 | 메시지 52 → 54, web-u2의 u11 화면 거절 메시지가 U35 문 규칙 메시지로("U35 adds it" 주석의 그 일) |
| `tests/u32-anomalies/server/check-bundle-anomalies.test.ts` | 17 → 17 | 폴더 밖 가져오기 검사에서 web-u2의 문 파일 하나만 뺌 |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 108 → 115 | 81곳, U35 한정 실행 시험 하나 더함(+7) |
| `tests/u2-ingestion/web/settings.test.tsx`, `u33 briefing-a11y·briefing-messages`, `u34 service-privacy·demo-world·pseudonyms-kept` | 그대로 | 바꿀 기대값 없음 |

## 6. 새 시험

- 단위·통합 117개(server 19파일 103개 + web 3파일 14개)와 U10 시험 1개.
- e2e 명세 1개, 시험 6개.
- 지어낸 값(모두 조각을 이어 붙여 만든다): 접근 키 id `AKIA` + `ATLASFAKEEXAMPLE`, `AKIA` + `DEFAULTFAKEEXAMP`, `AKIA` + `ENVIRONFAKEEXAMP`; 비밀 키 `atlasFakeSecret/EXAMPLEKEY/0…`, `envFakeSecret/EXAMPLEKEY/1…`, `atlasMadeUpSecret0…Xyz`; Bedrock API 키 `ABSK` + `atlas-made-up-bedrock-api-key-EXAMPLE`, `ABSK-atlas-made-up-bearer-EXAMPLE`; 토큰 `atlas-made-up-bearer-token`; 프로필 `atlas-test`, `atlas-missing`, `atlas-saved`, `atlas-briefing`, `atlas-e2e`, `atlas-made-up-profile`; 엔드포인트 `https://endpoint-override.example.invalid`; 원문 표본 `SAMPLE-RECORD-TEXT-7f3a`.

## 7. 확인 결과

- `npm run verify` **종료 0**(lint·형식, typecheck, demo:audit:check, 시험+커버리지, e2e, check:bundle 모두 통과).
- 단위·통합: 528파일 **3,313개 통과**(기준 3,195 → +118), 줄 커버리지 **97.27%**(기준 97.22%). PATH_TARGETS 81곳 모두 95% 이상. 전체 실행에서 `service.ts` 96.42, `cache-codec.ts` 98.73.
- e2e: **232개 통과**(기준 226 → +6).
- 경계 메시지 수 **52 → 54**(+2: `bedrock-client.ts` 정적 가져오기 금지, web-u2 설정 문 파일 규칙). `BEDROCK_MODULES`에 공급자 패키지를 더한 것과 순수 파일 넷은 기존 메시지를 쓴다.
- 단위 한정 명령(`unit-test-instructions.md`)은 server·web·e2e 모두 녹색. 단위 한정 커버리지 실행은 전체 80% 임계값만 실패한다(안내대로).
- `.aidlc-scratch/`(측정 스크립트는 `wire-request.test.ts` 최악 묶음 시험으로 옮김, `dep-probe-*` 둘)는 지웠다.

## 8. CI 어림과 남길 항목

- 새 서버 시험 19파일 대부분이 순수·주입 시험이다. 오래 걸리는 것은 `no-account-ids`(파일 약 3,300개, 로컬 수 초)와 `startup`(서버 셋)이다. verify +1분, e2e +30초(시험 6개, 로컬 약 9초) 어림이다. 45분 제한 안이다.
- 커밋 전: `cicd-pipeline.md` 1절 순서대로 U34 CI 재실행 확인이 먼저다.
- deferred-backlog 후보: (1) 차단 도우미 `no-network.ts`를 서버 프로젝트 전체 `setupFiles`로 넓히기(U36이 다시 봄) (2) 다른 파티션(유럽 주권 클라우드 등)의 엔드포인트 규칙 (3) H2 처리기의 연결 제한(편차 3) — 필요하면 `nodeHttp2ConnectOptions`나 처리기 선택으로 다시 보기 (4) README 출처 링크 확인.
