**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

> 한 번만 도는 참고용 검토다. 코드와 상류 계약을 직접 대조했다. 앱 틀 경계(셸은 단위 이름을 모른다, web-u1과 web-u7은 서로 가져오지 않는다, U19는 U16에 기대지 않는다)는 설계가 지키고 있다. 문제는 값의 출처, 패널 열림·닫힘의 생명주기, 등록 컴포넌트에 데이터가 닿는 방법에 모여 있다.

### Critical

없음.

### Major

**M1. functional-spec.md 2절 "패널 내용" 표가 "지난 상세 화면 머리와 같은 값"이라는 주장과 코드가 어긋난다 (BR119.2, AC1.1.5)**
- 인텐트 행: 표는 "핵심 숫자(경과·사람 차례·비용)"를 `IntentDetailHeader`가 지금 그리는 값 그대로라고 쓴다. 실제 `IntentDetailHeader.tsx`는 범위·상태·현재 단계·시작 시각·페이즈 진행만 그린다. 경과·사람 차례·비용은 이 부품에도 `IntentDetail` 계약(`phaseProgress`만 추가)에도 없다. 부품을 재사용해도 이 숫자는 나오지 않는다. 시안 1.1절에는 있지만 코드 근거가 없다.
- 프로젝트·팀 행: "진행 중 수"가 있다. `ProjectDetail`·`SpaceSummary`·`SpaceDetail`에는 `intentCount`와 `spaceCount`만 있고 진행 중 수는 없다. 지난 프로젝트·팀 상세 화면 머리에도 진행 중 수가 없다(프로젝트는 `intentCount`와 슬롯의 경과·비용·플러그인·버전, 팀은 이름과 인텐트 표 counter). 이 값은 `/intents?status=in-flight` 같은 새 요청이나 목록 집계가 필요한데, 표는 "지금 응답 그대로", 조직 행은 "새 요청 없음"이라 적었다.
- 조직 행: 지난 조직 상세 화면은 없다(조직 링크는 `/explore`로 간다). `OrgSummary`에는 `projectCount`·`intentCount`만 있고 팀 수는 없어, 트리 데이터의 `spaceCount`를 합산해야 한다. 표에는 이 계산이 적혀 있지 않다.
- 팀 행: "인텐트 처음 10개"의 출처는 `SpaceDetail.intents`인데, 현재 탐색 데이터(`use-explorer-data.ts`)는 프로젝트·팀 상세를 부르지 않는다.
- 필요한 조치: 수준마다 필드와 출처(어느 계약 필드, 어느 요청, 어떤 집계)를 한 줄씩 확정하고 AC1.1.5의 "정확한 항목 목록"을 이 표로 갱신한다. 지난 화면에 없던 숫자(진행 중 수, 경과·사람 차례·비용)는 "새로 더하는 숫자"로 따로 표시하고 계산 근거와 요청 비용을 적는다. 그렇지 않으면 NFR7 "값의 뜻·계산 불변" 점검이 시험으로 옮겨지지 않는다.

**M2. 가이드의 "진행 중"이 패널 열림(`panel.isOpen`)과 같은 값이라, 두 주인이 한 패널을 쓰면 가이드 상태가 오작동한다 (BR121.1, BR121.2, C36 `useAvailable`)**
- `guide-state.tsx`의 `isOpen`은 `useSplitPanel().isOpen` 그대로다. 위 표시줄 버튼(`aria-pressed`, "진행 중" 글자), 열림 시 제목 포커스, 닫힘 시 `stopHighlight`·시작 버튼 포커스 복귀 효과가 모두 이 값에 달려 있다. 탐색이 `open('u1-explorer')`로 패널을 열면 시연을 시작하지 않았는데도 가이드는 "진행 중"이 되고 제목으로 포커스를 가져간다. 반대로 시연 중 탐색 상세가 앞에 있는 상태에서 ✕를 누르면 가이드의 닫힘 효과가 돌아 시연이 사실상 끝난다.
- 설계는 가이드의 `useAvailable`을 "시연 진행 중"이라고만 쓰고, 그것이 어떤 상태인지(새 `running` 상태 여부) 정의하지 않는다. 열림 상태와 분리하지 않으면 전환 버튼 조건(BR121.2)이 성립하지 않는다.
- 닫기 규칙이 없다. 가이드가 앞일 때 ✕ 또는 [끝내기]를 누르면 패널 전체가 닫히는가, 아니면 탐색 상세로 넘어가는가? 반대로 상세가 앞일 때 ✕는 가려진 가이드를 끝내는가? 선택은 유지된다고만 적혀 있다.
- `/explore`를 떠나 다른 화면으로 갈 때(`activeOwner`가 `u1-explorer`, `useAvailable` false) 패널이 무엇을 그리는지 정의가 없다. 패널 상태는 `ShellProvider`에 있어 라우트가 바뀌어도 살아 있다. "활성 주인이 가용하지 않으면 다른 가용 주인으로 넘기거나 닫는다"는 규칙이 필요하다.
- 필요한 조치: BR121에 (a) 가이드 `running`을 패널 열림과 분리한 별도 상태로 정의하고, (b) 주인별 닫기 의미와 (c) 활성 주인이 가용하지 않을 때의 대체 규칙을 더한다. `guide-state`의 `isOpen` 소비처(TopBarControls, 포커스 효과)를 어떻게 바꿀지 frontend-components.md DemoGuide 행에 적는다.

**M3. 탐색이 패널을 여는 시점과 뒤로·앞으로·같은 대상 다시 고르기의 이력 모델이 일관되지 않다 (BR119.5, AC1.2.2, 1절 상태 전이)**
- 1절은 "패널 ✕는 선택을 유지하고 같은 대상을 다시 고르면 다시 열린다"고 쓴다. 그러나 `router.ts`의 `navigate()`는 같은 주소면 즉시 반환한다. 선택이 이미 있으면 같은 대상 클릭은 주소를 바꾸지 않으므로 "선택 변화 시 열기" 효과로는 다시 열리지 않는다. 트리 `onFollow`가 `open('u1-explorer')`를 직접 불러야 한다는 말이 설계에 없다.
- 주소만으로 선택이 복원되는 경우(첫 로드, 뒤로·앞으로)에 `open('u1-explorer')`를 부르는지 정해야 한다. 부르면 시연 가이드가 앞인 상태에서 뒤로 가기만 해도 상세가 가이드를 가로챈다("마지막에 연 쪽"의 의도는 사용자 행동이다). 안 부르면 AC1.2.1("주소로 열면 상세 패널이 열려 있다")이 깨진다. 두 경우를 나누는 규칙이 필요하다.
- 패널 ✕ 뒤 뒤로·앞으로로 다른 대상이 선택됐을 때 패널이 다시 열리는가? 선택이 사라지는 항목으로 돌아가면(선택 없음) 패널이 닫히는가? 닫기는 이력 항목이 아니라는 점도 명시가 없다. 이 셋은 AC1.2.2 시험 케이스로 바로 이어진다.
- 인텐트 선택은 트리가 아니라 인텐트 목록 링크(또는 팀 패널의 처음 10개)로 일어난다. 현재 `ExplorerTree`에는 조직·프로젝트·팀 노드만 있다. 스펙은 "트리에서 조직·프로젝트·팀·인텐트를 고르면"이라고 쓴다. 인텐트를 고르는 경로와 그때 트리의 선택 표시(팀 노드 유지 여부)를 적어야 한다.
- 필요한 조치: 1절 상태 전이 표를 "사용자 선택(트리·목록 클릭, 같은 대상 포함)은 `open('u1-explorer')` 호출, 주소 복원·이력 이동은 호출 여부(규칙 명시)"로 고치고, ✕ 뒤 재선택·뒤로 가기 케이스를 표에 넣는다.

**M4. 등록 컴포넌트와 `useAvailable` 훅이 탐색 데이터에 닿는 경로가 정의되어 있지 않다 (BR121.2, C36, frontend-components.md ExplorerMasterDetail)**
- 등록 `splitPanel.component`는 props 없는 `ComponentType`이다. `ShellLayout`의 `useSplitPanelProps`가 그린다. 그런데 탐색 데이터(트리, 상세, 범위)는 `ExplorerPage` 안의 `useExplorerData`가 쥐고 있다. `ExplorerDetailPanel`이 같은 데이터를 어떻게 받는지(`ExplorerPage`가 `ShellLayout` 위에 제공하는 컨텍스트? 패널이 자체 요청?)가 없다. 자체 요청이면 "새 요청 없음"과 충돌하고 중복 로딩이 생긴다.
- web-u1 등록(`register.ts`)에는 `provider`가 없다. C36은 `useAvailable`이 "등록 단위의 프로바이더 안에서 실행"된다고 한다. `ShellLayout`은 모든 화면에서 렌더되고 등록된 모든 `useAvailable`을 매번 같은 순서로 불러야 하므로(훅 규칙), 탐색의 `useAvailable`은 `/explore`가 아닌 화면과 데이터 컨텍스트가 없는 화면에서도 던지지 않고 false를 돌려야 한다. 또 "선택 있음"이 주소의 키 유무인지 트리에 실제로 있는 키인지(없는 키는 not-found로 선택 없음) 정의되지 않았다. 주소 기준이면 없는 키에서 전환 버튼이 보인다.
- 가이드 쪽은 `GuideProvider`가 라우트 바깥에 있어 `ShellLayout`에서 가이드의 `useAvailable`을 부르는 것이 구현 가능하다. 반면 탐색 쪽은 같은 보장이 없다. 비대칭을 설계가 메워야 한다.
- 필요한 조치: frontend-components.md에 (a) 탐색 선택·상세 데이터를 `ExplorerPage`와 패널이 공유하는 방법, (b) 탐색 `useAvailable`의 입력과 컨텍스트 없을 때의 반환값을 한 줄로 확정한다.

### Minor

- **C36 모양 편차 (functional-spec.md 3절, frontend-components.md AppShell 행)**: C36은 `activeOwner`를 `useSplitPanel`의 선택 필드로 두고 `SplitPanelState`는 `{open,size,position}`으로 고정했다. 설계는 `activeOwner`를 `SplitPanelState`에 넣는다고 쓴다. 상태 자체를 `ShellProvider`에 두는 것은 맞으나 계약 문구와 어긋나므로, 계약을 고치거나 설계에서 "useSplitPanel이 노출"로 맞춘다.
- **`open(owner?)`의 인자 오염 (BR121.1)**: 기존 시험이 `onClick={panel.open}`처럼 핸들러로 직접 넘긴다(`tests/u7-demo/web/shell-panel.test.tsx`). 새 시그니처에서는 클릭 이벤트가 `owner`로 들어간다. "알 수 없는 owner는 첫 등록으로 취급" 또는 "문자열이 아니면 무시"를 규칙에 적고, 호출부를 `() => open()`으로 고치는 것을 시험 이전 표에 넣는다.
- **"첫 등록" 정의**: `collectRegistrations`는 파일 경로 순으로 등록을 정렬하므로 `u1-walking-skeleton`이 `u7-demo`보다 앞선다. 인자 없는 `open()`은 이제 탐색 상세를 가리킨다. 단일 등록 화면은 안 변하지만, "첫 등록 = 가이드"라는 오해를 막도록 한 줄 적는다(가이드는 `open('u7-demo')`로 바뀌므로 동작 문제는 없음).
- **진입 묶음 여유 (unit-of-work U19 구현 메모, NFR10)**: 최근 커밋 기록상 진입 묶음 여유가 1KB 미만이다. `register.ts`는 `import.meta.glob(... eager)`로 모이고 u1 `ExplorerPage`도 정적으로 들어가므로 `ExplorerDetailPanel`을 등록에 정적으로 걸면 진입 묶음에 들어간다. 앱 틀 변경(전환 버튼, aria-live, 다중 등록)도 진입 묶음이다. NFR Requirements에서 다룰 사항이지만, 기능 설계가 "패널 컴포넌트를 지연 불러오기로 감싼다"를 전제로 하는지 한 줄 남겨 두면 좋다.
- **`RoleId` 삭제 판단 (functional-spec.md 5절 열린 가정)**: 코드 확인 결과 `RoleId`·`ROLE_IDS`는 `src/shared/contracts/demo.ts`와 `src/web/u7-demo/{role,RoleSelect,guide-state}`에서만 쓰이고 서버는 쓰지 않는다. 코드 생성으로 미룰 이유가 줄었으므로 "삭제, 단 `ROLE_STORAGE_KEY`는 유지하지 않음(읽지 않으니 불필요)"처럼 지금 정해도 된다. `GuideState`의 `role`·`setRole` 필드와 `u7.*` 역할 문구 키 삭제도 같이 적는다.
- **시험 이전 표 (functional-spec.md 7절)**: 역할 단언은 `tests/e2e/u7-demo/demo.spec.ts`의 149행 부근(`u7-role-select`)과 156~173행 시험, `tests/u7-demo/web/role.test.tsx`, `tests/u7-demo/web/helpers.ts`에 있다. 파일명을 정확히 적으면 코드 생성에서 누락이 줄어든다. 또 `tests/u7-demo/web/shell-panel.test.tsx`는 앱 틀 변경의 직접 시험이므로 7절에 올려야 한다.
- **트리 크기 조절 가정**: CSS `resize`/드래그 핸들 중 구현이 작은 쪽을 고른다고 했다. 키보드로 크기를 바꿀 수 없으면 접근성 점검 대상이 아니라고 보는 근거(보조 기능)를 한 줄 더 적는다.

### 점검 결과 요약 (확인된 것)

- 사이드바: `ShellLayout`의 `navigation`은 메뉴 아래 "추가 내비게이션" 슬롯이다. `ExplorerPage`가 `navigation`을 빼면 메뉴만 남는다. 다른 화면과 같은 방식이라 AC1.1.1은 실행 가능하다.
- 시연 장면: `scenes.ts`는 `/explore`로 가는 장면이 없다. 장면 이동마다 `open('u7-demo')`를 부르는 설계는 비탐색 화면에서도 성립한다. 현재 `start()`의 `panel.open()`(guide-state 276행)과 `useSplitPanel`(138행)이 바꿀 지점이다. 단, `move()`는 현재 `open`을 부르지 않으므로 장면 이동 시 호출을 새로 더해야 한다. 스펙이 "다시 부른다"고 쓴 것은 `start()`만 해당한다.
- FR14: `ROLE_HOMES`·`readStoredRole`·`writeStoredRole`은 `role.ts`·`guide-state.tsx`·`RoleSelect.tsx`에서만 읽힌다. `SettingsPage`·`ProjectDetailPage`의 `role`은 출처 역할(project source role)로 무관하다. 설계가 놓친 소비처는 없다.
- 추적성: `traceability.json`의 AC1.1.5와 AC1.2.2 `OK` 행은 M1·M3 때문에 근거가 약하다. 나머지 14개와 역방향 `N/A` 두 행(BR121.3, BR121.4)은 타당하다. 선택 없음·없는 키(AC1.1.6, AC1.2.3)는 BR119.3에 정확히 대응한다.

**Verdict:** NOT-READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
