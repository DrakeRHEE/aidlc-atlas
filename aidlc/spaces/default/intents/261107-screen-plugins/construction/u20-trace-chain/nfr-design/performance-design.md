# 성능 설계 — U20 추적 사슬 트리

> 입력: 이 단위의 `nfr-requirements/performance-requirements.md`(NFR1.201~NFR10.201), `functional-design/`(BR123~BR124).

## 1. 판정 비용 0 설계 (NFR1.201)

- `hasCodeGenTraceability`는 `index.ts`의 읽기 경로에서 `IntentTraceRecords.files`를 chain에 넘기기 **직전에** 한 번 계산한다(O(파일 수) 경로 비교). 보관 지점은 **둘**이다(검토 m1 — 실제 저장소는 `lru`와 `reuse` 두 개): `IntentTraceSummary` 타입에 불리언을 더하고(`EMPTY_SUMMARY`는 false — `reuse.summary`가 이 타입), `CachedChain`에 불리언을 더한다. 네 경로(목록 읽기·상세 읽기·LRU 적중·재사용 적중)는 이 두 지점에서 값을 얻는다.
- **LRU 적중 배관(검토 m2)**: `cached()`는 지금 `hit.chain`만 돌려주므로, `chain/**`을 건드리지 않고 불리언을 나르려면 `cached()`·`readChain()`·`view()`의 반환형에 불리언을 함께 싣는다(`{ chain, hasCodeGenTraceability, … }`). 상세(C15) 조립의 `completed`는 `routes.ts`가 **응답 시점에 스냅샷의 인텐트 상태로 조회**한다(`snapshot`의 intent 상태 → `toStatusGroup` — 목록 `buildList`가 이미 쓰는 같은 판별). 목록 쪽은 기존 그대로다.
- 응답 시점에는 `traceState = decideTraceState({ completed: 스냅샷 현재 값, hasTrace, hasCodeGenTraceability })` 호출뿐 — 목록 2,000행에서도 O(행) 불리언 연산이라 규모 시험 수치에 보이지 않는다.
- 판정 추가 전후 `prebuildMs`를 코드 생성에서 한 번씩 재어 코드 요약에 기록(흔들리면 team.md 안정화 — 한도 불변).

## 2. 펼침 요청 설계 (NFR1.202)

- 펼침마다 C15 1회(정확히), 재펼침도 1회(클라이언트 캐시 없음 — 단순함 우선). 펼침 즉시 스켈레톤, 트리 노드는 C16 지연 로드(기존 TraceTree). 새 시간 측정 시험 없음.

## 3. 묶음 (NFR10.201)

- `/trace` 화면 코드는 기존 지연 묶음에 남는다. 진입 순증가는 공용 문구 키뿐(목표 +1,000B 이하, 강제 기준은 한도 709,610B). 전후 실측 기록.

## Assumptions & Open Questions

- [assumption] C15 응답 500ms·1MB 단언(기존 규모 시험)은 traceState 1필드 추가로 흔들리지 않는다.
