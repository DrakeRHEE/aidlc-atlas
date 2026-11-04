# 인프라 명세 — U2 수집 완성

> 입력: `construction/u2-ingestion/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `inception/domain-design/components.md`, `construction/u2-ingestion/functional-design/functional-spec.md`(BR6.1 데이터 폴더 위치), `inception/contract-design/contract-summary.md`(C3, C15), U1 `infrastructure-design/infrastructure-specification.md`, team.md Deployment.
>
> 여전히 로컬 실행이다. 클라우드 자원은 없다. U1과 달라지는 점은 두 가지다: (1) 이 컴퓨터에 **앱 전용 데이터 폴더**가 생기고, (2) Git 호스팅 출처가 있으면 **나가는 HTTPS 연결**이 생긴다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다(인프라 선택은 U1 Q1과 U2 기능 설계 Q2·Q3에서 이미 정해짐).

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| 실행 방식 | U1 그대로: Node.js 프로세스 하나, `npm start` | NFR10.1 |
| 들어오는 연결 | U1 그대로: `127.0.0.1:${ATLAS_PORT:-4780}`만. U2는 바인딩·Host·Origin 설정을 더하지 않는다 | NFR2.1, NFR2.3, NFR2.11 |
| 나가는 연결 | **새로 생김**: 등록한 Git 호스팅 주소의 `https://<호스트>[:포트]`로만, 다시 읽기 때(시작 직후 `post-startup`, 자동 주기, 버튼). 시작 읽기는 나가는 연결을 쓰지 않는다. 같은 출처가 아닌 이동은 따라가지 않는다. TLS 검증은 Node 기본값, 사설 CA는 `NODE_EXTRA_CA_CERTS`. 프록시 미지원 | NFR2.10, NFR2.13, NFR6.10 |
| 저장 | **새로 생김**: 앱 전용 데이터 폴더(아래 표). 저장소 밖이어야 하며 아니면 시작을 거부 | BR6.1, NFR3.1, NFR4.2 |
| 출처 폴더 | U1 그대로 읽기만. 로컬 `.git`도 읽기만 | NFR5.1, NFR5.2 |
| 프로세스 설정 | U1 변수 + `ATLAS_DATA_DIR`(절대 경로), `ATLAS_GIT_MAX_BYTES`(시험용, 기본 200MB), 출처마다 사용자가 정하는 `AIDLC_ATLAS_*` 토큰 변수. `UV_THREADPOOL_SIZE=16` 유지 | security-design.md, scalability-design.md |
| 환경 | 로컬(개발·시연)과 GitHub Actions(검사 전용). 스테이징·운영 없음 | team.md Deployment |
| 되돌리기 | 직전 태그 체크아웃 + 같은 명령. 데이터 폴더는 저장소 밖이라 그대로 남고, 이전 버전은 모르는 구역 파일을 무시한다. 복제본(`repos/`)은 지워도 다음 동기화가 다시 받는다 | reliability-design.md 되돌리기 |
| IaC | 없음 | 클라우드 자원 없음 |
| 자원 크기 | 읽은 뒤 rss 500MB 이하, Git 동기화 중 출처 하나당 평소 + 약 400MB까지(상한 200MB × 2), 디스크는 복제본 크기 합(시연 규모 수십 MB) | NFR1.16, NFR6.22 |
| 지원 운영체제 | macOS·Linux. Windows 경로는 자리만 있고 시험·지원하지 않음 | NFR3.1 |

## 앱 전용 데이터 폴더

| 항목 | 값 | 근거 |
|---|---|---|
| 위치 | macOS `~/Library/Application Support/aidlc-atlas`, Linux `${XDG_CONFIG_HOME:-~/.config}/aidlc-atlas`, `ATLAS_DATA_DIR`가 있으면 그 절대 경로 | BR6.1 |
| 권한 | 폴더 700, 파일 600, `repos/` 700 | NFR3.1 |
| 구역 파일 | `settings.json`(U2), `sources.json`(U2), 뒤 단위 구역(U3 사람 매핑, U6 등). 구역마다 원자적 쓰기 + 직렬화. 임시 파일 `*.json.tmp-*`, 깨진 파일 `*.broken-<시각>.json` | NFR3.2, NFR6.15 |
| 복제본 | `repos/<sourceId>/`(완료 표식 `.atlas-sync-ok`), 받는 중 `repos/.tmp-<sourceId>-<무작위>/` | NFR6.21 |
| 시작 때 정리 | `*.json.tmp-*`와 `repos/.tmp-*`를 지움 | security-design.md NFR3.2, reliability-design.md NFR6.21 |
| 실제 사내 데이터 | 이 폴더에만 있고 저장소에는 들어가지 않음(저장소 안 경로 거부) | project.md Forbidden, NFR4.2 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Fastify HTTP 서버 | API + 정적 파일 | U1 그대로. U2 경로(`/sources`, `/settings`, `/reload`, `/status`)를 등록 파일로 더함 | C13 |
| 메모리 스냅샷 | 읽은 결과 | U2부터 다시 읽을 때 통째로 바꿔 끼움. 커서는 메모리(재시작하면 처음부터 읽음) | NFR6.13, NFR1.11 |
| 로컬 파일 시스템 | 설정·복제본 저장 | 위 "앱 전용 데이터 폴더" | — |
| Git 호스팅(외부) | 기록 저장소 원격 | HTTPS + Basic 인증(토큰은 환경 변수), 동시 3개, 무응답 30초, 전체 5분, 받는 바이트 200MB | C15, NFR6.9, NFR1.18, NFR6.22 |
| GitHub 저장소·Actions | U1 그대로 | cicd-pipeline.md | — |

데이터베이스, 캐시 서버, 큐, 검색, CDN, DNS, 부하 분산기는 여전히 없다.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| 앱 전용 데이터 폴더와 구역 파일 | U2 (`src/server/app-settings/`) | U3(사람 매핑 구역), U6, U8 | 다른 단위는 `writeSection`/`readSection`만 쓴다. 쓰기용 fs는 ESLint로 막음 |
| 복제본 폴더 `repos/` | U2 (`src/server/source-registry/git/`) | 기록 읽기(읽기 전용) | 완료 표식이 있는 복제본만 읽음 |
| 스냅샷과 다시 읽기 | U2 (`src/server/reread/`) | U3~U8 | 스냅샷은 읽기만. 바꿔 끼우기는 reread 한 곳 |
| 기록 읽기 | U2 (`src/server/record-reader/`) | U3~U8 | 입구 `index.ts`만(NFR11.1, NFR11.2) |
| Fastify 앱과 훅 | U1 | U2~U8 | U1 그대로 |

## Assumptions & Open Questions

None.
