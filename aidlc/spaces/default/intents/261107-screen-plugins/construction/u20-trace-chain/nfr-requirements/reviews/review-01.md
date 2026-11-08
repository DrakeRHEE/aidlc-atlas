**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### 범위와 방법

- 검토 대상: `construction/u20-trace-chain/nfr-requirements/` 아래 문서 8개 전부. 상류는 FD `rules.md`(BR123~BR124 검토 반영본), `functional-spec.md`, requirements.md 3절, team.md Testing Posture, C38이다.
- 코드와 맞대어 본 것: `tests/u9-traceability/server/trace-scale.test.ts`, `tests/u9-traceability/server/memory/trace-memory.test.ts`, `vitest.config.ts`, `tests/u10-visual-kit/server/vitest-config.test.ts`, `src/server/u9-traceability/index.ts`, `src/shared/contracts/trace.ts`, `scripts/check-bundle.mjs`, 샘플 `261020-refund-automation` 폴더.
- 확인된 사실
  - 샘플 `261020-refund-automation`에는 `code-generation/traceability.json`이 없다(inception 2개와 construction/u1 단계 2개뿐). 따라서 "샘플에 not-yet 사례가 이미 있다"는 FD 주장과 NFR4.201은 사실과 맞는다.
  - `TraceState` 타입은 아직 계약 코드에 없다. 새 타입이므로 NFR7(필드 추가만 허용)과 충돌하지 않는다.
  - 상류 NFR1~NFR11이 모두 traceability.json에 매핑되어 있다. 끊긴 참조는 없다.

### Critical

없음.

### Major

없음.

### Minor

1. **tech-stack-decisions.md > NFR9.202 (PATH_TARGETS 27 → 28)가 깨지는 기존 시험을 이름 짓지 않았다.**
   - `tests/u10-visual-kit/server/vitest-config.test.ts`는 "applies all twenty-seven targets"에서 `toHaveLength(27)`을 단언하고, 단위마다 증가 이력을 주석으로 남겨 왔다(U19: 25 → 27).
   - U20이 `trace-state.ts`를 추가하면 이 시험은 반드시 실패한다. team.md의 "기대값만 고치고 단언 수는 유지, 이유는 코드 요약에" 규칙 대상인데, NFR9.202와 NFR7.201의 이동 목록에 이 시험이 없다.
   - 같은 시험에는 단위별 범위 실행(`scopedUnits`)과 include 글롭 단언이 있다. NFR9.201이 말한 `tests/u20-trace-chain/{server,web}` include 추가도 같은 파일에서 단언으로 확인해야 한다.
   - 조치: NFR9.202에 "vitest-config.test.ts의 27 → 28과 U20 범위 실행(트레이스 상태 파일만 적용)·include 단언을 값만 이동, 주석에 U20 증가 이력 추가"를 명시한다.

2. **tech-stack-decisions.md > Assumptions(index.ts 배관은 PATH_TARGETS 대상이 아니다)와 NFR2.201: 경로 판정 로직의 위치가 정해져 있지 않다.**
   - BR123.1 검토 반영(M1)의 핵심 위험은 `construction/<unit>/code-generation/traceability.json`이라는 경로 일치 규칙이다. 그런데 rules.md는 불리언을 "index.ts에서 읽는 시점에 계산"한다고 쓴다.
   - 경로 일치 함수가 index.ts 안에 있으면 95% 기준을 받는 `trace-state.ts`는 불리언 세 갈래만 덮고, 가장 틀리기 쉬운 부분은 전체 80%만 덮는다.
   - 전체 80%만으로 index.ts 배관을 덮는 것 자체는 소유 규칙과 어긋나지 않는다. 경로 규칙이 둘로 갈라질 때만 문제가 된다.
   - NFR2.201의 확인 방법 "코드 검토"도 검증 가능한 방법이 아니다.
   - 조치: 경로 일치 술어를 `trace-state.ts`가 내보내고 index.ts는 호출만 한다고 못 박는다. 시험 입력은 단위 이름 비어 있음, `..`, 대소문자, 중첩 경로, 다른 단계의 `traceability.json`으로 한다.

3. **performance-requirements.md > NFR1.201: 규모 시험이 흔들리는 문제에 대한 안정화 메모가 없다.**
   - `trace-scale.test.ts`는 `ALLOW = CI ? 2 : 1`이라 로컬에서는 5초이고, 최근 전체 실행 부하에서 5.1~5.9초로 두 번 흔들렸다.
   - "그대로 통과"만 쓰면 U20 게이트가 이 기존 흔들림 때문에 실패하거나, 한도를 올리고 싶은 유혹이 생긴다. 후자는 team.md가 금지한다.
   - 반대로 U20이 만든 증분을 구분할 기준이 없다. 판정 추가 전후의 `prebuildMs`와 `statusMaxMs`를 같은 부하 조건에서 기록해야 한다.
   - 조치: 한도는 그대로 두고, 측정 안정화(예열, 반복 후 중앙값, 단독 실행 확인 등 team.md 방식)로 다룬다는 문장을 더한다. 검증 기준은 "단독 실행 통과 + 전후 `prebuildMs` 비교를 코드 요약에 기록"으로 한다.

4. **performance-requirements.md > NFR1.202·NFR1.203: 측정 가능성이 약하다.**
   - NFR1.202의 "받아 둔 값 재사용 여부와 무관하게 요청 1회 이하"는 접었다 펼칠 때 0회든 1회든 통과해 아무것도 고정하지 않는다. BR124.1의 "펼침마다 C15 1회"와 같은 뜻으로 정리해야 한다.
   - 펼침이 보이기까지의 시간 목표가 없다. questions 문서는 "1초 목표가 같은 방식으로 덮는다"고만 했다. 지금은 숫자 없는 가정이다.
   - NFR1.203의 "수치 목표 없음"은 선언일 뿐이다. 기존 규모 시험에는 큰 인텐트 상세 C15가 500ms·1MB라는 한도가 이미 있다(시험 4번). 이것을 NFR1.201 "그대로 통과" 범위에 포함하면 응답 크기 영향을 새 수치 없이 검증할 수 있다.
   - 조치: NFR1.201에 상세 C15 500ms·1MB를 명시한다. 펼침 가시 시간 목표(예: 화면 이동 1초 기준)를 한 줄 두거나 "목표 없음"을 명시한다. 재펼침 요청 횟수를 정확한 값으로 쓴다.

5. **performance-requirements.md > NFR10.201: 묶음 증가 예산에 숫자가 없다.**
   - 여유가 5,012B뿐인데 "전후 실측을 기록"만 있다. 진입 묶음에 들어가는 ko·en 문구 키(대기 문구, 열 문구, 링크 문구)의 순증가 상한이 없고, 새 `/trace` 지연 조각의 크기 상한도 없다. U19는 청크 2,739B로 30,720B 안에 있음을 보였다.
   - 조치: 진입 순증가 상한(예: 1.5KB 이하)을 정하고, `check-bundle`의 지연 조각 상한 안임을 확인 방법에 쓴다.

6. **security-requirements.md > NFR11.201: 확인 방법이 약하다.**
   - `git status --porcelain`은 커밋 뒤에는 변화를 보여 주지 못하고, 지금처럼 다른 파일이 더러운 작업 트리에서는 잡음이 많다.
   - 조치: U19 마지막 커밋(`f93d2d2`) 대비 `git diff --stat -- src/server/u9-traceability/chain` 결과가 0이고 `chain/**`의 PATH_TARGETS 소유자 목록이 `[u9-traceability]` 그대로라는 두 가지를 확인 기준으로 쓴다.

7. **reliability-requirements.md: C15·C17 일치와 완료 상태 변화의 최신성에 대한 행이 없다.**
   - 핵심 불변식(BR123.1: 목록 읽기·상세 읽기·캐시 적중·재사용 적중이 같은 값을 낸다)은 NFR9.201 시험 목록의 한 구절로만 있고 NFR 행이 없다.
   - 서명 재사용 경로(`reuse`)는 파일 서명이 같으면 요약을 그대로 쓴다. 인텐트가 완료로 바뀌면 파일은 같은데 `traceState`는 `not-yet`에서 `traced`로 바뀌어야 한다.
   - 따라서 캐시에 최종 상태를 저장하지 않고 "코드 생성 파일 유무 불리언은 캐시, 완료 여부는 응답 시점 값"으로 판정해야 한다. NFR에 이 조건이 없다.
   - 조치: NFR6.2xx를 추가한다. "traceState는 응답 시점에 (캐시된 불리언, 현재 완료 여부)로 계산한다. 파일이 같고 완료만 바뀐 스냅샷에서도 C15·C17이 같은 새 값을 낸다."

8. **tech-stack-decisions.md > NFR3.201·NFR9.201: axe 상태 조합이 모호하다.**
   - "펼침 전·후·not-yet"는 상태 수가 세 가지인지 여섯 가지(펼침 × traced/not-yet)인지 읽는 사람마다 다르다. 펼침 영역의 not-yet 문구, TraceTab의 not-yet(게이지 자리 문구, 끊김 배지 제거)과 요약 줄의 not-yet은 각각 다른 DOM이다.
   - team.md는 모든 위반을 실패로 본다. 조치: 검사 대상 상태를 열거한다. 목록(접힘), 펼침-traced, 펼침-not-yet(샘플 줄), TraceTab not-yet, 요약 줄 not-yet을 각각 라이트·다크로 검사한다. 이때 not-yet을 만들 수 없는 화면은 샘플 `261020-refund-automation`을 쓴다.

9. **traceability.json: 근거 수준이 낮다.**
   - 모든 행이 `OK`이고 대상 ID 나열뿐이다. 구조상 틀리지는 않지만 NFR1.205(200개 상한 경계)처럼 BR 근거가 있는 행은 상류 ID에 BR123.1을 함께 적는 편이 방어 가능하다. 그리고 `NFR8`·`NFR3`의 대상이 tech-stack 문서에 있다는 점은 파일 단위로 보이지 않는다.
   - 조치: 선택. `target`에 파일 이름을 덧붙이고, BR123·BR124와 AC7.x를 `upstream_ids`에 추가한다.

### 초점별 판단 요약

- **(1) 측정 가능성**: NFR2.201(코드 검토), NFR1.203(수치 없음), NFR1.202(재펼침 ≤1회)가 약하다(위 2, 4번). 나머지는 시험으로 확인 가능하다.
- **(2) 모순**: team.md·requirements 3절·FD와 직접 모순은 없다. 단 PATH_TARGETS 시험 이동이 빠져 team.md의 시험 이동 기록 규칙이 지켜지지 않을 위험이 있다(1번).
- **(3) 타당성**: index.ts 네 경로를 전체 80%로만 덮는 것은 소유 규칙(자기 시험으로 경로 전체를 덮는 단위만 소유)과 모순되지 않는다. 다만 경로 술어가 갈라지면 문제가 된다(2번). 규모 시험 흔들림은 별도 메모가 필요하다(3번).
- **(4) 공백**: C38 모양은 NFR1.203·NFR7.201이 덮고 새 타입이라 열거 확장 충돌은 없다. 공백은 위 1·5·7번이다.
- **(5) 추적 행**: 구조상 방어 가능하다(9번은 선택).

### 요약

Critical·Major 지적은 없고, 모두 Minor이다. 핵심 보완은 PATH_TARGETS 27 → 28 시험 이동 명시, 경로 판정 위치 고정, 규모 시험 안정화 메모, 완료 상태 최신성 행이다. 이 보완을 반영하면 개발자가 추가 질문 없이 구현할 수 있다.

**Verdict:** READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
