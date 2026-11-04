# 인프라 명세 — U8 보고와 분석

> 입력: `construction/u8-reports-analytics/nfr-design/`(logical-components.md, performance-design.md, security-design.md, reliability-design.md), `nfr-requirements/tech-stack-decisions.md`, `inception/domain-design/components.md`(ReportExporter, WebUI), `construction/u8-reports-analytics/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C8, C12, C13), U7 `infrastructure-design/infrastructure-specification.md`.
>
> 로컬 실행이고 클라우드 자원은 없다. U8은 **프로세스·포트·저장·나가는 연결을 더하지 않는다.** 더하는 것은 서버 경로 둘(`GET /api/v1/reports/summary`, `GET /api/v1/analytics/{kind}`), 화면 경로 `/reports`, 실행 의존 둘(브라우저에서만 쓰는 html-to-image·jsPDF, 지연 불러오기 조각), CSP 한 항목(`img-src 'self' data:`), 샘플 조각이다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| 실행 방식 | U1~U7 그대로: Node.js 프로세스 하나, `npm start` | NFR10.1 |
| 들어오는 연결 | `127.0.0.1`만. U8 경로는 GET 둘 | U1 NFR2.1, NFR2.44 |
| 나가는 연결 | 없음(서버·화면 모두. 내보내기는 브라우저 안에서 만듦) | NFR5.10, NFR2.45 |
| 저장 | 없음. 내보낸 파일은 브라우저 내려받기 폴더(사용자 컴퓨터, 저장소 밖) | NFR3 N/A, NFR4.6 |
| 읽는 파일 | 스냅샷(U2), `demo/demo-guide.json`의 `reportPeriod`(U7이 읽음) | BR61.1 |
| 보안 헤더 | U1 CSP에 `img-src 'self' data:` 한 항목(U1 보안 설계가 허용한 완화). 나머지 그대로 | NFR2.45 |
| 시간대 | `main.ts`가 시작 때 한 번 정해 U4·U5·U8에 같은 값(설정 없으면 이 컴퓨터 시간대) | NFR8.8 |
| 실행 의존 | `html-to-image ~1.11.13`, `jspdf ~4.2.1`(MIT, 브라우저 조각 `report-export`에만) | tech-stack-decisions.md |
| 화면 묶음 | 진입 묶음 크기 그대로, 내보내기 조각 gzip 150KB 이하 — `check:bundle`이 검사 | NFR1.67 |
| 샘플 데이터 | `demo/workspaces/insights/.../261006-dashboard-filters/**`(생성기 맨 끝 항목), 두 스페이스 `memory/project.md`, `demo/demo-guide.json` `reportPeriod`, `demo/people-mapping.json`(새 클론 둘을 기존 지어낸 사람에 이음) — 지어낸 값 | BR68.3, NFR4.6 |
| 환경 | 로컬(개발·시연) + GitHub Actions(검사) | team.md Deployment |
| 되돌리기 | 직전 태그 체크아웃. 저장 데이터 없음 | — |
| IaC | 없음 | 클라우드 자원 없음 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Fastify HTTP 서버 | API | `GET /reports/summary`, `GET /analytics/:kind`(`src/server/u8-reports-analytics/register.ts`, `main.ts` 한 줄). querystring 스키마, 스냅샷 맞추기 반복, 분석 캐시 8개 | NFR1.63, NFR1.64, NFR6.63 |
| 정적 파일 | 화면 묶음 + `report-export` 조각 | U1 `@fastify/static` 그대로 | NFR1.67 |

데이터베이스, 캐시 서버, 큐, 검색 서버, CDN은 없다.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| C12 시간 계산(기간 함수 더함) | U4 | U4, U8 | `src/shared/time-rules/index.ts` 입구 |
| U4 IndexSlot·U5 summary·U6 view·U3 listProjects | U3~U6 | U8 서버 | 입구 함수만 |
| 샘플 기준 기간 | U7 | U8 | U7 입구 `loadReportPeriod(appRoot, logger)` |
| CSP | U1 | 모든 화면 | `app.ts` 상수 |
| 앱 틀 라우트·메뉴 | U1 | U8 | C13 등록 |
| 샘플 데이터 `demo/**` | DemoDataset(U1~U8) | 모두 | 읽기만, 생성기로만 감사 기록 |

## Assumptions & Open Questions

None.
