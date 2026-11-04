# 관측 설계 — U4 의사결정과 시간

> 입력: `construction/u4-decisions-time/nfr-requirements/observability-requirements.md`(NFR6.38~NFR6.40), `security-design.md`(NFR2.27 로그 모양), U1~U3 `nfr-design/observability-design.md`.

| 요구 | 로그·상태 설계 |
|---|---|
| NFR6.38 느린 이벤트 만들기 | `buildTimeline` 앞뒤로 `performance.now()`. 500ms 넘으면 `warn { event: 'timeline-slow', entries, events, ms }`, 아니면 `debug { event: 'timeline-built', entries, events, ms }`. intentKey·경로·원문 없음 |
| NFR6.39 읽지 못한 manifest | record-reader가 BR34.3 실패를 U2 `ReadIssue(unreadable-file)`로 더한다 → `/status`의 `unreadableLines`에 자동으로 들어감 |
| NFR6.40 이벤트 상태 | `/intents/{key}/events` 응답 `meta.brokenDispositions`(JSON이 깨진 승인 수), `meta.unplacedEvents`(단계를 못 정했거나 만들다 실패한 항목 수). 화면은 0보다 크면 피드 머리에 '단계를 정하지 못한 기록 N건, 읽지 못한 지적 처리 M건' |

## 시험 방법

- 로거를 메모리 스트림으로 바꿔 `event`별 줄을 모은다(U1~U3 도우미).
- 개인 정보 시험에 U4 경로(찾기 q, 산출물 path, 인텐트 상세)를 더한다(NFR2.27).

## Assumptions & Open Questions

None.
