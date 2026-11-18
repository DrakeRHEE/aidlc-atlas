## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-18
**Iteration:** 1
**Verdict Dictated:** no

자문(advisory) 검토다. 검토한 문서는 `cicd-pipeline.md`, `infrastructure-specification.md`, `monitoring-design.md`, `traceability.json`이다. 위쪽 NFR 설계와 요구, 실제 파일(`ci.yml`, `vitest.config.ts`, `playwright.config.ts`, `check-bundle.mjs`, `tests/e2e/helpers/briefing.ts`, U33·U35·U36·U32 e2e 명세)과 대조했다.

실제 파일과 맞는 것:
- perf 10파일
- 린트 경계 메시지 56
- `ci.yml`의 작업 5개(verify 2, e2e 2, audit 1)
- 최신 실행 44299361005(U36, 3초 만에 실패)
- 진입 한도 `ENTRY_GZIP_LIMIT` 709,610B
- 판정선 706,307B가 한도 안이고, 뒤 단위 U44의 +128B를 더해도 한도 안이다
- `briefing-settings`·`briefing-controls` 한도 4,096B
- 청크 넘침 기본 길(PD-2)이 NFR8.422와 같은 순서
- CI 설정 변경 주장과 모순되는 곳은 없다. `playwright.config.ts`·`ci.yml`·README는 바꾸지 않는다고 일관되게 적혀 있다.

### 발견 사항

**R-01. Major** — `cicd-pipeline.md` 2절(시험+커버리지), `infrastructure-specification.md`(시험 실행 환경)
- 문제: 새 시험 폴더 `tests/u42-screens-lists-settings/web/`가 `vitest.config.ts`의 `web` 프로젝트 `include`에 들어가야 하는데 두 문서에 이 변경이 없다. U36·U43은 각각 한 줄씩 직접 더했다(`vitest.config.ts` 341·345·503·506행). 이 한 줄이 빠지면 새 화면 시험이 한 개도 돌지 않는다. 그러면 `npm test`는 녹색이고, 줄 커버리지도 실제로는 줄 수 있다. 같은 문제가 `.ts` 시험에도 있다. LC-11이 말하는 'u1.css에 px 너비 글자 없음'과 토큰 대조 시험은 jsdom이 필요 없는 평문 시험이라 node 프로젝트 `include`가 따로 필요하다.
- 고칠 것: `cicd-pipeline.md` 2절에 `vitest.config.ts` `include` 두 줄(web `.test.tsx`, 평문 `.test.ts`)을 U42가 더한다고 적는다. '새 시험 개수가 실제로 돈다'는 확인도 넣는다. 예를 들어 `npm test` 결과의 U42 시험 파일 수를 코드 요약에 적는다. `ci.yml`은 그대로라는 문장은 유지한다.

**R-02. Major** — `traceability.json` coverage
- 문제: 위쪽 NFR 설계가 넘기는 ID 20개 가운데 `NFR3.422`(트리 320px·1px 선·선 높이), `NFR8.423`(`briefing-controls` 한도), `NFR8.424`(다른 지연 경로·탐색 청크), `NFR2.423`(화면 글자는 React 글자 자식), `NFR2.361`이 `upstream_ids`와 `coverage`에 없다. 본문에는 일부가 있다. 트리 폭은 명세 3절 표에, `briefing-controls`와 `governance-plugins`·`value-insights`는 cicd 묶음 (c)(d)에 있다. 하지만 `NFR2.423`은 어느 문서에도 확인 항목이 없다. 이 단위가 NFR을 모두 덮었는지 기계로 확인할 수 없다.
- 고칠 것: 다섯 ID를 `upstream_ids`와 `coverage`에 더한다.
  - `NFR3.422` → 명세 3절(첫 서버)과 e2e 판정(트리 칸 높이 = 표 칸 높이 ±2px, 테두리 1px)
  - `NFR8.423` → 묶음 (c)
  - `NFR8.424` → 묶음 (d)
  - `NFR2.361` → N/A
  - `NFR2.423` → 시험 한 줄. 예를 들어 새 화면 시험에서 플러그인 이름·버전 배지에 태그가 들어간 값을 글자로만 그리는지 확인한다.

**R-03. Minor** — `infrastructure-specification.md` 3절, `cicd-pipeline.md` 2절 e2e
- 문제: 첫 서버(4781) 명세는 axe를 라이트·다크 둘 다로 본다. 그러려면 `/api/v1/settings`의 테마를 바꾼다. 같은 서버를 쓰는 다른 명세는 U35처럼 `reset`(dataMode·language·theme 되돌리기)을 `beforeEach`·`afterEach`에 둔다. U42의 첫 서버 쪽 정리 방법이 문서에 없다. `resetFakeBriefing`은 둘째 서버만 되돌린다. 테마나 언어가 남으면 뒤에 도는 U43 명세가 흔들린다.
- 고칠 것: U42 명세가 첫 서버에서 테마·언어를 바꿀 때 `afterEach`에서 기본값(demo, ko, light)으로 되돌린다고 적는다.

**R-04. Minor** — `infrastructure-specification.md` 3절, `security-design.md` SD-4 대비
- 문제: SD-4는 axe 대상에 '설정(… 불러오기 중)'을 넣었고 NFR6.421은 불러오기 실패 안내를 요구한다. 그런데 LC-12와 명세 3절의 e2e 대상에는 켜짐·꺼짐·오류만 있다. 불러오기 중·실패는 jsdom 단위 시험만 있다. 불러오기 실패의 axe와 [다시 시도] 키보드 접근은 어디서도 확인하지 않는다.
- 고칠 것: e2e에 `page.route`로 `briefing-controls` 청크를 막는 장면 하나를 더해 실패 안내와 [저장] 상태를 axe로 본다. 하지 않을 거면 '불러오기 중·실패의 axe는 단위 시험의 의미 확인으로 대신한다'고 이유와 함께 적는다.

**R-05. Minor** — `infrastructure-specification.md` 3절 및 SD-5(`resetFakeBriefing` 변경)
- 문제: 지금 `resetFakeBriefing`은 `{enabled:false, periodLimit:200, modelId}`만 보낸다. 여기에 `profileName:''`·`region`을 더하면 U36의 `renewal()`(켜고 → 초기화 → modelId만 바꿈)은 모델을 바꾸기 전에 이미 받는 곳이 달라진다. 이 경로는 지금도 needs-renewal이 되니 결과는 같을 가능성이 크다. 하지만 이 도우미는 U32·U33·U35·U36 네 곳이 `afterEach`·`beforeEach`로 쓰고 둘째 서버 상태를 공유한다. 문서는 '녹색이어야 한다'만 적고, 어떤 명세가 이 변화에 기댈 수 있는지(동의가 valid로 남아야 하는 장면)는 적지 않았다.
- 고칠 것: 코드 생성 전에 `enableFakeBriefing` 없이 `resetFakeBriefing` 뒤 동의 상태 valid를 기대하는 장면이 있는지 U33·U35·U36 명세를 훑어 그 결과를 한 줄로 적는다. 비교할 기준은 변경 전 e2e 243개 녹색이다. 변경 직후 그 네 명세를 먼저 따로 돌린다.

**R-06. Minor** — `cicd-pipeline.md` 2절 묶음 (b)
- 문제: 넘칠 때 옮길 것이 NFR8.422(상한 상태·상한 검사·`saveBodyOf`)와 PD-2(`saveBodyOf`·400 필드 오류 매핑)에서 서로 다르고, cicd 문서는 후자만 적었다. 또 PD-2의 어림(`briefing-settings` 3,850~4,050B, `briefing-controls` 3,650~3,900B)은 두 청크 모두 한도 가까이라, 옮기면 `briefing-controls`의 남은 여유가 더 줄어 (c)에서 바로 멈출 수 있다. 문서는 그 가능성과 멈춘 뒤 선택지(예: 폼에서 `REASONS` 문구를 줄이기)를 말하지 않는다.
- 고칠 것: (b)에 옮길 목록을 PD-2와 같게 맞추고, 옮긴 뒤 (c)가 넘으면 '멈추고 요청자에게 묻는다'는 현재 문장에 선택지 후보를 한 줄 더한다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `gh run list` | 최신 3건 모두 `completed failure`, 3~4초(U36 44299361005, U43, U35) | 문서의 CI 상태 서술과 일치한다. '시작하지 못함' 기준(작업 5개, 단계 0개)도 `ci.yml` 작업 5개와 맞다 |
| `vitest.config.ts` 대조 | perf 10파일 맞음. 새 U42 폴더의 `include` 항목은 아직 없다 | R-01 근거 |
| `eslint.config.js` `message:` 개수 | 56 | 문서의 '메시지 56 그대로'와 일치한다 |
| `scripts/check-bundle.mjs` | 진입 한도 `678_890 + 30_720 = 709,610` | 판정선 706,307B는 한도 안이고, 판정선은 문서 규칙이지 도구가 강제하지 않는다. 아래 요약 참고 |

### Summary

CI 설정 파일을 바꾸지 않는다는 주장은 사실이고, 묶음 기준과 넘침 때의 순서도 NFR과 PD-1·PD-2에 맞는다. 다만 새 시험 폴더를 `vitest.config.ts` `include`에 더하는 일이 빠져 있고(R-01), 추적표가 NFR 5개를 놓쳤다(R-02). 이 둘은 Major이지만 한도(2개) 안이라 READY이고, 기록을 고친 뒤 코드 생성에 들어가는 것을 권한다. 판정선 706,307B는 `check-bundle.mjs`가 아니라 코드 요약의 수치로만 확인되니, 커밋 전 3단계 재측정(Node 22·24)에서 직접 대조해야 한다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
