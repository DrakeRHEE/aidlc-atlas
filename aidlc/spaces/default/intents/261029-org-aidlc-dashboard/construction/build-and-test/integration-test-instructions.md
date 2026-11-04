# 통합 시험 안내 — AIDLC Atlas (Standard)

> 입력: U1~U8 `code-generation/unit-test-instructions.md`, `infrastructure-design/cicd-pipeline.md`, `inception/contract-design/contract-summary.md`(C1~C16), `vitest.config.ts`, `playwright.config.ts`.

## 도구와 설정

- **Vitest** 프로젝트 넷: `server`(Node, 서버·DOM 없는 순수 함수), `web`(jsdom, 화면), `memory`(`--expose-gc` 메모리 시험), `git`(가짜 Git HTTP 서버). 시험 환경은 `ATLAS_DEMO_SELF=off`.
- **Fastify `inject`**: 서버 시험은 실제 라우트를 포트 없이 부른다(C2~C8 응답 모양, 409·400·404).
- **Playwright + axe**(Chromium): `npm run build` 뒤 `npm run serve`(실제 빌드, CSP 적용)를 띄워 화면을 끝까지 누른다.

## 단위 사이 경계와 그것을 확인하는 시험

| 경계 | 계약 | 시험 |
|---|---|---|
| 기록 읽기 → 스냅샷(U1·U2 → U3~U8) | C9, C14 | U2 `reread.test.ts`·`extras.test.ts`, U1 `record-reader.test.ts`, 각 단위 스냅샷 맞추기 409 시험 |
| 계층·사람(U3 → U4~U8) | C2, C11 | U3 `routes-hierarchy.test.ts`, U6·U8이 `listProjects()`를 쓰는 시험 |
| 시간 계산(C12 → U4·U8) | C12 | U4 `time-rules*.test.ts`(기간 함수 포함), U8 `summary.test.ts`·`real-scale.test.ts`(요약 = `/decisions/totals`) |
| 비용(U5 → U7·U8) | C6 | U5 `routes.test.ts`, U7 `featured.test.ts`, U8 `summary.test.ts`(한 번 부름, 조직 줄 합 = 전체) |
| 거버넌스(U6 → U8) | C7, C10 | U6 `status.test.ts`, U8 `analytics.test.ts`(적용률 분모) |
| 시연·샘플 기준 기간(U7 → U8) | C8 | U7 `demo-guide.test.ts`, U8 `period.test.ts` |
| 앱 틀 자리(U1 → U2~U8) | C13 | U1 `app-shell.test.tsx`, 각 단위 화면 시험, 끝-끝 전체 |
| 보안 헤더(U1, U8 완화 한 항목) | NFR2.5, NFR2.45 | U8 `csp.test.ts`, 끝-끝 CSP 위반 감시(`tests/e2e/helpers/csp.ts`) |

## 실행

```bash
npm test                 # 모든 Vitest 프로젝트 + 커버리지(전체 80%, 경로 기준 다섯)
npm run test:e2e         # 모든 단위의 끝-끝(Chromium)
npx vitest run tests/<unit>            # 한 단위만
npx vitest run tests/<unit> --coverage # 한 단위 + 그 단위가 가진 경로 기준만
```

단위 하나만 커버리지로 돌리면 `vitest.config.ts`가 그 단위의 경로 기준만 건다(다른 단위 경로는 그 시험이 다루지 않음). 전체 80% 기준은 늘 걸리므로 단위 실행은 그 기준만으로 종료 1이 될 수 있다 — 그것은 실패한 시험이 아니다.

## 기대 커버리지

- 전체 줄 80% 이상(team.md). 경로 95%: `src/shared/time-rules/**`(U4), `src/server/u5-cost/ledger/**`(U5), `src/server/u6-governance/rules/**`(U6), `src/server/u8-reports-analytics/calc/**`·`src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts`(U8). 값은 낮추지 않는다.

## 시험 데이터

- 샘플 워크스페이스 `demo/workspaces/**`(insights, orders, sandbox, billing)와 생성기 `scripts/make-demo-audit.mjs`. 설계 한계 규모는 시험 안에서 만드는 합성 스냅샷. 실제 사내 데이터는 쓰지 않는다(project.md 금지 규칙).

## Assumptions & Open Questions

None.
