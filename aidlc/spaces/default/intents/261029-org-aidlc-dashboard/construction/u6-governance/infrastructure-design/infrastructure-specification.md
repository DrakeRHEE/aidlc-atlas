# 인프라 명세 — U6 거버넌스

> 입력: `construction/u6-governance/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `inception/domain-design/components.md`(GovernanceCatalog), `construction/u6-governance/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C7, C9, C10, C11, C13), U5 `infrastructure-design/infrastructure-specification.md`.
>
> 로컬 실행이고 클라우드 자원은 없다. U6은 **프로세스·포트·나가는 연결·실행 의존을 더하지 않는다.** 더하는 것은 앱 데이터 폴더의 구역 둘(`catalog`, `catalog-demo`), 서버 경로, 화면 둘, 칸 넷, 데모 조각 셋이다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| 실행 방식 | U1~U5 그대로: Node.js 프로세스 하나, `npm start` | NFR10.1 |
| 들어오는 연결 | `127.0.0.1`만. U6 쓰기 경로(`POST`·`PUT`·`DELETE /api/v1/catalog…`)는 U1 전역 Origin 훅을 받는다(127.0.0.1·localhost 같은 포트만). 읽기 경로는 GET | U1 NFR2.1~NFR2.3, NFR2.32 |
| 나가는 연결 | 없음(ESLint로 네트워크 모듈·전역 금지). 문서 링크는 화면에서 사용자가 누를 때만 브라우저가 연다 | NFR5.8 |
| 저장 | 앱 데이터 폴더(저장소 밖, U2 C10)의 `catalog.json`, `catalog-demo.json` 구역 파일. 원자적 쓰기(임시 파일 → 바꿔 끼움), 깨지면 U2가 개명하고 빈 값 | NFR3.5, NFR6.49 |
| 읽는 파일 | 스냅샷(U2가 읽은 HarnessRecord·documents)과 저장소의 `demo/plugin-catalog.json`(데모 기본, 읽기만) | BR44.2 |
| 쓰는 파일 | 위 구역 둘뿐. 워크스페이스·하니스 설정은 쓰지 않는다 | NFR5.8 |
| 실행 의존 | 더하지 않음(`node:crypto`, `Intl`, Cloudscape 기존 구성 요소) | tech-stack-decisions.md |
| 화면 묶음 | U6 화면은 기존 진입 묶음에 들어간다. `check:bundle` 관문 그대로 | NFR9.11 |
| 자원 크기 | U6 판정 캐시·색인 30MB 이하, 카탈로그 파일 2MB 이하(설계 한계 규모) | NFR1.58, NFR1.59 |
| 데모 조각 | `demo/plugin-catalog.json`, `demo/workspaces/orders/.claude/settings.json`, `demo/workspaces/orders/aidlc/spaces/default/knowledge/documentkb/index.json`(지어낸 값) | NFR4.4, functional-spec 6절 |
| 환경 | 로컬(개발·시연) + GitHub Actions(검사) | team.md Deployment |
| 되돌리기 | 직전 태그 체크아웃. 카탈로그 구역 파일은 앱 데이터 폴더에 남아 이전 버전도 같은 모양으로 읽는다(새 필드는 무시) | — |
| IaC | 없음 | 클라우드 자원 없음 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Fastify HTTP 서버 | API | U6 경로 등록(`src/server/u6-governance/register.ts`, `main.ts` 한 줄). 쓰기 라우트 `bodyLimit` 64KB, 본문 스키마는 모양만, 칸 검사는 `validate.ts` | NFR2.33 |
| 앱 설정 구역 | 카탈로그 저장 | U2 `updateSection` 구역별 큐 + `change` 안 baseUpdatedAt 비교, 모드별 메모리 거울 | NFR6.48, NFR1.53 |
| 메모리 판정 캐시 | 적용 현황·버전·문서 | 열쇠 (snapshotId, 카탈로그 updatedAt, 스냅샷 dataMode) 한 칸, 진행 중 Promise 공유 | NFR6.51, NFR1.58 |
| 정적 파일 | 화면 묶음 | U1 `@fastify/static` 그대로 | — |

데이터베이스, 캐시 서버, 큐, 검색 서버, CDN은 없다.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| 카탈로그 구역 `catalog`, `catalog-demo` | U6 (C10, U2 창구) | U6 | `catalog/store.ts`만 |
| 판정 캐시 + 입구 함수 | U6 | U6 API, 뒤의 U7·U8 | `src/server/u6-governance/index.ts`만(ESLint `u6Internals`) |
| HarnessRecord `disabledPlugins`·ReadIssue 넓히기 | U2 (U6이 고침, 더하기만) | U6 | 읽기만 |
| C11 `listProjects()` | U3 (U6이 더함) | U6, 뒤에 U5·U8 가능 | 읽기만 |
| 숫자 칸 넷 | U3 (C13) | U6이 채움 | 등록 파일 |

## Assumptions & Open Questions

None.
