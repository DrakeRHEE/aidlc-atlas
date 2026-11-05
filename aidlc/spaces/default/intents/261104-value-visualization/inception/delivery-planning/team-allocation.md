# 팀 배정 — 시각화 개선 인텐트

> 입력: `bolt-plan.md`(B1~B6), `inception/units-generation/unit-of-work.md`(U9~U14), team.md(1인 개발, PR·다른 사람 리뷰 없음, 요청자 승인 게이트가 그 역할).
>
> **Bolt**는 한 번의 구축 회차(작업 단위 하나를 설계부터 코드·시험까지 끝내 커밋)다. **mob**은 한 Bolt를 함께 맡는 작업 무리를 뜻한다. 이 계획(classic)에는 팀 구성 단계가 없어서 팀이 하나다.

## 배정

| Bolt | 작업 단위 | 맡는 쪽 | 승인 |
|---|---|---|---|
| B1 공통 시각 부품 | U10 | aidlc-developer-agent(AI) | 요청자 |
| B2 인텐트 상세 재구성 | U11 | aidlc-developer-agent(AI) | 요청자 |
| B3 요구사항 추적 | U9 | aidlc-developer-agent(AI) | 요청자 |
| B4 대시보드 히어로 | U12 | aidlc-developer-agent(AI) | 요청자 |
| B5 비용·보고 차트 | U13 | aidlc-developer-agent(AI) | 요청자 |
| B6 화면 다듬기·동작 수정 | U14 | aidlc-developer-agent(AI) | 요청자 |

- 모든 Bolt는 aidlc-developer-agent(AI)가 만든다. 기능 설계·NFR 설계는 aidlc-architect-agent, 시험 전략은 aidlc-quality-agent 관점을 Bolt 안 단계에서 쓴다.
- 요청자(Junghwan Rhee) 한 사람이 단계 승인과 단위 완료 확인을 맡는다. 팀이 하나라 여러 팀 사이 일정판(Program Board)은 없다.
- 단위 완료 확인을 체크포인트마다 할지(`gated`), 자동으로 이어갈지(`autonomous`)는 Construction을 시작할 때 묻는다(team.md, 뼈대를 쓰지 않음).
