# 엔티티 — U36 u36-briefing-controls

> 입력:
> - `functional-design-questions.md`: Q1~Q4 모두 A
> - `inception/domain-design/components.md`: BriefingSettings, ConsentRecord, UsageLedger, SampleBriefing, BriefingService, BriefingSettingsStore, BriefingScreens
> - `inception/contract-design/contract-summary.md`: C50, C51, C52, C53, C55
> - `inception/user-stories/stories.md`: US3.7, US4.1, US4.2, US4.4, US6.5
> - 지금 코드(2026-11-17 조사)
>   - `src/server/u11-briefing/briefing/settings-{store,rules,routes}.ts`: `briefing.json`, `schemaVersion: 1`, 필드 셋
>   - `parseBriefingSettings`는 모르는 필드가 하나라도 있으면 null이다.
>   - `service.ts`: `fakeBriefingPolicy`, 기억 칸 `sample`(디스크에 쓰지 않음)
>   - `port.ts` `REAL_MODEL_LIMITS`(입력 40,000·출력 16,000), `wire-request.ts` `estimateTokens`·`dataTextOf`
>   - `src/shared/contracts/briefings.ts`: `BRIEFING_BLOCK_CODES`(선언만 있고 쓰이지 않음)
>   - `demo/demo-guide.json`: `anomalyAsOf`, 고른 프로젝트·인텐트
>
> 기존 모양은 더하기만 한다(NFR5). 기술 중립 표기다. 숫자 기본값(기간 횟수 상한·기간 일수·상한의 최댓값)은 NFR Design이 정한다. 이 문서는 자리와 규칙만 둔다.

```yaml
entities:
  - name: BriefingSettings (C53, U35 섹션 `briefing`, 판 1 그대로)
    description: 실제 모드의 받는 곳 설정. 앱 데이터 폴더의 `briefing.json`에 있다. U36은 모양을 바꾸지 않는다(BR361.1, 되돌리기 안전). 샘플 모드에는 없다(mockups Q7 A).
    owned_by: BriefingSettingsStore
    attributes:
      - { name: schemaVersion, type: integer, required: true, allowed: [1] }
      - { name: profileName, type: text, required: true, default: "''", constraints: "U35 규칙 그대로. 켜짐을 저장할 때는 비어 있으면 안 된다(BR361.2)" }
      - { name: region, type: text, required: true, default: us-east-1, constraints: "U35 규칙 그대로" }
      - { name: modelId, type: text, required: true, default: global.anthropic.claude-opus-5-5, constraints: "U35 규칙 그대로" }

  - name: BriefingControls (새 섹션 `briefing-controls`, 판 1)
    description: 켜짐·기간 횟수 상한·마지막 동의. 앱 데이터 폴더의 새 파일이다. 옛 코드는 이 파일을 모르고 무시한다(BR361.1).
    owned_by: BriefingSettingsStore
    attributes:
      - { name: schemaVersion, type: integer, required: true, allowed: [1] }
      - { name: enabled, type: boolean, required: true, default: false, constraints: "파일이 없으면 false(AC4.1.1). true인데 프로필 이름이 비면 false로 읽는다(BR361.1)" }
      - { name: periodLimit, type: integer, required: true, min: 1, constraints: "기본값·최댓값은 NFR Design. 정수만(BR366.6)" }
      - { name: consent, type: "ConsentRecord | null", required: true, default: null, constraints: "글자 필드는 읽을 때 U35 모양 검사와 isSecretLike를 지나야 한다(BR361.1)" }
    constraints:
      - "기간 일수(periodDays)는 저장하지 않는다. 코드 상수이고 값은 NFR Design이다. 화면에는 읽기 전용으로 보인다"
      - "enabled가 true로 저장되는 순간에는 consent 상태가 valid다(BR361.2). 그 뒤 앱 업데이트로 묶음 판이 오르면 needs-renewal이 될 수 있다(BR362.4)"
      - "두 섹션을 함께 쓰는 PUT은 `briefing`을 먼저, `briefing-controls`를 나중에 쓴다(BR362.3)"
      - "키·토큰 값은 저장하지 않는다(secret-guard와 U35 settings-rules 그대로)"

  - name: ConsentRecord (C53)
    description: 마지막으로 받은 동의 한 건. 무엇을(묶음 판·사실 종류) 어디로(프로필·리전·모델) 보내는 데 동의했는지다.
    owned_by: BriefingSettingsStore(BriefingControls 안)
    attributes:
      - { name: consentedAt, type: instant, required: true, constraints: "서버 시계, 오프셋 포함 ISO" }
      - { name: profileName, type: text, required: true }
      - { name: region, type: text, required: true }
      - { name: modelId, type: text, required: true }
      - { name: packSchemaVersion, type: integer, required: true, constraints: "동의할 때의 FACT_PACK_SCHEMA_VERSION(지금 3)" }
      - { name: factKinds, type: "list of text", required: true, constraints: "동의 화면에 보인 사실 종류(FACT_KINDS). 기록용이고 판정에는 쓰지 않는다" }
    constraints:
      - "한 건만 둔다. 새 동의가 앞 동의를 덮는다"
      - "스위치를 꺼도 지우지 않는다(BR361.3)"
      - "PUT의 consentFor(모달이 보인 넷)가 PUT 뒤 서버 값과 같을 때만 기록한다. 다르면 409 consent-stale(BR362.1)"

  - name: ConsentState (C53, 파생)
    description: 지금 설정과 동의 기록을 맞대어 얻는 값. 저장하지 않는다.
    owned_by: BriefingSettingsStore
    attributes:
      - { name: state, type: enum, required: true, allowed: [none, valid, needs-renewal], constraints: "BR362.2" }
      - { name: changed, type: "list of enum", required: false, allowed: [profileName, region, modelId, packSchemaVersion], constraints: "needs-renewal일 때 무엇이 달라졌는지. 화면 안내 한 줄에 쓴다" }

  - name: Recipient (C53, 파생)
    description: 동의 모달의 '받는 곳'. 저장하지 않는다.
    owned_by: BriefingSettingsStore
    attributes:
      - { name: profileName, type: text, required: true }
      - { name: region, type: text, required: true }
      - { name: modelId, type: text, required: true }
      - { name: routing, type: enum, required: true, allowed: [single, geography, global], constraints: "모델 ID 앞머리로 정한다(BR363.1)" }
      - { name: crossRegion, type: boolean, required: true, constraints: "routing이 single이 아니면 true(C53 기존 필드)" }
    constraints:
      - "계정 번호(accountId)는 싣지 않는다. 앱은 계정 번호를 확인하지 않는다(Q2 A, BR363.2)"

  - name: UsageLedger (새 섹션 `briefing-usage`)
    description: 보낸 호출의 시각 목록. 앱 전체에서 하나다. 앱 데이터 폴더에 app-settings 섹션으로 원자적으로 쓴다.
    owned_by: BriefingService
    attributes:
      - { name: schemaVersion, type: integer, required: true, allowed: [1] }
      - { name: sentAt, type: "list of instant", required: true, constraints: "보내기 직전에 미리 하나 더하고, 나가지 않은 호출이면 지운다(BR366.3). 쓸 때마다 창 밖의 것을 지운다. 지금 + 24시간보다 먼 시각은 읽을 때 지금으로 당긴다(BR366.1). 길이 상한은 상한 최댓값(NFR Design)" }
    constraints:
      - "범위·언어·모델을 담지 않는다. 시각만 있다"
      - "샘플 모드에서는 쓰지 않는다. 시험 흉내(BR368.8)에서는 시험용 앱 데이터 폴더에 쓴다"

  - name: Usage (C50·C51 usage, 파생)
    description: 지금 기간의 생성 횟수. 저장하지 않는다.
    owned_by: BriefingService
    attributes:
      - { name: used, type: integer, required: true, min: 0, constraints: "창 안의 sentAt 수(BR366.1)" }
      - { name: limit, type: integer, required: true, min: 1, constraints: "BriefingSettings.periodLimit" }
      - { name: periodDays, type: integer, required: true, min: 1, constraints: "코드 상수" }
      - { name: nextAt, type: instant, required: false, constraints: "used ≥ limit일 때만. 창 안의 가장 이른 sentAt + 기간(BR366.2). 더함" }

  - name: PreviewView (C51)
    description: 보내기 직전 미리보기 한 장. 보낼 묶음 그대로다(가명 상태).
    owned_by: BriefingService
    attributes:
      - { name: packHash, type: text, required: true }
      - { name: pack, type: FactPack, required: true, constraints: "모델 요청의 데이터 영역에 실리는 pack과 같은 값(BR364.2)" }
      - { name: factCounts, type: "list of {kind, count}", required: true, constraints: "FACT_KINDS 순서, 0인 종류는 뺀다" }
      - { name: pseudonymCount, type: integer, required: true, min: 0 }
      - { name: estimatedInputTokens, type: integer, required: true, constraints: "요청 전체(지시문 + 데이터 + 출력 모양)를 estimateTokens로 잰 값(BR367.1)" }
      - { name: model, type: text, required: true }
      - { name: usage, type: Usage, required: true }
      - { name: blocked, type: "{code} | absent", required: false, constraints: "token-limit, count-limit, consent-required, disabled(BR364.1)" }
      - { name: running, type: boolean, required: false, constraints: "같은 (범위, 언어)의 작업이 도는 중이면 true. 화면은 모달을 열지 않는다(BR364.1). 더함" }

  - name: BlockedOutcome (C50 outcome, 더함)
    description: 보내기 전에 막힌 까닭. 보내지 않았고 세지 않았다.
    owned_by: BriefingService
    attributes:
      - { name: code, type: enum, required: true, allowed: [token-limit, count-limit, consent-required, disabled] }
      - { name: estimatedInputTokens, type: integer, required: false, constraints: "token-limit일 때만. 더함" }
      - { name: maxInputTokens, type: integer, required: false, constraints: "token-limit일 때만. 더함" }
    constraints:
      - "count-limit의 숫자는 같은 응답의 usage에 있다"

  - name: SampleBriefingFile (`demo/briefing-samples.json`)
    description: 샘플 모드의 고정 브리핑 묶음. 데모 데이터만 담는다(AC3.7.3, project.md Forbidden). `demo-guide.json`처럼 저장소에 있다.
    owned_by: BriefingService
    attributes:
      - { name: schemaVersion, type: integer, required: true, allowed: [1] }
      - { name: samples, type: "list of SampleBriefing", required: true, constraints: "Q3 A: 여섯 편" }

  - name: SampleBriefing
    description: 한 범위·한 언어의 고정 브리핑. 모델 출력과 같은 모양(C56)이고, 사실 id는 그 범위의 데모 사실 묶음을 가리킨다.
    owned_by: BriefingService
    attributes:
      - { name: scope, type: "{kind: space | intent, key}", required: true, constraints: "Q3 A: github.com/demo-platform/orders/default, github.com/demo-platform/orders/payments, github.com/demo-platform/orders/default/261015-checkout-redesign" }
      - { name: lang, type: enum, required: true, allowed: [ko, en] }
      - { name: packHash, type: text, required: true, constraints: "쓸 때의 데모 묶음 해시. 시험이 지금 해시와 대조한다(BR368.5). 화면 판정에는 쓰지 않는다" }
      - { name: output, type: "BriefingOutput (C56)", required: true, constraints: "요약·판정·안건 3~5·특이점·다음 결정, 문장마다 factIds. 사람은 '사람 N'으로 쓴다" }
    constraints:
      - "(scope.key, lang) 하나에 한 편"

  - name: BriefingState (C50, 더함)
    description: 지금 코드의 모양에 아래를 더한다.
    owned_by: BriefingService
    attributes:
      - { name: sample, type: boolean, required: true, constraints: "샘플 모드(흉내 아님)면 true(BR368.2)" }
      - { name: usage, type: Usage, required: false, constraints: "실제 모드와 흉내에서만" }
      - { name: state, type: enum, required: true, constraints: "off + sample:true = 그 범위에 고정 샘플이 없음(BR368.3, C50 변경). GET은 blocked를 돌려주지 않는다(BR365.3)" }
```

## 요약

- **설정은 두 섹션**이다.
  - `briefing.json`(U35, 판 1)은 그대로 둔다.
  - 새 `briefing-controls`가 켜짐·상한·동의를 담는다. 옛 코드로 되돌려도 `briefing.json`은 그대로 읽힌다(검토 Minor 1). 기간 일수는 코드 상수다.
- **동의**: 한 건만 둔다. 상태(`none`·`valid`·`needs-renewal`)는 저장하지 않고 그때그때 맞대어 얻는다. 받는 곳 넷(프로필·리전·모델·묶음 판) 가운데 하나라도 다르면 `needs-renewal`이다(Q1 A). 계정 번호는 어디에도 없다(Q2 A).
- **횟수 장부**: 새 섹션 `briefing-usage`이고, 보낸 호출의 시각만 담는다. 앱 전체에서 하나다.
- **미리보기**: 보낼 묶음 그대로(가명 상태)와 숫자 몇 개다. 실명이 없다.
- **고정 샘플**: `demo/briefing-samples.json`에 여섯 편(스페이스 둘·인텐트 하나 × ko·en, Q3 A). 사실 묶음은 따로 두지 않고, 그 범위의 데모 묶음(데모 기준 시각에서 만든 것)을 그대로 쓴다. 근거는 `functional-spec.md` 6절이다.
