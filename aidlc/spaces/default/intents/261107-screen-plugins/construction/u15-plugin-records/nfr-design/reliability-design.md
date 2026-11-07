# 신뢰성 설계 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-requirements/reliability-requirements.md`(NFR6.151~NFR6.154, NFR7.151), `functional-design/rules.md`(BR108.3·BR109.1·BR111), 지금 코드 `src/server/record-reader/{index.ts, types.ts}`(`readOneSource`, `SourceReadResult`), `src/server/snapshot/index.ts`(`unreadableLines`).

## 1. 파일 단위 격리 (NFR6.151)

- 파일 하나의 읽기·해석은 그 파일의 `try` 안에서 끝난다. 실패하면 이유 코드 하나를 `addIssue`로 더하고, 그 기록 하나(플러그인, 도장, 단계·오버레이 항목)만 뺀다. 그래프 실패는 그 하니스의 노드 목록만 비운다.
- 예상 밖 오류(이유 코드로 바꿀 수 없는 것)는 지금 `readOneSource`의 실패 처리로 넘어간다. 그 출처만 `failed`가 되고 다른 출처는 계속 읽는다(NFR6.154).

## 2. 출처 결과 모양 (NFR6.152)

`SourceReadResult`에 **성공 갈래 하나만** 더한다. 실패는 지금 갈래를 그대로 쓴다.

| 갈래 | 모양 |
|---|---|
| 새 성공 갈래 | `{ status: 'ok', resultKind: 'plugin-folder', source, folder: PluginFolderRecord, issues, durationMs }`. `workspace`가 없다. 루트를 나열했으면 플러그인이 0개여도 이 갈래다 |
| 지금 성공 갈래 | 그대로. 판별용 `resultKind: 'workspace'`를 선택 필드로 더한다(없으면 워크스페이스로 봄 — 지난 fixture도 유효) |
| 지금 실패 갈래 | 그대로(`failureReason`: 루트 없음은 `folder-missing`, 나열 실패는 `read-error`, 시간 초과는 `timeout`). 스냅샷의 `pluginFolders`에는 `status: failed`와 `issues: [{file: '.', reason: folder-unreadable}]`가 실리는데, 이것은 스냅샷이 `failureReason`에서 만드는 보기다 |

`status === 'ok'`로 좁힌 뒤 `r.workspace`를 쓰는 곳은 모두 `resultKind`로 한 번 더 가른다.

| 자리 | 처리 |
|---|---|
| `record-reader/index.ts`의 `OkWithoutTime`(`Extract<…, {status: 'ok'}>`) | 워크스페이스 갈래만 뽑도록 `resultKind`를 더해 좁힌다 |
| `snapshot/index.ts`의 `summarizeSources` | 플러그인 갈래는 `status`·`lastReadAt`만 채운다. `spaceCount`·`intentCount`는 0이고 `projectKey`·`role`은 null이다. 샘플 모드처럼 `roles`가 없을 때도 `primary`를 붙이지 않는다 |
| `snapshot/index.ts`의 `buildSnapshot` | 워크스페이스·계층·`workspaceCount`는 워크스페이스 갈래만 쓴다. `issues`는 두 갈래 모두에서 모은다(문제 수 계산식에 필요). `pluginFolders`는 플러그인 갈래와 플러그인 출처의 실패 갈래에서 만든다 |
| `snapshot/load.ts`의 `snapshotFromOutcome`(프로젝트 키·역할) | 플러그인 갈래는 `projectKeyFor`·`assignRoles`에 넘기지 않는다 |

이 갈래 추가는 판별 필드를 선택 필드로 더하는 것이라 지난 결과 모양과 fixture를 깨지 않는다(NFR7.151).

## 3. 문제 수 (NFR6.153)

- `snapshot/index.ts`에서 계산한다.
  - `unreadableLines` = `issues.filter(UNREADABLE_REASONS).length` + `issues.filter(i => i.reason === 'unsafe-path' && isPluginIssue(i)).length`
  - `isPluginIssue`는 출처가 플러그인 폴더 갈래이거나, 파일 경로가 정확히 `.claude/tools/data/plugin-compose-*.json`, `.claude/tools/data/harness.json`, `.claude/tools/data/stage-graph.json` 중 하나인 경우다. 다른 하니스의 `harness.json`은 들어가지 않는다.
  - 이 때문에 `.claude/tools/data/harness.json`이 루트 밖 링크일 때의 `unsafe-path`가 **지금은 안 세던 것이 새로 +1**이 된다. 이 경우를 단언하는 지난 시험이 있으면 값만 고친다(logical-components.md 3절).
- `PluginFolderRecord.issues`와 `pluginRecordIssues`는 `issues`에서 걸러 만든 보기다. 세는 데는 쓰지 않는다.
- `folder-unreadable`은 `issues`에 넣지 않는다. 출처 실패로만 남는다.
- 시험 표(파일 종류 × 기대 증가분)를 하나 두어 모든 경우를 한 번에 확인한다. `harness.json`은 깨진 JSON → +1(지금 `unreadable-file`, 새로 더하지 않음), 루트 밖 링크 → +1(새로 셈)이다. 두 번째 다시 읽기에서도 `unreadableLines`가 같은지 같은 표에서 확인한다(캐시 재생 확인).

## 4. 호환 (NFR7.151)

- 기존 필드는 그대로 두고 새 필드만 더한다. `HarnessRecord`의 새 필드는 선택 필드라 지난 fixture도 유효하다.
- `common.ts`의 "스냅샷 다시 읽기는 U9 이유를 내지 않는다" 주석을 고친다. 이제 플러그인 읽기가 `too-large`·`invalid-json`·`too-many-files`를 낸다.
- 바뀐 지난 기대값은 코드 요약에 목록으로 남긴다.

## Assumptions & Open Questions

- [assumption] 다시 읽기 실패 시 직전 스냅샷 유지는 지금 RereadManager 규칙이 그대로 맡는다. 이 단위가 바꾸지 않는다.
