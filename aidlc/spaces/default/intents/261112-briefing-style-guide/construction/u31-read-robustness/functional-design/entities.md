# 엔티티 — U31 u31-read-robustness

> 입력: `inception/domain-design/components.md`(snapshot의 SourceFreshness, reread-manager, record-reader), `inception/contract-design/contract-summary.md`(C57), `functional-design-questions.md`(Q1~Q10), 지금 코드(`src/server/reread/manager.ts`, `src/server/snapshot/index.ts`, `src/server/record-reader/{cursor,audit,types}.ts`, `src/shared/contracts/common.ts`).
>
> 아래 YAML이 원본이다. 이름은 논리 이름이고, 코드 이름은 코드 생성에서 정한다.

```yaml
entities:
  - name: SourceFreshness
    description: 스냅샷에 실린 출처 하나의 신선도. 화면·특이점·사실 묶음이 같은 값을 쓴다(ADR-008, C57).
    owner: snapshot
    attributes:
      - { name: sourceId, type: string, required: true, unique: true }
      - { name: stale, type: boolean, required: true, constraints: "이번 스냅샷의 데이터가 이번 읽기에서 나오지 않았으면 true" }
      - { name: lastGoodAt, type: instant, required: true, constraints: "그 데이터를 끝까지 읽은 시각(UTC ISO 8601)" }
      - { name: cause, type: enum, required: true, allowed: [fresh, failed, reading, cached], constraints: "fresh는 stale false일 때만" }
    constraints:
      - "한 번도 끝까지 읽은 적 없는 출처는 SourceFreshness가 없다(스냅샷에 없음)"
    relationships:
      - { to: SourceResult, cardinality: "1..1", direction: "SourceFreshness → SourceResult(같은 sourceId)" }

  - name: SourceResult
    description: 출처마다 가장 최근에 끝까지 읽은 결과. 다시 읽기 관리자가 출처 id별로 하나씩 가진다. 스냅샷은 언제나 이 표 전체로 만든다.
    owner: reread-manager
    attributes:
      - { name: sourceId, type: string, required: true, unique: true }
      - { name: dataMode, type: enum, required: true, allowed: [demo, real] }
      - { name: workspace, type: "WorkspaceResult(기존)", required: true }
      - { name: lastGoodAt, type: instant, required: true }
      - { name: origin, type: enum, required: true, allowed: [read, cache] }
    constraints:
      - "데이터 모드가 바뀌면 표 전체를 비운다"
      - "설정에서 출처를 지우면 그 행을 지운다"
    relationships:
      - { to: ReadCacheFile, cardinality: "0..1", direction: "실제 모드에서 SourceResult → ReadCacheFile(같은 sourceId·실제 경로)" }

  - name: ReadProgress
    description: 아직 읽는 출처 하나의 진행. 읽기 상태(GET /status)에 실린다.
    owner: reread-manager
    attributes:
      - { name: sourceId, type: string, required: true }
      - { name: phase, type: enum, required: true, allowed: [on-time, continuing], constraints: "on-time은 다시 읽기 시작부터 10초 안, continuing은 그 뒤" }
      - { name: startedAt, type: instant, required: true }
      - { name: filesSeen, type: integer, required: true, min: 0 }
      - { name: filesDone, type: integer, required: true, min: 0, constraints: "≤ filesSeen" }
      - { name: bytesSeen, type: integer, required: true, min: 0, constraints: "찾은 파일의 stat 크기 합" }
      - { name: bytesDone, type: integer, required: true, min: 0, constraints: "≤ bytesSeen이 되도록 자름" }
      - { name: lastProgressAt, type: instant, required: true }

  - name: AuditCursor
    description: 감사 파일 하나의 증분 읽기 상태(기존 cursor.ts를 넓힘).
    owner: record-reader
    attributes:
      - { name: cursorId, type: string, required: true, unique: true, constraints: "`${sourceId}:${상대 경로}`(기존)" }
      - { name: size, type: integer, required: true }
      - { name: mtimeMs, type: number, required: true }
      - { name: ino, type: string, required: true, constraints: "새 필드. bigint stat 값의 10진 글자(큰 inode의 정밀도 손실 방지). '0'이면 inode를 알 수 없는 파일 시스템" }
      - { name: readOffset, type: integer, required: true }
      - { name: tailDigest, type: string, required: true, constraints: "새 필드. [max(0, readOffset − 16 KiB), readOffset) 바이트의 SHA-256" }
      - { name: tailLength, type: integer, required: true, max: 16384 }
      - { name: entries, type: "AuditEntry[](기존)", required: true }
      - { name: entryCount, type: integer, required: true }
      - { name: lineAtOffset, type: integer, required: true }
      - { name: lastStage, type: "string | null", required: true }
    constraints:
      - "기존 prefixDigest(앞부분 전체 해시)는 없어진다"

  - name: LargeFile
    description: 64 MiB를 넘어 자동 읽기에서 뺀 기록 파일.
    owner: record-reader
    attributes:
      - { name: sourceId, type: string, required: true }
      - { name: relPath, type: string, required: true, constraints: "출처 루트 기준 상대 경로" }
      - { name: size, type: integer, required: true, min: 67108865 }
      - { name: allowed, type: boolean, required: true, default: false }
    constraints:
      - "(sourceId, relPath)가 유일하다"

  - name: LargeFileAllowance
    description: 사람이 [이 파일 읽기]로 허락한 큰 파일. 앱 설정의 새 부분에 저장해 캐시를 지워도 남는다.
    owner: app-settings
    attributes:
      - { name: sourceId, type: string, required: true }
      - { name: relPath, type: string, required: true, constraints: "LargeFile.relPath와 정확히 같은 글자(정규화 없음)" }
      - { name: size, type: integer, required: true, constraints: "허락 때의 파일 크기. 파일이 이 값의 2배를 넘게 커지면 허락이 풀림" }
      - { name: allowedAt, type: instant, required: true }
    constraints:
      - "앱 설정의 부분 large-files(schemaVersion 1)에 저장, secret-guard 통과"
      - "설정에서 출처를 지우면 그 출처의 허락도 지운다"

  - name: ReadCacheFile
    description: 실제 데이터 모드에서 출처 하나의 읽기 상태와 마지막 정상 데이터를 담는 디스크 파일.
    owner: reread-manager
    attributes:
      - { name: version, type: integer, required: true, constraints: "형식 버전. 다르면 버림" }
      - { name: sourceId, type: string, required: true }
      - { name: realPath, type: string, required: true, constraints: "그 출처 루트의 실제 경로. 지금 설정과 다르면 버림" }
      - { name: savedAt, type: instant, required: true }
      - { name: readerState, type: "커서 표 + Git 기록 캐시(기존 ReaderState의 그 출처 몫)", required: true }
      - { name: lastGood, type: "SourceResult | null", required: true }
    constraints:
      - "앱 데이터 폴더 `read-cache/` 아래, 파일 이름은 sourceId의 SHA-256 앞 16자 + `.json`"
      - "폴더 0700, 파일 0600, 앱 설정과 같은 원자 쓰기(임시 파일, fsync, 이름 바꾸기, 폴더 fsync)"
      - "JSON. Map은 [키, 값] 배열, Set은 배열, 시각은 ISO 글자"
      - "직렬화 크기 64 MiB 이하. 넘으면 쓰지 않음"

  - name: RejectionLogRecord
    description: 처리되지 않은 거부의 로그 한 줄에 남는 값.
    owner: server-entry
    attributes:
      - { name: name, type: "string | null", required: true, constraints: "Error면 err.name, 아니면 null" }
      - { name: code, type: "string | null", required: true, constraints: "Error에 문자열 code가 있으면 그 값(64자 안, [A-Za-z0-9_.-]만), 아니면 null" }
      - { name: kind, type: enum, required: true, allowed: [error, string, number, boolean, null, undefined, array, object, other] }
```

## 요약

- **SourceFreshness**는 스냅샷에 실리는 출처별 신선도다. 화면 알림, 특이점의 `stale`·`staleAsOf`, 사실 묶음(U34)이 모두 이것 하나를 읽는다.
- **SourceResult**는 다시 읽기 관리자가 출처마다 쥔 "가장 최근에 끝까지 읽은 결과"다. 스냅샷은 늘 이 표 전체로 만든다. 그래서 출처 하나가 실패하거나 아직 읽는 중이어도 그 출처의 마지막 정상 데이터가 남는다.
- **ReadProgress**는 아직 읽는 출처의 진행이고, 화면의 진행 막대가 이것을 그린다.
- **AuditCursor**는 기존 커서에 inode와 끝 16 KiB 해시를 더하고, 앞부분 전체 해시를 뺀다.
- **LargeFile·LargeFileAllowance**는 64 MiB를 넘는 파일과 사람의 허락이다.
- **ReadCacheFile**은 실제 모드의 디스크 캐시다.
- **RejectionLogRecord**는 마지막 수단 로그에 남는 값 셋이다.
