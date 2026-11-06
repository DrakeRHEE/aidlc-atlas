## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-design/performance-design.md > 1절 진행률 경로 (의사 코드 `directory.intentRecordByKey(snapshot)`, `store.get()`) | 지금 코드에는 `intentRecordByKey`가 없다. U3 디렉터리 색인(`DirectoryIndex.intentByKey`)의 값은 `DirectoryIntent`(detail·summary·group·localDate)뿐이고 `stageChecklist`가 들어 있지 않다. `stageChecklist`는 `snapshot.workspaces[].spaces[].intents[]`의 `IntentRecord`에만 있다. 이 레코드는 `intentKey = spaceKey/dirName`으로 이어야 하는데, 스냅샷 색인(`SnapshotIndex`)에도 레코드 조회가 없다. 또 기존 U3 경로는 `await cache.directory()`로 `{snapshot, dir}`를 받는데, 설계는 `store.get()`을 await 없이 쓴다고 적었다. "캐시 없음 + 지난 색인 재사용"이라는 50ms 근거가 지금 코드로는 성립하지 않는다. 요청마다 workspaces를 훑어 맵을 만들면 인텐트 2,000개에서 key 50개만 묻는 요청도 O(전체)가 된다. | 스냅샷마다 한 번 만드는 `recordsByIntentKey` 조회를 설계에 명시한다. 예를 들어 `progress.ts` 안에서 `snapshotId`를 키로 한 WeakMap/마지막 1개 메모이즈로 `snapshot.workspaces`를 훑어 `Map<intentKey, IntentRecord>`를 만든다. intentKey 조립은 `directory/build.ts`의 `${spaceKey}/${record.dirName}`과 같게 하고, 조립 규칙 한 곳을 공유한다. 경로는 `cache.directory()` 또는 `store.get()` 중 하나로 정하고, `/intents/facets`와 같은 데이터 모드 전환 가드가 필요한지도 적는다. 규모 시험에는 "첫 호출의 색인 구축 시간"과 "이후 호출"을 나누어 잰다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-design/security-design.md > 4절 (ESLint `no-restricted-imports` 두 파일 경로 블록) | `eslint.config.js`는 `no-restricted-imports`를 나중 블록이 통째로 바꾸는 방식이다. 코드 주석에도 "flat config replaces the list"라고 되어 있다. `src/web/**` 블록(`WEB_RESTRICTED_PATHS`, `WEB_RESTRICTED_PATTERNS`)이 있어서, `title.ts`·`list-model.ts`용 블록이 react 금지만 적으면 지난 웹 제한(time-rules 내부, markdown 등)이 이 두 파일에서 풀린다. | 새 블록에 `WEB_RESTRICTED_PATHS`·`WEB_RESTRICTED_PATTERNS`를 그대로 펼쳐 넣고 react, react-dom, `@cloudscape-design/*`만 더한다. 이를 확인하는 린트 시험(또는 금지 import 한 줄을 넣은 픽스처)을 한 줄 더한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-design/logical-components.md > 1절 앱 틀 / aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-design/performance-design.md > 3절 | `NowProvider`를 어디에 두는지 정해져 있지 않다. `shell-context.tsx`의 주석대로 `ShellLayout`은 라우트마다 다시 마운트되므로 거기에 두면 이동할 때마다 틱이 다시 시작되고 상대 시간이 흔들린다. `useTitleTarget` 문맥의 위치도 같다. | `NowProvider`와 제목 대상 문맥을 `App.tsx`의 `ShellProvider` 안쪽, `RouteOutlet` 바깥에 마운트한다고 적는다. 라우트 이동 뒤에도 `setInterval`이 하나만 도는지 확인하는 시험을 더한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-design/logical-components.md > 4절 RelativeTime 툴팁 | 툴팁이 WCAG 1.4.13의 세 조건(닫을 수 있음, 포인터를 올려도 유지, 계속 유지)을 지키도록 요구는 정했지만, 구현 방식은 적혀 있지 않다. 표 칸이나 `overflow` 안에서 잘리지 않게 하는 방법(포털 또는 위치 고정), 칸에서 툴팁으로 포인터가 옮겨가는 사이 간격에서 닫히지 않게 하는 지연이나 겹침이 없다. 성능·접근성 시험 표(performance-design 7절)에도 키보드 시험이 따로 없다. | 툴팁을 body 포털 또는 `position: fixed`로 그린다고 정하고, 닫힘 지연(예: 100ms) 또는 칸과 툴팁이 겹치는 모양을 적는다. `relative-time.test.tsx`에 호버 유지, Esc 닫힘 + 포커스 유지, 포커스 이동 닫힘 세 케이스를 명시한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-design/traceability.json > upstream_ids | 상류 NFR 중 NFR3.51, NFR3.52, NFR9.51, NFR9.52, NFR10.52, NFR11.52(기술 선택 문서의 6개)가 `upstream_ids`와 `coverage`에 없다. 내용은 logical-components 2·4절에 다루어져 있으나 추적표에서는 누락으로 보인다. | 6개 ID를 `coverage`에 추가하고 대상 절(logical-components 2·4절, security-design 4절)을 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u14-polish-fixes/nfr-design/performance-design.md > 6절 진입 묶음 | U14 증가분 5,000B 상한은 `check-bundle.mjs`가 강제하지 않는다. 그 스크립트는 전체 한도 709,610B만 본다. 다음 인텐트 몫 1.6KB 여유는 코드 요약의 기록에만 의존한다. 한도를 늘리지 않는다는 점은 지켜진다. | 코드 생성 완료 조건에 "측정값 기록 + 703,016B 기준 대비 증가 5,000B 이하"를 단위 시험 또는 코드 요약 점검 항목으로 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조: 라우트 순서 | `/intents/facets`가 이미 `/intents/:intentKey`보다 먼저 선언되어 있다(routes.ts 243, 248행). 정적 경로는 어차피 파라미터 경로보다 우선한다. | `/intents/progress`는 `facets` 바로 옆에 두면 문제없다. |
| 코드 대조: 파비콘 | `vite.config.ts`는 root `src/web`, `assetsInlineLimit: 0`이고 `index.html`에 icon 링크가 없다. Vite는 `<link rel="icon" href="./favicon.svg">`를 처리해 `assets/favicon-<hash>.svg`로 내보낸다. `app.ts`는 `/assets/`를 1년 불변 캐시로 서빙하고 CSP는 `img-src 'self' data:`이다. 지금 `/favicon.ico`는 404이며 이 동작은 그대로다. | 해시 설계가 실현 가능하다. 파비콘은 `check-bundle`의 진입 JS·CSS 계산에 들어가지 않는다. |
| 코드 대조: ButtonDropdown | 설치된 Cloudscape는 `type: 'checkbox'` 항목을 지원하고 항목 `li`에 `data-testid={item.id}`를 낸다. | 항목 id = 지난 testid 설계가 구현 가능하다. 기존 `tabTo(...)`·`aria-pressed` 시험의 수정은 functional-design 쪽에 이미 기록되어 있다. |
| 코드 대조: 기존 한도 | `ENTRY_GZIP_LIMIT` 709,610B, `PATH_TARGETS` 증가(17→20), 단언 수 유지를 그대로 유지한다. 한도와 커버리지 기준은 약해지지 않는다. | 약화 없음. |
| 상류 NFR 커버리지 | `nfr-design/traceability.json` 19개 ID는 모두 OK이고 설계 절에 대응한다. 위 Minor의 6개만 누락. | 내용상 빠진 NFR은 없다. |

### Summary

보안·신뢰성·접근성·성능 설계는 대체로 지금 코드와 맞고 구현 가능하다. 가장 큰 문제는 진행률 경로가 기대는 `intentRecordByKey`가 존재하지 않고(단계 목록은 스냅샷의 workspaces 레코드에만 있음) 요청마다 만들 수는 없다는 점이므로, 스냅샷 단위 조회를 설계에 명시해야 한다. Major 1건이라 READY로 두되 나머지 Minor는 코드 생성 전에 반영하길 권한다.
