# 사용자 스토리 필요성 평가

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR14, NFR1~NFR11), `aidlc/spaces/default/codekb/aidlc-atlas/{business-overview.md, component-inventory.md}`, `inception/practices-discovery/team-practices.md`.

- **결정**: Execute(실행)
- **이유**: 이번 인텐트는 사용자가 보는 화면을 다시 짜고(탐색·대시보드·카드·간트·추적), 새 화면(플러그인 카탈로그·적용 현황·확산)을 더한다. 화면마다 쓰는 사람과 판단하는 것이 다르다(P1 시연·설정, P4 확산, P5 감사). 인수 기준이 있어야 화면 재배치 뒤에도 "무엇이 그대로 확인돼야 하는지"가 시험으로 남는다(team.md: 앞 화면을 걷어낼 때 확인하던 내용을 새 위치의 시험으로 옮김).
- **고려한 것**
  - 프로젝트 종류: 기존 제품(brownfield), 화면 재구성 + 기능 추가.
  - 사용자 화면 범위: 넓음(앱 틀, 대시보드, 탐색, 인텐트 상세, 거버넌스, 추적, 보고).
  - 복잡도: 플러그인 상태 판정(두 축, 유형 가르기)과 간트 슬러그 잇기가 규칙이 많다.
- **스토리가 가장 값어치를 하는 곳**
  - 플러그인 상태 판정의 경우별 인수 기준(FR5).
  - 간트 플러그인 단계 네 경우(FR6).
  - "아직 추적 전"과 다른 상태의 경계(FR7.3).
  - 대시보드에서 옮긴 숫자가 사라지지 않음(FR2.4).
