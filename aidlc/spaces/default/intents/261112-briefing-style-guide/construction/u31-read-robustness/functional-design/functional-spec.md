# 기능 명세 — U31 u31-read-robustness

> 입력:
> - `inception/units-generation/unit-of-work.md`(U31), `unit-of-work-story-map.md`(US7.1~US7.4)
> - `inception/user-stories/stories.md` — 이 단위가 구현하는 스토리는 **US7.1·US7.2·US7.3·US7.4·US7.5**(AC7.1.1~AC7.5.4, 이 단계에서 바뀌거나 더해진 AC 포함)다
> - `inception/requirements-analysis/requirements.md`(FR7.1~FR7.5, NFR6), `inception/domain-design/components.md`(reread-manager, snapshot, record-reader, server-entry, AnomalyDetector), `inception/contract-design/contract-summary.md`(C57, C48 `stale`·`staleAsOf`)
> - `functional-design-questions.md`(Q1~Q10), `entities.md`, `rules.md`(BR311~BR318), `frontend-components.md`
> - 지금 코드 조사(이 단계에서 함, 2절)

## 1. 범위

- 출처 하나가 실패하거나 오래 걸려도 그 출처의 마지막 정상 데이터를 오래됨과 함께 남긴다(FR7.1).
- 오래 걸리는 출처는 진척이 있는 한 끝까지 읽고, 화면에 진행 막대를 보인다(FR7.2, 바뀜).
- 감사 파일은 4 MiB 조각으로 끝까지 읽고, 앞부분은 크기·수정 시각·inode·끝 16 KiB로 검증한다(FR7.3, 바뀜).
- 64 MiB를 넘는 파일 하나만 자동 읽기에서 빼고, 설정 화면에서 눌러 읽게 한다(FR7.4, 바뀜).
- 실제 데이터 모드에서 출처별 디스크 읽기 캐시를 두어, 앱을 다시 켜도 이어 읽고 켜자마자 마지막 정상 데이터를 보인다. 설정에서 지울 수 있다(새 요구).
- 특이점의 시간 기준을 오래된 출처는 마지막 정상 읽기 시각으로 바꾸고 오래됨을 표시한다(AC7.1.2).
- `unhandledRejection` 로그는 이름·코드·종류만 남긴다(FR7.5).
- 읽기 전용은 그대로다. 기록 폴더에 쓰지 않는다. 쓰는 곳은 앱 데이터 폴더(캐시, 큰 파일 허락)뿐이다.

## 2. 요구 변경 (요청자 답, Guard Policy off)

| 요구 | 처음 | 바뀐 것 | 출처 |
|---|---|---|---|
| FR7.2·AC7.2.1 | 실패한 출처도 커서를 남겨 다시 읽기를 거듭하며 진척 | 한 번의 다시 읽기에서 진척이 있는 한 끝까지 읽는다. 시간 초과는 "10초 진척 없음". 10초에 먼저 화면을 바꾸고 진행 막대를 보인다. 멈추면 그때까지의 커서를 남긴다 | Q1 X, Q5 A |
| FR7.3·AC7.3.1 | 한 번의 읽기에서 상한까지만, "상한에 걸림"(`over-cap`) 읽기 문제 | 4 MiB 조각으로 같은 읽기 안에서 끝까지 읽는다. 할당은 4 MiB 이하(AC7.3.1 앞 절 유지). `over-cap` 이유는 만들지 않는다(C57의 그 줄은 쓰지 않음) | Q2 X |
| FR7.4·AC7.3.4 | 크기 상한을 넘으면 그 파일만 건너뜀 | 상한은 64 MiB 하나(모든 기록 파일)다. 넘는 파일만 건너뛰고 `too-large`로 기록하며, 설정 화면에서 [이 파일 읽기]로 읽는다 | Q3 X, Q6 A |
| (새) | — | 실제 모드 디스크 읽기 캐시, 켜자마자 캐시 데이터를 오래됨으로 보이기, [읽기 캐시 지우기] | Q7 B, Q8 A, Q9 A |
| 범위 | U31 크기 M | L. 모두 U31에 둔다. 단위 목록·전달 순서 그대로 | Q10 A |
| 로그 | FR7.5는 거부 로그만 | `uncaughtException`, 관리자 오류 로그, 새 경로도 같은 규칙(BR318.2) | 검토 Minor, 같은 금지 규칙(project.md Forbidden)의 적용 |

인셉션 문서에도 이 변경을 적었다(검토 Major). 원문은 지우지 않고 "변경(2026-11-14, U31 기능 설계)" 표시로 바뀐 내용을 덧붙였다.

- `requirements.md`: FR7.2·FR7.3·FR7.4를 고치고, FR7.6(디스크 읽기 캐시)을 새로 넣었다.
- `stories.md`: AC7.2.1·AC7.3.1·AC7.3.4를 고치고, AC7.2.3(진행)·AC7.3.5(큰 파일 읽기)와 새 스토리 US7.5(AC7.5.1~AC7.5.4)를 넣었다.
- `unit-of-work-story-map.md`: US7.5 → U31 행을 더했다.
- `unit-of-work.md`: U31 크기를 L로 고쳤다.
- `contract-summary.md` C57: `over-cap`을 쓰지 않는다는 것과 아래 더하는 것을 적었다.

계약 C57에 더하는 것(모두 선택 필드·새 값·새 경로라 기존 응답은 그대로다):

- `Meta.staleSources?: { sourceId, lastGoodAt, cause: 'failed' | 'reading' | 'cached' }[]` — C57의 두 필드에 `cause`를 더함. 오래된 출처가 없으면 필드 없음
- `SourceStatus`에 `reading`을 더함
- `ReadStatus.progress?: { sourceId, phase, filesSeen, filesDone, bytesSeen, bytesDone }[]`
- `Source.largeFiles?: { relPath, size }[]`
- `POST /api/v1/sources/:sourceId/large-files` `{ relPath }` → 202 또는 400, `POST /api/v1/read-cache/clear` → 202 또는 409
- C57의 "오래된 출처는 `failedSources`에도 있다"는 cause failed일 때만 맞다. 읽는 중·캐시 출처는 `failedSources`에 없다(4.0절 표).

## 3. 지금 코드 (조사 결과)

| 사실 | 위치 |
|---|---|
| 출처 시간 제한 10초(전체 시간), 늦은 결과는 버림 | `src/server/record-reader/limit.ts:8, 93-104`, `index.ts:359-369` |
| 실패한 출처의 커서는 결과에서 빠지고 읽기 상태가 그것으로 바뀜 → 다음에 처음부터 | `record-reader/index.ts:375-378`, `reread/manager.ts:322` |
| 출처 하나가 실패하면 다음 스냅샷에서 그 워크스페이스가 빠짐. 모두 실패하면 이전 스냅샷 유지 | `reread/manager.ts:310-321, 334-345` |
| 스냅샷 교체는 한 곳 | `reread/manager.ts:321` |
| 스냅샷에 출처별 시각 없음(`readAt` 하나) | `snapshot/index.ts:34-45, 61-91, 237` |
| `meta.partial`은 라우트마다 `failedSources.length > 0`으로 만듦 | 예: `u1-walking-skeleton/routes.ts:21-26`(u2~u11 라우트 같음) |
| 감사 커서에 inode 없음, 앞부분 전체 해시, 새 부분을 상한 없이 한 번에 읽음 | `record-reader/cursor.ts:16-32, 116-180`, `safe-fs.ts:65-74` |
| 상태·인텐트·문서 목록·memory는 상한 없이 통째로 읽음 | `record-reader/state.ts:134-137`, `intents.ts:84-87`, `extras.ts:108-149, 246-261` |
| stat 뒤 상한 + 1 바이트 읽기의 선례 | `record-reader/extras.ts:169-179`(deferred-backlog 64 KiB) |
| `ReadIssueReason`에 `too-large` 있음, `over-cap` 없음 | `record-reader/types.ts:64-84` |
| `unhandledRejection`이 `String(reason)`을 남김 | `src/server/main.ts:275-277` |
| 특이점 기준 시각은 하나(샘플 고정 시각 또는 readAt), `stale: false` 고정 | `u11-briefing/anomalies/service.ts:292-293`, `detect.ts:111-116, 530` |
| 화면 상태는 10초(읽는 중 1초)마다 `GET /status`를 읽음 | `src/web/app-shell/shell-context.tsx:25-26, 212, 241` |
| 실패 알림은 출처 id와 이유 | `src/web/app-shell/ShellLayout.tsx:55-71` |
| 앱 데이터 폴더 0700, 설정 파일 0600 | `src/server/app-settings/data-dir.ts:9`, `sections.ts:15` |

## 4. 흐름

### 4.0 출처별 결과 전달과 상태 표 (BR311.8, BR312.7 — 검토 Major)

지금 `readSources`(`record-reader/index.ts:328-400`)는 모든 출처를 `Promise.all`로 기다린 뒤 결과 하나를 돌려준다. 바꾼 모양은 이렇다.

- `readSources`는 출처마다 **읽기 손잡이**를 바로 돌려준다. 손잡이에는 출처 id, 그 출처의 약속(끝나면 결과·커서·Git 캐시), 진행(ReadProgress), 중단 신호가 있다. 출처 사이의 공유 상태는 지금처럼 없다.
- 관리자는 손잡이를 받아 출처별로 끝날 때마다 결과를 받는다. 제때 시점(시작 + 10초)이 오면 아직 끝나지 않은 손잡이를 이어 읽기 객체로 옮긴다. 이어 읽기 객체는 출처 id, 세대, 중단 신호, 손잡이를 쥔다(BR312.7).
- 출처별 상태 저장 단위는 SourceResult 표(마지막 정상 결과), 출처별 커서·Git 캐시(ReaderState를 출처 몫으로 나눔), 이어 읽기 표다.

출처 상태 표(스냅샷 하나에서):

| 출처의 경우 | GET /sources status | failedSources | 스냅샷 데이터 | staleSources cause | meta.partial | 화면 |
|---|---|---|---|---|---|---|
| 이번 읽기에서 끝까지 읽음 | ok | 없음 | 새 데이터 | 없음 | (다른 출처에 따름) | 그대로 |
| 실패 + 마지막 정상 데이터 있음 | failed | 있음(이유) | 마지막 정상 데이터 | failed | true | 실패 알림 줄 + 시각 |
| 실패 + 데이터 없음 | failed | 있음(이유) | 없음 | 없음 | true | 실패 알림 줄(지금 그대로) |
| 읽는 중(이어 읽기) + 데이터 있음 | reading | 없음 | 마지막 정상 데이터 | reading | true | 읽는 중 알림 + 진행 + 시각 |
| 읽는 중(이어 읽기) + 데이터 없음 | reading | 없음 | 없음 | 없음 | true | 읽는 중 알림 + 진행 |
| 앱 시작, 캐시에서 옴(첫 읽기 전) | reading | 없음 | 캐시의 마지막 정상 데이터 | cached | true | 읽는 중 알림 + 시각 |

- partial은 이제 라우트가 아니라 스냅샷이 계산한다. partial = failedSources가 있거나 reading 출처가 있음이다. 읽는 중이라 데이터가 없는 출처도 partial true이므로, 화면이 불완전한 합계를 완전한 것처럼 보이지 않는다.
- 읽기 상태(ReadStatus.state)는 제때 구간에 reading, 그 뒤 idle(또는 BR311.7의 failed)이다. 이어 읽기는 progress로만 보인다.

### 4.1 다시 읽기 한 번 (BR311, BR312)

1. 요청이 들어온다(자동·버튼·출처 바꾸기·모드 바꾸기). 모드 바꾸기면 SourceResult 표와 이어 읽기를 모두 비운다(BR311.6).
2. 이어 읽는 출처를 뺀 나머지 출처를 함께 읽기 시작한다(BR312.4). 출처마다 마지막 진척에서 10초가 지나면 timeout이다(BR312.1).
3. **제때 시점**(시작 + 10초, 또는 모두 끝남): 끝난 출처는 ok면 SourceResult를 새 결과로 바꾸고, failed면 이전 결과를 둔다. 아직 읽는 출처는 이어 읽기로 넘긴다. SourceResult 표 전체로 스냅샷을 만들어 바꾼다(BR311.1, BR312.2). 읽기 상태는 idle이 되고, 자동 다시 읽기를 예약한다.
4. 실패한 출처의 커서는 이전 커서 ∪ 이번에 끝낸 파일 커서다(BR312.5).
5. 이어 읽는 출처가 끝나면 그 결과를 넣고 스냅샷을 다시 만든다(BR312.3). 진행 값은 읽는 동안 `GET /status`에 실린다(BR312.6).
6. 실제 모드면 끝난 출처마다 캐시 파일을 쓴다(BR315.2).

이어 읽기의 생애(BR312.7):

- **세대**: 관리자는 정수 세대 하나를 쥔다. [읽기 캐시 지우기]·모드 바꾸기에서 올리고 모든 이어 읽기를 중단한다. 출처 삭제는 그 출처의 이어 읽기만 중단하고 표식을 무효로 한다.
- **늦은 결과**: 끝난 이어 읽기는 세대가 같고 그 출처가 아직 설정에 있을 때만 SourceResult 표와 캐시에 들어간다. 그 밖에는 버린다.
- **오류**: 이어 읽기 약속의 맨 위에서 오류를 잡아 그 출처를 failed(read-error)로 끝내고 로그 한 줄(이름·코드·종류)만 남긴다. `unhandledRejection`으로 새지 않는다.
- **교체 한 곳**: 교체 함수는 동기 함수 하나다. 표 바꾸기, 스냅샷 만들기, `current` 바꾸기 사이에 `await`가 없다. 그래서 제때 시점 교체와 이어 읽기 교체가 서로 끼어들지 않는다.
- **캐시 쓰기 줄**: 출처마다 줄 하나로 차례로 쓴다. 쓰기는 교체 뒤에 한다.
- **같은 틱**: 제때 시점과 정지 시한(마지막 진척 + 10초)이 같은 틱이면 실패 판정을 먼저 하고 그 뒤 교체한다. 진척 시계는 `stop()` 뒤에 올라가지 않는다.
- **withStableSnapshot**: 이어 읽기가 끝나 snapshotId가 바뀌면 그 서비스는 지금처럼 다시 시도하고, 다섯 번 모두 바뀌면 지금의 409를 낸다(BR312.8).

```mermaid
sequenceDiagram
  participant M as reread-manager
  participant R as record-reader
  participant S as snapshot
  participant C as read-cache
  M->>R: 출처 A, B 읽기 시작 (진척 없음 10초 = timeout)
  R-->>M: A ok (3초)
  Note over M: 시작 + 10초 = 제때 시점
  M->>S: SourceResult 표로 스냅샷 (A 새 데이터, B 마지막 정상 데이터 · reading)
  M->>C: A 캐시 쓰기
  R-->>M: B ok (95초, 계속 진척)
  M->>S: 스냅샷 다시 (B 새 데이터, 오래됨 없음)
  M->>C: B 캐시 쓰기
```

<!-- Text fallback: 다시 읽기 관리자가 출처 A와 B를 함께 읽는다. A는 3초에 끝난다. 시작 10초에 A의 새 데이터와 B의 마지막 정상 데이터(읽는 중)로 스냅샷을 바꾸고 A 캐시를 쓴다. B가 95초에 끝나면 스냅샷을 다시 만들고 B 캐시를 쓴다. -->

### 4.2 앱 시작 (BR315.3, BR315.4)

1. 서버가 먼저 열린다(지금 순서). 화면은 지금의 첫 실행 상태다.
2. 실제 모드면 지금 설정의 출처마다 캐시 파일을 하나씩 읽고 해석·검증한다. 출처 사이에 이벤트 루프를 놓는다. 버전·해석·검증·sourceId·실제 경로가 맞지 않으면 버리고 로그 한 줄(BR315.4).
3. 맞는 캐시로 SourceResult 표(origin cache)와 커서를 채우고 첫 스냅샷을 만든다. 캐시가 있는 출처는 모두 오래됨(cause cached, status reading)이다.
4. 첫 읽기를 4.1대로 한다. 불러온 커서는 첫 읽기에서 한 번은 열어 끝 16 KiB를 맞춘다(열지 않는 재사용을 쓰지 않음, BR313.2). 앱이 꺼진 동안 바뀐 파일은 처음부터 또는 이어서 읽힌다.
5. 샘플 모드는 2~3을 건너뛴다(BR315.1).

캐시 파일(BR315.1·315.2·315.4):

- 형식은 JSON이다. Map은 [키, 값] 배열, Set은 배열, 시각은 ISO 글자로 바꿔 쓴다. 맨 위에 `version`이 있다.
- 불러올 때 모든 필드를 형식대로 검증한다. 커서 필드의 타입·범위를 보고, 마지막 정상 결과는 지금 읽기 결과와 같은 모양인지 검사한다. 하나라도 어긋나면 파일 전체를 버린다(invalid). 깨진 캐시가 화면에 나가지 않는다.
- 바뀐 것이 없으면 쓰지 않는다. 바뀜은 그 출처의 SourceResult가 바뀌었거나, 커서 하나라도 full·appended로 다시 만들어졌을 때다.
- 출처 하나의 캐시가 직렬화해 64 MiB를 넘으면 쓰지 않는다. 이전 파일도 지우고 로그 한 줄(cache-too-large, 바이트 수)을 남긴다. 그 출처는 다시 켤 때 처음부터 읽는다. 이렇게 큰 JSON의 해석·직렬화가 이벤트 루프를 오래 막는 일을 막는다.
- 쓰기는 앱 설정 저장과 같은 원자 쓰기(`app-settings/sections.ts`: 임시 파일 'wx' 0600, fsync, 이름 바꾸기, 폴더 fsync)다.

### 4.3 감사 파일 읽기 (BR313, BR314.1)

1. stat(`FileInfo`에 `ino`를 더함). 64 MiB를 넘고 유효한 허락이 없으면 그 파일만 빼고 `too-large` + LargeFile(BR314.1). 전에 읽었던 파일이면 그 파일의 커서와 데이터도 뺀다.
2. 커서가 있고 크기·수정 시각·inode가 같으면 열지 않는다. 캐시에서 불러온 커서는 첫 읽기에서 이 단계를 건너뛴다.
3. 열고 fstat. inode가 같고 size ≥ readOffset이면 끝 16 KiB(또는 readOffset이 그보다 작으면 [0, readOffset))를 읽어 tailDigest와 맞춘다. 맞으면 readOffset부터, 아니면 0부터 읽는다(BR313.2·313.3).
4. 4 MiB씩 읽고 조각마다 끝난 줄까지 해석한다(BR313.1).
   - 조각 경계에 걸친 줄은 다음 조각 앞에 이어 붙인다. 줄 하나는 4 MiB까지다. 넘으면 broken-line으로 기록하고 다음 줄바꿈까지 건너뛴다. 그래서 줄바꿈이 없는 파일에서도 멈추지 않고, 버퍼는 8 MiB를 넘지 않는다.
   - 조각 사이에 넘기는 상태는 읽은 위치, 파일 처음 여부(BOM), 줄 번호, 항목 수, 마지막 단계다.
   - 조각 하나가 진척 하나다(BR312.1). 조각마다 그 파일의 임시 커서를 `next`에 둔다(BR312.5).
5. 새 커서: readOffset = 마지막으로 끝난 줄 뒤, tailDigest = 그 앞 16 KiB의 해시, ino(bigint stat 값의 글자), size, mtimeMs. 끝나지 않은 마지막 줄은 지금처럼 다음 읽기로 남긴다.

### 4.4 상태·인텐트·문서 파일 (BR314.2)

stat → 상한을 넘으면 `too-large`로 건너뜀 → 아니면 min(stat 크기, 상한) + 1 바이트까지 읽기 → 읽은 바이트가 상한을 넘으면 `too-large`. 상한은 허락이 없으면 64 MiB, 허락이 있으면 min(허락 때 크기 × 2, 256 MiB)다. 256 MiB는 한 번에 해석해야 하는 파일의 절대 상한이다(문자열 한도·메모리, BR314.2).

### 4.5 큰 파일 읽기 허락 (BR314.3)

1. 설정 화면이 `Source.largeFiles`를 출처 줄 아래에 크기와 함께 보인다.
2. [이 파일 읽기] → `POST /api/v1/sources/:sourceId/large-files` `{ relPath }`.
3. 서버는 relPath가 지금 스냅샷의 그 출처 LargeFile 목록과 정확히 같은 글자인지 본다(정규화 없음, 없으면 400). 허락(sourceId, relPath, 그때 크기, 시각)을 앱 설정의 새 부분 `large-files`(schemaVersion 1, secret-guard 통과, 0600, 지금 원자 쓰기)에 저장하고 sources-change 다시 읽기를 요청한다(202).
4. 그 파일은 그 뒤 자동 읽기에 들어간다. 파일이 허락 때 크기의 2배를 넘게 커지면 허락이 풀려 다시 목록으로 돌아간다. 출처를 지우면 허락도 지운다(BR311.3). 앱을 옛 버전으로 되돌리면 옛 버전은 모르는 설정 부분을 무시한다.

### 4.6 읽기 캐시 지우기 (BR315.5)

[읽기 캐시 지우기] → `POST /api/v1/read-cache/clear` → 제때 구간의 읽기 중이면 409. 아니면 세대를 올려 이어 읽기를 모두 중단하고(늦은 결과는 버려져 캐시를 다시 만들지 않음), read-cache 아래 파일을 지우고, SourceResult 표·커서를 비운 뒤 full 다시 읽기(202). 큰 파일 허락은 남긴다.

### 4.7 특이점 (BR316)

인텐트별 기준 시각 = 출처가 오래됐으면 min(전체 기준 시각, lastGoodAt), 아니면 전체 기준 시각이다. 그 출처의 특이점은 stale true, staleAsOf = lastGoodAt이다. 스페이스 대상(결정 필요 행)은 그 스페이스의 출처를 본다. 특이점 id·정렬·상한은 그대로다.

### 4.8 마지막 수단 로그 (BR318)

`unhandledRejection` → `{ name, code, kind }`만 로그(BR318.1). `uncaughtException`(지금 `{ name, message }`)과 관리자 `logError`(지금 `{ name, message }`), 이 단위가 더하는 읽기·이어 읽기·캐시 경로의 오류 로그도 같은 함수로 `{ name, code, kind }`만 남긴다(BR318.2). JSON 해석 오류의 메시지처럼 기록 글자 조각이 담길 수 있는 메시지를 남기지 않기 위해서다. `uncaughtException` 뒤의 종료는 그대로다.

## 5. 출처 읽기 상태 기계

```mermaid
stateDiagram-v2
  [*] --> none: 출처 등록
  none --> reading: 다시 읽기
  reading --> ok: 끝까지 읽음
  reading --> failed: 10초 진척 없음 / 오류
  reading --> continuing: 제때 시점을 지남
  continuing --> ok: 끝까지 읽음
  continuing --> failed: 10초 진척 없음 / 오류
  ok --> reading: 다시 읽기
  failed --> reading: 다시 읽기
  cached --> reading: 앱 시작 뒤 첫 읽기
  [*] --> cached: 앱 시작(실제 모드, 맞는 캐시)
  ok --> [*]: 출처 삭제
  failed --> [*]: 출처 삭제
  continuing --> [*]: 출처 삭제 / 모드 바꾸기
```

<!-- Text fallback: 출처는 등록되면 none이다. 다시 읽기에서 reading이 되고, 끝까지 읽으면 ok, 10초 진척 없음이나 오류면 failed, 제때 시점을 지나면 continuing이다. continuing은 ok나 failed로 끝난다. 실제 모드에서 맞는 캐시로 시작하면 cached이고 첫 읽기에서 reading이 된다. 삭제하면 끝나고, continuing은 모드를 바꿔도 끝난다. 스냅샷의 오래됨: ok 아님이고 SourceResult가 있으면 stale(failed·reading·continuing·cached). -->

## 6. 엔티티 관계 (entities.md에서 끌어냄)

```mermaid
erDiagram
  SourceResult ||--|| SourceFreshness : "스냅샷에 실림"
  SourceResult ||--o| ReadCacheFile : "실제 모드 저장"
  ReadCacheFile ||--o{ AuditCursor : "커서 담음"
  LargeFile }o--o| LargeFileAllowance : "허락"
  ReadProgress }o--|| SourceResult : "같은 sourceId"
```

<!-- Text fallback: SourceResult 하나가 스냅샷의 SourceFreshness 하나가 된다. 실제 모드에서는 ReadCacheFile 하나에 저장되고, 캐시 파일은 여러 AuditCursor를 담는다. LargeFile은 LargeFileAllowance가 있으면 허락된 것이다. ReadProgress는 같은 출처의 SourceResult를 가리킨다. -->

## 7. 규칙 요약 (rules.md에서 끌어냄)

| 묶음 | 규칙 | 스토리 |
|---|---|---|
| 마지막 정상 데이터·오래됨·상태 표 | BR311.1~311.8 | US7.1 |
| 끝까지 읽기·진행·이어 읽기 생애 | BR312.1~312.8 | US7.2 |
| 감사 파일 조각·검증 | BR313.1~313.3 | US7.3 |
| 큰 파일 | BR314.1~314.3 | US7.3 |
| 디스크 캐시 | BR315.1~315.6 | US7.5(새 스토리) |
| 특이점 | BR316.1·316.2 | US7.1(AC7.1.2) |
| 화면 | BR317.1~317.3 | US7.1·US7.2 |
| 로그 | BR318.1·318.2 | US7.4 |

## 8. 화면 상태

| 상태 | 보이는 것 |
|---|---|
| 모두 새 데이터 | 지금과 같음(알림 없음) |
| 출처 실패 + 마지막 정상 데이터 있음 | 실패 알림의 그 줄: "{출처} — {이유} · 마지막 정상 데이터 {시각} 기준" |
| 출처 실패 + 데이터 없음 | 실패 알림의 그 줄(지금 그대로) |
| 읽는 중(제때 시점 뒤) 또는 캐시 데이터로 시작 | "읽는 중" 알림: 출처마다 진행 막대(%)와 "파일 n/m", 화면에 있는 데이터의 시각 |
| 특이점이 오래된 출처에서 나옴 | 그 줄에 "오래됨" 엷은 배지 + "{시각} 기준" |
| 큰 파일을 뺌 | 설정 화면의 그 출처 줄 아래 "읽지 않은 큰 파일" 목록, [이 파일 읽기] |
| 캐시 지움 | 성공 알림 한 줄, 화면은 첫 읽기처럼 비었다가 채워짐 |

## 9. 시험 범위 (뒤 단계로 넘김)

| 대상 | 시험 | 스토리 |
|---|---|---|
| 출처 하나 실패·모두 실패·처음부터 실패·삭제·회복·모드 바꾸기·같은 프로젝트 두 출처, 상태 표 여섯 경우 | 서버(가짜 파일 시스템, 지금 `tests/u2-ingestion/server/reread.test.ts` 세계) | AC7.1.1·7.1.3~7.1.5 |
| 멈춘 출처 timeout(가짜 시계), 느리지만 진척하는 출처 ok, 같은 틱 순서, 제때 시점 교체, 이어 읽기 뒤 교체, 이어 읽기 중 다시 읽기, 부분 커서(파일·조각), 세대(지우기·모드·삭제 뒤 늦은 결과 버림), 이어 읽기 안 오류 | 서버(시계와 파일 작업을 조절하는 가짜) | AC7.2.1·7.2.2 |
| 진행 값(단조 증가, 범위, 끝나면 사라짐) | 서버 | AC7.2.3 |
| 4 MiB 조각(할당 최댓값 ≤ 8 MiB), 줄 4 MiB 상한, 끝 16 KiB 검증(읽은 바이트), inode·줄어듦·다시 쓰기, 크기·시각 같고 inode 다름 | 서버(cursor 시험 넓힘) | AC7.3.1~7.3.3 |
| 64 MiB + 1 지어낸 파일(가짜 stat), stat 뒤 커짐, 전에 읽은 파일이 커짐, 허락 경로 400(정규화된 같은 경로 포함)·허락 뒤 읽힘·2배 넘게 커짐·256 MiB 절대 상한 | 서버 | AC7.3.4·7.3.5 |
| 캐시: 권한·원자 쓰기·버림 이유 셋·필드 하나 깨짐·64 MiB 넘음·바뀐 것 없음·꺼진 동안 바뀐 파일·지우기(이어 읽기 중 포함)·샘플 모드 없음·로그에 글자 없음·시작 순서 | 서버(임시 앱 데이터 폴더) | AC7.5.1~7.5.4 |
| 특이점 기준 시각·stale | 서버(U32 판정 시험 세계 넓힘) | AC7.1.2 |
| meta.staleSources: 오래된 출처를 만든 뒤 meta가 있는 모든 GET 경로를 도는 계약 시험, 없을 때 필드 없음 | 서버 | AC7.1.1 |
| 알림 두 종류, 진행 막대, 특이점 배지, 설정의 큰 파일 목록·두 단추 | 화면 | AC7.1.1·7.1.2·7.2.3·7.3.5·7.5.3 |
| 거부 로그: Error·문자열·일반 객체, uncaughtException·관리자 로그·캐시 해석 오류 | 서버 | AC7.4.1·7.4.2 |
| 첫 읽기 10초·다시 읽기 1초(지금 perf 시험) | 기존 시험 그대로 녹색 | NFR1 |
| 진행 알림·설정 화면 axe 0건(라이트·다크) | e2e(샘플 모드라 진행은 가짜 응답 `page.route`) | 공통 기준 |

## Assumptions & Open Questions

- [assumption] 감사 파일 조각 크기 4 MiB와 검증 길이 16 KiB(N)는 이 단계가 정한다. 요구의 "N은 FD"에 따른 값이다. 4 MiB는 Q2 선택지의 값이고, 실제 가장 큰 감사 파일(1.4 MB)을 한 조각에 읽는다. 16 KiB는 감사 항목 수십 개(항목마다 시각이 있음)를 덮어, 다시 쓴 파일이 같은 끝 16 KiB를 가질 일이 사실상 없다.
- [assumption] 큰 파일 기준 64 MiB는 Q6 A의 값이고 감사 파일에도 같다.
- [assumption] "진척"은 그 출처의 파일 작업 하나가 끝나는 일이다. 아주 느리지만 계속 진척하는 출처는 끝없이 이어 읽힐 수 있다. 요청자의 "오래 걸리더라도 다 읽기"를 따라 전체 시간 상한은 두지 않는다. 멈춘 읽기는 10초 진척 없음으로 잡힌다.
- [assumption] 이어 읽기 중에도 다른 출처의 자동 다시 읽기는 5분마다 돈다(BR312.4). 그래서 큰 출처 하나가 다른 출처의 새 데이터를 막지 않는다.
- [assumption] 캐시에는 해석한 감사 항목과 그로부터 만든 결과가 함께 들어가, 그 출처 원본보다 클 수 있다(검토 Major). 그래서 출처 하나의 캐시를 64 MiB로 묶는다(BR315.2). 넘는 출처는 다시 켤 때 처음부터 읽고 진행 막대가 보인다. 실제 크기 비(원본 대 캐시)는 NFR 단계가 이 저장소 기록으로 잰다. 캐시 폴더 크기는 설정 화면에 숫자로 보이지 않는다(필요하면 뒤 단위).
- [assumption] 캐시가 담는 읽은 결과에는 사람 이름·결정이 있다. 같은 기기·같은 사용자의 앱 데이터 폴더(0700/0600)에 두는 것은 Q7 B의 선택이다. 저장소에는 들어가지 않는다(project.md Forbidden과 어긋나지 않음). 바깥 모델에는 보내지 않는다. NFR 단계가 보안 요구로 굳힌다.
- [assumption] 이어 읽기가 끝나 스냅샷이 바뀌면 snapshotId가 새로 생긴다. `withStableSnapshot`을 쓰는 서비스는 지금처럼 다시 시도한다.
- [assumption] Git 호스팅 출처(원격 클론)의 동기화 규칙은 바꾸지 않는다. 동기화 뒤 읽기에 이 규칙들이 그대로 적용된다.
- [assumption] 감사 파일이 64 MiB를 넘게 되면 그 파일의 이전 데이터도 뺀다(BR314.1). 출처 전체의 신선도는 fresh로 두고, 그 파일은 `too-large` 읽기 문제와 설정의 큰 파일 목록으로 알린다. 파일 하나만 오래된 데이터로 남기면 출처 단위의 오래됨 표시로는 알릴 수 없기 때문이다.

> 이 판은 자문 검토(NOT-READY, Major 4·Minor 7) 뒤에 고친 판이다(Guard Policy off). 고친 곳은 다음과 같다. 4.0절(출처별 전달·상태 표·partial), 4.1절(이어 읽기 생애·세대·교체 한 곳·같은 틱), 4.2절(시작 순서·캐시 형식·검증·64 MiB·바뀜 판정·원자 쓰기), 4.3절(줄 상한·조각 상태·inode), 4.4·4.5절(허락의 크기 묶음·256 MiB·설정 부분), 4.8절(로그 규칙 넓힘), 2절(인셉션 문서 변경), 9절(시험).
