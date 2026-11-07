# 업무 개요 — AIDLC Atlas

> 기준: 커밋 `b4c9bec7905b79d70bd2d6aab6a88e6a4e7414b8`, 2026-11-07 전체 다시 스캔. 근거는 `package.json` 설명, `README.md`, 소스 머리 주석이다.

## 무엇을 하는 앱인가

AIDLC Atlas는 여러 저장소에 커밋된 **AI-DLC 2.x 작업 기록**(`aidlc/spaces/<space>/intents/…`의 `intents.json`, `aidlc-state.md`, 감사 기록 `audit/*.md`, 단계 산출물, 규칙 파일, 하니스 설정)을 읽어 조직 단위로 보여 주는 **로컬·읽기 전용 대시보드**다(`package.json`: "a local, read-only dashboard over AI-DLC 2.x workspace records"). 한 컴퓨터의 `127.0.0.1`에서만 열리고(`src/server/config.ts` `BIND_HOST`), 기록 파일을 고치지 않는다. 앱이 쓰는 곳은 저장소 밖 앱 데이터 폴더(설정, 출처 목록, 조직 지정, 사람 매핑표, 플러그인 카탈로그)와 Git 호스팅 출처의 복제본뿐이다.

## 누가 쓰는가

- **조직·팀 리더, 도입 담당자**: 어느 조직·프로젝트·팀에서 AI-DLC를 얼마나 쓰는지, 사람이 언제 판단했는지, 비용이 얼마인지, 어떤 플러그인과 버전을 쓰는지 본다.
- **시연하는 사람**: 샘플 데이터 모드와 시연 가이드(장면 8개, 분할 패널)로 앱을 소개한다(`src/web/u7-demo/`).
- **역할 선택**: 시연 가이드의 청중 역할에 따라 첫 화면이 다르다(`src/web/u7-demo/role.ts`). 열람 제한은 없다.

## 핵심 기능(화면 기준)

| 기능 | 화면·경로 | 담당 단위 |
|---|---|---|
| 대시보드(핵심 지표 4개, 시작 안내 카드, 개수 카드 6개 + 자리 카드, 최근 의사결정, 조직 표) | `/` | U3 + U4·U5·U8·U7 자리 |
| 탐색(조직 → 프로젝트 → 팀 트리, 인텐트 목록, 인텐트 머리) | `/explore` | U1 |
| 프로젝트·팀 상세 | `/projects/:projectKey`, `/spaces/:spaceKey` | U3 + U4·U5·U6·U7 자리 |
| 인텐트 목록(필터 7개, 진행도) | `/intents` | U3 |
| 인텐트 상세(요약·타임라인(간트)·의사결정(그래프+피드)·산출물·추적 탭) | `/intents/:intentKey?tab=` | U4 + U5·U6·U9 자리 |
| 의사결정 찾기 | `/decisions` | U4 |
| 비용(합계, 순위, 모델·에이전트 비중 도넛, 날짜별 추이) | `/cost` | U5 |
| 플러그인(카탈로그 · 적용 현황 · 버전 탭) | `/plugins?tab=` | U6 |
| 사내 문서(DocumentKB 색인) | `/documents` | U6 |
| 보고(요약 + 내보내기, 병목, 품질, 조직 비교, 규칙 확산, 추이, 활동 히트맵) | `/reports` | U8 |
| 추적(요구사항 → 스토리 → 구성 요소·단위 → 코드·시험, 게이지) | `/trace`, 인텐트 상세 추적 탭 | U9 |
| 사람, 조직 지정 | `/people`, `/settings/orgs` | U3 |
| 설정(출처, 자동 다시 읽기 주기, 데이터 모드, 언어, 테마) | `/settings`, 상단 `[⚙ 설정]` | U2 |

## 업무 개념

- **조직 → 프로젝트 → 팀(스페이스) → 인텐트**: 프로젝트 = AI-DLC 워크스페이스 하나(원격 주소로 키를 만든다, `source-registry/normalize.ts`). 팀 = `aidlc/spaces/<name>`. 조직은 원격 주소의 (호스트, 소유자)로 자동으로 정하고, 관리자가 바꿀 수 있다(`u3-hierarchy-people/directory/build.ts`).
- **단계 실행·의사결정 사건**: 감사 기록의 사건(STAGE_*, GATE_*, QUESTION_*, REVIEW_*, UNIT_*, PLAN_APPROVAL_RECORDED 등)에서 단계별 시간과 사람의 판단을 만든다(`u4-decisions-time/timeline/`). 경과·대기 시간 계산은 `src/shared/time-rules/` 한 곳에만 있다.
- **사람 연결**: 매핑표 → 감사 파일의 첫 커밋 작성자 → 미확인 순서로 클론을 사람에 잇는다(`u3-hierarchy-people/people/resolve.ts`).
- **비용**: STAGE_COMPLETED 사건의 비용 필드를 센트 정수로 더한다(`u5-cost/ledger/`).
- **플러그인 카탈로그와 적용 현황**: 사람이 앱에서 카탈로그 항목(이름, 도구, 하니스별 제공 여부·plugin id, 설명, 문서 링크)을 적고, 앱은 각 저장소에 **커밋된** `.claude/settings.json`의 `enabledPlugins`로 켜짐·설치됨-꺼짐·미적용을 판정한다. 판정은 Claude Code만 하고, 앱에는 설치·적용 버튼이 없다(`README.md` "플러그인 카탈로그와 적용 현황", `u6-governance/rules/status.ts`).
- **데이터 모드**: 샘플(저장소의 `demo/workspaces/*` + 이 저장소 자신) / 실제(등록한 로컬 폴더·Git 호스팅 출처). 모드별로 카탈로그·매핑표·조직 지정 구역이 따로 있다.

## 이번 인텐트(261107-screen-plugins)와 맞닿는 업무 사실

- 탐색 화면은 트리(왼쪽 메뉴 영역) + 목록/인텐트 머리 구조이고, 인텐트 상세는 별도 화면이다. 분할 패널(SplitPanel)은 지금 시연 가이드만 쓴다.
- 대시보드 숫자 카드는 `MetricCard` 규격을 쓰지만, 비용·거버넌스·추적 자리 몇 곳은 아직 직접 그린다.
- 플러그인 카탈로그는 사람이 적는 목록이고, 플러그인 폴더에서 읽어 오는 기능은 없다. 채택 현황은 커밋된 Claude Code 설정만 근거로 한다. `harness.json`의 `plugins`는 읽어 두지만 쓰지 않고, `plugin-compose-*.json`·`stage-graph.json`은 읽지 않는다.
- 간트는 단계마다 한 줄이고, 플러그인이 더한 단계를 따로 알아보지 않는다(상태 파일의 페이즈 묶음 밖이면 "기타").

## 범위 밖(코드와 README가 밝힌 것)

- 기록 쓰기·워크플로 실행·승인, 플러그인 설치·적용(읽기 전용).
- 다른 기기에서 접속(127.0.0.1 고정), Windows, 프록시 네트워크의 Git 호스팅 출처(`README.md` "알려진 한계").
- 실제 사내 데이터의 저장소 커밋(project.md Forbidden). 저장소의 데이터는 지어낸 샘플뿐이다(`demo/`, `example.com`, `github.com/demo-*`).
