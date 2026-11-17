# 기능 명세 — U35 u35-bedrock-client

> 입력: `functional-design-questions.md`(Q1~Q3 모두 A), `entities.md`, `rules.md`(BR351~BR359), `inception/units-generation/unit-of-work.md`(U35 정의), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`(이 단위가 구현하는 스토리: **US3.5, US3.6, US4.3, US4.5**), `inception/requirements-analysis/requirements.md`(FR3.6, FR3.8, FR4.4, FR4.6, FR4.7, NFR2·NFR7·NFR10), `inception/domain-design/components.md`(BedrockGateway, BriefingService, BriefingSettingsStore, BriefingScreens)·`decisions.md`(ADR-003·004·005·007), `inception/contract-design/contract-summary.md`(C50·C53·C54), 참고 자료 `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`, 지금 코드(`src/server/u11-briefing/briefing/`, `src/web/u11-briefing/briefing/`, `src/web/u2-ingestion/SettingsPage.tsx`, `src/server/app-settings/secret-guard.ts`).
>
> 이 문서는 흐름과 상태 전이의 기준이다. 데이터 모양은 `entities.md`, 판정은 `rules.md`가 기준이다.

## 1. 범위와 경계

| 구성 요소 | 이 단위가 하는 일 | 근거 |
|---|---|---|
| BedrockGateway 실제 구현(`bedrock-client.ts`, 새) | 프로필 하나에서 자격 증명, 요청 모양, 결과 코드 다섯, 오류 이름만, 사용량. 서버 전용 의존 하나를 가져오는 유일한 파일(ESLint U33 규칙) | BR351~BR353 |
| BriefingSettingsStore(새) | 섹션 `briefing`의 프로필 이름·리전·모델, 꼴 검사, 키 꼴 거절, GET·PUT `/api/v1/briefings/settings`(C53) | BR355 |
| BriefingService(변경) | 요청마다 모델 설정을 만듦, 추정 비용, 로그 숫자 | BR352.1, BR354, BR358 |
| BriefingScreens(변경) | 카드 머리 비용·모델 이름, 실패 안내(자격 증명 링크), 설정의 브리핑 부분(지연 청크) | BR356, BR357 |
| web-u2(변경) | 설정 화면에 브리핑 부분 자리 | BR357.3, ADR-007 |
| server-entry(변경) | 실제 포트와 설정 저장소를 만들어 서비스에 넘김. 실제 모드의 `enabledFor`는 U36 전까지 거짓 그대로. 시험 전용 환경 변수의 가짜 포트(U33)는 그대로 | C54, BR352.3 |
| 캐시 코덱(변경) | 항목 버전 2, 루트 필드 `estimatedCostCents`, 버전 1 항목은 null로 읽음 | BR354.1 |
| README(요청자의 파일) | 최소 권한 프로필 절. 자리와 제목은 코드 계획 승인 때 보임 | BR359 |
| `eslint.config.js` | web-u2는 u11-briefing의 문 파일 하나만 가져오는 블록. 자격 증명 공급자 패키지가 따로 있으면 Bedrock 경계와 진입 금지 문자열에 더함 | BR357.3, BR351.1 |

경계 밖: 켜짐·동의·계정 확인(`describeRecipient`의 `accountId`)·미리보기·토큰과 횟수 상한·샘플 고정 브리핑은 U36이다. U35 구간에는 실제 모드가 꺼져 있다(BR352.3). U35는 `describeRecipient`의 `crossRegion`만 채운다. 모델 id가 `global.`로 시작하면 참이다(C53 주석). 지역 추론 프로필(`us.` 등)도 같은 지역 안의 다른 리전에서 처리될 수 있다. 이것을 동의 문구에서 어떻게 말할지는 U36 FD에 넘긴다.

클라이언트 선택(`@anthropic-ai/bedrock-sdk` 또는 `@aws-sdk/client-bedrock-runtime`), effort 기본값, 토큰 상한, 시간 제한, 다시 보내기, 단가 원천은 NFR 설계가 실측해 정한다(unit-of-work U35 메모). NFR 설계 입구 조건은 둘이다. BR351.1(명시 공급자, 토큰·엔드포인트 환경 변수 끔, 공급자 패키지)과 BR352.2(모델 id 꼴, 기본 모델, 권한 하나)다.

**바깥 호출:** 자동 시험과 CI는 실제 클라이언트를 부르지 않는다. 실제 구현 파일은 가짜 SDK(시험이 넘기는 함수)로만 시험한다. 실제 호출 확인은 Build and Test의 수동 1회다(팀 관행 Q3 B). U36이 실제 모드를 켠 뒤에 한다.

## 2. 수용 기준 읽기

| AC | 이 단위의 판정 |
|---|---|
| AC3.5.1 | 카드 머리 오른쪽 `{시각} · {모델 이름} · {비용}` small(BR357.1, BR356) |
| AC3.5.2 | 비용 = 토큰 × 단가, 화면에 "추정"(BR354.1). 단가 원천은 NFR 설계 |
| AC3.5.3 | 캐시에서 나온 브리핑은 처음 시각(U33)과 처음 계산한 비용(BR354.1) |
| AC3.5.4 | 단가를 모르는 모델은 "비용 모름"(null, BR354.1) |
| AC3.6.1 | 다섯 코드가 서로 다른 안내(BR353.1, BR357.2). 거부·시간 초과·자격 증명·형식 넷은 가짜 클라이언트로 보인다. 오류 이름 표와 시간 초과 판정 하나로 코드를 나눈다(BR353.1). 이름만 남긴다(BR353.2) |
| AC3.6.2 | 실패해도 특이점 목록과 나머지 화면 그대로(U33 그대로, BR357.2) |
| AC3.6.3 | 형식 오류는 일부도 그리지 않음(U33 BriefingVerifier, BR353.1) |
| AC4.3.1 | 입력란은 프로필·리전·모델뿐, 키 입력란 없음. 자격 증명은 그 프로필에서만. 토큰·엔드포인트 환경 변수와 `default`도 쓰지 않음(BR351.1, BR355.1, BR355.2, BR357.3, Q1 A) |
| AC4.3.2 | 키 꼴은 `secret-like`로 거절(BR355.2) |
| AC4.3.3 | README 절(BR359.1) |
| AC4.3.4 | 빈·없는 프로필 → `credentials` + 설정 링크(BR351.2, BR357.2) |
| AC4.3.5 | 기본 `global.anthropic.claude-opus-5-5`, 바꿀 수 있음, effort 명시(BR352, BR355.1). 기본 effort는 NFR 설계 |
| AC4.5.1 | 로그 줄은 숫자와 코드. 오류 이름은 싣지 않음(BR358.1, project.md Forbidden) |
| AC4.5.2 | 원문 표본이 든 오류 → 로그·결과에 0건(BR353.2, BR358.1) |

## 3. 흐름

### 3.1 설정 저장 (PUT /api/v1/briefings/settings)

1. 기존 http-boundary가 Host·Origin을 검사한다(PUT은 변경 요청).
2. 샘플 모드면 409 `sample-mode`(BR355.3).
3. 본문에 온 필드만 다룬다. 없는 필드는 저장된 값(없으면 기본값)을 그대로 둔다(BR355.1).
4. 온 필드마다 앞뒤 공백을 지우고, 키 꼴을 먼저 본다(BR355.2). 하나라도 걸리면 400 `secret-like`이고, 값은 응답·로그에 싣지 않는다.
5. 꼴을 본다(BR355.1, `default` 거절 포함). 틀린 필드마다 `details.fields[]`에 이유를 담아 400.
6. 섹션 `briefing`에 원자적 쓰기로 저장하고 GET과 같은 모양을 돌려준다. U35 구간에는 저장해도 호출이 일어나지 않는다(BR352.3).
7. U36이 켜짐·동의·횟수 필드를 같은 요청에 더한다(이 단위는 그 필드를 모르는 필드로 거절하지 않고 무시한다. 어느 쪽인지는 U36과 맞춤 — Assumptions).

### 3.2 생성 (POST /briefings → 실제 포트)

U35 구간에는 실제 모드가 꺼져 있어(BR352.3) 아래 흐름은 가짜 포트·가짜 SDK의 시험에서만 돈다. U36이 켠 뒤에 실제로 돈다.

1. U33 순서대로 범위와 사실 묶음을 만든다(U34 가명·정리 포함).
2. 요청마다 모델 설정을 만든다(BR352.1). 캐시 키는 이 `modelId`로 정한다. 작업은 이 설정을 끝까지 쥔다.
3. (U36이 켜짐·동의·상한·빈 프로필을 이 자리에서 검사한다. BR351.2 권고)
4. 포트 `generate`를 부른다.
   - 실제 구현은 프로필 이름이 비었으면 SDK를 부르지 않고 `credentials`다(BR351.2, 방어용).
   - 명시한 프로필 공급자 하나로 자격 증명을 얻는다. 토큰·엔드포인트 환경 변수는 쓰지 않는다(BR351.1).
   - 요청을 만들어 한 번 보낸다(BR352.2). 응답이 오면 멈춘 까닭을 먼저 본다. 거부·가드레일·걸러짐이면 `refusal`이다. 아니면 구조화 출력을 꺼낸다(BR353.1).
   - 오류는 시간 초과 판정 하나와 이름 표로 코드를 정한다. 꼴에 맞는 이름만 남기고 결과 값으로 바꾼다(BR353.1, BR353.2).
5. 성공하면 BriefingVerifier(U33)가 검증한다. 추정 비용을 계산해(BR354.1) 버전 2 캐시 항목에 저장한다.
6. 로그 줄 `briefing-job-done`에 토큰·비용·코드를 남긴다. 오류 이름은 남기지 않는다(BR358.1).

### 3.3 화면

- **done:** 머리 오른쪽에 `{시각} · {모델 이름} · {비용}`(BR357.1).
- **failed:** 코드별 문구와 [다시 시도]. `credentials`면 설정 링크, `service-error`면 권한·리전 확인 한 줄(BR357.2).
- **설정 화면(실제 모드):** 브리핑 컨테이너, 입력란 셋, 안내, [저장], 필드 오류 문구(BR357.3).
- **설정 화면(샘플 모드):** 한 줄 안내(BR355.3).

## 4. 상태 전이

### 4.1 한 번의 호출 (실제 포트 안)

```mermaid
stateDiagram-v2
  [*] --> CheckProfile
  CheckProfile --> Failed_credentials: 프로필 이름이 빔
  CheckProfile --> GetCredentials: 이름 있음
  GetCredentials --> Failed_credentials: 공급자 오류(없음·만료·서명 불가)
  GetCredentials --> Sending
  Sending --> Failed_timeout: 신호가 끊김 또는 모델 시간 초과 이름
  Sending --> Failed_credentials: 서버의 인증 거절 이름
  Sending --> Failed_service: 스로틀링·네트워크·권한·5xx·모르는 이름
  Sending --> Received
  Received --> Failed_refusal: 멈춘 까닭 = refusal·가드레일·걸러짐
  Received --> Failed_invalid: JSON 아님·스키마 밖·잘림·문맥 창 초과
  Received --> Ok: 구조화 출력
  Ok --> [*]
  Failed_credentials --> [*]
  Failed_timeout --> [*]
  Failed_service --> [*]
  Failed_refusal --> [*]
  Failed_invalid --> [*]
```

<!-- Text fallback: 호출은 프로필 이름 확인에서 시작한다. 이름이 비면 자격 증명 실패다. 이름이 있으면 명시한 프로필 공급자 하나에서 자격 증명을 얻고, 못 얻으면 자격 증명 실패다. 한 번 보낸 뒤 서비스의 신호가 끊겼거나 서버가 모델 시간 초과를 알리면 시간 초과, 서버가 인증을 거절하면 자격 증명 실패, 스로틀링·네트워크·권한·5xx·모르는 이름이면 서비스 오류다. 응답을 받으면 멈춘 까닭을 먼저 본다. 거부·가드레일·걸러짐이면 거부 실패, JSON이 아니거나 스키마 밖이거나 잘렸거나 문맥 창을 넘었으면 형식 오류, 구조화 출력이면 성공이다. -->

### 4.2 설정 값

| 상태 | 조건 | 화면 |
|---|---|---|
| 처음(저장 기록 없음) | 섹션 `briefing` 없음 | 기본값(빈 프로필, us-east-1, Opus 5.5). 만들면 자격 증명 오류 → 설정 링크 |
| 저장됨 | PUT 200 | 저장한 값 |
| 저장 거절 | PUT 400 | 필드별 문구(`default` 문구 포함), 저장된 값은 그대로 |
| 일부만 저장 | PUT 본문에 일부 필드 | 온 필드만 바뀜, 나머지는 저장값 |
| 샘플 모드 | sampleMode true | 안내 한 줄, 입력란 없음 |

## 5. ER 그림 (`entities.md`에서 옮김)

```mermaid
erDiagram
  BriefingSettings ||--o{ BriefingModelConfig : "makes per request"
  ModelPrice |o--o{ BriefingRecord : "prices"
  ModelName |o--o{ BriefingView : "names"
  BriefingRecord ||--|| BriefingView : "shown as"
```

<!-- Text fallback: 설정 하나가 요청마다 모델 설정을 만든다. 단가 표가 있으면 캐시 항목의 추정 비용을 계산한다. 이름 표가 있으면 화면 응답의 모델을 이름으로 보인다. 캐시 항목 하나가 화면 응답 하나로 보인다. -->

## 6. 규칙 요약 (`rules.md`에서 옮김)

| 규칙 | 한 줄 |
|---|---|
| BR351.1~351.2 | 명시한 프로필 공급자 하나에서만 자격 증명(Q1 A), 토큰·엔드포인트 환경 변수 끔, 빈·없는 프로필은 credentials |
| BR352.1~352.3 | 요청마다 설정으로 모델 설정(작업이 끝까지 쥠), 지시문·데이터 분리·구조화 출력·effort·출력 상한·시간 제한·한 번 보냄, U36 전 실제 모드 꺼짐 |
| BR353.1~353.2 | 결과 코드 다섯, 시간 초과 판정 하나, 오류 이름 표, 꼴에 맞는 이름만 |
| BR354.1~354.2 | 비용 = 토큰 × 단가 올림 센트, 모르면 null, 처음 값 저장, 캐시 항목 버전 2 |
| BR355.1~355.3 | 세 필드 꼴(Q3 A), `default` 거절, 일부 PUT, 키 꼴 거절(40자 혼합), 샘플 모드 설정 없음 |
| BR356.1 | 아는 id는 이름(Q2 A) |
| BR357.1~357.3 | 카드 머리 비용, 실패 안내·설정 링크, 설정 부분(문 파일 하나) |
| BR358.1 | 로그는 숫자와 코드, 오류 이름 없음 |
| BR359.1 | README 최소 권한 |

## 7. 계약에 더하는 것

| 계약 | 더하는 것 | 모양을 깨는가 |
|---|---|---|
| C50 BriefingView | `estimatedCostCents`(계약에 이미 있음, 코드에 더함) | 아니오(필수 필드 목록은 U33 그대로 둠. 계약의 필수 목록에는 없음) |
| 캐시 항목(단위 안) | 버전 2, 루트 필드 `estimatedCostCents` | 옛 앱은 버전 2 파일을 버리고 다시 만듦(BR354.1) |
| C53 | GET·PUT `/api/v1/briefings/settings`의 `sampleMode`·`profileName`·`region`·`modelId`와 400 이유 넷 | 아니오(새 경로) |
| C54 | 실제 구현, `describeRecipient`의 `crossRegion` | 아니오 |

## Assumptions & Open Questions

- [assumption] 빈 프로필로 끝난 `credentials`는 보내기 전 실패다. 이 단위는 횟수에 셀지 정하지 않는다. U36에 넘기는 권고는 U36 검사 순서의 보내기 전 단계에 '프로필 이름 빔 → 보내지 않음'을 넣는 것이다. 그 결과 코드와 세는 규칙은 U36 FD가 C50과 함께 정한다(BR351.2).
- [assumption] PUT 본문의 U36 필드(`enabled`, `periodLimit`, `consentAccepted`)는 U36 전에는 무시한다(거절하지 않음). U36이 들어오면 U36 규칙을 따른다.
- [assumption] ModelName 표는 id 그대로 찾는다. ModelPrice 표는 id 그대로 먼저, 없으면 기준 id(접두를 뗀 id)로 찾는다. 표의 줄, 접두별 단가 차이, 단가 원천은 NFR 설계가 실측해 정한다.
- [assumption] 바깥 모델 호출 로그에 오류 이름을 싣지 않는다. project.md Forbidden의 '토큰 수·비용·결과 코드만'을 글자 그대로 지킨다. 넣으려면 요청자가 먼저 그 규칙을 고친다(BR358.1).
- [assumption] 지역 추론 프로필(`us.` 등)의 처리 리전을 동의 문구에서 어떻게 말할지는 U36 FD에 넘긴다. `crossRegion`은 C53 주석대로 `global.`만 참이다.
- [open — NFR Design] 클라이언트 선택(입구 조건 BR351.1·BR352.2), 자격 증명 공급자 패키지와 직접 의존 수, 토큰 인증·엔드포인트 환경 변수를 끄는 방법, 다시 보내기, effort 기본값, 입력·출력 토큰 상한, 시간 제한, SDK 오류 이름 목록, 단가 원천과 표, 의존 크기와 `npm audit` 결과.
