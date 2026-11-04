# 인프라 명세 — U3 계층과 사람

> 입력: `construction/u3-hierarchy-people/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `inception/domain-design/components.md`, `construction/u3-hierarchy-people/functional-design/functional-spec.md`, `inception/contract-design/contract-summary.md`(C2, C4, C10, C16), U2 `infrastructure-design/infrastructure-specification.md`.
>
> 여전히 로컬 실행이고 클라우드 자원은 없다. U3은 **새 프로세스·포트·나가는 연결·외부 서비스를 더하지 않는다.** 바뀌는 것은 앱 전용 데이터 폴더의 구역 파일 넷과 저장소의 데모 매핑표 하나다. 질문할 것이 없어 이 단계의 질문 파일은 두지 않았다.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| 실행 방식 | U1·U2 그대로: Node.js 프로세스 하나, `npm start` | NFR10.1 |
| 들어오는 연결 | U1 그대로 `127.0.0.1`만. U3 경로도 같은 Host·Origin 훅을 거친다 | NFR2.1, NFR2.3, NFR2.20 |
| 나가는 연결 | 더하지 않음(U2 Git 동기화만). 사람 정보는 밖으로 나가지 않는다 | NFR2.17 |
| 저장 | 앱 전용 데이터 폴더에 구역 파일 넷: `org-assignments.json`, `people-mapping.json`(실제 모드), `org-assignments-demo.json`, `people-mapping-demo.json`(데모 모드). 권한 600, 원자적 쓰기(U2) | NFR3.3, NFR3.4, C16 |
| 저장소 파일 | `demo/people-mapping.json`(지어낸 사람, 읽기만) | NFR4.3, BR18.8 |
| 프로세스 설정 | 새 환경 변수 없음 | — |
| 자원 크기 | 색인 메모리 50MB 이하(설계 한계 규모), 구역 파일은 매핑표 최대 2MB. U2 구역 읽기(`SectionStore.read`)에는 파일 크기 상한이 없으므로 2MB 파일도 그대로 읽힌다(코드 확인). 쓰기 쪽 상한은 `bodyLimit`가 맡는다 | NFR1.31, NFR1.32 |
| 환경 | 로컬(개발·시연)과 GitHub Actions(검사 전용) | team.md Deployment |
| 되돌리기 | 직전 태그 체크아웃. U3 구역 파일은 이전 버전이 읽지 않아 무시되고 남는다. 다시 U3 버전으로 오면 그대로 쓰인다 | U2 되돌리기 원칙 |
| IaC | 없음 | 클라우드 자원 없음 |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Fastify HTTP 서버 | API | U3 경로 등록(C2 전체를 U1에서 넘겨받음, C4). 경로별 `bodyLimit`: `PUT /people/mapping` 2MB, 그 밖 U3 PUT 64KB. 공용 요청 로그·500 줄은 경로 틀(`routeOptions.url`)을 남기게 바꿈 | NFR2.16, NFR2.17 |
| 메모리 캐시 | 계층·사람 결과 | 칸 둘, 열쇠 (snapshotId, 버전) | NFR6.23 |
| 로컬 파일 시스템 | 구역 파일 | U2 `updateSection`/`readParsedSection`만(이 단위가 더하는 U2 창구) | NFR3.3, NFR6.24, NFR6.26 |

데이터베이스, 캐시 서버, 큐, 검색 서버, CDN, DNS, 부하 분산기는 여전히 없다. 검색은 프로세스 안 메모리 색인이다.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| 구역 `org-assignments`(-demo), `people-mapping`(-demo) | U3 | U3만 | U2 구역 큐, `OWN_SECTIONS` 밖 |
| U2 저장 창구(`readParsedSection`, `updateSection`) | U2 (U3이 더함) | U3, 뒤 단위(U6 catalog 등) | `settings`·`sources`는 쓰지 못함 |
| 공용 HTTP 훅 로그 모양 | U1 (U3이 바꿈) | 모든 단위 | 경로 틀만 남김 |
| C2 계층 경로 | U3 (U1에서 넘겨받음) | 화면, U4~U8(C11 창구로) | U1 폴더에 남지 않음 |
| 숫자 자리 | U3 (C13) | U4·U5·U6 | 등록 파일 |

## Assumptions & Open Questions

None.
