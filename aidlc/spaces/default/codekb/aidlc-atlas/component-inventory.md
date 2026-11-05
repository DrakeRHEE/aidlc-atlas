# 구성 요소 목록 — AIDLC Atlas

> 기준: 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`. 아래 `###` 제목이 구성 요소 이름이며, `reverse-engineering-timestamp.md`의 Scope of Analysis `components` 목록과 글자 그대로 같다. "깊이"는 이번 스캔에서 파일을 열어 읽었는지(깊게) 머리 주석과 내보내는 이름만 봤는지(훑음)를 뜻한다.

## 서버 기반

### server-main
- **위치**: `src/server/main.ts`, `src/server/config.ts`, `src/server/log.ts`
- **책임**: 환경 변수 읽기(포트 1024~65535, `ATLAS_DEMO_SELF`, `ATLAS_DEV`, `ATLAS_GIT_MAX_BYTES`), 앱 데이터 폴더 확인, 첫 읽기 완료 뒤 `127.0.0.1` 바인딩, 시간대 하나를 정해 U4·U5·U8에 전달, U3~U8 조립, 종료 신호.
- **의존**: app-settings, reread-manager, source-registry, http-boundary, server-u1~u8.
- **깊이**: 깊게.

### http-boundary
- **위치**: `src/server/http/app.ts`, `src/server/http/errors.ts`
- **책임**: Host/Origin 허용 목록, 보안 머리(CSP), C1 오류 모양, SPA 대체(`index.html`), `/assets` 장기 캐시, 요청 로그(라우트 틀만), 단위 라우트 플러그인을 `/api/v1` 아래 등록.
- **의존**: Fastify, `@fastify/static`, shared-contracts.
- **깊이**: 깊게.

### record-reader
- **위치**: `src/server/record-reader/` (15파일)
- **책임**: AI-DLC 2.x 기록 해석의 유일한 곳(C14). 출처마다 10초·동시 파일 작업 2개, 읽기 전용 fs(루트 밖 실제 경로 거부), 바뀐 파일만 다시 읽는 커서, 감사 기록 바이트 단위 이어 읽기, 상태 파일(State Version 8만), intents.json, 단계 파일 목록, 규칙 줄, 문서 색인, 하니스 표식·설정, Git 첫 커밋 작성자·표식 이력(isomorphic-git, 5초 예산), 원격 주소, `repos.json`.
- **내보내는 것**: `readSources`, C9 형식, 파서 함수, `createSafeFs`, 한도 상수.
- **이번 인텐트**: `traceability.json`·build-and-test 결과 해석을 더할 곳. 패턴은 `intent-extras.ts`의 `readManifestWrites`(크기 한도 + `cachedFile` + `ReadIssue`).
- **깊이**: 깊게(git-history·remote·repos-json은 훑음).

### snapshot
- **위치**: `src/server/snapshot/index.ts`, `load.ts`
- **책임**: 읽기 결과를 불변 스냅샷(`snapshotId`, 데이터 모드, 출처 요약, 워크스페이스, 4단계 인텐트 색인)으로 만든다.
- **의존**: record-reader(형식), source-registry(프로젝트 키·역할), server-u3-hierarchy-people(`directory/base.ts`).
- **깊이**: 훑음.

### reread-manager
- **위치**: `src/server/reread/manager.ts`
- **책임**: 다시 읽기 상태 기계(한 번에 하나, 버튼은 busy, 자동은 건너뜀, 출처 변경은 한 번 더, 모드 변경은 멈춤 신호), Git 동기화 순서, 실패 시 직전 스냅샷 유지, 스냅샷 교체의 유일한 지점, `/status` 값.
- **깊이**: 훑음.

### app-settings
- **위치**: `src/server/app-settings/`
- **책임**: 앱 데이터 폴더(저장소 밖, 700/600 권한, 저장소 안이면 시작 거부), 구역 파일 원자 쓰기·직렬화, 깨진 파일 이름 바꾸기, 토큰 값 차단.
- **깊이**: 훑음.

### source-registry
- **위치**: `src/server/source-registry/`
- **책임**: 원격 주소 → 프로젝트 키 정규화, 출처 등록·우선순위(로컬 → Git 호스팅, 같으면 먼저 등록), Git 호스팅 복제·가져오기(같은 출처로만 토큰 전송, 이동 응답 검사, 30초 무응답·5분 전체·120MB 한도, 동시 3개).
- **깊이**: 훑음.

## 서버 단위

### server-u1-walking-skeleton
- **위치**: `src/server/u1-walking-skeleton/`
- **책임**: `/health`, 샘플 출처 목록(`demo/workspaces/*` 이름순 + 이 저장소 자신).
- **깊이**: 훑음.

### server-u2-ingestion
- **위치**: `src/server/u2-ingestion/routes.ts`
- **책임**: `/status`, `/reload`, `/sources`, `/settings`.
- **깊이**: 훑음.

### server-u3-hierarchy-people
- **위치**: `src/server/u3-hierarchy-people/`
- **책임**: 조직 매핑(자동·관리자·미분류), 계층·검색·필터, 사람 연결(매핑표 → Git 첫 작성자 → 미확인, 봇 제외), 조직 지정·매핑표 저장, C11 `DirectoryQuery`.
- **깊이**: 훑음.

### server-u4-decisions-time
- **위치**: `src/server/u4-decisions-time/`
- **책임**: 감사 기록 → 단계 실행(StageRun, Construction은 단계 × 단위)·의사결정 사건(DecisionEvent, 승인 화면 답 합치기, 단계·단위 재계산, 지적 처리)·산출물 묶음, `(snapshotId, 매핑 버전)` 키 색인, 검색·최근·합계, 산출물 내용 읽기(목록에 있는 경로만, 1MB).
- **이번 인텐트**: 히어로 지표(사람 참여 시간, 자동 승인 수, 추이)와 간트·그래프 데이터의 원천. `aggregateOf`·`sumAggregates`에 더하는 집계가 들어갈 자리.
- **깊이**: 라우트·집계는 깊게, `timeline/`은 훑음.

### server-u5-cost
- **위치**: `src/server/u5-cost/`
- **책임**: STAGE_COMPLETED 비용 필드 해석(이 단위만), 센트 정수 합, (클론, 단계)마다 마지막 값, 기간(서버 시간대 날짜), 범위 × 기간 합, 모델·에이전트 비중, 인텐트 순위, "정보 없음" 이유.
- **이번 인텐트**: 날짜별 비용 추이의 원천(`StageCost`에 완료 시각이 있음).
- **깊이**: 훑음.

### server-u6-governance
- **위치**: `src/server/u6-governance/`
- **책임**: 플러그인 카탈로그 저장·검증, 프로젝트 × 항목 × 하니스 적용 판정(Claude Code만), AI-DLC 버전 분포·인텐트 추정 버전, 사내 문서 색인.
- **깊이**: 훑음.

### server-u7-demo
- **위치**: `src/server/u7-demo/`
- **책임**: 시연 대표 프로젝트·인텐트(샘플은 `demo/demo-guide.json`, 실제는 사람 결정 수 + 비용 점수), 보고 샘플 기준 기간.
- **깊이**: 훑음.

### server-u8-reports-analytics
- **위치**: `src/server/u8-reports-analytics/`
- **책임**: 기간 요약(완료·진행 중 인텐트, 기간 안 경과·대기, 비용, 사람 결정 수, 조직별), 병목(승인 대기), 품질(리뷰·NOT-READY·지적 심각도, 주·월 묶음, 커버리지 없음), 조직 비교, 학습 규칙 확산.
- **이번 인텐트**: 전주 대비·주간 추이의 원천(`calc/summary.ts`, `calc/quality.ts`의 주 묶음).
- **깊이**: 훑음.

## 공유

### shared-contracts
- **위치**: `src/shared/contracts/` (12파일)
- **책임**: 서버와 화면의 API 모양(C1~C9), 상수(페이지 크기, 한도), 응답마다 필수 필드 목록(`*_REQUIRED_FIELDS`). 실행 의존 없음.
- **깊이**: records·common·decisions·hierarchy는 깊게, 나머지는 훑음.

### shared-time-rules
- **위치**: `src/shared/time-rules/` (5파일)
- **책임**: C12 경과·대기·참여 구간 계산의 유일한 곳(순수, 시계 없음, 95% 커버리지 기준). 서버 U4·U8과 화면이 `index.ts`로만 쓴다.
- **깊이**: index·format·lanes는 깊게, segments·totals는 훑음.

## 화면

### app-shell
- **위치**: `src/web/app-shell/`, `src/web/main.tsx`, `src/web/index.html`
- **책임**: C13 등록 수집(`import.meta.glob('../u*/register.ts')`, 메시지 키 접두·중복 검사), 라우터(history), 문구 카탈로그(ko 기본, en은 ko 위에 덮음), 상태 폴링(10초/1초)과 `dataVersion`, 오류 알림, 언어·테마(`applyMode`), 분할 패널 상태, 상단 표시줄(앱 이름 + 데이터 모드 + 단위 자리) + AppLayout(SideNavigation, Breadcrumb, Flashbar).
- **이번 인텐트**: 상단 표시줄 정리(설정 메뉴), 사이드바 제목 중복, 라우트별 문서 제목, 파비콘, 의미 색 체계, 공통 날짜 형식이 들어갈 곳.
- **깊이**: 깊게.

### api-client
- **위치**: `src/web/api/client.ts`
- **책임**: `/api/v1` 요청, 봉투 풀기, 10초 한도, 오류 → `ApiClientError(messageKey, requestId)`, 취소 신호.
- **깊이**: 깊게.

### web-u1-walking-skeleton
- **위치**: `src/web/u1-walking-skeleton/`
- **책임**: 탐색 화면 `/explore`(조직 → 프로젝트 → 팀 트리, 인텐트 목록, 인텐트 머리), 상태 표시(아이콘 + 글자), 날짜 형식(ko-KR 고정).
- **이번 인텐트**: `intentHref()`가 탐색 화면으로 가는 것(이름 클릭 동작), 날짜 형식, 완료 인텐트 "현재 단계 —".
- **깊이**: 깊게(Explorer 화면은 훑음).

### web-u2-ingestion
- **위치**: `src/web/u2-ingestion/`
- **책임**: 설정 화면(출처 표, 추가 양식, 자동 주기), 상단 표시줄 컨트롤(데이터 모드 스위치, 언어, 테마, 마지막 읽기, 읽지 못한 기록 수, 다시 읽기), 알림.
- **깊이**: 훑음.

### web-u3-hierarchy-people
- **위치**: `src/web/u3-hierarchy-people/`
- **책임**: 대시보드(개수 카드 6 + 자리 카드 3 + 최근 의사결정 + 조직 표), 프로젝트·팀 상세, 인텐트 목록(필터 7개, 주소 유지), 사람, 조직 지정, 상단 검색, C13 숫자 자리 정의(`slots.tsx`), 요청 훅(`use-request.ts`).
- **이번 인텐트**: 대시보드 히어로·온보딩, KPI 카드 규격, 필터 접기, 이름 링크.
- **깊이**: 대시보드·자리·목록 열은 깊게, 나머지는 훑음.

### web-u4-decisions-time
- **위치**: `src/web/u4-decisions-time/`
- **책임**: 인텐트 상세(머리 + 요약 줄 + 자리 6개 세로 배치), 단계 타임라인(목록형), 참여자별 의사결정 그래프(직접 SVG, 레인 8명 + 기타, 점 모양 + 글자, 키보드 이동, 표로 보기), 의사결정 피드(200줄씩, 종류·사람 필터, 기본 전체), 산출물(문서·리뷰 사본, [열기] 패널, 마크다운 지연 묶음), 의사결정 찾기, 숫자 자리 11개.
- **이번 인텐트**: 간트, 그래프 확대·브러시·단계 경계·묶음, 상세 탭, 피드 기본 "사람 결정만", 종류 배지.
- **깊이**: 상세·타임라인·그래프 배치는 깊게, 피드·산출물·찾기는 훑음.

### web-u5-cost
- **위치**: `src/web/u5-cost/`
- **책임**: 비용 화면(기간·범위 선택, 합계와 추정치 줄, 합계 표, 인텐트 순위, 모델·에이전트 비중 막대 표), 숫자 자리 4개, 목록 칸 일괄 로더.
- **이번 인텐트**: 도넛(중앙 합계), 날짜별 비용 추이.
- **깊이**: 훑음(ShareBars는 깊게).

### web-u6-governance
- **위치**: `src/web/u6-governance/`
- **책임**: 플러그인 화면(카탈로그·적용 현황·버전 탭), 사내 문서 화면, 숫자 자리 4개.
- **깊이**: 훑음.

### web-u7-demo
- **위치**: `src/web/u7-demo/`
- **책임**: 시연 가이드(장면 8개, 분할 패널, 강조 테두리, provider로 라우트 변경에도 유지), 역할 선택, 샘플 모드 안내 줄, 자기 저장소 배지.
- **이번 인텐트**: 장면의 강조 선택자가 다른 화면의 `data-testid`에 기대므로, 화면을 바꾸면 `scenes.ts`와 e2e를 함께 확인해야 한다.
- **깊이**: 훑음.

### web-u8-reports-analytics
- **위치**: `src/web/u8-reports-analytics/`
- **책임**: 보고 화면 5개 탭(요약 + 내보내기, 병목, 품질, 조직 비교, 규칙 확산), 기간 선택, PDF·PNG(지연 묶음)·Markdown·CSV 내보내기.
- **이번 인텐트**: 전주 대비 증감, 주간 추이, 활동 히트맵.
- **깊이**: 훑음.

## 데이터·도구·시험

### demo-data
- **위치**: `demo/`
- **책임**: 샘플 모드 기록 4개 워크스페이스(billing은 Kiro, insights, orders는 `default`·`payments` 두 스페이스, sandbox), 인텐트 9개(각각 `aidlc-state.md` + 감사 기록 1~2개), `atlas-workspace.json` 표식, 샘플 매핑표·카탈로그·시연 가이드. 단계 산출물(`traceability.json` 등)은 없다.
- **깊이**: 목록과 `demo-guide.json`만.

### build-scripts
- **위치**: `scripts/`
- **책임**: `build.mjs`(입력 해시로 건너뛰기, vite build + tsc), `dev.mjs`(서버 재시작 + Vite), `check-bundle.mjs`(`markdown`·`report-export` 묶음 150KB gzip, 정적 도달 금지), `make-demo-audit.mjs`(고정 시드 샘플 감사 기록 생성·검사, 새 인텐트는 `DEMO_INTENTS` 끝에).
- **깊이**: 훑음.

### test-suites
- **위치**: `tests/`
- **책임**: 단위별 `server/`·`web/`·`fixtures/` 시험 142개(Vitest 4개 프로젝트), `tests/e2e/<unit>/*.spec.ts` 8개(Playwright, 실제 빌드 + 서버, axe light/dark, CSP 위반 수집), 경계 린트 시험, 성능·메모리 시험, 실제 형식을 줄인 지어낸 fixture(`real-shape/`).
- **깊이**: 구조와 표본만.
