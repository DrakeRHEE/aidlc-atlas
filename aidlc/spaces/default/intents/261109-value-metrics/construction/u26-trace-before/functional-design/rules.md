# 비즈니스 규칙 — u26-trace-before

> 입력: `inception/requirements-analysis/requirements.md`(FR6.1~6.4), `inception/user-stories/stories.md`(AC6.x, R-11), `inception/contract-design/contract-summary.md`(C46), `inception/refined-mockups/mockups.md` 4절, questions 파일의 확정 근거 1~3.

```yaml
rules:
  # BR241 — "도입 전" 판정 (server-u9 trace-state)
  - id: BR241.1
    statement: >
      "추적 기록"은 단위의 코드 생성 추적 파일 — isCodeGenTraceabilityPath를 통과하는
      construction/<unit>/code-generation/traceability.json — 을 가리킨다 (R-11 정의 확정).
      설계 단계의 traceability.json과 검증 매트릭스 행은 "추적 기록"이 아니다 (hasTrace에는
      계속 포함되나 도입 전 판정의 기준이 아니다).
    category: policy
    applies_to: TraceStateInput.hasCodeGenTraceability
    trigger: trace-state 판정 때
    logic: IF 읽힌 파일 중 코드 생성 추적 파일이 하나라도 있으면 THEN "추적 기록 있음"
    violation: 해당 없음 (정의 규칙)
    source: FR6.4, R-11
  - id: BR241.2
    statement: >
      판정 순서 — ① 기록이 전혀 없으면(hasTrace=false) none, ② 미완료이고 추적 기록이 없으면
      not-yet, ③ 완료했고 기록은 있으나 추적 기록이 없고 읽기 불확실성(BR241.5)도 없으면
      before-tracing(신설), ④ 그 밖에는 traced. 기존 세 값의 판정 분기는 바뀌지 않는다 —
      바뀌는 칸은 "완료 + 기록 있음 + 추적 기록 없음 + 읽기 확실"(기존 traced) 하나뿐이다.
      이 칸에 한해 U20의 AC7.3.2("완료 인텐트는 traced 유지")를 대체한다 — FR6.2가 요구한
      교정이며, U20 결정표 시험의 해당 행과 "세 값 중 하나" 단언은 네 값으로 갱신된다
      (단언 수는 줄이지 않고, 이유를 코드 요약에 남긴다 — 검토 R-05).
    category: calculation
    applies_to: decideTraceState
    trigger: 네 경로(C15 요약·캐시 재사용·추적 상세·/trace 목록)의 응답 생성 때
    logic: >
      IF !hasTrace THEN none;
      ELSE IF !completed AND !hasCodeGenTraceability THEN not-yet;
      ELSE IF completed AND !hasCodeGenTraceability AND !codeGenReadUncertain THEN before-tracing;
      ELSE traced
    violation: 던지지 않는다 — 모든 입력에 네 값 중 하나를 돌려준다 (NFR6.201 원칙 유지)
    source: FR6.2, 가치 자료 열린 질문 4, 검토 R-01·R-05
  - id: BR241.3
    statement: >
      불변식 — 추적 기록(BR241.1)이 하나라도 있는 인텐트는 before-tracing으로 분류되지
      않는다. BR241.2의 ③ 분기가 hasCodeGenTraceability=false일 때만 열리므로 구조적으로
      성립하며, 시험이 이를 고정한다. 읽기 경계까지 포함한 보강은 BR241.5가 맡는다.
    category: constraint
    applies_to: decideTraceState
    trigger: 판정 때
    logic: IF hasCodeGenTraceability THEN 결과는 traced (before-tracing 불가)
    violation: 시험 실패 (구현 결함)
    source: FR6.4, AC6.3.2
  - id: BR241.5
    statement: >
      읽기 불확실성 (검토 R-01) — 코드 생성 추적 파일이 디스크에 있어도 200파일 상한·
      인텐트당 읽기 예산·파일 크기 초과·읽기 실패로 빠지면 hasCodeGenTraceability가
      false가 된다. 그 경우 완료 인텐트를 "도입 전"으로 내리면 FR6.4·FR6.3을 어긴다.
      그래서 같은 읽기 결과의 read issues에 코드 생성 파일이 빠졌을 수 있는 문제가 있으면
      (codeGenReadUncertain=true) before-tracing 대신 traced로 둔다 — 보수적 판정:
      확실할 때만 완화하고, **판단할 수 없으면 true**(NFR 검토 R-01로 방향 확정 — 모르는
      issue 모양·판단 불가 경로는 완화하지 않는 쪽으로 떨어진다). 파생은 **자르기 전의
      전체 records.issues**에서 하며(표시용으로 잘린 readIssues 아님), issue의 filePath가
      작업 공간 기준(인텐트 폴더 접두어 포함)임을 전제로 비교한다. true 조건:
      ① reason이 too-many-files인 issue가 하나라도 있을 때,
      ② 경로의 인텐트-상대 부분이 construction 아래(또는 construction 폴더 자체, 또는
      빈 경로 ''= 인텐트 폴더 전체)인 unreadable-file·too-large·invalid-json·unsafe-path
      issue가 하나라도 있을 때,
      ③ 경로나 이유를 판단할 수 없는 issue가 있을 때.
      미완료 인텐트의 not-yet 판정은 기존 그대로 두어 U20 동작을 바꾸지 않는다.
    category: constraint
    applies_to: TraceStateInput.codeGenReadUncertain
    trigger: 판정 입력 계산 때 (같은 스냅샷의 전체 read issues에서 파생 — 새 읽기 없음)
    logic: >
      IF too-many-files OR (construction 아래·construction 자체·빈 경로의
      unreadable-file·too-large·invalid-json·unsafe-path) OR 판단 불가 issue
      THEN codeGenReadUncertain=true (완료 인텐트는 traced 유지)
    violation: 시험 실패
    source: FR6.4, FR6.3, 검토 R-01, NFR 검토 R-01
  - id: BR241.4
    statement: >
      네 경로 일관성 — 같은 스냅샷에서 네 경로가 같은 인텐트에 같은 traceState를 돌려준다.
      판정은 decideTraceState 한 곳에만 있고 경로는 그 출력을 나른다 (U20의 "네 경로가
      같은 값" 원칙 그대로, C46).
    category: constraint
    applies_to: server-u9 네 경로
    trigger: 응답 생성 때
    logic: IF 두 경로의 같은 스냅샷 응답이 다른 traceState를 보이면 THEN 결함
    violation: 시험 실패
    source: C46, FR6.2

  # BR242 — 목록 줄 표시 (web-u9 TraceListPage)
  - id: BR242.1
    statement: >
      도입 전 인텐트의 목록 줄은 상태 배지 "도입 전"(en "Before tracing")이 비율·끊김
      숫자보다 먼저(왼쪽에) 보인다. 주 표기는 인텐트 이름과 상태 배지다. 칸 배치
      (검토 R-03): 첫 열(펼침 단추)은 그대로, 배지는 인텐트 열의 이름 앞에 둔다 —
      not-yet 배지의 기존 자리와 같은 방식.
    category: policy
    applies_to: web-u9 TraceListPage 목록 줄
    trigger: traceState=before-tracing 행 렌더링 때
    logic: IF before-tracing THEN 인텐트 열에서 배지를 이름 앞에, 이름을 주 표기로
    violation: AC6.1.1·AC6.1.3 시험 실패
    source: FR6.1 합격 기준 ①·③, 목업 4절, 검토 R-03
  - id: BR242.2
    statement: >
      같은 줄의 끊김 수는 강조 색·배지가 아닌 보조 글자로 표시한다 — 비표시가 아니라
      보조 글자다 (실패를 숨기지 않는다는 FR6.3의 정신, 목업 검토 R-06 확정). 칸별
      (검토 R-03): 상위·하위·NFR 비율 칸은 ProgressBar 없이 "0/8" 형태의 보조 글자
      (not-yet가 바를 글자로 바꾸는 기존 선례와 같은 방식 — 하위·NFR 비율도 숨기지 않고
      같은 보조 글자로), 끊김 칸은 강조 없는 보조 글자 숫자.
    category: policy
    applies_to: web-u9 TraceListPage 목록 줄
    trigger: traceState=before-tracing 행 렌더링 때
    logic: IF before-tracing THEN 비율 칸은 바 없는 보조 글자, 끊김 칸은 강조 없는 보조 글자
    violation: AC6.1.2 시험 실패
    source: FR6.1 합격 기준 ②, 목업 4절, 검토 R-03
  - id: BR242.3
    statement: >
      배지 옆 보조 설명 문구("추적 기록 없음" 류)는 두지 않는다 — 배지 문구는
      ko "도입 전" / en "Before tracing"뿐이다 (목업 검토 R-06).
    category: policy
    applies_to: web-u9 TraceListPage 목록 줄
    trigger: 렌더링 때
    logic: IF before-tracing THEN 배지 문구 외 설명 문구 없음
    violation: 시험 실패
    source: 목업 4절
  - id: BR242.4
    statement: >
      기존 분류(traced·not-yet·none)의 줄 표시는 바이트 하나 바뀌지 않는다 — 실제 끊김이
      있는 완료 인텐트(traced)의 끊김 수·배지는 변경 전후 동일하다.
    category: constraint
    applies_to: web-u9 TraceListPage
    trigger: 렌더링 때
    logic: IF traceState != before-tracing THEN 기존 표시 그대로
    violation: AC6.3.1·AC6.3.3 시험 실패
    source: FR6.3, FR6.4 합격 기준

  # BR243 — 호환·경계
  - id: BR243.1
    statement: >
      알 수 없는 traceState 값을 만난 화면 소비자는 **값이 없을 때(필드 부재)와 같은
      표시** — 기존 hasTrace 기준 표시 — 로 폴백하고 던지지 않는다 (검토 R-02로 확정).
      C46의 "(none 표시)" 괄호는 이 뜻으로 좁힌다: 기록이 있는(hasTrace=true) 응답에서
      게이지·끊김을 감추는 none 문구 폴백은 실패를 숨기는 표시(FR6.3 위반)가 되므로
      쓰지 않는다. 구현상 소비자의 새 분기는 아는 값(before-tracing 등)에만 반응하고,
      모르는 값은 분기에 걸리지 않아 자연히 기존 표시로 떨어진다 — 이 동작을 이 단위가
      시험으로 고정한다.
    category: policy
    applies_to: web-u9 소비자 전부 (TraceListPage 목록 줄·목록 펼침 상세·TraceSummaryLine·TraceTab)
    trigger: 서버가 모르는 열거 값을 보낼 때
    logic: IF 알 수 없는 값 THEN 필드 부재와 같은 기존 표시 (던지지 않음)
    violation: 시험 실패
    source: C46, NFR6, 검토 R-02
  - id: BR243.2
    statement: >
      **before-tracing 값에 대해** 목록 줄 밖 소비자(목록 펼침 상세·인텐트 상세 추적 탭·
      요약 줄)의 표시는 이 단위에서 바꾸지 않는다 — 새 값은 네 경로 전부로 내려가되
      (BR241.4), 그 소비자들은 기존 표시(게이지·끊김)를 유지한다. FR6.1의 합격 기준이
      목록 줄만 가리킨다 (U26 경계; 검토 R-02·R-07로 범위를 before-tracing에 한정하고
      목록 펼침 상세를 명시). 상세 화면의 완화가 필요한지는 범위 밖 결정으로 요청자가
      게이트에서 확인한다.
    category: policy
    applies_to: web-u9 TraceListPage 펼침 상세·TraceSummaryLine·TraceTab
    trigger: before-tracing 값 수신 때
    logic: IF before-tracing THEN 기존 완료 인텐트 표시 그대로 (새 분기 없음)
    violation: 해당 없음 (경계 규칙 — 코드 계획이 반경을 이 규칙으로 판단)
    source: unit-of-work.md U26 경계, 검토 R-02·R-07
  - id: BR243.3
    statement: >
      기존 집계 값(사슬 연결률, FR·NFR Met 수, brokenCount)은 불변이다 — 도입 전 확장은
      분류(traceState)만 더하고 게이지·끊김 계산은 건드리지 않는다.
    category: constraint
    applies_to: server-u9 chain 집계
    trigger: 집계 때
    logic: IF 도입 전 확장 적용 THEN summarizeChain·buildChain의 수치 출력 불변
    violation: 기존 시험 실패
    source: C44 표(server-u9 행), FR6.3
  - id: BR243.4
    statement: >
      목록 정렬(끊김 수 내림차순 — C17 서버 응답 동작)은 바꾸지 않는다 (검토 R-04 결정).
      끊김이 큰 도입 전 인텐트는 여전히 목록 위쪽에 오지만, 그 줄 자체가 배지 앞세움 +
      보조 글자(BR242)로 완화되므로 FR6.1의 합격 기준 ①~③은 줄 단위에서 성립한다.
      정렬 변경은 C17 응답 동작 변경(NFR7 호환 판단 필요)이자 U26 경계 밖이므로 하지
      않는다 — 이 결정은 승인 게이트에서 요청자가 확인한다.
    category: policy
    applies_to: server-u9 목록 정렬
    trigger: 목록 응답 생성 때
    logic: IF 도입 전 확장 적용 THEN 정렬 기준 불변
    violation: 기존 시험 실패
    source: FR6.1, NFR7, 검토 R-04
```

## 규칙 요약

| 규칙 | 한 줄 | 출처 |
|---|---|---|
| BR241.1 | "추적 기록" = 코드 생성 추적 파일 (R-11 정의) | FR6.4 |
| BR241.2 | 완료+기록 있음+추적 기록 없음+읽기 확실 → before-tracing, 나머지 분기 불변 (U20 AC7.3.2를 이 칸에 한해 대체) | FR6.2 |
| BR241.3 | 추적 기록이 하나라도 있으면 도입 전 아님 (불변식) | FR6.4 |
| BR241.4 | 네 경로가 같은 스냅샷에 같은 값 | C46 |
| BR241.5 | 읽기 문제로 빠졌을 수 있으면 traced 유지 (보수적 판정) | FR6.4·6.3, 검토 R-01 |
| BR242.1 | 배지는 인텐트 열 이름 앞, 이름이 주 표기 | FR6.1 ① ③ |
| BR242.2 | 비율 칸은 바 없는 보조 글자, 끊김 칸은 강조 없는 보조 글자 | FR6.1 ② |
| BR242.3 | 배지 문구는 "도입 전"/"Before tracing"뿐 | 목업 4절 |
| BR242.4 | 기존 분류의 표시는 전후 동일 | FR6.3·6.4 |
| BR243.1 | 알 수 없는 값은 필드 부재와 같은 기존 표시로 폴백 | C46, 검토 R-02 |
| BR243.2 | before-tracing에 대해 목록 줄 밖 소비자(펼침 상세 포함)는 불변 | U26 경계, 검토 R-02·R-07 |
| BR243.3 | 게이지·끊김 수치 계산 불변 | FR6.3 |
| BR243.4 | 목록 정렬(끊김 내림차순) 불변 — 게이트에서 확인 | NFR7, 검토 R-04 |

## Assumptions & Open Questions

- 없음 (questions 파일의 가정 2건 참조 — 실측 사례의 데이터 모양, 목록 줄 밖 소비자 경계).
