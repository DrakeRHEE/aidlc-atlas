## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/infrastructure-design/cicd-pipeline.md > 2. verify 안 검사 표 (마지막 줄, 진입 묶음 한도 + 차트 조각 둘 검사) | 표는 `check:bundle`이 차트 조각 둘(`cost-charts`, `report-charts`)을 검사한다고 하지만, 이를 위해 `scripts/check-bundle.mjs`(현재는 `markdown`·`report-export` 조각만 앎)와 조각 이름을 정하는 Vite 설정을 고쳐야 한다는 말이 인프라 문서 어디에도 없다. `ci.yml`·`main.ts`는 안 고친다고 적으면서 실제로 고치는 빌드 쪽 파일은 빠져 있다. | 인프라 명세 또는 CI/CD 문서에 "바뀌는 파일" 짧은 목록(`vitest.config.ts`, `scripts/check-bundle.mjs`, Vite 조각 이름 설정, `u8-reports-analytics/register.ts`, `u5-cost/routes.ts`)을 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/infrastructure-design/cicd-pipeline.md > 2절 마지막 불릿 (U11 axe 시험 시간 초과 처리) | U11의 `detail-tabs.spec.ts`의 시간 초과 수정을 U13 코드 생성에 함께 넣는 것은 가능하다(확인 내용을 줄이지 않으므로 team.md Q5와 맞고, Playwright 설정에 시험 시간 값이 없어 기본 30초라 `test.setTimeout`이 유일한 손잡이다). 다만 다른 단위의 시험이라 U13 커밋 하나에 섞이면 되돌릴 때 같이 사라지고, 시간이 늘어난 원인(U9·U12 화면 추가로 느려짐 등)을 따지지 않은 채 한도만 늘리는 처리가 된다. | 코드 생성에서 이 수정을 별도 커밋(또는 코드 요약의 별도 항목)으로 분리하고, 늘린 값과 이유(현재 소요 시간 측정값)를 적는다. 근본 원인이 시험 안 반복 이동(밝은·어두운 두 번)임을 확인하면 시험을 둘로 나누는 쪽도 검토한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/infrastructure-design/infrastructure-specification.md > 연결 | `createU8` 옵션의 `decisions`·`cost` 타입(`DecisionsDoor & HeroDecisionsDoor` 등)을 "교차 타입으로 넓힌다"고 했으나, 어떤 문(door) 인터페이스에 무엇을 더하는지, `main.ts`가 넘기는 `u4.runtime.index`·`u5.ledger`가 그 넓힌 타입을 이미 만족하는지는 적혀 있지 않다. `main.ts` 무수정 주장은 값 전달 기준으로 맞지만, 타입이 안 맞으면 `main.ts`가 타입 검사에서 깨진다. | 코드 생성 첫 단계에서 `npm run typecheck`로 `main.ts` 무수정 상태의 타입 통과를 확인한다고 명시하거나, 넓히는 문 인터페이스의 이름을 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/infrastructure-design/cicd-pipeline.md > 2절 순서 불릿 (규모 시험 beforeAll 180초) | 규모 시험(beforeAll 180초, 시험마다 60초)과 추가 끝-끝이 `verify` 전체 시간에 얼마나 더하는지 추정이 없다. 워크플로 `timeout-minutes: 30`(Node 22·24 각각) 안에 들어오는지 확인할 근거가 없다. | 코드 생성 뒤 `npm run verify` 소요 시간을 한 번 재서 코드 요약에 남기고, 30분 한도의 절반을 넘으면 알린다는 한 줄을 더한다. | New |

### 확인 요청 항목별 결과

1. **main.ts 무수정**: 맞다. `src/server/main.ts` 171~180행에서 `createU8`이 이미 `store`, `decisions`, `cost`, `governance`, `directory`, `reportPeriod`(`loadReportPeriod(appRoot, logger)`), `timeZone`, `logger`를 받는다. `U8Options`에도 `directory`와 `reportPeriod`가 있다. ValueMetrics에 `directory`·`reportPeriod`를 더 넘기는 일은 `register.ts` 안에서 끝난다. 단, 위 세 번째 Minor(타입 넓힘) 참고.
2. **U5 경로 연결**: 맞다. `createU5`는 `routes: { plugin: u5Routes, options: { ledger } }`만 만들고 `main.ts`는 `u5.routes`를 그대로 등록한다. `/cost/daily`를 `u5Routes` 안에 더하면 `main.ts`·`register.ts` 변경 없이 노출된다. 쿼리 스키마 방식(`additionalProperties: false`, 400은 `details.fields`만)도 기존 경로와 같은 틀이다. 계약 C21(`GET /cost/daily`)과 일치한다.
3. **되돌리기**: 맞다. team.md Deployment("직전 태그나 직전 `main` 커밋 체크아웃 후 같은 명령")와 같다. `git log` 기준 현재 최신 커밋이 bf804af(U9)라 문서의 기준 커밋도 맞다. 저장 형식이 바뀌지 않는다는 말도 새 경로가 읽기 전용이고 메모리 캐시뿐이라 타당하다.
4. **verify 검사 표 대 NFR 설계**: `package.json`의 `verify`(lint, typecheck, demo:audit:check, test, test:e2e, check:bundle) 순서에 표의 단계 열이 맞는다. `traceability.json`의 NFR 29개가 전부 OK로 매핑되고, 표가 가리키는 경로 기준은 `vitest.config.ts`의 현재 기준 14개에 `logical-components.md` 2절의 새 3줄을 더한 17과 일치한다. `ledger/**`·`calc/**`·`time-rules/**`에는 U13이 소유자 목록에 이미 있고, `value-metrics/**`만 소유자 추가가 필요하다는 점도 코드와 맞다. 표에 `demo:audit:check` 줄이 없는 것은 U13이 샘플 감사 기록을 건드리지 않아 타당하다.
5. **U11 시험 처리**: 위 두 번째 Minor 참고. 넣어도 타당하지만 분리해 남기는 것을 권한다.
6. **빠진 것**: 위 첫 번째·네 번째 Minor(바뀌는 빌드 쪽 파일 목록, verify 소요 시간). 그 밖에 CSP·비밀 값·바인딩·환경 차이는 team.md Deployment와 충돌 없이 다뤄져 있다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability.json 점검(읽기) | NFR 29개 전부 coverage OK, upstream_ids와 coverage가 1:1 | 추적 빠짐 없음 |
| 코드 대조(main.ts, u8/u5 register.ts, u5 routes.ts, ci.yml, package.json, vitest.config.ts, check-bundle.mjs, playwright.config.ts) | 문서의 연결·검사 단계·경로 기준 수 주장과 일치 | 구조적 불일치 없음, 위 Minor 네 건만 남음 |
| 시험·린트 실행 | 실행하지 않음(설계 단계 리뷰, 코드 변경 없음) | 해당 없음 |

### Summary

새 인프라 없이 기존 프로세스에 읽기 경로 셋을 더하는 설계이며, `main.ts` 무수정, U5 경로 연결, 되돌리기, verify 표와 NFR 대응이 모두 현재 코드와 맞아 구현에 들어가도 된다. 남은 것은 바뀌는 빌드 쪽 파일 목록, 타입 넓힘 확인, U11 시험 수정의 분리, verify 소요 시간 확인이라는 Minor 네 건이다.
