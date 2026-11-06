# 관측 요구사항 — U9 요구사항 추적

> 입력: `construction/u9-traceability/functional-design/{rules.md BR92.1~BR92.3, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1, NFR2 로그에 개인정보·값 없음), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`(http-boundary 로그), `src/server/u5-cost/index.ts`(느린 만들기 warn 줄 방식), team.md Deployment(로컬 실행만, 지표 수집·경보 없음).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.37 | 경로 로그: 지난 http-boundary 규칙 그대로(경로 틀, 상태, ms). 쿼리 값·intentKey·nodePath 없음 | 경로 시험(로그 대역 글자) |
| NFR6.36 | 추적 읽기 줄: 인텐트 하나 읽기·사슬 만들기가 끝나면 debug 줄 `trace-built`(파일 수, 판정 줄 수, 읽기 문제 수, 걸린 ms), 1초 넘으면 warn `trace-slow`(같은 수). 목록 요약 만들기는 `trace-list-built`(인텐트 수, 걸린 ms), 5초 넘으면 warn `trace-list-slow`(미리 만들기 판정과 같음, 요청자 결정 A에 맞춤). 이름·경로·ID 없음, 수와 시간만. 한도는 시험에서 바꿀 수 있다 | 기능 시험(한도 0이면 줄 하나, 수만 있음) |
| NFR6.37 | 409 재시도가 다 떨어지면 info 줄 `trace-retry-exhausted`(지난 U8 방식) | 경로 시험 |
| NFR6.38 | 성능 회귀는 `npm run verify` 안의 node 규모·응답 시험과 끝-끝 시간 시험이 매번 잡는다. GitHub Actions(`CI=true`)에서는 한도 두 배 | `npm run verify`, CI |
