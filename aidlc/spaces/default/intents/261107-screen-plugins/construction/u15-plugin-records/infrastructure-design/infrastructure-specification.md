# 인프라 명세 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-design/{security-design.md, performance-design.md, reliability-design.md, logical-components.md}`, `functional-design/functional-spec.md`, `inception/domain-design/components.md`(RecordReader·SourceRegistry·DemoSources·SnapshotStore — 같은 Node 프로세스), `inception/contract-design/contract-summary.md`(C30·C31), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U15는 지금 앱(npm 패키지 하나, Node 프로세스 하나, `127.0.0.1`)의 다시 읽기에 읽기 경로를 더하고, 출처 종류 하나와 샘플 데이터를 더한다.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`(빌드 + 실행), 바인딩 `127.0.0.1:4780`(바뀌지 않음) |
| 새 서버 경로 | 없음. `POST /sources`가 `plugin-folder`를 받고, `GET /sources`가 샘플 모드에서 샘플 줄 하나를 더한다 |
| 읽는 곳(읽기 전용) | 등록한 플러그인 폴더(로컬), 샘플 `demo/plugins/`, 워크스페이스의 `.claude/tools/data/{plugin-compose-*.json, harness.json, stage-graph.json}` |
| 쓰는 곳 | 지금과 같다: 앱 데이터 폴더 sources 구역(등록 저장, 원자 쓰기) |
| 서버 메모리 | 스냅샷에 걸러낸 플러그인 기록(목표 30MB 이하, scalability-design.md), 파일별 커서 캐시(지금 구조) |
| 저장소에 더하는 파일 | `demo/plugins/` 샘플 플러그인 넷, `demo/workspaces/studio/`, orders·insights의 `.claude/tools/data/` 파일, 생성 감사 기록 |
| CSP·Host/Origin 검사 | 바뀌지 않음 |
| 비밀 값 | 없음. 플러그인 폴더 출처는 토큰 변수를 받지 않는다 |
| 새 실행 의존 | 없음 |

## 연결

```mermaid
flowchart LR
  Settings["설정 화면"] -->|"POST /sources plugin-folder"| Registry["SourceRegistry"]
  Registry -->|"원자 쓰기"| DataDir[("앱 데이터 폴더 sources 구역")]
  Reread["RereadManager"] --> Reader["RecordReader"]
  Reader -->|"읽기 전용 rooted fs"| PluginDir[("플러그인 폴더 / demo/plugins")]
  Reader -->|"읽기 전용 rooted fs"| Harness[(".claude/tools/data")]
  Reader --> Snap["SnapshotStore"]
```

글 설명: 등록은 지금처럼 앱 데이터 폴더에만 쓴다. 다시 읽기 때 RecordReader가 플러그인 폴더와 `.claude/tools/data`를 출처마다 rooted fs로 읽고(동시 2개, 10초), SnapshotStore가 스냅샷에 싣는다. 바깥 네트워크 연결은 없다.

## 되돌리기

- 이 단위 커밋을 되돌리면 된다. 앱 데이터 폴더에 `plugin-folder` 등록이 남아 있으면, 되돌린 코드의 `parseRegistration`은 그 구역을 깨진 것으로 본다. 그러면 지금 규칙대로 구역 파일 이름을 `sources.broken-<시각>.json`으로 바꾸고(복구 경로) 빈 구역으로 시작한다. 이때 플러그인 폴더 하나 때문에 `local`·`git-hosting`을 포함한 **모든 등록이 활성 구역에서 사라진다**(바뀐 이름의 파일에는 남아 있어 손으로 되살릴 수 있다). 되돌리기 전에 설정 화면에서 플러그인 폴더 출처를 지우면 이 일이 없다.

## Assumptions & Open Questions

- [assumption] 시연은 샘플 모드로 하므로, 실제 모드에서 플러그인 폴더를 등록하지 않아도 이 단위의 결과를 확인할 수 있다.
