# 바깥 의존 지도 — AIDLC Atlas

> 입력: `bolt-plan.md`, `team-allocation.md`, `inception/contract-design/contract-summary.md`(C14 기록 읽기, C15 Git 호스팅), 이 단계의 `delivery-planning-questions.md`(Q5).
>
> **Bolt**는 작업 단위를 Construction 단계들로 한 번 끝까지 만들어 돌아가는 결과로 끝내는 빌드 묶음이다. 이 문서는 팀(요청자 + AI) 밖에서 와야 해서 Bolt를 막을 수 있는 것을 적는다.

요청자의 답(Q5)대로 **Bolt를 막는 바깥 의존은 없다**. 아래는 요청자가 준비하는 항목과 이미 있는 바깥 서비스다.

| 의존 | 소유 | 걸리는 시간 | 쓰는 Bolt | 늦어지면 |
|---|---|---|---|---|
| GitHub 저장소 `DrakeRHEE/aidlc-atlas`와 GitHub Actions | 요청자 (이미 있음) | — | 모든 Bolt (병합 뒤 푸시), CI Pipeline 단계 | 로컬 검사로 계속하고 푸시는 나중에 |
| Git 호스팅 시험 저장소(데모 기록만) + 읽기 전용 토큰 | 요청자 | 수 분 | B2 (US1.2 시험) | B2의 Git 호스팅 시험만 미루고 로컬 출처로 진행. US1.2는 Must라 B7 전까지 채움 |
| Cloudscape Design System 등 공개 패키지 | 공개 패키지 저장소 | — | B1~B8 | 기술 스택 결정 때 버전을 고정 |
| 실제 사내 AI-DLC 기록(실제 데이터 모드 리허설용, 저장소에 넣지 않음) | 요청자 | 수 분 | B7 | 이 저장소 자신의 기록을 실제 데이터로 리허설 |
| 이 컴퓨터의 하니스 플러그인 설치 기록 (`~/.claude/plugins/installed_plugins.json`) | 이 컴퓨터 | — | B6 | "이 컴퓨터에 설치됨" 표시만 빠짐 |

사내 승인, 다른 팀의 넘겨받기, 외부 API 개통처럼 기다려야 하는 항목은 없다.

## Assumptions & Open Questions

None.
