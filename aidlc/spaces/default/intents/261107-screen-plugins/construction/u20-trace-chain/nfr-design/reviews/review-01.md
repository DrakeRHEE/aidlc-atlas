**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

기준 경로(이하 `<nd>`): `aidlc/spaces/default/intents/261107-screen-plugins/construction/u20-trace-chain/nfr-design/`

### 총평

일곱 문서가 NFR 22행(NFR6.204 포함)을 빠짐없이 한 곳씩 가리키고, `traceability.json`의 22개 id는 `nfr-requirements/*.md`의 NFR 행 22개와 정확히 일치한다. 판정을 경로 술어와 함께 `trace-state.ts` 한 파일에 두고, 캐시에는 파일 유무 불리언만 싣고 `completed`는 응답 시점에 평가하는 설계는 `index.ts`의 실제 구조(스냅샷 단위 슬롯, 스냅샷을 넘어 살아남는 `reuse` 맵)에 비추어 옳다. 아래는 Critical·Major 없이 구현자가 추측해야 할 지점과 이름 불일치뿐이다.

### Critical

없음.

### Major

없음.

### Minor

1. **"캐시 기록 세 곳"의 이름과 실제 구조가 어긋난다.** (`<nd>/performance-design.md` 1절, `<nd>/logical-components.md` 부품 지도 "TraceIndex 배관", `<nd>/reliability-design.md` 2절)
   - 실제 `src/server/u9-traceability/index.ts`에는 영속 저장소가 둘뿐이다. `lru: Map<string, CachedChain>`(상세 사슬)과 `reuse: Map<string, { signature, summary }>`(서명 재사용).
   - "목록 요약 항목"은 별도 기록이 아니다. `IntentTraceSummary` 값이고, 영속적으로는 `reuse.summary`로만 저장된다. LRU 적중 때는 `summarize()`가 `summaryOf(hit)`로 매번 즉석에서 만든다.
   - 따라서 "서명 재사용 항목"과 "목록 요약 항목"은 사실상 같은 객체다. 설계가 말하는 "네 경로"(목록 읽기, 상세 읽기, 캐시 적중, 재사용 적중)는 맞지만 "세 기록"이라는 표현은 맞지 않는다.
   - 조치: `IntentTraceSummary` 타입에 불리언을 더하고(`EMPTY_SUMMARY`는 false), `CachedChain`에 불리언을 더하는 두 지점으로 정리해 적는다.

2. **LRU 적중 경로에서 불리언을 꺼내는 방법이 적혀 있지 않다.** (`<nd>/performance-design.md` 1절, `<nd>/reliability-design.md` 2절)
   - 지금 `cached()`는 `hit.chain`만 돌려준다. 그래서 `summarize()`의 `summaryOf(hit)`는 `chain/**` 타입인 `ChainSummary`만 본다.
   - `chain/**`를 건드리지 않는다는 제약(NFR11.201) 때문에 불리언은 `CachedChain` 쪽에만 둘 수 있다. 그러면 `cached()`의 반환형, `readChain()`이 돌려주는 `{ chain, signature }`, `view()`의 `{ chain, snapshot }`이 모두 바뀌어야 한다.
   - `routes.ts`의 C15 조립은 지금 `completed`를 전혀 다루지 않는다. 설계는 "스냅샷 현재 값"이라고만 쓴다. 상세 응답에서 완료 여부를 `snapshot.index.intentByKey`로 조회하는지, `view()`가 돌려주는지 정해져 있지 않다.
   - 목록 쪽은 `buildList`가 `toStatusGroup(intent.status)`를 이미 쓰고 있어 문제가 없다. 상세만 비어 있다. 이 불변식(NFR6.204)이 설계의 핵심이므로 배관 한 단락을 추가하길 권한다.

3. **200개 상한 경계 시험을 "순수 함수 수준"에서 고정한다는 문장이 상한 자체를 시험하지 못한다.** (`<nd>/scalability-design.md` 2번째 항목)
   - 200개 상한은 `src/server/record-reader/trace.ts`의 `listTrace`(`all.slice(0, MAX_TRACE_FILES)`)에 있다. `decideTraceState`는 이미 잘린 파일 집합을 받을 뿐이다.
   - "201번째라 잘린 경우" fixture는 순수 함수에 코드 생성 파일이 없는 집합을 넣는 시험이어서, 상한이 실제로 그 파일을 떨어뜨리는지는 확인하지 못한다.
   - 상한 동작은 기존 reader 시험이 덮는다는 점과, 이 단위의 시험은 "없는 파일 집합 → not-yet"만 확인한다는 점을 구분해 적는다. 또는 `readIntentTrace` 수준의 fixture 하나를 더한다.
   - 참고로 경로를 정렬한 뒤 앞 200개를 남기므로, 상한에 걸리는 쪽은 사전순으로 뒤인 단위다. 문서의 "문서화된 경계"에 이 사실을 한 줄 더하면 좋다.

4. **경로 술어의 시그니처와 적대 입력 목록이 약간 모자란다.** (`<nd>/security-design.md` 1절)
   - `isCodeGenTraceabilityPath(relativePath, unit)`의 `unit`을 호출자가 어디서 얻는지 적혀 있지 않다. `files[]` 순회에서는 단위를 미리 알 수 없다. 단위를 경로에서 파싱한다면 술어는 `unit` 인자 없이 `construction/<한 마디>/code-generation/traceability.json` 꼴만 판정하면 된다.
   - 적대 입력 목록에 깊이가 다른 경로(`construction/a/b/code-generation/traceability.json`), 역슬래시, 절대 경로, 끝 슬래시, 빈 단위 마디(`construction//code-generation/...`)를 더하면 더 안전하다.
   - 실제 입력은 `listTrace`가 만든 `posix.join` 경로뿐이라 위험은 낮다. 그래서 Minor다.

5. **"chain/** 무변경" 확인 명령의 기준 커밋이 바뀔 수 있다.** (`<nd>/security-design.md` 3절)
   - `git diff --stat f93d2d2 -- src/server/u9-traceability/chain`은 단위 시작 커밋을 `f93d2d2`로 못박는다. 현재 HEAD는 그 뒤에 `acff71a`가 있다.
   - `chain/` 아래를 건드린 변경이 `f93d2d2` 이후에 끼어들면 이 단위의 변경과 섞인다. 확인 시점에 `chain/`을 건드린 다른 커밋이 없는지 코드 요약에서 함께 보여주면 된다.

6. **NFR4.201·NFR5.201의 설계가 보안 문서가 아니라 `logical-components.md`에만 있다.** (`<nd>/security-design.md` 머리말, `<nd>/traceability.json`)
   - `security-design.md`의 입력 머리말은 "NFR2.201~NFR11.201"이라 하지만 본문은 NFR2.201·NFR2.202·NFR11.201만 다룬다. `traceability.json`은 NFR4.201과 NFR5.201을 `logical-components.md`의 시험 구성으로 연결하므로 추적 자체는 유효하다.
   - 다만 두 행의 원 요구사항은 `security-requirements.md`에 있다. 읽는 사람이 헷갈리지 않도록 `security-design.md`에 "NFR4.201·NFR5.201은 logical-components.md 시험 구성에서 확인"이라는 포인터 한 줄을 두면 좋다.

### 확인된 사항

- NFR6.204: `reuse` 맵은 스냅샷을 넘어 살아남고 `summaryOf(chain)`에는 완료 상태가 없다. 그래서 "재사용 적중 + 완료 전환" 시험 케이스는 현실적이고 필요하다. 설계 선택(불리언만 캐시, 완료는 응답 시점)이 맞다.
- NFR11.201·NFR9.202: 현재 `vitest.config.ts`의 `PATH_TARGETS`는 27곳이다. `tests/u10-visual-kit/server/vitest-config.test.ts`의 `toHaveLength(27)`도 실제로 있다. 28로의 동기화 지시는 현실과 맞다.
- NFR10.201: 진입 한도 709,610B는 현재 진입 704,598B + 여유 5,012B와 산술적으로 일치한다.
- 판정 입력: `IntentTraceRecords.files[].relativePath`는 `listTrace`가 만든 `construction/<unit>/code-generation/traceability.json` 꼴이다. 상한·읽기 실패로 빠진 파일이 부재로 취급된다는 BR123.1 서술은 코드와 일치한다.
- 문서 간 일관성: "네 경로"(목록 읽기, 상세 읽기, 캐시 적중, 재사용 적중), 술어와 판정이 같은 파일에 있다는 점, PATH_TARGETS 27→28, 로그 불변이 일곱 문서에서 서로 어긋나지 않는다.
- 추적성: `traceability.json`의 22개 id가 `nfr-requirements/*.md`의 NFR 행 22개와 일대일로 일치하고, 각 target이 실재하는 절·문서를 가리킨다.

**Verdict:** READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
