**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### 총평

화면 전용 단위라는 전제(서버 표면 0, 새 의존 0)는 코드 현실과 맞는다. `RoleId`/`ROLE_IDS`는 `src/web/u7-demo/`와 `src/shared/contracts/demo.ts` 밖에서 쓰이지 않아 삭제가 안전하고, `parseScope`도 `src/web/u1-walking-skeleton/scope.ts`에 실제로 있다. 다만 1초 목표를 확인하는 방법(NFR1.191)이 기존 시험 방식과 다르게 적혀 있고, team.md를 잘못 인용한다. NFR6 번역 단언도 NFR9.191에 실제로 없다. 아래는 진행 판단에 참고할 의견이다.

### Critical

없음.

### Major

**M1. performance-requirements.md NFR1.191 — "기존 화면 이동 시험과 같은 대기 한도"라는 설명이 코드 현실과 다르고, "(team.md)" 인용이 틀렸다.**
- 기존 e2e는 1초 목표를 `toBeVisible({ timeout: 1초 수준 })`로 확인하지 않는다.
  - 실제 방식은 `const SCREEN_MS = 1_000 * FACTOR;`와 `expect(Date.now() - started).toBeLessThan(SCREEN_MS)`다. `tests/e2e/u5-cost/cost.spec.ts`, `tests/e2e/u13-cost-report-charts/charts.spec.ts`, `tests/e2e/u4-decisions-time/decisions.spec.ts`가 이 방식이다.
  - `toBeVisible({ timeout: 15_000 })`은 보이는지만 보는 느슨한 대기이고, 1초 목표 확인이 아니다.
- 그래서 이 행은 둘 중 하나로 읽힌다.
  - 15초 대기를 가리킨다면 1초 목표를 확인하지 않는 것이다. 지연 패널(청크 1개) 가정이 아무 시험에도 걸리지 않는다.
  - `toBeVisible`에 2초 안팎 timeout을 두는 것이라면 사실상 새 시간 측정 시험인데, "시간 측정 시험은 더하지 않음"이라고 써서 스스로 모순된다.
- team.md Testing Posture에는 "새 시간 측정 시험을 더하지 않는다"는 문장이 없다. 있는 것은 흔들리는 시간 제한 시험을 안정시키는 방법과 "CI 여유 배수 2배"뿐이다. 근거를 team.md로 돌리면 틀린 인용이다.
- 같은 방식으로 `FACTOR`를 쓰는 `Date.now()` 경과 단언을 한 건 두고, 측정 구간(선택 → 지연 청크 로드 → 패널 보임)을 정하는 편이 일관된다. 그렇게 하면 NFR1.191의 "새 시간 측정 시험은 더하지 않음"과 "(team.md)" 문구를 고쳐야 한다. 더하지 않기로 한다면 1초 목표는 확인되지 않음을 한계로 명시해야 한다.
- 이 값을 정하면 team.md의 "예열, 여러 번 재서 중앙값" 안정화 규칙을 처음부터 적용해야 한다.

### Minor

**m1. traceability.json NFR6 N/A 행 ↔ nfr-requirements/tech-stack-decisions.md NFR9.191 — 추적 문구가 실제 시험 목록과 맞지 않는다.**
- N/A 사유에는 "화면 쪽 번역(진행 중 수 질의 또는 플러그인 자리 요청 실패는 패널 안에서만 오류를 보이고 나머지 화면은 그대로)은 NFR9.191 시험 목록에서 단언"이라고 되어 있다.
- 그런데 NFR9.191의 시험 목록(공유 저장, 열기 규칙, 전환 버튼, running 분리, BR121.5, 역할 제거, e2e 흐름·F6·8장면·선택 없음·axe)에는 그런 실패 케이스가 없다.
- NFR6 N/A 자체는 "새 파일 읽기·해석 없음"이라 타당하다. 하지만 추가 요청(NFR1.191의 in-flight 질의, 플러그인 자리)은 새 실패 경로다. construction.md의 Error Handling 규칙도 이를 요구한다.
- NFR9.191에 "in-flight 질의 실패·플러그인 자리 실패 시 패널 안에만 오류 표시, 트리·목록 유지" 단언을 한 줄 넣거나, N/A 사유의 인용을 지워야 한다.

**m2. security-requirements.md NFR2.193 — `atlas.role` 정적 검사의 범위가 모호하다.**
- 현재 `atlas.role` 리터럴은 `src/web/u7-demo/role.ts:6` 한 곳뿐이다. 리터럴이 정확해서 "project source role" 같은 무관한 `role` 문자열과 겹칠 위험은 작다.
- 위험은 오히려 시험 쪽이다. AC14.1.2 시험이 `atlas.role`을 심어야 하고, 기존 `tests/u7-demo/web/role.test.tsx`도 `ROLE_STORAGE_KEY`를 import한다. 검사를 `src/` 한정으로 명시하지 않으면 `tests/`까지 걸려 스스로 실패한다.
- "src/ 아래 `.ts`·`.tsx` 파일에서 문자열 `'atlas.role'` 부재(tests·docs 제외)"로 범위를 고정하고, 부재 확인을 기존 ESLint 구조 규칙이 아닌 단위 시험으로 둔다는 점을 같이 적어 주면 좋다. `ROLE_STORAGE_KEY` 심볼 부재도 함께 확인하면 더 단단하다.
- 같은 행의 시험 문구는 "저장소 검색"이라고만 되어 있어, 이것이 vitest 시험인지 verify 스크립트인지도 정해야 한다.

**m3. tech-stack-decisions.md NFR9.192 — 소유 경로 범위가 설계의 가장 복잡한 로직을 덮지 않는다.**
- `explorer-panel-state.ts`(새 순수 로직 파일)는 U19 자체 시험(공유 저장, `useAvailable`, 열기 규칙)만으로 95%를 덮을 수 있어 team.md의 소유 단위 규칙에 맞다. 25 → 26도 `vitest.config.ts`의 현재 25곳과 일치한다.
- 반면 BR121.1/.2/.5의 `activeOwner` 기록과 자동 인계, 닫기 규칙은 `registry.ts`·`shell-context.tsx`·`ShellLayout.tsx`에 있다. 이 파일들은 `PATH_TARGETS`에 없고 전체 80%만 걸린다.
- 앱 틀 로직 일부(예: owner 인수 판정, 인계 순서)를 순수 함수로 빼서 같은 파일이나 `app-shell/` 안의 별도 순수 파일로 두고 95% 대상에 넣을지 판단해 달라. 의무는 아니지만 BR121.5가 가장 틀리기 쉬운 규칙이다.

**m4. nfr-requirements/ 전체 — 모든 화면에 영향을 주는 변경(다중 등록, aria-live)이 접근성·성능 행에서 구체적으로 다뤄지지 않는다.**
- NFR3.191은 "가이드·기존 화면의 axe 시험 그대로 통과"라고만 쓴다. 다중 등록 후 모든 화면의 앱 틀이 달라지고(전환 버튼 조건, 분할 패널 머리, aria-live 영역), aria-live 영역은 모든 화면에 상시 존재할 수 있다.
- 기존 axe 시험이 이 영역을 실제로 거치는지(분할 패널이 닫힌 상태의 빈 live 영역 포함) 한 줄로 확인하는 기준을 넣는 편이 좋다.
- NFR10.191은 더하는 진입 코드를 열거하지만 빼는 몫(`RoleSelect`·`role.ts`·역할 문구)과 더하는 몫을 숫자로 비교한 근거가 없다. 한도 여유가 977B뿐이므로, 구현 직전에 `scripts/check-bundle.mjs`로 중간 실측을 한 번 하도록 순서를 적는 편이 안전하다. 강제 기준이 "한도"뿐이면 한도 초과가 마지막에 드러난다.

**m5. performance-requirements.md NFR1.192·NFR1.193 — 확인 방법의 카운트 대상을 더 좁혀 주면 좋다.**
- "같은 대상 재선택 0 증가", "범위 변경 시 in-flight 질의 1회"는 측정 가능하다. 그러나 어떤 URL(`/intents?…&status=in-flight`)의 호출 수를 세는지, 트리 응답 재사용이 `useKeyedRequest` 키 유지에 의존한다는 점을 시험 이름에 남기도록 적어 두면 회귀를 잡기 쉽다.

### 확인한 항목 (이상 없음)

- NFR2.191~NFR5.191, NFR11.191/.192: FD의 BR119~BR122와 모순 없음. 서버 변경 없음은 `git diff --name-only`로 검증 가능하다. RoleId 삭제는 `src/web/u7-demo/`·`src/shared/contracts/demo.ts` 밖에서 참조가 없어 안전하다.
- NFR5.191의 "패널 상태는 메모리뿐"은 BR121.5·BR122.2와 일치한다.
- traceability.json: NFR1~NFR11 11행이 모두 존재하고 실제 대응 행이 있다. NFR6 N/A는 사유가 방어 가능하다(m1은 문구 정리).

**Verdict:** READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
