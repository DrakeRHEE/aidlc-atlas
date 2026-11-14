# 업무 규칙 — U46 u46-empty-states

> 입력: `functional-design-questions.md`(Q1~Q3 모두 A), `inception/user-stories/stories.md`(US12.1), U28 빈 상태 규칙(직전 인텐트 u28-visual-polish rules.md), `functional-spec.md`(1~4절), `frontend-components.md`.
>
> 이 단위는 화면 단위(ui)다. 빈 상태의 모양만 바꾸고 숫자·문구의 뜻은 바꾸지 않는다.

```yaml
rules:
  - id: BR461.1
    statement: deferred-backlog 행의 영역에서 화면 한 구역이 비는 27곳은 LazyEmptyState로 그린다.
    category: policy
    applies_to: functional-spec.md 3절 자리 표(자리 25행, 코드 위치 28곳, 그려지는 자리 31곳)
    trigger: 그 표·차트·구역이 비었을 때
    logic: 같은 문구를 쓰는 구역은 자리 id 하나로 묶는다. 팀 하나 요약 표는 U28 자리 space.intents를 재사용한다. 새 자리 id는 24개이고, 자리 표는 12곳에서 36곳이 된다.
    violation: 화면 시험(코드 위치 28곳 각각이 LazyEmptyState를 부르지 않거나, 그려지는 31곳의 test id 안에 empty-state 또는 empty-state-fallback이 없음)
    source: AC12.1.1, Q1 A
  - id: BR461.2
    statement: 상단 검색 상자, 저장소 주소 칸, 폴더마다의 한 줄, 쪽 범위 밖은 바꾸지 않는다.
    category: constraint
    applies_to: SearchBox finishedText, ProjectDetailPage 저장소 칸, AidlcCatalogTab 폴더 줄, IntentListPage beyond
    trigger: 구현
    logic: 검색 상자는 Cloudscape API가 글자만 받는다. 저장소 칸은 값이다. 폴더 줄은 목록 안의 줄이다. 쪽 범위 밖은 데이터가 비어 있음이 아니다.
    violation: 기존 시험(그 자리의 문구·test id 그대로)
    source: AC12.1.4, Q1 A
  - id: BR462.1
    statement: 새 자리는 모두 지금의 빈 문구를 제목으로 쓰고 한 줄 설명만 더한다.
    category: policy
    applies_to: 새 자리 24개
    trigger: 그 자리를 그릴 때
    logic: title 'fallback'(OWN_TITLE에 더하지 않음). 부르는 쪽이 지금 문구(t(키))를 fallback으로 넘긴다. 두 문구 중 고르는 자리(문서, 조직 탐색 인텐트)는 지금처럼 부르는 쪽이 고른다.
    violation: 단위 시험(자리 표의 제목 규칙)
    source: U28 빈 상태 규칙(지금 문구 = 제목)
  - id: BR462.2
    statement: ✓ 톤은 조직 지정 "미분류 프로젝트가 없습니다" 하나만 더한다.
    category: policy
    applies_to: orgs.unassigned
    trigger: 그 표가 비었을 때
    logic: POSITIVE = { people.unresolved, anomalies.none, orgs.unassigned }. 병목 "승인 대기 기록 없음"은 활동이 없어서 비는 경우와 구별되지 않아 ✓를 붙이지 않는다.
    violation: 단위 시험(긍정 목록)
    source: AC12.1.2, Q2 A
  - id: BR463.1
    statement: 새 설명 문구는 지연 청크 empty-states에 있고, 진입 한도와 청크 한도를 지킨다.
    category: constraint
    applies_to: empty-state-messages.ts, 부르는 곳
    trigger: 코드 생성의 묶음 실측
    logic: 청크 한도 4,096B(지금 2,006B)와 진입 한도 709,610B는 바꾸지 않는다. 진입에는 코드 위치 15곳의 호출이 들어가 약 +600~900B다. 청크는 약 3.4~3.9KB로 본다. 목표와 넘칠 때의 대응은 NFR 단계가 정한다. 청크 전과 실패 때는 오늘의 한 줄 문구다(U28 방식).
    violation: check-bundle
    source: AC12.1.3
  - id: BR463.2
    statement: 기존 test id는 감싸개에 그대로 두고, 없던 자리에는 자리 표의 새 id를 둔다. 이미 있던 행동만 옮긴다.
    category: constraint
    applies_to: 코드 위치 28곳
    trigger: 구현
    logic: 이미 있던 버튼 행동은 action(label, onClick, fallbackTestId)으로 옮기고, 청크가 온 뒤 행동은 empty-state-action이다. 이미 있던 링크(설정 링크, 카탈로그로)는 행동으로 옮기지 않고 빈 상태 아래 링크 그대로 둔다(href 유지). 한 코드 위치가 여러 표를 그리면 test id는 <표 id>-empty다. 기존 시험이 옛 행동 id를 찾으면 감싸개 안의 empty-state-action을 찾게 바꾸고 이유를 적는다(단언 수 유지).
    violation: 기존 시험
    source: U28 빈 상태 규칙(test id 유지)
  - id: BR464.1
    statement: 목록 밖의 빈 상태 약 35곳은 이번에 옮기지 않고 deferred-backlog에 남긴다.
    category: policy
    applies_to: 조사 9절 목록
    trigger: 인텐트 끝 정리
    logic: 조사 결과(file:line)를 인텐트 끝 deferred-backlog 표에 옮긴다.
    violation: 검토
    source: Q3 A
```

## 규칙과 시험

| 규칙 | 시험 |
|---|---|
| BR461.1~461.2 | 화면 시험(자리마다), 기존 시험 |
| BR462.1~462.2 | 단위(자리 표, 긍정 목록) |
| BR463.1~463.2 | check-bundle, 기존 시험 |
| BR464.1 | 인텐트 끝 검토 |
