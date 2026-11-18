# 관측 설계 — U36 u36-briefing-controls

> 입력: `nfr-requirements/observability-requirements.md`(NFR2.369, NFR6.369, NFR10.364), 기능 명세 5절, 지금 코드(`service.ts` `logLine` 119~179, U35 `safeErrorName`)

## OD-1. 로그 줄과 내는 곳

| 줄 | 수준 | 필드 | 내는 곳 |
|---|---|---|---|
| `briefing-blocked` | info | scopeKind, lang, code | `generate`의 (8)~(10), `preview`의 막힘 |
| `briefing-preview` | debug | scopeKind, lang, facts, estimatedInputTokens | `preview` 통과 |
| `briefing-consent-recorded` | info | packSchemaVersion, routing | 설정 PUT의 동의 기록 |
| `briefing-usage-write-failed` | error | errorName, code | 장부 쓰기·지우기 실패 |
| `briefing-usage-reset` | warn | reason(`broken` 등) | 장부를 처음 읽을 때 깨짐 |
| `briefing-usage-clock` | warn | pulled | `normalize`가 당긴 수 > 0 |
| `briefing-samples-unreadable` | warn | errorName 또는 reason | 샘플 원본을 처음 풀 때 |
| `briefing-send-aborted` | info | scopeKind, lang, reason | `abortBeforeSend`(PD-1a). reason은 disabled·consent·recipient-changed·mode-changed·closed·timeout |

- `briefing-send-aborted`는 NFR 요구의 일곱 줄(NFR2.369)에 더한 여덟째 줄이다. NFR 설계 검토 Major 2에서 '보내기 전에 끝나는 길'을 정하며 생겼다. 필드는 코드뿐이다.

- 필드 목록은 줄마다 상수 배열로 둔다. 시험이 키 목록을 그 배열과 대조한다.
- 기존 `briefing-job-done`은 그대로다. 나가지 않은 호출이면 `result`가 failed이고 `code`가 credentials나 service-error다. 장부에서 지웠는지는 새 필드로 더하지 않는다. `briefing-usage-*` 줄과 기존 코드로 알 수 있다.

## OD-2. 화면의 숫자 (NFR10.364)

- GET `/briefings`(real·simulated)와 미리보기는 `usage { used, limit, periodDays, nextAt? }`를 싣는다.
- 카드 경고와 미리보기 모달은 이 숫자를 그대로 쓴다. 시각은 화면 언어의 날짜·시각 형식(기존 도우미)이다.
