# 논리 구성 요소 — U1 걷는 뼈대

> 입력: `construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md`(저장소 모양), `construction/u1-walking-skeleton/functional-design/functional-spec.md`(W1~W5), `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`(C1, C2, C9, C13).

U1은 한 프로세스(Node.js 서버)와 그 서버가 내주는 화면(브라우저)으로 이루어진다. 아래 구성 요소는 그 안의 모듈 경계다.

| 논리 구성 요소 | 위치 | 도메인 구성 요소 | 하는 일 | 실패 영역 |
|---|---|---|---|---|
| 시작기 (bootstrap) | `src/server/main.ts` | — | 설정 읽기(`ATLAS_PORT`, `ATLAS_DEMO_SELF`, `ATLAS_LOG_LEVEL`, `ATLAS_LOG_FORMAT`, `ATLAS_DEV`), 출처 목록 → 스냅샷 → 서버 바인딩 순서 제어. `UV_THREADPOOL_SIZE=16`은 `npm run serve` 스크립트가 프로세스 시작 전에 설정 | 설정 오류·포트 사용 중이면 프로세스 종료 |
| 데모 출처 목록 | `src/server/u1-walking-skeleton/demo-sources.ts` | DemoDataset, SourceRegistry | 앱 루트 기준 데모 워크스페이스와 저장소 자신 목록 | 없음(목록만 만듦) |
| 출처 등록부 | `src/server/source-registry/` | SourceRegistry | 원격 주소 정규화, 프로젝트 키(BR2.3), 같은 키 판정(BR2.4) | 순수 함수, 실패 없음 |
| 기록 읽기 | `src/server/record-reader/` (입구 `index.ts`, 파일 접근은 `safe-fs.ts`만) | RecordReader | 워크스페이스·스페이스·인텐트 읽기, 표식 파일·`.git/config` 글자 읽기, 출처마다 10초 제한과 파일 읽기 2개 묶음 | **출처 하나**. 한 출처의 실패·멈춤은 그 출처에 갇힘 |
| 계층 | `src/server/org-directory/` | OrgDirectory | 조직·프로젝트·팀·인텐트 계층과 수 | 순수 함수, 실패 없음 |
| 스냅샷 보관 | `src/server/snapshot/` | RecordReader(C9) | 시작 때 만든 스냅샷 한 벌을 읽기 전용으로 보관 | 없음 |
| HTTP 경계 | `src/server/http/` | WebUI(서버 쪽) | Fastify 앱, Host·Origin 검사, 보안 헤더, C1 껍데기, 오류 처리기, 정적 파일 | **요청 하나**. 처리기 오류는 그 요청의 500으로 끝남 |
| U1 API | `src/server/u1-walking-skeleton/routes.ts` | WebUI | C1 `/health`·`/status`, C2 기본 경로 (U3가 시작할 때 C2 경로를 `src/server/u3-hierarchy-people/`로 옮김) | 요청 하나 |
| 로그 | `src/server/log.ts` | — | pino 로거, 대화형 터미널이면 글, 아니면 JSON (Q1) | 없음 |
| 공유 계약 타입 | `src/shared/contracts/` | — | C1·C2 응답 타입 (서버·화면 공용) | 없음 |
| 화면 틀 | `src/web/app-shell/` | WebUI | Cloudscape AppLayout, 상단 표시줄 자리, 경로 표시, 등록 파일 모으기(C13) | 브라우저 탭 하나 |
| U1 화면 | `src/web/u1-walking-skeleton/` | WebUI | 탐색 트리, 인텐트 목록, 상세 머리, 등록 파일, 문구 `u1.*` | 화면 하나. 오류는 화면 안 알림 |

## 경계 규칙

- 기록 파일을 여는 코드는 `src/server/record-reader/` 안에만 있다. 다른 모듈은 그 입구 파일의 `readSources()`와 스냅샷 타입만 쓴다(NFR11.1, ESLint `no-restricted-imports`).
- 화면은 서버 모듈을 가져오지 않는다. 화면과 서버가 함께 쓰는 것은 `src/shared/`뿐이다.
- 단위 폴더(`u1-walking-skeleton`)는 자기 등록 파일로 앱 틀에 끼워진다. 앱 틀은 단위 이름을 알지 않는다(C13).

## 공유 자원

- **스냅샷**: 프로세스 안 메모리에 한 벌. 시작 뒤에는 바뀌지 않으므로 잠금이 없다(U2에서 바꿔 끼우기가 더해짐).
- **포트**: `127.0.0.1:${ATLAS_PORT}` 하나.
- **파일 시스템**: 출처 폴더는 읽기만, 앱은 쓰지 않는다. 빌드 결과(`dist/`)만 빌드 때 쓴다.

## Assumptions & Open Questions

None.
