# 확장 요구 — U5 비용

> 입력: `inception/requirements-analysis/requirements.md`(NFR1 시연 규모), `performance-requirements.md`(설계 한계 규모), `construction/u5-cost/functional-design/rules.md`(BR36.2, BR40.2, BR40.4), U2~U4 `scalability-requirements.md`(NFR1.16~NFR1.19, NFR1.30~NFR1.33, NFR1.41~NFR1.44).

로컬 단일 사용자 앱이다. 여러 사용자·서버 여러 대는 범위 밖이다.

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.49 | 설계 한계 규모 | 인텐트 2,000, 감사 기록 항목 합 20,000, 비용이 든 단계 완료 4,000, 가장 큰 인텐트 클론 30에서 NFR1.45·NFR1.46을 지킨다. 순위는 20개씩, `/cost/intents`는 50개씩만 돌려준다 | 성능 시험이 이 규모의 합성 스냅샷을 씀 |
| NFR1.50 | 메모리 | 설계 한계 규모에서 U5가 더하는 메모리(StageCost + 인텐트 묶음) 20MB 이하. 근거: StageCost는 최대 4,000개이고 하나에 몫 몇 개(수백 바이트). 모델·에이전트 이름은 스냅샷 글자를 참조만 한다 | 메모리 시험(`--expose-gc`, gc 뒤 세 번 최소값). 최악 가정 점검: 감사 기록 20,000개가 모두 비용 있는 단계 완료여도 StageCost 20,000개 × 몫 몇 개로 20MB 안(시험 한 개) |
| NFR1.51 | 캐시 한 벌 | 비용 묶음은 열쇠(snapshotId, 계층 상태)당 한 벌만 두고, 열쇠가 바뀌면 이전 묶음을 통째로 버린다(U4 NFR1.44와 같음) | 단위 시험: 두 번째 스냅샷 뒤 이전 묶음 참조 없음(WeakRef) |

## Assumptions & Open Questions

None.
