# 인프라 명세 — U31 u31-read-robustness

> 입력: `construction/u31-read-robustness/nfr-design/{performance,security,scalability,reliability,observability}-design.md`, `logical-components.md`(LC1~LC18), `inception/domain-design/components.md`(reread-manager, snapshot, record-reader, server-entry), `construction/u31-read-robustness/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C57 변경), 팀 관행 Deployment(로컬 실행만, 127.0.0.1, 배포 묶음 없음, 앱 데이터 폴더).

## 1. 실행 환경

| 항목 | 값 | 이 단위의 변화 |
|---|---|---|
| 실행 | 로컬 Node 프로세스 하나, `npm start` | 없음 |
| 바인딩·검사 | `127.0.0.1`, Host·Origin 검사, CSP | 없음. 새 POST 경로 둘도 같은 검사(security-design.md SC-7) |
| 서버 | Fastify 경로들 | `GET /status`(progress), `GET /sources`(reading·largeFiles), 새 `POST /sources/:id/large-files`, `POST /read-cache/clear` |
| 앱 데이터 폴더 | 지금 위치(설정 파일들, 0700) | 하위 폴더 `read-cache/`(0700, 실제 모드에서만)와 설정 부분 파일 `large-files`(0600)가 생긴다 |
| 클라우드 자원 | 없음 | 없음 |
| 새 실행 의존 | — | 없음 |

## 2. 앱 데이터 폴더 배치

```text
<앱 데이터 폴더>/            0700  (prepareDataDir가 저장소 안이면 거부)
  settings 부분 파일들 …       0600  (지금)
  large-files.json             0600  (새, schemaVersion 1)
  read-cache/                  0700  (새, 실제 모드에서만)
    <sourceId SHA-256 앞 16자>.json            0600
    <같은 이름>.json.tmp-<무작위>               0600  (쓰는 중에만, 시작 때 정리)
```

<!-- Text fallback: 앱 데이터 폴더(0700) 안에 지금의 설정 부분 파일들이 있다. 이 단위는 large-files.json(0600)과 read-cache 폴더(0700, 실제 모드에서만)를 더한다. read-cache 안에는 출처마다 sourceId 해시 16자 이름의 json 파일(0600)이 있고, 쓰는 중에만 같은 이름에 .tmp-무작위가 붙은 임시 파일이 생기며 시작 때 정리된다. -->

- 디스크 쓰기량: 바뀐 출처만, 출처마다 캐시 하나(64 MiB 상한)다. 바뀐 것 없는 5분 자동 다시 읽기는 아무것도 쓰지 않는다(NFR1.317). 이 저장소의 실측 비(1.04배)로 이 저장소 하나는 약 5.5 MB다.
- 시작 sweep(NFR6.316·6.324): `read-cache/`의 남은 임시 파일과 고아 파일(지금 설정에 없는 출처)을 지운다. 그 밖의 이름과 심볼릭 링크는 읽지도 지우지도 않는다. `read-cache/`가 이미 있고 모드가 넓으면 0700으로 좁힌다(security-design.md SC-3·SC-5).
- `large-files.json`이 깨지면 지금 앱 설정 규칙대로 `large-files.broken-<UTC 시각>.json`으로 이름이 바뀌어 남고 허락이 빈 값으로 시작한다. 이 파일에는 출처 해시·상대 경로·크기만 있고 기록 글자는 없다. 캐시와 달리 자동 정리가 없으니 필요하면 손으로 지운다(README에 적음).
- 디스크가 가득하면 쓰기만 실패하고 읽기·화면은 그대로다(reliability-design.md 4절).

## 3. 웹 묶음에 주는 영향

- 진입: 화면 위 알림 둘과 문구, 설정 화면의 reading 글자다. 목표는 +800B 이하다(Node 22 판정, 지금 여유 4,692B).
- 새 지연 청크 `read-settings`(한도 4,096B): 설정 화면의 큰 파일 목록과 두 단추다. `vite.config.ts` 이름 묶음과 `check-bundle.mjs` 한도를 더한다.
- 지연 청크 `anomalies`: 오래됨 배지만큼(약 80B) 커진다. 한도 16,384B 안이다.

## 4. 설정과 모드

- 새 환경 변수·설정 항목은 없다. 큰 파일 허락은 사람이 단추로 만드는 앱 데이터이지 설정 화면의 설정 값이 아니다.
- 실제 모드에서만 캐시를 쓴다. 샘플 모드는 `read-cache/`를 만들지도 읽지도 않는다. 그래서 e2e(샘플 모드)는 앞선 실행에 영향받지 않는다.

## 5. 되돌리기

- `git revert <u31 작업 단위 커밋>`. 같은 단위의 `CI fixes:` 커밋이 있으면 함께 되돌리고, 기록 커밋의 상태 표시도 고친다.
- 옛 버전은 `read-cache/`와 `large-files.json`을 모른다. 지금 `prepareDataDir`는 맨 위의 `*.json.tmp-*`만 지우고 하위 폴더를 보지 않는다. 앱 설정은 부분 이름으로 읽는다. 그래서 두 파일은 읽히지도 지워지지도 않고 남는다(security-design.md 4절, 시험 R10). 남은 캐시를 지우려면 앱 데이터 폴더의 `read-cache/`를 손으로 지운다(README에 적음).
- 새 실행 의존이 없으므로 `npm ci`를 다시 돌릴 필요가 없다.

## 6. 비용

클라우드 비용이 없다. 로컬 디스크를 출처마다 최대 64 MiB 쓴다.
