# 관측 요구 — U33 u33-briefing-thread

> 입력: `construction/u33-briefing-thread/functional-design/{functional-spec,rules}.md`(BR335, BR336, BR337.2), `security-requirements.md`(NFR2.334), 팀 관행 Deployment(운영 환경 없음), U31 로그 줄 표 방식.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR6.338 | 서버 로그에 고정 이름의 줄을 남긴다. `briefing-job-started`(범위 종류, 언어, 사실 수, keyId 앞 8자), `briefing-job-done`(결과: done·failed, 코드, 버린 수, ms), `briefing-job-joined`(범위 종류, 언어), `briefing-cache-discarded`(이유 이름), `briefing-cache-write-failed`(오류 이름), `briefing-fake-enabled`(경고, 시작 때 한 번). 값은 NFR2.334의 목록뿐이다. | 서버 시험(줄 이름·필드 표, 표본 글자 0건) |
| NFR6.339 | 조회(GET)와 캐시 적중은 브리핑 로그 줄을 남기지 않는다(1초마다 조회하므로). 앱 전체의 요청 로그(`http/app.ts`의 `request` debug 줄)는 지금 규칙 그대로이고 이 요구의 대상이 아니다. | 서버 시험(GET 10번 → `briefing-*` 이름의 줄 0개) |
| NFR6.340 | 화면은 상태를 보인다. 만드는 중, 실패 코드, 버린 수, 데이터 바뀜, 생성 시각·모델(가짜는 fake). | 화면 시험 |
