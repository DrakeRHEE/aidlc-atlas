# 인프라 명세 — U1 걷는 뼈대

> 입력: `construction/u1-walking-skeleton/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `inception/domain-design/components.md`, `construction/u1-walking-skeleton/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`, 이 단계의 `infrastructure-design-questions.md`(Q1), team.md Deployment.
>
> 이번 인텐트는 로컬 실행이다. 클라우드 자원(서버, 데이터베이스, 네트워크, IAM)은 없다. 사내 AWS 웹앱으로 옮기는 것은 다음 인텐트다(deferred-backlog.md).

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| 실행 방식 | 이 컴퓨터의 Node.js 프로세스 하나(`npm start` = 필요하면 `npm run build` + `npm run serve`) | 로컬 단일 사용자, 명령 하나 실행(NFR10.1). 컨테이너 이미지를 만들지 않음(team.md Deployment) |
| 네트워크 | `127.0.0.1:${ATLAS_PORT:-4780}`에만 바인딩. 들어오는 연결은 이 컴퓨터의 브라우저뿐, 나가는 연결 없음 | NFR2.1. U1은 외부 서비스를 부르지 않음(Git 실행도 없음, NFR2.8) |
| 저장 | 없음. 출처 폴더는 읽기만, 스냅샷은 메모리 | NFR5.1, U1은 관리 정보를 저장하지 않음(앱 전용 데이터 폴더는 U2) |
| 프로세스 설정 | `UV_THREADPOOL_SIZE=16`(serve 스크립트가 설정), `ATLAS_PORT`, `ATLAS_DEMO_SELF`, `ATLAS_LOG_LEVEL`, `ATLAS_LOG_FORMAT`, `ATLAS_DEV` | reliability-design.md 출처 격리, observability-design.md |
| 환경 | 로컬(개발·시연 겸용)과 GitHub Actions(검사 전용) 두 곳. 스테이징·운영 환경 없음 | team.md Deployment: 서버 환경이 아직 없음 |
| 시연 배포 | `main`에 `v0.1.0` 같은 태그를 붙이고, 시연 컴퓨터에서 그 태그를 체크아웃해 `npm ci && npm start` | team.md Deployment |
| 되돌리기 | 직전 태그나 직전 `main` 커밋을 체크아웃해 같은 명령으로 다시 띄움 | 저장하는 데이터가 없어 되돌릴 데이터가 없음 |
| IaC | 없음(클라우드 자원 없음). 실행 정의는 `package.json` 스크립트, CI 정의는 `.github/workflows/`(CI Pipeline 단계에서 작성) | — |
| 자원 크기 | Node 프로세스 메모리 기본값. 시연 규모 스냅샷은 수 MB | scalability-design.md |
| 지원 런타임 | Node.js `>=22`(CI: 22, 24 / 로컬: 26), npm, 현재 Chromium(Playwright가 받음) | tech-stack-decisions.md |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Fastify HTTP 서버 | API + 정적 파일 | `host: 127.0.0.1`(상수), `maxParamLength: 20000`, `disableRequestLogging: true`, Host·Origin 훅, 보안 헤더 훅, `@fastify/static`(해시 이름 파일 1년 캐시, `index.html`은 no-cache) | security-design.md, performance-design.md |
| 메모리 스냅샷 | 읽은 결과 캐시 | 시작 때 한 번 만들고 얼림, 네 수준 색인 | 무효화 없음(U2에서 바꿔 끼우기) |
| GitHub 저장소 `DrakeRHEE/aidlc-atlas` | 원격 저장소, CI 실행 | 비공개, GitHub Free, `main` 푸시마다 Actions | 무료 실행 시간: Linux 2,000분/월(Q1 메모) |
| GitHub Actions | 푸시 검사 | ubuntu-latest, Node 22·24, `npm ci` → `npm run verify`, 별도 작업 `npm run audit` | cicd-pipeline.md |

데이터베이스, 캐시 서버, 큐, 검색, CDN, DNS, 부하 분산기는 없다.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Fastify 앱과 훅(Host·Origin·보안 헤더·오류 처리) | U1 u1-walking-skeleton | U2~U8 | 각 단위는 자기 등록 파일로 경로를 더할 뿐 훅을 바꾸지 않음(C13) |
| 스냅샷 모양과 기록 읽기 | U1 시작, U2 소유(C9) | U3~U8 | `src/server/record-reader/index.ts`만 사용(NFR11.1) |
| GitHub Actions 작업 정의 | U1(CI Pipeline 단계에서 작성) | 모든 단위 | 같은 `verify` 명령을 씀 |
| 포트 `ATLAS_PORT` | U1 | 모든 단위 | 프로세스 하나 |

## Assumptions & Open Questions

None.
