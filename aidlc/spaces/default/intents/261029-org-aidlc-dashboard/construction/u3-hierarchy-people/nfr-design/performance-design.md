# 성능 설계 — U3 계층과 사람

> 입력: `construction/u3-hierarchy-people/nfr-requirements/performance-requirements.md`(NFR1.22~NFR1.29), `construction/u3-hierarchy-people/functional-design/functional-spec.md`(W11~W16), `logical-components.md`, U1·U2 `nfr-design/performance-design.md`.

## U1·U2에서 이어받는 것

| 요구 | U3에서 |
|---|---|
| NFR1.1 시작 3초 | U3은 시작 때 아무것도 계산하지 않는다. 계층·사람은 첫 요청에서 만든다 |
| NFR1.10·NFR1.12 다시 읽기 | U3 계산은 다시 읽기 밖이다. 스냅샷을 바꿔 끼운 뒤 첫 요청에서 한 번 |
| NFR1.21 HEAD 바뀐 뒤 | 최초 작성자 값은 U2가 캐시하고, U3은 스냅샷 값만 읽는다 |

## U3 요구별 설계

| 요구 | 설계 |
|---|---|
| NFR1.24 계층 300ms | `buildDirectory`는 한 번 훑기: 워크스페이스마다 주소 정규화(U1 `normalizeRemote`) → 자동 조직 → 지정 `Map` 조회 → 조직 `Map`에 더하기. 이름 구분은 이름별 `Map` 한 번. 거르기·검색용으로 인텐트 배열과 종류별 `{ key, label, normalized, context }` 배열을 만들어 얼린다. 정렬은 U1 BR4.6 순서로 한 번. 시간 복잡도 O(인텐트 수) |
| NFR1.27 사람 연결 300ms | 스냅샷의 `auditFiles`를 한 번 훑어 `(projectKey, cloneId) → { 작성자별 파일 수, 이유별 수 }`를 만든다. 매핑표의 이메일 → 사람 `Map`, cloneId → 사람 `Map`을 먼저 만든다. 그다음 클론마다 O(1). 묶기 제안은 이름 정규화 `Map` 한 번 |
| NFR1.23·NFR1.25·NFR1.26 응답 (캐시 있음 200ms / 없음 500·800ms) | `cache.ts`: `directoryFor(snapshotId, assignVersion)`과 `peopleFor(snapshotId, mappingVersion)` 두 칸. 버전은 저장할 때마다 1 오르는 정수. 처리기는 캐시에서 얼린 결과를 받아 거르기·쪽 나눔·검색만 한다. `/intents` 거르기는 배열 `filter` 한 번(조건마다 미리 계산한 값 비교), `/search`는 종류별 배열(미리 이름순으로 얼려 둠)을 **끝까지 한 번** 훑어 앞부분 일치와 부분 일치 두 목록으로 나누고, 앞부분 일치 → 부분 일치 순으로 이어 붙여 앞 5개를 자른다(BR22.1 순위). 이름순은 이미 정렬된 배열이라 다시 정렬하지 않는다. 대상 약 3,000개(인텐트 2,000 + 나머지)를 훑는 O(n)이라 200ms 안 |
| NFR1.22·NFR1.28 화면 3초 / 이동 1초 | 대시보드는 요청 하나(`/dashboard`)로 그린다. 상세 화면은 요청 하나(`/projects/:key`, `/spaces/:key`). U4·U5·U6 숫자 자리는 각자 따로 요청해 늦어도 U3 화면을 막지 않는다(자리만 나중에 채워짐). 화면 이동은 앱 틀의 라우터 안이라 전체 새로 고침 없음 |
| NFR1.26 화면 500ms | 검색창은 200ms 기다린 뒤 요청하고, 앞 요청은 `AbortController`로 끊는다. 늦게 온 응답은 요청 번호로 버린다(BR22.3). Cloudscape `Autosuggest`는 `filteringType="manual"`로 두어 서버가 준 결과를 다시 거르지 않는다(이메일·키로 맞은 결과가 사라지지 않음) |
| NFR1.29 저장 200ms | 저장 처리기는 검사 + `updateSection`(U2 창구) + 거울·버전 갱신만 하고 응답한다. 캐시는 다음 GET에서 다시 만든다 |

## 측정 방법

- 합성 기록은 U2 `tests/u2-ingestion/fixtures/synth.ts`를 넓힌 `tests/u3-hierarchy-people/fixtures/synth-directory.ts`가 스냅샷 객체를 바로 만든다(파일을 쓰지 않아 빠름). 규모는 performance-requirements.md의 설계 한계 규모. U3 시험 경로가 돌도록 `vitest.config.ts` include를 넓힌다(logical-components.md).
- "캐시 없음"은 버전을 올리거나 새 snapshotId로 첫 요청, "캐시 있음"은 같은 요청을 한 번 더 보낸 값으로 잰다. `performance.now()`, CI 2배 여유.

## Assumptions & Open Questions

None.
