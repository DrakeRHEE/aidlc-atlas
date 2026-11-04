# 성능 요구 — U5 비용

> 입력: `inception/requirements-analysis/requirements.md`(NFR1: 대시보드 3초, 화면 이동 1초), `construction/u5-cost/functional-design/rules.md`(BR36~BR42), `construction/u5-cost/functional-design/functional-spec.md`(W22~W25), U1~U4 `performance-requirements.md`(NFR1.1~NFR1.44, 그대로 유효).
>
> 측정 조건: U4와 같다. **시연 규모** = 데모 데이터 + 이 저장소 자신의 기록. **설계 한계 규모** = 시험 안에서 만든 합성 기록(인텐트 2,000개, 감사 기록 항목 합 20,000개 — U2 NFR1.10·NFR1.16 기준선과 같음 — 그중 비용이 든 STAGE_COMPLETED 4,000개, 가장 큰 인텐트에 클론 30개). 캐시 있음/없음은 같은 snapshotId·계층 상태의 두 번째 요청 / 첫 요청. GitHub Actions에서는 시간 판정에 2배 여유.

| ID | 요구 | 목표 | 확인 방법 |
|---|---|---|---|
| NFR1.45 | `GET /cost/summary`(모든 level, 기간 있음/없음) | 설계 한계 규모: 캐시 있음 200ms, 없음 800ms 이내. 캐시 없음은 U3 계층 보기(U3 기준 300ms) + 비용 묶음 만들기(500ms, NFR6.45의 경고 기준) 합이다 | 통합 시험 |
| NFR1.46 | `GET /cost/intents`(키 50개) | 설계 한계 규모: 캐시 있음 100ms, 없음 800ms 이내(묶음 만들기 포함) | 통합 시험 |
| NFR1.47 | 비용 화면(`/cost`)이 열려 합계·표·순위·막대가 모두 보임, 기간·범위를 바꾼 뒤 다시 보임 (FR4.7 이동 1초) | 시연 규모 1초 이내 | 끝-끝 시험 |
| NFR1.48 | 다른 화면의 비용 칸은 따로 불러와 그 화면의 첫 표시(U3 대시보드 3초, 이동 1초)를 늦추지 않는다 | 비용 응답이 늦어도 U3 숫자·목록은 먼저 보임 | 화면 시험(비용 응답을 늦춘 가짜 API) |

## Assumptions & Open Questions

None.
