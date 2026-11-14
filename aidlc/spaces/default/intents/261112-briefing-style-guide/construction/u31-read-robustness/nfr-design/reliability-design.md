# 신뢰성 설계 — U31 u31-read-robustness

> 입력: `nfr-requirements/reliability-requirements.md`(NFR6.311~6.318, 6.323·6.324, 되돌리기), `security-design.md`(SC-2~SC-6), `functional-design/functional-spec.md`(4.0~4.7절, 5절 상태 기계), 지금 코드(`reread/manager.ts` `loop()`·`execute()`·교체 321줄·`markFailed`, `snapshot/stable.ts`).

## 1. 관리자 안의 상태

| 상태 | 모양 | 바꾸는 곳 |
|---|---|---|
| SourceResult 표 | `Map<sourceId, SourceResult>` | 교체 함수 하나 |
| 출처별 읽기 상태 | `Map<sourceId, { cursors, git }>` | 출처 하나가 끝날 때(교체 함수 안에서 같이) |
| 이어 읽기 표 | `Map<sourceId, Continuation { generation, abort, handle }>` | 제때 시점, 이어 읽기 끝, 중단 |
| 전체 세대 | 정수 하나 | 캐시 지우기·모드 바꾸기에서 올림 |
| 출처별 표식 | `Map<sourceId, token>` | 출처를 더할 때 발급, 출처 삭제 때 새로 발급(그 출처의 이어 읽기·쓰기만 무효). 전체 세대는 올리지 않음(security-design.md SC-6과 같음) |
| 캐시 쓰기 줄 | `Map<sourceId, Promise>` | 교체 뒤 쓰기 예약, 지우기 때 기다림 |

## 2. 교체 함수 (NFR6.314)

- `applyResults(results, cause)`는 동기 함수다. 결과들을 SourceResult 표와 출처별 읽기 상태에 넣고, `snapshotFromTable()`로 스냅샷을 만들고, `this.current`를 바꾼다. 안에 `await`가 없다.
- 부르는 곳은 셋이다. 제때 시점, 이어 읽기 끝, 시작 때 캐시 불러오기 끝. 지금 `execute()`의 교체(321줄)와 `markFailed`의 교체(342줄)도 이 함수로 합친다(모드 바꾸기의 빈 스냅샷은 표를 비운 뒤 `applyResults`).
- 구조 시험으로 고정한다(검토 Minor — 동기 함수에 await가 없다는 시험은 의미가 없음). `manager.ts` 글자에서 `this.current =`와 SourceResult 표를 바꾸는 호출(`.set(`·`.delete(`·`.clear(` on 그 표)이 `applyResults`와 생성자 안에만 있는지 본다.
- `withStableSnapshot`은 그대로다. 교체가 출처마다 한 번이라 다섯 번 연속 바뀌는 일은 드물고, 생기면 지금의 409다.

## 3. 이어 읽기 생애 (NFR6.313)

```mermaid
stateDiagram-v2
  [*] --> running: 제때 시점에 끝나지 않은 손잡이
  running --> applied: 끝남 + 세대 같음 + 출처 있음
  running --> dropped: 끝남 + 세대 다름 또는 출처 없음
  running --> aborted: 지우기 / 모드 바꾸기 / 출처 삭제
  aborted --> dropped: 늦게 끝남
  applied --> [*]
  dropped --> [*]
```

<!-- Text fallback: 제때 시점에 끝나지 않은 손잡이가 running 이어 읽기가 된다. 끝났을 때 세대가 같고 출처가 있으면 applied(표·스냅샷·캐시에 반영), 아니면 dropped(버림). 지우기·모드 바꾸기·출처 삭제는 aborted로 만들고, 늦게 끝나도 dropped다. -->

- 이어 읽기 약속은 `.then(apply, fail)`의 끝에 `.catch(logOnly)`를 붙여 어떤 경우에도 거부가 새지 않는다. `fail`은 그 출처를 failed(read-error)로 교체 함수에 넘긴다.
- 중단은 손잡이의 중단 함수(`limitFs.stop()` + AbortController)다. 진행 중인 파일 작업(최대 2개)은 끝까지 돌지만 결과는 버려진다.

## 4. 캐시 쓰기와 지우기 (NFR6.315·6.323·6.324)

```mermaid
sequenceDiagram
  participant M as manager
  participant Q as 쓰기 줄(출처 A)
  participant F as read-cache.ts
  M->>Q: write(A, text, isCurrent: gen 5 · token A1)
  Q->>F: 직렬화 → 임시 파일 쓰기 → fsync
  Note over M: 사람이 [읽기 캐시 지우기]
  M->>M: gen = 6, 이어 읽기 중단
  M->>Q: 줄이 빌 때까지 기다림
  F->>F: 이름 바꾸기 직전 isCurrent() 거짓(gen 5 ≠ 6) → 임시 파일 삭제, 끝
  Q-->>M: 비었음
  M->>F: clear(): read-cache/ 파일 모두 삭제
```

<!-- Text fallback: 관리자가 출처 A의 쓰기를 세대 5로 줄에 넣는다. 쓰기가 임시 파일을 쓰는 동안 사람이 캐시 지우기를 누르면 세대가 6이 되고 이어 읽기가 중단된다. 관리자는 줄이 빌 때까지 기다린다. 쓰기는 이름 바꾸기 직전에 세대가 달라진 것을 보고 임시 파일을 지우고 끝낸다. 그 뒤 관리자가 read-cache의 파일을 모두 지운다. -->

- 쓰기 실패(디스크 가득, 권한): 임시 파일을 지우고(실패해도 다음 시작의 sweep이 지움) 로그 한 줄. 이전 캐시 파일은 그대로다.
- 시작 sweep: `read-cache/`의 `*.json.tmp-*`와 고아 파일을 지운 뒤 불러온다.

## 5. 실패 영향 범위 (NFR6.318)

| 실패 | 영향 | 나머지 |
|---|---|---|
| 감사 파일 하나 too-large | 그 파일 데이터만 빠짐, 읽기 문제 하나 | 같은 출처 다른 파일·다른 출처 그대로 |
| 줄 하나 4 MiB 넘음 | broken-line 하나 | 그 파일의 다른 줄 그대로 |
| 출처 하나 멈춤 | 그 출처 failed(마지막 정상 데이터 남음) | 다른 출처 제때 시점에 새 데이터 |
| 캐시 하나 깨짐 | 그 출처 처음부터 읽음 | 다른 출처 캐시로 시작 |
| 캐시 쓰기 실패 | 다음 시작에 그 출처 처음부터(또는 이전 캐시) | 읽기·화면 그대로 |

## 6. 시험 설계

| 시험 | 확인 | 요구 |
|---|---|---|
| R1 | 상태 표 여섯 경우(가짜 손잡이) | NFR6.311 |
| R2 | 파일 중간·조각 중간 멈춤 → 다음 읽기가 그 자리부터(가짜 시계, 읽은 범위 기록) | NFR6.312 |
| R3 | 지우기·모드·삭제 뒤 늦은 이어 읽기 → 표·스냅샷·캐시 그대로, 이어 읽기 안 오류 → failed + 로그 한 줄, `unhandledRejection` 0회 | NFR6.313 |
| R4 | `this.current =`와 표 변경이 `applyResults`·생성자에만 있음(구조), `execute()`·`markFailed`가 이 함수를 씀, 연속 교체 중 응답 모양 | NFR6.314 |
| R5 | 쓰기 실패 주입 → 이전 파일 그대로, 읽기 ok, 로그 한 줄 | NFR6.315 |
| R6 | 남은 임시 파일·잘린 JSON·고아 → 시작 뒤 없음·처음부터 | NFR6.316·6.324 |
| R7 | 꺼진 동안 덧붙음·다시 씀·바꿔치기·지움 → 첫 읽기 뒤 원본과 같음 | NFR6.317 |
| R8 | 실패 영향 범위 다섯 줄 | NFR6.318 |
| R9 | 쓰기 중 지우기·쓰기 중 삭제 → 파일 없음 | NFR6.323 |
| R10 | 지금 `prepareDataDir`가 `read-cache/`·`large-files` 부분 파일을 남김(되돌리기) | 되돌리기 |
