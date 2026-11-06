## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/infrastructure-design/infrastructure-specification.md > 환경 차이 | 끝-끝 안내 카드 시험의 되돌리기가 "afterAll에서 출처를 지우고 샘플 모드로 되돌리고 임시 폴더를 지운다"까지만 적혀 있다. 지금 U11 `graph-zoom.spec.ts`의 afterAll은 (1) 사람 매핑을 먼저 되돌리고 (2) `dataMode`를 `demo`로 되돌리고 (3) 출처를 전부 지우고 (4) 임시 폴더 삭제를 `finally`에 두어, 앞 단계가 실패해도 폴더는 지운다. 명세에는 `try/finally`가 없고, 언어·테마 같은 설정 복원도 언급이 없다. 이 spec은 `tests/e2e/u12-dashboard-hero/`라 파일 순서상 `u2-ingestion` 이후 spec들보다 앞에서 돌기 때문에, 도중 실패로 실제 모드나 출처가 남으면 뒤 spec의 샘플 모드 가정이 깨진다(U11 리뷰 R-04와 같은 위험). 라이트·다크 axe 검사를 설정의 `theme`을 바꿔서 한다면 테마도 되돌려야 한다. | 명세에 "afterAll은 `try/finally`로 설정(`dataMode`·`theme`·`language`)을 U11 spec과 같은 값으로 되돌리고 출처를 모두 지운 뒤 임시 폴더를 지운다"를 못박는다. 사람 매핑을 건드리면 그것도 되돌린다고 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/infrastructure-design/infrastructure-specification.md > 연결 | "`main.ts`의 옵션 모양이 바뀌면 같은 커밋에서 함께 고친다"는 문장이 조건부라 코드 생성자가 어느 쪽인지 알 수 없다. 지금 `createU8()`의 `U8Options.decisions`는 좁은 `DecisionsDoor`(`view(): { snapshotId, timeline }`), `cost`는 좁은 `CostDoor`(`summary`)이고, `main.ts`는 `u4.runtime.index`와 `u5.ledger`를 그대로 넘긴다. 새 `scopeRuns·scopeEvents`·`weekly`를 쓰려면 이 두 필드의 타입을 넓히거나(교차 타입) 새 옵션을 더해야 한다. 교차 타입으로 넓히면 `main.ts`와 `tests/u8-reports-analytics/fixtures/u8-setup.ts`(실제 U4·U5 인스턴스를 넘김)는 고칠 필요가 없다. 새 옵션을 더하면 둘 다 고쳐야 한다. | 어느 쪽인지 한 줄로 정한다. 예: "`U8Options.decisions`·`cost`를 기존 문과 ValueMetrics 문의 교차 타입으로 넓힌다. `main.ts`·`u8-setup.ts`는 그대로". | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/infrastructure-design/cicd-pipeline.md > 3절 마지막 문장 | "성능 시험 한도는 `process.env.CI === 'true'`면 두 배(지난 U8과 같은 판정)"라고 한다. U8 `scale.test.ts`는 `=== 'true'`이지만 U8 `real-scale.test.ts`와 U4·U5·U2·U3·U10·U11 성능 시험은 값이 있으면 참인 `process.env.CI`를 쓴다. 판정이 단위마다 둘로 갈려 있어 "같은 판정"이 어느 쪽인지 모호하다. GitHub Actions는 `CI=true`를 넣으므로 실제 동작 차이는 없다. | 코드 생성 때 어느 형식을 따를지 한 줄로 적는다. 아니면 "GitHub Actions의 `CI=true`일 때 두 배"로만 쓴다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/infrastructure-design/traceability.json > coverage (NFR1.1, NFR10.3) | 고친 nfr-design 추적에는 `NFR1.1`(N/A)과 `NFR10.3`(U12 몫 6KB를 코드 요약에 적고 넘으면 표로 보기를 지연 불러오기)이 있는데, 인프라 추적에는 둘 다 없다. cicd 2절 표의 `check:bundle` 행은 `NFR10.21`만 인용하며 6KB 측정·기록과 지연 불러오기 대비는 어느 인프라 문서에도 없다. 지금 `scripts/check-bundle.mjs`는 `ENTRY_GZIP_LIMIT = 678,890 + 30,720`으로 강제하고, NFR10.21 설명은 U11 뒤 여유 17,294B를 U12와 U9가 나눠 쓴다고 하므로 여유는 실제로 빠듯하다. | `NFR10.3`을 coverage에 더하고(target은 cicd 2절 `check:bundle` 행), "코드 생성 첫 단계에서 진입 묶음 크기를 한 번 재어 코드 요약에 적는다"를 그 행에 넣는다. `NFR1.1`은 N/A 행으로 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 직접 대조: `src/server/main.ts` 와 `src/server/u8-reports-analytics/register.ts` | `main.ts`는 `createU8({ store, decisions: u4.runtime.index, cost: u5.ledger, governance, directory, reportPeriod, timeZone: u5.ledger.timeZone, logger })`를 호출하고 `createU8()`가 `ReportsAnalytics`를 만든다 | "U4·U5를 같은 인스턴스로 U8에 넘긴다"와 "`createU8()` 안에서 ValueMetrics를 만든다"는 맞다. U4 `view()`와 U5 `CostLedger`는 실제 있고, `scopeRuns·scopeEvents`·`weekly`는 이 단위가 새로 더한다(현재 코드에 없음, 설계 서술과 일치). 옵션 타입이 좁다는 점은 위 Minor. |
| 직접 대조: `package.json` verify, `.github/workflows/ci.yml` | `verify` = lint, typecheck, demo:audit:check, test(`vitest run --coverage`), test:e2e, check:bundle. CI는 Node 22·24에서 `npm run verify`, 별도 `dependencies` job | "ci.yml 변경 없음"과 verify 단계 순서·이름이 맞다. 새 job·비밀 값·권한이 필요 없다. `workers: 1`이라 끝-끝은 직렬이다. |
| 직접 대조: 되돌리기 | 최근 커밋 `73cfd8d`가 U11이고 저장 데이터 형식 변경 없음, localStorage 키 하나만 추가 | 직전 `main` 커밋 체크아웃 후 `npm start`로 되돌린다는 설명이 team.md Deployment와 맞다. 지난 버전이 새 localStorage 키를 읽지 않으므로 되돌릴 데이터가 없다는 주장도 맞다. |
| 직접 대조: `tests/e2e/u11-intent-detail/graph-zoom.spec.ts` afterAll | 매핑 복원, `demo` 설정, 출처 전부 삭제, `finally`로 임시 폴더 삭제 | 끝-끝이 출처를 원래대로 되돌린다는 방식은 U11과 같지만, 명세에는 `try/finally`와 설정 복원 범위가 빠져 있다(위 Minor). |
| 직접 대조: verify 안 검사 표와 nfr-design | cicd 표가 인용하는 NFR ID 전부가 인프라 `coverage`에 있고, `upstream_ids` 39개와 `coverage` 39개가 같다. `nfr-requirements`의 ID 전부가 인프라 `coverage`에 있다. nfr-design 쪽 `NFR1.1`, `NFR10.3`만 인프라에 없다 | 표의 각 검사(경계 린트 시험, 순수 계산, `weekly`, 경로, 성능 hero-scale, 화면, 설정, 끝-끝, 진입 묶음)는 nfr-design의 시험 목록·단계와 모순이 없다. `vitest.config.ts`에 `u12-dashboard-hero` 소유자가 `ledger/**`와 U8 경로 기준에 이미 있고 새 세 글롭은 코드 생성 첫 단계에서 더한다는 순서도 타당하다. 빠진 두 ID는 위 Minor. |
| 직접 대조: CI 판정 | 성능 시험이 `process.env.CI`(값 있으면)를 두 배 규칙으로 쓰는 선례가 U2~U11에 있다 | 판정 방식은 동작에 문제가 없다. 표기가 둘로 갈리는 점만 위 Minor. |
| 고친 nfr-design 점검(간단히) | 로그 이름 `hero-built·hero-slow·hero-invalid-input·hero-retry-exhausted`가 monitoring-design 표와 일치. 문 대역·캐시 키·CI 두 배·경계 린트 시험 (가)~(라)가 인프라 문서와 일치 | 고침이 인프라 문서와 새 모순을 만들지 않았다. |

### Summary

인프라 문서는 새 인프라가 없다는 주장, `main.ts`→`createU8()`→ValueMetrics 연결, 되돌리기, ci.yml 무변경, verify 안 검사 표가 지금 코드와 nfr-design에 맞고 구현을 막을 문제는 없다. 남은 것은 끝-끝 정리 방식(`try/finally`·설정 복원)과 `U8Options` 타입 처리의 명시, 성능 CI 판정 표기, NFR10.3·NFR1.1 추적 누락으로 모두 Minor다.
