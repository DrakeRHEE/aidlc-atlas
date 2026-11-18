# 관측 설계(인프라) — U36 u36-briefing-controls

> 입력: `nfr-design/observability-design.md`(OD-1 여덟 줄, OD-2), 팀 관행(로컬 앱, 운영 단계 없음 — 관측 도구·알림 없음)

## 1. 어디서 보나

- **서버 로그(표준 출력, JSON 한 줄)**
  - 새 줄 여덟(OD-1)과 기존 `briefing-job-*`다. 사람이 터미널이나 로그 파일에서 본다.
  - 모든 줄은 숫자와 코드만 담는다(project.md Forbidden).
- **화면**
  - 미리보기 모달과 카드 경고의 '이번 기간 생성 {used}/{limit}회', 막혔을 때 '다음 생성은 {nextAt} 이후'다.
  - 카드 머리의 추정 비용도 화면에서 본다(U35).
- **앱 데이터 폴더**: `briefing-usage.json`의 시각 목록이다. 사람이 열어 볼 수 있다. 시각만 있고 범위나 글자는 없다.

## 2. 알림·대시보드

없다. 로컬 앱이고 운영 단계가 없다(team.md Deployment). 비용의 윗선은 횟수 상한이 지킨다(하루 20회 기본, 최악 표는 NFR10.361).

## 3. 사람이 확인할 때

| 묻는 것 | 보는 곳 |
|---|---|
| 왜 안 보냈나 | `briefing-blocked`(code) 또는 `briefing-send-aborted`(reason) |
| 몇 번 보냈나 | 화면 usage, `briefing-usage.json` 길이 |
| 장부가 이상한가 | `briefing-usage-reset`, `briefing-usage-clock`, `briefing-usage-write-failed` |
| 샘플이 왜 안 보이나 | `briefing-samples-unreadable` |
| 동의는 언제 했나 | 설정 화면의 '동의함 · {시각}', `briefing-consent-recorded` |
