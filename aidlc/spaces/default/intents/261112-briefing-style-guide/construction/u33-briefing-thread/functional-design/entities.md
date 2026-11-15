# 엔티티 — U33 u33-briefing-thread

> 입력: `inception/domain-design/components.md`(FactPackBuilder, BriefingVerifier, BedrockGateway, BriefingService, BriefingScreens), `inception/domain-design/decisions.md`(ADR-004~006), `inception/contract-design/contract-summary.md`(C50·C52·C54·C55·C56), `functional-design-questions.md`(Q1~Q4 모두 A), 지금 코드 조사(functional-spec.md 3절).
>
> 아래 YAML이 원본이다. 계약 모양(C50·C55·C56)은 그대로 따르고, 계약이 FD에 맡긴 값만 여기서 정한다.

```yaml
entities:
  - name: FactPack
    description: 브리핑의 재료. 모델에 보내는 것과 같다(C55).
    owner: FactPackBuilder
    attributes:
      - { name: schemaVersion, type: integer, required: true, default: 1 }
      - { name: scope, type: "{ kind: space | intent, label: string }", required: true, constraints: "org는 U44" }
      - { name: asOf, type: string, required: true, constraints: "기준 시각을 UTC 정시로 내린 ISO 글자(asOfHour). 시간 값과 특이점은 이 시각으로 계산한다. 해시에 넣지 않는다" }
      - { name: stale, type: boolean, required: true, default: false, constraints: "U34가 채운다. U33은 늘 false" }
      - { name: facts, type: "Fact[]", required: true, constraints: "스페이스 ≤ 150개, 인텐트 ≤ 80개" }
    constraints:
      - "packHash = SHA-256(정렬·직렬화 규칙을 고정한 { schemaVersion, scope, stale, staleAsOf, facts })의 16진 64자"
      - "같은 내용(입력 순서만 다른 경우 포함)이면 같은 해시, 사실 하나의 값이 바뀌면 다른 해시"

  - name: Fact
    description: 사실 하나(C55).
    owner: FactPackBuilder
    attributes:
      - { name: id, type: string, required: true, unique: true, constraints: "f-<n>, 정렬 뒤 1부터" }
      - { name: kind, type: enum, required: true, allowed: [intent-status, stage-progress, elapsed, wait, cost, decisions, governance, trace, value, anomaly] }
      - { name: subject, type: "{ kind: space | intent | stage, label: string }", required: true, constraints: "U33은 person을 만들지 않는다(사람 사실은 U34가 가명과 함께)" }
      - { name: value, type: "number | boolean | string", required: true, constraints: "string은 열거 값만" }
      - { name: unit, type: enum, required: true, allowed: [hours, days, cents, count, pct, pp, ratio, multiplier, enum, none] }
      - { name: source, type: string, required: true, constraints: "기존 서버 값의 이름(rules.md BR331.2 표). 같은 kind·subject의 사실끼리는 source로 구별한다(계약 C55에 이름 필드가 없음)" }
      - { name: stale, type: boolean, required: true, default: false }

  - name: BriefingOutput
    description: 모델 출력(C56). 구조화 출력 JSON 스키마로 모델에 넘긴다.
    owner: BriefingVerifier
    attributes:
      - { name: summary, type: Sentence, required: true }
      - { name: verdict, type: enum, required: true, allowed: [on-track, watch, at-risk, unclear] }
      - { name: items, type: "Sentence[]", required: true, min: 3, max: 5 }
      - { name: anomalyNotes, type: "Sentence[]", required: true, min: 0, max: 5 }
      - { name: nextDecisions, type: "Sentence[]", required: true, min: 0, max: 3 }
    constraints:
      - "Sentence = { text: 1~200자, factIds: 1~6개, 서로 다른 f-<n> }"
      - "모양이 다르거나 상한을 넘으면 전체가 invalid-output(AC3.6.3)"

  - name: VerifiedBriefing
    description: 검증을 거친 브리핑. 캐시에 저장하고 화면 응답(C50 BriefingView)의 원본이 된다.
    owner: BriefingVerifier
    attributes:
      - { name: summary, type: "VerifiedSentence | null", required: true }
      - { name: verdict, type: enum, required: true }
      - { name: items, type: "VerifiedSentence[]", required: true, max: 5 }
      - { name: anomalyNotes, type: "VerifiedSentence[]", required: true }
      - { name: nextDecisions, type: "VerifiedSentence[]", required: true }
      - { name: droppedCount, type: integer, required: true, min: 0 }
      - { name: allDropped, type: boolean, required: true }
    constraints:
      - "VerifiedSentence = { text, factIds, evidence: 그 사실들의 { factId, label, value, unit, source } }"

  - name: BriefingKey
    description: 캐시·작업 합치기의 열쇠(ADR-005).
    owner: BriefingService
    attributes:
      - { name: scopeKind, type: enum, allowed: [space, intent], required: true }
      - { name: scopeKey, type: string, required: true }
      - { name: lang, type: enum, allowed: [ko, en], required: true }
      - { name: packHash, type: string, required: true }
      - { name: modelId, type: string, required: true, constraints: "U33은 가짜 'fake'" }
      - { name: promptVersion, type: string, required: true, constraints: "지시문 판. 처음 값 'u33-1'" }
    constraints:
      - "snapshotId는 넣지 않는다(ADR-005)"
      - "keyId = SHA-256(위 여섯을 JSON 배열로 직렬화한 글자)의 앞 32자"

  - name: BriefingCacheEntry
    description: 앱 데이터 폴더 `briefings/`의 파일 하나(ADR-004). 실제 모드에서만 디스크에 쓴다.
    owner: BriefingService
    attributes:
      - { name: version, type: integer, required: true }
      - { name: key, type: BriefingKey, required: true }
      - { name: generatedAt, type: instant, required: true }
      - { name: model, type: string, required: true }
      - { name: usage, type: "{ inputTokens, outputTokens }", required: true }
      - { name: briefing, type: VerifiedBriefing, required: true }
    constraints:
      - "성공한 생성만 저장한다(AC3.4.6). 가명 상태로 저장한다(ADR-006, 가명은 U34)"

  - name: BriefingJob
    description: 같은 키로 도는 생성 작업 하나. 서버 메모리에만 있다.
    owner: BriefingService
    attributes:
      - { name: keyId, type: string, required: true, unique: true }
      - { name: state, type: enum, allowed: [generating, failed], required: true }
      - { name: startedAt, type: instant, required: true }
      - { name: outcome, type: "{ code } | null", required: true, constraints: "failed일 때 refusal | timeout | credentials | invalid-output | service-error" }
      - { name: endedAt, type: "instant | null", required: true }
    constraints:
      - "도는 작업은 (범위, 언어)마다 하나다(데이터가 바뀌어 키가 달라져도 합류)"
      - "감시 시간 = 포트 timeoutMs + 5초, 넘으면 failed(timeout)"
      - "failed는 끝난 뒤 15분 또는 같은 키의 다음 POST까지만 남고, 조회 때 정리한다"
```

## 요약

- **FactPack·Fact**는 계약 C55 그대로다. U33이 정하는 값은 사실 이름 표, 출처 이름 표, 사실 수 상한, 정렬·해시 규칙, 시간 값을 시 단위로 내리는 규칙이다. 사람 사실과 개인정보 처리는 U34가 붙인다.
- **BriefingOutput**은 모델 출력(C56)이다. 판정은 넷(Q1 A), 문장은 1~200자, 근거 id는 1~6개다.
- **VerifiedBriefing**은 검증 뒤 남은 문장과 버린 수다. 문장마다 근거 사실의 값이 함께 저장돼, 묶음이 바뀐 뒤에도 그때의 근거를 보인다.
- **BriefingKey**는 ADR-005대로 범위 + 언어 + 묶음 해시 + 모델 + 지시문 판이다.
- **BriefingCacheEntry**는 앱 데이터 폴더의 항목 파일이다(실제 모드만). **BriefingJob**은 메모리 속 작업이다.
