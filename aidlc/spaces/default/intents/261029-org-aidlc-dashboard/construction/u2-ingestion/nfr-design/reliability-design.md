# 신뢰성 설계 — U2 수집 완성

> 입력: `construction/u2-ingestion/nfr-requirements/reliability-requirements.md`(NFR6.9~NFR6.15, NFR6.21, NFR8.2, NFR10.4, NFR11.2), `construction/u2-ingestion/functional-design/rules.md`(BR6.4, BR9, BR10, BR11, BR12), `logical-components.md`, U1 `nfr-design/reliability-design.md`.

## U1에서 이어받는 것

| 요구 | U2에서 |
|---|---|
| NFR6.1 출처 실패 격리 | 출처마다 `Promise.allSettled`로 읽고, 실패는 `failedSources`와 `meta.partial`로 보인다. Git 동기화 실패도 그 출처에만 남는다(직전 복제본이 있으면 그것으로 읽음, BR12.2) |
| NFR6.8 출처당 10초 | `withTimeout` 10초가 감사 기록·BR15 읽기·Git 이력 읽기(그 안의 5초)를 함께 감싼다. 네트워크 동기화는 이 10초 밖이다(한도 NFR6.9) |
| NFR8.1 UTC 보관 | 그대로. 감사 기록 Timestamp도 같은 규칙(NFR8.2) |
| NFR10.1 명령 하나 | `npm start` 그대로. 앱 데이터 폴더는 처음 켤 때 앱이 만든다 |
| NFR10.3 데모 기록 없음 | 그대로. 데모 감사 기록 생성 결과가 없으면 감사 기록 없이 U1처럼 뜬다(인텐트 목록은 보임) |
| NFR11.1 해석 한 곳 | 그대로 `src/server/record-reader/`(NFR11.2) |

## U2 요구별 설계

| 요구 | 설계 |
|---|---|
| NFR6.9 동기화 한도 | 자체 HTTP 클라이언트의 **무응답 타이머 30초**: 요청을 보낼 때 시작하고, 응답 헤더를 받으면 다시 걸고, 본문 바이트가 올 때마다 다시 건다. 울리면 `abort()` → `timeout`. 출처 하나의 **전체 타이머 5분**은 동기화 시작에 건다. 두 타이머와 모드 변경 중단 신호는 `AbortSignal.any([...])`로 하나로 합쳐 `fetch`에 넘긴다. 시험은 가짜 시계(`vi.useFakeTimers`)와 (a) 헤더를 안 보내는 서버, (b) 본문 중간에 멈추는 서버 |
| NFR6.21 끊긴 동기화가 복제본을 망가뜨리지 않음 | **새 clone**: `repos/.tmp-<sourceId>-<무작위>/`에 받고, 끝나면 `.atlas-sync-ok`를 쓴 뒤 `rename`으로 `repos/<sourceId>/`에 넣는다. **fetch**: 기존 복제본에 표식이 있을 때만 시작한다. isomorphic-git에 넘기는 쓰기 fs가 **첫 쓰기 호출 직전에** 표식을 지운다(`onFirstWrite` 한 번). 그래서 네트워크 단계에서 끝나는 실패(오프라인, 시간 초과, 401·403, 크기 초과, 중단)에서는 쓰기가 없어 표식이 남고, 직전 복제본으로 읽고 "최신이 아님"을 보인다. 받은 pack 저장 → 참조 갱신 → `checkout`(원격 기본 브랜치, `force`)이 끝나면 표식을 다시 쓴다. 이 로컬 처리에는 따로 2분 타이머를 건다. **표식 없는 복제본**은 직전 복제본으로 쓰지 않고(`failed`), 다음 동기화에서 지운 뒤 새 clone으로 받는다. **중단이 쓰기에도 닿게**: 복제본용 쓰기 fs도 매 호출 시작에 동기화 신호(무응답·전체·로컬 2분·모드 변경 중단을 `AbortSignal.any`로 합친 것)를 확인해 `GitSyncAborted`를 던진다. 그래서 한도를 넘기거나 중단되면 isomorphic-git 호출이 다음 파일 접근에서 끝나고 뒤에서 계속 쓰지 않는다(표식은 쓰지 않음). **같은 출처는 한 줄로**: 출처마다 동기화 잠금(Promise 하나)을 두어, 이전 호출의 Promise가 완전히 끝난 뒤에만 다음 동기화·복제본 삭제가 그 폴더를 건드린다. **임시 폴더 정리**: clone이 실패하거나 중단되면 그 `.tmp-*` 폴더를 호출이 끝난 즉시 지운다. 시작할 때도 남은 `repos/.tmp-*`를 지운다 |
| NFR6.10 시작은 네트워크 없이 | 시작 읽기 = trigger `startup`, Git 동기화 단계를 건너뛴다(표식 있는 복제본만 읽고, 없으면 `not-read-yet`). `listen` 성공 뒤 `post-startup` 다시 읽기를 예약한다. 시험: 응답 없는 가짜 서버 출처가 있어도 `/health`까지 3초 |
| NFR6.11 깨진 항목만 뺌 | 감사 기록은 항목 단위로 해석하고 항목마다 `try`. 깨진 항목은 `ReadIssue(broken-line)`로 세고 다음 항목 헤더부터 이어간다. 마지막 항목이 줄바꿈 없이 끝나면(쓰는 중) 그 항목은 이번에 해석하지 않고 `readOffset`을 그 항목 시작으로 둔다(다음 읽기에서 다시, BR9.7) |
| NFR6.12 늘어나는 파일 | 같은 핸들의 `fstat` 크기 S까지만 읽고 커서 `size = S`(BR10.1). 그 뒤 늘어난 부분은 다음 읽기에서 이어 읽기로 들어온다. 시험: 읽는 도중 대역 fs가 파일 끝에 항목을 덧붙임 |
| NFR6.13 한 번에 하나, 이전 스냅샷 유지 | `RereadManager`가 상태 하나(`idle`·`reading`, 계약 C1의 값)와 내부 플래그 `stopping`(밖에는 `reading`으로 보임), 예약 플래그 둘(`pendingSources`, `pendingMode`)을 든다. 읽기는 새 커서 사본과 새 스냅샷을 만들어 **끝에서 한 번** 바꿔 끼운다(`snapshot = next; cursors = nextCursors`). 예외로 끝나면 바꿔 끼우지 않는다. 읽기 시작 때 모드를 적어 두고, 끝날 때 `pendingMode`가 있으면 결과를 버린다(stale discard) |
| NFR6.14 모두 실패 = 실패 | 끝날 때 활성 출처가 1개 이상이고 모두 `failed`면 실패: 같은 모드면 이전 스냅샷·커서 유지, 다른 모드면 그 모드의 빈 스냅샷(`failedSources` 포함)으로 바꿔 끼운다(BR10.5). `lastFailureAt` 기록, `state = failed` |
| NFR6.15 깨진 구역 파일 | 구역 파일을 `JSON.parse` + 스키마 검사. 실패하면 파일을 `<이름>.broken-<시각>.json`으로 **이름만 바꾸고**(지우지 않음) 그 구역을 기본값으로, warn 한 줄. 다른 구역은 영향 없음. 모르는 필드는 읽은 그대로 두었다가 저장 때 다시 쓴다(BR6.5) |
| NFR8.2 Timestamp | `Timestamp`는 `Z` 또는 `±HH:MM`가 있는 ISO 8601만 받는다(정규식 + `Date.parse`). 없으면 그 항목을 `ReadIssue(broken-line)`. 보관은 `toISOString()`(UTC). "마지막 읽기"는 화면에서 `Intl.DateTimeFormat`(이 컴퓨터 시간대) HH:MM |
| NFR10.4 설정 없이도 뜸 | 구역 파일이 없으면 기본값(`dataMode: demo`). 실제 모드로 바꿨는데 출처가 0개면 화면이 처음 켤 때 안내(출처 추가)를 보인다 |
| NFR11.2 해석 경계 | 감사 기록·규칙·문서 색인·설치 기록 해석은 `src/server/record-reader/` 안에만. U1 ESLint `no-restricted-imports` 규칙에 새 내부 파일들이 자동으로 들어간다(입구 `index.ts`만 허용) |

## 다시 읽기 상태

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> reading: 계기(startup, post-startup, button, auto, sources-change, mode-change)
  reading --> reading: 출처 변경 요청 → pendingSources
  reading --> stopping: 모드 변경 요청 → pendingMode, 멈춤 신호
  stopping --> reading: 진행 중 읽기 끝남, 결과 버림, 새 모드로 시작
  reading --> idle: 끝남 → 바꿔 끼우기(또는 유지), pendingSources면 한 번 더
  reading --> failed: 실패(BR11.3)
  failed --> reading: 다음 계기
```

<!-- Text fallback: 다시 읽기는 idle(또는 failed)에서 계기를 받으면 reading이 된다. reading 중 출처 변경은 끝난 뒤 한 번 더 읽도록 예약만 하고, 모드 변경은 stopping으로 가서 멈춤 신호를 보내며 진행 중 결과를 버린 뒤 새 모드로 바로 다시 reading이 된다. 정상으로 끝나면 스냅샷을 바꿔 끼우고 idle로, 실패면 BR10.5대로 유지 또는 빈 스냅샷으로 하고 failed로 간다. 예약이 있으면 한 번 더 읽는다. stopping은 내부 상태라 /status에는 reading으로 보인다. 버튼 요청은 reading 중이면 409, 자동 주기는 건너뛴다. -->

버튼 요청은 `reading`(내부 `stopping` 포함)이면 409 `READ_IN_PROGRESS`, 자동 주기는 건너뛴다. 다음 자동 읽기는 끝난 시각 + 주기(BR11.1). 계약 C1의 `state` 값은 `idle`·`reading`·`failed` 셋뿐이고 `stopping`은 밖에 드러내지 않는다.

## 진행 중 출처 제거 (BR8.4, NFR5.3)

1. 읽는 출처 목록은 읽기 시작 때 고정한다(`run.sources`).
2. `DELETE /sources/{id}`: 등록 정보는 곧바로 `sources.json`에서 지운다(구역 쓰기 큐). 읽기가 진행 중이 아니면 그 출처의 동기화 잠금을 기다린 뒤 복제본을 지운다.
3. 읽기가 진행 중이면 `RereadManager.removedDuringRun`에 `sourceId`를 넣고 `pendingSources`를 켠다. 그 출처의 Git 동기화가 진행 중이면 중단 신호를 보낸다(복제본을 지울 것이므로 끝까지 받을 필요가 없음).
4. 읽기가 끝나면 바꿔 끼우기 **전에** 결과에서 `removedDuringRun`의 레코드·커서를 뺀다.
5. 바꿔 끼운 뒤, 그 출처의 동기화 잠금이 풀리기를 기다렸다가(진행 중이던 `rename`까지 끝남) `repos/<sourceId>/`와 남은 `repos/.tmp-<sourceId>-*`를 지운다(경로 확인은 보안 설계 NFR5.3).
6. 그다음 `pendingSources`로 다시 읽기(trigger=sources-change).

시험: (a) Git 동기화 도중 제거 → 끝난 뒤 `repos/`에 그 출처 폴더가 없고 새 스냅샷에 그 출처 레코드가 없음, (b) 읽기 중 로컬 출처 제거 → 로컬 폴더 그대로, 레코드 빠짐.

## 되돌리기

앱 데이터 폴더는 저장소 밖이라 코드를 직전 태그로 되돌려도 설정이 남는다. 이전 버전은 모르는 필드를 무시하고(U1에는 구역 파일이 없으므로 데모 모드로 뜸), 복제본 폴더는 지워도 다음 동기화가 새로 받는다.

## Assumptions & Open Questions

None.
