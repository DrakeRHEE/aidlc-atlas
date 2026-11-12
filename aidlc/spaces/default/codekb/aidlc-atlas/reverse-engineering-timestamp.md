# Reverse Engineering Timestamp

## Run Record

- Date: 2026-11-12
- Commit: 6efaec825859a346bd99a467ef7acf0b678516d7
- 실행 종류: 전체 재스캔(full rescan). 기존 저장소 내용은 옮기지 않고 이번 실행 결과만으로 아홉 개 산출물을 새로 만들었다.
- 수행: aidlc-developer-agent 혼자 스캔과 종합을 했다(Collaborators off). 개발자 스캔 인계: `aidlc/spaces/default/intents/261112-briefing-style-guide/inception/reverse-engineering/developer-scan.md`
- 스냅샷 경로: `./`(저장소 전체). 프로젝트의 시험·빌드·프로그램은 실행하지 않았다.
- 범위 판단: 저장소 전체를 다 깊이 읽지는 않았으므로 `kind: partial`이다. 서버 기반부(진입·HTTP·기록 읽기·스냅샷·다시 읽기·u1·u2), 웹 셸·시각 키트·빈 상태·데이터 훅·모든 화면 단위의 `register.ts`, 빌드·시험 설정, 묶음 검사, CI는 깊이 확인했다. 조정자 요청에 따라 이전 저장소가 깊이 확인했던 순수 판정·등록 파일 9개(u6 채택 판정, u4 플러그인 단계 귀속, 간트 묶음, u9 추적 상태, u8 플러그인 확산, 탐색기 패널 저장소, 분할 패널 주인 규칙, u3 슬롯 틀, 기록 모양 계약)도 본문까지 읽어 범위에 넣었다. 해당 구성 요소 8개는 이 파일들에 한해 깊이 확인했고, 나머지 파일은 훑기만 했다. 나머지 단위 폴더 안쪽, 시험 본문, ESLint 설정 대부분, README, `demo/`는 훑기만 했다.
- 빼낸 것: `node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`, `.claude/`, `aidlc/`, `.mcp.json`의 AI-DLC 항목, `aidlc.settings*.json`

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: 261112-briefing-style-guide
fingerprint: f3068bf5eb2fee87391dc2b3cb1d3606d39734d1
analyzed:
  paths:
    - .github/workflows/ci.yml
    - package.json
    - tsconfig.json
    - tsconfig.server.json
    - tsconfig.web.json
    - vite.config.ts
    - vitest.config.ts
    - playwright.config.ts
    - .prettierrc
    - .prettierignore
    - scripts/check-bundle.mjs
    - scripts/check-bundle.d.mts
    - scripts/build.mjs
    - scripts/dev.mjs
    - src/server/main.ts
    - src/server/config.ts
    - src/server/log.ts
    - src/server/http/
    - src/server/record-reader/
    - src/server/snapshot/
    - src/server/reread/
    - src/server/u1-walking-skeleton/
    - src/server/u2-ingestion/
    - src/server/app-settings/index.ts
    - src/server/app-settings/secret-guard.ts
    - src/server/source-registry/normalize.ts
    - src/server/u3-hierarchy-people/cache.ts
    - src/server/u3-hierarchy-people/register.ts
    - src/server/u4-decisions-time/index.ts
    - src/server/u4-decisions-time/routes.ts
    - src/server/u4-decisions-time/content.ts
    - src/server/u5-cost/index.ts
    - src/shared/contracts/common.ts
    - src/shared/contracts/index.ts
    - src/shared/time-rules/index.ts
    - src/web/main.tsx
    - src/web/index.html
    - src/web/api/
    - src/web/app-shell/App.tsx
    - src/web/app-shell/registry.ts
    - src/web/app-shell/router.ts
    - src/web/app-shell/ShellLayout.tsx
    - src/web/app-shell/shell-context.tsx
    - src/web/app-shell/top-bar.css
    - src/web/app-shell/visual/colors.ts
    - src/web/app-shell/visual/theme-values.ts
    - src/web/app-shell/visual/semantic-colors.css
    - src/web/app-shell/visual/index.ts
    - src/web/app-shell/visual/EmptyStateKit.tsx
    - src/web/app-shell/empty-states/LazyEmptyState.tsx
    - src/web/app-shell/empty-states/EmptyStates.tsx
    - src/web/u1-walking-skeleton/register.ts
    - src/web/u2-ingestion/register.ts
    - src/web/u3-hierarchy-people/register.ts
    - src/web/u4-decisions-time/register.ts
    - src/web/u5-cost/register.ts
    - src/web/u6-governance/register.ts
    - src/web/u7-demo/register.ts
    - src/web/u8-reports-analytics/register.ts
    - src/web/u9-traceability/register.ts
    - src/web/u10-value-insights/register.ts
    - src/web/u3-hierarchy-people/use-request.ts
    - src/web/u4-decisions-time/slots/use-load.ts
    - src/web/u6-governance/slots/use-load.ts
    - src/web/u9-traceability/api.ts
    - src/web/u5-cost/charts/use-chart-request.ts
    - src/web/u8-reports-analytics/chart-request.ts
    - src/web/u8-reports-analytics/use-report-request.ts
    - src/server/u6-governance/adoption/judge.ts
    - src/server/u4-decisions-time/timeline/plugin-attribution.ts
    - src/web/u4-decisions-time/timeline/gantt-groups.ts
    - src/server/u9-traceability/trace-state.ts
    - src/server/u8-reports-analytics/plugin-spread.ts
    - src/web/u1-walking-skeleton/explorer-panel-state.ts
    - src/web/app-shell/split-panel-owner.ts
    - src/web/u3-hierarchy-people/slots.tsx
    - src/shared/contracts/records.ts
  components:
    - server-entry
    - http-boundary
    - record-reader
    - snapshot
    - reread-manager
    - server-u1-walking-skeleton
    - server-u2-ingestion
    - web-api-client
    - app-shell
    - visual-kit
    - empty-states
    - web-data-hooks
    - vite-config
    - vitest-config
    - check-bundle
    - ci-workflow
    - server-u4-decisions-time
    - server-u6-governance
    - server-u8-reports-analytics
    - server-u9-traceability
    - shared-contracts
    - web-u1-walking-skeleton
    - web-u3-hierarchy-people
    - web-u4-decisions-time
shallow:
  paths:
    - src/server/app-settings/
    - src/server/source-registry/
    - src/server/u3-hierarchy-people/
    - src/server/u4-decisions-time/timeline/
    - src/server/u5-cost/
    - src/server/u6-governance/
    - src/server/u7-demo/
    - src/server/u8-reports-analytics/
    - src/server/u9-traceability/
    - src/server/u10-value-insights/
    - src/shared/contracts/
    - src/shared/time-rules/
    - src/web/app-shell/
    - src/web/u1-walking-skeleton/
    - src/web/u2-ingestion/
    - src/web/u3-hierarchy-people/
    - src/web/u4-decisions-time/
    - src/web/u5-cost/
    - src/web/u6-governance/
    - src/web/u7-demo/
    - src/web/u8-reports-analytics/
    - src/web/u9-traceability/
    - src/web/u10-value-insights/
    - scripts/make-demo-audit.mjs
    - eslint.config.js
    - tests/
    - README.md
    - demo/
```
