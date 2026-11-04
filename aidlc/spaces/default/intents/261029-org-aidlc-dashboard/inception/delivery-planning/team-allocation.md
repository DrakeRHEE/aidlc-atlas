# 팀 배정 — AIDLC Atlas

> 입력: `bolt-plan.md`, 팀 작업 방식(`team.md`: 1인 개발, PR·다른 사람 리뷰 없음), 이 단계의 `delivery-planning-questions.md`(Q3, Q4). 이 범위(`mvp`)는 팀 구성 단계(Team Formation)를 건너뛰었다.

**Bolt**는 작업 단위를 Construction 단계들로 한 번 끝까지 만들어 돌아가는 결과로 끝내는 빌드 묶음이다. **몹**(mob)은 한 Bolt를 함께 맡는 작업 무리다. 이 인텐트에는 사람 개발자가 요청자 한 명뿐이라 몹은 하나다.

## 배정

| Bolt | 작업 단위 | 만드는 쪽 | 확인·승인 |
|---|---|---|---|
| B1 | U1 u1-walking-skeleton | aidlc-developer-agent (AI) | 요청자 (뼈대 체크포인트) |
| B2 | U2 u2-ingestion | aidlc-developer-agent (AI) | 요청자 |
| B3 | U3 u3-hierarchy-people | aidlc-developer-agent (AI) | 요청자 |
| B4 | U4 u4-decisions-time | aidlc-developer-agent (AI) | 요청자 |
| B5 | U5 u5-cost | aidlc-developer-agent (AI) | 요청자 |
| B6 | U6 u6-governance | aidlc-developer-agent (AI) | 요청자 (끝나면 범위 판단) |
| B7 | U7 u7-demo | aidlc-developer-agent (AI) | 요청자 (시연 리허설) |
| B8 | U8 u8-reports-analytics | aidlc-developer-agent (AI) | 요청자 |

- 모든 Bolt는 aidlc-developer-agent(AI)가 만든다. 단계에 따라 설계 담당(아키텍트), 품질 담당, 보안 담당 역할이 함께 들어가고 AI 리뷰어가 검토한다.
- 요청자는 각 단계의 승인, 단위 완료 체크포인트, 검증 명령 선택, 실패 처리를 맡는다. 다른 사람의 코드 리뷰나 PR은 병합 조건이 아니다(team.md).
- Bolt는 한 번에 하나씩 차례로 진행한다(Q4). 몹이 하나뿐이라 Bolt 사이의 일정 조율판(Program Board)은 필요 없다.

## 요청자가 준비할 것

| 무엇 | 언제까지 | 쓰는 Bolt |
|---|---|---|
| 기술 스택 결정에 참여 (NFR Design에서 질문) | B1의 설계 단계 중 | B1 |
| Construction 검증 명령 승인 | B1 체크포인트 전 | B1~B8 |
| 데모 기록만 담은 GitHub 시험 저장소 하나와 읽기 전용 토큰(환경 설정 변수 `AIDLC_ATLAS_` 이름으로) | B2 시작 전 | B2 |
| 실제 데이터 모드 시험용 사내 AI-DLC 기록 위치 (저장소에는 넣지 않음) | B7 리허설 전 | B7 |

## Assumptions & Open Questions

None.
