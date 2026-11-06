# 인프라 명세 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-design/{performance-design.md, security-design.md, scalability-design.md, reliability-design.md, observability-design.md, logical-components.md}`, `construction/u13-cost-report-charts/functional-design/functional-spec.md`, `inception/domain-design/components.md`(CostLedger·ValueMetrics·CostScreens·ReportsScreens — 같은 Node 프로세스), `inception/contract-design/contract-summary.md`(C20~C23, C28), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`), 지금 코드 `src/server/main.ts`, `src/server/u8-reports-analytics/register.ts`.

## 배포 대상

새 인프라는 없다. U13은 지금 앱(npm 패키지 하나, Node 프로세스 하나, `127.0.0.1`)에 읽기 경로 셋과 지연 불러오기 화면 조각 둘을 더한다.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`(빌드 + 실행), 바인딩 `127.0.0.1:4780`(바뀌지 않음) |
| 새 서버 경로 | `GET /api/v1/cost/daily`(U5), `GET /api/v1/reports/trend`, `GET /api/v1/reports/activity`(U8) — 읽기만, no-store |
| 서버 메모리 | trend·activity 캐시 각 최근 8개(지난 기간만), AuditTimeSlot(WeakMap<Snapshot> — 스냅샷이 바뀌면 지난 것은 저절로 놓임) |
| 정적 자원 | Vite 빌드 묶음(같은 출처 `/assets`), 새 지연 조각 `cost-charts`·`report-charts` |
| CSP | 바뀌지 않음(Cloudscape 차트는 SVG, 외부 자원 없음) |
| 비밀 값 | 없음 |
| 새 실행 의존 | 없음 |

## 연결

`src/server/main.ts`는 바뀌지 않는다 — `createU8`이 이미 U4·U5·U3·reportPeriod를 받는다. `createU8` 안에서 AuditTimeSlot 하나를 만들어 ReportsAnalytics와 ValueMetrics에 주입하고, ValueMetrics에 `directory`·`reportPeriod`·(교차 타입으로 넓힌) `decisions`·`cost`를 넘긴다. U5는 `createU5`의 경로 플러그인에 `/cost/daily`가 더해진다.

## 바뀌는 파일 (빌드·연결 쪽)

`vitest.config.ts`(include·경로 기준·value-metrics 소유자), `vite.config.ts`(`cost-charts`·`report-charts` 그룹), `scripts/check-bundle.mjs`(두 조각 검사·한도 상수)와 그 시험, `src/server/u8-reports-analytics/register.ts`(AuditTimeSlot 주입, ValueMetrics에 directory·reportPeriod), `src/server/u5-cost/routes.ts`(`/cost/daily`). `main.ts`·`ci.yml`은 그대로 — 넓히는 문 타입은 `ValueMetricsOptions.decisions: DecisionsDoor & HeroDecisionsDoor`, `cost: CostDoor & HeroCostDoor`이고, 코드 생성 첫 단계에서 `npm run typecheck`로 `main.ts` 무수정 상태의 타입 통과를 확인한다.

## 환경 차이

로컬 한 환경뿐이다. 샘플·실제 모드 모두 같은 계산. 끝-끝 시험은 샘플 모드만 쓰고 출처를 바꾸지 않는다(정리할 것 없음). 규모 시험은 메모리 안 스냅샷(synthWorld)만 쓴다.

## 되돌리기

문제가 생기면 직전 `main` 커밋(U9, bf804af)을 체크아웃해 같은 `npm start`로 띄운다(team.md). 저장 데이터 형식이 바뀌지 않아 되돌릴 데이터가 없다.
