# 비즈니스 규칙 — u22-value-kit

> 입력: `inception/user-stories/stories.md`(AC5.1.x·AC5.2.x·AC10.x), `inception/requirements-analysis/requirements.md`(FR5·FR10, NFR3·NFR8), `inception/contract-design/contract-summary.md`(C43), `inception/refined-mockups/mockups.md` 0.1~0.3절, `inception/domain-design/components.md`, `inception/units-generation/unit-of-work.md`, 이 단계의 질문 파일(가정 2건).

```yaml
rules:
  - id: BR201.1
    statement: DeltaChip은 서버가 내려준 Delta의 state를 그대로 표기하고 스스로 증감을 판정하지 않는다
    category: constraint
    applies_to: DeltaChip
    trigger: 렌더
    logic: IF delta.state가 주어지면 THEN 그 상태의 표기를 그대로 쓴다 (current/previous 계산 없음)
    violation: 판정 로직이 칩에 생기면 서버와 어긋날 수 있으므로 설계 위반
    source: FR5.1 (계약 C43 — 판정은 서버 한 곳)
  - id: BR201.2
    statement: 상태별 표기는 up → "▲ +{pct}%", down → "▼ -{pct}%", none → "— 변화 없음", new → "— 신규"다 (기간 라벨은 props로 받으면 괄호로 덧붙임)
    category: calculation
    applies_to: DeltaChip
    trigger: 렌더
    logic: IF state=up THEN ▲+pct%; IF down THEN ▼-pct%; IF none THEN — 변화 없음; IF new THEN — 신규
    violation: 해당 없음 (전 상태 매핑이 전수)
    source: FR5.1 (AC5.1.1·AC5.1.3, 목업 Q8 A)
  - id: BR201.3
    statement: 칩 색은 state와 goodDirection의 조합으로 정한다 — 방향이 아니라 좋고 나쁨
    category: calculation
    applies_to: DeltaChip
    trigger: 렌더
    logic: >
      IF goodDirection 없음 또는 state가 none/new THEN 중립색;
      IF state == goodDirection THEN 긍정색; IF state != goodDirection THEN 주의색
    violation: 해당 없음
    source: FR5.2 (AC5.2.1, C43 — goodDirection 없으면 중립 폴백)
  - id: BR201.4
    statement: 기호(▲▼—)는 보조 표기이고 뜻은 글자가 전달한다 — 색·기호만으로 뜻을 전하지 않는다
    category: constraint
    applies_to: DeltaChip
    trigger: 렌더
    logic: IF 렌더 THEN 기호는 스크린리더에서 숨기고 상태 뜻을 글자(ko·en)로 포함한다
    violation: 접근성 기준(axe 0건) 실패
    source: NFR3 (FR5.1 기호+글자 병행)
  - id: BR201.5
    statement: 긴 단서 문구는 칩 옆 줄바꿈이 아니라 정보 아이콘의 펼침 안에 담는다
    category: policy
    applies_to: DeltaChip
    trigger: noteText가 주어짐
    logic: IF noteText 있음 THEN 정보 아이콘을 붙이고 열면 문구를 보인다; 닫으면 아이콘으로 포커스 복귀
    violation: 카드 글자 겹침(UI 자료 1.1 버그 유형) 재발
    source: FR5.3 (AC5.1.2)
  - id: BR202.1
    statement: 빈 상태는 제목 + 한 줄 설명 + (해당 시) 행동 버튼의 한 규격으로 보인다
    category: policy
    applies_to: EmptyState
    trigger: 렌더
    logic: IF 빈 상태 THEN 규격 구성으로 렌더; 행동이 없으면 버튼 생략
    violation: 해당 없음
    source: FR10.1 (AC10.1.1)
  - id: BR202.2
    statement: 긍정적 비어 있음(positive=true)은 확인 톤(✓)의 변형으로 보인다
    category: policy
    applies_to: EmptyState
    trigger: positive=true
    logic: IF positive THEN ✓ 아이콘(장식, 스크린리더 숨김) + 긍정 문구 톤
    violation: 해당 없음
    source: FR10.1 (AC10.1.2)
  - id: BR203.1
    statement: 금액 센트 생략 형식은 센트를 버림(내림)하고 통화 기호+천 단위 구분으로 보인다
    category: calculation
    applies_to: moneyWhole 형식 함수
    trigger: 호출
    logic: IF cents 입력 THEN floor(cents/100)을 통화 형식으로 (예 297616 -> "$2,976") — 버림인 이유는 가치 주장을 부풀리지 않기 위해(FR3.2a 원칙)
    violation: 해당 없음
    source: FR10.2 (AC10.2.1)
  - id: BR203.2
    statement: 시간 일 병기 형식은 "N{h} ({d}일)" — 1일=24시간, 일은 소수 1자리 반올림
    category: calculation
    applies_to: hoursWithDays 형식 함수
    trigger: 호출
    logic: IF hours 입력 THEN "{hours}h ({round(hours/24,1)}일)" (예 561 -> "561h (23.4일)")
    violation: 해당 없음
    source: FR10.3 (AC10.3.1)
  - id: BR203.3
    statement: 기존 형식 함수(센트 유지 금액, 기존 시간 표기)의 동작은 바꾸지 않는다 — 새 함수는 추가만
    category: constraint
    applies_to: visual-kit 형식 함수 전체
    trigger: 구현
    logic: IF 새 형식이 필요 THEN 새 함수를 추가하고 기존 함수·그 호출처는 그대로 둔다
    violation: 비용 화면·기존 표의 표기가 바뀌면 NFR7·FR10.2 위반
    source: NFR8 (AC10.2.2, AC10.3.2)
  - id: BR204.1
    statement: 델타 색은 공용 CSS 변수 3종(--atlas-g-delta-good/-bad/-neutral)으로만 참조한다
    category: constraint
    applies_to: DeltaChip 색 구현
    trigger: 구현
    logic: IF 칩 색 지정 THEN 변수 참조만 사용 (값은 Cloudscape 토큰, 라이트·다크 대응)
    violation: U28의 "같은 의미=같은 색" 합격 기준(FR9.1)이 깨짐
    source: FR9.1 (C43 cssVars, 검토 R-07)
```

## 규칙 요약

| ID | 분류 | 요지 | 출처 |
|---|---|---|---|
| BR201.1 | constraint | 칩은 서버 판정 수신만 | FR5.1 |
| BR201.2 | calculation | 상태별 표기 4종 | FR5.1 |
| BR201.3 | calculation | 색 = state×goodDirection, 없으면 중립 | FR5.2 |
| BR201.4 | constraint | 기호는 보조, 뜻은 글자 | NFR3 |
| BR201.5 | policy | 긴 단서는 펼침 | FR5.3 |
| BR202.1 | policy | 빈 상태 한 규격 | FR10.1 |
| BR202.2 | policy | 긍정 비어 있음 ✓ 톤 | FR10.1 |
| BR203.1 | calculation | 센트 버림 형식 | FR10.2 |
| BR203.2 | calculation | 일 병기(÷24, 1자리 반올림) | FR10.3 |
| BR203.3 | constraint | 기존 형식 불변 | NFR8 |
| BR204.1 | constraint | 델타 색 변수 3종만 | FR9.1 |

(BR 그룹 번호는 기존 인텐트들의 BR 번호와 겹치지 않게 201부터 쓴다 — 단위별 200번대.)

## Assumptions & Open Questions

- 없음. (버림·반올림 결정의 근거는 질문 파일의 가정 2건.)
