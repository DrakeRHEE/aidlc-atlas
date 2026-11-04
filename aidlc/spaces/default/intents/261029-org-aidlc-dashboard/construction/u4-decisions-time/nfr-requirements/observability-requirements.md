# 관측 요구 — U4 의사결정과 시간

> 입력: `inception/requirements-analysis/requirements.md`(NFR6), `construction/u4-decisions-time/functional-design/rules.md`(BR26.9, BR34.3), U1~U3 `observability-requirements.md`(그대로 유효), `security-requirements.md`(NFR2.27).

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR6.38 | 인텐트 이벤트 만들기(W17)가 500ms를 넘으면 warn 한 줄 `timeline-slow`(항목 수, 이벤트 수, 걸린 시간만). 그보다 빠르면 debug 한 줄 `timeline-built` | 시험: 로그 줄 형식, 원문·경로 없음 |
| NFR6.39 | 읽지 못한 source-manifest.json(BR34.3)은 U2 읽지 못한 기록 수(`/status`의 `unreadableLines`)에 하나로 센다 | 통합 시험 |
| NFR6.40 | 지적 처리 JSON이 깨진 승인 수와 단계를 못 정한 이벤트 수를 `/intents/{key}/events` 응답 `meta.brokenDispositions`·`meta.unplacedEvents`로 보인다(화면은 0보다 크면 피드 머리에 한 줄) | 통합 시험 |

## Assumptions & Open Questions

None.
