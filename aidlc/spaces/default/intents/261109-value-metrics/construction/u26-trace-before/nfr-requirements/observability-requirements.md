# 관측 요구 — u26-trace-before

> 입력: `construction/u26-trace-before/functional-design/functional-spec.md`(경계·실측 확인 단계), `inception/requirements-analysis/requirements.md`(NFR2 — 로그 제약), codekb `technology-stack.md`(기존 로그 체계).

이 단위는 새 지표·새 경고·새 추적을 만들지 않는다. 기존 `trace-list-built` 디버그 로그와 느림 경고는 그대로 두고, 판정 확장은 로그 표면을 바꾸지 않는다.

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR2.262 | 로그에 새 개인 정보·기록 원문이 들어가지 않는다 — 판정 관련 로그를 더한다면 열거 값·수만. 실측 확인(기능 명세)의 기록도 요약 수치·열거 값만 남긴다 | NFR2, NFR4 | 로그 문자열 리뷰 |

## Assumptions & Open Questions

- 없음.
