# 기능 명세 — u23-value-server

> 입력: `inception/units-generation/unit-of-work.md`(U23 — service)·`unit-of-work-story-map.md`(이 단위의 스토리: US1.1·US1.2, US2.1~US2.3, US3.1~US3.3, US4.1, US5.2, US12.1), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`(C40·C41·C44·C47), `inception/refined-mockups/mockups.md`, 이 단위의 `entities.md`·`rules.md`.

## 워크플로 (원천)

### W1. 파생 지표 종합 조회 (C40 — US1.1·US1.2·US3·US4·US5.2)

1. 범위를 읽는다 — 인텐트 키가 없으면 조직 전체(리드·지렛대는 최근 8주 창, 절감은 누적 — BR214.1·BR213.1), 있으면 그 인텐트. **인텐트 키가 스냅샷에 없으면 찾을 수 없음(404)으로 끝낸다**(BR217.5) — 빈 값 성공 응답을 만들지 않는다. 인텐트 범위에서는 완료 인텐트 수는 0 또는 1, 인원은 그 인텐트의 활동 인원, 나머지 조각·보증도 그 인텐트의 분모·분자다(BR217.5).
2. 캐시 키(스냅샷 id | 현재 모드 기준선 updatedAt | 데이터 모드)를 만들어 적중하면 그대로 응답한다(BR217.1).
3. 미적중이면 앞 번호 단위의 문에서 값을 읽는다(C44): 계층(인원·완료 인텐트), 의사결정·시간(사람 차례·경과·승인·지적 처분), 비용(기간 합), 보고(기존 핵심 지표 계산), 추적(사슬 연결률·FR/NFR 수). 읽는 사이 스냅샷 id가 바뀌면 다시 읽는다(BR217.2).
4. 네 묶음을 순수 계산으로 만든다 — 지렛대(BR211.1~211.2), 규모(BR212.1~212.3), 리드 조각(BR214.2~214.5), 보증(BR215.1~215.5). 지렛대에는 델타를 함께 담는다 — 비교 기간은 직전 8주, 상태는 new·none·up·down, 좋은 방향은 서버가 정한다(BR216.1~216.3).
5. 기준선을 읽어 절감을 계산한다 → W2.
6. 결과를 캐시에 넣고 `{ data, meta }` 봉투로 응답한다(저장 금지 헤더, 숫자·열거만 — BR217.3).

### W2. 절감 추정 분기 (C40 savings — US2.2)

```
기준선 없음 ---------------------------> state = unset (안내만)
기준선 있음 + 통화 ≠ USD --------------> state = currency-mismatch (환산 안 함; 센트 변환에 도달하지 않음)
기준선 있음 + 통화 = USD
  범위: 누적 (FR 달성 수와 사람 시간을 같은 누적 범위에서 — BR213.1)
  savedHours   = topFrMet(누적) × hoursPerTopFr − humanHours(같은 누적 범위)
  amountCents  = round(savedHours × hourlyRate × 100)
    amountCents > 0 --------------------> state = estimated (+ basis: FR 수·기준선 시간·사람 시간·단가(센트)·절감 시간·범위)
    amountCents ≤ 0 --------------------> state = non-positive (금액 없음)
```

(BR213.1~213.3·213.7~213.9. 절감만 누적 범위이고 리드·지렛대는 8주 창이라, 응답의 basis가 범위를 밝힌다(BR213.8). 표시 형식·문구는 화면 몫 — 서버는 원 값과 상태만.)

### W3. 기준선 조회·저장 (C41 — US2.1·US2.3·US12.1)

1. 조회: 현재 모드 구역을 읽어 `set` 여부와 세 값·updatedAt을 응답한다. 샘플 모드에서 구역이 비어 있으면 지어낸 기본값을 응답한다(BR213.6).
2. 저장: 세 값을 검증한다(양수·통화 목록 — BR213.4). 실패하면 필드별 사유로 거절한다.
3. 통과하면 현재 모드 구역에만 원자적으로 쓰고 updatedAt을 올린다(BR213.5) — 이로써 W1의 캐시 키가 갈려 절감이 즉시 새로 계산된다.

### W4. 보고 응답의 좋은 방향 선택 필드 (C47 — US5.2)

보고 기간 응답의 델타 항목마다 좋은 방향을 선택 필드로 더한다(BR216.1). 기존 필드·필수 필드 목록·값은 불변(BR217.4) — 옛 응답을 보는 화면은 중립색으로 떨어진다.

## 상태 기계

### Baseline 수명 주기 (모드별 1건)

```
[없음] --(저장: 세 값 검증 통과)--> [설정됨]
[없음] --(저장: 검증 실패)-------> [없음] (거절, 사유 응답)
[설정됨] --(저장: 통과)---------> [설정됨] (값·updatedAt 갱신 → 캐시 키 변경)
[설정됨] --(저장: 실패)---------> [설정됨] (기존 값 유지)
[없음/설정됨] --(모드 전환)-----> 다른 모드의 자기 상태 (서로 영향 없음)
```

샘플 모드의 `[없음]`은 지어낸 기본값으로 응답되므로 화면에서는 `[설정됨]`처럼 보인다(BR213.6).

### 파생 지표 캐시 슬롯

```
[빈 슬롯] --(조회)--> [계산 중] --(성공)--> [채워짐: 키 = 스냅샷|updatedAt|모드]
[채워짐] --(같은 키 조회)--> [채워짐] (재사용)
[채워짐] --(키 중 하나라도 다름)--> [빈 슬롯] → 다시 계산
[계산 중] --(스냅샷 교체 5회 반복)--> [읽는 중 오류 응답] (슬롯은 비움)
```

## 파생 보기 — 엔티티 관계

```mermaid
erDiagram
  BASELINE {
    string mode
    decimal hourlyRate
    string currency
    decimal hoursPerTopFr
    string updatedAt
  }
  SAVINGS_ESTIMATE {
    string state
    int amountCents
    string currency
  }
  LEVERAGE_FACTS {
    decimal humanHours
    decimal totalHours
    decimal multiplier
    bool available
  }
  SCALE_FACTS {
    int completedIntents
    int completedUnits
    int nfrMet
  }
  BASELINE ||--o| SAVINGS_ESTIMATE : "입력으로 쓰임"
  LEVERAGE_FACTS ||--|| SCALE_FACTS : "같은 응답의 분모·분자"
  LEVERAGE_FACTS ||--o| SAVINGS_ESTIMATE : "사람 시간을 공유"
```

<!-- Text fallback: 영속 엔티티는 Baseline 하나(모드별 1건, 세 값+updatedAt). SavingsEstimate는 Baseline과 LeverageFacts의 사람 시간을 입력으로 계산되는 결과 값이고, LeverageFacts와 ScaleFacts는 같은 응답에서 시간(분모)과 결과물(분자)을 이룬다. 엔티티 간 외래 참조는 없다 — 결과 값들은 영속되지 않는다. -->

## 파생 보기 — 규칙 요약

`rules.md`에서 파생: 지렛대 BR211.1~211.3(배수 수식·원천 공유·단위 변환·기존 불변), 규모 BR212.1~212.3, 기준선 BR213.4~213.6(검증·모드 분리·샘플 기본값), 절감 BR213.1~213.3·213.7~213.9(누적 범위·수식·센트 변환·상태 3분기·근거·USD 한정), 리드 문장 BR214.1~214.5(8주·조각 플래그·단서·전 공백), 보증 BR215.1~215.5(①~④·필드 조건·분모 0), 델타 BR216.1~216.3(좋은 방향·직전 8주·상태 판정), 캐시·호환·보안·범위 BR217.1~217.5. 상세는 `rules.md`.

## 경계·비범위

- 화면 부품·문구·표시 형식은 U24·U25 몫 — 이 단위는 원 값·상태·플래그만 낸다(계약 C40의 "서버는 raw만").
- 추적 "도입 전" 판정은 U26(U9 안) — 이 단위는 연결률을 읽기만 한다(BR215.4).
- 시험 수·커버리지 파싱은 U29(record-reader) — 이 단위는 스냅샷에 실린 값이 있으면 쓸 뿐이다(BR212.3).
- 새 서버 폴더는 앞 번호 단위의 문만 가져온다(ESLint 경계) — 뒤 번호 import 금지.

## 상류 AC 갱신 (FD 확정의 귀결 — 검토 R-07)

요구·스토리가 "FD 확정 뒤 갱신"으로 표시해 둔 수용 기준들이 이 설계로 확정됐다. 각 AC의 열린 부분은 아래 값으로 읽는다(스토리 파일 자체는 승인된 산출물이라 이 단위에서 고치지 않고, 여기에 확정 값을 기록한다):

| AC | 열려 있던 것 | 이 설계의 확정 |
|---|---|---|
| AC1.1.1 | 지렛대 수식·이름 | 배수 = 전체 경과 / 사람 차례 (BR211.1), 표기는 "사람 N h → M h · ×배수" |
| AC2.1.1 | 기준선 입력 단위·통화 라벨 | 상위 FR당 시간 + USD·KRW 목록 (BR213.4, 계약 Q7 A) |
| AC2.2.4 | 양수 아닌 절감의 표시 | state = non-positive (금액 없음, 긍정 꾸밈 금지 — BR213.1) |
| AC3.1.4 | 리드 문장 기간 | 최근 8주 고정 (BR214.1) |
| AC5.1.3 | 델타 분모 불성립 표기 | state = new (BR216.3) — 서버가 판정, 칩은 "— 신규" |

## Assumptions & Open Questions

- 없음.
