# 계약 요약 — 가치 파생 지표와 화면 다듬기

> 입력: `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(통합 지점 표), `inception/domain-design/components.md`(Baseline 엔티티·캐시 키), `inception/requirements-analysis/requirements.md`(NFR2·NFR7), 이 단계의 `contract-design-questions.md`(Q1 A: 종합 1+기준선 1, Q2 A: goodDirection 서버 포함).
>
> 외부(시스템 밖) 소비자는 없다 — 전부 `127.0.0.1` 같은 출처 브라우저와 앱 내부 경계다. 공통 규칙: 응답은 기존 `{ data, meta }` 봉투, 오류는 C1 모양, 읽기는 GET + `Cache-Control: no-store`(U8 선례), 쓰기는 `apiSend`, api-client 10초 한도, **호환은 NFR7**(필드 추가·열거 값 추가·새 경로만; 기존 `*_REQUIRED_FIELDS` 불변). 계약 번호는 기존 C39 다음인 C40부터.
>
> 수식은 계약이 아니다: 이 문서는 필드 이름·단위·성립 플래그만 고정하고, 지렛대·절감·보증 ②③의 계산식은 Functional Design이 확정한다(값이 바뀌어도 모양은 불변).

## 계약 표

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C40 | U23 (u23-value-server) | U24·U25 화면 | sync REST GET `/api/v1/value/insights` | U23 |
| C41 | U23 (u23-value-server) | U24 화면(설정 칸) | sync REST GET·PUT `/api/v1/value/baseline` | U23 |
| C42 | web-u3·web-u4 (자리 주인) | U24 (등록자) | shared schema — 앱 틀 등록(C13/C26 확장) | web-u3·web-u4 |
| C43 | U22 (visual-kit) | U24·U25·U28 | shared schema — DeltaChip·EmptyState props | U22 |
| C44 | server-u3·u4·u5·u8·u9 (문) | U23 | shared schema — 단위 문 함수 시그니처 | 각 문 소유 단위 |
| C45 | record-reader → 스냅샷 | U23 (— U29 채택 시) | shared schema — 스냅샷 선택 필드 | record-reader |
| C46 | server-u9 | 추적 화면 네 경로 | shared schema — `traceState` 값 확장 | U26(server-u9) |
| C47 | server-u8 (보고 기간 응답) | U25 화면 | shared schema — `PeriodDelta.goodDirection?` 선택 필드 | server-u8 (작업은 U25) |
| C19 확장 | server-u8 (히어로 응답) | U25 화면(web-u8 히어로) | shared schema — `HeroMetric.delta?` 선택 필드(모양은 C40 `Delta`) | server-u8 (작업은 U25 — U25 FD Q1 A) |

(비계약 통합 지점: `visual-kit colors.ts`를 u22·u28이 공유하는 것은 파일 충돌 관리 문제이고, "새 색은 `--atlas-g-*`만" 규칙은 구현 제약이다 — 어느 쪽도 단위 간 데이터 경계가 아니라 계약 번호를 갖지 않는다. 검토 R-07.)

## C40 — 파생 지표 종합 조회 (Q1 A)

범위 질의: 없으면 조직 전체(최근 8주 — 기존 히어로 기간), `?intentKey=`면 그 인텐트. 네 묶음을 한 응답에 담는다. 모든 신설 필드는 새 계약 파일(`src/shared/contracts/value-insights.ts`)에 — 기존 계약 파일 불변.

```yaml
# OpenAPI 발췌 — GET /api/v1/value/insights
paths:
  /value/insights:
    get:
      parameters:
        - name: intentKey        # 없으면 조직 전체 범위
          in: query
          required: false
          schema: { type: string }
      responses:
        "200":
          content:
            application/json:
              schema:
                type: object
                required: [data, meta]
                properties:
                  meta: { $ref: "#/components/schemas/ExistingMeta" }   # dataMode, snapshotId, readAt, partial
                  data:
                    type: object
                    required: [leverage, scale, lead, assurance, savings]
                    properties:
                      leverage:            # FR1 — 수식은 FD, 모양만 고정
                        type: object
                        required: [available]
                        properties:
                          available: { type: boolean }    # false면 아래 값 없음(시간 0 등 — AC1.1.2)
                          humanHours: { type: number }    # 시간 단위 h
                          totalHours: { type: number }
                          multiplier: { type: number }    # 예: 3.6
                          delta: { $ref: "#/components/schemas/Delta" }   # 히어로 칩용 — 비교 기간 정의는 FD
                      scale:               # FR1.2 — 전부 기존 서버 값의 재조합
                        type: object
                        properties:
                          completedIntents: { type: integer }
                          completedUnits: { type: integer }
                          topFr: { $ref: "#/components/schemas/Ratio" }     # {met, total}
                          subFr: { $ref: "#/components/schemas/Ratio" }
                          nfrMet: { type: integer }
                          testMetrics:                     # U29 채택 시에만 존재 — C45와 동일 규칙: 둘 다 뽑혔을 때만 함께 존재, 부분 파싱 없음(검토 R-08)
                            type: object
                            required: [tests, coveragePct]
                            properties:
                              tests: { type: integer }
                              coveragePct: { type: number }
                      lead:                # FR3 — 조각마다 성립 플래그(과장 방지 AC3.2.x)
                        type: object
                        required: [fragments]
                        properties:
                          fragments:
                            type: array
                            items:
                              type: object
                              required: [key, available]
                              properties:
                                key: { type: string, enum: [people, completed, involvement, cost, decisions] }
                                available: { type: boolean }   # false면 화면이 그 조각 생략
                                raw: { type: number }          # 원 값만 — 문장 조립(ko·en 템플릿)과 표시 형식(센트 생략·일 병기)은 화면(U24)이 C43 형식 함수로 (검토 R-05 — 형식 책임은 화면 한 곳)
                                note: { type: string, enum: [full-trace, partial-trace, cost-caveat] }  # 추적률<100%·비용 단서 분기
                      assurance:           # FR4 — 4값, 분모 빈 항목은 available=false(AC4.1.3)
                        type: object
                        required: [items]
                        properties:
                          items:
                            type: array
                            items:
                              type: object
                              required: [key, available]
                              properties:
                                key: { type: string, enum: [decision-trace, named-approver, finding-disposition, chain-link] }
                                available: { type: boolean }
                                pct: { type: number }
                                numerator: { type: integer }
                                denominator: { type: integer }
                      savings:             # FR2 — 기준선 없으면 state=unset(AC2.2.2)
                        type: object
                        required: [state]
                        properties:
                          state: { type: string, enum: [unset, estimated, currency-mismatch, non-positive] }
                          amountCents: { type: integer }       # estimated일 때
                          currency: { type: string }
                          basis:                               # 계산 근거 펼침(AC2.2.1)
                            type: array
                            items:
                              type: object
                              required: [labelKey, raw, unit]
                              properties:
                                labelKey: { type: string }
                                raw: { type: number }                        # 원 값만 — 표시 형식은 화면(검토 R-05)
                                unit: { type: string, enum: [hours, cents, count, multiplier] }
components:
  schemas:
    Delta:
      type: object
      required: [state]
      properties:
        state: { type: string, enum: [up, down, none, new] }   # new = 분모 불성립(AC5.1.3)
        pct: { type: number }                                   # up/down일 때 — 단위는 퍼센트 값(+12 → "▲ +12%"); 반올림은 화면
        goodDirection: { type: string, enum: [up, down] }       # 선택(재검토 N-1) — Q2 A로 서버가 채우는 것이 기본이고, 없으면 화면은 중립색 폴백(C47의 옛 응답 경로와 같은 규칙)
        noteKey: { type: string }                               # 긴 단서 문구 키(팝오버)
        unit: { type: string, enum: [pct, pp] }                 # 선택(U25 BR235.4) — pp면 pct는 퍼센트포인트 값, 없거나 pct면 상대 백분율. U23 응답·보고 어댑터는 싣지 않음
    Ratio:
      type: object
      required: [met, total]
      properties:
        met: { type: integer }
        total: { type: integer }
```

- 캐시 슬롯 키 `snapshotId | mappingVersion | 기준선 updatedAt | 모드 | 주 시작일(조직 범위) 또는 intentKey`(ADR-001, U23 코드 생성 검토 R-01로 매핑 버전·주 시작일 추가 — 히어로 캐시 키와 같은 성분). 일관성·409는 U8 규칙.
- 보증 항목의 기간(U23 코드 생성 검토 R-04): 조직 범위에서 ① 결정 추적률은 히어로와 같은 **최근 8주**, ②③④는 **누적**이다(인텐트 범위는 넷 다 그 인텐트 전체). `value-insights.ts`의 `ASSURANCE_ORG_PERIODS`가 같은 값을 화면에 준다.
- `savings.basis`의 마지막 항목은 범위 항목(`savings.scope.cumulative | savings.scope.intent`)이고 `raw`는 늘 0이다 — 화면은 그 항목의 이름만 그린다(검토 R-07).
- 샘플 모드도 같은 모양(FR12) — 샘플 기준선·샘플 값으로.
- **오류(검토 R-04)**: 알 수 없는 `intentKey` → 404(C1 모양, `code: NOT_FOUND`), 읽기 중 일관성 실패 → 409 `READ_IN_PROGRESS`(기존), Host/Origin 실패는 http-boundary 기존 동작. 새 오류 종류 없음.
- 보고 6카드의 델타는 C47(아래)로 — 이 응답(C40)과 보고 응답은 서로 다른 계약이다.

## C41 — 조직 기준선 (Q1 A)

```yaml
# OpenAPI 발췌 — /api/v1/value/baseline
paths:
  /value/baseline:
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
                    properties:
                      set: { type: boolean }                 # false면 미입력(값 필드 없음)
                      hourlyRate: { type: number }
                      currency: { type: string, enum: [USD, KRW] }
                      hoursPerTopFr: { type: number }
                      updatedAt: { type: string }            # ISO — C40 캐시 키 성분
    put:
      requestBody:
        content:
          application/json:
            schema:
              type: object
              required: [hourlyRate, currency, hoursPerTopFr]
              properties:
                hourlyRate: { type: number, exclusiveMinimum: 0 }
                currency: { type: string, enum: [USD, KRW] }
                hoursPerTopFr: { type: number, exclusiveMinimum: 0 }
      responses:
        "200": { description: "저장된 값 반환 (GET과 같은 모양)" }
        "400": { description: "검증 실패 — C1 오류 모양, code: INVALID_INPUT(기존 공유 ErrorCode — 새 오류 종류 없음), details.fields[]에 {field, reason: not-a-number | not-positive | unknown-currency | invalid} (AC2.1.2, 검토 R-04; U23 코드 생성 검토 R-05로 코드명·invalid 정정). 앞 셋은 값 판정이고 field는 hourlyRate | currency | hoursPerTopFr. invalid는 모양 위반(모르는 질의 이름·본문 필드, 객체가 아닌 본문)이고 field는 고정 값 query | intentKey | body — 요청이 보낸 이름은 되돌려 보내지 않는다" }
```

- GET 응답도 `{ data, meta }` 봉투이고 `data.required = [set]` — `set: false`면 값 필드 없음(검토 R-04).
- 저장은 현재 데이터 모드의 구역(baseline/baseline-demo)에만. 쓰기 직렬화·원자성은 app-settings 기존 규칙. 입력 검사(양수·통화 목록)는 서버가 거부(NFR2) — 화면 검증은 UX일 뿐 경계는 서버.

## C42 — 자리 계약 (검토 R-08 해소)

```yaml
# shared-schema — 앱 틀 등록 확장 (C13/C26 계열; 스키마 소유 app-shell, 등록 항목 타입은 registry.ts에 — 검토 R-03)
registration-item:              # 단위 register.ts가 등록하는 항목의 타입
  slotId: string                # 아래 slots의 id
  order: number                 # card-list 자리의 세로 순서 키 — 낮은 값 먼저
  render: "(ctx: SlotContext) => ReactNode"
SlotContext:                    # 자리 주인이 render에 넘기는 컨텍스트
  intentKey: string?            # line 자리(요약 탭)에서 자리 주인이 전달 — 등록자는 재요청 없이 그 인텐트의 값을 요청
slots:
  - id: dashboard.lead          # 리드 문장 자리 — 히어로 위
    kind: block                 # 폭 전체 한 블록, order 무시(하나만)
    provider: app-shell registry + web-u3 (Dashboard가 그림)
    registrant: U24 (u10-value-insights register.ts)
  - id: dashboard.right-column  # 2열 그리드 오른쪽 열의 카드 목록 자리
    kind: card-list             # order 오름차순 세로 배치 — 보증 order 10, 절감 order 20 (조직 목록은 대시보드 자신이 마지막에)
    provider: app-shell registry + web-u3
    registrant: U24
  - id: intent-summary.extra-line   # 요약 탭 경과 줄 아래 한 줄 자리
    kind: line                  # 기존 C26 숫자 자리 계열 — 지렛대 줄, SlotContext.intentKey 전달
    provider: app-shell registry + web-u4 (summary tab)
    registrant: U24
rules:
  - 스키마(등록 항목 타입·자리 종류)는 app-shell registry.ts 소유 — 확장 작업은 U24가 수행 (검토 R-03)
  - 등록은 app-shell의 기존 register.ts 수집(C13)으로 — 자리 주인은 등록자를 가져오지 않는다 (ADR-002)
  - 채우지 않은 자리는 그리지 않는다 (기존 C26 원칙)
  - 조립 위치: 앱 틀의 registry가 모으고 자리 주인이 자리 id로 꺼내 그린다 (U8 HeroSlot 선례)
  - U29 채택 시 시험 수 조각은 새 자리가 아니라 기존 줄 끝에 텍스트 조각으로 덧붙는다 (자리 신설 없음)
```

## C43 — DeltaChip·EmptyState props (U22)

```yaml
# shared-schema — visual-kit 부품 props (검토 R-02로 통일: 칩은 서버가 판정한 Delta를 그대로 받는다 — 상태 판정은 서버 한 곳)
DeltaChip:
  props:
    delta:                         # C40 Delta 모양 그대로 수신 — 칩은 스스로 판정하지 않는다
      state: "up" | "down" | "none" | "new"
      pct: number?                 # up/down일 때, 퍼센트 값
      goodDirection: ("up" | "down")?   # 없으면 중립색 (재검토 N-1 — C40·C47과 동일 폴백)
      noteKey: string?
      unit: ("pct" | "pp")?        # U25 BR235.4 — pp면 소수 한 자리 "+2.3%p" / "+2.3 pp", 없거나 모르는 값이면 기존 정수 % 표기
  import-path:                     # U25 — DeltaChip·deltaDisplay 값은 visual-kit index.ts로 내보내지 않는다(타입만). 소비 화면은 DeltaChip.tsx / delta-format.ts를 직접 가져온다 — 진입이 가져오는 index.ts가 값을 다시 내보내면 칩이 진입 묶음에 남아 지연 묶음 delta-chip이 깨진다(check-bundle-chip 시험이 지킴, U28도 이 규칙)
    periodLabel: string?           # 보고는 기존 라벨, 히어로는 FD 확정 전 자리표시
    noteText: string?              # noteKey를 화면 messages로 푼 문구 (팝오버)
adapters:                          # 소비 화면 소유의 순수 변환 (visual-kit 밖 — 데이터 무지 경계 유지)
  periodDeltaToDelta:              # U25 소유: charts.ts PeriodDelta {metric, current, previous, change, isNew} + goodDirection(C47) -> Delta
    rules:
      - "isNew -> state new"
      - "change가 null이고 isNew가 false -> state new (비교 불가 — 분모 불성립과 같은 표기, 재검토 N-2)"
      - "change > 0 -> up, < 0 -> down, = 0 -> none"
      - "pct = change x 100 (charts.ts의 change는 비율) — Delta.pct는 퍼센트 값, 반올림은 화면 (재검토 N-2)"
      - "goodDirection 없으면 Delta에서도 생략 -> 칩 중립색"
      - "current가 문자열(비용)이어도 칩은 Delta만 받으므로 무관"
EmptyState:
  props:
    title: string
    description: string
    action: { label: string, onClick } ?
    positive: boolean              # true -> 체크 톤 (FR10.1)
formatters:                        # 표시 형식의 유일한 자리 (검토 R-05 — 서버는 raw만 준다)
  moneyWhole: "(cents: number, currency) -> string"   # $2,976 — 신설, 기존 함수 불변
  hoursWithDays: "(hours: number) -> string"          # 561h (23.4일) — 신설
cssVars:                           # u28이 의존하는 델타 변수 이름 고정 (검토 R-07)
  - --atlas-g-delta-good
  - --atlas-g-delta-bad
  - --atlas-g-delta-neutral
```

## C44 — 단위 문 계약 (U23이 읽는 것)

| 문 | U23이 쓰는 것 | 변경 |
|---|---|---|
| server-u3 `directory.ts` | 활동 인원 수, 완료 인텐트 수 | 없음(기존 값) |
| server-u4 `index.ts` | GATE_APPROVED 승인자 목록·finding dispositions, 사람 차례·전체 경과 | 없음(기존 색인 값) — 집계는 U23이 함 |
| server-u5 `index.ts` | 기간 비용 합(센트) | 없음 |
| server-u8 `index.ts` | **핵심 지표 계산 함수 노출**(결정 추적률·사람 차례 %) | 문에 함수 추가(도메인 설계 R-05 확정) — 기존 라우트·응답은 **C47의 선택 필드 추가와 C19 확장(히어로 `delta?` — U25)** 외 불변(검토 R-01로 교정, U25 FD Q1 A로 C19 확장 추가) |
| server-u9 `index.ts` | 사슬 연결률, FR·NFR Met 수 | 기존 집계 값 — U26의 도입 전 확장은 기존 분류 불변(FR6.4)이라 이 값 불변 |

ESLint 허용: 새 서버 폴더(u10)는 앞 번호 문만 가져온다 — 목록에 행 추가.

## C45 — 스냅샷 시험 지표 선택 필드 (U29 채택 시에만)

```yaml
# shared-schema — Snapshot 확장 (선택 필드, 기존 소비자 불변 — 도메인 설계 R-09)
IntentRecord.testMetrics?:        # record-reader가 읽기 때 적재
  tests: integer                   # test-results.md에서 보수적으로 뽑은 시험 수
  coveragePct: number
# 부분 파싱 없음(검토 R-08): 두 값 중 하나라도 못 뽑으면 testMetrics 필드 자체가 없다 —
# C40의 scale.testMetrics와 같은 "함께 있거나 함께 없음" 규칙.
```

## C46 — traceState 값 확장 (U26)

기존 C38 `traceState` 필드에 "도입 전" 상태를 **열거 값 추가**로 더한다(NFR7 허용 확장). 적용 경로(검토 R-06): C15·C17이 값을 싣는 **네 경로 전부**(인텐트 요약, 캐시 재사용, 추적 상세, `/trace` 목록)가 같은 판정으로 새 값을 반환할 수 있다 — U20이 만든 "네 경로가 같은 값" 원칙 그대로. 하위 호환(검토 R-06): 알 수 없는 `traceState` 값을 만난 소비자는 값이 없는 것(`none` 표시)으로 폴백한다 — 이 규칙을 화면 소비자 공통으로 명시하고 U26이 시험한다. 기존 값(`none`/`not-yet`/`traced`)의 의미·판정은 불변 — 추적 기록이 하나라도 있는 인텐트의 값은 변경 전후 동일(FR6.4). 판정 규칙·"추적 기록" 정의(R-11)는 FD가 확정하고, 값 이름은 FD가 정의와 함께 정한다.

## C47 — 보고 델타의 goodDirection 선택 필드 (검토 R-01·R-02)

보고 6카드의 델타 원천은 `src/shared/contracts/charts.ts`의 `ReportTrend.deltas[]` — `PeriodDelta { current, previous, change, isNew }`다. 여기에 **선택 필드 `goodDirection?: "up" | "down"`** 을 더한다(지표 의미는 서버 소유 — Q2 A).

- 소유: `PeriodDelta`는 server-u8 응답의 일부라 스키마 소유는 server-u8 — **작업 수행은 U25**(보고 화면을 바꾸는 단위가 서버 선택 필드도 함께).
- 호환: 기존 필드 불변, `CHART_REQUIRED_FIELDS` 불변(선택 필드는 목록에 넣지 않음). `goodDirection`이 없는 응답(옛 값)을 만난 화면은 중립색 폴백.
- 모양 통일: 화면(U25)은 `periodDeltaToDelta` 어댑터(C43)로 `PeriodDelta` → C40 `Delta`로 바꿔 DeltaChip에 넘긴다 — 델타 모양은 화면 경계에서 Delta 하나다.
- 좋은 방향의 값(U25 BR232.1, FD Q3 A): `completedIntents: up`, `waitHours: down`, `costUsd: down`, 나머지 셋(`inFlightIntents`·`elapsedHours`·`decisionCount`)은 생략(중립색). U23 BR216.1의 "보고 기간 응답(C47)에도 같은 기준(비용이면 down, 아니면 up)" 문장은 이 값으로 대체된다.
- 어댑터 정밀화(U25 BR233.2): `current = previous`(0 → 0 포함)는 `none` — 위 C43 규칙의 "change null → new"보다 앞선다(기존 보고 화면의 "변화 없음"을 지킴).

## C19 확장 — 히어로 델타 (U25 FD Q1 A)

히어로 응답(`/metrics/hero`, `src/shared/contracts/value-metrics.ts`)의 `HeroMetric`에 **선택 필드 `delta?: Delta`**(모양은 C40 `Delta` — `value-metrics.ts`가 `value-insights.ts`의 타입만 가져온다, 순환 없음)를 더한다. 히어로의 지렛대 문구와 네 칩은 이 응답 하나로 그린다 — web-u8은 C40을 부르지 않는다(U25 FD 설계 변경 1).

- 비교 창(U25 BR231.1, FD Q5 A): 같은 8주 창을 **56일 앞 같은 시점**까지로 옮긴 창(비용은 같은 날짜까지). C40 `leverage.delta`의 비교 창은 U23 BR216.2(꽉 찬 직전 8주) 그대로다 — 히어로는 그 필드를 쓰지 않으므로 한 화면에서 두 정의가 마주치지 않는다.
- 변화 단위(U25 BR231.2, FD Q6 A): 비율 지표(`human-share`·`trace-rate`·`automation-rate`)는 `unit: pp`(퍼센트포인트), 비용은 상대 백분율(`unit` 생략).
- 좋은 방향(U25 BR231.4): `human-share: down`, `cost: down`, `trace-rate: up`, `automation-rate: up`.
- 호환: `HERO_REQUIRED_FIELDS` 불변, 값이 없는 지표는 `delta` 생략, `delta`가 없는 옛 응답은 칩 없음.

## 계약 소유 규칙

- 각 스펙의 소유는 계약 표의 Owner — 바뀔 때는 소유 단위의 Functional Design/코드 계획에서 바꾸고 소비 단위가 따라온다.
- 깨지는 변경 금지(NFR7): 허용은 필드 추가·열거 값 추가·새 경로뿐. 소비자는 모르는 필드를 무시한다(기존 원칙).
- 신설 계약 필드는 전부 새 파일 `src/shared/contracts/value-insights.ts`에 — 기존 계약 파일은 C47(`charts.ts`의 `PeriodDelta.goodDirection?` 선택 필드), C19 확장(`value-metrics.ts`의 `HeroMetric.delta?` 선택 필드 — U25)과 C45·C46의 선택 필드·열거 값 추가 외에 불변. C40 `Delta`의 선택 필드 `unit`(U25)은 새 파일 안의 추가다.
- `*_REQUIRED_FIELDS` 시험: 새 응답은 자기 REQUIRED_FIELDS 목록을 갖고, 기존 목록은 불변.

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C40 | 지렛대·절감·보증 ②③의 정확한 수식(필드 값의 계산식 — 모양은 확정됨) | U23 |
| C40 | 히어로 델타의 비교 기간 정의(Delta는 그대로, 기간 라벨 문구만) — **닫힘**: C40 `leverage.delta`는 U23 BR216.2(꽉 찬 직전 8주), 히어로 칩은 C19 확장으로 U25 BR231.1(56일 앞 같은 시점까지), 기간 라벨은 히어로 기간 줄의 "직전 8주 대비"(U25 BR234.6) | U23·U25 |
| C46 | "추적 기록" 정의(R-11)와 도입 전 판정 규칙, 열거 값 이름 | U26 |
| C40 | 리드 문장 전 조각 공백 시 생략/안내(화면 동작 — 계약은 available 플래그로 이미 수용) | U24 |

전부 각 단위의 Functional Design이 닫는다 — 계약 모양은 이 문서로 고정이라 수식 확정이 모양을 바꾸지 않는다.

## Assumptions & Open Questions

- [assumption] C42의 자리 종류(block·card-list·line)와 등록 항목 타입은 이 문서가 고정한 모양대로 app-shell registry.ts에 들어간다 — 기존 자리(C26 숫자 자리 25개)와 충돌하지 않는 새 id들이다(검토 R-03 반영 — "구현이 정하면"의 여지 제거).
- [assumption] C47의 작업 수행 단위는 U25다(보고 화면과 그 서버 선택 필드를 한 단위가) — Delivery Planning·FD가 이 분담을 그대로 쓴다(검토 R-01 반영).
