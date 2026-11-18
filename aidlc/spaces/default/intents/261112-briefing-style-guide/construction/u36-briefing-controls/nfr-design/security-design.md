# 보안 설계 — U36 u36-briefing-controls

> 입력:
> - 이 단위 NFR 요구 `nfr-requirements/security-requirements.md`(NFR2.361~2.370, NFR7.361, NFR11.361), `observability-requirements.md`(NFR2.369)
> - 기능 설계 BR361~BR369, 계약 C50~C53
> - 지금 코드
>   - `bedrock-client.ts`: `fixedCredentialsError` 66~74, `noBearerToken` 61~63. 빈 프로필은 `errorName: null`이다(152).
>   - `gateway-errors.ts`: `CREDENTIAL_ERROR_NAMES` 21~31, `codeOfError` 47~54. `AccessDeniedException`은 service-error다.
>   - `real-port.ts`: 46, `BriefingClientLoadError`
>   - `app-settings/{index,sections,secret-guard}.ts`: `SECTION_OWNERS` 64~79, `writeNow`의 `assertNoSecrets` 212
>   - `settings-rules.ts`: `mergeUpdate` 100~137, `LATER_FIELDS` 32~36, `parseBriefingSettings` 144~157
>   - `settings-routes.ts`: 샘플 판정 27·46, `'sample-mode'` 글자 47
>   - `http/app.ts`: Host는 모든 요청, Origin은 POST·PUT
>   - `eslint.config.js`: `BRIEFING_PURE_FILES` 515~526, 경계 메시지 56

## SD-1. 동의 전 0, 동의한 받는 곳으로만 (NFR2.361)

- **설정 읽기는 기억 사본에서만 한다.** 동의 모달 GET·동의 PUT·미리보기는 저장소의 `current()`와 순수 판정만 쓴다. 자격 증명 제공자(`fromIni`)와 포트는 `real-port.ts`가 처음 포트를 부를 때만 불러온다(U35). 그래서 세 경로에서 바깥 호출이 날 길이 없다.
- **값 한 벌**
  - `SendSettings { profileName, region, modelId, consent }`는 POST (13)에서 `settingsStore.current()`와 `controlsStore.current()`를 같은 틱에 읽어 만든다.
  - 순수 `consentStateOf(SendSettings, FACT_PACK_SCHEMA_VERSION)`가 valid이고, enabled가 true이고, 받는 곳이 작업이 시작할 때 정한 것과 같고, 지금 모드가 작업의 모드와 같을 때만 보낸다. 그때 작업이 가진 모델 설정·포트·열쇠로 부른다(PD-1). 하나라도 어긋나면 `abortBeforeSend`(PD-1a)다.
  - 포트 호출 뒤에는 설정을 읽지 않는다.
  - 시험에 (c)를 더한다. 장부 쓰기 동안 동의와 함께 모델을 바꾸는 PUT이 오면 포트 0회, `recipient-changed`, 장부 그대로여야 한다. (d)도 더한다. 같은 틈에 데이터 모드를 바꾸면 실제 포트 0회, `mode-changed`여야 한다.
- **시험**
  - 제공자와 포트를 감시하는 가짜를 쓴다. `installNoNetwork()`(U35)를 U36 서버 시험의 첫 두 줄에 둔다.
  - 장부 쓰기를 늦추는 주입 장부로 (a) 그 틈에 끔, (b) 받는 곳만 바뀜(두 번째 섹션 쓰기 실패 주입)을 본다.
  - 포트가 받은 프로필·리전·모델 = 동의 기록이다.

## SD-2. 보낸 것과 안 보낸 것의 경계 (BR366.3, NFR10.363)

포트 결과의 오류 이름으로 가른다. `$metadata`는 읽지 않는다(지금 코드도 이름만 본다).

| 결과 | 판정 | 장부 |
|---|---|---|
| `errorName` = `BriefingCredentialsError`(제공자 실패, 베어러 토큰 차단) | 서명 전에 끝남. 요청 0건(U35 시험 113~122가 단언) | 지움 |
| code `credentials`이고 `errorName` = null(빈 프로필) | 보내기 전 | 지움 |
| `errorName` = `BriefingClientLoadError`(클라이언트 모듈을 못 불러옴) | 보내기 전 | 지움 |
| `UnrecognizedClientException`, `InvalidSignatureException`, 만료 토큰 이름(credentials) | 서명된 요청이 나간 뒤 서버가 거절 | 남김 |
| `AccessDeniedException` 등 service-error, 거부, 형식 오류, 시간 초과, 성공 | 나간 뒤 | 남김 |

순수 `wasNotSent({ code, errorName })`는 이 표를 담는다(`usage-window.ts`, LC-2). **허용 목록이다(검토 Minor 6).** 위 세 줄(이름 `BriefingCredentialsError`, `credentials`이면서 이름 null, 이름 `BriefingClientLoadError`)만 참이다. 그 밖의 모든 결과는 거짓이라 센다. 모르는 오류 이름도 센다. `BriefingClientLoadError`는 FD 표에 없던 경우다. 보내기 전 실패라 같은 규칙(지움)을 따른다. 코드 생성 요약에 적는다.

## SD-3. 설정 PUT (NFR2.363·2.364)

- **본문은 닫혀 있다.** `LATER_FIELDS`를 없앤다. 라우트가 본문의 키를 둘로 나눈다(검토 Minor 4).
  - profileName·region·modelId는 U35 `mergeUpdate`로 간다.
  - enabled·periodLimit·consentAccepted·consentFor는 순수 `mergeControlsUpdate`(LC-1)로 간다.
  - 둘 다 아닌 이름은 400 `invalid`다. `consent`·`recipient` 직접 쓰기가 여기서 막힌다.
  - 두 함수를 모두 지나야 쓰기를 시작한다. 하나라도 400·409면 아무것도 쓰지 않는다.
  - 동의 판정(아래 4)은 `mergeUpdate`가 만든 '뒤의 받는 곳'을 `mergeControlsUpdate`에 넘겨 한다.
- **판정 순서**
  1. 모양: 키 모양 검사(isSecretLike)를 먼저 한다(U35 순서).
  2. 빈 프로필이면 400 `empty`다.
  3. consentAccepted가 있으면 consentFor 대조를 한다. 다르면 409 `consent-stale`이다.
  4. 동의 판정을 한다. 어긋나면 409 `consent-required`다.
  5. 쓰기는 `briefing`, 그다음 `briefing-controls` 순서다.
- **비밀 값**
  - 두 새 섹션도 `writeNow`의 `assertNoSecrets`를 지난다(섹션 쓰기 공통).
  - 읽을 때 `parseControls`가 consent의 글자 필드에 U35 모양 검사와 isSecretLike를 건다. 지나지 못하면 null이고, 깨진 섹션으로 처리되어 켜짐 false가 된다.
- **계약 상수**
  - `BRIEFING_CONFLICT_REASONS`에 `consent-stale`을 더한다.
  - 설정 409 이유 `consent-required`·`sample-mode`는 `BRIEFING_SETTINGS_CONFLICTS`로 묶는다. 지금 `'sample-mode'`는 맨 글자다.
  - `BRIEFING_SETTINGS_REASONS`에 `not-positive`·`empty`를 더한다.

## SD-4. 시험 전용 흉내 (NFR2.366)

- 순수 `briefingModeOf({ dataMode, fakeFlag })`가 돌려주는 값은 셋 가운데 하나다. 켜짐·동의는 이 함수가 아니라 서비스의 다음 판정이 본다(검토 Minor 5).
  - `'sample'`: demo이고 플래그 없음
  - `'simulated'`: demo이고 플래그 있음
  - `'real'`: real
- 서비스(GET·POST·미리보기)와 설정 라우트(뷰, 409 sample-mode)가 요청마다 이 함수를 부른다. 데이터 모드는 그 요청의 스냅샷에서 읽는다.
- 포트 고르기는 서비스의 `portFor(mode)`다. `'simulated'`는 가짜, `'real'`은 실제다. `'simulated'`에서는 `real-port`를 부르지 않는다.
- U33 `fakeBriefingPolicy`는 이 함수로 바뀐다. `main.ts`는 플래그만 넘긴다.

## SD-5. 로그 (NFR2.365·2.369)

- 새 줄은 서비스의 `logLine` 한 곳으로 낸다. 줄마다 필드 목록을 상수로 두고, 그 밖의 값은 넣지 않는다.
- 오류 경로는 `safeErrorName`(U35)만 남긴다. 장부·설정·샘플 쓰기·읽기 실패가 여기에 든다. 메시지는 남기지 않는다.
- 시험: 표본 글자(범위 이름, 프로필 이름, 사실 subject)를 오류 메시지에 담아 던지게 주입하고, 로그 전체를 훑어 0건을 본다.

## SD-6. 샘플 파일 (NFR2.368)

- 파일은 데모 데이터만 담는다.
- 시험: 샘플 파일의 모든 글자를 U34 `demoWorld()`의 사람·레인 이름과 `stringViolations`(`fixtures/pack-scan.ts`)에 넣는다. 데모 밖 이름·이메일 0건을 본다.
- '사람 N'·'Person N'은 가명 자리라 허용한다.

## SD-7. 경계와 의존 (NFR7.361, NFR11.361)

- **새 순수 파일 셋**(`consent-rules.ts`, `usage-window.ts`, `sample-briefings.ts`)
  - `BRIEFING_PURE_FILES`에 더한다. 같은 메시지라 경계 메시지 수는 56 그대로다.
  - 시계는 `now` 인자로 받는다.
- **새 의존은 없다.** `package.json`·`package-lock.json` 차이는 0이다.
- **README 브리핑 절**에 한 줄을 더한다(NFR2.370): '앱은 계정 번호를 확인하지 않습니다. 프로필이 가리키는 계정을 바꾸면 다시 동의를 받지 않으니, 전용 프로필을 그 계정에만 두세요.'
