# 인프라 명세 — U4 의사결정과 시간

> 입력: `construction/u4-decisions-time/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `inception/domain-design/components.md`, `construction/u4-decisions-time/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C5, C12, C13, C14), U3 `infrastructure-design/infrastructure-specification.md`.
>
> 로컬 실행이고 클라우드 자원은 없다. U4는 **프로세스·포트·저장·나가는 연결을 더하지 않는다.** 바뀌는 것은 실행 의존 둘(마크다운)과 화면 묶음 하나(동적 import)다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| 실행 방식 | U1~U3 그대로: Node.js 프로세스 하나, `npm start` | NFR10.1 |
| 들어오는 연결 | `127.0.0.1`만. U4 경로는 모두 GET이라 Origin 검사 대상 아님(Host 검사는 그대로) | U1 NFR2.1·NFR2.2 |
| 나가는 연결 | 더하지 않음. 마크다운의 바깥 이미지·링크는 불러오지 않음(앱이 그리지 않고 U1 CSP도 막음) | NFR2.23 |
| 저장 | 더하지 않음. 이벤트 색인은 메모리 | 저장하는 관리 정보 없음 |
| 읽는 파일 | 워크스페이스의 산출물(목록 안 경로만, 1MB, safe-fs `openInside`)과 source-manifest.json writes 수 | NFR2.24, BR34.3 |
| 실행 의존 | `react-markdown` 10.x, `remark-gfm` 4.x(lock 고정). 화면 쪽만 쓰이고 서버 묶음에는 들어가지 않음 | tech-stack-decisions.md |
| 화면 묶음 | 마크다운은 `manualChunks`로 이름 붙인 `markdown` 청크(동적 import로만 닿음), gzip 150KB 이하. `build.manifest`로 확인(cicd-pipeline.md 5번) | NFR9.11 |
| 자원 크기 | U4 색인 60MB 이하(설계 한계 규모) | NFR1.42 |
| 환경 | 로컬(개발·시연) + GitHub Actions(검사) | team.md Deployment |
| 되돌리기 | 직전 태그 체크아웃. 저장이 없어 되돌릴 데이터가 없음 | — |
| IaC | 없음 | 클라우드 자원 없음 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Fastify HTTP 서버 | API | U4 경로(C5 + outputs·content·totals) 등록. 공용 훅·CSP 그대로 | NFR2.26, NFR2.27 |
| 메모리 색인 | 이벤트·단계 실행·찾기 글자·합계 | 열쇠 (snapshotId, mappingVersion) 하나 | NFR1.44, NFR6.35 |
| 정적 파일 | 화면 묶음 + 마크다운 청크 | U1 `@fastify/static` 그대로(해시 이름 1년 캐시) | NFR1.40 |

데이터베이스, 캐시 서버, 큐, 검색 서버, CDN은 없다.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| 시간 규칙 모듈 `src/shared/time-rules/` | U4 | U4 서버·화면, U8 | 입구 `index.ts`만 |
| 이벤트 색인 | U4 | U4, U8 | 읽기만 |
| U3 C11 `peopleView` | U3 (U4가 더함) | U4 | 같은 U3 상태에서 열쇠와 동기 resolve |
| record-reader 넓히기 | U2 (U4가 고침) | U4 | 더하기만, 기존 모양 유지 |
| 숫자 자리 11개 | U3 (C13) | U4가 채움 | 등록 파일 |

## Assumptions & Open Questions

None.
