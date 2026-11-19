## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-19
**Iteration:** 1

자문(advisory) 단일 패스다. Major 2건과 Minor 4건이 있고, 둘 다 코드 생성 전에 문서를 고치면 된다. 구조가 막히는 곳은 없다.

**실제 파일로 맞아떨어진 것**
- `.github/workflows/ci.yml`: 작업 다섯(verify 22·24, e2e 22·24, dependencies)이다. '시작하지 못함' 정의가 이 수와 맞는다.
- `gh run list`: 최신 `main` 실행이 44354997174(U42)다. 문서의 번호와 같다.
- `vitest.config.ts`: PATH_TARGETS는 89줄이다. perf 프로젝트는 10파일이다(U33 perf 파일 포함, U9 trace-scale 포함).
- `scripts/check-bundle.mjs`: `ENTRY_GZIP_LIMIT` = 678,890 + 30,720 = 709,610B다. `BRIEFING_LIMIT_BYTES`와 `ANOMALIES_LIMIT_BYTES`는 16,384B다.
- 진입 판정선: 704,938 + 300 = 705,238B로 NFR8.441과 PD-6이 같고, 도구는 판정선이 아니라 709,610B만 강제한다는 설명도 맞다.
- `BRIEFING_PURE_FILES`는 14개이고 메시지는 56개다.
- 둘째 서버: `enableFakeBriefing`은 상한 200으로 켜고, `resetFakeBriefing`은 프로필·리전·모델을 되돌린다. U36 "상한 = used" 장면은 `used`를 장면 안에서 다시 읽고 `periodLimit: used`로 다시 둔다. U44가 장부에 한 건을 더해도 그 장면에 새지 않는다는 주장은 맞다.
- CI 설정과 `playwright.config.ts`를 바꾼다는 주장은 없다.

### R-01 (Major) 경로 소유: `fact-pack.ts`의 조직 갈래가 U33 단독 실행에서 95%를 못 채울 수 있다

- 문서: `cicd-pipeline.md` 2절 '시험+커버리지'. 근거는 `nfr-design/logical-components.md` LC-7a의 소유 설명과 `vitest.config.ts` 173행이다.
- 문제: 문서는 U33 단독 실행에서 `fact-drafts.ts` 95%만 확인한다. 그런데 NFR 설계 PD-1은 `buildFactPack`에 org 갈래(층 자르기, 스페이스 후보 라벨 둘을 `nameTableOf`에 넣기, 최종 글자 기준 가리기)를 더한다. 이 갈래는 U44 시험만 지난다.
- 소유 규칙: `fact-pack.ts`의 소유는 `['u33-briefing-thread']` 하나다. `pathTargets(['u33-briefing-thread'])`는 이 경로를 95%로 요구한다. 소유 규칙은 자기 시험만으로 경로 전체를 덮는 단위가 소유한다는 것이다.
- 실패 시나리오: Build and Test의 단위별 증거에서 U33 단독 실행을 돌리면 `fact-pack.ts`가 95% 아래로 나온다. 전체 실행은 녹색이다. 이 사실은 코드 생성 뒤에야 드러나고, 그때는 소유 재배정이나 시험 이동이 필요하다.
- 수정:
  - 2절 표에 U33 단독 실행의 `fact-pack.ts`·`fact-drafts.ts` 두 줄을 함께 확인한다고 적는다.
  - 소유를 `['u33-briefing-thread', 'u44-org-briefing']`으로 늘릴지, org 갈래를 `org-pack.ts`로 더 밀어낼지 정한다.
  - `fact-drafts.ts`의 '상태 접미사 선택 인자' 갈래도 org 시험만 지나는지 같이 본다.

### R-02 (Major) NFR 추적이 비어 있고 한 줄은 잘못 연결됐다

- 문서: `traceability.json`, `cicd-pipeline.md` 2절 표.
- 문제 1: NFR 설계의 `traceability.json`이 내려보낸 ID 37개 가운데 25개만 `upstream_ids`에 있다. 빠진 것은 다음과 같고, 대부분 구체적인 판정 시험이 있는 요구다.
  - NFR1.442(미리보기 cold·warm, 캐시 적중)
  - NFR1.443(대시보드 첫 표시 3초, 불러오는 중 한 줄)
  - NFR1.444(5분 뒤 POST 0회, 타이머 하나)
  - NFR1.448(메모 둘의 재료 모으기 0회 시험)
  - NFR2.444(판 3 유지, 기존 샘플 해시)
  - NFR2.447(로그 훑기)
  - NFR2.448(샘플 두 편 데모 글자 훑기, 32KB)
  - NFR2.449(로그 키 목록)
  - NFR3.442(줄임 동작)
  - NFR7.441(`package.json`·`package-lock.json` 차이 0줄)
  - NFR8.442·NFR8.443(묶음 (b)(c)(d)는 표에 있지만 ID로 이어지지 않음)
  - NFR9.442(규칙별 시험 표)
  - NFR10.442(U36 셈 시험의 org 줄)
  - NFR12.441(화면 캡처 전/후 표)
- 문제 2: NFR1.449의 target이 `infrastructure-specification.md` 3절이다. NFR1.449는 "남은 횟수 1회에서 조직 POST와 스페이스 POST를 `Promise.all`로" 보내는 서비스 시험이다. 3절은 그 시험이 아니라 e2e 장부의 새지 않음만 다룬다.
- 문제 3: NFR6.444는 되돌리기 설명만 가리킨다. 고정 사본 시험(U36 판 형식이 org 파일을 corrupt로 판정)을 돌리는 줄이 `cicd-pipeline.md`에 없다.
- 실패 시나리오: 코드 생성이 이 문서를 기준으로 삼으면 `package.json` 차이 0줄, 로그 키 목록, 줄임 동작 같은 검사가 어느 단계에도 걸리지 않는다. 위 항목들의 미충족이 Build and Test까지 가서야 드러난다.
- 수정:
  - 빠진 ID를 `coverage`에 올리고, 판정 단계와 명령(`npm test`, `npm run test:e2e`, `npm run build`, `git diff --stat package.json package-lock.json`)을 target으로 쓴다.
  - NFR1.449의 target을 서비스 시험으로 바꾼다.
  - NFR6.444에 고정 사본 시험 줄을 더한다.
  - NFR12.441처럼 Build and Test 몫인 것은 `N/A`(뒤 단계)로 이유와 함께 적는다.

### R-03 (Minor) 첫 서버(샘플 모드)에서 만든 조직 샘플이 U44 뒤에 도는 명세로 샌다

- 문서: `infrastructure-specification.md` 3절 마지막 항목, `cicd-pipeline.md` 2절 e2e.
- 문제: 문서는 영향을 볼 명세로 U39 대시보드와 U43 팀 상황을 든다. 하지만 `tests/e2e`는 알파벳 순서로 돌고(`workers: 1`) `u44`는 `u39`·`u43`보다 뒤다. 영향을 받는 쪽은 `u46-empty-states`, `u5-cost`, `u6-governance`, `u7-demo`, `u8-reports-analytics`, `u9-traceability`다.
- 원인: U44 명세가 첫 서버에서 [만들기]를 누르면 샘플 조직 브리핑이 캐시와 메모에 남는다. `afterEach`는 설정만 되돌린다. 뒤 명세가 대시보드를 열면 조직 줄이 접힌 '만들기' 상태가 아니라 요약 머리가 있는 상태로 보일 수 있고, 높이와 axe 결과가 달라질 수 있다.
- 수정:
  - 훑을 대상을 U44보다 뒤에 도는 명세로 바꾼다.
  - 또는 U44 명세의 첫 서버 장면을 읽기 전용으로 두거나 둘째 서버로 옮긴다.
  - 둘째 서버 장면도 같다. [만들기]를 두 번 누르는 장면은 캐시 적중이라 장부가 늘지 않는다. 장면 순서에 기대지 않도록 적는다.

### R-04 (Minor) 기대값이 '옮겨진다'고 적은 e2e·단위 시험이 실제 단언과 다르다

- 문서: `cicd-pipeline.md` 2절(e2e 행, '기대값만 옮기는 시험' 목록), `infrastructure-specification.md` 3절.
- 문제: 문서는 'U39 대시보드 순서·높이 e2e의 기대값을 옮긴다'고 적는다.
  - 실제 U39 e2e(`shell-dashboard.spec.ts`)와 U24 e2e의 순서 단언은 `u10-lead` → `slot-dashboard.hero` → `dashboard-detailed-numbers` → `slot-dashboard.recentDecisions` → `dashboard-org-table`이다. 조직 줄 id는 이 목록에 없고, 줄은 리드와 히어로 사이에 들어가므로 이 단언은 그대로 통과할 가능성이 크다.
  - 대신 U32 e2e의 'BR326.1' 장면은 `count.y > lead.y`와 `count.y < hero.y`만 본다. 조직 줄이 리드와 특이점 개수 사이에 들어가도 통과한다. 개수가 줄 아래라는 순서는 어느 시험도 보지 않는다.
  - 단위 시험에서 움직이는 것은 `tests/u39-screens-shell-dashboard/web/dashboard-layout.test.tsx`, `tests/u24-value-dashboard/web/dashboard-layout.test.tsx`, `tests/u32-anomalies/web/anomaly-count.test.tsx`와 `SLOT_OWNERS` 시험이다. 문서는 이 파일 이름을 대지 않는다.
  - 'U12'는 어떤 시험 파일에도 단서가 없다.
- 실패 시나리오: 코드 생성이 없는 기대값을 찾아 옮기거나, 반대로 조직 줄 순서를 단언하는 시험을 하나도 더하지 않는다.
- 수정:
  - 실제 파일 이름과 단언을 적고, 순서 단언은 새 명세(조직 줄 y > 리드, < 개수)로 보강한다고 쓴다.
  - U12의 근거를 대거나 목록에서 뺀다.

### R-05 (Minor) 순수 목록·시험 포함 줄의 서술이 실제 파일과 다르다

- 문서: `infrastructure-specification.md` 2절('순수 목록 이름 셋'), `cicd-pipeline.md` 2절 린트·include 줄.
- 문제 1: `eslint.config.js`에는 `BRIEFING_PURE_FILES`(서버 14개)만 있다. `src/web/u11-briefing`에는 순수 파일 목록이 없고, 폴더 전체 블록(1525행)만 있다. `org-line-state`를 넣을 '목록'이 없다. NFR 설계 SD-6은 "없으면 값 전용 블록"이라고 했는데 인프라 문서는 이 갈림길을 지웠다.
- 문제 2: `org-line-state.ts`가 웹 파일이면, 그 시험이 `tests/u44-org-briefing/web/`에 `.test.ts`로 놓일 때 include(`web/**/*.test.tsx`)에 걸리지 않는다. 시험이 조용히 안 돈다. PATH_TARGETS 95%는 그제야 빨개진다. U42·U43 선례는 순수 시험을 `server/`의 `.ts`로 둔다.
- 수정:
  - 린트 줄에 '웹 값 전용 블록 신설'을 적는다.
  - 순수 시험의 위치(`server/`, `.ts`)를 정한다.
  - include 두 줄이 다룬 파일 확장자를 한 줄 적는다.

### R-06 (Minor) `briefing` 경로 증가 어림이 문서마다 다르다

- 문서: `cicd-pipeline.md` 2절 묶음 (b).
- 문제: (b)의 '어림 +1,000~1,400B'는 PD-6을 따랐다. 그러나 NFR8.442는 '+700~1,100B'다. 한도 16,384B와 지금 13,968B 기준으로 둘 다 한도 안이라 판정은 같다. 다만 멈춤 기준과 어림이 두 값으로 퍼져 있어, 코드 요약의 전/후 표가 어느 어림과 대조되는지 모호하다.
- 수정: (b)에 'NFR8.442(+700~1,100)가 요구, PD-6(+1,000~1,400)이 설계 어림, 판정은 16,384B'로 한 줄 적는다.

### 검증 도구 결과

| 도구 | 결과 | 해석 |
|---|---|---|
| `gh run list --limit 3` | 3건 모두 failure, 3~5초(U42 44354997174, U36 44299361005, U43 44052117354) | 결제 문제로 시작하지 못한 상태가 문서의 4단계 설명과 맞다 |
| `vitest.config.ts` 항목 수 | PATH_TARGETS 89, perf 10파일 | 문서의 숫자와 맞다 |
| `scripts/check-bundle.mjs` 상수 | 709,610B, 16,384B 둘 | 문서의 숫자와 맞고, 판정선 705,238B는 도구가 강제하지 않는다는 서술도 맞다 |
| e2e 상태 점검(U36 "상한 = used", U39·U24·U32 순서 단언) | 상한 새지 않음 확인. 순서·높이 이동 주장은 R-04 | 위 항목 참조 |

기준선(`npm run build`, check-bundle)은 읽기 전용이라 직접 돌리지 않았다. 문서의 704,938B·13,968B는 U42 커밋 메시지와 일치하는 수치로만 확인했다.

### 요약

판정선·한도·CI 불변의 일관성과 둘째 서버·장부 주장은 실제 파일과 맞는다. 코드 생성 전에 고칠 것은 둘이다. `fact-pack.ts` 소유와 U33 단독 실행의 95%(R-01), NFR 추적의 빠진 12여 건과 잘못 연결된 1건(R-02)이다. 나머지는 Minor 4건이다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
