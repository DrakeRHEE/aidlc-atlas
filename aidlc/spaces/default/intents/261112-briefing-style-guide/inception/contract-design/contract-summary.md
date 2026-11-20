# 계약 요약 — 상황 브리핑과 화면 스타일 규격

> 입력: `inception/units-generation/unit-of-work.md`(U30~U46)·`unit-of-work-dependency.md`(통합 지점 12개), `inception/domain-design/components.md`(엔티티: Anomaly, FactPack, Fact, BriefingRecord, BriefingSettings, ConsentRecord, SourceFreshness, DeferredDecisionRow, GlossaryTerm)·`decisions.md`(ADR-003~008), `inception/requirements-analysis/requirements.md`(FR1~FR4, NFR1·NFR2·NFR5·NFR9), `inception/refined-mockups/interaction-spec.md`(검사 순서 1.5, 부품 상태), 이 단계의 `contract-design-questions.md`(Q1 A — 202 + 1초 조회, Q2 A — 경로 넷 + 해시 맞추기), 지금 코드(`src/shared/contracts/common.ts`의 `ErrorCode`·`Meta`, `src/web/api/client.ts` 10초 한도, 직전 인텐트 C40~C47).
>
> 바깥(시스템 밖) 소비자는 없다. 모든 경계는 `127.0.0.1`의 같은 출처 화면과 앱 안쪽이다. Bedrock은 시스템 밖 **공급자**이고, 그 경계는 BedrockGateway 포트(C54) 뒤에 숨는다.
>
> **공통 규칙**: 응답은 기존 `{ data, meta }` 봉투, 오류는 C1 모양(기존 `ErrorCode`만 — 새 오류 종류 없음), 읽기는 GET + `Cache-Control: no-store`, 쓰기는 `apiSend`(POST·PUT, 기존 Host·Origin 검사), 화면 요청은 10초 안에 끝난다(Q1 A). 호환은 더하기만이다(NFR5): 새 경로·새 선택 필드·새 열거 값만 더하고 기존 `*_REQUIRED_FIELDS`는 바꾸지 않는다. 새 타입은 새 계약 파일(`src/shared/contracts/anomalies.ts`, `briefing.ts`)에 둔다. 계약 번호는 C48부터다.
>
> **결과 코드는 HTTP 오류가 아니다**: 생성 실패(거부·시간 초과·자격 증명·형식·그 밖의 서비스 오류)와 상한·동의 없음·꺼짐은 정상 응답(200·202) 안의 `outcome.code`로 돌려준다. HTTP 오류는 요청이 잘못됐을 때만이다(400 `INVALID_INPUT`, 404 `NOT_FOUND`, 409 `CONFLICT`·`READ_IN_PROGRESS`, 403 `FORBIDDEN_ORIGIN`). api-client는 2xx가 아니면 셸 알림을 띄우므로, 카드 안에서만 실패를 보이려면 이 방식이어야 한다(AC3.6.2).
>
> 값과 규칙(임계값, 심각도 이름, 상태 판정 값, 결과 코드 이름, 길이 상한, 허용 목록, 숫자 추출 규칙)은 계약이 아니다. 이 문서는 필드 이름·단위·열거의 자리만 고정하고, 값은 Functional Design이 확정한다(값이 바뀌어도 모양은 그대로).

## 계약 표

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C48 | U32 (u32-anomalies) | U32 화면(특이점 목록·꺼진 카드·조직 개수), U43 | sync REST GET `/api/v1/anomalies` | U32 |
| C49 | U43 (u43-space-status-glossary) | U43 화면(팀 상황 줄) | sync REST GET `/api/v1/anomalies/spaces` | U43 |
| C50 | U33 (u33-briefing-thread) | U33·U35·U36·U44·U45 화면(브리핑 카드) | sync REST GET `/api/v1/briefings` | U33 (U35·U36·U44가 필드를 더함) |
| C51 | U36 (u36-briefing-controls) | U36 화면(미리보기 모달) | sync REST GET `/api/v1/briefings/preview` | U36 (묶음 모양은 C55) |
| C52 | U33 (u33-briefing-thread) | U33·U36 화면(만들기·다시 만들기) | sync REST POST `/api/v1/briefings` → 202 + 조회(Q1 A) | U33 (U36이 검사를 더함) |
| C53 | U35 (u35-bedrock-client) | U35·U36 화면(설정의 브리핑 부분, 동의 모달) | sync REST GET·PUT `/api/v1/briefings/settings` | U35 (U36이 켜짐·동의를 더함) |
| C54 | U33 (포트·가짜) / U35 (실제 구현) | BriefingService | shared schema — BedrockGateway 포트 | U33 |
| C55 | U33 (FactPackBuilder) | BriefingService, BedrockGateway, C51 미리보기 | shared schema — 사실 묶음(FactPack·Fact) | U33 (U34·U43·U44가 더함) |
| C56 | U33 (BriefingVerifier) | BedrockGateway(구조화 출력 스키마), BriefingService | shared schema — 모델 출력(BriefingOutput) | U33 |
| C57 | U31 (u31-read-robustness) | U34, 모든 화면(오래됨 배지), AnomalyDetector | shared schema — `Meta.staleSources?`·SourceFreshness·읽기 문제 이유 | U31 |
| C58 | U30 (u30-shared-helpers) | 서버 단위 u3·u4·u5·u6·u10, U32·U33·U43 서버; 화면 단위 u4·u5·u6·u8, U32~U36·U43 화면 | shared schema — `withStableSnapshot()`·`useResource()` 시그니처 | U30 |
| C59 | web-u3·web-u4·web-u8 (자리 주인) | U32·U43·U44·U45·U10 (등록자) | shared schema — 새 자리 id 일곱(C42 확장, 여섯째는 2026-11-16 U40, 일곱째는 2026-11-20 U45가 더함) | web-u3·web-u4 (자리를 처음 채우는 단위가 더함) |
| C60 | record-reader → 스냅샷 | U32 AnomalyDetector | shared schema — 스페이스 선택 필드 `decisionRows?` | U32 (record-reader 쪽 작업) |
| C61 | visual-kit (U38·U43) | U36, U39~U43 화면 | shared schema — TableViewToggle·배지 무게·GlossaryPopover 속성(C43 확장) | U38 (GlossaryPopover는 U43) |
| C62 | Glossary (U43) | FactPackBuilder, GlossaryPopover | shared schema — 용어 id와 ko·en 풀이 | U43 |
| C63 | server-u3·u4·u5·u6·u9·u10 (문) | AnomalyDetector(U32·U31·U43), BriefingService(U33~U36) | shared schema — 단위 문 함수(C44 확장) | 각 문 소유 단위 |

비계약 통합 지점(데이터 경계가 아니라 구현 제약이라 번호 없음): ESLint 경계(새 폴더, Bedrock 가져오기는 BedrockGateway 한 파일, web-u2만 `u11-briefing` 허용), `check-bundle.mjs`의 진입 금지 문자열(Bedrock 클라이언트, 필요하면 용어집 표), `vitest.config.ts` PATH_TARGETS, 정적 스타일 시험(U37). 규칙 메시지와 목표 설명에는 `u11-briefing` 전체 이름을 쓴다(첫 인텐트의 "U11 인텐트 상세"와 헷갈리지 않게 — 도메인 설계 검토 R-05).

## 범위 매개변수 (C48·C50·C51·C52 공통)

```yaml
# 범위 — 질의(GET) 또는 본문(POST)
scope:
  spaceKey: { type: string }    # 이것만 있으면 스페이스 범위
  intentKey: { type: string }   # 이것만 있으면 인텐트 범위
  # 둘 다 없으면 조직 전체 범위(C40 선례). 둘 다 있으면 400 INVALID_INPUT(details.fields[].field = query)
  # 키 길이·모양은 기존 키 규칙(common.ts 키 최대 길이) 그대로. 모르는 키는 404 NOT_FOUND
lang: { type: string, enum: [ko, en] }   # 브리핑만(C50·C51·C52). 화면 언어
```

## C48 — 특이점 조회 (U32)

```yaml
# OpenAPI 발췌 — GET /api/v1/anomalies?spaceKey=|intentKey=
paths:
  /anomalies:
    get:
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  meta: { $ref: "#/components/schemas/ExistingMeta" }   # C57의 staleSources? 포함
                  data:
                    type: object
                    required: [scope, items, total, readState]
                    properties:
                      scope: { $ref: "#/components/schemas/ScopeRef" }
                      items:
                        type: array
                        items: { $ref: "#/components/schemas/Anomaly" }
                      total: { type: integer }
                      readState:          # 0건과 읽지 못함의 구분(AC1.2.3)
                        type: string
                        enum: [complete, partial, unreadable]
components:
  schemas:
    ScopeRef:
      type: object
      required: [kind]
      properties:
        kind: { type: string, enum: [org, space, intent] }
        key: { type: string }        # org면 없음
        label: { type: string }      # 화면 표시용 이름
    Anomaly:
      type: object
      required: [anomalyId, kind, severity, target, evidence, detailPath, stale]
      properties:
        anomalyId: { type: string }  # 입력에서 결정적으로 만든 id(AC1.5.1)
        kind:
          type: string
          enum: [stage-dwell, human-wait, repeated-change-request, cost-spike, trace-break, unnamed-approval, open-finding, decision-pending]
        severity: { type: string }   # 열거 값은 FD(목업 자리표시: high·medium·low). 화면은 모르는 값을 중립으로
        target:
          type: object
          required: [kind, key, label]
          properties:
            kind: { type: string, enum: [space, intent, stage, person] }
            key: { type: string }
            label: { type: string }  # 화면용(사람이면 기존 사람 화면과 같은 이름 — 이 API는 바깥으로 나가지 않음)
            intentKey: { type: string }   # stage·person 대상일 때 그 인텐트
        evidence:                    # 판정에 쓴 숫자와 임계값(AC1.1.3)
          type: array
          items:
            type: object
            required: [name, value, unit]
            properties:
              name: { type: string }      # 메시지 키 조각(예: waitHours)
              value: { type: number }
              unit: { type: string, enum: [hours, days, cents, count, pct, ratio, multiplier] }
              threshold: { type: number }
        detailPath: { type: string }      # 앱 안 경로(예: /intents/<key>?tab=timeline)
        origin:                           # decision-pending만
          type: object
          properties:
            kind: { type: string, enum: [approval-gate, deferred-backlog] }
            location: { type: string }    # 출처 안 상대 경로(+ 줄)
        stale: { type: boolean }          # 오래된 출처에서 나옴(C57)
        staleAsOf: { type: string }       # ISO, stale일 때
```

- 정렬: 심각도 → 종류 → 대상 key(코드 단위 비교) — 같은 입력이면 같은 순서(FD가 심각도 순서를 정함).
- 결정 대기 항목에는 결정 버튼이나 제안 필드가 없다(AC1.4.6). deferred-backlog 메모 칸 본문은 어느 필드에도 없다(AC1.4.2).
- 같은 대상의 겹치는 종류는 합쳐서 한 번만 싣는다(합치는 규칙은 FD — AC1.4.5).
- 조직 범위 목록은 스페이스 목록의 합이다(AC1.2.1). 대시보드 개수는 `total`과 `readState`만 쓴다.
- 오류: 모르는 키 404, 일관성 실패 409 `READ_IN_PROGRESS`(기존). 새 오류 종류 없음.

## C49 — 팀 상황 요약 (U43)

```yaml
# OpenAPI 발췌 — GET /api/v1/anomalies/spaces
paths:
  /anomalies/spaces:
    get:
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: object
                    required: [items]
                    properties:
                      items:
                        type: array
                        items:
                          type: object
                          required: [spaceKey, label, counts, top, stale]
                          properties:
                            spaceKey: { type: string }
                            label: { type: string }
                            counts:
                              type: object
                              required: [inProgress, completed, blocked]
                              properties:
                                inProgress: { type: integer }
                                completed: { type: integer }
                                blocked: { type: integer }     # "막힘" 정의는 FD(특이점 규칙과 맞춤)
                            top:                               # 가장 심각한 특이점 1개, 없으면 null
                              oneOf:
                                - { $ref: "#/components/schemas/Anomaly" }
                                - { type: "null" }
                            stale: { type: boolean }
```

- 진행 중·완료 수는 기존 서버 값(U3 인텐트 진행)과 같다(AC10.1.1). 동점이면 C48의 정렬 규칙으로 고른다(AC10.1.4).

## C50 — 브리핑 상태와 결과 (U33, U35·U36·U44·U45가 더함)

```yaml
# OpenAPI 발췌 — GET /api/v1/briefings?spaceKey=|intentKey=&lang=ko|en
paths:
  /briefings:
    get:
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  data: { $ref: "#/components/schemas/BriefingState" }
components:
  schemas:
    BriefingState:
      type: object
      required: [scope, lang, state, packHash, sample]
      properties:
        scope: { $ref: "#/components/schemas/ScopeRef" }
        lang: { type: string, enum: [ko, en] }
        state:
          type: string
          enum: [off, ready, generating, done, failed, blocked]
          # off: 실제 모드에서 꺼짐(화면은 특이점 목록 + 켜는 방법, SG-43)
          # ready: 켜짐(또는 샘플 모드)이고 지금 묶음의 브리핑이 없음
          # generating: 같은 키의 작업이 도는 중(화면은 1초 간격으로 다시 조회 — Q1 A)
          # done: 지금 묶음 또는 지난 묶음의 브리핑이 있음(dataChanged로 구분)
          # failed: 지금 키의 마지막 시도가 실패(캐시 안 함 — 서버 메모리의 작업 결과로만)
          # blocked: 보내기 전에 막힘(상한·동의 없음 — 횟수에 세지 않음)
        packHash: { type: string }        # 지금 사실 묶음의 해시(C55) — 화면은 POST에 그대로 실음
        sample: { type: boolean }         # 샘플 모드(U36)
        dataChanged: { type: boolean }    # done인데 briefing.packHash != packHash → "데이터가 바뀌었습니다"(mockups Q6 A)
        regenerateAllowed: { type: boolean }   # 다시 만들기 켜짐 여부(Q6 A, 모두 버려진 경우의 예외는 FD)
        briefing: { $ref: "#/components/schemas/BriefingView" }   # done일 때
        outcome:                          # failed·blocked일 때
          type: object
          required: [code]
          properties:
            code:
              type: string
              enum: [refusal, timeout, credentials, invalid-output, service-error, token-limit, count-limit, consent-required, disabled]
              # 이름은 FD가 확정(모양은 그대로). 앞의 다섯은 보낸 호출의 실패(횟수에 셈), 뒤의 넷은 보내기 전 막힘(세지 않음)
        usage:                            # U36 — 기간 생성 횟수
          type: object
          properties:
            used: { type: integer }
            limit: { type: integer }
            periodDays: { type: integer }
    BriefingView:
      type: object
      required: [packHash, generatedAt, model, summary, verdict, items, anomalyNotes, nextDecisions, droppedCount, allDropped]
      properties:
        packHash: { type: string }
        generatedAt: { type: string }     # 처음 만든 시각(캐시여도 — AC3.5.3)
        model: { type: string }           # 모델 ID 또는 "sample"
        estimatedCostCents:               # U35 — 단가를 모르면 null("모름", AC3.5.4)
          oneOf: [{ type: integer }, { type: "null" }]
        inputTokens: { type: integer }
        outputTokens: { type: integer }
        summary:                          # 버려지면 null(AC3.3.3)
          oneOf: [{ $ref: "#/components/schemas/Sentence" }, { type: "null" }]
        verdict: { type: string }         # 상태 판정 — 값은 FD. 화면은 모르는 값을 중립으로
        items: { type: array, items: { $ref: "#/components/schemas/Sentence" } }   # 남은 안건(최대 5)
        anomalyNotes: { type: array, items: { $ref: "#/components/schemas/Sentence" } }
        nextDecisions: { type: array, items: { $ref: "#/components/schemas/Sentence" } }
        droppedCount: { type: integer }   # 버린 문장 수(SG-42)
        allDropped: { type: boolean }     # true면 화면은 "만들지 못함 — 버린 문장 N개" + 특이점 목록(AC3.3.2)
    Sentence:
      type: object
      required: [text, evidence]
      properties:
        text: { type: string }            # 서버가 가명을 실명으로 되돌린 글자(AC2.3.4). 화면은 React 글자 자식으로만(FR6.7)
        evidence:                         # 근거 펼침(SG-41)
          type: array
          items:
            type: object
            required: [factId, label, value, unit, source]
            properties:
              factId: { type: string }
              label: { type: string }     # 사실 이름(되돌린 글자)
              value: { oneOf: [{ type: number }, { type: string }, { type: boolean }] }
              unit: { type: string }      # C55 unit
              source: { type: string }    # 어느 기존 서버 값인지(C55 source)
              termId: { type: string }    # U43 — 용어 풀이(C62)
              detailPath: { type: string }
```

- 지금 묶음의 해시를 만들려면 요청마다 입력을 모아 사실 묶음을 만든다(ADR-005). 캐시 적중 응답 300ms(NFR1) 안에 드는지는 NFR Design이 잰다. 필요하면 해시를 snapshotId 슬롯에 둔다(도메인 설계 검토 R-04).
- `generating` 동안 화면은 1초 간격으로 다시 조회한다. 서버는 같은 키의 작업을 하나만 돌리고, 다른 탭의 조회도 같은 작업을 본다(AC3.4.4).
- `failed`는 서버 메모리의 마지막 작업 결과다. 캐시 파일에는 쓰지 않는다(AC3.4.6). 메모리에 두는 시간은 FD다.
- 샘플 모드: `state`는 `ready` 또는 `done`, `sample: true`, `model: "sample"`, 바깥 호출 없음(US3.7). 꺼짐(`off`)은 실제 모드에만 있다(mockups Q7 A).
- **변경(2026-11-15, U33 기능 설계 Q3 A)**: U36이 샘플 고정 브리핑과 켜짐을 더하기 전까지는 샘플 모드도 `off`다. e2e만 시험 전용 환경 변수(샘플 모드에서만 들음)로 가짜 클라이언트를 켜고, 그때 `model`은 `"fake"`다. `generating`은 같은 (범위, 언어)의 도는 작업이 있으면 지금 묶음의 키가 달라도 보인다(같은 범위·언어의 작업은 하나). `regenerateAllowed`는 지금 키의 브리핑이 모두 버려졌고 도는 작업이 없을 때 true다. `failed`는 메모리에 15분 남는다.
- 조직 범위(U44, Could)도 같은 모양이다.
- 변경(2026-11-16, U34 기능 설계 Q5 A): `briefing`에 선택 필드 `pseudonymsKept: boolean` 하나를 더한다. 데이터가 바뀐 뒤 보이는 이전 브리핑의 가명표가 서버 메모리에 없으면 참이다. 앱을 다시 켠 뒤가 그런 경우다. 이때 글자는 '사람 N' 그대로이고, 화면은 안내 한 줄을 보인다. 필드가 없으면 거짓으로 읽는다. 필수 필드 목록은 그대로다. 근거는 `construction/u34-briefing-privacy/functional-design/rules.md` BR347.3이다.
- 변경(2026-11-17, U36 기능 설계 Q3 A): 근거는 `construction/u36-briefing-controls/functional-design/rules.md`다.
  - 샘플 모드에서 고정 샘플이 없는 범위는 `off` + `sample: true`다(BR368.3). 위 "꺼짐(`off`)은 실제 모드에만 있다"는 이 경우를 빼고 그대로다.
  - GET은 `blocked`를 돌려주지 않는다. `blocked`는 미리보기·POST의 답이다(BR365.3).
  - `usage`에 선택 필드 `nextAt`(상한에 닿았을 때 다음에 될 시각)을 더한다(BR366.2).
  - token-limit `outcome`에 선택 필드 `estimatedInputTokens`·`maxInputTokens`를 더한다(BR365.2).
  - 샘플 브리핑은 `model: "sample"`, 토큰·비용 0이다(BR368.2).
- 변경(2026-11-20, U45 기능 설계 Q3 A, NFR 설계 SD-3): `briefing`에 선택 필드 `diff`를 더한다. 모양은 `{ previousGeneratedAt, newItems: number[], goneItems: BriefingSentence[], pseudonymsKept?: true }`다. 같은 (범위, 언어)의 직전 캐시 항목이 있을 때 서버가 응답 때 계산하고 저장하지 않는다. 직전이 없거나, 보이는 브리핑이 모두 버림이거나, 샘플 모드이면 필드가 없다. 직전의 요약·판정·특이점·다음 결정은 싣지 않는다. 필수 필드 목록과 캐시 항목 형식은 그대로다. 근거는 `construction/u45-briefing-export-diff/functional-design/rules.md`(BR453) 및 `nfr-design/security-design.md` SD-3이다.

## C51 — 보내기 직전 미리보기 (U36)

```yaml
# OpenAPI 발췌 — GET /api/v1/briefings/preview?spaceKey=|intentKey=&lang=
paths:
  /briefings/preview:
    get:
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: object
                    required: [packHash, pack, factCounts, pseudonymCount, estimatedInputTokens, model, usage]
                    properties:
                      packHash: { type: string }            # POST에 그대로 실음(C52)
                      pack: { $ref: "#/components/schemas/FactPack" }   # C55 — 보내는 그대로(가명 상태, AC4.2.1)
                      factCounts:
                        type: array
                        items:
                          type: object
                          required: [kind, count]
                          properties:
                            kind: { type: string }          # C55 Fact.kind
                            count: { type: integer }
                      pseudonymCount: { type: integer }     # "사람 1~사람 N"
                      estimatedInputTokens: { type: integer }
                      model: { type: string }
                      usage: { $ref: "#/components/schemas/BriefingState/properties/usage" }
                      blocked:                              # 보내기 전 막힘이면(모달 대신 카드 안내 — 3.7 표)
                        type: object
                        properties:
                          code: { type: string, enum: [token-limit, count-limit, consent-required, disabled] }
```

- 샘플 모드에서는 쓰지 않는다(미리보기 없이 고정 샘플 — Q7 A). 샘플 모드에서 부르면 `blocked`가 아니라 400 `INVALID_INPUT`(details.fields[].field = mode)이다.
- 이 응답에는 실명이 없다. 가명표는 서버 메모리에만 있다(ADR-006).
- 변경(2026-11-17, U36 기능 설계): 근거는 `construction/u36-briefing-controls/functional-design/rules.md`다.
  - 검사 순서는 꺼짐 → 도는 작업 → 묶음 → 동의 → 횟수 → 입력 토큰이다(BR364.1). 막혀도 `packHash`·`usage`·숫자를 싣는다.
  - 같은 (범위, 언어)의 작업이 도는 중이면 선택 필드 `running: true`를 싣는다. 화면은 모달을 열지 않는다.
  - 캐시는 보지 않는다.
  - `estimatedInputTokens`는 요청 전체(지시문 + 데이터 + 출력 모양)로 잰다(BR367.1).
  - `pack`은 같은 `packHash`로 보낼 때 요청 데이터 영역의 pack과 같은 값이다(BR364.2).
  - 시험 흉내(`ATLAS_E2E_FAKE_BRIEFING=1` + 샘플 데이터)에서는 실제 모드처럼 답한다(BR368.8, Q4 A).

## C52 — 생성 요청 (U33, U36이 검사를 더함)

```yaml
# OpenAPI 발췌 — POST /api/v1/briefings  (Origin 검사 — 기존 http-boundary)
paths:
  /briefings:
    post:
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required: [lang, packHash]
              properties:
                spaceKey: { type: string }
                intentKey: { type: string }
                lang: { type: string, enum: [ko, en] }
                packHash: { type: string }      # 미리보기(C51) 또는 조회(C50)에서 받은 해시
                regenerate: { type: boolean }   # 다시 만들기(Q6 A — 지금 묶음의 쓸 수 있는 브리핑이 있으면 409)
      responses:
        "202": { description: "작업 시작 또는 같은 키 작업에 합류 — 본문은 C50 BriefingState(state: generating)" }
        "200": { description: "캐시 적중(state: done), 샘플 모드(state: done, sample: true), 보내기 전 막힘(state: blocked + outcome) — 본문은 C50 BriefingState" }
        "400": { description: "INVALID_INPUT — 모르는 필드, lang 없음, spaceKey와 intentKey를 함께 보냄" }
        "404": { description: "NOT_FOUND — 모르는 범위 키" }
        "409": { description: "CONFLICT — details.reason: pack-changed(지금 묶음 해시와 다름 → 화면은 다시 미리보기) | regenerate-not-needed(같은 묶음의 쓸 수 있는 브리핑이 있음); READ_IN_PROGRESS — 일관성 실패(기존)" }
        "403": { description: "FORBIDDEN_ORIGIN — 다른 Origin(기존 http-boundary, AC4.6.1)" }
```

- 검사 순서(interaction-spec 1.5): 샘플 모드 → 꺼짐 → 해시 일치 → 캐시 적중 → 동의 유효 → 횟수 상한 → 입력 토큰 상한 → 보내기. 보낸 호출만 횟수에 센다(FR4.5).
- 응답 본문은 202·200 모두 C50과 같은 모양이라, 화면은 같은 그리기 코드를 쓴다.
- U33 단계에서는 실제 클라이언트가 없고 가짜만 있다. 서빙된 앱에서 e2e가 가짜를 쓰는 시험 전용 설정은 FD가 정하고, 기본 실행과 실제 모드에서는 켜지지 않는다(단위 검토 R-03).
- 변경(2026-11-17, U36 기능 설계 Q4 A): 근거는 `construction/u36-briefing-controls/functional-design/rules.md`다.
  - 서버 검사는 14단계다(BR365.1). 순서는 샘플 → 꺼짐 → 합류 → 묶음 → 해시 → 다시 만들기 → 캐시 → 동의 → 횟수 → 입력 토큰 → (같은 동기 구간에서) 장부 미리 적기·작업 칸 등록·202 → 장부 쓰기 → 켜짐·동의 다시 확인 → 포트다.
  - 서명 전에 끝난 `credentials`는 나가지 않은 호출이라 장부에서 지운다. 나간 호출(서버 인증 거절 포함)은 센다(BR366.3).
  - 위 1.5의 "미리보기 모달"은 화면의 일이라 서버 순서에 없다.
  - 장부를 쓰지 못하면 보내지 않고 `failed` + `service-error`다(BR366.4).
  - 시험 전용 플래그는 샘플 데이터 모드에서만 듣는다. 들으면 브리핑 통제(켜기·동의·미리보기·장부·상한)가 실제 모드처럼 돌고, 포트는 가짜다(BR368.8). 실제 모드에서는 무시한다(BR368.9).

## C53 — 브리핑 설정과 동의 (U35, U36이 켜짐·동의를 더함)

```yaml
# OpenAPI 발췌 — /api/v1/briefings/settings
paths:
  /briefings/settings:
    get:
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: object
                    required: [sampleMode]
                    properties:
                      sampleMode: { type: boolean }      # true면 아래 필드 없음(샘플 모드에는 설정이 없다 — Q7 A)
                      enabled: { type: boolean }         # U36 — 기본 false(AC4.1.1)
                      profileName: { type: string }      # 키 값 아님(AC4.3.1)
                      region: { type: string }
                      modelId: { type: string }          # 기본 global.anthropic.claude-opus-5-5
                      periodLimit: { type: integer }     # U36 — 기본값은 NFR Design
                      periodDays: { type: integer }
                      consent:                           # U36
                        type: object
                        required: [state]
                        properties:
                          state: { type: string, enum: [none, valid, needs-renewal] }   # needs-renewal 조건은 FD
                          consentedAt: { type: string }
                          profileName: { type: string }
                          region: { type: string }
                          modelId: { type: string }
                      recipient:                         # 동의 모달의 "받는 곳"(AC4.1.2·4.1.4)
                        type: object
                        properties:
                          profileName: { type: string }
                          region: { type: string }
                          crossRegion: { type: boolean } # global. 추론 프로필이면 true(다른 리전에서 처리될 수 있음)
                          accountId: { type: string }    # 확인할 수 있을 때만 — 아래 Open questions
    put:
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                enabled: { type: boolean }
                profileName: { type: string }
                region: { type: string }
                modelId: { type: string }
                periodLimit: { type: integer, minimum: 1 }
                consentAccepted: { type: boolean }   # 동의 모달의 [동의하고 켜기] — 지금 받는 곳(프로필·리전·모델)에 묶여 기록됨
      responses:
        "200": { description: "저장된 값(GET과 같은 모양)" }
        "400": { description: "INVALID_INPUT — details.fields[]: {field, reason: secret-like | unknown-region | invalid-model | not-positive | invalid}" }
        "409": { description: "CONFLICT — details.reason: consent-required(실제 모드에서 동의 없이 enabled: true) | sample-mode(샘플 모드에서 저장)" }
```

- 저장은 섹션 `briefing`(실제 모드만)에 app-settings 원자적 쓰기로 한다(ADR-004). 키처럼 보이는 값은 secret-guard 방향으로 거절한다(AC4.3.2).
- 동의는 `consentAccepted: true`와 `enabled: true`를 한 요청에 보낼 때 그때의 받는 곳으로 기록된다. 받는 곳(프로필·리전·모델)이 바뀌면 `needs-renewal`이 되는 것을 출발점으로 하고, 확정은 FD다.
- 변경(2026-11-17, U36 기능 설계 Q1 A·Q2 A): 근거는 `construction/u36-briefing-controls/functional-design/rules.md`다.
  - `needs-renewal`은 프로필 이름·리전·모델·사실 묶음 판 가운데 하나가 동의 때와 다를 때다(BR362.2). `consent.changed`(무엇이 달라졌는지)를 선택 필드로 더한다.
  - 같은 받는 곳으로 껐다 켜면 다시 묻지 않는다. 끄면 동의 기록은 남는다(BR361.3).
  - 켜짐이 저장될 PUT은 동의가 valid여야 한다. 아니면 409 `consent-required`이고 저장하지 않는다(BR361.2·362.3). 켜진 채 받는 곳을 바꾸는 PUT도 같다.
  - `consentAccepted: true`는 PUT 뒤 enabled가 true일 때만 받는다. 아니면 400 `INVALID_INPUT`(field `consentAccepted`, reason `invalid`)이다.
  - `recipient.accountId`는 싣지 않는다. 앱은 계정 번호를 확인하지 않는다(Q2 A, BR363.2). 아래 열린 질문 C53의 계정 줄은 이것으로 닫는다.
  - `recipient`에 `modelId`와 `routing`(single | geography | global)을 더한다(BR363.1).
  - 위 "저장은 섹션 `briefing`에"는 이렇게 바뀐다.
    - 켜짐·`periodLimit`·동의는 새 섹션 `briefing-controls`(판 1)에 둔다.
    - `briefing.json`은 판 1 그대로다. 옛 코드로 되돌려도 그대로 읽힌다(BR361.1).
    - 두 섹션을 함께 쓰는 PUT은 `briefing`을 먼저 쓴다(BR362.3).
  - PUT 본문은 닫혀 있다. 받는 필드는 profileName·region·modelId·enabled·periodLimit·`consentAccepted`·`consentFor { profileName, region, modelId, packSchemaVersion }`다. 그 밖은 400이다.
  - `consentFor`가 PUT 뒤의 서버 값과 다르면 409 `consent-stale`이다. 이 이유를 conflict 목록에 더한다(BR362.1).
  - 켜짐을 저장할 때 프로필 이름이 비면 400 `empty`다. 이 이유를 reason 목록에 더한다(BR361.2).
  - 동의 판정은 '켜짐을 false에서 true로' 또는 '켜진 채 받는 곳을 바꾸는' PUT에만 걸린다. needs-renewal 중에도 상한만 바꾸는 PUT과 끄는 PUT은 저장된다.
  - 동의 기록에는 `packSchemaVersion`·`factKinds`가 함께 남는다(BR362.1).

## C54 — BedrockGateway 포트 (U33 포트·가짜, U35 실제 구현)

```yaml
# shared-schema — 서버 안쪽 인터페이스(src/server/u11-briefing/ 안, 화면은 모름)
BriefingModelPort:
  generate:
    input:
      modelId: string
      region: string
      profileName: string
      instructions: string        # 고정 지시문(판 번호 promptVersion과 함께 BriefingService가 소유)
      pack: FactPack              # C55 — 데이터 영역으로만 싣는다(지시문 영역에 섞지 않음, AC2.2.4)
      outputSchema: object        # C56 JSON 스키마(구조화 출력)
      lang: ko | en
      effort: string              # 명시해서 보냄(NFR10) — 값은 NFR Design
      maxInputTokens: integer
      maxOutputTokens: integer
      timeoutMs: integer
    output:
      oneOf:
        - ok: true
          output: unknown         # 구조화 출력 원본 — 검증은 BriefingVerifier(C56)
          usage: { inputTokens: integer, outputTokens: integer }
          stopReason: string
        - ok: false
          code: refusal | timeout | credentials | invalid-output | service-error   # C50 outcome.code 앞의 다섯
          errorName: string       # 오류 이름만 — 메시지 원문은 넘기지 않는다(FR4.6)
          usage: { inputTokens: integer, outputTokens: integer }   # 알 수 있을 때만
  describeRecipient:              # 동의 모달의 받는 곳
    input: { profileName: string, region: string, modelId: string }
    output: { crossRegion: boolean, accountId?: string }
```

- 실제 구현 파일 하나만 Bedrock 클라이언트 패키지를 가져온다(ESLint, ADR-003). 시험·e2e는 가짜 구현이다(NFR9).
- `stop_reason: "refusal"`은 `code: refusal`이다(FR3.8). 스로틀링·네트워크·접근 권한·5xx는 `service-error`다(스토리 검토 R-02, 이름은 FD).
- **변경(2026-11-15, U33 NFR Design 검토 Major 2)**: `generate` 입력에 `signal`(AbortSignal) 하나를 더한다. BriefingService가 감시 시간(`timeoutMs` + 5초)에 호출을 끊으려고 쓴다. 나머지 입력·출력은 위 모양 그대로다. `modelId`·`region`·`profileName`·`effort`·토큰 상한·`timeoutMs`는 main.ts가 서비스에 넘기는 모델 설정에서 오고, 캐시 키의 `modelId`는 호출 전에 그 설정에서 정한다. 근거는 `construction/u33-briefing-thread/nfr-design/security-design.md` SC-3이다.

## C55 — 사실 묶음 (U33, U34·U43·U44가 더함)

```yaml
# shared-schema — FactPack (Bedrock에 보내는 것 = 미리보기가 보이는 것)
FactPack:
  schemaVersion: integer
  scope: { kind: org | space | intent, label: string }   # label은 허용 목록 문자열(정리·길이 상한 — U34)
  asOf: string                  # 기준 시각(ISO) — 오래됨이면 마지막 정상 읽기 시각
  stale: boolean                # U34 — 범위에 오래된 출처가 있음(FR2.4)
  staleAsOf: string             # stale일 때
  facts:
    - id: string                # "f-<n>" — 정렬 규칙으로 결정적
      kind: intent-status | stage-progress | elapsed | wait | cost | decisions | governance | trace | value | anomaly
      subject:
        kind: org | space | intent | stage | person
        label: string           # 허용 목록 문자열 또는 가명("사람 N") — 실명 없음(U34)
      value: number | string | boolean   # string은 열거 값만(자유 글 금지)
      unit: hours | days | cents | count | pct | pp | ratio | multiplier | enum | none
      source: string            # 기존 서버 값의 이름(예: u4.timeline.wait, u5.ledger.intentCost)
      termId: string            # U43 — 용어집 id(C62), 걸릴 때만
      stale: boolean            # 그 사실이 오래된 출처에서 왔을 때만 true
# 해시: 정렬·직렬화 규칙을 고정한 JSON의 SHA-256(FR2.5). 같은 내용이면 같은 해시.
# 문자열 필드 허용 목록(FR2.2): scope.label, subject.label, value(열거 값만). 허용 목록 밖 문자열 필드는 0건(시험).
```

- 기록 원문(질문·답변·문서 본문, 결정 내용 글, deferred-backlog 메모 칸)은 어느 필드에도 없다(project.md Forbidden). 정확한 허용 목록·길이 상한·문자 규칙은 FD다.
- 조직 범위(U44)는 스페이스 묶음의 축약 모음이다(모양은 이 스키마 그대로, 사실 수를 줄인다 — FD).

## C56 — 모델 출력 (U33)

```yaml
# shared-schema — BriefingOutput (구조화 출력 JSON 스키마로 모델에 넘김)
BriefingOutput:
  summary: { text: string, factIds: [string] }          # 한 줄 요약
  verdict: string                                       # 상태 판정 — 열거 값은 FD
  items:                                                # 주요 안건 3~5
    - { text: string, factIds: [string] }
  anomalyNotes:
    - { text: string, factIds: [string] }
  nextDecisions:
    - { text: string, factIds: [string] }
# 길이 상한(문장 글자 수, 배열 개수)은 FD.
# 검증(BriefingVerifier, FR3.3): factIds가 비었거나, 묶음에 없는 id가 있거나, 문장 속 숫자가 근거 사실의 값과 다르면 그 문장을 버린다.
# 모양이 이 스키마가 아니면 전체를 invalid-output으로 본다(AC3.6.3).
```

- **변경(2026-11-15, U33 기능 설계 Q1 A)**: FD가 정한 값은 이렇다. `verdict`는 `on-track | watch | at-risk | unclear`다. 문장은 `text` 1~200자, `factIds` 1~6개(서로 다른 `f-<n>`)다. 배열은 `items` 3~5, `anomalyNotes` 0~5, `nextDecisions` 0~3이다. 모르는 필드가 있어도 invalid-output이다. 숫자 맞추기 규칙은 `construction/u33-briefing-thread/functional-design/functional-spec.md` 4.6절이다.

## C57 — 오래됨과 읽기 문제 (U31)

```yaml
# shared-schema — 기존 Meta(common.ts)에 선택 필드 하나, 스냅샷 안쪽 필드 하나, 읽기 문제 이유 하나
Meta:
  staleSources?:                # 선택 — 마지막 정상 데이터로 남은 출처(FR7.1)
    - sourceId: string
      lastGoodAt: string        # ISO
SnapshotSourceFreshness:        # 서버 안쪽(SourceFreshness 엔티티)
  sourceId: string
  stale: boolean
  lastGoodAt: string
ReadIssueReason:                # 기존 열거에 값 하나 더함
  added: [over-cap]             # 감사 파일 바이트 상한에 걸림(FR7.3). 크기 상한 초과(FR7.4)는 기존 too-large를 쓴다
```

- 기존 `meta.partial`·`failedSources`는 그대로다. 오래된 출처는 `failedSources`에도 있고(이번 읽기는 실패), 그 데이터는 `staleSources`의 시각 기준으로 남아 있다.
- 화면의 오래됨 배지는 `meta.staleSources`와 C48·C50의 `stale` 필드로 그린다.
- **변경(2026-11-14, U31 기능 설계 Q1~Q10)**: 요구 변경(FR7.2~FR7.4 바뀜, FR7.6 새)에 따라 이 계약은 아래처럼 더해지고 바뀐다. 모두 선택 필드·새 열거 값·새 경로라 기존 응답 모양은 그대로다. 근거는 `construction/u31-read-robustness/functional-design/functional-spec.md` 2절·4.0절이다.
  - `staleSources[]`에 `cause: failed | reading | cached`를 더한다. 오래된 출처가 없으면 필드가 없다.
  - `ReadIssueReason`의 `over-cap`은 쓰지 않는다(감사 파일은 조각으로 끝까지 읽음). 64 MiB를 넘는 파일은 기존 `too-large`다.
  - "오래된 출처는 `failedSources`에도 있다"는 cause failed일 때만 맞다. 읽는 중·캐시 출처는 `failedSources`에 없다. `meta.partial`은 스냅샷이 계산하며, failedSources가 있거나 읽는 중 출처가 있으면 true다.
  - `SourceStatus`에 `reading`을 더한다. `ReadStatus.progress?`(출처별 진행), `Source.largeFiles?`(뺀 큰 파일)를 더한다.
  - 새 경로: `POST /api/v1/sources/:sourceId/large-files` `{ relPath }`(202·400), `POST /api/v1/read-cache/clear`(202·409). Origin·Host 검사는 지금 쓰기 경로와 같다.

## C58 — 공통 헬퍼 시그니처 (U30)

```yaml
# shared-schema — 서버(snapshot 쪽)와 화면(app-shell 쪽) 헬퍼
withStableSnapshot:
  signature: "withStableSnapshot<I, T>(store: SnapshotStore, gather: () => Promise<I & { snapshotId: string }[]>, compute: (snapshot: Snapshot, inputs: I) => T, options?: { maxAttempts?: number }) => Promise<T>"
  rule: "모은 입력의 snapshotId가 모두 지금 스냅샷과 같을 때만 compute(동기, await 없음). 아니면 다시. maxAttempts(기본 5) 뒤 409 READ_IN_PROGRESS — 지금 각 문의 루프와 같은 결과"
useResource:
  signature: "useResource<T>(key: string | null, load: (signal: AbortSignal) => Promise<T>, options?: { onError?: 'inline' | 'notify' }) => { state: 'idle' | 'loading' | 'ready' | 'error'; data?: T; error?: unknown; reload(): void }"
  rule: "요청 키는 key + '#' + dataVersion(셸 문맥). key가 null이면 요청하지 않음. 키가 바뀌면 이전 요청을 취소하고 늦게 온 이전 답은 버림. 404·400·셸 알림 분리는 지금 훅들과 같게"
```

- 정확한 타입 이름과 인자 순서는 U30 FD가 확정한다. 옮긴 곳의 응답 모양과 시험 단언 수는 바뀌지 않는다(FR8.3).

## C59 — 새 자리 (web-u3·web-u4, C42 확장)

```yaml
# shared-schema — 자리 id와 문맥(SLOT_OWNERS에 손으로 더함)
slots:
  - id: space-detail.briefing        # 팀 상세 머리 아래, 인텐트 표 위 — 문맥 { spaceKey } — 등록 U32
  - id: intent-summary.briefing      # 요약 탭 맨 위 — 문맥 { intentKey } — 등록 U32
  - id: dashboard.lead-anomalies     # 리드 문장 아래 조직 특이점 개수 — 문맥 {} — 등록 U32
  - id: dashboard.org-briefing       # 리드 문장 영역의 조직 브리핑 한 줄 — 문맥 {} — 등록 U44 (Could)
  - id: dashboard.team-status        # 대시보드 맨 아래 팀 상황 줄 — 문맥 {} — 등록 U43
  - id: intent.detail.leverage       # 인텐트 상세 요약 탭 KPI 줄의 지렛대 칸 — 문맥 { intentKey } — 자리 주인 web-u4 — 등록 U10 (2026-11-16 U40)
  - id: reports.org-briefing         # 보고 화면 요약 탭 보고 영역 맨 아래 조직 브리핑 절 — 문맥 { timeZone } + SlotProps.onSection — 자리 주인 web-u8 — 등록 U45 (Could, 2026-11-20)
rule: "채우는 단위가 없으면 그리지 않는다(기존 자리 규칙). 자리 주인은 등록 단위를 가져오지 않는다(ADR-007)"
```

- 대시보드 순서(FR9.2)에서 U39는 자리 순서만 맞추고, 자리의 내용은 등록 단위의 책임이다(단위 검토 R-04).
- 변경(2026-11-16, U40 NFR 설계 Q1 A): 자리 하나를 더한다. `intent.detail.leverage`는 인텐트 상세 요약 탭 KPI 줄의 지렛대 칸이고, 문맥은 `{ intentKey }`, 등록은 U10이다. 기존 `intent-summary.extra-line`(C42)은 뜻("숫자 아래 줄")이 그대로이고, 이제 규모 글자만 그린다. 근거는 `construction/u40-screens-intent-detail/nfr-design/performance-design.md` 4절이다.
- 변경(2026-11-20, U45 기능 설계 Q1 A, NFR 설계 ADR-U45-1): 자리 하나를 더한다. `reports.org-briefing`은 보고 화면 요약 탭 보고 영역 맨 아래의 조직 브리핑 절이고, 자리 주인은 web-u8, 등록은 u11(U45)이다. 문맥은 글자 값 `{ timeZone }`이다. 앱 셸 `SlotProps`에 선택 필드 `onSection?: (section: ReportExportSection | null) => void`를 더해, 자리가 Markdown 내보내기용 구조(`src/shared/contracts/reports.ts` `ReportExportSection`)를 web-u8로 올린다. 다른 자리는 이 필드를 받지 않는다. web-u8은 web-u3 `NumberSlot`의 선택 prop `onSection`으로 그린다(코드 생성 편차 2). 근거는 `construction/u45-briefing-export-diff/nfr-design/security-design.md` ADR-U45-1이다.

## C60 — 결정 필요 행 (record-reader → 스냅샷, U32)

```yaml
# shared-schema — 스페이스 기록의 선택 필드
SpaceRecord:
  decisionRows?:                     # knowledge/aidlc-shared/deferred-backlog.md에서
    - rowKey: string                 # sourceId:경로#줄
      title: string                  # 항목 칸의 글자(강조 표시 제거, 정리·길이 상한 — FD)
      location: string               # 출처 안 상대 경로#줄
rule: "stat 후 크기 상한(FR7.4 방식, 값은 FD) — 넘으면 too-large 읽기 문제, 그 파일만 건너뜀. 표의 항목 칸이 강조 표시를 지운 뒤 '결정 필요'로 시작하는 행만. 메모 칸은 읽지 않는다"
```

## C61 — 공용 부품 속성 (visual-kit, C43 확장)

```yaml
# shared-schema — 새·바뀐 부품의 속성(화면 단위가 쓰는 것)
TableViewToggle: { showTable: boolean, onToggle: "() => void", controls: string }   # U38 — mockups Q4 A
Badge:
  weight: filled | tinted         # U38 — 채움은 사람이 행동해야 하는 것만(SG-22)
  meaning: string                 # 기존 의미 색 이름(semanticColor)
GlossaryPopover: { termId: string }   # U43 — 지연 청크에서만(도메인 설계 검토 R-01)
HeroMetricCard:                   # U38 — 속성은 그대로, 그리는 순서·스파크라인 규칙만 바뀜(SG-17~19)
DeltaChip:                        # U38 — 속성은 그대로(C43), "크게 늘어남" 규칙만 더함(SG-21)
```

## C62 — 용어집 (U43)

```yaml
# shared-schema — src/shared/glossary/ (값만, 시계·파일·네트워크 없음)
GlossaryTerm:
  termId: string                  # 예: human-turn, leverage, automation-rate (목록은 FD)
  ko: string                      # 한 줄 풀이
  en: string
rule: "화면은 지연 청크에서만 가져온다. 진입 금지 문자열에 용어집 표를 더할지는 U43 FD가 정한다"
```

## C63 — 단위 문 (각 문 소유 단위, C44 확장)

| 읽는 쪽 | 문 | 쓰는 값 | 비고 |
|---|---|---|---|
| AnomalyDetector | U3 `DirectoryQuery`(C11) | 계층, 인텐트 목록·진행, 사람 해석(`personBasis`) | 기존 |
| AnomalyDetector | U4 `DecisionIndex.view()` | 인텐트 타임라인(단계 실행·대기 구간·경과), 결정 이벤트(`letter`, `personId`·`personBasis`, `verdict`, 지적 처리) | 기존. 승인 대기 단계는 스냅샷의 `stageChecklist` 표시 `?`(record-reader state) |
| AnomalyDetector | U5 문 | 인텐트별 기간 비용(센트) | 기존 |
| AnomalyDetector | U9 `TraceIndex` 목록 | 인텐트별 추적 상태·끊김 수 | 기존 |
| BriefingService | 위 넷 + U6 거버넌스 문, U10 `ValueInsights.insights(scope)`(C40) | 사실 묶음 재료(FR2.1) | 기존 |

- 모든 문은 `withStableSnapshot()`으로 같은 스냅샷임을 확인한 뒤 동기로 계산한다(C58).
- 필요한 값이 문에 없으면 그 문 소유 단위의 더하기만 하는 함수로 연다(기존 응답 모양 불변). 어느 값이 문에 이미 있는지는 U32·U33의 FD가 문 파일을 대조해 확정한다(도메인 설계 검토 메모).

## 계약 소유 규칙

- 각 계약은 표의 Owner 단위가 소유한다. 다른 단위가 필드를 더할 때(C50·C52·C53·C55)는 그 단위의 FD가 더하는 필드를 적고, 소유 단위의 모양을 깨지 않는다.
- 바뀌는 것은 더하기만이다: 새 경로, 새 선택 필드, 새 열거 값. 소비자는 모르는 필드를 무시하고, 화면은 모르는 열거 값(심각도·상태 판정·결과 코드)을 중립 표시로 그린다.
- 깨지는 변경(필드 이름 바꾸기·빼기, 필수로 바꾸기)은 이 인텐트에서 하지 않는다. 필요하면 그 단위의 FD에서 요청자와 정한다.
- 시험: 새 계약 파일마다 `*_REQUIRED_FIELDS` 상수와 계약 시험을 둔다(기존 선례). 기존 `*_REQUIRED_FIELDS`는 바꾸지 않는다(NFR5).
- 바깥으로 나가는 모양은 C55(사실 묶음)·C56(출력 스키마)뿐이다. 이 둘을 바꾸면 BriefingRecord 캐시 키의 지시문 판(promptVersion) 또는 `schemaVersion`을 올려 낡은 캐시가 섞이지 않게 한다.

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C48 | 심각도 열거 값과 순서, 여덟 종류의 임계값, 겹치는 종류를 합치는 규칙 | U32 |
| C49 | "막힘"의 정의 | U43 |
| C50 | 상태 판정(verdict) 값, 결과 코드 이름 확정, `failed` 결과를 메모리에 두는 시간, 모두 버려졌을 때 다시 만들기 예외 | U33·U35·U36 |
| C50 | 지금 묶음의 해시를 요청마다 만드는 비용이 캐시 적중 300ms 안에 드는지(필요하면 snapshotId 슬롯) | U33 (NFR Design) |
| C52 | e2e가 서빙된 앱에서 가짜 클라이언트를 쓰는 시험 전용 설정(기본 실행·실제 모드에서는 꺼짐) | U33 |
| C53 | 동의를 다시 묻는 조건. **받는 곳의 계정 번호**: 계정 번호를 확인하려면 보통 STS 호출이 필요한데, 새 실행 의존은 Bedrock 클라이언트 하나뿐이다(NFR7). 확인할 수 없으면 계정 대신 프로필 이름을 보이고, 동의는 그 프로필에 묶는다. 계정 번호를 확인하지 못한 채 동의를 받는지는 정밀 목업 검토 R-01과 함께 FD가 닫는다 | U35·U36 |
| C55 | 문자열 허용 목록, 길이 상한, 문자 규칙, 사실 정렬 규칙, 조직 축약 모양 | U33·U34·U44 |
| C56 | 문장 글자 수·배열 개수 상한, 숫자 추출 규칙 | U33 |
| C58 | 헬퍼의 정확한 타입 이름·인자 순서 | U30 |
| C60 | 파일 크기 상한, 행 제목 정리 규칙 | U32 |
| C62 | 대상 용어 목록, 진입 금지 문자열에 용어집 표를 더할지 | U43 |
| C63 | 특이점·사실 묶음에 필요한 값이 문에 모두 있는지(없으면 더하기만 하는 문 함수) | U32·U33 |

## Assumptions & Open Questions

- [assumption] 결과 코드를 정상 응답 안에 둔다(질문 파일 가정 1). HTTP 오류는 요청이 잘못됐을 때만이고, 기존 `ErrorCode`만 쓴다(`CONFLICT`의 `details.reason`으로 구분).
- [assumption] 특이점 API(C48)는 화면 전용이라 사람 이름을 기존 사람 화면처럼 보인다. 바깥으로 나가는 것은 C55뿐이고, 거기에는 가명만 있다.
- [assumption] 미리보기(C51)는 부작용이 없어 GET이다. 같은 출처 정책과 기존 Host 검사로 다른 페이지가 응답을 읽을 수 없다. 생성(C52)만 POST라 Origin 검사가 걸린다(Q2 A).
- [assumption] 1초 간격 조회(Q1 A)는 카드가 `generating`일 때만 돌고, 화면을 떠나면 멈춘다. 셸의 `/status` 폴링과 따로다.
