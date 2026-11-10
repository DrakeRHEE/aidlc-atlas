**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T08:35:31Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/functional-design/rules.md > BR223.1 (코드 요약의 "서버–규칙 불일치"와 같은 사안) | BR223.1은 non-positive 상태에서 "[추정] 배지 + 근거 펼침 유지"를 요구하지만, 서버 `src/server/u10-value-insights/savings.ts:62`는 `return { state: 'non-positive', currency: baseline.currency }`로 `basis`를 보내지 않는다. 그래서 실제 응답에서는 그 카드에 근거 펼침이 절대 보이지 않고, 화면의 이 분기는 치환 응답을 쓰는 단위·끝-끝 시험에서만 확인된다. 코드 요약에 정확히 기록되어 있고 고치지 않은 것은 단위 범위(서버 무변경, NFR2.241) 안에서 타당한 처리다 | 요청자가 둘 중 하나를 고른다 — (가) U23 `savingsOf`가 non-positive에도 `basis`를 보내게 고치고 U24 화면은 그대로 두기, (나) BR223.1에서 non-positive의 근거 펼침 요구를 빼고 해당 시험 기대를 맞추기. 결정 전까지 non-positive 근거 펼침은 구현됐으나 도달 불가 상태로 남는다 | New |
| R-02 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-requirements/security-requirements.md > NFR10.241 (진입 묶음 몫) | U24 몫(+2,500B 이하)은 지켰다(실측 +2,458B). 다만 내가 직접 돌린 `npm run check:bundle` 결과 진입 묶음은 **707,423B / 한도 709,610B**로 **남은 여유가 2,187B**뿐인데, 이번 인텐트의 남은 단위(히어로를 다시 쓰는 U25 등)에는 기록된 몫이 없다. NFR10.241은 U29 몫만 "불필요"로 다루고 U25 몫은 말하지 않는다 | 남은 단위들의 진입 몫을 지금 배분해 기록하거나(필요하면 U25도 처음부터 지연 분리 전제로), 한도 변경 여부를 요청자와 먼저 정한다. 한도는 단계를 통과시키려고 올리지 않는다는 team.md 규칙을 지킨다 | New |
| R-03 | Minor | src/web/u10-value-insights/insights-view.ts > `basisLines`·`basisValue` | "순수" 표시층인 `insights-view.ts`가 지연 문구 표 `part-messages.ts`를 정적으로 가져와 `hasPartMessage(labelKey)`로 basis 라벨 존재를 판정한다. BR223.2는 판정 기준을 `u10.value.basis.<labelKey>` 메시지의 존재로 적었는데, 실제 판정은 지연 번들 하나만 본다 — 앞으로 basis 라벨을 등록 문구(`messages.ts`)에 넣으면 메시지가 있는데도 그 항목이 조용히 사라진다. 또 전달받은 `t`는 두 함수에서 한 번도 쓰이지 않는 죽은 매개변수다 | 판정을 전달된 `t`(또는 등록·지연 두 번들 모두)로 바꾸고 쓰이지 않는 매개변수를 없애거나, "basis 라벨은 `part-messages.ts`에만 둔다"는 제약을 시험으로 고정한다(지금 키 규율 시험은 접두사·ko·en 대칭·겹침만 본다) | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/code-generation/code-summary.md > 계획과의 편차 7 | "모든 axe 검사 앞에 애니메이션 대기를 넣었다"고 적혔지만, 대기는 `tests/e2e/u24-value-dashboard/value-dashboard.spec.ts:79-87`의 이 명세 전용 지역 래퍼다. 공용 `tests/e2e/helpers/axe.ts`에는 `getAnimations` 대기가 없어 다른 명세는 같은 흔들림(페이드인 도중 색 측정)에 그대로 노출된다. 기준 자체는 그대로다(모든 등급 0건 — 공용 헬퍼가 등급 필터 없이 전 위반을 모은다) | 문장을 실제 범위("U24 명세의 axe 검사")로 고치거나, 대기를 공용 `axe.ts`로 올려 다른 명세도 같은 안정화를 받게 한다 | New |
| R-05 | Minor | src/web/u10-value-insights/SavingsCard.tsx > `SavingsCard` 실패 경로 | 청크·렌더 실패는 경계가 실패 문구 + [다시 시도]를 주지만(`boundary.tsx`의 `lazyPlace`), 요청 실패(`state.status === 'error'`)는 카드 안 실패 문구만 주고 다시 시도 수단이 없다. BR227.1은 "부품 안 오류 문구"만 요구하므로 규칙 위반은 아니지만, 같은 카드의 두 실패 경로가 회복 수단에서 갈린다(보증 카드·규모 행도 같은 모양) | 요청 실패에도 다시 시도 버튼을 주거나(훅의 실패 비보관 덕에 재요청이 바로 된다), 두 경로의 차이를 의도로 코드 요약·설계에 한 줄 남긴다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u24-value-dashboard` | 4 파일 / **32 통과** | 코드 요약의 server 32와 일치 |
| `npx vitest run --project web tests/u24-value-dashboard` | 4 파일 / **31 통과** | 코드 요약의 web 31과 일치 |
| `npx playwright test tests/e2e/u24-value-dashboard` | **7 통과** (15.8s) | 배치·1440 폭·리드 문장 ko·en·절감 4상태 axe 라이트·다크·요약 탭 줄·기준선 저장 반영·빈 띠 모두 녹색 |
| `npm run build` + `npm run check:bundle` | `entry load index.html: 707423 bytes gzip over 3 files (limit 709610)`, `value-insights path: 7220 bytes gzip over 4 files (limit 30720)`, `ok - not reached statically from index.html` | B안의 핵심 주장 확인 — 지연 문구·부품이 진입에서 빠지고 정적으로 도달하지 않는다. 진입 707,423B·청크 7,220B는 코드 요약 실측값과 정확히 일치 |
| traceability·manifest 경로 검증(JSON 읽기) | upstream 63 = coverage 63, OK 57 / N/A 6(6건 모두 사유 기재), 모든 target 파일 존재, manifest 39 writes 전부 존재 | 상류 누락·깨진 참조 없음. N/A 6건은 U23·U25 소유 또는 불변 유지로 타당 |
| `npm run verify` | 미실행(지시에 따름) | 코드 요약 기록(exit 0, 단위 2,067·e2e 151)은 위 네 실행과 묶음 실측이 뒷받침한다. 전체 커버리지 96.95%·순수 2파일 100%는 내가 다시 재지 않았다 |

### Summary

규칙 대조에서 BR221(조각 순서는 계약 `LEAD_FRAGMENT_KEYS` 그대로, "최근 8주:" 고정, partial-trace p = 같은 응답 `decision-trace.pct` 정수 half-up·available=false면 추적률 생략, cost-caveat 단서, 전 조각 공백 → 블록 생략), BR222~BR227(보증 4행·링크 3+1, 절감 4상태+unavailable, 자리 4개·block 중복 수집 오류·order 동률 수집 순서, 대시보드만 maxContentWidth 1440·900px 경계 유지·OrgTable 이동만, 캐시 키 dataVersion 포함·실패 비보관·다음 틱 삭제·세대 검사)은 코드에서 모두 확인됐고, 개입률이 서버에서 0~100으로 오는 것·자릿수 관례(끝 .0 생략)가 기존 `hoursWithDays`·히어로 표기와 같은 것까지 맞았다. 보증 링크 접근 이름 수정(`ariaLabel = 보이는 글자 + ": " + 행 라벨`)은 label-content-name-mismatch의 올바른 해소이고, axe 기준은 등급 무관 0건 그대로다. 남는 것은 서버가 non-positive에서 basis를 주지 않아 BR223.1의 근거 펼침이 실제로는 도달 불가라는 기록된 불일치 1건(요청자 결정)과, 진입 묶음 여유 2,187B에 남은 단위 몫이 배분되지 않은 점이다.

**Verdict:** READY
