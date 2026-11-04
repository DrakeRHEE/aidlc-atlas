# 코드 요약 — U5 비용

> 입력: `code-generation-plan.md`(승인됨, 12단계), `unit-test-instructions.md`, `functional-design/`(entities.md, rules.md BR36~BR43, functional-spec.md W22~W25), `nfr-requirements/`, `nfr-design/`, `infrastructure-design/`, `inception/contract-design/contract-summary.md`(C6과 U5 더함, C9, C11, C13), 이 단계에서 돌린 `npm run verify` 결과.

## 만든 것

| 영역 | 파일 | 내용 |
|---|---|---|
| 공유 계약 | `src/shared/contracts/{cost,index}.ts` | C6 `CostSummary`·`CostRow`·`RankRow`·`ShareRow`·`IntentCostItem`·`CostMetaExtra`(금액은 `"4.76"` 글자), `NoInfoReason` 넷, `COST_REQUIRED_FIELDS`, 상한 상수(20개씩, 키 50개, query 8,000자), `(구분 없음)` 이름, 기간 preset 순수 함수 `presetRange`·`costDateFormatter` |
| 금액 | `src/server/u5-cost/ledger/money.ts` | 글자 → 센트(정규식 리터럴 하나, 10^10 센트 상한, 안전 정수), 센트 → `'4.76'`·`'-0.01'`, `addCents`·`CentsSum`(넘치면 그 금액을 빼고 셈, 상한 주입) |
| 필드 | `ledger/fields.ts` | Cost USD 세 상태 + 깨짐, By Model(마지막 `=`에서 나눔, `null` 몫), By Agent(숫자만), Tokens 넷. 던지지 않고 `{ value, broken }` |
| 기간 | `ledger/period.ts` | from·to 검사(형식·실제 날짜·from ≤ to), 요청 단위 변환기 하나 + completedAt → 날짜 Map, `contains`, preset. 시간대·현재 시각은 인자 |
| 단계 비용 묶음 | `ledger/stage-costs.ts` | 인텐트마다 STAGE_COMPLETED 모으기, Cost USD 있는 것만 후보, (클론, 단계) 마지막 하나(시각 → 파일 순번, Unit 무시), 줄어든 누적값 수, 끝난 단계 유무(초기화 세 단계 제외), 정보 없음 인텐트의 감사 기록 시각, 인텐트별 예외는 그 인텐트만 깨진 수 1로. 얼린 묶음 |
| 합계 | `ledger/summary.ts` | 순수 함수 `summarize(bundle, intents, scope, period, page)`: 상태 셋, 이유 넷, 기간에 걸친 제외 건수, 한 단계 아래 줄(빈 팀 포함), 순위 20개씩, 몫·비율·반올림 차이 둘, `hasCostEver` 등. `intentCosts(...)`(`/cost/intents`), `scopeCounts`(meta 깨진 수) |
| 창구·API | `src/server/u5-cost/{index,routes,register}.ts`, `src/server/main.ts` | `CostLedger`: 캐시 한 칸 `{ snapshotId, bundle }`, 스냅샷 맞추기(확인 → `listIntents()` → 다시 확인, 5번 넘으면 409 `READ_IN_PROGRESS`), `cost-built`/`cost-slow` 로그(수와 시간만), 시간대·시계는 여기서만, U7·U8용 `costSummary(...)`(센트 정수, 없는 key는 null). `GET /cost/summary`·`GET /cost/intents`(스키마 `additionalProperties: false`, 400 `details.fields`만, 404 고정 문장, meta `page`·`timeZone`·`brokenCostFields`·`nonMonotonicCostStages`). `main.ts`에 `createU5` 등록 |
| 비용 화면 | `src/web/u5-cost/{CostPage,PeriodPicker,ScopePicker,CostTable,Ranking,ShareBars,EstimateAmount}.tsx` | `/cost`: 기간(SegmentedControl + DateRangePicker), 범위(Select 셋, 앞을 바꾸면 뒤가 비워짐), 합계 `'$6.28*'` + 숨긴 `'(추정치)'` + 추정치 줄, 합계 표(이름 칸 Link), 순위(20개씩), 모델·에이전트 비중(Table: 이름·장식 막대·금액·비율), 반올림 차이, 각주, 빈 화면 두 가지, 404 문구 |
| 비용 칸 | `src/web/u5-cost/slots/{CostSlots.tsx,intent-cost-loader.ts}`, `register.ts` | `dashboard.card.cost`, `project.summary.cost`, `space.intentList.cost`, `intentList.cost`. 목록 칸은 배치 로더(같은 틱 키 모아 중복 제거 → 50개·8,000자 단위, 열쇠 `${intentKey}#${dataVersion}`, 떠난 칸은 무시 깃발) |
| 화면 글자·형식 | `src/web/u5-cost/{messages,format,paths,api}.ts` | `u5.*` ko·en, `'$1,234.56'`·`'−$0.01'`, 이유 글자, `'main'` → `'주 대화'`, 추정치 줄, 주소 `costPath`(URLSearchParams)·`intentHref`(encodeURIComponent), 막대 색과 명암비 계산 |
| 설정·문서 | `eslint.config.js`, `vitest.config.ts`, `.prettierignore`, `README.md` | U5 경계 블록 셋, U5 include와 `src/server/u5-cost/ledger/**` 95% 기준, 고정 입력 한 줄, 비용 화면·비용 정의·비용 칸 |
| 시험 | `tests/u5-cost/**`, `tests/e2e/u5-cost/cost.spec.ts` | 아래 시험 표 |
| 바뀐 기존 시험 | `tests/u1-walking-skeleton/web/app-shell.test.tsx`, `tests/u3-hierarchy-people/web/dashboard.test.tsx` | 등록 단위 목록에 `u5-cost`, 비용 카드 자리가 채워져 "빈 자리" 확인을 U5 등록 없이 하도록(확인 수 그대로) |

전체 경로 목록은 `source-manifest.json`에 있다.

## 주요 결정

- 비용 묶음은 기간·계층과 상관없는 것(단계 비용, 끝난 단계 유무, 깨진 수)만 담고 snapshotId 하나를 열쇠로 둔다. 소속·하니스·상태는 요청 때 C11 `listIntents()`로 받으므로 조직 지정이 바뀌어도 묶음을 다시 만들지 않고 다음 요청에 새 조직이 보인다(NFR6.43, 시험으로 확인).
- 스냅샷 맞추기는 U4와 같은 다시 확인 반복이며, 5번 모두 바뀌면 U1의 기존 오류 `409 READ_IN_PROGRESS`를 그대로 쓴다(U1 `errors.ts`·`app.ts`는 고치지 않음).
- 모든 합은 `CentsSum`(센트 정수, 안전 정수 검사)으로 더한다. 부동소수 덧셈은 없다.
- 하니스로 미리 거르지 않는다. 하니스 폴더가 없는 데모 프로젝트(insights)의 usage-metrics-pipeline은 비용 기록이 있어 합계에 든다(데모 합계 $118.11).
- 화면은 `/cost/summary` 한 번으로 합계·표·순위·막대를 모두 그린다. preset 날짜는 응답의 `meta.timeZone`으로 만들고, 첫 응답 전에는 브라우저 시간대를 쓴다.
- 새 실행 의존은 없다.

## 계약에 더한 것 (코드 생성, 더하는 변경)

- `CostSummary`에 `level`, `key`, `period { from, to }`(entities.md의 속성, 응답에도 실음).
- `/cost/summary` meta에 C1 `page`(순위 쪽)를 싣고, `/cost/intents` meta에도 `timeZone`·`brokenCostFields`·`nonMonotonicCostStages`를 싣는다.
- 분해가 없거나 모든 조각이 깨진 단계의 몫 이름은 `(구분 없음)`(`UNSPLIT_SHARE_NAME`)이다.
- 가격을 모든 단계에서 모르는 모델 줄은 `usd`·`percent`가 null이고 `partlyUnpriced`는 true다.
- 400 사유 글자: `from`/`to` `format`·`after-to`, `page` `range`(직접 호출), `keys` `count`·`empty`·`length`. 스키마 오류는 U1 공통 변환의 Ajv 문장 그대로.

`contract-summary.md` C6에 같은 내용을 적는 일은 이 단계 범위 밖이라 남겨 두었다(아래 열린 질문).

## 계획과 다른 점

1. **금액 상한 검사**: 계획(Step 3)은 "정수부 8자리 이하"였지만, 같은 계획의 경계 시험(10^10 센트 = 100000000달러 통과, +1 깨짐)과 BR36.3·NFR6.47을 함께 맞추려면 정수부가 9자리여야 한다. 그래서 앞의 0을 뺀 정수부 9자리 이하 + 만든 센트가 10^10 이하·안전 정수인지로 검사한다(`'000…001.00'`은 통과).
2. **preset 계산 위치**: 서버 `period.ts`와 화면 `format.ts`가 같은 순수 함수를 쓰도록 `presetRange`·`costDateFormatter`를 공유 계약 파일 `src/shared/contracts/cost.ts`에 두었다(화면은 서버 코드를 import할 수 없음, `status-group.ts`와 같은 방식). 계획은 두 파일에 각각 두는 것으로 읽힌다.
3. **파일 더함**: `src/web/u5-cost/EstimateAmount.tsx`(`'$x*'` + 숨긴 `'(추정치)'` 공용 구성 요소), `src/web/u5-cost/messages.ts`(logical-components.md에는 있고 계획 목록에는 없음), 시험 도우미 `tests/u5-cost/fixtures/u5-setup.ts`, `tests/u5-cost/web/helpers.ts`.
4. **CSS 파일 없음**: 화면 밖 글자와 막대 색은 CSS 클래스 대신 React `style`(CSSOM)로 두었다. 막대 색은 Cloudscape 디자인 토큰이 공개 API로 없어 고정 값(라이트 `#0972d3`, 다크 `#539fe5`)을 쓰고, 명암비 시험은 표 배경을 `#ffffff`/`#0f1b2a`로 가정해 계산한다(각각 약 4.8:1, 6.2:1).
5. **주소 query 이름**: 기간은 `period=thisMonth|lastMonth|thisYear|custom`(전체는 생략), 날짜는 `custom`일 때만 `from`·`to`로 남긴다.
6. **기존 시험 고침 범위**: 계획은 U3 화면 시험만 적었지만 U1 `app-shell.test.tsx`의 등록 단위 목록도 `u5-cost`가 더해져 고쳤다. U3 `dashboard.test.tsx`는 "채우는 단위가 없으면 자리가 안 보임" 확인을 U5 등록을 뺀 목록으로 바꿨다(확인 수 그대로). U1~U4 끝-끝 시험은 고칠 것이 없었다.
7. **`main.ts`**: 등록 한 줄에 import 한 줄이 더해졌다.
8. **404 판정과 줄의 범위**: 계층 질의 창구(C11)는 인텐트만 주므로, 조직 key는 그 조직의 인텐트가 있어야 있다고 본다(인텐트가 없는 관리자 조직은 404). 프로젝트·팀 key는 스냅샷으로도 확인한다. 줄에서 빈 팀은 `$0.00` 줄로 보이지만, 인텐트가 하나도 없는 프로젝트·조직은 줄로 나오지 않는다.
9. **끝-끝 '직접 고르기'**: 세그먼트를 눌러 날짜 고르기가 열리는 것까지 확인하고, 날짜는 주소(`/cost?period=custom&from=2026-08-01&to=2026-10-31`)로 넣어 합계를 확인했다(DateRangePicker 안에서 날짜를 치는 조작은 하지 않음). 그 조작 경로는 화면 시험의 `onChange` 처리에도 없다.
10. **Tokens 필드**: 깨진 Tokens 값은 그 칸만 null로 두고 `brokenCostFields`에는 세지 않는다(그 수는 BR36.3~BR36.5의 비용 필드만 셈).
11. **시험용으로 더한 공개 API**: `CostLedger.cachedBundle`(메모리 시험의 WeakRef), 배치 로더의 `clear()`(시험 사이 답 비우기).
12. **쪽 번호 문구**: axe `label-content-name-mismatch`로 `'{n}쪽'`을 `'{n} 쪽'`으로 바꿨다.
13. **성능 시험 "캐시 없음"**: U4는 U3를 미리 데운 뒤 쟀지만, U5는 NFR1.45 문구(U3 300ms + 묶음 500ms)대로 새 snapshotId 뒤 U3 계층 만들기까지 포함해 잰다.
14. **시험 수**: `format.test.ts`에 명암비 시험 1개를 더해 6개(계획 5개). 전체 U5 Vitest 93개(서버 72, 화면 21) + Playwright 7개.
15. **작업 규칙 위반(결과 영향 없음)**: 한 번 `npm run verify` 출력을 저장소 루트의 `verify.log`로 보냈다(지시: 출력은 파일로 보내지 않음). 읽은 뒤 바로 지웠고 커밋 대상에 남지 않았다. 또 이 저장소 기록의 깨진 수·줄어든 수를 확인하려고 `node -e` 한 줄로 묶음을 만들어 **수만** 출력했다(파일·실제 값은 남기지 않음).

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u5-cost` | 18개 파일 93개 통과 |
| `npx playwright test tests/e2e/u5-cost` | 7개 통과 |
| `npx vitest run tests/u5-cost --coverage` | 시험 93개 모두 통과. `src/server/u5-cost/ledger/**` 줄 100%(기준 95%), `src/server/u5-cost/**` 줄 100%, `src/web/u5-cost/**` 줄 93.51%·`slots/` 97.95%. 전체 줄 32.33%로 전체 기준 80%에서, `src/shared/time-rules/**` 9.21%로 그 경로 기준 95%에서만 실패 — U5 시험만 돌려 U1~U4 파일이 덜 덮인 것(unit-test-instructions.md에 예고, 실패한 시험 아님, 기준값은 바꾸지 않음) |
| `npm run verify` (마지막 실행) | 끝까지 통과 — 린트·Prettier, 타입 검사, 데모 감사 기록 검사, Vitest 92개 파일 532개 통과(U1~U4 439개 그대로 + U5 93개), 줄 커버리지 95.3%(기준 80%, time-rules 95%, u5 ledger 95% 모두 충족), Playwright 36개 통과(U1~U4 29 + U5 7), `markdown` 청크 gzip 46.8KB(기준 150KB) |

- 데모 기준: 대시보드 카드 `$118.11*`과 `* 추정치 · Claude Code 작업만 · 2건 제외 (하니스 모름 2)`, `진행 중 인텐트 2건 포함`, 순위 order-history-export → usage-metrics-pipeline → refund-automation → checkout-redesign, `meta.brokenCostFields`·`meta.nonMonotonicCostStages` 0을 끝-끝에서 확인했다.
- 이 저장소 자신의 기록: 단계 비용 12개, 깨진 비용 필드 0, 줄어든 누적값 0(수만 확인).
- 설계 한계 규모(인텐트 2,000, 감사 기록 항목 약 20,020, 비용 있는 단계 완료 3,998, 가장 큰 인텐트 클론 30)에서 `/cost/summary` 캐시 없음 800ms·있음 200ms, `/cost/intents` 50개 800ms·100ms 기준을 모든 level과 기간 있음/없음에서 통과했다(성능 시험 파일 전체 약 1초). 묶음 메모리는 설계 한계·최악 가정(비용 있는 완료 20,000개) 모두 20MB 안, 새 스냅샷 뒤 이전 묶음은 gc로 사라졌다.
- 성질 시험: 시드 고정 500조에서 (a)~(d) 모두 성립.
- 쓰고 실행하지 않은 시험은 없다. GitHub Actions 실행은 CI Pipeline 단계가 워크플로 파일을 만든 뒤라 아직 없다.

## 리뷰 뒤 고친 것 (리뷰 1회차 READY, Major 1·Minor 5)

1. **(Major) 인텐트가 없는 조직을 고르면 '찾을 수 없음'이 나오던 것**: 서버 동작(C11이 인텐트만 주므로 그 key는 404)은 그대로 두고 화면에서 가른다. 범위 고르기의 U3 목록(`/orgs`, `/orgs/{key}/projects`, `/projects/{key}`의 팀)을 `ScopePicker.tsx`의 `useScopeLists`로 옮겨 비용 화면도 같은 목록을 읽는다. 가장 깊게 고른 key가 그 목록에 **있는데** `/cost/summary`가 404면 빈 범위로 보아 '이 범위에는 아직 인텐트가 없어 비용이 없습니다'와 `$0.00*`를 보인다(`CostPage.tsx` `EmptyScope`, 문구 `u5.empty.noIntents` ko·en). 목록에 **없는** key를 주소에 친 경우는 그대로 '찾을 수 없습니다'다. 목록을 읽는 동안에는 '불러오는 중…'. 계획과 다른 점 8의 한계(인텐트가 없는 프로젝트·조직은 표 줄로 나오지 않음)는 그대로다. 화면 시험 1개(`cost-page.test.tsx`: 목록에 있는 demo-data → 빈 범위, 친 key → 찾을 수 없음).
2. **비율 반올림**: `Math.round((cents * 1000) / denominator) / 10`로 바꿔 정수로 나눈 뒤 반올림한다(부동소수 곱셈의 502.4999… 문제). 동률 시험 1개(201/400 → 50.3, 199/400 → 49.8, 모델·에이전트 둘 다).
3. **직접 고르기 onChange 경로 시험**: 새 파일 `tests/u5-cost/web/period-picker.test.tsx`. DateRangePicker를 같은 `onChange` 값을 내는 대역으로 바꿔 끼우고, 고르면 주소가 `period=custom&from=2026-08-01&to=2026-10-31`이 되고 `page`가 1로 돌아가며(주소에서 빠짐) 요청에 날짜가 실리는지, 지우면 날짜 없는 custom이 되는지 확인한다.
4. **U1~U3 서버 폴더의 U5 import 금지**: `eslint.config.js`에 `src/server/{u1-walking-skeleton,u2-ingestion,u3-hierarchy-people}/**` 블록을 더해 U5 파일을 `index.ts`까지 모두 막는다(순환 방지). 평면 설정 규칙대로 일반 제한 목록을 다시 적었다. `main.ts`(단위 폴더 밖)의 `register.ts` import는 그대로 통과. `lint-boundaries.test.ts`에 시험 1개(U3·U3 하위 폴더·U2·U1에서 `index.ts`·`ledger/money.ts` 금지, 기존 NFR2.8 제한 유지, main 쪽 통과).
5. **배치 로더**: 대기열 항목마다 `dataVersion`을 두고 버전별로 따로 보낸다. 한 key만으로 query가 8,000자를 넘으면 보내지 않고 그 칸만 `OversizedKeyError`로 실패('불러오지 못함')하며, 실패 답은 남기지 않는다(`isOversizedKey`, `chunkKeys`가 그런 key를 빼고 나눔). 시험 1개(`slots.test.tsx`: 한 틱에 두 버전 → 요청 둘, 큰 key는 보내지 않고 거절·다른 key는 보냄, 다시 물으면 다시 거절).
6. **추적표**: U5 근거가 있는 ID의 target을 U5 파일로 바꿨다 — AC2.1.1·AC2.4.1·AC2.5.1·NFR1.48 → `tests/u5-cost/web/slots.test.tsx`, NFR2.29·NFR2.16 → `tests/u5-cost/server/routes.test.ts`, NFR5.7·NFR5.1 → `tests/u5-cost/server/lint-boundaries.test.ts`, NFR10.5 → `tests/u5-cost/web/cost-page.test.tsx`, NFR1.1 → `src/server/u5-cost/register.ts`(시작 때 아무것도 만들지 않음). U5가 물려받기만 하는 ID(AC2.1.2·AC2.1.3·AC2.4.2·AC2.4.3·AC2.5.2·AC2.5.3, NFR2.1·NFR2.28·NFR5.6·NFR1.30·NFR1.33·NFR1.41)는 기존 파일 그대로. `sensor-traceability` 통과(findings 0).

계약 문단은 조정자가 `contract-summary.md` C6에 이미 반영했으므로, 아래 열린 질문 중 그 항목은 닫혔다.

다시 돌린 결과:

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u5-cost` | 19개 파일 98개 통과(서버 74, 화면 24) |
| `npx playwright test tests/e2e/u5-cost` | 7개 통과 |
| `npx vitest run tests/u5-cost --coverage` | 시험 모두 통과, `src/server/u5-cost/ledger/**` 줄 100%(기준 95%), `src/web/u5-cost/**` 95.95%·`slots/` 98.14%. 전체 32.64%·time-rules 9.21%로 그 기준들에서만 실패(U5 시험만 돌린 탓, 예고된 경우) |
| `npm run verify` | 끝까지 통과 — Vitest 93개 파일 537개, 줄 커버리지 95.39%(기준 80%·time-rules 95%·u5 ledger 95% 충족), Playwright 36개, `markdown` 청크 gzip 46.8KB |

## Assumptions & Open Questions

- [assumption] 한 클론의 같은 단계 누적값은 줄어들지 않는다(BR36.2). 줄어들면 마지막 값을 쓰고 `nonMonotonicCostStages`로 센다. 데모와 이 저장소 기록에서는 0이다.
- 열린 질문 확인 결과(작업트리별 원장): `.claude/tools/aidlc-usage.ts`의 원장은 `ledgerPath(projectDir)` = `<projectDir>/aidlc/.aidlc-sessions/usage-ledger.json`(`aidlc-lib.ts`의 `sessionsDir` → `workspaceRoot(projectDir)`)이라 **체크아웃 폴더마다 따로**다. 반면 작업트리의 감사 기록 조각은 `worktreeAuditFilePath`가 **주 클론의 토큰**으로 이름을 짓는다(fork·merge 하위 프로세스가 주 체크아웃에서 뜨므로). 따라서 단계 완료의 사용량 필드를 작업트리 쪽 원장으로 적는 경로가 있으면, 같은 클론·같은 단계에 서로 다른 누적값이 생겨 "마지막 값만"이 덜 셀 수 있다. 지금 코드는 이 경우를 `nonMonotonicCostStages`와 화면 각주 "읽지 못한 비용 기록 n건"으로 드러낸다. 실제로 그런 기록이 생기는지는 Construction을 작업트리로 돌린 기록이 생긴 뒤 다시 본다.
- (닫힘) 위 "계약에 더한 것"은 리뷰 뒤 조정자가 `inception/contract-design/contract-summary.md` C6에 반영했다.
- 열린 질문: 막대 명암비 시험은 Cloudscape 표 배경을 `#ffffff`(라이트)·`#0f1b2a`(다크)로 가정한다. 끝-끝 axe(라이트·다크 심각·중대 0)는 통과했지만 axe는 장식 막대의 비글자 명암비를 판정하지 않는다.
