# 인프라 명세 — U7 시연

> 입력: `construction/u7-demo/nfr-design/`(logical-components.md, performance-design.md, security-design.md), `inception/domain-design/components.md`(DemoGuide, DemoDataset), `construction/u7-demo/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C8, C13), U6 `infrastructure-design/infrastructure-specification.md`.
>
> 로컬 실행이고 클라우드 자원은 없다. U7은 **프로세스·포트·저장·나가는 연결·실행 의존을 더하지 않는다.** 더하는 것은 서버 경로 하나(`GET /api/v1/demo/featured`), 앱 틀의 분할 패널·제공자 자리, 상단 막대 요소, 칸 하나, 샘플 워크스페이스 billing과 시연 설정 파일이다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| 실행 방식 | U1~U6 그대로: Node.js 프로세스 하나, `npm start` | NFR10.1 |
| 들어오는 연결 | `127.0.0.1`만. U7 경로는 GET 하나 | U1 NFR2.1, NFR5.9 |
| 나가는 연결 | 없음 | NFR5.9 |
| 저장 | 없음. 역할은 브라우저 localStorage('atlas.role'), 장면 상태는 메모리 | BR57.1 |
| 읽는 파일 | 스냅샷, `demo/demo-guide.json`(읽기만) | BR55.1 |
| 샘플 데이터 | `demo/workspaces/billing/**`(Kiro, 지어낸 값), 감사 기록은 `scripts/make-demo-audit.mjs`(시드 고정)로 만들어 커밋, `demo:audit:check`가 지킴 | NFR6.59, NFR4.5 |
| 샘플 규모 조건 | 조직 3·프로젝트 5는 이 저장소의 Git 원격(origin)과 `ATLAS_DEMO_SELF`(기본 켜짐)에 달림. README '시연 전 점검'에 적음 | BR54.2 |
| 실행 의존 | 더하지 않음(Cloudscape `SplitPanel`·`LiveRegion`·`Select`는 이미 있음) | tech-stack-decisions.md |
| 화면 묶음 | 기존 진입 묶음에 들어감. `check:bundle`은 markdown 청크와 그 정적 import만 보므로 진입 묶음 증가는 재지 않는다 — 빌드 출력의 진입 묶음 크기를 코드 생성 요약에 적는다 | NFR9.11 |
| 환경 | 로컬(개발·시연) + GitHub Actions(검사) | team.md Deployment |
| 되돌리기 | 직전 태그 체크아웃. 저장 데이터 없음(localStorage 역할 값은 이전 버전이 무시) | — |
| IaC | 없음 | 클라우드 자원 없음 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Fastify HTTP 서버 | API | `GET /demo/featured`(`src/server/u7-demo/register.ts`, `main.ts` 한 줄). 스냅샷 맞추기 반복, 실제 모드 결과 snapshotId 한 칸 캐시 | NFR1.61 |
| 정적 파일 | 화면 묶음 | U1 `@fastify/static` 그대로 | — |

데이터베이스, 캐시 서버, 큐, 검색 서버, CDN은 없다.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| 앱 틀 분할 패널·제공자 자리 | U1 (U7이 더함) | U7, 뒤에 U8 가능 | `UnitRegistration.splitPanel`·`provider`, `useSplitPanel()` |
| 상단 막대 자리 | U1 | U2, U7 | topBar 등록 |
| C13 `project.header.badges` | U3 (U7이 더함) | U7 | 등록 파일 |
| U4 집계·U5 intentCosts | U4·U5 | U7 서버 | 입구 함수 |
| 샘플 데이터 `demo/**` | DemoDataset(U1~U7) | 모두 | 읽기만, 생성기로만 감사 기록 |

## Assumptions & Open Questions

None.
