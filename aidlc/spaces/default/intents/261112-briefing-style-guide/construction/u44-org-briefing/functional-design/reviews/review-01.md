## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-19
**Iteration:** 1
**Verdict Dictated:** no

대상은 `construction/u44-org-briefing/functional-design/`의 `functional-spec.md`, `rules.md`, `entities.md`, `traceability.json`입니다. 비교한 코드는 `src/server/u11-briefing/briefing/*`, `anomalies/space-status.ts`, `src/shared/contracts/briefings.ts`, `src/web/u11-briefing/briefing/*`, `Dashboard.tsx`입니다. 요청자의 Q1~Q4 A 선택은 다시 따지지 않았고, 그 선택이 설계에 건전하게 구현됐는지만 봤습니다.

### R-01 (Major) 조직 묶음의 가명표가 비어 있고 pseudonymCount가 0이라는 주장은 코드와 다릅니다

- 위치: `rules.md` BR442.6, `functional-spec.md` 4절("`pseudonymCount`는 0"), 같은 문서 W2-2("가명 0"), 9절 시험 범위.
- 문제: 사람 층을 만들지 않아도 가명은 생깁니다.
  - `privacy.ts`의 `nameTableOf`는 `parts.labels`를 모두 `cleanLabel`로 정리합니다. 이때 라벨 안에서 알려진 이름이 발견되면 `labelPersons`에 넣고, `assignPseudonyms`가 그 사람에게 번호를 줍니다.
  - `fact-pack.ts`는 `pseudonymCount: names.entries.length`로 센 값을 미리보기(C51)에 넣습니다.
  - 조직 묶음의 라벨에는 특이점 대상 라벨(모든 스페이스의 인텐트 이름), 스페이스 이름, 프로젝트 이름이 들어갑니다. 이 가운데 하나라도 사람 이름을 담으면 `사람 N` 가명이 생기고 `pseudonymCount`는 0보다 커집니다.
  - 특이점의 사람 대상을 인텐트 대상으로 바꾸는 `anomaliesOf`는 사람 사실을 없앨 뿐 라벨 속 이름은 건드리지 않습니다.
- 실패 시나리오:
  - 데모 세계에서 인텐트 이름이나 스페이스 이름에 사람 이름이 하나 들어간 채 "`subject.kind person` 0건, `pseudonymCount` 0" 시험을 쓰면 시험이 실패합니다. 반대로 이 단언을 맞추려고 라벨 정리를 건너뛰면 FR2.3의 "허용 목록 문자열에 섞인 사람 이름 0건"을 어깁니다.
  - 미리보기 모달이 "가명 0"을 보이고 모델 응답이 `사람 3`을 담으면, 화면 되돌리기(`reverseText`)와 모달 문구가 어긋납니다.
  - 조직 전체 인텐트를 대상으로 이름 대조기를 만드는 비용(`peopleInputOf`의 `inScope`가 조직 전체)이 설계에 없습니다.
- 수정:
  - BR442.6을 "사람 사실 0건"으로 줄입니다. 라벨에서 나온 가명은 있을 수 있고 그 표는 서버 안에만 있다고 적습니다.
  - "`pseudonymCount` 0" 단언을 "사람 사실이 없는 경우의 값은 라벨 가명 수와 같다"로 고칩니다. 가명이 생기는 데모 라벨과 생기지 않는 라벨 두 경우를 시험에 둡니다.
  - 모달·W2의 "가명 0" 문구도 같이 고칩니다.
  - 조직 전체의 이름 대조기 비용을 NFR로 넘기는 항목에 올립니다.

### R-02 (Major) 스페이스 요약의 '막힘'·순서·'가장 긴 대기'를 어디서 어떤 입력으로 계산하는지 정해져 있지 않습니다

- 위치: `rules.md` BR442.3, BR442.5, `functional-spec.md` 4절 층 3.
- 문제: 설계는 막힘 정의와 순서가 "U43 그대로"라고만 적습니다. 코드에서 그 계산은 다음과 같이 묶여 있습니다.
  - `space-status.ts`의 `blockedCount`와 `compareSpaceStatuses`는 `ScopeIndex`(스페이스별 특이점 칸), `inProgressKeys`, `staleProjects`, `spaceCounts`를 입력으로 받습니다.
  - `gatherMaterials`는 특이점 응답을 `anomaliesOf`에서 `ANOMALIES_PER_PACK`(20)개로 자르고, 쓰는 문은 `doors.anomalies.anomalies(scope)`뿐입니다. 스페이스 상황 문은 없습니다.
  - 막힘 수와 순서는 자르기 전의 조직 특이점 전체가 있어야 맞습니다. 20개로 자른 목록으로 세면 안 됩니다.
  - '가장 긴 대기'는 스페이스별로 진행 중 인텐트의 대기 최댓값이 필요합니다. 조직 범위의 `SpacePackInput`에는 스페이스별 값이 없습니다.
- 실패 시나리오:
  - 구현자가 이미 잘려 있는 20개 목록에서 막힘을 세면, 조직 브리핑의 스페이스 막힘 수가 팀 상황 카드와 어긋납니다. 이때 BR442.3의 "= 팀 상황 카드 값" 시험은 실패합니다. 급한 스페이스의 순서도 어긋나, 150개 상한에서 엉뚱한 스페이스가 먼저 빠집니다.
  - 특이점 응답과 스페이스 상황을 서로 다른 스냅샷으로 읽으면 `gatherMaterials`의 "From here to the return there is no await" 일관성 검사(`snapshotId` 비교, `RETRY`)가 깨집니다.
- 수정:
  - 스페이스 요약이 U43의 `spaceStatusesOf`(또는 같은 함수)를 같은 스냅샷의 전체 조직 특이점 목록으로 부른다고 적습니다.
  - `anomaliesOf`의 20개 자르기는 층 2에만 쓴다고 적습니다.
  - 새 문(door)이나 입력 필드가 필요하면 BR442.3의 `applies_to`와 entities에 올립니다.
  - '가장 긴 대기'의 입력 출처를 정합니다.

### R-03 (Major) '한 줄과 카드가 조회 하나를 나눈다'는 설계가 실제 구조(`BriefingSlot`이 조회를 가진다)와 맞지 않습니다

- 위치: `rules.md` BR446.5, BR447.1, `functional-spec.md` 3절("카드는 `BriefingSlot.tsx`만 그린다"), 6.3절 부품 표.
- 문제:
  - 코드에서 `BriefingSlot.tsx` 39행이 `useBriefing(scope)`를 스스로 부릅니다. 미리보기·동의 모달과 만들기·보내기 흐름도 이 훅이 가지고 있습니다.
  - 6.3절은 "`BriefingCard`에 `headingLevel`을 더하고 조직 줄이 조회 결과를 넘긴다"고만 적습니다. 그런데 `BriefingCard`는 표시 부품이고 `useBriefing`을 부르지 않습니다. 조회를 넘길 받는 쪽이 `BriefingSlot`이라는 설명이 없습니다.
  - `Scope` 형(`BriefingPartProps['scope']`)은 `{spaceKey}`와 `{intentKey}`만 있습니다. `briefingPath`는 `'spaceKey' in scope`가 아니면 `intentKey`로 가고, POST 본문 167행도 같습니다. 조직 범위를 그대로 넘기면 `intentKey=undefined`가 만들어집니다.
  - `useResource`의 키(`briefing:` + scope)와 `previewPath`도 org를 모릅니다.
- 실패 시나리오: 구현자가 `BriefingSlot`을 조직용으로 그대로 쓰면 한 줄이 한 번, 카드가 한 번 조회해 요청이 둘이 됩니다. 시험 "조직 조회 요청 1회, 펼쳐도 늘지 않음"이 실패하고, 1초 폴링 타이머도 둘이 됩니다. 반대로 org를 억지로 `Scope`에 넣으면 400 `intentKey`가 나옵니다.
- 수정:
  - `use-briefing.ts`의 `Scope`에 org 갈래를 더하고 `briefingPath`·`previewPath`·POST 본문·`useResource` 키를 org로 넓힌다고 적습니다.
  - `BriefingSlot`을 훅 결과를 받는 부품으로 쪼개는지 아니면 훅을 줄로 끌어올리는지 정합니다. 이 변경이 닿는 파일과 기존 시험을 8절 표에 올립니다.
  - 6.3절 부품 표의 책임을 이에 맞게 고칩니다.

### R-04 (Minor) 한 줄 상태의 표·열거형·참조가 서로 맞지 않습니다

- 위치: `functional-spec.md` 6.2절, `entities.md` OrgBriefingLine.state, `rules.md` BR446.2·BR446.6.
- 문제:
  - 엔티티의 `state` 열거는 아홉 값(loading, hidden, make, generating, summary, summary-changed, not-made, failed, unavailable)이고, 표는 열한 줄입니다. 조회 실패와 `failed` 상태가 각각 `unavailable`·`failed` 중 어느 쪽인지 대응이 없습니다. `off`와 샘플 없음은 한 값(`hidden`)으로 보이지만 적혀 있지 않습니다.
  - BR446.2는 "functional-spec.md 5절 표"를 가리키지만 5절은 API이고 상태 표는 6.2절입니다.
  - 표에 빠진 경우가 둘 있습니다. 하나는 `stale`(오래됨)입니다. 오래된 묶음이 줄에도 표시되어야 하는지 정하지 않았습니다. 다른 하나는 `dataChanged`가 요약 버려짐·모두 버림과 겹칠 때의 글자 조합입니다.
  - BR446.6은 "아래가 흔들리지 않게 한 줄 높이를 비운다"고 하지만, 요약은 200자까지 줄바꿈하되 자르지 않습니다. 그래서 완료 상태에서 높이가 달라지는 이동은 막지 못합니다.
- 수정: 표와 열거를 일대일로 맞추고 참조 번호를 고칩니다. 오래됨 표시와 `dataChanged` 조합을 정합니다. 흔들림 없음의 범위를 "불러오는 동안 한 줄 높이 확보"로 좁혀 적습니다.

### R-05 (Minor) '팀별 브리핑 보기' 링크의 초점 이동 방식이 부족합니다

- 위치: `rules.md` BR446.3, `functional-spec.md` 6.3절·W3.
- 문제:
  - `TeamStatus`는 `anomalies` 청크의 지연 부품이고 대시보드 맨 아래(`dashboard.team-status`)에 있습니다. 자기 조회·로딩·실패("[다시 시도]")·없음 상태를 가집니다.
  - 설계는 "고정 id를 달고 초점을 둔다"와 "그려지지 않았으면 `/explore`"만 적습니다. 머리가 `h2`라 `tabIndex={-1}` 없이는 초점이 가지 않습니다. 링크를 눌렀을 때 청크나 조회가 아직 끝나지 않은 경우의 동작(머리가 있는지 확인하는 시점)이 없습니다.
  - 스크롤 이동의 `prefers-reduced-motion` 처리와 단추/링크 중 어느 쪽인지(역할)도 정해져 있지 않습니다.
- 수정: 머리에 `tabIndex={-1}`과 id를 단다고 적고, 팀 상황이 로딩·실패일 때의 이동(머리만 있으면 그 머리로, 아직 없으면 `/explore`)을 표로 정합니다. 시험 범위에 로딩 중 클릭을 올립니다.

### R-06 (Minor) 되돌리기 안전 설명(BR445.1)이 '파일이 지워진다'는 점을 말하지 않습니다

- 위치: `rules.md` BR445.1.
- 문제:
  - `service.ts`의 `loadOne`은 `decodeEntry`가 실패하면 `discard`로 파일을 `disk.remove`합니다. `cache-codec.ts`의 `keyOf`는 `scopeKind`에 space·intent만 받으므로, U36·U43 판은 조직 항목 파일을 `corrupt`로 판정해 지웁니다. 다른 항목 파일은 그대로 읽는다는 설계의 주장은 맞습니다.
  - 다만 조직 파일은 되돌려 띄우는 순간 지워지고, `briefing-cache-discarded` 로그가 남습니다. 다시 올린 뒤에는 새로 만들어야 하므로 바깥 모델 호출 한 번과 장부 한 건이 듭니다.
  - 설계는 "버린다"고만 적고 "지운다"와 "다시 만드는 비용"은 적지 않았습니다.
- 수정: BR445.1에 '파일 삭제'와 '다시 올릴 때 한 번 호출'을 적고, 고정 사본 시험이 삭제까지 확인한다고 적습니다.

### R-07 (Minor) 조직 지시문 판 'u44-1'을 어디서 고르는지 정해져 있지 않습니다

- 위치: `rules.md` BR443.1, `functional-spec.md` 2절 4번.
- 문제:
  - `prompt.ts`는 `PROMPT_VERSION`과 `BRIEFING_INSTRUCTIONS`를 상수 하나씩으로 가집니다. 범위에 따른 갈래가 없고, 설계도 이 상수를 어떻게 범위별 값으로 바꾸는지(함수화, 두 상수) 적지 않습니다.
  - "스페이스·인텐트는 'u34-1' 그대로"라는 시험은 지금 `PROMPT_VERSION`을 직접 가져오는 시험·샘플 시험을 건드릴 수 있습니다.
  - 2절의 근거("한 판을 바꾸면 모든 캐시가 맞지 않게 된다")는 맞습니다. 다만 `keyIdOf`에는 이미 `scopeKind`가 들어 있으므로, 새 범위의 캐시가 기존 캐시와 섞일 위험은 판을 나누지 않아도 없습니다. 이 사실도 같이 적으면 근거가 정확해집니다.
- 수정: 지시문과 판을 범위별로 고르는 함수를 정하고, 영향받는 기존 시험을 8절 표에 올립니다.

### R-08 (Minor) 스페이스 요약 사실이 서로 구분되지 않을 수 있고, 라벨 충돌 규칙이 좁습니다

- 위치: `rules.md` BR442.3, BR442.4.
- 문제:
  - 기존 `spaceTotals`에서 진행 중 수와 완료 수는 kind·subject·source가 같은 `intent-status` 사실이고 값으로만 다릅니다. 스페이스 요약 열 개를 이 형으로 쓰면 모델이 어느 숫자가 진행 중이고 어느 것이 완료인지 구분할 수 없습니다. 검증은 숫자 일치만 보므로 잘못 짝지은 문장도 통과합니다. 새 source 이름 둘(막힘, 가장 긴 대기)은 구분되므로 대조가 됩니다.
  - 같은 이름 충돌 규칙은 스페이스끼리만 다룹니다. `organization`이라는 이름의 스페이스, 정리(`cleanLabel`) 뒤 같아지는 서로 다른 이름, 합계 라벨 `organization:<state>`와의 충돌은 다루지 않습니다.
- 수정: 진행 중·완료 사실을 구분할 방법(라벨 접미사 또는 새 source)을 NFR로 넘기는 항목에 올리거나 지금 정합니다. 라벨 충돌 시험을 정리 뒤 기준으로 쓰고 예약어 충돌을 추가합니다.

### R-09 (Minor) 조직 합계를 '빼지 않는다'는 보장이 `limitLayers`의 실제 동작에서 나오지 않습니다

- 위치: `rules.md` BR442.1, `functional-spec.md` 4절 어림.
- 문제: `limitLayers`는 마지막 층부터 그룹 단위로 뺍니다. 합계는 사실 하나씩이 그룹(`.map((d) => [d])`)이라 층 1·2가 150을 넘으면 합계도 한 사실씩 빠집니다. 설계는 "합계는 빼지 않는다"고 적었지만 코드가 그것을 보장하지 않고, 특이점 한 묶음의 최대 사실 수도 적지 않았습니다. 지금 어림(합계 15 + 특이점 60~80)은 150 안이지만 상한 없는 가정입니다.
- 수정: 특이점 묶음의 최대 크기와 합계 사실의 최대 수를 적고, 층 1+2 최대치가 150보다 작다는 것을 시험으로 고정합니다. 또는 합계 층을 빼지 않는 규칙을 코드에 명시합니다.

### R-10 (Minor) 공유 계약의 바뀌는 곳과 추적 표가 불완전합니다

- 위치: `rules.md` BR441.2·BR442.7, `entities.md` BriefingScope, `traceability.json`.
- 문제:
  - 엔티티는 `key`를 선택으로 바꾸지만, `src/shared/contracts/briefings.ts`의 `BriefingScopeRef.key`는 필수 문자열이고 `BriefingScopeKind`·`FactPack.scope.kind`·`FACT_LIMITS`·`FACT_SUBJECT_KINDS`도 함께 바뀝니다. BriefingState·BriefingPreview의 계약 시험(`C50`·`C51` 모양 점검)이 어디서 바뀌는지는 8절 표에 없습니다.
  - 서비스 `placeOf`는 space·intent만 갖습니다. 로그 필드(`scopeKind`)와 장부에 org가 들어가는 영향은 적지 않았습니다.
  - `traceability.json`은 AC 셋만 대응하고, 머리에서 인용한 FR3.10·FR1.3·FR2.1~FR2.4·C50~C56·C59는 대응 표에 없습니다. 특히 FR2.4(오래됨)·FR1.3(특이점 합)에 대한 대응이 BR442.8, 특이점 층 시험에서 추적되지 않습니다. 새 source 이름(BR442.3)의 용어 풀이 연결(U43 BR438)은 "NFR 설계가 정한다"로 넘겼으나 담당 규칙이 없습니다.
- 수정: 계약 변경 목록(타입, 상수, 계약 시험)을 규칙 하나로 모으고, `traceability.json`에 FR·계약 ID 대응을 더하고, 용어 풀이 연결을 NFR로 넘기는 항목에 명시합니다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조(읽기 전용: `key.ts`, `cache-codec.ts`, `service.ts` `loadOne`·`placeOf`, `materials.ts` `gatherMaterials`·`anomaliesOf`, `fact-pack.ts` `limitLayers`, `privacy.ts` `nameTableOf`, `space-status.ts`, `BriefingSlot.tsx`·`use-briefing.ts`, `Dashboard.tsx`) | R-01~R-03 확인 | 가명표·자른 특이점 목록·조회 소유 위치가 설계의 가정과 다릅니다. |
| `limitLayers` 동작 | 설계가 서술한 대로 마지막 층 그룹부터 제거 | 스페이스 요약 그룹이 먼저 빠지는 것은 맞습니다. 합계 보호는 코드가 보장하지 않습니다(R-09). |
| 서버 시험·린트 실행 | 실행하지 않음 | 기능 설계 단계라 코드를 바꾸지 않았고, 실행 대상 산출물이 없습니다. |

### Summary

조직 범위를 기존 규칙에 얹는다는 큰 방향과 `scope=org`·키·샘플·카드 머리 수준의 갈래는 건전하고, 되돌리기(항목별 파일) 주장도 코드와 맞습니다. 그러나 가명표 0건 주장(R-01), 스페이스 요약의 계산 입력(R-02), 한 줄과 카드의 조회 공유 구조(R-03) 셋은 그대로 구현하면 시험이 깨지거나 두 번 조회하게 되는 Major입니다. 그래서 NOT-READY입니다.

Major 3, Minor 7

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
