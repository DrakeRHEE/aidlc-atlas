# 관측 요구 — U34 u34-briefing-privacy

> 입력: `construction/u34-briefing-privacy/functional-design/rules.md`(BR345.2, BR347.4), `inception/requirements-analysis/requirements.md`(NFR2, FR4.6), project.md Forbidden(로그에는 토큰 수·비용·결과 코드만), U33 `service.ts`의 `logBriefing` 줄 모양.
>
> 로컬 앱이라 대시보드·경보가 없다. 관측은 서버 로그 줄과 시험이다. 이 단위는 새 로그 줄을 더하지 않는다.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.350 | 로그 줄은 U33 모양 그대로다(NFR2.349). 숫자와 코드만 있고, 이름 글·가명·사람 키·사실 묶음은 없다. 닫힌 쪽 실패(NFR2.347)는 두 가지다. (a) 문이 던지면 서버 오류 처리기의 500 줄(오류 이름·코드)을 쓰고, 사람 문은 고정 오류로 바꿔 던진다. (b) 스냅샷이 계속 다르면 409 응답이고, 새 줄은 없다. 메시지 원문은 남기지 않는다(FR4.6). | U33 로그 시험 녹색, 사람 문 실패 시험(이름 글이 든 메시지로 던짐)의 로그 줄에 그 이름 0건 |
| NFR9.341 | 가명·오래됨 동작은 시험으로 관측한다. 가명표 수(시험용 읽기 전용 값, U33 `entryCount` 방식)와 묶음 만들기 수(`packBuilds`)로 상한·재사용을 본다. 화면이나 로그에는 내보내지 않는다. | 서비스 시험이 시험용 값을 읽음 |
