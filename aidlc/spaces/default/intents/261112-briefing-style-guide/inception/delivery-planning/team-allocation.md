# 담당 배정 — 상황 브리핑과 화면 스타일 규격

> 입력: `bolt-plan.md`(Bolt 1~17), `inception/units-generation/unit-of-work.md`(U30~U46), `inception/practices-discovery/team-practices.md`(1인 개발, PR·다른 사람의 리뷰를 병합 조건으로 두지 않음, 단위마다 승인 게이트와 `npm run verify`), `inception/requirements-analysis/requirements.md`.
>
> **Bolt**는 작업 단위 하나를 설계부터 코드 생성까지 한 번 통과시켜 돌아가는 결과로 끝내는 전달 조각이다. 이 계획에서는 Bolt 하나가 단위 하나다. **mob**(몹)은 같은 작업을 함께 맡는 사람·에이전트의 묶음이다. 범위 `classic`에는 팀 구성 단계가 없으므로, 모든 Bolt를 AI 개발 에이전트(aidlc-developer-agent) 하나가 맡고 요청자가 각 단계의 승인 게이트에서 결정한다. 팀이 하나라 Program Board(여러 팀의 Bolt를 한 판에 놓는 계획표)는 필요 없다.

## 배정

| Bolt | 단위 | 우선순위 | 맡는 쪽 | 사람의 결정 지점 |
|---|---|---|---|---|
| 1 | U30 u30-shared-helpers | Must | aidlc-developer-agent | 단계 승인, 단위 체크포인트 |
| 2 | U32 u32-anomalies | Must | aidlc-developer-agent | 단계 승인(임계값·심각도 FD), 체크포인트 |
| 3 | U31 u31-read-robustness | Must | aidlc-developer-agent | 단계 승인(상한·N 값 FD), 체크포인트 |
| 4 | U33 u33-briefing-thread | Must | aidlc-developer-agent | 단계 승인(해시 규칙·숫자 추출 FD), 체크포인트 |
| 5 | U34 u34-briefing-privacy | Must | aidlc-developer-agent | 단계 승인(허용 목록·상한 FD), 체크포인트 |
| 6 | U35 u35-bedrock-client | Must | aidlc-developer-agent | 단계 승인(클라이언트 선택·effort·상한·단가 원천 — NFR Design 실측), 의존 추가 승인, 체크포인트 |
| 7 | U37 u37-style-foundation | Must | aidlc-developer-agent | 단계 승인(토큰 파일 이름·새 색 값 FD), 허용 목록에 더할 때 요청자 승인(팀 관행 Q7 A), 체크포인트 |
| 8 | U38 u38-shared-components | Must | aidlc-developer-agent | 단계 승인(카드 높이·델타 기준 FD), 체크포인트 |
| 9 | U36 u36-briefing-controls | Must | aidlc-developer-agent | 단계 승인(동의 재요청 조건·계정 표기·샘플 범위 FD), 체크포인트 |
| 10 | U39 u39-screens-shell-dashboard | Should | aidlc-developer-agent | 단계 승인, 체크포인트 |
| 11 | U40 u40-screens-intent-detail | Should | aidlc-developer-agent | 단계 승인, 체크포인트 |
| 12 | U41 u41-screens-reports-cost | Should | aidlc-developer-agent | 단계 승인(히트맵 단계 FD), 체크포인트 |
| 13 | U42 u42-screens-lists-settings | Should | aidlc-developer-agent | 단계 승인(입력란 폭 FD), 체크포인트 |
| 14 | U43 u43-space-status-glossary | Should | aidlc-developer-agent | 단계 승인("막힘"·용어 목록 FD), 체크포인트 |
| 15 | U46 u46-empty-states | Could | aidlc-developer-agent | 단계 승인(자리 목록 FD), 체크포인트, 뺄지 결정 |
| 16 | U45 u45-briefing-export-diff | Could | aidlc-developer-agent | 단계 승인, 체크포인트, 뺄지 결정 |
| 17 | U44 u44-org-briefing | Could | aidlc-developer-agent | 단계 승인, 체크포인트, 뺄지 결정 |

## 사람이 맡는 일

- **요청자**: 모든 단계 승인, 단위 체크포인트(또는 Construction에 들어갈 때 자동 진행을 고르면 그 권한), 새 실행 의존 승인(U35), 정적 시험 허용 목록 추가 승인(U37), Build and Test의 실제 Bedrock 호출 직전 승인과 사실 묶음 고르기, `v0.5.0` 태그.
- **요청자가 미리 준비할 것**: `bedrock:InvokeModel`만 가진 전용 AWS 프로필(지정 모델·추론 프로필 ARN). README 안내는 U35가 쓰고, 프로필은 Build and Test의 실제 호출 전에 있어야 한다(external-dependency-map.md).

## 검토 담당

- 각 단계의 검토는 기존 검토 에이전트가 맡는다(제품 리드, 아키텍처 검토자). 코드 생성의 검토 기준은 각 단계의 정의를 따른다.
