# 논리 구성 요소 — U35 u35-bedrock-client

> 입력: 이 단위 NFR 요구 전부(`nfr-requirements/*.md`), 기능 설계 `functional-design/functional-spec.md`(1절 범위표), 계약 C50·C53·C54, 이 단계의 성능·보안·신뢰성·확장성·관측 설계, 지금 코드(`src/server/u11-briefing/`, `src/web/u11-briefing/`, `src/web/u2-ingestion/SettingsPage.tsx`, `src/server/main.ts`, `eslint.config.js`, `vitest.config.ts`, `scripts/check-bundle.mjs`).
>
> 배포 단위는 지금처럼 로컬 프로세스 하나다(서버 + 정적 웹). 새 프로세스·저장소·네트워크 구성 요소는 없다. 바깥으로 나가는 길은 Bedrock 호출 하나만 더해진다.

## LC-1. 구성 요소 표

| ID | 파일(새/변경) | 종류 | 하는 일 | 경계·소유 |
|---|---|---|---|---|
| LC-1 | `src/server/u11-briefing/briefing/bedrock-client.ts`(새) | 서버, SDK | `createBedrockPort(deps)`: 클라이언트 캐시(SCD-1), SigV4·명시 엔드포인트·`fromIni`(SD-2·SD-3), `InvokeModelCommand`, 신호, 결과 값(RD-1), `describeRecipient`의 `crossRegion` | Bedrock 패키지 둘을 가져오는 유일한 파일(ESLint `BEDROCK_MODULES`). U35 소유, PATH_TARGETS 95% |
| LC-2 | `briefing/real-port.ts`(새) | 서버 | 불러오기 함수를 주입받아 LC-1을 처음 `generate` 때 한 번 동적 가져오기, 실패하면 `service-error`(성능 설계 4절) | LC-1을 정적으로 가져오지 않음(ESLint). U35 소유, 95% |
| LC-3 | `briefing/wire-request.ts`(새, 순수) | 서버 순수 | 본문 만들기, `toWireSchema`, `endpointFor`, `estimateTokens`(SD-4, 성능 설계 2절) | `BRIEFING_PURE_FILES`. U35 소유, 95% |
| LC-4 | `src/shared/briefing-models.ts`(새, 순수) | 공유 순수 | 모델 이름 표, `baseModelId`(접두 떼기), `modelLabel`, `isGlobalProfile`, 제안 목록 | 서버와 웹(`briefing`·`briefing-settings` 청크)이 함께 가져옴. 진입은 가져오지 않음. `BRIEFING_PURE_FILES`(`briefing/` 폴더 전용 목록) 밖이다. 기존 `src/shared` 쪽 린트 규칙을 따르고, 새 블록은 두지 않는다. 가져오기가 없는 순수 파일임은 그 파일 시험이 소스를 읽어 단언한다(검토 Minor). U35 소유, 95% |
| LC-5 | `briefing/model-prices.ts`(새, 순수) | 서버 순수 | 단가 표(asOf), 접두 배수 1.1, `estimateCostCents(usage, modelId)`(정수 연산 올림) | `BRIEFING_PURE_FILES`. U35 소유, 95% |
| LC-6 | `briefing/gateway-errors.ts`(새, 순수) | 서버 순수 | `codeOfError`, `codeOfResponse`, `safeErrorName`(SD-5) | `BRIEFING_PURE_FILES`. U35 소유, 95% |
| LC-7 | `briefing/settings-rules.ts`(새, 순수) | 서버 순수 | BR355.1 꼴, `default` 거절, BR355.2 키 꼴(넘겨받은 비밀 값 목록), `parseBriefingSettings`, 일부 PUT 합치기 | `briefing/` 폴더에 두어 `BRIEFING_PURE_FILES` 목록에 이름만 더한다(검토 Minor). U35 소유, 95% |
| LC-8 | `briefing/settings-store.ts`(새) | 서버 | app-settings 섹션 `briefing` 읽기·쓰기, 메모리 사본, `current()` | `sections` 구조 타입만 받음. U35 소유 |
| LC-9 | `briefing/settings-routes.ts`(새) | 서버 | GET·PUT `/api/v1/briefings/settings`(C53), 샘플 모드 409, 400 `details.fields[]` | 기존 http-boundary의 Host·Origin 검사 아래 |
| LC-10 | `briefing/service.ts`, `cache-codec.ts`, `port.ts`(변경) | 서버 | 요청마다 모델 설정, `job.model`, 비용 저장, 캐시 버전 2, 로그 필드(RD-4·RD-6·OD-1). `FAKE_MODEL_CONFIG`의 출력 상한을 16,000으로 맞춤 | U33 소유 파일. U35가 분기를 더하므로 U33 시험에 더해 U35 시험이 새 분기를 덮는다. 경로 95%는 전체 실행으로 지킨다 |
| LC-11 | `src/server/main.ts`(변경) | 진입 | 설정 저장소·실제 포트 만들기, 시작 때 비밀 값 목록 넘기기, 라우트 등록, `enabledFor`는 그대로(BR352.3) | 감싸 넘기기만 |
| LC-12 | `src/web/u11-briefing/settings/boundary.tsx`(새) | 웹 진입 | `BriefingSettingsPlace`(U30 `LazyPlace`, 청크 `briefing-settings`) | web-u2가 가져오는 유일한 u11-briefing 파일(ESLint) |
| LC-13 | `src/web/u11-briefing/settings/BriefingSettingsPart.tsx`(새) | 웹 청크 | 입력란 셋(Input·Input·Autosuggest), 안내, 필드 오류, [저장], 샘플 모드 한 줄(BR357.3) | 청크 `briefing-settings` |
| LC-14 | `src/web/u11-briefing/briefing/BriefingCard.tsx`, `briefing-messages.ts`(변경) | 웹 청크 | 머리 `{시각} · {이름} · {비용}`, 자격 증명 링크, 서비스 오류 한 줄(BR357.1·357.2) | 청크 `briefing` |
| LC-15 | `src/web/u2-ingestion/SettingsPage.tsx`(변경) | 웹 진입 | 조직 기준선 자리 다음에 `BriefingSettingsPlace` 한 줄 | web-u2 |
| LC-16 | `eslint.config.js`, `vitest.config.ts`, `scripts/check-bundle.mjs`(변경) | 도구 | `BEDROCK_MODULES` + 공급자 패키지, LC-1 정적 가져오기 금지, web-u2 → LC-12만, `BRIEFING_PURE_FILES`에 넷 더함(`wire-request`·`model-prices`·`gateway-errors`·`settings-rules`), PATH_TARGETS 73 → 81(LC-1~7 일곱 + LC-12 문 파일 하나), 새 청크·서버 전용 표지 검사(`SERVER_ONLY_TEXTS`) | 경계 메시지 수의 변화와 이유는 코드 요약에 |
| LC-17 | `README.md`(요청자의 파일, 변경) | 문서 | '브리핑(Bedrock)' 절(SD-6) | 자리·제목은 코드 계획 승인 때 보임 |
| LC-18 | `tests/u35-bedrock-client/**`(새) | 시험 | 차단 도우미, 실제 SDK 시험, 순수·서비스·라우트·화면·e2e 시험(SD-8) | CI는 AWS 자격 증명 없음 |

## LC-2. 실패 영역과 파급

| 실패 | 닿는 곳 | 닿지 않는 곳 |
|---|---|---|
| Bedrock 호출 실패(다섯 코드) | 그 범위의 브리핑 카드(실패 안내) | 특이점 목록, 다른 화면, 다른 범위의 브리핑, 캐시된 브리핑 |
| 클라이언트 불러오기 실패 | 그 호출(`service-error`), 다음 호출이 다시 시도 | 앱 시작, 샘플 모드 |
| 자격 증명 실패 | 그 호출(`credentials`), 클라이언트 버림 | 설정 파일, 다른 출처 읽기 |
| 설정 섹션 깨짐 | 브리핑 설정만 기본값(보관 파일 하나) | 다른 설정 섹션 |
| 캐시 버전 다름 | 그 항목 버리고 다시 만듦 | 다른 항목 |

## LC-3. 공유 자원

- **app-settings 폴더(0700/0600).** 섹션 `briefing` 하나를 새로 쓴다. 쓰는 쪽은 LC-8 하나다.
- **브리핑 디스크 캐시.** U33 폴더 그대로다. 항목 버전만 2가 된다.
- **pino 로거.** `logBriefing` 하나로만 쓴다.
- **바깥 네트워크.** Bedrock 엔드포인트 하나(LC-1)다. CSP `connect-src`는 그대로다. 브라우저는 바깥으로 가지 않는다.
