# CI/CD 파이프라인 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-design/{performance-design.md, security-design.md, reliability-design.md, observability-design.md, scalability-design.md, logical-components.md}`, `construction/u13-cost-report-charts/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, `construction/u9-traceability/infrastructure-design/cicd-pipeline.md`(파이프라인 그대로), `.github/workflows/ci.yml`, `package.json` `verify`.

## 1. 파이프라인은 그대로

새 job·비밀 값·권한이 없다. 로컬 `npm run verify`가 병합 전 검사, 푸시 뒤 GitHub Actions가 Node 22·24에서 같은 `verify`를 다시 돈다(team.md). `ci.yml`을 고치지 않는다.

## 2. `npm run verify` 안에서 새로 도는 검사

| 검사 | `verify` 단계 | NFR |
|---|---|---|
| ESLint: 지난 U8 `calc/**`(시계 금지)·서버 블록이 `calc/inputs.ts`에 걸림, 웹 단위 경계 | lint | NFR11.41, NFR5.41 |
| 경계 린트 시험 (가)~(다) | test | NFR11.41 |
| daily 계산·경로(열린 끝·clipped·366일 400·모르는 key 404·no-store), weekly 결과 그대로(지난 U12 시험) | test + `ledger/**` 95% | NFR1.43, NFR2.41, NFR7.41 |
| calc/inputs 옮김 회귀(지난 U8 시험 전부), AuditTimeSlot 섞이지 않음 | test + `calc/**` 95% | NFR7.41 |
| trend·activity 계산(센트 비교·직전 자료 없음·REPORT_MIN_DATE·서머타임·콜카타·카트만두), 캐시(지난 기간만·풀린 키·now 이동), 경로(humanOnly 200·400, 409) | test + `value-metrics/**` 95% | NFR1.41, NFR1.42, NFR6.41, NFR6.43, NFR8.41 |
| 규모 시험 `charts-scale.test.ts`(trend 1.5초·100ms, activity 500ms·50ms, daily 200ms) | test | NFR1.41~NFR1.43 |
| 화면 시험(도넛 조각·증감 글자·히트맵 함수 95%, 부품, 세 비용 상태, 지연 실패) | test | NFR3.41, NFR3.42, NFR6.42 |
| 설정 시험(u13 include, 경로 기준 17) | test | NFR9.41, NFR9.42 |
| 끝-끝 `charts.spec.ts`(차트 1초, 그리기 100ms, 키보드, axe 라이트·다크, CSP 0건) + 지난 끝-끝(시연 장면 5) | test:e2e | NFR1.44, NFR1.45, NFR3.41, NFR2.43 |
| 진입 묶음 한도 + 차트 조각 둘 검사(정확히 하나, dynamicImports로만, JS+CSS 경로 한도) | check:bundle | NFR10.41, NFR10.42 |

- 순서: 코드 생성 첫 단계에서 `vitest.config.ts`(include·경로 기준 셋·value-metrics 소유자)와 U13 전 진입 묶음 측정.
- 규모 시험은 beforeAll 180초, 시험마다 60초. 코드 생성 뒤 `npm run verify` 전체 소요 시간을 한 번 재서 코드 요약에 남기고, CI 한도 30분의 절반(15분)을 넘으면 알린다.
- U11 끝-끝 axe 시험(`detail-tabs.spec.ts:229`)이 CI Node 22에서 30초 시간 초과로 한 번 실패한 일(fix-forward 대상)은 U13 코드 생성의 첫 단계에서 **별도 커밋**으로 고친다: 지금 소요 시간을 재서 기록하고, 라이트·다크 두 번 도는 시험이면 둘로 나누는 쪽을 먼저 보고, 아니면 `test.setTimeout`을 잰 값의 두 배로 늘린다(확인 내용은 그대로, 이유는 커밋 메시지와 코드 요약에).

## 3. 실패 때

로컬 `verify`가 실패하면 커밋하지 않는다. CI만 실패하면 다음 Bolt 전에 고친다(fix-forward). 시간 한도는 `process.env.CI === 'true'`면 두 배.
