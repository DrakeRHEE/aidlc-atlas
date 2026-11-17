# 단위 시험 안내 — u35-bedrock-client

## 러너·설정

지금 쓰는 Vitest(server·web)와 Playwright를 그대로 쓴다. 새 러너와 새 개발 의존은 없다. 새 실행 의존 둘은 시험에서 실제 SDK로 쓰되, 네트워크는 열지 않는다.

- **server 프로젝트**(node) `.test.ts`
  - 대상: 순수, 코덱, 차단 도우미, 실제 SDK, 실제 포트, 설정 저장소, 라우트, 서비스, 시작, 린트·묶음·문서·계정 번호 시험
  - 자리: `tests/u35-bedrock-client/server/`
  - `vitest.config.ts` server `include`에 `tests/u35-bedrock-client/server/**/*.test.ts`를 더한다.
- **web 프로젝트**(jsdom + Testing Library) `.test.tsx`
  - 대상: 카드 머리, 실패 안내, 설정 부분
  - 자리: `tests/u35-bedrock-client/web/**/*.test.tsx`
- **perf 프로젝트:** 더하지 않는다(10파일 그대로).
- **시험 틀** — `tests/u35-bedrock-client/fixtures/`
  - `no-network.ts`: `installNoNetwork()`. 바깥 길 여덟(fetch, http·https request/get, http2.connect, net.connect·createConnection·Socket.prototype.connect, tls.connect, dns.lookup·dns.promises.lookup)에서, 루프백이 아니면 `NoNetworkError`를 던진다. `afterAll`에서 원래대로 되돌린다.
  - `aws-env.ts`
    - 임시 폴더에 지어낸 `config`·`credentials` 파일을 만든다(`[profile atlas-test]`, 지어낸 키).
    - `AWS_CONFIG_FILE`·`AWS_SHARED_CREDENTIALS_FILE`을 둔다.
    - 부딪치게 할 환경 변수를 둔다: `AWS_ACCESS_KEY_ID`, `AWS_BEARER_TOKEN_BEDROCK`, `AWS_PROFILE=default`, `AWS_ENDPOINT_URL`, `AWS_ENDPOINT_URL_BEDROCK_RUNTIME`
    - `restore()`로 원래대로 되돌린다.
  - `capture-handler.ts`: SDK `requestHandler` 자리에 넣는 가짜 처리기다. 받은 `HttpRequest`를 모으고, 정한 응답(성공 본문, 오류 상태와 오류 종류 머리, 신호가 끊길 때까지 기다림)을 돌려준다.
- **첫 줄 규칙:** U35 server 시험 파일은 모두 첫 줄에서 `installNoNetwork()`를 부른다. `no-network-coverage.test.ts`가 이를 확인한다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u35-bedrock-client
npx vitest run --project web tests/u35-bedrock-client
npx playwright test tests/e2e/u35-bedrock-client
```

- 첫 시험을 쓰기 전에, 빈 폴더에서 앞의 두 명령이 "no test files"로 끝나는지 확인한다.
- 첫 `.ts`·`.tsx` 시험을 쓴 뒤 각각 잡히는지 다시 본다.

**경로 커버리지.** 아래 명령으로 잰다.

```bash
npx vitest run --coverage tests/u35-bedrock-client
```

- 이 단위가 소유하는 PATH_TARGETS 여덟 곳은 이 단위 시험만으로 각각 95% 이상이어야 한다.
  - `briefing/{wire-request,model-prices,gateway-errors,settings-rules,bedrock-client,real-port}.ts`
  - `src/shared/briefing-models.ts`
  - `src/web/u11-briefing/settings/boundary.tsx`
- 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

**이 단위가 고치지만 U33이 소유하는 경로.** U33 시험만으로 잰다.

```bash
npx vitest run --coverage tests/u33-briefing-thread   # cache-codec.ts 등
```

`cache-codec.ts`는 95% 이상이다. 버전 갈래가 U33 시험으로 덮이지 않으면 갈래 판정을 순수 함수로 뗀다. 소유는 바꾸지 않는다.

## 코드 생성 중의 회귀 확인

```bash
npx vitest run tests/u2-ingestion tests/u10-visual-kit tests/u31-read-robustness tests/u33-briefing-thread tests/u34-briefing-privacy tests/u35-bedrock-client
npx playwright test tests/e2e/u33-briefing-thread tests/e2e/u35-bedrock-client
```

## 예상 시험 (약 110 + e2e 항목 셋)

| 파일 | 내용 | 수 |
|---|---|---|
| server/briefing-models.test.ts | 이름 표, 접두 떼기, 모르는 id, 제안 목록, 표 줄 ≤ 20, 가져오기 없음 | ~5 |
| server/cache-codec-v2.test.ts | v2 왕복, v1 → null, v3 버림, 모르는 필드 | ~4 |
| server/wire-request.test.ts | 본문 필드, 시스템·데이터 자리, 허용 목록 스키마, 엔드포인트, 최악 묶음 어림 ≤ 40,000 | ~10 |
| server/model-prices.test.ts | 올림·0·최소 1센트, 접두 1.1배, 모르는 모델 null, 정수 연산 | ~8 |
| server/gateway-errors.test.ts | 이름 표, 신호 우선, 멈춘 까닭 표(가드레일 포함), JSON 아님, `safeErrorName` | ~12 |
| server/settings-rules.test.ts | 세 필드 꼴, `default`, 리전 경계, 키 꼴 셋, 오탐 없음, 일부 PUT, 공백, parse | ~12 |
| server/lint-pure.test.ts | 새 순수 넷의 순수 규칙 | ~2 |
| server/no-network.test.ts, no-network-coverage.test.ts | 여덟 길 차단, 루프백 통과, 원복, 첫 줄 규칙 | ~6 |
| server/bedrock-client.test.ts | 실제 SDK + 주입 처리기: 서명·접근 키 id·Bearer 없음·호스트, 없는 프로필 + 토큰 → 0회, SSO 만료, 429 → 1회, 시간 초과, 신호, 이름 표, 멈춘 까닭, 표본 0건, 칸 다시 쓰기·은퇴·`destroy` 순서, `describeRecipient` | ~16 |
| server/real-port.test.ts | 세는 불러오기 0 → 1 → 1, 실패 → service-error, 다시 시도 | ~4 |
| server/settings-store.test.ts | 기본값, 저장, 깨진 섹션(보관·warn·값 0건), 읽기 횟수, 쓰기 실패 | ~6 |
| server/settings-routes.test.ts | GET·PUT·일부, 400 넷(값 0건), `default`, 샘플 409, Origin 거부, 경로 목록 | ~8 |
| server/service-model.test.ts | 키의 modelId, 작업이 설정을 쥠, 비용 저장·캐시 적중, null, 로그 키 목록, 표본 0건, 응답 필드 | ~8 |
| server/startup.test.ts | 실제 모드 꺼짐, 시작에 Bedrock 패키지 없음, 가짜 경로 그대로 | ~3 |
| server/lint-boundaries-u35.test.ts | 두 패키지 경계, 정적 가져오기 금지, web-u2 문 파일만 | ~3 |
| server/check-bundle-u35.test.ts | 표지 검사, 새 청크 등록 | ~2 |
| server/no-account-ids.test.ts | 추적 글 파일에서 두 꼴 0건 | ~1 |
| server/readme-bedrock.test.ts | 권한·전용 프로필·기본 금지·ARN 12자리 0건·`Resource *` 0건 | ~1 |
| web/card-meta.test.tsx | 비용 숫자·null·ko·en, 이름·id·fake | ~4 |
| web/failure-guides.test.tsx | 다섯 코드, 설정 링크, 서비스 오류 한 줄 | ~3 |
| web/settings-part.test.tsx | 입력란 셋·키 입력란 없음, 제안, 400 문구, `default` 문구, 저장됨, 샘플, axe 두 테마 | ~5 |
| e2e/u35-bedrock-client/briefing-settings.spec.ts | 설정 부분(거절·저장·axe 두 테마), 카드 머리, 설정 링크 이동 | 3 |
| U33·U34·U2 시험(기대값 이동) | 캐시 버전, 로그 키, 응답 필드, 카드 머리, 설정 자리 | 단언 수 그대로 |
| U10 vitest-config 시험 | PATH_TARGETS 81, U35 한정 실행 include | 기존 수 이상 |

## 커버리지 목표

- **새 경로 여덟:** PATH_TARGETS 95%, 소유 `u35-bedrock-client`. 이 단위 시험만으로 95% 이상이어야 하고, 실측을 코드 요약에 적는다.
- **`cache-codec.ts`, `service.ts` 등 U33 경로:** U33 시험만으로 95% 이상이다. 소유 목록은 바꾸지 않는다.
- **프로젝트 전체 줄 커버리지 80%:** Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- **시험 데이터는 두 가지뿐이다.**
  - 데모 데이터
  - 시험 파일 안에서 지어낸 값: AWS 키(AWS 문서 예시 꼴의 지어낸 글자), 프로필 이름, 원문 표본, 오류 이름
- **쓰지 않는 것:** 실제 사내 데이터, 실제 계정 번호, 실제 프로필 이름, 실제 키
- 지어낸 키·이름 목록은 코드 요약에 적는다.
- **실제 SDK 시험:** `requestHandler`를 주입한 진짜 `BedrockRuntimeClient`로 한다. 소켓이 열리지 않는다. 차단 도우미가 두 번째 겹이다.
- **서비스·화면 시험:** U33 가짜 포트를 쓴다.
- **e2e:** 가짜 경로(`ATLAS_E2E_FAKE_BRIEFING`)나 `page.route` 가짜 응답을 쓴다.
- **환경 변수:** 시험이 바꾼 환경 변수는 시험마다 원래대로 되돌린다. 임시 폴더는 `afterEach`·`afterAll`에서 지운다.
- **기존 시험의 기대값을 옮길 때:** 단언 수를 유지하고 이유를 코드 요약에 적는다.
- **바깥 호출:** 시험과 CI는 바깥 모델·AWS·네트워크를 부르지 않는다.
