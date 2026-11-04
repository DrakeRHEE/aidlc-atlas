# 논리 구성 요소 — U2 수집 완성

> 입력: `construction/u2-ingestion/nfr-requirements/`(tech-stack-decisions.md 경계 규칙, security·reliability·performance 요구), `construction/u2-ingestion/functional-design/functional-spec.md`(W6~W10), `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`(C3, C9, C10, C15, C16).
>
> U1의 논리 구성 요소(시작기, HTTP 경계, 스냅샷 보관, 로그, 화면 틀)는 그대로 쓰고, 아래를 더하거나 넓힌다.

| 논리 구성 요소 | 위치 | 도메인 구성 요소 | 하는 일 | 실패 영역 |
|---|---|---|---|---|
| 앱 설정 저장 | `src/server/app-settings/` | AppSettings | 데이터 폴더 경로·검사·생성(BR6.1, BR6.2), 구역 파일 읽기·원자적 쓰기·직렬화(BR6.3~BR6.6) | 구역 하나. 깨진 파일은 그 구역만 기본값 |
| 출처 등록부 | `src/server/source-registry/` (U1 정규화 + 등록) | SourceRegistry | 등록 검사, sourceId, 모드별 활성 출처, 주 출처·대기 출처(BR8) | 순수 함수 + 저장 호출 |
| Git 동기화 | `src/server/source-registry/git/` | SourceRegistry | isomorphic-git clone·fetch, 동기화마다 새 HTTP 클라이언트, 임시 폴더 clone, 완료 표식, 동시 3개, 출처별 동기화 잠금, 중단 신호를 확인하는 쓰기 fs | **출처 하나**. 실패·중단은 그 복제본에 갇힘 |
| 기록 읽기 | `src/server/record-reader/` (U1을 넓힘) | RecordReader | 감사 기록 해석, 커서, BR15 읽기, Git 이력 한 번 훑기, `createSafeFs(root)` | 출처 하나(U1의 10초 제한, 출처당 동시 읽기 2개) |
| 다시 읽기 관리 | `src/server/reread/` | RecordReader | 계기·한 번에 하나·모드 전환 시 결과 버림·실패 정의·자동 주기(BR11), 진행 중 출처 제거(BR8.4), 스냅샷 바꿔 끼우기(BR10.5) | 다시 읽기 한 번. 예외는 이전 스냅샷 유지 |
| U2 API | `src/server/u2-ingestion/routes.ts` | WebUI(서버) | C3 `/sources`, `/settings`, `/reload`, C1 `/status`(실제 값) | 요청 하나 |
| U2 화면 | `src/web/u2-ingestion/` | WebUI | 상단 표시줄 채우기, 설정 화면, 처음 켤 때 안내, 모드 전환 표시, en 문구 | 화면 하나 |
| 데모 감사 기록 생성기 | `scripts/make-demo-audit.mjs` | DemoDataset | 고정 시드로 데모 감사 기록 생성(BR14.1) | 개발 도구 (앱 실행과 무관) |

## 경계 규칙

- 앱 데이터 폴더에 쓰는 코드는 `app-settings/`와 `source-registry/git/`(복제본)뿐이다. ESLint로 나머지 서버 코드에서 쓰기용 fs를 막는다.
- 기록 읽기는 `createSafeFs(root)`로 만든 읽기 전용 fs만 쓴다. 루트는 둘이다: 워크스페이스(출처마다), `<홈>/.claude`(설치 기록).
- isomorphic-git에 넘기는 fs:
  - 로컬 출처: 읽기 전용 fs. 쓰기 함수를 부르면 오류가 난다. 중단 표시도 확인한다(NFR2.15).
  - 복제본: `source-registry/git/`의 쓰기 가능 fs. 루트는 `repos/<sourceId>/` 또는 `repos/.tmp-…/`이다.
- `child_process`·`worker_threads` 금지는 그대로다.
- 다시 읽기 관리만 스냅샷을 바꿔 끼운다. 다른 모듈은 읽기만 한다.

## 공유 자원

| 자원 | 소유 | 쓰는 곳 | 접근 |
|---|---|---|---|
| 구역 파일 (`settings.json`, `sources.json`, 뒤 단위 구역) | app-settings | U2·U3·U6 | 구역별 직렬화 큐 |
| 복제본 폴더 `repos/` | source-registry/git | 기록 읽기(읽기 전용) | 완료 표식이 있는 복제본만 읽음 |
| 스냅샷 | reread | 모든 API | 얼린 객체, 바꿔 끼우기 한 곳 |
| libuv 스레드 풀 16 | 프로세스 | 기록 읽기, Git | 출처당 동시 읽기 2개, Git 동기화 3개 |

## Assumptions & Open Questions

None.
