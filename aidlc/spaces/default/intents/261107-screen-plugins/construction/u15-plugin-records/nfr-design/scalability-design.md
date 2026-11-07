# 확장성 설계 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-requirements/scalability-requirements.md`(NFR1.155~NFR1.157), `security-design.md` 2절(한도 상수), 지난 메모리 시험 `tests/u9-traceability/server/memory/`.

## 1. 개수 한도 (NFR1.156)

- 후보 항목(점·`dist` 뺀 디렉터리·링크)은 이름순(코드 단위 비교) 앞 1,000개까지만 훑는다. 1,001번째가 있으면 `too-many-files` 하나를 더하고 멈춘다. 매니페스트 유무를 가리는 데 항목마다 호출이 들므로 이 상한을 둔다.
- 그 안에서 매니페스트가 있는 하위 폴더를 이름순으로 센다. 200개째까지 읽고, 201번째가 나오면 멈추고 `too-many-files` 하나(파일 경로 = 출처 루트 `.`)를 더한다. 매니페스트가 없는 폴더는 세지 않는다.
- 단계 파일, 오버레이 파일(플러그인마다 각각), 합성 도장 파일(하니스마다)도 같은 방식이다. 이름순 앞 200개만 읽고 `too-many-files` 하나를 더한다.

## 2. 하니스 범위 (NFR1.157)

- 하니스 세 파일은 `harnessDir === '.claude'`일 때만 읽는다. 다른 하니스 기록에는 빈 목록과 `absent-file`을 싣는다.

## 3. 메모리 (NFR1.155)

- 스냅샷에는 걸러낸 값만 싣는다: 매니페스트 기록, 도장 기록, 플러그인 노드. 원문 글자나 그래프 전체는 싣지 않는다.
- 규모 시험은 `tests/u15-plugin-records/server/memory/plugin-memory.test.ts`에 둔다. 지난 U9 메모리 시험과 같은 조건(`gc()` 뒤 `heapUsed` 차이, 같은 반복 횟수)을 쓴다. `--expose-gc`는 Vitest `memory` 프로젝트에만 있으므로 이 시험은 그 프로젝트에서만 돈다(logical-components.md 2절의 설정 세 곳). fixture는 시험용 `fsFor`로 메모리 안 fs 대역을 끼운다.
  - fixture: 출처 20개 × 플러그인 200개, 프로젝트 2,000개 × 도장 10개 + 플러그인 노드 10개.
  - 목표: 증가분 40MB 이하(정정 2026-11-08, 요청자 승인 — CI Linux 실측 33.6~35.0MB 플랫폼 차이 반영; 처음 30MB).

## Assumptions & Open Questions

- [assumption] 메모리 시험은 지난 U9 시험과 같은 Vitest 프로젝트(메모리용 설정)에서 돈다.
