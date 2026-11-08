# 확장 설계 — U20 추적 사슬 트리

> 입력: `nfr-requirements/scalability-requirements.md`(NFR1.204~NFR1.205).

- 2,000 인텐트 규모: 판정은 읽기 시점 1회·응답 시점 O(1) — 기존 `trace-scale` 시험이 그대로 덮는다(NFR1.204).
- 200개 상한 경계(NFR1.205, 검토 m3로 구분): 상한 자체(`listTrace`의 `all.slice(0, MAX_TRACE_FILES)` — 정렬 뒤 앞 200개라 **사전순으로 뒤인 파일이 잘린다**)는 기존 record-reader 시험이 덮는다. 이 단위의 시험은 두 층이다 — (a) 순수 함수: "코드 생성 파일이 없는 집합 → not-yet"(잘림·실패의 결과 상태 고정), (b) `readIntentTrace` 수준 fixture 1개: 코드 생성 파일이 201번째로 밀려 실제로 잘린 입력에서 판정이 not-yet이 됨(상한→판정 연결 확인).

## Assumptions & Open Questions

- 없음.
