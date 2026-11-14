# 업무 규칙 — U31 u31-read-robustness

> 입력: `functional-design-questions.md`(Q1~Q3 X — 크기·시간과 상관없이 결국 다 읽기, Q4 A, Q5 A, Q6 A, Q7 B, Q8 A, Q9 A, Q10 A), `inception/user-stories/stories.md`(US7.1~US7.5, 이 단계에서 바뀐 AC 포함), `inception/requirements-analysis/requirements.md`(FR7.1~FR7.6), `entities.md`, `functional-spec.md`.
>
> 요청자의 답으로 바뀐 요구는 functional-spec.md 2절에 있고, 인셉션 문서에도 변경 표시를 남겼다. 아래 규칙은 바뀐 요구를 따른다. 이 판은 자문 검토(NOT-READY, Major 4·Minor 7) 뒤에 고친 판이다.

```yaml
rules:
  # BR311 — 마지막 정상 데이터와 오래됨 (FR7.1, AC7.1.1~AC7.1.5)
  - id: BR311.1
    statement: 출처 하나가 이번 읽기에서 실패하거나 아직 읽는 중이면, 그 출처의 마지막 정상 데이터를 스냅샷에 남기고 오래됨으로 표시한다.
    category: policy
    applies_to: 다시 읽기 관리자의 SourceResult 표, 스냅샷 만들기
    trigger: 스냅샷을 만들 때마다
    logic: 스냅샷은 언제나 SourceResult 표 전체로 만든다. 이번 읽기에서 끝까지 읽은 출처는 새 결과로 바꾸고 stale false다. 실패(failed)·읽는 중(reading)·캐시에서 온 것(cached)은 이전 결과 그대로 stale true, lastGoodAt은 그 결과를 끝까지 읽은 시각이다.
    violation: 서버 시험(출처 둘 중 하나를 시간 초과시킨 다시 읽기 뒤 그 출처의 프로젝트가 남고 SourceFreshness stale true)
    source: FR7.1, AC7.1.1
  - id: BR311.2
    statement: 한 번도 끝까지 읽은 적 없는 출처는 스냅샷에 없다. 실패면 지금처럼 failedSources·읽기 문제로, 읽는 중이면 status reading과 진행으로만 보인다.
    category: constraint
    applies_to: SourceResult 표에 행이 없는 출처
    trigger: 스냅샷을 만들 때
    logic: 행이 없으면 싣지 않는다. 그 출처의 SourceFreshness도 없다. meta.partial은 BR311.8대로 true다.
    violation: 서버 시험(첫 읽기부터 실패한 출처 → 스냅샷에 없음·failedSources에 있음, 첫 읽기가 이어 읽기로 넘어간 출처 → 스냅샷에 없음·status reading·partial true)
    source: FR7.1, AC7.1.3
  - id: BR311.3
    statement: 설정에서 지운 출처는 남기지 않는다. 그 출처의 결과·커서·이어 읽기·캐시 파일·큰 파일 허락을 모두 지운다.
    category: policy
    applies_to: 출처 삭제(DELETE /sources/:sourceId)와 다시 읽기의 출처 목록
    trigger: 출처를 지운 뒤의 다음 스냅샷
    logic: 지운 출처의 SourceResult 행, 커서, 이어 읽기(BR312.7대로 중단), ReadCacheFile, LargeFileAllowance를 지운다. 지우는 동안 진행 중이던 그 출처의 읽기 결과는 버린다.
    violation: 서버 시험(지운 출처의 프로젝트가 다음 스냅샷에 없고 캐시 파일이 없음, 지운 뒤 늦게 끝난 이어 읽기 결과가 버려짐)
    source: FR7.1, AC7.1.4
  - id: BR311.4
    statement: 오래됐던 출처를 다음 읽기에서 끝까지 읽으면 오래됨이 사라지고 새 데이터로 바뀐다.
    category: policy
    applies_to: SourceResult 표
    trigger: 그 출처의 읽기가 끝났을 때
    logic: 새 결과로 행을 바꾸고 stale false로 다음 스냅샷을 만든다.
    violation: 서버 시험(실패 → 성공 뒤 staleSources에 없음, 새 데이터)
    source: FR7.1, AC7.1.5
  - id: BR311.5
    statement: 같은 프로젝트를 가리키는 출처가 둘이고 하나만 이번 읽기에 성공했으면, 성공한 출처의 데이터를 쓴다.
    category: constraint
    applies_to: 실제 모드의 역할 정하기(assignRoles)
    trigger: 스냅샷을 만들 때
    logic: 새로 읽은 결과가 오래된 결과보다 앞선다. 둘 다 새로 읽었거나 둘 다 오래됐으면 지금 역할 규칙 그대로다.
    violation: 서버 시험(주 출처 실패 + 대기 출처 성공 → 대기 출처의 데이터, 오래됨 표시 없음)
    source: FR7.1
  - id: BR311.6
    statement: 데이터 모드가 바뀌면 SourceResult 표와 이어 읽기를 모두 비운다. 다른 모드의 데이터를 오래됨으로 남기지 않는다.
    category: constraint
    applies_to: 모드 바꾸기 다시 읽기(mode-change)
    trigger: 모드가 바뀐 다시 읽기를 시작할 때
    logic: BR312.7대로 이어 읽기를 모두 중단하고 표를 비운 뒤 새 모드로 읽는다. 모든 출처가 실패하면 지금처럼 그 모드의 빈 스냅샷이다.
    violation: 서버 시험(모드 바꾼 뒤 이전 모드 데이터 없음, 이전 모드 이어 읽기 결과 버려짐)
    source: FR7.1
  - id: BR311.7
    statement: 제때 시점에 이어 읽는 출처가 없고 모든 출처가 실패했으면, 같은 규칙으로 스냅샷을 만든다. 같은 모드면 모든 출처가 오래됨(failed)인 스냅샷이 되고 읽기 상태는 failed다.
    category: policy
    applies_to: 다시 읽기 관리자(지금의 allFailed 경로)
    trigger: 제때 시점에 끝난 출처가 모두 failed이고 이어 읽는 출처가 없을 때
    logic: 이전 스냅샷을 그대로 두는 대신 SourceResult 표로 다시 만든다. 이어 읽는 출처가 하나라도 있으면 이 경로가 아니다(읽기 상태 idle, BR312.2).
    violation: 서버 시험(두 출처 모두 실패 → 두 출처 데이터가 남고 둘 다 staleSources cause failed, 읽기 상태 failed)
    source: FR7.1
  - id: BR311.8
    statement: 출처 상태·failedSources·partial·staleSources는 한 표로 정한다(functional-spec.md 4.0절). partial은 스냅샷이 하나라도 이번 읽기의 완전한 데이터가 아닌 출처를 가질 때 true다.
    category: calculation
    applies_to: 스냅샷(partial을 라우트가 아니라 스냅샷이 계산), GET /sources의 status
    trigger: 스냅샷을 만들 때
    logic: failedSources에는 이번 읽기에서 failed로 끝난 출처만 있다(읽는 중·캐시 출처는 없음). SourceStatus에 reading을 더한다(읽는 중·이어 읽기·캐시로 시작해 첫 읽기 전). partial = failedSources가 있거나 reading 출처가 있음. 오래됨 cause는 failed·reading·cached다.
    violation: 서버 시험(표의 여섯 경우 각각의 status·failedSources·partial·staleSources)
    source: FR7.1, AC7.1.1, AC7.1.3

  # BR312 — 오래 걸리는 출처를 끝까지 읽기와 진행 (FR7.2 바뀜, Q5 A, AC7.2.1~AC7.2.3)
  - id: BR312.1
    statement: 출처 읽기의 시간 초과는 "10초 동안 아무 진척이 없음"이다. 진척이 있는 한 끝까지 읽는다.
    category: policy
    applies_to: record-reader의 출처별 읽기 제한(지금 SOURCE_TIMEOUT_MS 10초, 전체 시간)
    trigger: 출처 읽기 중
    logic: 진척은 그 출처의 파일 작업(목록 읽기, stat, 읽기 조각) 하나가 limitFs 안에서 끝나는 일이다(작업을 놓는 시점). 진척 시계는 출처마다 하나다. 마지막 진척에서 10초가 지나면 그 출처를 failed(timeout)로 끝내고 limitFs를 멈춘다. 멈춘 뒤 늦게 끝난 작업(동시 2개까지)은 진척 시계를 다시 올리지 않고 결과도 버린다. Git 기록은 지금처럼 자기 5초 예산이다.
    violation: 서버 시험(가짜 시계: 멈춘 출처는 마지막 진척 + 10초에 timeout, 느리지만 계속 진척하는 출처는 10초를 넘어도 ok, 멈춘 뒤 늦은 작업은 무시)
    source: FR7.2, AC7.2.1, Q5 A
  - id: BR312.2
    statement: 다시 읽기를 시작하고 10초가 되면(또는 모든 출처가 그 전에 끝나면) 그때까지 끝난 출처로 스냅샷을 바꾼다.
    category: policy
    applies_to: 다시 읽기 관리자의 제때 시점(on-time point)
    trigger: 시작 + 10초, 또는 모든 출처 끝남 중 먼저 오는 때
    logic: 제때 시점 처리는 한 번의 동기 단계다. 먼저 끝나지 않은 모든 출처에 진척 시계의 질의 isStalled(지금)(시작을 첫 진척으로 셈)을 물어 참이면 failed(timeout)로 끝내고, 그 뒤 남은 출처를 처리한다(타이머 생성 순서에 기대지 않음). 아직 읽는 출처는 이어 읽기로 넘기고, BR311.1대로 마지막 정상 데이터(없으면 빠짐)와 cause reading이다. 이 시점에 다시 읽기 한 번이 끝난 것으로 본다(읽기 상태 idle 또는 BR311.7의 failed, 자동 다시 읽기 예약).
    violation: 서버 시험(큰 출처 하나 + 작은 출처 하나 → 10초에 작은 출처가 새 데이터로 스냅샷에 있음, 시작부터 멈춘 출처는 제때 시점에 failed)
    source: AC7.2.2, Q5 A
  - id: BR312.3
    statement: 이어 읽는 출처가 끝나면 그 결과를 SourceResult 표에 넣고 스냅샷을 한 번 더 바꾼다.
    category: policy
    applies_to: 이어 읽기
    trigger: 이어 읽던 출처가 ok 또는 failed로 끝났을 때
    logic: 그 이어 읽기의 세대가 지금 세대와 같을 때만 반영한다(BR312.7). ok면 새 결과로 바꾸고 stale false. failed면 이전 결과를 남기고 cause failed. 스냅샷 교체는 BR312.7의 교체 함수 하나에서 한다.
    violation: 서버 시험(이어 읽기가 끝나면 그 출처가 새 데이터, 새 snapshotId)
    source: AC7.2.1, Q5 A
  - id: BR312.4
    statement: 다음 다시 읽기(자동·버튼)는 이어 읽는 출처를 건너뛰고 나머지만 읽는다.
    category: constraint
    applies_to: 다시 읽기 요청
    trigger: 이어 읽기가 있는 동안의 다시 읽기
    logic: 이어 읽는 출처는 그대로 계속 읽는다. [다시 읽기] 버튼은 제때 구간(10초) 동안만 busy이고, 그 뒤에는 나머지 출처를 다시 읽는다. 출처 목록 바꾸기는 지금처럼 다음 다시 읽기에 반영하고, 지운 출처의 이어 읽기는 멈춘다. 모드 바꾸기는 이어 읽기를 모두 멈춘다.
    violation: 서버 시험(이어 읽기 중 자동 다시 읽기 → 다른 출처만 읽힘, 큰 출처 이어 읽기 그대로)
    source: AC7.2.2, Q5 A
  - id: BR312.5
    statement: 멈춰서 실패한 출처는 그때까지 진척한 커서를 남긴다. 끝낸 파일은 다시 읽지 않고, 읽다 만 감사 파일은 마지막으로 끝낸 조각의 끝난 줄 뒤부터 읽는다.
    category: policy
    applies_to: 출처 실패 때의 읽기 상태(ReaderState)
    trigger: 출처가 timeout 또는 오류로 끝났을 때
    logic: 감사 파일은 조각 하나를 해석할 때마다 그 파일의 임시 커서(readOffset = 끝난 줄 뒤)를 next에 둔다. 실패 시점에 next를 복사해 고정한다. 그 출처의 커서 = 이전 커서 ∪ 고정한 next(next가 앞섬). 늦게 끝난 작업의 결과는 버린다. Git 기록 캐시도 이전 것을 남긴다.
    violation: 서버 시험(파일 셋 가운데 둘을 읽고 멈춘 출처 → 다음 읽기에서 그 둘은 열지 않음, 큰 감사 파일 중간에서 멈춤 → 다음 읽기가 그 조각 경계부터)
    source: FR7.2, AC7.2.1
  - id: BR312.6
    statement: 읽는 출처마다 진행(찾은 파일 수, 끝낸 파일 수, 찾은 바이트, 끝낸 바이트)을 읽기 상태에 싣는다.
    category: calculation
    applies_to: GET /status의 ReadStatus(더하는 필드 progress)
    trigger: 읽는 출처가 있을 때
    logic: bytesSeen은 찾은 기록 파일의 stat 크기 합, bytesDone은 끝낸 파일 크기 + 읽는 중인 파일의 읽은 바이트다. bytesDone은 bytesSeen을 넘지 않게 자른다. 찾은 값은 목록을 더 읽으면 늘 수 있다. 읽는 출처가 없으면 필드를 싣지 않는다.
    violation: 서버 시험(진행 값의 단조 증가, filesDone ≤ filesSeen, bytesDone ≤ bytesSeen, 끝나면 사라짐)
    source: AC7.2.3, Q5 A
  - id: BR312.7
    statement: 이어 읽기는 관리자가 쥐는 객체(출처 id, 세대, 중단 신호, 약속)다. 지우기·모드 바꾸기·출처 삭제는 해당 이어 읽기를 중단하고 세대를 올린다. 스냅샷 교체와 캐시 쓰기는 정해진 한 곳에서만 한다.
    category: constraint
    applies_to: 다시 읽기 관리자
    trigger: 이어 읽기를 만들 때, 중단할 때, 끝날 때
    logic: 전체 세대는 관리자 하나의 정수다. 캐시 지우기·모드 바꾸기에서 올리고 모든 이어 읽기를 중단한다. 출처마다 표식(토큰)도 있다. 출처 삭제는 그 출처의 이어 읽기만 중단하고 그 출처의 표식을 새로 발급한다(전체 세대는 그대로라 다른 출처는 영향 없음, 같은 sourceId를 다시 더해도 표식이 다름). 끝난 이어 읽기와 캐시 쓰기는 전체 세대와 그 출처의 표식이 모두 맞을 때만 반영한다. 이어 읽기 약속의 맨 위에서 오류를 잡아 그 출처를 failed(read-error)로 끝내고 로그 한 줄(BR318.2)만 남긴다(unhandledRejection으로 새지 않음). 교체 함수는 동기 함수 하나다. SourceResult 표 바꾸기, 스냅샷 만들기, current 바꾸기 사이에 await가 없다. 그래서 제때 시점 교체와 이어 읽기 교체가 겹치지 않는다. 캐시 쓰기는 출처마다 줄 하나로 차례로 한다.
    violation: 서버 시험(지우기·모드 바꾸기·삭제 뒤 늦게 끝난 이어 읽기가 표·캐시에 들어가지 않음, 이어 읽기 안에서 던진 오류 → failed + 로그 한 줄 + unhandledRejection 없음)
    source: FR7.1, FR7.2
  - id: BR312.8
    statement: 이어 읽기가 끝나 스냅샷이 바뀌는 동안 withStableSnapshot을 쓰는 응답은 지금처럼 다시 시도하고, 다섯 번 모두 바뀌면 지금의 409 응답을 그대로 낸다.
    category: constraint
    applies_to: withStableSnapshot을 쓰는 서비스(U30)
    trigger: 계산 중 스냅샷 교체
    logic: 정책은 바꾸지 않는다. 이어 읽기 교체는 출처마다 한 번이라 연속 교체는 드물다.
    violation: 기존 시험(U30 stable·U13 snapshot-retry) 그대로 녹색
    source: FR7.2

  # BR313 — 감사 파일 조각 읽기와 끝 N KB 검증 (FR7.3 바뀜, AC7.3.1~AC7.3.3)
  - id: BR313.1
    statement: 감사 파일의 새 부분은 4 MiB 조각으로 차례로 읽어 끝까지 읽는다. 한 번에 잡는 버퍼는 4 MiB와 이어 붙인 줄 조각을 합쳐 8 MiB 이하다.
    category: constraint
    applies_to: record-reader 감사 파일 증분 읽기(readAuditFile)
    trigger: 커서 뒤에 새 바이트가 있을 때
    logic: [startAt, size)를 4 MiB씩 읽고 조각마다 끝난 줄까지 해석한다. 조각 경계에 걸친 줄은 다음 조각 앞에 이어 붙인다. 줄 하나의 길이 상한은 4 MiB다. 넘으면 그 줄을 broken-line으로 기록하고 다음 줄바꿈까지 건너뛴다(조각에서 끝난 줄이 하나도 없을 때도 이 규칙으로 앞으로 나아가므로 멈추지 않는다). 조각 사이에 넘기는 상태는 읽은 위치, 파일 처음 여부(BOM), 줄 번호, 항목 수, 마지막 단계다. 조각 하나는 1 MiB 읽기 넷으로 채우고, 1 MiB 읽기 하나가 끝날 때마다 진척(BR312.1)이다. 조각 하나가 끝날 때마다 임시 커서(BR312.5)다.
    violation: 서버 시험(4 MiB보다 큰 지어낸 감사 파일 → 할당 크기 최댓값 ≤ 8 MiB, 끝까지 해석, 줄바꿈 없는 5 MiB 줄 → broken-line 하나 + 뒤의 줄은 해석)
    source: FR7.3, AC7.3.1, Q2 X
  - id: BR313.2
    statement: 앞부분 검증은 크기 + 수정 시각 + inode + 읽은 위치 앞 16 KiB의 해시로 한다.
    category: validation
    applies_to: AuditCursor, SafeFs의 stat 결과(FileInfo에 ino를 더함)
    trigger: 커서가 있는 파일을 다시 읽을 때
    logic: 크기·수정 시각·inode가 모두 같으면 열지 않는다. 캐시에서 불러온 커서는 앱을 켠 뒤 첫 읽기에서 한 번은 열어 끝 16 KiB를 맞춘다(열지 않는 재사용을 쓰지 않음). 그 밖에는 파일을 열고 fstat으로 inode를 보고, inode가 같고 size ≥ readOffset이면 [readOffset − min(16 KiB, readOffset), readOffset)만 읽어 tailDigest와 맞춘다. 맞으면 이어 읽는다. 해시 대상 바이트는 파일 크기와 상관없이 16 KiB 이하다. inode는 bigint stat의 값을 글자로 저장한다.
    violation: 서버 시험(100 MB 앞부분 커서에서 검증으로 읽는 바이트 ≤ 16 KiB, 크기·시각이 같고 inode가 다른 파일 → 다시 읽음, 캐시 커서 첫 읽기 → 한 번 엶)
    source: FR7.3, AC7.3.2
  - id: BR313.3
    statement: inode가 다르거나, 파일이 줄었거나, 끝 16 KiB가 다르면 커서를 버리고 처음부터 읽는다.
    category: validation
    applies_to: AuditCursor
    trigger: BR313.2의 검증이 맞지 않을 때
    logic: 처음부터 읽고 새 커서를 만든다. inode를 알 수 없는 파일 시스템(ino 0)은 inode 비교를 건너뛴다.
    violation: 서버 시험(처음부터 다시 쓰여 끝 16 KiB가 달라진 파일, 다른 파일로 바뀐 경로 → 처음부터)
    source: FR7.3, AC7.3.3

  # BR314 — 큰 파일 하나 (FR7.4 바뀜, Q6 A, AC7.3.4·AC7.3.5)
  - id: BR314.1
    statement: 기록 파일 하나가 64 MiB를 넘으면 자동 읽기에서 그 파일만 빼고 too-large 읽기 문제와 LargeFile로 남긴다. 사람이 허락한 파일은 뺀다.
    category: constraint
    applies_to: 감사 파일, aidlc-state.md, intents.json, 스페이스 memory/*.md, knowledge/documentkb/index.json
    trigger: 파일을 읽기 전 stat
    logic: stat 크기 > 64 MiB이고 유효한 LargeFileAllowance가 없으면 읽지 않는다. 같은 출처의 다른 파일은 그대로 읽는다. 64 MiB 이하는 모두 끝까지 읽는다. 전에 읽었던 파일이 64 MiB를 넘게 되면 그 파일의 커서와 데이터도 뺀다(허락하면 처음부터 조각으로 읽음).
    violation: 서버 시험(64 MiB + 1 바이트 지어낸 파일 → 그 파일만 too-large, 다른 파일 ok, 전에 읽은 파일이 커짐 → 그 파일 데이터 빠짐)
    source: FR7.4, AC7.3.4, Q3 X, Q6 A
  - id: BR314.2
    statement: 상태·인텐트·문서 파일은 stat 뒤 상한 + 1 바이트까지만 읽는다. stat 뒤에 커진 파일을 통째로 읽지 않는다. 허락된 파일도 256 MiB를 넘으면 통째로 읽지 않는다.
    category: constraint
    applies_to: aidlc-state.md, intents.json, memory/*.md, documentkb/index.json(지금 상한 없음)
    trigger: 그 파일을 읽을 때
    logic: deferred-backlog 읽기와 같은 방식(stat → 상한 + 1 바이트 읽기 → 넘으면 too-large). 상한은 허락이 없으면 64 MiB, 허락이 있으면 min(허락 때 크기 × 2, 256 MiB)이다. 256 MiB는 한 번에 해석해야 하는 파일의 절대 상한이다(문자열 한도·메모리).
    violation: 서버 시험(stat 뒤 커진 파일 → too-large, 할당 ≤ 상한 + 1, 허락된 파일이 256 MiB 넘음 → too-large)
    source: FR7.4, AC7.3.4
  - id: BR314.3
    statement: 설정 화면의 그 출처 줄에 뺀 큰 파일이 크기와 함께 보이고, [이 파일 읽기]를 누르면 허락을 저장하고 다시 읽는다. 허락은 그때의 크기에 묶인다.
    category: authorization
    applies_to: POST /api/v1/sources/:sourceId/large-files(본문 relPath), 앱 설정 부분 large-files, 설정 화면
    trigger: 사람이 누를 때
    logic: relPath가 지금 스냅샷의 그 출처 LargeFile 목록과 정확히 같은 글자여야 받는다(정규화 없음, 그 밖은 400). Origin·Host 검사는 지금 쓰기 경로와 같다. 허락(sourceId, relPath, size, allowedAt)을 앱 설정의 새 부분 large-files(schemaVersion 1, secret-guard 통과, 0600, 지금 원자 쓰기)에 저장한 뒤 sources-change 다시 읽기를 요청한다. 파일이 허락 때 크기의 2배를 넘게 커지면 허락이 풀린 것으로 보고 다시 too-large와 목록으로 돌아간다.
    violation: 서버 시험(목록에 없는 경로·정규화된 같은 경로 400, 허락 뒤 그 파일 읽힘, 다시 켜도 허락 남음, 2배 넘게 커지면 다시 목록)
    source: AC7.3.5, Q6 A

  # BR315 — 디스크 읽기 캐시 (FR7.6 새 요구, Q7 B, Q8 A, Q9 A, AC7.5.1~AC7.5.4)
  - id: BR315.1
    statement: 실제 데이터 모드에서만 출처마다 읽기 캐시 파일을 둔다. 샘플 모드는 캐시를 읽지도 쓰지도 않는다.
    category: constraint
    applies_to: ReadCacheFile
    trigger: 다시 읽기, 앱 시작
    logic: dataMode real일 때만. 파일은 앱 데이터 폴더 read-cache/ 아래, 이름은 sourceId SHA-256 앞 16자 + .json, 폴더 0700, 파일 0600이다. 쓰기는 앱 설정 저장과 같은 원자 쓰기(임시 파일 'wx' 0600, fsync, 이름 바꾸기, 폴더 fsync)다.
    violation: 서버 시험(샘플 모드에서 read-cache 폴더 없음, 실제 모드 파일 권한 0600, 쓰기 중 실패 → 이전 파일 그대로)
    source: AC7.5.4, Q7 B
  - id: BR315.2
    statement: 출처의 읽기가 끝나고 그 출처의 상태가 바뀌었으면 그 출처의 캐시 파일을 새로 쓴다. 출처 하나의 캐시가 64 MiB를 넘으면 쓰지 않는다.
    category: policy
    applies_to: ReadCacheFile
    trigger: 출처 하나의 읽기 끝(ok, 또는 진척이 있었던 failed), 스냅샷 교체 뒤
    logic: 바뀜은 이번 읽기에서 그 출처의 SourceResult가 바뀌었거나, 커서 하나라도 full·appended로 다시 만들어졌을 때다. 담는 것은 version, sourceId, realPath, savedAt, 그 출처의 감사 파일 커서(해석한 항목 포함)·Git 캐시, 마지막 정상 결과다. 상태·인텐트 목록·규칙·문서 목록·하니스 파일 같은 작은 텍스트 파일의 커서는 담지 않고 다시 켤 때 다시 읽는다(2026-11-15 코드 생성 편차 4, 요청자 A로 받아들임). 직렬화한 크기가 64 MiB를 넘으면 쓰지 않고 이전 파일을 지우며 로그 한 줄(cache-too-large, 바이트 수)을 남긴다. 그 출처는 다시 켤 때 처음부터 읽는다. 쓰기는 교체 뒤에 출처 하나씩 하고, 출처 사이에 이벤트 루프를 한 번 놓는다(setImmediate). 쓰기 실패는 로그 한 줄(이유 이름)만 남기고 읽기는 그대로다.
    violation: 서버 시험(읽기 뒤 파일 내용 = 그 출처 상태, 바뀐 것 없음 → 쓰지 않음, 64 MiB 넘음 → 안 씀·이전 파일 지움·로그, 쓰기 실패 주입 → 읽기 ok·로그 한 줄)
    source: AC7.5.1, Q7 B
  - id: BR315.3
    statement: 앱을 켜면 서버가 먼저 열리고, 그 뒤 캐시를 불러와 첫 읽기가 끝나기 전에도 그 데이터를 오래됨(cause cached)으로 보인다.
    category: policy
    applies_to: 시작 순서(server-entry → reread-manager)
    trigger: 앱 시작, 실제 모드
    logic: 서버 열기는 지금 순서 그대로다. 그 뒤 지금 설정의 출처마다 캐시 파일을 하나씩 읽고 해석·검증한다(출처 사이에 이벤트 루프를 놓음). 맞는 것으로 SourceResult 표와 커서를 채우고 첫 스냅샷을 만든 뒤 첫 읽기를 시작한다. 불러오기가 끝나기 전 화면은 지금의 첫 실행 상태다. 첫 읽기가 끝난 출처부터 BR311.4대로 바뀐다.
    violation: 서버 시험(캐시가 있는 상태로 시작 → 첫 읽기 전 스냅샷에 그 프로젝트, staleSources cause cached, status reading)
    source: AC7.5.1, Q8 A
  - id: BR315.4
    statement: 형식 버전이 다르거나, 해석·검증에 실패하거나, sourceId·실제 경로가 지금 설정과 다르면 캐시를 버린다.
    category: validation
    applies_to: ReadCacheFile 불러오기
    trigger: 앱 시작
    logic: 캐시는 JSON이다. Map은 [키, 값] 배열, Set은 배열, 시각은 ISO 글자로 바꿔 쓴다. 불러올 때 버전을 보고, 모든 필드를 형식대로 검증한다(커서 필드의 타입·범위, WorkspaceResult는 지금 읽기 결과와 같은 모양 검사). 하나라도 어긋나면 그 파일 전체를 버린다. 버린 파일은 지운다(이름을 바꿔 남기지 않음). 그 출처는 처음부터 읽는다. 로그에는 이유 이름 한 줄(version-mismatch, invalid, path-mismatch)만 남긴다. 불러온 커서도 BR313.2·BR313.3의 검증을 그대로 거친다. 불러오기 전에 read-cache/ 안의 남은 임시 파일(*.json.tmp-*)과 지금 설정에 없는 출처의 캐시 파일(고아)을 지운다.
    violation: 서버 시험(세 이유 각각 → 버림·처음부터·로그 한 줄, 필드 하나를 깨뜨린 파일 → invalid, 꺼진 동안 다시 쓰인 파일 → 처음부터)
    source: AC7.5.2, Q7 B, Q8 A
  - id: BR315.5
    statement: 설정 화면의 [읽기 캐시 지우기]는 모든 캐시 파일을 지우고, 이어 읽기를 멈추고, 메모리의 커서·결과도 비운 뒤 처음부터 다시 읽는다.
    category: authorization
    applies_to: POST /api/v1/read-cache/clear, 설정 화면
    trigger: 사람이 누를 때
    logic: Origin·Host 검사는 지금 쓰기 경로와 같다. 제때 구간의 읽기 중이면 409 busy(지금 [다시 읽기]와 같은 규칙)다. 이어 읽기만 있으면 BR312.7대로 세대를 올리고 모두 중단한다. 그 뒤 모든 출처의 캐시 쓰기 줄이 빌 때까지 기다리고 나서 파일을 지운다. 캐시 쓰기는 시작할 때의 세대를 쥐고, 이름 바꾸기 바로 앞에 세대와 출처가 아직 설정에 있는지 다시 본다. 다르면 임시 파일을 지우고 끝낸다. 그래서 지운 파일이 되살아나지 않는다(출처 삭제도 같음). 지운 뒤 화면은 첫 읽기처럼 비어 있다가 채워진다. 큰 파일 허락(앱 설정)은 지우지 않는다.
    violation: 서버 시험(지운 뒤 read-cache 비어 있음, 다음 읽기 full, 이어 읽기 중 지우기 → 늦은 결과가 캐시를 다시 만들지 않음), 화면 시험(단추, 결과 알림)
    source: AC7.5.3, Q9 A
  - id: BR315.6
    statement: 캐시 내용은 로그·API 응답·화면에 그대로 나가지 않는다.
    category: constraint
    applies_to: ReadCacheFile
    trigger: 늘
    logic: 캐시는 스냅샷을 만드는 재료로만 쓴다. 로그에는 출처 id, 이유 이름, 바이트 수만 남긴다. JSON 해석 오류의 메시지도 남기지 않는다(BR318.2).
    violation: 서버 시험(캐시 오류·쓰기 로그에 기록 글자 없음)
    source: AC7.5.4, Q7 B

  # BR316 — 특이점의 시간 기준과 오래됨 (AC7.1.2)
  - id: BR316.1
    statement: 오래된 출처의 인텐트는 "오래 머문 단계"·"긴 사람 대기"·"결정 대기"를 그 출처의 마지막 정상 읽기 시각으로 계산한다.
    category: calculation
    applies_to: AnomalyDetector 판정 입력
    trigger: 특이점 판정
    logic: 인텐트별 기준 시각 = 출처가 오래됐으면 min(전체 기준 시각, lastGoodAt), 아니면 전체 기준 시각. 전체 기준 시각은 지금 규칙 그대로(샘플 모드 고정 시각, 실제 모드 readAt)다.
    violation: 서버 시험(오래된 출처 단계의 머문 시간이 lastGoodAt 기준, 읽기 실패로 값이 커지지 않음)
    source: AC7.1.2
  - id: BR316.2
    statement: 오래된 출처에서 나온 특이점은 stale true, staleAsOf = 그 출처의 lastGoodAt이다.
    category: calculation
    applies_to: Anomaly(C48)
    trigger: 특이점 판정
    logic: 대상(인텐트·스페이스)의 출처를 스냅샷 색인으로 찾아 SourceFreshness를 본다. 특이점 id·정렬·개수 규칙은 그대로다.
    violation: 서버 시험(오래된 출처의 특이점 stale true·staleAsOf, 다른 출처 false)
    source: AC7.1.2

  # BR317 — 오래됨과 진행을 화면에 보이기 (Q4 A, Q5 A)
  - id: BR317.1
    statement: 모든 /api/v1 응답의 meta는 스냅샷 모듈의 공용 함수 하나가 만든다. 오래된 출처가 있을 때만 staleSources(sourceId, lastGoodAt, cause)를 싣는다.
    category: policy
    applies_to: u1~u11의 metaOf와 상태 경로(C57)
    trigger: 응답을 만들 때
    logic: 라우트마다 있던 metaOf를 공용 함수로 옮긴다. partial은 BR311.8의 스냅샷 값이다. 오래된 출처가 없으면 필드가 없어 지금 응답과 같다.
    violation: 서버 시험(오래된 출처 하나를 만든 뒤 meta가 있는 모든 GET 경로를 돌며 staleSources가 같은지, 없을 때 필드 없음)
    source: FR7.1, AC7.1.1
  - id: BR317.2
    statement: 화면 위 알림은 실패해서 오래된 출처 줄에 "마지막 정상 데이터 {시각} 기준"을 더하고, 읽는 중이거나 캐시에서 온 출처는 "읽는 중" 알림에 진행 막대와 함께 보인다.
    category: policy
    applies_to: app-shell 알림(ShellLayout), web-u2
    trigger: statusMeta.staleSources 또는 ReadStatus.progress가 있을 때
    logic: 실패 알림은 지금 그대로이고 줄 끝에 시각을 더한다. 읽는 중 알림은 출처마다 진행 막대(끝낸 바이트/찾은 바이트 %)와 "파일 n/m"을 보이고, 오래된 데이터가 화면에 있으면 그 시각을 함께 적는다. 시각은 화면 언어의 날짜·시각 형식이다.
    violation: 화면 시험(두 알림의 글자·진행 막대 값), e2e(읽는 중 알림 axe 0건)
    source: AC7.1.1, AC7.2.3, Q4 A, Q5 A
  - id: BR317.3
    statement: 특이점 목록의 오래된 줄에 오래됨 배지와 기준 시각을 단다.
    category: policy
    applies_to: web-u11 특이점 목록(지연 청크 anomalies)
    trigger: anomaly.stale true
    logic: 엷은 배지(U38 TintedBadge) "오래됨"과 "{시각} 기준" 글자. 색만으로 뜻을 전하지 않는다.
    violation: 화면 시험(stale 줄에만 배지·시각)
    source: AC7.1.2, Q4 A

  # BR318 — 오류 로그 (FR7.5, AC7.4.1·AC7.4.2)
  - id: BR318.1
    statement: unhandledRejection 로그는 오류 이름·코드·종류만 남긴다. 메시지와 String(reason)은 남기지 않는다.
    category: constraint
    applies_to: server-entry의 process.on('unhandledRejection')
    trigger: 처리되지 않은 거부
    logic: Error면 name과 문자열 code(64자 안, [A-Za-z0-9_.-]만, 아니면 null), kind error. 오류가 아니면 name·code null, kind는 값의 종류(string, number, boolean, null, undefined, array, object, other).
    violation: 서버 시험(메시지에 표본을 담은 Error·문자열·일반 객체로 거부 → 로그에 표본 0건, 종류만)
    source: FR7.5, AC7.4.1, AC7.4.2
  - id: BR318.2
    statement: uncaughtException 로그, 다시 읽기 관리자의 오류 로그, 이 단위가 더하는 읽기·이어 읽기·캐시 경로의 오류 로그도 같은 규칙(이름·코드·종류)을 쓴다.
    category: constraint
    applies_to: main.ts uncaughtException, reread/manager.ts logError, 새 경로
    trigger: 오류 로그
    logic: BR318.1과 같은 함수를 쓴다. 지금 message를 남기던 두 곳은 message를 뺀다. uncaughtException 뒤의 process.exit(1)은 그대로다.
    violation: 서버 시험(메시지에 표본을 담은 오류를 각 경로에 주입 → 로그에 표본 0건)
    source: FR7.5
```

## 규칙 요약

| 묶음 | 규칙 | 한 줄 |
|---|---|---|
| 마지막 정상 데이터 | BR311.1~311.8 | 스냅샷은 출처별 최근 결과 표로 만든다. 실패·읽는 중·캐시는 오래됨. 상태·partial은 한 표 |
| 끝까지 읽기 | BR312.1~312.8 | 시간 초과는 10초 진척 없음. 10초에 먼저 바꾸고, 이어 읽기가 끝나면 한 번 더. 이어 읽기는 세대가 있는 객체 |
| 감사 파일 | BR313.1~313.3 | 4 MiB 조각으로 끝까지, 줄 4 MiB 상한, 검증은 크기·시각·inode·끝 16 KiB |
| 큰 파일 | BR314.1~314.3 | 64 MiB 넘으면 그 파일만 빼고, 눌러서 읽기(크기에 묶인 허락, 절대 256 MiB) |
| 디스크 캐시 | BR315.1~315.6 | 실제 모드만, 출처마다 파일(64 MiB 상한), 켜자마자 오래됨으로 보이기, 깊은 검증, 지우기 단추 |
| 특이점 | BR316.1·316.2 | 오래된 출처는 lastGoodAt 기준, stale 표시 |
| 화면 | BR317.1~317.3 | meta는 공용 함수 하나, 알림 둘, 특이점 배지 |
| 로그 | BR318.1·318.2 | 이름·코드·종류만(거부, 잡히지 않은 예외, 관리자, 새 경로) |
