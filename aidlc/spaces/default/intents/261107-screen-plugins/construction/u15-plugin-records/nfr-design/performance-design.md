# 성능 설계 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-requirements/performance-requirements.md`(NFR1.151~NFR1.154), `functional-design/rules.md`(BR110.5·BR110.6), 지금 코드 `src/server/record-reader/{context.ts, cursor.ts, limit.ts, extras.ts}`(파일별 캐시 `cachedFile`, 출처 한도).

## 1. 캐시 (NFR1.153)

- 새 파일 읽기는 모두 지금 `cachedFile(ctx, rel, absPath, loader)`를 거친다. 바뀐 파일만 다시 읽는 커서 규칙이 그대로 걸린다(크기 + 수정 시각).
  - 캐시 키는 출처 루트 기준 상대 경로다.
  - 캐시 값은 **걸러낸 결과**만이다: 매니페스트 기록, 도장 기록, 그래프의 플러그인 노드 목록. 그래프 전체를 남기지 않는다.
- 플러그인 폴더 출처에도 같은 커서 책을 쓴다. 그래서 두 번째 다시 읽기에서는 `readdir`·`lstat`·`realpath`·`stat`만 들고 해석은 0번이다.
- `harness.json`은 지금 `readJsonFile` 캐시 항목 하나를 함께 쓴다. 새로 읽지 않는다.
- 읽는 순서: 플러그인 파일은 파일마다 차례로(`for … await`) `cachedFile`을 부른다. `cachedFile`은 `ctx.issues.slice(before)`로 그 파일의 문제를 커서에 저장하므로, 여러 파일을 `Promise.all`로 동시에 읽으면 다른 파일의 문제가 섞인다. 동시성은 `run.fs`의 `limitFs`(동시 2개)가 맡는다.
- 정렬: 이름순은 모두 코드 단위 비교(`a < b`)다. 로캘을 쓰지 않는다.

## 2. 출처 한도 (NFR1.154)

- 플러그인 폴더 출처도 지금 `readOneSource` 실행 틀로 읽는다(출처마다 10초, 동시 파일 작업 2개, 멈춤 신호). 플러그인 폴더만 읽는 새 분기를 그 안에 둔다.

## 3. 호출 수 어림

플러그인 200개 폴더 하나의 다시 읽기(캐시 있음)에서 드는 fs 호출을 어림한다.
- 루트 목록 1번
- 하위 항목마다 `lstat` + `realpath` 2번 → 400번
- 플러그인마다: `stages`·`contributions`의 `realpath` 2번, 목록 2번, 페이즈 폴더(각 1개 가정) `realpath`·목록 4번, `cachedFile`의 `stat` 7번(매니페스트 1 + 단계 3 + 오버레이 3) → 약 15번 × 200 = 3,000번
- 합계 약 3,400번이 동시 2개 제한을 지난다. 로컬 SSD에서 한 번에 수십 µs라 200ms 안에 들 것으로 본다.
- 첫 측정에서 여유가 모자라면 후보 둘을 쓴다: 하위 항목의 `lstat`과 `realpath`를 하나로 묶기(`realpath`가 원래 경로와 다를 때만 링크로 봄), 바뀌지 않은 플러그인 폴더의 목록 결과를 폴더 수정 시각으로 캐시하기. 한도 값은 올리지 않는다.

## 4. 측정 (NFR1.151, NFR1.152)

- 성능 시험은 `tests/u15-plugin-records/server/perf/plugin-read.perf.test.ts`에 둔다.
  - `beforeAll`: 임시 폴더에 플러그인 200개를 만든다. 각 플러그인에 매니페스트 1개, 단계 파일 3개, 오버레이 파일 3개를 둔다.
  - 첫 읽기: 매번 새 커서 책으로 `readPluginFolder(...)`를 부른다. 1번 예열 뒤 5번 재서 중앙값을 1초 × CI 배수와 비교한다.
  - 다시 읽기: 같은 커서 책으로 부르고, 같은 방법으로 재서 200ms × CI 배수와 비교한다.
  - 샘플: `demo/plugins` 첫 읽기와 샘플 하니스 세 파일 읽기의 합을 200ms × CI 배수와 비교한다.
  - CI 배수는 지난 시험과 같은 `process.env.CI === 'true' ? 2 : 1`이다.
- 앱 시작 3초·대시보드 3초는 지난 성능 시험이 그대로 확인한다(샘플이 늘어도 통과해야 함).

## Assumptions & Open Questions

- [assumption] 임시 폴더 fixture는 실제 fs다(team.md: 재는 구간에서 실제 입출력을 빼라는 규칙은 fixture를 만드는 일을 뜻한다. 읽기 자체가 이 단위가 재는 대상이다).
