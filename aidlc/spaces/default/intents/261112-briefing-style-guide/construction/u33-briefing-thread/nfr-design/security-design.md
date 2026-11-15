# 보안 설계 — U33 u33-briefing-thread

> 입력: `nfr-requirements/security-requirements.md`(NFR2.331~2.339, 2절 개인정보 판단, 3절 위협), `observability-requirements.md`(NFR6.338~6.340), `tech-stack-decisions.md`(NFR11.331), `functional-design/rules.md`(BR331.6, BR335.8, BR336.2, BR337.1~337.3, BR338.1~338.3, BR339.2), project.md Forbidden 세 규칙, 팀 관행 Deployment(127.0.0.1, Host·Origin, CSP, AWS 자격 증명). 대조한 코드: `src/server/http/app.ts`(`registerGuards` — Host 전부, 안전하지 않은 메서드는 Origin 필수), `src/server/u2-ingestion/routes.ts`(`jsonOnly` 415), `src/server/u10-value-insights/routes.ts`(`bodyLimit`), `src/server/u11-briefing/anomalies/routes.ts`(`closedQuery`, no-store), `src/server/app-settings/{read-cache.ts,sections.ts,data-dir.ts}`, `src/server/error-fields.ts`, `eslint.config.js`(u11 서버 블록, `dynamicLoadSelectors`, `clockSelectorsWith`), `scripts/check-bundle.mjs`(`ENTRY_FORBIDDEN_TEXTS`), `playwright.config.ts`.

## 1. 통제

| ID | 통제 | 어디서 | 요구 |
|---|---|---|---|
| SC-1 | **경로 입력.** GET은 닫힌 질의다(`spaceKey`·`intentKey` 가운데 하나, `lang`). 모르는 이름, 같은 이름 두 번, 두 키 다 또는 둘 다 없음, 빈 값, `MAX_KEY_LENGTH` 넘는 값, `lang`이 `ko`·`en`이 아님은 400이고 고정된 필드 이름만 돌려준다. POST는 `bodyLimit: BRIEFING_BODY_LIMIT = 1_024`, `preValidation` 415(`application/json`만), Fastify 본문 스키마(`additionalProperties: false`; 선택 `spaceKey`·`intentKey`(1~`MAX_KEY_LENGTH`자), `lang` enum, `packHash` `^[0-9a-f]{64}$`, `regenerate` boolean 선택) 400이다. "`spaceKey`와 `intentKey` 가운데 정확히 하나"는 스키마의 `oneOf`가 아니라 핸들러 첫 줄이 본다(GET `scopeOf`와 같은 고정 필드 이름 `scope`로 400). `jsonOnly`는 u2 경로 파일 안의 지역 함수라 가져오지 않고, 같은 열 줄을 이 경로 파일에 둔다. **no-store는 경로 플러그인의 `onSend` 훅으로 단다(검토 Minor).** 핸들러 앞에서 끝나는 400(스키마)·413·415에도 붙는다. 앱 훅이 보내는 403에 붙는지는 시험이 확인한다. 붙지 않으면 403은 앱 공통 응답 그대로다(값이 없는 고정 오류 본문). 오류 본문은 기존 C1 모양이고 받은 값을 되돌려주지 않는다. | `briefing/routes.ts` | NFR2.331 |
| SC-2 | **묶음 입력 타입.** `FactPackInput`의 필드는 숫자·enum·이름 글자(인텐트 라벨, 단계 이름, 스페이스 이름)뿐이다. 질문·답변·문서 본문, 결정 내용, deferred-backlog 메모, `displayName`·`personId`·`personKey`·`reviewer`를 담을 자리가 타입에 없다. 재료 모으기는 문이 준 객체를 펼치지 않고 필드를 하나씩 옮긴다. 이름 글자는 `[\p{Cc}\p{Cf}]`(제어 문자와 보이지 않는 서식 문자, 방향 바꿈 문자 포함)를 지운 뒤 코드 포인트 120개로 자른다. 정규식은 글자 그대로의 정규식이다(실행 중 `RegExp`를 만들지 않음). | `briefing/materials.ts`, `briefing/fact-pack.ts` | NFR2.332 |
| SC-3 | **포트 입력(C54 그대로).** `BriefingModelPort.generate({ modelId, region, profileName, instructions, pack, outputSchema, lang, effort, maxInputTokens, maxOutputTokens, timeoutMs, signal })`. `instructions`는 `prompt.ts`의 고정 글이고(`PROMPT_VERSION = 'u33-1'`), 묶음과 상관없이 같은 글자다. 묶음은 `pack`(C55 `FactPack` 객체) 하나로만 간다. U35의 실제 구현은 그것을 직렬화해 데이터 영역(사용자 메시지의 구분된 데이터 칸)에만 싣는다. 결과는 C54 그대로 `{ ok: true, output: unknown, usage, stopReason }` 또는 `{ ok: false, code, errorName, usage? }`이고 메시지 원문은 없다. `usage`는 캐시 항목의 필수 값(entities.md `BriefingCacheEntry.usage`)으로 저장한다. **keyId는 호출 전에 낸다.** 모델 설정 `BriefingModelConfig { modelId, region, profileName, effort, maxInputTokens, maxOutputTokens, timeoutMs }`는 main.ts가 서비스를 만들 때 넘기고, keyId의 `modelId`는 이 설정에서 온다. U33의 설정은 가짜용 값(`modelId: 'fake'`, 지역·프로필 빈 글자, 토큰 상한은 시작값)이고, U35·U36이 실제 값을 정한다. C54에 없던 것은 `signal`(AbortSignal, 감시 시간에 끊으려고) 하나다. 계약에 변경 메모를 남긴다. `describeRecipient`는 U36 동의 모달이 쓰므로, U33 가짜는 `{ crossRegion: false }`만 돌려준다. | `briefing/port.ts`, `briefing/prompt.ts`, `briefing/service.ts` | NFR2.333, BR335.8 |
| SC-4 | **로그 값.** 로그 줄은 닫힌 타입 `BriefingLog`(observability-design.md 1절)으로만 쓴다. 필드는 범위 종류, 언어, 결과 코드, 버린 수, 사실 수, ms, keyId 앞 8자, 이유 이름, 오류 이름·코드뿐이다. 오류는 U31 `errorFields`(이름·코드·종류)로만 바꿔 싣는다. 묶음·지시문·출력·라벨·범위 키는 로그에 없다. | `briefing/service.ts` | NFR2.334 |
| SC-5 | **캐시 파일 쓰기.** `src/server/app-settings/briefing-cache.ts`가 `briefings/`를 다루는 유일한 모듈이다(NFR5.2 쓰기 경계). 폴더는 첫 쓰기 때 0700으로 만들고, 넓은 권한은 줄이고 경고 한 줄을 남긴다. 링크이거나 폴더가 아니면 디스크 캐시를 끈다(메모리만). 파일 이름은 `^[0-9a-f]{32}\.json$`, 0600이다. 쓰기는 임시 `<이름>.tmp-<pid>-<임의>`를 `wx` 0600으로 열기 → fsync → 이름 바꾸기 직전 `isCurrent()` 확인 → rename → 폴더 fsync다(U31 `read-cache.ts`와 같음). 앱 데이터 폴더가 저장소 안이면 지금 `prepareDataDir`가 시작을 거부한다(`isInsideRepo`). 샘플 모드 항목은 디스크에 쓰지 않는다. | `app-settings/briefing-cache.ts` | NFR2.335 |
| SC-6 | **캐시 파일 읽기.** 파일은 믿지 않는 입력이다. lstat으로 일반 파일인지와 크기(256 KiB 이하)를 본다. reviver 없는 `JSON.parse` 뒤 `cache-codec.ts`가 알려진 필드만 새 객체에 옮기며 검사한다. 지는 경우는 이렇다: 모르는 필드, `__proto__`·`constructor`·`prototype` 키, 판 번호 다름, 모양·길이 어긋남, 파일 안의 키 여섯 값으로 다시 낸 keyId가 파일 이름과 다름. 진 파일은 지우고 이유 이름만 로그에 남긴다. 링크와 다른 이름의 파일은 읽지도 지우지도 않는다. | `app-settings/briefing-cache.ts`, `briefing/cache-codec.ts` | NFR2.336 |
| SC-7 | **가짜 포트 켜기.** main.ts가 시작 때 `options.env.ATLAS_E2E_FAKE_BRIEFING === '1'`을 한 번 읽는다(서버 u11은 process를 읽지 못함). 서비스는 요청마다 `enabledFor(snapshot.dataMode)`로 판단한다. U33의 정책은 `fakeFlag && dataMode === 'demo'`다. 실제 모드는 변수 값과 상관없이 off이고, 포트를 부르기 전에 끝난다. 켜진 채 시작하면 `briefing-fake-enabled` 경고 한 줄을 남긴다. e2e용 가짜의 `modelId`는 `fake`다. 이 변수는 `playwright.config.ts`의 브리핑 전용 두 번째 서버 환경에만 넣는다(reliability-design.md 7절). | `main.ts`, `briefing/service.ts`, `briefing/fake-port.ts` | NFR2.337 |
| SC-8 | **Bedrock 가져오기 경계.** 2절. 진입 금지 글자 `ENTRY_FORBIDDEN_TEXTS`에 `@aws-sdk/client-bedrock-runtime`·`@anthropic-ai/bedrock-sdk`를 더한다. 묶을 때 패키지 이름이 코드에 남지 않을 수 있으므로, 패키지를 들이는 U35가 실제 빌드에서 그 클라이언트에만 있는 글자 하나를 재서 더한다(이 문서가 넘기는 일). CSP `connect-src`는 그대로다(기존 CSP 시험). | `eslint.config.js`, `scripts/check-bundle.mjs` | NFR2.338, BR338.3 |
| SC-9 | **모델 글자 그리기.** 브리핑 부품은 문장·라벨·모델 표기를 모두 React 글자 자식으로 그린다. `react/no-danger`는 그대로다. 화면 시험은 `<b>굵게</b>`·`[x](y)`를 담은 문장이 그 글자 그대로 보이고 `b`·`a` 요소가 생기지 않음을 본다. | `src/web/u11-briefing/briefing/*` | NFR2.339 |

## 2. ESLint 경계 (NFR11.331, NFR2.338)

`eslint.config.js`는 flat config다. 같은 파일에 걸리는 뒤쪽 블록의 `no-restricted-imports`·`no-restricted-syntax`는 앞쪽 값을 통째로 바꾼다(U31 security-design.md 2절). 그래서 이렇게 넣는다.

1. **서버 u11 블록은 그대로 둔다.** `src/server/u11-briefing/**/*.ts` 블록이 이미 process·fs·네트워크 모듈, 실행 중 `RegExp`, `fetch`, 앞 단위 내부, U6·U7·U10 파일을 막는다. 브리핑 서버도 이 블록 안이다. U6·U10은 main.ts가 넘기는 구조 타입 문으로 받으므로 경계를 넓히지 않는다. 캐시 저장소도 main.ts가 넘긴다.
2. **브리핑 순수 블록(새 메시지 하나).** `briefing/{fact-pack,numbers,verify,key,cache-codec}.ts`에 `[...u11Syntax, ...clockSelectorsWith(m), performanceSelector(m)]`를 건다. m은 "briefing calculations are pure: no clock and no file system; the service passes asOfHour (BR331.7, BR333.4)"다. `node:crypto`는 막지 않는다(해시).
3. **Bedrock 경계(새 메시지 하나).** 상수 `BEDROCK_MODULES = ['@aws-sdk/client-bedrock-runtime', '@anthropic-ai/bedrock-sdk']`를 둔다. 정적 가져오기는 `patterns` 묶음 `{ group: [각 이름, 각 이름 + '/**'], message }`이고, 동적 `import()`·`require`는 하위 경로까지 맞추는 선택자다(`^(이름)(/.*)?$`, `dynamicLoadSelectors`의 접두 판). 검토가 `Linter.verify`로 이 선택자를 확인했다(하위 경로·`require`는 오류, 이름이 이어진 가짜 이름은 통과). 이 둘을 **모든 블록에 한 번에** 붙이려고 두 가지를 한다.
   - **바탕 블록을 새로 둔다(검토 Minor).** 지금 공통 블록(`**/*.{ts,tsx}`)에는 두 규칙이 없다. 그래서 그 블록 바로 뒤에 `files: ['**/*.{ts,tsx}']`이고 두 규칙에 Bedrock 묶음·선택자만 가진 블록을 더한다. 뒤의 어떤 블록도 두 규칙을 정하지 않는 파일(`src/shared/**`, `tests/**` 등)은 이 바탕 블록 값을 받는다.
   - **내보내기 직전에 `withBedrockBoundary(blocks)`가 훑는다.** 두 규칙이 `'error'` 배열인 블록에는 묶음과 선택자를 덧붙인다(이미 있으면 그대로). 그 규칙이 없는 블록은 건드리지 않는다. 바탕 블록 값이 그대로 남기 때문이다. 규칙을 `'off'`로 둔 블록(지금 `src/web/app-shell/visual`의 `no-restricted-syntax` 한 곳)은 Bedrock 선택자만 가진 `'error'`로 바꾼다.
   - 맨 뒤에 예외 블록 하나를 둔다. 대상은 `src/server/u11-briefing/briefing/bedrock-client.ts`이고, 서버 u11 블록의 두 규칙을 Bedrock 묶음 없이 다시 정한다. 같은 목록이 어긋나지 않도록 서버 u11 블록과 예외 블록은 같은 함수(`u11ServerImportRule()`, `u11ServerSyntaxRule()`)로 값을 만든다. 예외 블록은 훑기에서 뺀다. 파일은 U35가 만든다.
   - **`.js`·`.mjs`는 ESLint가 이 규칙들로 보지 않는다**(블록이 `.ts`·`.tsx`뿐). 그래서 `scripts/**/*.mjs`와 저장소 루트의 설정 파일(`*.config.{js,mjs,ts}`)은 글자 검사 시험 하나가 맡는다. 그 파일들에 두 패키지 이름이 없음을 본다. 웹 묶음에 닿지 않는 파일들이라 이 정도로 충분하다.
4. **화면 u11.** `src/web/u11-briefing/briefing/`은 지금 웹 u11 블록(`u11ScreenBoundary`) 안이다. 새 경계는 없다.

메시지 수는 50 → 52다(순수 블록·Bedrock 경계 각 하나). 코드 생성에서 `message:` 수를 다시 세어 적는다.

**경계 시험:**

- `ESLint.lintText`에 가짜 파일 글자를 넘긴다. 아직 패키지가 없으므로 해석 오류가 아니라 규칙 오류만 본다. 네 곳(서버 u11 파일, 다른 서버 단위, 웹 파일, 시험 파일)에서 정적·동적·`require`·하위 경로 가져오기가 오류이고, 예외 파일 경로에서는 통과해야 한다.
- `calculateConfigForFile`로 ESLint가 무시하지 않는(`isPathIgnored`가 false인) `.ts`·`.tsx` 파일 전부의 설정을 받는다. 예외 파일 말고는 모두 두 규칙에 Bedrock 묶음과 선택자가 있는지 본다. 블록을 더하다 빠뜨린 곳이 바로 드러난다. 무시된 경로(`dist/`, `aidlc/` 등)는 대상이 아니다.
- `.js`·`.mjs` 글자 검사(위 3의 마지막 항목).
- 브리핑 순수 파일 다섯에 `Date.now()`·`new Date()`·`performance.now()`·`node:fs`를 넣은 글자가 오류인지 본다.

## 3. 위협과 대응 (요구 3절의 표를 설계로)

| 위협 | 설계 대응 |
|---|---|
| 다른 웹 페이지의 생성 요청 | POST만 생성하고 `registerGuards`가 Origin 없는 POST를 403으로 막는다(SC-1). U33 실행 앱에서는 꺼짐이다 |
| 원문·사람 값이 묶음에 섞임 | 입력 타입에 자리가 없음, 필드 단위 복사(SC-2). 시험에 지어낸 표본 글자를 재료 객체의 다른 필드에 심어 묶음 JSON에 0건임을 본다 |
| 묶음 글자로 지시 주입 | 고정 지시문과 데이터 칸 분리, 출력 모양 검사, 문장 숫자·근거 검증(SC-3) |
| 출력 마크업 실행 | 글자 자식만(SC-9) |
| 가짜가 실제 사용에서 켜짐 | 실제 모드 off, 경고 줄, fake 표기, 두 번째 e2e 서버에만 변수(SC-7) |
| 캐시 변조·링크 | 0700/0600, lstat, 엄격 디코딩, keyId 재계산, 지움(SC-5·6) |
| 로그로 글자 샘 | 닫힌 로그 타입, `errorFields`(SC-4) |
| Bedrock 클라이언트가 다른 곳에서 쓰임 | 저장소 전체 경계 + 설정 시험 + 진입 금지 글자(SC-8) |

## 4. 시험 (보안)

| ID | 시험 | 통제 |
|---|---|---|
| S1 | GET 400 여섯(모르는 이름, 두 번, 둘 다, 없음, 빈 값, lang), 404, no-store(성공·오류 모두) | SC-1 |
| S2 | POST: Origin 없음·다름 403, 1 KiB 넘는 본문 413, `text/plain` 415, 본문 400 여섯(BR338.1), 404. 400·413·415·404·409·200·202 모두 no-store, 403은 붙는지 기록 | SC-1 |
| S3 | 표본 글자(질문·답변·이름·이메일·personKey를 흉내 낸 값)를 재료 객체에 심음 → 묶음 JSON 0건. 라벨의 제어 문자·U+202E·200자 → 지워지고 120자 | SC-2 |
| S4 | 가짜가 받은 인자: C54의 열쇠 그대로(+ `signal`), `instructions`가 묶음 둘에서 같음, `pack`은 묶음 그대로, `modelId`가 설정 값. keyId가 호출 전에 설정의 `modelId`로 정해짐 | SC-3 |
| S5 | 표본 글자를 묶음 라벨과 가짜 출력에 담아 생성 성공·실패·검증 버림을 돌림 → 로그 전체에 0건, 로그 필드는 정해진 표뿐 | SC-4 |
| S6 | 실제 모드 저장: 폴더 0700, 파일 0600, 이름 꼴, 넓은 폴더 권한 → 700, 링크 폴더 → 디스크 꺼짐. 샘플 모드 → `briefings/` 없음 | SC-5 |
| S7 | 읽기: 잘린 JSON, 모르는 필드, `__proto__` 키, 판 다름, keyId 다름, 256 KiB 넘음, 링크 파일 → 앞의 여섯은 지워지고 링크는 남음 | SC-6 |
| S8 | 세 조합(변수 없음 → off, 실제 + 변수 → off·포트 호출 0, 샘플 + 변수 → ready), 경고 한 줄, 카드 모델 fake | SC-7 |
| S9 | 2절의 ESLint 시험 넷(가짜 글자, 설정 전부, 순수 파일, `.js`·`.mjs` 글자 검사), check-bundle 진입 금지 글자 시험(두 이름) | SC-8 |
| S10 | 마크업 글자 그대로(화면 시험) | SC-9 |
