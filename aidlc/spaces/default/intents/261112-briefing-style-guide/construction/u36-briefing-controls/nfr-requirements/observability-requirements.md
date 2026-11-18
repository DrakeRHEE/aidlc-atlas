# 관측 요구 — U36 u36-briefing-controls

> 입력: 이 단위 기능 명세 5절(로그 줄 일곱), `inception/requirements-analysis/requirements.md` FR4.6·NFR2, project.md Forbidden(원문·응답 원문 로그 금지), 지금 로그 줄(`briefing-job-started`·`briefing-job-done`·`briefing-job-joined`·`briefing-cache-*`·`briefing-fake-enabled`)
>
> 로컬 앱이라 알림·대시보드는 없다. 관측은 서버 로그 줄(JSON 한 줄)과 화면의 숫자다.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.369 | **새 로그 줄 일곱과 그 필드.** 아래 표 그대로이고, 이 밖의 필드는 없다(NFR2.365). | 로그 시험: 줄마다 키 목록 일치 |
| NFR6.369 | **막힘과 셈이 보인다.** 막힘마다 `briefing-blocked` 한 줄, 장부 쓰기 실패·초기화·시계 당김마다 한 줄이다. 기존 `briefing-job-done`의 결과 코드와 함께 보면 '왜 안 보냈는지'와 '몇 번 보냈는지'를 로그만으로 알 수 있다. | 서비스 시험: 갈래마다 줄 1개 |
| NFR10.364 | **화면의 횟수.** 실제 모드와 흉내의 GET·미리보기는 usage(used, limit, periodDays, 막혔을 때 nextAt)를 싣는다. 카드 경고와 미리보기 모달은 이 숫자를 그대로 보인다. | 화면 시험: 숫자 그대로, ko·en |

| 줄 | 수준 | 필드 |
|---|---|---|
| `briefing-blocked` | info | scopeKind, lang, code |
| `briefing-preview` | debug | scopeKind, lang, facts, estimatedInputTokens |
| `briefing-consent-recorded` | info | packSchemaVersion, routing |
| `briefing-usage-write-failed` | error | errorName, code |
| `briefing-usage-reset` | warn | reason |
| `briefing-usage-clock` | warn | pulled |
| `briefing-samples-unreadable` | warn | errorName 또는 reason |
