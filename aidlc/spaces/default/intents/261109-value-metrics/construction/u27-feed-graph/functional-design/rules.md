# 비즈니스 규칙 — u27-feed-graph

> 입력: `functional-spec.md`(W1~W3 — 상호작용 워크플로의 원천), `inception/requirements-analysis/requirements.md`(FR8), `inception/refined-mockups/mockups.md` 6·7절·검토 R-08·R-09. UI 단위라 규칙은 전부 화면 동작 규칙이고, 서버·데이터 규칙은 없다.

```yaml
rules:
  # BR251 — 피드 연속 묶음 (US8.2)
  - id: BR251.1
    statement: >
      묶음은 필터 적용 전 원본 시간순 목록에서, 같은 종류·같은 단계·같은 단위·**같은
      사람(personKey)**이 연속된 2건 이상으로 만든다(검토 R-01 — 사람을 키에 넣어야 사람
      필터의 원자 적용이 남의 결정을 보이게 하지 않는다). 종류·단계·단위·사람 중 하나라도
      바뀌면 묶음이 끊긴다(시간 순서 보존). 연속 1건은 접지 않고 개별 줄 그대로. 기본
      범위(사람 결정만)에서 보이지 않는 이벤트(RV 등)가 사이에 끼면 묶음이 끊겨 이름이
      같은 묶음이 바로 이어 보일 수 있다 — 의도된 결과다(시간 순서 보존이 우선, 검토
      R-03): 시험 예시에 넣는다.
    category: calculation
    applies_to: feed-groups 순수 계산
    trigger: 피드 렌더링 때
    logic: IF 같은 (kind, stage, unit, personKey) 연속 2건 이상 AND 묶음 대상 종류 THEN 한 묶음
    violation: 시험 실패
    source: FR8.2, 목업 Q5 A·검토 R-08, FD 검토 R-01·R-03
  - id: BR251.2
    statement: >
      승인(A, approved)·변경 요청(R, changes-requested)·지적 처리(D, finding-disposition)는
      묶지 않고 항상 개별 표시한다 — 묶음 대상은 나머지 종류(답변·검토·답변 기록)뿐이다.
      **답변 기록(answer-record)은 letter가 없어 종류 배지가 그려지지 않으므로**(검토 R-02),
      그 묶음의 접힘 줄은 배지 대신 `u4.kind.answer-record` 문구를 쓴다 — 기존 RowHeader가
      answer-record에 전용 문구를 쓰는 선례 그대로.
    category: constraint
    applies_to: feed-groups 순수 계산·FeedGroupRow
    trigger: 묶음 판정·렌더링 때
    logic: IF kind가 approved·changes-requested·finding-disposition THEN 묶음 불가;
      IF answer-record 묶음 THEN 접힘 줄은 배지 대신 종류 문구
    violation: AC8.2.2 시험 실패
    source: FR8.2, FD 검토 R-02
  - id: BR251.3
    statement: >
      필터(종류·사람·범위·단계 선택)는 묶음 단위로 원자 적용한다 — 묶음 안에 활성 필터를
      통과하는 이벤트가 하나라도 있으면 묶음째 보이고, 아니면 묶음째 숨는다. 묶음 키에
      사람이 들어 있으므로(BR251.1) 사람 필터의 원자 적용이 남의 줄을 보이게 하지 않고,
      범위 필터는 묶음 대상 종류 안에서 isHumanDecision 결과가 종류마다 같아 묶음 안에서
      늘 같은 결과를 낸다(검토 R-01 근거). 펼치면 묶음의 전체 개별 줄이 나온다. 원래
      떨어져 있던 이벤트가 필터로 합쳐지는 일은 없다.
    category: policy
    applies_to: 피드 필터
    trigger: 필터 적용 때
    logic: IF 묶음에 필터 통과 멤버 ≥1 THEN 묶음 표시 ELSE 묶음 숨김
    violation: AC8.2.3 시험 실패
    source: 목업 검토 R-08, questions 가정 1, FD 검토 R-01
  - id: BR251.4
    statement: >
      접힘 줄은 종류 배지(답변 기록은 종류 문구 — BR251.2) + 건수 + 단계명이고, 토글은
      button + aria-expanded(Enter/Space — U17 fold/unfold 선례). 묶음의 식별 키는 첫
      이벤트의 eventId다(검토 R-04 — 펼침 상태 보관의 키). `?event=`가 묶음 안 이벤트를
      가리키면 그 묶음을 펼친 상태로 열고 해당 줄로 스크롤하며, **묶음 안의 그 대상 줄도
      기존 BR30.3처럼 펼쳐진 채 시작한다**. 기존 확인 내용(배지·사람·필터·?event= 행
      표시)은 유지한다.
    category: policy
    applies_to: FeedGroupRow
    trigger: 렌더링·딥링크 때
    logic: IF target ∈ 묶음 THEN 묶음 expanded + 대상 줄 expanded로 시작
    violation: AC8.2.1·8.2.3 시험 실패
    source: FR8.2·FR8.3, 목업 7절, FD 검토 R-04
  - id: BR251.5
    statement: >
      더 보기(페이지) 셈은 표시 줄 기준이다 — 묶음 하나는 담은 건수와 무관하게 한 줄로
      센다. `?event=` 대상의 위치는 **대상을 담은 표시 줄의 순번**으로 판정하고(검토
      R-04 — notFound·targetIndex의 기준도 표시 줄), 뒤 페이지면 기존 규칙대로 그 줄까지
      보인다.
    category: policy
    applies_to: 피드 페이지
    trigger: 더 보기 때
    logic: IF 표시 줄 수 > 페이지 한도 THEN 더 보기 버튼; target 위치 = 담은 표시 줄 순번
    violation: 시험 실패
    source: FR8.3 (기존 동작 유지), FD 검토 R-04

  # BR252 — 그래프 단계 라벨 (US8.1)
  - id: BR252.1
    statement: >
      라벨 가시성은 순수 계산 — 경계들의 전체 이름 바운딩 박스를 왼쪽부터 탐욕 판정해,
      앞의 보이는 라벨과 교차하면 숨긴다. 보이는 라벨끼리의 겹침은 0건이다. 추정 박스는
      글자 폭 상수 추정이므로 **여유 간격을 더해 판정한다**(검토 R-07 — 실제 글꼴이 추정보다
      넓어도 겹치지 않게), 합격 확인(AC8.1.1)은 끝-끝 시험에서 실제 getBBox 교차 0건으로
      ko·en 둘 다 잰다.
    category: calculation
    applies_to: 라벨 배치 계산
    trigger: 그래프 렌더링 때
    logic: IF (박스+여유)가 앞 보이는 라벨과 교차 THEN hidden
    violation: AC8.1.1 시험 실패
    source: FR8.1, 목업 Q6 A, FD 검토 R-07
  - id: BR252.2
    statement: >
      보이는 라벨은 자르지 않은 전체 이름으로 그리고 오른쪽 끝 넘침만 잘라낸다(기존 room
      기반 '…' 잘림 은퇴). 숨긴 라벨 자리에는 경계 점선과 투명 히트 영역만 남는다.
    category: policy
    applies_to: 라벨 렌더링
    trigger: 렌더링 때
    logic: IF visible THEN 전체 이름 ELSE 히트 영역만
    violation: 시험 실패
    source: questions 가정 2
  - id: BR252.3
    statement: >
      호버/포커스하면 그 경계의 단계명 전체를 툴팁으로 보이고 Esc로 닫는다 — 숨긴 라벨도
      전부 이 경로로 읽을 수 있다.
    category: policy
    applies_to: 라벨 툴팁
    trigger: hover·focus 때
    logic: IF hover OR focus THEN 단계명 전체 툴팁
    violation: AC8.1.2 시험 실패
    source: FR8.1, 목업 6절
  - id: BR252.4
    statement: >
      라벨 영역 전체가 하나의 Tab 정지점(포커스 그룹)이다 — Tab으로 진입/이탈, 그룹 안에서는
      좌우 화살표로 경계(보임·숨김 모두) 사이 이동(roving tabindex), 포커스된 경계의 툴팁이
      열린다. 히트 영역마다 aria-label=단계명, 그룹에 안내 문구(ko·en). **줌·이동·미니맵으로
      경계 목록이 다시 계산될 때**(검토 R-06): roving 위치의 경계가 범위 밖이면 범위 안
      첫 경계로 옮기고, 열려 있던 툴팁은 닫는다. 줌 단축키(- + [ ] 0)는 라벨 그룹에서
      처리하지 않는다 — 그룹은 화살표·Esc·Tab만 다룬다.
    category: policy
    applies_to: 라벨 포커스 그룹
    trigger: 키보드 조작·범위 변경 때
    logic: IF Tab THEN 그룹 단위; IF 화살표 THEN 경계 이동; IF 범위 변경 AND roving 밖 THEN 첫 경계 + 툴팁 닫기
    violation: AC8.1.2 시험 실패
    source: 목업 검토 R-09, NFR3, FD 검토 R-06

  # BR253 — 경계·호환
  - id: BR253.1
    statement: >
      레인 왼쪽 아바타·결정 종류 범례 고정은 하지 않는다(FR8.4 범위 제외 — 채택 질문도
      하지 않음). 서버·API·계약·다른 화면은 불변이고, 새 색 참조는 `--atlas-g-*` 공용
      변수만 쓴다.
    category: constraint
    applies_to: u27 변경 반경
    trigger: 구현 때
    logic: IF 변경이 web-u4 밖 THEN 반경 위반
    violation: AC8.2.4·기존 시험 실패
    source: FR8.4, 검토 R-03
  - id: BR253.2
    statement: >
      기존 피드·그래프 시험이 확인하던 내용(종류 배지·사람·필터·?event=, 라벨 존재)은
      유지하거나 새 규칙 확인으로 옮긴다 — 단언 수는 줄이지 않고 이유를 코드 요약에 남긴다.
    category: constraint
    applies_to: 기존 시험
    trigger: 기대값 갱신 때
    logic: IF 기대값 변경 THEN 단언 수 유지 + 이유 기록
    violation: team.md 위반
    source: FR8.3, team.md
```

## 규칙 요약

| 규칙 | 한 줄 | 출처 |
|---|---|---|
| BR251.1 | 같은 (종류·단계·단위·사람) 연속 2건 이상 = 한 묶음, 필터 전 판정 | FR8.2, FD R-01 |
| BR251.2 | A·R·D는 항상 개별, 답변 기록 묶음은 배지 대신 종류 문구 | FR8.2, FD R-02 |
| BR251.3 | 필터는 묶음 원자(≥1 멤버 통과 시 표시) — 사람은 키에 있어 안전 | R-08, FD R-01 |
| BR251.4 | 접힘 줄 표기, aria-expanded, 묶음 키=첫 eventId, ?event= 묶음·대상 줄 펼침 | FR8.2·8.3, FD R-04 |
| BR251.5 | 페이지 셈·대상 위치는 표시 줄 기준 | FR8.3, FD R-04 |
| BR252.1 | 탐욕 가시성 판정(여유 간격 포함) — 실측 getBBox 교차 0 | FR8.1, FD R-07 |
| BR252.2 | 보이는 라벨 전체 이름, room 잘림 은퇴 | 가정 2 |
| BR252.3 | 호버/포커스 툴팁, Esc 닫기 | FR8.1 |
| BR252.4 | 하나의 Tab 정지점 + 화살표 이동, 범위 변경 시 roving 복구·툴팁 닫기 | R-09, FD R-06 |
| BR253.1 | FR8.4 제외·반경 web-u4·공용 색 변수만 | FR8.4 |
| BR253.2 | 기존 단언 수 유지 | team.md |

## Assumptions & Open Questions

- 없음 (questions 파일의 가정 2건 참조).
