# 비즈니스 개요 — AIDLC Atlas

> 기준: 커밋 `6efaec8`, 2026-11-12 전체 재스캔(인텐트 `261112-briefing-style-guide`). 이 문서는 지금 코드가 하는 일을 적는다. 이번 인텐트의 계획은 다루지 않는다.

## 1. 무엇인가

AIDLC Atlas는 **AI-DLC 2.x 워크스페이스가 남긴 기록을 읽기 전용으로 모아 보여주는 로컬 웹 대시보드**다(`package.json` description). 한 컴퓨터에서 `npm start`로 띄우고, `127.0.0.1`에만 바인딩되며(`src/server/config.ts` `BIND_HOST`), 브라우저로 본다.

AI-DLC로 일하는 조직이 여러 저장소에 흩어진 인텐트의 진행·의사결정·비용·플러그인 적용·요구사항 추적을 한곳에서 보고, 경영·팀 단위로 가치 지표(리드 타임, 지렛대, 절감 추정, 보증 수준)를 확인하는 것이 목적이다. 앱은 기록을 **고치지 않는다**. 쓰는 곳은 앱 데이터 폴더(설정, 출처 목록, 매핑표, 카탈로그, 기준선)와 Git 호스팅 출처의 복제본뿐이다.

## 2. 누가 쓰나

- **조직·팀 리더, 경영진**: 대시보드 핵심 지표(히어로), 가치 지표 문장과 카드, 보고 화면(요약·병목·품질·조직 비교·규칙 확산·플러그인 확산), PDF/PNG/CSV/Markdown 내보내기
- **AI-DLC 실무자(개발자·아키텍트)**: 인텐트 상세(단계 간트, 의사결정 그래프·피드, 산출물 보기, 요구사항 추적 트리), 의사결정 검색
- **도입 담당자·관리자**: 출처 등록(로컬 폴더, Git 호스팅, 플러그인 폴더), 조직 지정, 사람 매핑표, 플러그인 카탈로그와 적용 현황, AI-DLC 버전, 사내 문서 목록
- **시연자**: 샘플(데모) 모드와 8장면 시연 가이드(분할 패널)

## 3. 다루는 업무 개념

| 개념 | 뜻 | 코드 위치 |
|---|---|---|
| 출처(Source) | 기록을 읽는 곳: 데모 워크스페이스, 앱 저장소 자신, 로컬 폴더, Git 호스팅 복제본, 플러그인 폴더 | `record-reader/types.ts` `SourceKind`, `source-registry/` |
| 워크스페이스 | 루트 바로 아래에 `aidlc/spaces/`가 있는 폴더 | `record-reader/workspace.ts` |
| 조직 → 프로젝트 → 팀(스페이스) → 인텐트 | 계층. 프로젝트 키는 원격 주소(host/path)이고, 없으면 `path:` + 실제 경로 | `source-registry/normalize.ts`, `u3-hierarchy-people/directory/` |
| 인텐트 기록 | `intents.json` 항목 + 기록 폴더(`aidlc-state.md`, `audit/*.md`, 단계 산출물) | `record-reader/intents.ts`, `state.ts`, `intent-extras.ts` |
| 감사 기록(Audit entry) | `## ` 제목과 `---` 사이의 `**필드**: 값` 묶음. 정해진 이벤트만 읽는다 | `record-reader/audit.ts` |
| 사람 | 복제본(cloneId)을 매핑표 연결이나 감사 파일 첫 커밋 작성자로 사람에 잇는다 | `u3-hierarchy-people/people/` |
| 단계 실행·의사결정 | 감사 기록에서 단계 실행(대기 구간 포함)과 결정(A·R·a·D·RV)을 만든다 | `u4-decisions-time/timeline/` |
| 비용 | `STAGE_COMPLETED`의 `Cost USD`·`By Model`·`By Agent`. 정수 센트로 계산 | `u5-cost/ledger/` |
| 거버넌스 | 플러그인 카탈로그, 적용 현황, AI-DLC 버전, 사내 문서(DocumentKB 색인) | `u6-governance/` |
| 보고·분석 | 기간 요약, 병목, 품질, 조직 비교, 규칙 확산, 플러그인 확산, 히어로 지표, 추이, 활동 히트맵 | `u8-reports-analytics/` |
| 요구사항 추적 | `traceability.json`과 Build and Test 요약의 목표 검증 표로 FR/NFR → 코드·시험 사슬을 만든다 | `record-reader/trace.ts`, `u9-traceability/` |
| 가치 지표 | 리드 타임, 지렛대, 규모, 절감 추정(조직 기준선 기반), 보증 | `u10-value-insights/` |

## 4. 주요 기능 (화면 기준)

| 화면 | 경로 | 담당 폴더 |
|---|---|---|
| 대시보드(첫 화면) | `/` | web u3 + 슬롯(u4·u5·u7·u8·u10) |
| 탐색기(계층 트리 + 목록 + 분할 패널) | `/explore` | web u1 |
| 인텐트 목록(필터 7종) | `/intents` | web u3 |
| 프로젝트·팀 상세 | `/projects/:projectKey`, `/spaces/:spaceKey` | web u3 + 슬롯 |
| 인텐트 상세(요약·타임라인·의사결정·산출물·추적 탭) | `/intents/:intentKey` | web u4 + 슬롯(u5·u6·u9·u10) |
| 의사결정 검색 | `/decisions` | web u4 |
| 비용 | `/cost` | web u5 |
| 추적 목록 | `/trace` | web u9 |
| 플러그인(AI-DLC 플러그인·적용 현황·사내 도구·버전) | `/plugins` | web u6 |
| 사내 문서 | `/documents` | web u6 |
| 보고 | `/reports` | web u8 |
| 사람 | `/people` | web u3 |
| 조직 지정 | `/settings/orgs` | web u3 |
| 설정(출처, 자동 다시 읽기 간격, 조직 기준선) | `/settings` | web u2 (+ u10 기준선 부분) |

상단 표시줄에는 검색(u3), 데이터 모드 표시(셸), 설정 메뉴(u2: 모드·언어·테마·다시 읽기), 시연 시작(u7)이 있다. 한국어·영어 전환, 밝은·어두운 테마를 지원한다.

## 5. 데이터 모드와 개인정보

- **샘플 모드(demo)**: `demo/workspaces/`의 지어낸 기록 5개(billing, insights, orders, sandbox, studio), `demo/plugins/`의 샘플 플러그인 4개, 그리고 기본값으로 이 앱 저장소 자신의 진짜 기록을 읽는다(`ATLAS_DEMO_SELF=off`로 뺄 수 있음).
- **실제 모드(real)**: 설정 화면에서 등록한 출처만 읽는다. 모드별로 매핑표·조직 지정·카탈로그·기준선이 따로 저장된다(`*-demo` 섹션).
- 실제 사내 데이터는 저장소에 넣지 않는다(project.md Forbidden). 로그에는 이름·이메일·cloneId를 가리고(`log.ts` `REDACT_PATHS`), 요청 로그에는 URL 대신 경로 틀만 남긴다(`http/app.ts`).
- 토큰은 `AIDLC_ATLAS_*` 환경 변수 **이름**만 저장한다. 값은 저장·응답·로그 어디에도 남기지 않는다(`app-settings/secret-guard.ts`).

## 6. 배포 형태

로컬 실행만 한다. 서버 환경이나 컨테이너는 없다. "배포"는 `main`의 최신 커밋을 `npm start` 한 번으로 띄우는 것이고, 시연은 CI를 통과한 커밋에 붙인 태그(`v0.1.0`~)로 한다(team.md Deployment).
