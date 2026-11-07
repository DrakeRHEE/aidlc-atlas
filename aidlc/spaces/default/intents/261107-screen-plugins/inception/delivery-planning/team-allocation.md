# 팀 배정 — 화면 재구성·플러그인 인텐트

> 입력: 이 단계의 `bolt-plan.md`(B1~B7), `inception/practices-discovery/team-practices.md`와 team.md(1인 개발, PR·다른 사람 리뷰를 병합 조건으로 두지 않음), `inception/units-generation/unit-of-work.md`.
>
> **Bolt**는 작업 단위 하나를 설계부터 코드·시험까지 끝내 `main`에 커밋하는 한 번의 구축 회차다. **몹**(mob)은 한 Bolt를 함께 맡는 묶음이다. 이 인텐트에는 사람 팀이 하나뿐이라 몹도 하나다.

## 배정

이 범위(`classic`)는 팀 구성 단계가 없다. 그래서 **모든 Bolt를 AI 개발자 에이전트(aidlc-developer-agent)가 만든다.** 요청자 한 사람이 계획 승인, 실패 판단, 사람이 정할 일을 맡는다.

| Bolt | 작업 단위 | 만드는 쪽 | 사람의 역할 |
|---|---|---|---|
| B1 | U15 플러그인 기록 읽기 | aidlc-developer-agent | 코드 계획 승인, 실패 시 판단 |
| B2 | U16 카탈로그·적용 현황 | aidlc-developer-agent | 코드 계획 승인, 실패 시 판단 |
| B3 | U17 간트 플러그인 단계 | aidlc-developer-agent | 코드 계획 승인, 실패 시 판단 |
| B4 | U18 숫자 카드·대시보드 | aidlc-developer-agent | 코드 계획 승인, 실패 시 판단 |
| B5 | U19 탐색 마스터-디테일 | aidlc-developer-agent | 코드 계획 승인, 실패 시 판단 |
| B6 | U20 추적 사슬 | aidlc-developer-agent | 코드 계획 승인, 실패 시 판단 |
| B7 | U21 확산·좁은 화면·콘솔 | aidlc-developer-agent | 코드 계획 승인, 실패 시 판단 |

- 설계 단계(Functional Design, NFR Requirements, NFR Design)는 단계마다 정해진 전문 에이전트(설계자·품질·보안)가 이끌고, 리뷰 에이전트가 자문 검토를 한다.
- 몹이 하나뿐이고 Bolt를 차례로 만들므로, 여러 팀의 일정을 맞추는 표(Program Board)는 필요 없다.

## Assumptions & Open Questions

- [assumption] 요청자가 Construction 단위 체크포인트를 "계속 자동으로"로 골랐으므로(Q4 A), 단위 끝마다의 사람 승인은 없다. 계획 승인과 실패는 여전히 사람이 정한다.
