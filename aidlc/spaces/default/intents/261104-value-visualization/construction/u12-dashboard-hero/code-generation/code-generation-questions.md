# Code Generation Plan Approval

AI-DLC writes this file when it asks you to approve the plan. To answer here
instead of in chat, write your answer after `[Answer]:` and tell me in chat when you are done.

## Plan Approval

Approve the code plan for u12-dashboard-hero?

- Builds: 대시보드 맨 위 핵심 지표 넷(사람 차례·비용·사람 결정 추적률·자동화율, 8주 스파크라인, 표로 보기)과 서버 계산(`GET /metrics/hero`, ValueMetrics, 캐시), 온보딩 안내 카드(시연 시작 버튼 포함), 지난 카드·표는 그 아래로
- Touches: `src/server/u8-reports-analytics/value-metrics/`(새)·`routes.ts`·`register.ts`, `src/server/u4-decisions-time/index.ts`, `src/server/u5-cost/{index.ts, ledger/weekly.ts}`, `src/shared/contr...
- Tests: 새 시험 파일 약 15개 90여 개(순수 계산·주 경계·캐시·경로·U4·U5 문·화면, 경로 기준 셋 95%), 성능 시험 1개 파일(인텐트 2,000개 생성기), 끝-끝 1개 파일(핵심 지표·안내 카드·axe 라이트·다크·CSP), 기존 시험은 값만 고침(확인 수 유지)
- > 입력: `construction/u12-dashboard-hero/functional-design/{entities.md, rules.md BR88.1~BR89.4, functional-spec.md, frontend-components.md 6·7절}`, `nfr-requirements/`(NFR1.21~NFR11.22), `nfr-design/...
- >
- Already changed before you approved (6 files): test-results/u8-reports-analytics-repor-46d07-nt-outside-AC5-3-1-NFR2-45--chromium/atlas-summary-2026-10-01_2026-10-31.pdf, test-results/u8-reports-analytics-repor-46d07-nt-outside-AC5-3-1-NFR2-45--chromium/atlas-summary-2026-10-01_2026-10-31.png, test-results/u8-reports-analytics-repor-4dce4-hin-300-ms-AC5-3-1-AC5-3-2--chromium/atlas-summary-2026-10-01_2026-10-31.md, test-results/u8-reports-analytics-repor-b8f2e--afterwards-BR63-1-NFR2-45--chromium/atlas-summary-2026-10-01_2026-10-31.png, tests/u7-demo/web/guide.test.tsx, tests/u7-demo/web/scenes.test.ts.

Full plan: aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:1a418f87a2d96463623e8100c61f56a6cd140eb492c441ebeea84f8d551f738b
[Planned Source]: 3e0e98be43cb189ef77f5fef769b7c06e51a5990f68f2c6f00a99434428e5d22

- A. Approve Plan
- B. Request Changes
- C. I'll edit the files

[Answer]: A. Approve Plan
