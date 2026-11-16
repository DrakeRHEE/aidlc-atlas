# 견고성 설계 — U34 u34-briefing-privacy

> 입력: `construction/u34-briefing-privacy/nfr-requirements/reliability-requirements.md`(NFR6.341~6.345), `security-design.md` 6절(닫힌 쪽 실패), `logical-components.md` 3절, `construction/u34-briefing-privacy/functional-design/functional-spec.md` 4절(상태 전이), U31 `snapshot/freshness.ts`, U33 `service.ts`(`decide`, `withStableSnapshot`, `RETRY_ATTEMPTS`).

## 1. 실패 처리

| 상황 | 처리 | 결과 | 요구 |
|---|---|---|---|
| U3 사람 캐시가 던짐 | LC8 `guardPeopleDoor`가 `BriefingPeopleDoorError`(고정 메시지, cause 없음)로 바꿔 던지고, 재료 모음이 멈춘다 | 500(로그 `err.name` `BriefingPeopleDoorError`), 포트 0회 | NFR6.341 |
| 같은 스냅샷에서 매핑을 고침 | 사람 문 답의 `mappingVersion`이 바뀌어 바탕 색인을 다시 만든다 | 새 이름도 가려진다. 묶음의 대응이 바뀌면 해시가 바뀐다(BR345.1) | NFR6.342(뜻을 넓힘) |
| U4 결정 문이 던짐 | U33 그대로(재료 모음이 멈춤) | 500, 포트 0회 | NFR6.341 |
| 사람 문 답이 다른 스냅샷 | `RETRY`, U33 `RETRY_ATTEMPTS`까지 다시 시도 | 끝까지 다르면 409 `BriefingRetryError`, 포트 0회 | NFR6.341 |
| 출처 하나 오래됨 | 범위 프로젝트의 `lastGoodAt`으로 `stale`·`staleAsOf`, 기준 시각 min(지금, lastGoodAt) | 묶음은 만들어지고 오래됨이 실림. 해시가 그대로라 다시 부르지 않음 | NFR6.342 |
| 출처가 돌아옴 | 다음 다시 읽기에서 오래됨이 빠짐 | 해시가 바뀌고 '데이터가 바뀜' | NFR6.342 |
| 가명표가 없음(다시 켬, LRU) | 다른 표로 되돌리지 않음 | '사람 N' 그대로 + `pseudonymsKept` | NFR6.343 |
| 옛 판 캐시 항목 | 키가 달라 적중 안 함 | U33 보관 규칙으로 지워짐 | NFR6.345 |

- 회로 차단기·재시도 지연은 두지 않는다. 문들은 같은 프로세스 안의 함수 호출이다. 실패는 요청 하나로 끝나고 다음 요청이 다시 시도한다. U33 `withStableSnapshot` 재시도는 스냅샷 경합만 다룬다.
- 화면은 U33 카드의 요청 실패 표시를 쓴다(`briefing-post-failed`, 다시 시도 단추). 특이점 목록 자리는 브리핑 실패와 따로 그려진다(U33 그대로).

## 2. 다시 켬과 되돌리기 (NFR6.344)

1. 앱이 켜지면 U33이 디스크 캐시 항목을 다시 읽는다. 가명표는 비어 있다.
2. 첫 GET이 지금 묶음을 만든다. 그 해시의 가명표가 LRU에 들어간다.
3. 지금 묶음의 캐시 항목(`done`)은 그 표로 되돌린다. 같은 입력이면 같은 번호와 같은 다이제스트이므로 바르다.
4. 이전 묶음의 항목(`dataChanged`)은 표가 없다. 그래서 가명을 그대로 두고 표시한다.

## 3. 시험

| 요구 | 시험 |
|---|---|
| NFR6.341 | 사람 문·결정 문 던짐, 늘 다른 스냅샷 → 상태 코드, 포트 0회, 특이점 API 200 |
| NFR6.342 | 출처 둘 중 하나 실패 → 그 범위만 stale. 시계를 옮겨도 해시가 같다. 돌아오면 해시가 바뀐다 |
| NFR6.343 | LRU를 비운 뒤 dataChanged → 가명 그대로 + 표시. 번호를 바꾼 다른 해시의 표가 있어도 쓰지 않음 |
| NFR6.344 | 서비스를 새로 만들고 같은 디스크 캐시로 GET → done 실명, 표시 없음 |
| NFR6.345 | 옛 판 키 적중 안 함, U33 되돌리기 시험 녹색 |
