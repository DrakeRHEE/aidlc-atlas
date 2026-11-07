**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

대상: `construction/u19-explorer-master-detail/nfr-design/{performance-design.md, security-design.md, logical-components.md, traceability.json}`. 업스트림(`nfr-requirements/*`, `functional-design/*`)과 실제 코드(`api.ts`, `use-explorer-data.ts`, `LazyCostCharts.tsx`, `vite.config.ts`, `scripts/check-bundle.mjs`, `src/server/u3-hierarchy-people/routes.ts`)를 대조했다. 보안 설계(security-design.md)는 NFR2.191~NFR11.191 행을 대체로 충족하며 구조도 일관된다. 막는 문제는 성능 설계와 논리 구성 쪽 가정이 코드와 맞지 않는 부분이다.

### Critical

없음.

### Major

1. **진행 중 수 질의의 `pageSize=1` 가정이 서버에서 거부된다** — `performance-design.md` 의 "Assumptions & Open Questions"(가정 1)와 3절.
   - 가정은 "`pageSize` 최소(1)로 불러 `meta.page.total`만 읽는다 — 기존 질의 파라미터 범위 안"이라고 쓴다.
   - 실제 `/intents` 질의 스키마(`src/server/u3-hierarchy-people/routes.ts` 의 `intentsQuery`)는 `additionalProperties: false`이고 허용 키가 `orgKey, projectKey, spaceKey, status, scope, harness, from, to, page`뿐이다. `pageSize`는 없다. 쪽 크기는 서버 상수 `PAGE_SIZE = 20`(`src/shared/contracts/common.ts`)로 고정되어 있다. `pageSize=1`을 붙이면 400이 난다.
   - 클라이언트 `fetchIntents`(`src/web/u1-walking-skeleton/api.ts`)의 `IntentQuery`에도 `status` 필드가 없다(서버는 `status=in-flight`를 받는다). 이 클라이언트 확장은 어느 설계 문서에도 없다.
   - `pageSize`를 쓰려면 `src/server/`를 바꿔야 해서 NFR2.191(서버 표면 불변)과 충돌한다. 가정이 틀렸으므로 비용 절감 논거도 사라진다. 응답 본문은 최대 20건이고 로컬 호출이라 부담이 작다.
   - 조치: `pageSize` 가정을 지우고 "기존 `page=1` 한 쪽(최대 20건)을 받아 `meta.page.total`만 읽는다"로 고친다. `IntentQuery`에 선택 필드 `status`를 더하는 `u1/api.ts` 변경을 `logical-components.md` 부품 지도(ExplorerDetailPanel 또는 api.ts 행)에 명시하고, `fetchIntents` 호출 시험이 `status=in-flight`가 URL에 실리는지 확인하게 한다.

2. **새 지연 묶음에 대한 `check:bundle`의 "not reached statically" 검사가 자동으로 생기지 않는다** — `performance-design.md` 1절, `traceability.json` NFR10.191 행.
   - 설계는 "`explorer-panel` 청크 … `check:bundle`의 'not reached statically' 확인"이라고 쓴다. 실제로 이 검사는 `scripts/check-bundle.mjs`의 `CHART_CHUNKS`에 하드코딩된 이름(`cost-charts`, `report-charts`)만 대상으로 한다(`checkChartChunks`). 묶음 이름은 `vite.config.ts`의 `codeSplitting.groups`에서 이름 붙은 그룹이 있어야 매니페스트에 나타난다.
   - 새 청크를 위한 그룹과 `CHART_CHUNKS` 항목(한도 포함)을 더하는 작업이 설계 어디에도 없다. 그대로 구현하면 `ExplorerDetailPanel`은 이름 없는 자동 분할 청크가 된다. 진입 묶음에서 빠지는 것은 `import()` 때문에 사실이지만, "정적으로 닿지 않음"과 크기 한도를 보장하는 검사는 없다. `entryGzipBytes`의 진입 한도 검사만 간접으로 지켜 준다.
   - `LazyCostCharts`가 그대로 복제할 수 있는 선례라는 서술은 이 부분에서 성립하지 않는다.
   - 조치: 둘 중 하나를 고른다. (a) `vite.config.ts`에 `explorer-panel` 그룹을 더하고 `scripts/check-bundle.mjs`의 `CHART_CHUNKS`에 한도와 함께 등록한다. 이 경우 `vite.config.ts`, `scripts/check-bundle.mjs`, `check-bundle` 단위 시험을 부품 지도와 코드 변경 목록에 넣는다. (b) 이름 없는 자동 분할을 받아들이고, "진입 한도 검사가 유일한 방어선이며 별도 `not reached statically` 검사는 없다"로 문구를 고친다. 한도는 NFR10.191의 진입 한도 709,610B가 그대로 지켜 준다.

3. **패널 실패 격리(NFR9.191)가 선택한 구현과 맞지 않고, 청크 로드 실패 경계가 설계에 없다** — `performance-design.md` 1·3절, `logical-components.md` 부품 지도(ExplorerDetailPanel 행).
   - 3절은 진행 중 수 질의를 `useKeyedRequest`로 두라고 한다. 이 훅은 `use-explorer-data.ts` 안의 비공개 함수이고(내보내지 않음), 실패하면 `useShell().reportError(err)`로 앱 틀의 알림 영역에 오류를 올린다. NFR9.191·`tech-stack-decisions.md`는 "오류가 패널 안에만 보이고 트리·목록은 그대로"를 요구한다. 지금 선택으로는 앱 전체 알림으로 번져 요구와 어긋난다. 실패해도 `loading=false, value=null`로 끝나 패널 안에 보일 상태 신호도 없다.
   - 지연 청크 자체의 로드 실패도 같은 문제다. `LazyCostCharts`에는 `ChartBoundary`(오류 경계 + 다시 시도)가 있어 청크 실패가 그 자리에만 보인다. 이 단위 설계는 "기존 지연 차트 방식 그대로"라고만 쓰고, 경계 래퍼 부품(`app-shell`이 `u1`을 가져올 수 없으므로 `u1` 안에 두어야 한다)과 청크 실패 시험을 부품 지도·시험 구성에 넣지 않았다. 지금 부품 지도에는 `ExplorerDetailPanel`(지연)뿐이다.
   - 조치: (a) 진행 중 수 질의에 패널 안 오류 상태를 돌려주는 방식(`reportError`를 부르지 않는 질의 훅, 또는 내보낸 훅에 옵션)을 정하고 어느 파일에 두는지 쓴다. (b) 등록 대상 래퍼(Suspense + 오류 경계 + 다시 시도)를 `u1-walking-skeleton/` 안의 부품으로 부품 지도에 올리고, 청크 로드 실패 시 트리·목록이 유지되는 시험을 NFR9.191 시험 구성에 더한다.

### Minor

1. **1초 단언 구조의 모호함** — `performance-design.md` 2절. "예열 전 첫 선택"과 "예열 후 두 번째 선택"을 한 시험 안에서 이어 재면 예열 단언이 첫 로드 단언의 뒤가 되어 청크가 이미 로드된 상태가 된다. 두 단언은 새 `page`/컨텍스트에서 각각 따로 도는 시험으로 쓴다고 못 박는다. `cost.spec.ts`의 `Date.now()` 방식과 `SCREEN_MS` 상수 패턴 자체는 그대로 쓸 수 있다.
2. **추적 파일 대상 표기가 본문에 없다** — `traceability.json`.
   - NFR4.191 행은 "security-design.md (no new sample values…)"를 가리키지만 `security-design.md`에 이 항목을 다룬 절이 없다.
   - NFR8.191은 `logical-components.md` "component map"의 `u1.panel.*`/`u7.panel.switchToGuide` ko·en을 가리키나 부품 지도에 그 문구 키가 없다.
   - NFR10.192의 "existing Cloudscape parts, React.lazy fixed import"도 부품 지도에 명시되어 있지 않다.
   - NFR2.191의 "동적 `<style>`·`style` 조립 금지"도 `security-design.md` 1절에 옮겨지지 않았다.
   - 17개 ID는 모두 업스트림 NFR 행과 일치하지만, 대상 절이 실제 문장을 갖도록 각 문서에 한 줄씩 더한다.
3. **공유 저장의 수명** — `logical-components.md` 부품 지도(공유 저장 행). "비어 있으면 useAvailable false"만 있고, 탐색 화면을 떠날 때 저장을 비우는 시점(언마운트, 범위 변경)이 없다. 다른 화면으로 가도 이전 선택의 조각이 남으면 분할 패널이 오래된 내용으로 가용 판정될 수 있다. 비우는 규칙과 시험 한 줄을 더한다.
4. **진행 중 수 질의의 재실행 조건** — `performance-design.md` 3절은 "범위 키가 바뀔 때만"이라 하나, `useKeyedRequest` 키가 `dataVersion`(다시 읽기)을 포함하면 다시 읽기마다 재요청한다. NFR1.192 시험의 기대 호출 수(범위 변경 시 1회)와 다시 읽기의 기대 동작을 구분해 쓴다.
5. **PATH_TARGETS 표기** — `logical-components.md`는 "25→26(+owner 순수 함수 여부는 실측)"으로 쓴다. `split-panel-owner.ts`가 들어가면 27이다. 코드 요약에 적을 최종 개수 규칙(26 또는 27)을 한 줄로 못 박아 두면 `vitest.config.ts` 변경과 추적 파일이 어긋나지 않는다.

### 기타 확인 결과

- `React.lazy`를 등록된 분할 패널 컴포넌트 안에 두는 것은 가능하다. `ShellLayout`은 패널이 열릴 때만 `SplitPanelRegistration.component`를 그린다(`registry.ts`). 단, 위 Major 3의 경계 래퍼가 필요하다.
- `useSyncExternalStore` 저장은 메모리 모듈 상태라 새 저장 표면이 아니다. `security-design.md` 4절의 `setItem` 증가 0 시험과 NFR5.191은 맞다.
- 역할 제거 목록(3절)은 실제 `src/web/u7-demo/role.ts`(`ROLE_STORAGE_KEY`, `localStorage.getItem/setItem`)와 일치한다. 정적 검사를 `src/`로 한정한 것은 AC14.1.2 시험이 `atlas.role`을 심는 점과 잘 맞는다.
- 경계(5절)는 기존 ESLint 경계 규칙과 모순이 없다.

**Verdict:** NOT-READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
