# CI/CD 파이프라인 — U5 비용

> 입력: U1~U4 `infrastructure-design/cicd-pipeline.md`(흐름, 작업, 관문, 무료 시간, 기존 시험 고치기 원칙), `construction/u5-cost/nfr-design/`(reliability-design.md의 vitest·성질 시험·고정 입력, logical-components.md의 ESLint 블록), `infrastructure-specification.md`, team.md(Way of Working, Testing Posture).
>
> 흐름과 작업 두 개(`verify`, `audit`)는 그대로다. U5는 아래만 더한다. 새 의존 설치는 없다.

## U5가 더하는 것

1. **Vitest 설정**: `server` include에 `tests/u5-cost/server/**/*.test.ts`(memory 제외)와 `tests/u5-cost/web/**/*.test.ts`(DOM 없는 순수 함수), `web` include에 `tests/u5-cost/web/**/*.test.tsx`, `memory` include에 `tests/u5-cost/server/memory/**/*.test.ts`. 커버리지 `thresholds`에 `'src/server/u5-cost/ledger/**': { lines: 95 }`를 더하고 전체 `lines: 80`과 U4 `time-rules` 95는 그대로(낮추지 않음). 시험 파일과 프로젝트: `server/{money,fields,stage-costs,period,summary,routes,index,privacy-log,fixtures-check,lint-boundaries}.test.ts`·`server/summary.property.test.ts`(성질 500조)·`server/perf.test.ts`(NFR1.45·NFR1.46, 설계 한계 규모) → `server`, `server/memory/cost.memory.test.ts`(NFR1.50·NFR1.51) → `memory`, `web/*.test.tsx`(화면·칸·배치 로더)·`web/i18n.test.ts` → `web`·`server`(DOM 없는 것은 `server`).
2. **ESLint**: logical-components.md의 블록 셋(`src/server/u5-cost/**`, `src/server/u5-cost/ledger/**`, 다른 단위·화면의 U5 내부 import 금지). 같은 파일에 걸리는 블록은 기존 목록을 모두 다시 적는다. 린트 시험(U4 `lint-boundaries.test.ts` 방식)으로 금지 조각이 오류가 나고 `index.ts` import는 통과하는지 확인한다.
3. **고정 시험 입력**: `tests/u5-cost/fixtures/real-shape/`의 지어낸 STAGE_COMPLETED 조각(반올림 차이, null, 같은 클론 같은 단계 둘, Unit만 다른 둘, 줄어드는 누적값, 클론 둘, 기간 밖, 깨진 값, 30자리 금액). 저장소에 커밋하되 실제 기록 내용은 옮기지 않는다(project.md 금지 규칙). 깨진 모양을 지켜야 하므로 `.prettierignore`에 이 폴더 한 줄을 더하고(기존 줄은 그대로), U5 시험 하나가 이메일·URL 허용 규칙으로 지어낸 값만인지 검사한다(U4 `fixtures-check` 방식). 설계 한계 규모 합성 스냅샷은 코드(`tests/u5-cost/fixtures/synth-cost.ts`, 시드 고정)로 만들고 파일로 커밋하지 않는다.
4. **끝-끝 시험**: `tests/e2e/u5-cost/`. 데모 데이터로 비용 화면 1초(NFR1.47), 대시보드 카드 '$118.11*'과 제외 줄, 기간: '전체'와 '직접 고르기' `2026-08-01 ~ 2026-10-31`(데모 비용 기록 `2026-08-10T00:30Z`~`2026-10-21T22:53Z`를 어느 시간대에서도 날짜 이틀 넘게 여유 있게 덮음)는 둘 다 `$118.11*`. '이번 달'·'지난 달'은 시계에 따라 결과가 달라지므로 끝-끝에서는 '고르면 주소 query와 기간 글자가 바뀌고, 합계 또는 "이 기간에는 비용이 없습니다" + `$0.00*` 중 하나가 오류 없이 나온다'만 확인한다(preset 날짜 계산과 월 경계는 시계·시간대를 주입하는 서버·화면 단위 시험이 맡음). 데모 기록에서 `meta.brokenCostFields`와 `meta.nonMonotonicCostStages`가 0임을 단언한다. 범위 조직 → 프로젝트 → 팀, 표 줄 Tab·Enter 이동, 순위 → 인텐트 상세, 막대 옆 금액·비율 글자, 라이트·다크 axe 심각·중대 0.
5. **기존 시험**: U5는 다른 단위 화면을 고치지 않는다(C13 칸 등록만). 칸이 채워져 바뀌는 U3 화면 시험의 기대값(칸이 보이게 됨)만 고치고 확인 수를 줄이지 않는다.

## 관문 (U1~U4 표에 더함)

| 단계 → 관문 | 관문 |
|---|---|
| `npm test` | U5 시험 포함 통과 + 전체 줄 80% + time-rules 95% + u5 ledger 95% |
| `npm run test:e2e` | U1~U5 끝-끝 통과, axe 심각·중대 0 |
| `npm run lint` | U5 경계 규칙 |
| `npm run check:bundle` | 그대로(U5는 새 청크 없음) |
| `npm run audit` | 그대로(새 의존 없음) |

## 비밀 값

없음. `permissions: contents: read` 유지.

## 배포와 되돌리기

U1~U4 그대로. 저장 데이터가 없다.

## 무료 실행 시간

U5 시험이 `verify`를 약 1분 늘릴 것으로 본다. 푸시당 약 16~20분, 30번이면 약 600분으로 월 2,000분 안이다.

## Assumptions & Open Questions

None.
