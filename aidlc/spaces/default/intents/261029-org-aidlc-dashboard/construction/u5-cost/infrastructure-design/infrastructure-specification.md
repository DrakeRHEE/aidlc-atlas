# 인프라 명세 — U5 비용

> 입력: `construction/u5-cost/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `inception/domain-design/components.md`(CostLedger), `construction/u5-cost/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C6, C9, C11, C13), U4 `infrastructure-design/infrastructure-specification.md`.
>
> 로컬 실행이고 클라우드 자원은 없다. U5는 **프로세스·포트·저장·나가는 연결·실행 의존을 더하지 않는다.** 바뀌는 것은 서버 경로 둘, 화면 하나, 숫자 칸 넷이다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| 실행 방식 | U1~U4 그대로: Node.js 프로세스 하나, `npm start` | NFR10.1 |
| 들어오는 연결 | `127.0.0.1`만. U5 경로 `GET /api/v1/cost/summary`, `GET /api/v1/cost/intents`는 GET뿐이라 Origin 검사 대상 아님(Host 검사 그대로) | U1 NFR2.1·NFR2.2, NFR5.7 |
| 나가는 연결 | 없음(ESLint로 네트워크 모듈·전역 금지) | NFR5.7 |
| 저장 | 없음. 비용 묶음은 메모리, snapshotId 한 칸 | NFR1.51 |
| 읽는 파일 | 없음. 스냅샷 객체(U2가 이미 읽은 감사 기록 필드)만 | NFR5.7 |
| 실행 의존 | 더하지 않음(센트 정수, `Intl`, Cloudscape 기존 구성 요소) | tech-stack-decisions.md |
| 화면 묶음 | U5 화면은 기존 진입 묶음에 들어간다(크기가 작고 새 의존 없음). U4 `check:bundle` 관문(`markdown` 청크)은 그대로 | NFR9.11 |
| 시간대 | 서버 프로세스 시간대(`Intl` 해석값). 시험은 주입, 끝-끝은 `TZ`를 정하지 않음(이 컴퓨터 그대로) | NFR8.5 |
| 자원 크기 | U5 묶음 20MB 이하(설계 한계 규모) | NFR1.50 |
| 환경 | 로컬(개발·시연) + GitHub Actions(검사) | team.md Deployment |
| 되돌리기 | 직전 태그 체크아웃. 저장이 없어 되돌릴 데이터가 없음 | — |
| IaC | 없음 | 클라우드 자원 없음 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Fastify HTTP 서버 | API | U5 경로 둘 등록(`src/server/u5-cost/register.ts`, `main.ts` 한 줄). querystring 스키마 `additionalProperties: false`. 공용 훅·CSP·오류 처리 그대로 | NFR2.29, NFR2.31 |
| 메모리 비용 묶음 | StageCost·인텐트 묶음 | 열쇠 snapshotId 한 칸, 소속은 요청 때 C11 | NFR1.51, NFR6.43 |
| 정적 파일 | 화면 묶음 | U1 `@fastify/static` 그대로 | — |

데이터베이스, 캐시 서버, 큐, 검색 서버, CDN은 없다.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| 비용 묶음 + `costSummary(...)` | U5 | U5 API, 뒤의 U7·U8 | 다른 단위는 `src/server/u5-cost/index.ts`만(ESLint 허용 목록). `register.ts`는 `src/server/main.ts`만 import한다(단위 폴더 밖이라 린트 대상 아님) |
| U3 C11 `listIntents()` | U3 | U5 | 읽기만 |
| 스냅샷 저장소 | U2 | U5 | `get()` 읽기만 |
| 숫자 칸 넷 | U3 (C13) | U5가 채움 | 등록 파일 |
| `status-group.ts` | 공유 계약 | U3, U5 | import |

## Assumptions & Open Questions

None.
