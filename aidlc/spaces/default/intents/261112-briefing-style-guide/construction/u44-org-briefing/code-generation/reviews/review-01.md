## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-19
**Iteration:** 1

조언형(advisory) 한 번 검토다. Critical 0, Major 0, Minor 3. 아래 확인 결과를 먼저 적고, 그 뒤에 결함 후보를 번호로 적는다.

**확인한 것**

- `npx tsc --noEmit -p .`는 오류 없이 끝났다.
- `npx vitest run tests/u44-org-briefing`는 14파일 72개가 통과했다. 바깥 모델 호출이나 AWS 호출은 하지 않았다.
- 개인정보
  - 스페이스 라벨의 프로젝트 부분은 `materials.ts`의 `projectNameOf`가 `ProjectSummary.name`을 쓴다. 이 이름은 `base.ts:65`의 BR2.6 규칙대로 marker displayName, 원격의 마지막 경로 조각, 폴더 이름 순으로 정해진다. 그래서 `path:/Users/...` 같은 프로젝트 키가 묶음에 들어가는 경로는 없다.
  - `cutLabel`은 UTF-16 인덱스와 `matchAll` 위치를 같은 기준으로 비교한다. 자르는 지점이 `사람 N` 안에 떨어지면 그 가명을 통째로 뺀다. 이 동작은 `org-pack.test.ts`의 "never cuts inside a pseudonym"이 고정한다.
  - 상태 접미사 라벨(`:in-progress`·`:complete`)은 이미 닫힌(렌더된) 라벨에서 앞 라벨을 먼저 자른다. 가명을 다시 렌더하지 않고 120자 안에 둔다.
  - `chooseLabels`는 두 후보 라벨('<space>'와 '<project>/<space>')을 모두 이름표 입력(`candidates`)에 넣은 뒤 최종 글자로 고른다. 그래서 라벨 경로로 실명이 새지 않는다.
  - 로그는 `scopeKind`에 'org'가 더해진 것뿐이고, 새 로그 줄은 없다.
- 조직 묶음
  - 합계(layer 1)는 `limit - totals.length` 계산에서 한도 밖에 두어 자르지 않는다.
  - `limitLayers`는 layer 2·3을 뒤에서부터 묶음 단위로 자른다. `orgDraftsOf`가 그 결과에서 남은 스페이스 묶음을 앞에서부터 다시 세는 계산은 맞다.
  - 스페이스 순서는 `spaceStatuses` 항목 순서(팀 상황 순서)를 그대로 쓰고, `blocked`는 같은 `asOfHour`의 U43 계산에서 온다.
  - 새 FACT_SOURCES 둘은 org 갈래에서만 쓰인다. `FACT_PACK_SCHEMA_VERSION`은 3 그대로다. `FACT_SUBJECT_KINDS`에서 'org'를 맨 앞에 두어도 나머지의 상대 순서는 그대로다. 기존 여섯 샘플의 해시 시험도 통과한다.
- 메모(PD-1)
  - 키는 스냅샷 id, 매핑 판, 데이터 모드, 기준 시각이다. 키가 같은 진행 중 만들기는 하나로 합친다.
  - 저장은 통과한 시도의 키가 지금 키이고 스냅샷이 아직 현재일 때만 한다. 적중하면 `keepPseudonyms`를 부른다. 실패하면 `started.then(forget, forget)`이 진행 약속을 비운다. `clearMemo()`가 칸을 비운다.
  - 편차 2(기준 시각을 키에 넣은 것)는 타당하다. 스냅샷이 바뀌면 키가 달라져 무효화된다. 같은 id에서 readAt만 바뀐 경우에도 다시 만든다.
- API
  - `scopeFrom`의 400 갈래는 조직 값이 `'org'`가 아닌 경우(null과 빈 문자열 포함)와 키와 함께 온 경우를 모두 `scope`로 막는다. 두 번 보내면 `query`다.
  - 응답 범위는 `scopeRefOf`로 key를 뺀다. `placeOf`는 org에서 404를 낼 수 없다.
  - 캐시 코덱은 'org'를 받는다. `promptFor`는 org에서만 'u44-1'을 주고, `fixedTokensOf`는 종류별로 센다.
  - 서버의 `{ kind: 'org' }`와 웹의 `{ org: true }` 매핑은 `briefingPath`·`bodyOf`에서 일관된다.
- 웹
  - `OrgBriefingLine`은 `useBriefing` 한 번으로 줄과 카드를 함께 먹인다. 로딩 높이는 존재하는 토큰 `--atlas-font-body-line-height`를 쓴다.
  - 조직 요청의 실패는 `failureLog`를 비워 콘솔에 아무것도 남기지 않는다.
  - h2 머리와 region의 `aria-labelledby`(useId)는 짝이 맞는다.
  - `BriefingSlot.tsx`의 재내보내기(편차 7)는 `briefing` 청크 안에 남는다. `BriefingPlace`가 이미 이 모듈을 불러오므로 진입에 코드를 더하지 않는다. 진입 +34B 실측과도 맞다.
- 시험
  - e2e 첫 서버(샘플 데이터)에서는 [만들기]를 누르지 않는다. 쓰기 장면은 둘째 서버(시뮬레이션)로 가려 놓았다.
  - 새 시험은 설계 값(크기 상한, 라벨 120자, 동시 POST의 한 칸, 되돌리기)을 단언한다. 항등식 시험은 보이지 않는다.
  - perf 항목은 사람 300명·2,000 인텐트 세계를 쓴다.

**Findings**

R-01 (Minor) `src/web/u11-briefing/briefing/BriefingPanel.tsx`의 `useEffect(() => { if (sent > 0) focus('briefing-head'); }, [sent])`

- 문제: 이 효과는 마운트될 때도 돈다. 조직 카드는 [브리핑 접기]로 접으면 `BriefingPanel`이 언마운트되고, `sent`는 `OrgBriefingLine`의 훅에 남는다.
- 실패 시나리오: 한 번 [보내기]를 한 뒤 카드를 접었다가 [브리핑 보기]로 다시 열면 `sent > 0`이라서 포커스가 토글 단추에서 카드 머리로 건너뛴다. 공개/접기 단추 패턴에서는 포커스가 단추에 남아야 한다. 스크린리더 사용자가 다시 열 때마다 머리로 끌려간다.
- 고칠 방법: 이 효과를 "이전 `sent`보다 늘었을 때만" 돌게 한다. `useRef`로 마운트 때의 `sent`를 기억해 두고, 마운트 때의 값과 같으면 건너뛴다. 아니면 포커스 이동을 [보내기]를 받아들이는 핸들러 쪽으로 옮긴다. 카드를 접고 다시 열어도 포커스가 토글에 남는다는 시험을 하나 더한다.

R-02 (Minor) `src/server/u11-briefing/briefing/materials.ts`의 `projectNameOf` (프로젝트 요약이 없을 때의 대체 경로)

- 문제: 요약이 없으면 `spaceKey.split('/')`의 뒤에서 둘째 조각을 쓴다. 키가 `path:/Users/<사용자>/...`이면 그 조각은 사용자 폴더 아래의 폴더 이름이다. 지금은 스냅샷에서 요약이 항상 있으므로 닿지 않는 갈래이고, 그 갈래를 직접 겨냥한 시험도 보이지 않는다.
- 실패 시나리오: 요약과 키 색인이 어긋나는 스냅샷에서는 로컬 폴더 이름이 이름표에 의존해 렌더될 뿐 걸러지지 않은 채 라벨로 나간다. 사람 이름이 폴더 이름에 들어 있으면 이름표에 없을 때 그대로 나갈 수 있다.
- 고칠 방법: 대체 갈래를 라벨 후보에서 프로젝트 부분을 아예 빼는 쪽(스페이스 이름만)으로 바꾸거나, 이 갈래를 시험으로 고정한다.

R-03 (Minor) `src/server/u11-briefing/briefing/org-pack.ts`의 `chooseLabels`

- 문제: `' #k'` 접미사로 만든 라벨이 다른 스페이스의 자연스러운 라벨과 같아질 수 있다. 예를 들어 이름이 "A #2"인 스페이스가 따로 있는 경우다. 최종 라벨이 모두 다르다는 보장은 이 경우에 깨진다.
- 실패 시나리오: 라벨이 같은 두 스페이스의 사실이 같은 주제로 합쳐져 모델이 구분하지 못한다. 현실에서 일어날 확률은 아주 낮다.
- 고칠 방법: 접미사를 붙인 뒤에도 중복이 남는지 한 번 더 확인하는 반복 단계를 두거나, 이 경우를 알려진 한계로 `org-pack.ts` 주석에 적는다.

**Validation Tool Results**

| Tool | Result | Interpretation |
|---|---|---|
| `npx tsc --noEmit -p .` | 오류 없음 | 형 일관성이 맞다 |
| `npx vitest run tests/u44-org-briefing` | 14파일 72개 통과 | 설계 값 단언이 통과한다 |

**Summary**

조직 묶음은 개인정보 경로(프로젝트 이름만 사용, 가명 비분할 자르기, 합계 보호)와 메모·API·동의·장부 규칙을 설계대로 구현했다. 설계와 어긋나는 결함은 보이지 않는다. 남은 것은 접근성 포커스 점프 하나와 방어적 경계 둘이며 모두 Minor다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
