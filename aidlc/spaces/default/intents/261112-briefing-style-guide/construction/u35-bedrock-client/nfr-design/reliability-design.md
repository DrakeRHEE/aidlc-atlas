# 신뢰성 설계 — U35 u35-bedrock-client

> 입력: 이 단위 NFR 요구 `nfr-requirements/reliability-requirements.md`(NFR6.351~6.356, NFR5.351), 기능 설계 `functional-design/{functional-spec,rules}.md`(BR352~BR354), 계약 C50·C54, 지금 코드 `src/server/u11-briefing/briefing/{service,cache-codec}.ts`, `src/server/app-settings/sections.ts`.

## RD-1. 실패는 늘 결과 값 (NFR6.351)

`bedrock-client.ts`의 `generate`는 전체를 `try/catch` 하나로 감싼다.
- 잡은 값이 `Error`가 아니어도(문자열·null) 이름 없음으로 보고 `service-error`다.
- 판정은 순수 `gateway-errors.ts`의 `codeOfError(err, signalAborted)`와 `codeOfResponse(body)`가 한다(보안 설계 SD-5).
- 서비스의 실패 흐름(U33)은 그대로다. 실패는 캐시하지 않는다. 특이점 API와 화면의 나머지는 브리핑 실패와 상관없다.

## RD-2. 시간 초과 (NFR6.352, NFR1.353)

- 신호는 `AbortSignal.any([input.signal, AbortSignal.timeout(input.timeoutMs)])`다. 이 신호를 `client.send(cmd, { abortSignal })`에 넘긴다.
- 끊기면 SDK가 HTTP 요청을 끊고 오류를 던진다. 판정은 "신호가 끊겼으면 `timeout`" 하나다.
- 서비스의 감시 타이머(제한 + 5초, U33)는 그대로다. 실제 포트가 끝나지 않는 경우의 마지막 안전판이다.
- 시험은 가짜 시계를 쓰지 않는다. 가짜 처리기가 신호가 끊길 때까지 기다리게 하고, 아주 짧은 `timeoutMs`(예: 20ms)를 넘긴다. 여유가 넉넉하다.

## RD-3. 다시 보내기 없음 (NFR6.353, NFR10.351)

- `maxAttempts: 1`이다. SDK의 재시도 미들웨어는 1회로 끝난다.
- 스로틀링·5xx는 `service-error`이고, 요청자가 [다시 시도]를 누른다.
- 시험은 가짜 처리기가 429 응답을 돌려줄 때 처리기 호출 수가 1인지 본다.

## RD-4. 캐시 항목 버전 2 (NFR6.354, BR354.1)

- `CACHE_ENTRY_VERSION`을 2로 올리고 `ROOT_FIELDS`에 `estimatedCostCents`를 더한다.
- 디코더는 처음 읽은 `version`으로 갈래를 나눈다.
  - 1: 지금 필드 목록. 값은 `estimatedCostCents: null`
  - 2: 새 필드 목록. `estimatedCostCents`는 0 이상 정수이거나 null
  - 그 밖: `version`으로 버림
- 인코더는 늘 2로 쓴다.
- 되돌린 옛 앱(버전 1만 앎)은 버전 2 파일을 `version`으로 버리고, 지금 규칙대로 파일을 지운다. 그 범위는 다음 요청에서 다시 만든다.
- U35 구간에는 실제 모드가 꺼져 있다. 그래서 버려질 실제 항목이 없다. 디스크 캐시는 지금도 실제 모드 브리핑만 쓴다.

## RD-5. 설정 섹션 (NFR6.355)

- 섹션 `briefing`은 `sections.read('briefing', parseBriefingSettings, DEFAULT_BRIEFING_SETTINGS)`로 읽는다. 기존 규칙 그대로다. 깨진 파일은 `briefing.broken-<UTC>.json`으로 이름을 바꾸고, warn 줄을 남기고, 기본값으로 시작한다.
- `parseBriefingSettings`가 null을 돌려주는 경우: `schemaVersion`이 1이 아님, 모르는 필드, 문자열이 아닌 값, BR355.1 꼴 밖, BR355.2 키 꼴.
- U36 필드는 U36이 이 해석 함수를 넓힐 때까지 모르는 필드다. U35 구간에는 쓰는 곳이 없어 생기지 않는다. PUT 본문의 U36 필드는 무시하고 저장하지 않는다(FD Assumptions).
- 쓰기는 `sections.write('briefing', value)`로 한다(원자적 쓰기). 쓰기가 실패하면 500(기존 오류 처리기)이고, 메모리 사본은 바꾸지 않는다.

## RD-6. 작업이 설정을 쥔다 (NFR6.356, BR352.1)

- 서비스는 요청마다 `modelConfigOf(settings)`로 `BriefingModelConfig`를 만든다. 작업(job)을 만들 때 그 값을 작업에 넣는다.
- 지금 완료 때 `this.options.model`을 읽는 자리는 작업의 `job.model`로 바꾼다. 응답의 `model`, 캐시 항목의 `model`, 비용 계산, 로그가 그 자리다(`service.ts` 약 618·796·839행).
- 같은 (범위, 언어)에 합류하는 요청은 이미 있는 작업의 모델 설정을 따른다. 그 사이 설정이 바뀌었으면, 합류하지 않고 새 키의 작업을 만든다. 키에 `modelId`가 들어 있어서 그렇게 된다(ADR-005).
- **변경(2026-11-17 코드 생성, 편차 7):** 위 문장 가운데 "합류하지 않고 새 키의 작업을 만든다"는 U33 작업 색인과 C50 2026-11-15 변경("같은 범위·언어의 작업은 하나")과 맞지 않는다. 그래서 그대로 구현하지 않았다. 진행 중에 설정이 바뀐 요청도 지금처럼 그 작업에 합류하고, 그 작업은 시작 때 설정으로 끝난다. 새 설정의 브리핑은 그 뒤 요청에서 새 키로 만든다. 끝난 항목의 model·비용·키가 서로 맞다는 BR352.1의 뜻은 그대로다(`tests/u35-bedrock-client/server/service-model.test.ts`). 코드 검토 Minor 2가 합류 요청 자체를 보는 시험이 없다고 짚었다. 그 시험은 Build and Test의 회귀 점검 목록에 둔다.

## RD-7. 클라이언트 수명 (NFR2.355, NFR1.355)

- 실제 포트는 (프로필 이름, 리전)마다 클라이언트 하나를 둔다. 새 호출이 쓰는 것은 현재 칸 하나뿐이다.
- 칸에는 `inFlight`(진행 중인 호출 수)가 있다. `generate`가 시작하면 1을 더하고, 끝나면 `finally`에서 1을 뺀다.
- **은퇴.** 키가 바뀌거나 `credentials` 판정이 나면 그 칸을 은퇴시킨다. 은퇴한 칸은 새 호출에 쓰이지 않는다. `inFlight`가 0이 되는 순간 `destroy()`된다.
- 그래서 설정을 바꾸거나 한 범위가 자격 증명 오류를 내도, 다른 범위에서 진행 중인 호출은 끊기지 않는다(검토 Minor).
- 은퇴 칸은 많아야 동시 작업 수만큼 있다(SCD-2).
- 앱이 닫힐 때 서비스의 `close()`가 포트의 `close()`를 부른다. 이때는 진행 중인 것과 상관없이 모든 칸을 `destroy()`한다. 서비스가 이미 작업 신호를 끊은 뒤다.
- 시험: 범위 A 호출이 진행 중일 때 B가 `credentials`를 낸다. A는 끝까지 성공하고, `destroy`는 A가 끝난 뒤에 1회다.

## RD-8. 호환 (NFR5.351)

- C50 응답에는 `estimatedCostCents`(정수 또는 null)가 늘 실린다. 계약의 필수 목록은 그대로 둔다.
- 기존 시험의 기대값이 바뀌는 곳은 다섯이다. 캐시 버전, 로그 줄 키, 카드 머리 글자, `FAKE_MODEL_CONFIG`의 출력 상한, 브리핑 응답 필드다.
- 그 기대값만 고치고 단언 수는 유지한다. 코드 요약에 이동표를 둔다.
- U33 가짜 포트·e2e 가짜 경로(`ATLAS_E2E_FAKE_BRIEFING`)는 그대로다.
