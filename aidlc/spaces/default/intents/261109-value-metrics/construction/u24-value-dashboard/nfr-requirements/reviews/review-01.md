**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T05:26:58Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-requirements/security-requirements.md > NFR10.241 | 묶음 몫 +2,500B가 빠듯하고, 넘칠 때 쓰겠다는 지연 묶음 분리로는 큰 덩어리가 빠지지 않는다. (1) 크기 비교: u9 `messages.ts`(ko·en 약 107쌍)는 원본 10,800B, gzip 3,442B다. U24는 리드 템플릿·보증·절감 4상태·근거 항목·기준선 폼·지렛대 줄·규모 행 문구로 대략 50~60쌍이 생기므로 메시지만 1.6~2KB가 될 것으로 보인다. 여기에 부품 6개·훅·registry card-list 확장·ListSlot·Dashboard 재배치 코드가 더해진다. 비교 선례로, U16의 탭 본문 4개를 분리했을 때 진입 묶음이 3,395B 줄었다(`scripts/check-bundle.mjs`의 GOVERNANCE_PLUGINS 주석). (2) 분리해도 남는 것: `registry.ts:136`은 `import.meta.glob('../u*/register.ts', { eager: true })`로 등록을 즉시 모으고, u9 선례(`src/web/u9-traceability/register.ts`)를 보면 부품은 `lazy()`로 빠져도 `messages: U9_MESSAGES`는 진입 묶음에 남는다. 그러니 분리로 빠지는 것은 부품 코드뿐이다. (3) `BaselineSettingsSection`은 자리가 아니라 web-u2 `SettingsPage`가 직접 가져오는 부품이라 "자리의 lazy 등록"으로는 나뉘지 않는다. (4) 분리 모양(이름 붙은 묶음 그룹을 `vite.config.ts`에 둘지, `CHART_CHUNKS`에 경로 한도를 둘지, u9처럼 등록 수준 `lazy()`만 쓸지)이 정해져 있지 않다. (5) 남는 2,145B 안에 U25·U28만 있고, U24가 만든 규모 자리에 조각을 더하는 U29의 몫은 빠져 있다. | 다음을 NFR10.241에 적는다. 메시지는 분리해도 진입 묶음에 남는다는 점과 그 예상 크기. 분리 방식(u9의 등록 수준 `lazy()` 선례인지, 이름 붙은 묶음 그룹 + `check-bundle.mjs` 경로 한도 선례(U19·U21)인지)과 `BaselineSettingsSection`의 처리. 분리 뒤에도 몫을 넘으면 한도를 바꾸지 않고 요청자에게 묻는다는 멈춤 조건. U29 몫(또는 U29가 화면 코드를 더하지 않는다는 근거). | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-requirements/performance-requirements.md > NFR1.242 | "화면당 1회"를 모듈 수준 캐시로 지키겠다고 했지만, 캐시가 언제 비워지는지와 실패를 기억하는지가 정해지지 않았다. 모듈 캐시는 앱이 떠 있는 동안 계속 살아 있다. 그래서 설정에서 기준선을 PUT으로 저장하고 [절감 추정 카드 보기 →]로 대시보드에 가면(BR224.2·AC2.2.3) 저장 전 응답(savings.state=unset)이 그대로 보일 수 있다. 데이터 출처를 바꿀 때(POST /api/v1/sources)도 같다. 실패한 요청을 캐시에 남기면 다음 방문에도 다시 요청하지 않아 부품 안 오류 문구가 계속 남는다(BR227.1의 회복 경로). 검증 칸의 "요청 수 단언"은 중복을 줄였는지만 보고, 낡은 값이나 회복은 확인하지 않는다. FD(functional-spec.md 9행)에도 캐시가 얼마나 살아 있는지는 적혀 있지 않다. | NFR1.242에 캐시가 살아 있는 범위를 적는다(예: 화면 방문 한 번 동안만 유지하고, 마운트가 풀리거나 경로가 바뀌면 비움). 기준선 저장이나 출처 전환이 성공하면 캐시를 비운다고 적는다. 실패는 캐시에 남기지 않는다고 적는다. 다음 단위 시험을 더한다: 같은 방문 안에서는 1회, 저장 뒤 다시 방문하면 새로 요청, 실패한 뒤 다시 방문하면 다시 시도. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-requirements/performance-requirements.md > NFR1.241 검증 | "기존 perf·e2e 스위트 녹색"만으로는 새 부품의 표시 시간을 확인하지 못한다. 기존 대시보드 3초 시험(`tests/e2e/u3-hierarchy-people/hierarchy.spec.ts` 66행)은 `dashboard-org-link` 조직 링크만 기다린다. 리드 문장·보증·절감 카드가 늦게 떠도 이 시험은 통과하고, OrgTable이 오른쪽 열로 옮겨져도 마찬가지다. | 첫 표시 3초에 u10 부품을 넣는지 뺄지를 적는다. 넣는다면 e2e에서 리드 문장과 두 카드가 `DASHBOARD_MS` 안에 나타나는지 단언을 더한다. 뺀다면 스켈레톤만 3초 안에 나오면 된다는 기준을 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-requirements/security-requirements.md > NFR3.241 검증 | 절감 4상태(unset·estimated·currency-mismatch·non-positive)마다 axe를 돌리겠다고 했지만, e2e에서 각 상태를 어떻게 만드는지가 없다. 기준선 PUT은 앱 데이터 폴더에 실제로 써서 남기 때문에, 그대로 하면 기준선이 없다고 가정하는 다른 대시보드 명세의 상태가 바뀔 수 있다. | 상태를 만드는 방법을 적는다. 예: U26의 `trace.spec.ts` 선례처럼 실행 중에 만든 임시 작업 공간을 쓰거나 `page.route`로 응답을 바꾸는 방법, 그리고 각 명세가 끝난 뒤 기준선을 되돌리는 방법. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-requirements/security-requirements.md > NFR9.241 | 경로별 기준(PATH_TARGETS)을 받는 파일이 `lead-template.ts` 하나뿐이다. U27은 새 판정 로직을 순수 파일로 따로 떼어(`label-visibility.ts`) 100%로 들였는데, U24에도 같은 성격의 로직이 부품과 훅 안에 남아 있다. 근거 항목의 labelKey 대응과 unit별 형식(BR223.2, 모르는 키는 생략), 지렛대 줄·규모 행의 조각별 생략(BR226.1·226.2), 절감 4상태 분기(BR223.1), 모듈 캐시의 중복 억제 로직이다. 또 `vitest.config.ts`의 include는 단위별로 직접 나열하는데(190~193행), 새 시험 폴더 `tests/u24-value-dashboard/`를 등재한다는 언급이 없다. | 위 로직마다 순수 파일로 떼어 95%(소유 `u24-value-dashboard`)로 등재할지, 떼지 않는다면 그 이유를 적는다. 새 시험 폴더를 node·jsdom 두 프로젝트의 include에 등재한다고 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-requirements/security-requirements.md > NFR11.241 | "ESLint 단위 목록에 u10 행 추가"가 어떤 규칙인지 정해지지 않았다. 지금 `eslint.config.js`의 `u10Whole`은 서버 단위에만 걸려 있고, `WEB_RESTRICTED_PATTERNS`에는 웹 `src/web/u10-value-insights/`를 막는 패턴이 없다. 그래서 "web-u3·u4는 u10을 가져오지 않는다"를 지금 규칙으로는 어겨도 린트가 실패하지 않는다. 또 web-u2만 직접 배치로 u10을 가져와도 되므로 예외 블록이 필요하다. | 규칙 모양을 적는다. 웹 쪽 u10 금지 패턴을 `WEB_RESTRICTED_PATTERNS`에 더하고, u10 자기 폴더와 web-u2에는 예외 블록을 두는 식이다(u8 블록 선례). u10 폴더 자신은 visual-kit·contracts·u3 slots 도우미만 가져온다는 것도 같은 블록에서 강제한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 스테이지 검증 도구 | 해당 없음 | 이 단계에 실행할 검증 도구가 지정되지 않았다. 대신 기존 코드를 직접 대조했다. |
| `gzip -9 src/web/u9-traceability/messages.ts` | 10,800B → 3,442B | ko·en 메시지 약 107쌍의 크기다. U24 메시지만으로 1.6~2KB가 되리라는 추정의 근거다(Major 1). |
| `registry.ts`·u9 `register.ts` 대조 | 등록은 eager glob, 부품만 `lazy()`, 메시지는 즉시 등록 | 지연 분리를 해도 메시지는 진입 묶음에 남는다(Major 1). |
| `hierarchy.spec.ts` 3초 시험 대조 | 조직 링크만 기다림 | 새 부품의 표시 시간은 확인되지 않는다(Minor). |
| traceability.json 대조 | NFR1~NFR11 11개 모두 덮임, 대상 id가 파일 행과 일치 | NFR5를 N/A로 둔 사유(쓰기는 U23 PUT, NFR5.231 — `eslint.config.js`의 u10ReadOnlyMessage에도 있음)는 타당하다. |

### Summary

인셉션 NFR1~11은 빠짐없이 덮였고, 대상 id도 파일 행과 맞는다. 승인 전에 따져볼 것은 두 가지다. 첫째, 묶음 몫 +2,500B가 빠듯한데 넘칠 때의 대책(지연 분리)으로는 즉시 등록되는 메시지와 직접 배치되는 설정 섹션이 진입 묶음에서 빠지지 않는다. 둘째, "화면당 1회" 모듈 캐시가 언제 비워지는지가 정해지지 않아, 기준선을 저장한 뒤 대시보드에 저장 전 값이 보일 수 있다.

**Verdict:** READY
