# 담당 배정 — 가치 파생 지표와 화면 다듬기

> 입력: `bolt-plan.md`, `inception/practices-discovery/team-practices.md`. 이 프로젝트(classic)는 팀 구성 단계가 없는 1인 + AI 개발이다.

모든 Bolt(한 작업 단위를 설계→코드→검증으로 한 번 통과시키는 전달 조각)는 **AI 개발자(aidlc-developer-agent)가 수행**하고, 요청자(Junghwan Rhee)가 모든 승인 게이트(계획 승인, 단위 체크포인트, 단계 승인)를 담당한다. 별도의 몹(여럿이 한 화면에서 함께 작업하는 방식)은 없다.

| Bolt | 단위 | 수행 | 승인 |
|---|---|---|---|
| 1~8 | U22~U29 | aidlc-developer-agent (AI) | 요청자 |

- 검토는 단계 선언대로 아키텍처/제품 검토 에이전트가 advisory로 수행하고, 최종 판단은 요청자의 게이트다.
- 커밋·푸시는 팀 방식(main 직접 커밋, 단위당 1커밋, 푸시 후 GitHub Actions) 그대로.

## Assumptions & Open Questions

- 없음.
