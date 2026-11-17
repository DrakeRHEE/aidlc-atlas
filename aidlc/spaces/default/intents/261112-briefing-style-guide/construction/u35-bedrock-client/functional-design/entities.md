# 엔티티 — U35 u35-bedrock-client

> 입력: `functional-design-questions.md`(Q1~Q3 모두 A), `inception/domain-design/components.md`(BedrockGateway, BriefingService의 BriefingRecord, BriefingSettingsStore의 BriefingSettings), `inception/contract-design/contract-summary.md`(C50 `estimatedCostCents`, C53 `/briefings/settings`, C54 포트), `inception/user-stories/stories.md`(US3.5·US3.6·US4.3·US4.5), 지금 코드 `src/server/u11-briefing/briefing/{port,service}.ts`(`BriefingModelConfig`, `BriefingGenerateResult`, `BriefingLog`).
>
> U33의 포트와 결과 모양은 그대로 두고 더하기만 한다(NFR5). 기술 중립 표기다.

```yaml
entities:
  - name: BriefingSettings
    description: 실제 모드의 브리핑 설정 가운데 U35 몫(받는 곳). 앱 데이터 폴더의 설정 섹션 `briefing`에 둔다(ADR-004). 켜짐·동의·횟수는 U36이 같은 섹션에 더한다.
    owned_by: BriefingSettingsStore
    attributes:
      - { name: profileName, type: text, required: true, default: "", max: 64, constraints: "BR355.1 꼴. 빈 값 허용(그러면 부를 때 자격 증명 오류, BR351.2). 정확히 `default`는 거절. 키처럼 보이면 거절(BR355.2)" }
      - { name: region, type: text, required: true, default: "us-east-1", max: 32, constraints: "BR355.1 AWS 리전 꼴(접두 2~4자)" }
      - { name: modelId, type: text, required: true, default: "global.anthropic.claude-opus-5-5", max: 128, constraints: "BR355.1 모델 id 꼴(Q3 A)" }
    constraints:
      - "샘플 모드에는 설정이 없다(C53 sampleMode true, Q7 A)"
      - "키·토큰 값을 담는 필드가 없다(AC4.3.1)"

  - name: BriefingModelConfig (U33, 값이 설정에서 옴)
    description: 한 번의 호출에 쓰는 모델 설정. 요청 때마다 BriefingSettings와 NFR 설계의 고정 값(effort·토큰 상한·시간 제한)으로 만든다.
    owned_by: BriefingService
    attributes:
      - { name: modelId, type: text, required: true, constraints: "BriefingSettings.modelId. 캐시 키에 들어감(ADR-005)" }
      - { name: region, type: text, required: true }
      - { name: profileName, type: text, required: true }
      - { name: effort, type: enum, required: true, constraints: "명시해서 보냄(NFR10). 값은 NFR 설계" }
      - { name: maxInputTokens, type: integer, required: true, constraints: "값은 NFR 설계. 보내기 전 검사는 U36" }
      - { name: maxOutputTokens, type: integer, required: true, constraints: "요청에 실림(AC4.4.5). 값은 NFR 설계" }
      - { name: timeoutMs, type: integer, required: true, constraints: "값은 NFR 설계" }

  - name: ModelPrice
    description: 모델 하나의 토큰 단가. 코드 안의 작은 표다. 원천과 값은 NFR 설계가 정한다.
    owned_by: BriefingService
    attributes:
      - { name: modelId, type: text, required: true, unique: true, constraints: "id 그대로 먼저 찾고, 없으면 추론 프로필 접두(`global.` 등)를 뗀 기준 id로 찾음. 접두별 단가 줄을 둘지는 NFR 설계(BR354.1)" }
      - { name: inputUsdPerMillion, type: decimal, required: true, min: 0 }
      - { name: outputUsdPerMillion, type: decimal, required: true, min: 0 }
      - { name: asOf, type: date, required: true, constraints: "단가를 확인한 날" }

  - name: ModelName
    description: 아는 모델 id의 보이는 이름(Q2 A). 코드 안의 작은 표다. 설정의 제안 목록(Q3 A)도 이 표다.
    owned_by: BriefingScreens (표시), BriefingSettingsStore (제안 목록)
    attributes:
      - { name: modelId, type: text, required: true, unique: true }
      - { name: label, type: text, required: true, constraints: "예: Claude Opus 5.5" }

  - name: BriefingRecord (U33, 더함)
    description: 캐시 항목. U35는 추정 비용을 더한다.
    owned_by: BriefingService
    attributes:
      - { name: estimatedCostCents, type: "integer | null", required: false, constraints: "BR354. 버전 2 항목에는 늘 있음(정수 또는 null). 단가를 모르면 null(AC3.5.4). 처음 만들 때 계산해 저장(캐시에서 나와도 같은 값). 버전 1 항목에는 없고 읽을 때 null(BR354.1 캐시 항목 버전)" }
      - { name: version, type: integer, required: true, constraints: "`CACHE_ENTRY_VERSION` 1 → 2. 새 코덱은 1·2를 읽음" }

  - name: BriefingView (C50, 더함)
    description: 화면 응답. U35는 `estimatedCostCents`를 싣는다(계약에 이미 있음).
    owned_by: BriefingService
    attributes:
      - { name: estimatedCostCents, type: "integer | null", required: true }

  - name: GatewayFailure
    description: 실패한 호출의 결과(C54 ok false). 코드 다섯, 오류 이름, 알 수 있으면 사용량.
    owned_by: BedrockGateway
    attributes:
      - { name: code, type: enum, required: true, allowed: [refusal, timeout, credentials, invalid-output, service-error] }
      - { name: errorName, type: "text | null", required: true, constraints: "오류의 이름(클래스·`name`)만, `^[A-Za-z][A-Za-z0-9_.]{0,63}$` 꼴일 때만(아니면 null). 메시지 원문은 없다(FR4.6). 포트 결과에만 있고 로그·화면에는 없다(BR353.2, BR358.1)" }
      - { name: usage, type: BriefingModelUsage, required: false }

relationships:
  - { from: BriefingSettings, to: BriefingModelConfig, cardinality: "1 : n", direction: "설정 하나가 요청마다 설정 값을 만듦" }
  - { from: ModelPrice, to: BriefingRecord, cardinality: "0..1 : n", direction: "단가가 있으면 추정 비용을 계산" }
  - { from: ModelName, to: BriefingView, cardinality: "0..1 : n", direction: "화면이 모델 id를 이름으로 보임" }
```

## 요약

| 엔티티 | 이 단위의 변화 | 근거 |
|---|---|---|
| BriefingSettings | 새로 만든다. 프로필 이름·리전·모델, 섹션 `briefing`, 실제 모드만 | BR355, C53, Q3 A |
| BriefingModelConfig | 고정 값(`FAKE_MODEL_CONFIG`) 대신 요청 때마다 설정에서 만든다. 작업은 시작 때 값을 끝까지 쥔다 | BR352.1 |
| ModelPrice / ModelName | 코드 안의 작은 표 둘 | BR354, BR356, Q2 A |
| BriefingRecord / BriefingView | `estimatedCostCents`(정수 센트 또는 null), 캐시 항목 버전 2(버전 1은 null로 읽음) | BR354, C50 |
| GatewayFailure | 실제 클라이언트가 코드 다섯과 오류 이름을 채운다 | BR353, FR3.8 |
