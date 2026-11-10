# 업무 개요 — AIDLC Atlas

> 기준: 커밋 `431132612904fb096babcba007cd110281d1d578`, 2026-11-09 차분 갱신(직전 인텐트 261107-screen-plugins U15~U21 반영; 2026-11-07 전체 스캔 위에 바뀐 절만 고침). 근거는 `package.json` 설명, `README.md`, 소스 머리 주석, U15~U21 코드 요약이다.

## 무엇을 하는 앱인가

AIDLC Atlas는 여러 저장소에 커밋된 **AI-DLC 2.x 작업 기록**(`aidlc/spaces/<space>/intents/…`의 `intents.json`, `aidlc-state.md`, 감사 기록 `audit/*.md`, 단계 산출물, 규칙 파일, 하니스 설정)을 읽어 조직 단위로 보여 주는 **로컬·읽기 전용 대시보드**다(`package.json`: "a local, read-only dashboard over AI-DLC 2.x workspace records"). 한 컴퓨터의 `127.0.0.1`에서만 열리고(`src/server/config.ts` `BIND_HOST`), 기록 파일을 고치지 않는다. 앱이 쓰는 곳은 저장소 밖 앱 데이터 폴더(설정, 출처 목록, 조직 지정, 사람 매핑표, 플러그인 카탈로그)와 Git 호스팅 출처의 복제본뿐이다.

## 누가 쓰는가

- **조직·팀 리더, 도입 담당자**: 어느 조직·프로젝트·팀에서 AI-DLC를 얼마나 쓰는지, 사람이 언제 판단했는지, 비용이 얼마인지, 어떤 플러그인과 버전을 쓰는지 본다.
- **시연하는 사람**: 샘플 데이터 모드와 시연 가이드(장면 8개, 분할 패널)로 앱을 소개한다(`src/web/u7-demo/`). 청중 역할 선택은 U19에서 제거되어 `/`는 늘 대시보드다. 열람 제한은 없다.

## 핵심 기능(화면 기준)

| 기능 | 화면·경로 | 담당 단위 |
|---|---|---|
| 대시보드(핵심 지표 4개 히어로, 요약 줄 + 탐색 링크, 접힌 "자세한 숫자" 안의 개수 카드 6개 + 자리 카드, 최근 의사결정, 조직 표 — U18 재배치) | `/` | U3 + U4·U5·U8·U7 자리 |
| 탐색 마스터-디테일(본문 좌측 트리 페인 + 인텐트 목록/머리 + 수준별 분할 패널 디테일, F6 포커스 이동 — U19) | `/explore` | U1 |
| 프로젝트·팀 상세 | `/projects/:projectKey`, `/spaces/:spaceKey` | U3 + U4·U5·U6·U7 자리 |
| 인텐트 목록(필터 7개, 진행도) | `/intents` | U3 |
| 인텐트 상세(요약·타임라인(간트: 페이즈 접기/펼치기 묶음, ⬢ 플러그인 단계 배지 — U17)·의사결정(그래프+피드)·산출물·추적 탭) | `/intents/:intentKey?tab=` | U4 + U5·U6·U9 자리 |
| 의사결정 찾기 | `/decisions` | U4 |
| 비용(합계, 순위, 모델·에이전트 비중 도넛, 날짜별 추이) | `/cost` | U5 |
| 플러그인(탭 4개: AI-DLC 카탈로그(기본) · AI-DLC 적용 현황 · 사내 도구(옛 카탈로그 표+양식, 옛 `?tab=catalog`가 여기로) · 버전 — U16) | `/plugins?tab=` | U6 |
| 사내 문서(DocumentKB 색인) | `/documents` | U6 |
| 보고(요약 + 내보내기, 병목, 품질, 조직 비교, 규칙 확산, 플러그인 확산(조직별 채택률 — U21), 추이, 활동 히트맵) | `/reports` | U8 |
| 추적(요구사항 → 스토리 → 구성 요소·단위 → 코드·시험, 게이지, "아직 추적 전" 상태와 목록 줄 펼침 — U20) | `/trace`, 인텐트 상세 추적 탭 | U9 |
| 사람, 조직 지정 | `/people`, `/settings/orgs` | U3 |
| 설정(출처 — 로컬·Git 호스팅·플러그인 폴더(U15), 자동 다시 읽기 주기, 데이터 모드, 언어, 테마; 마지막 읽기 시각은 설정 메뉴의 다시 읽기 항목 보조 줄로(U21)) | `/settings`, 상단 `[⚙ 설정]` | U2 |

## 업무 개념

- **조직 → 프로젝트 → 팀(스페이스) → 인텐트**: 프로젝트 = AI-DLC 워크스페이스 하나(원격 주소로 키를 만든다, `source-registry/normalize.ts`). 팀 = `aidlc/spaces/<name>`. 조직은 원격 주소의 (호스트, 소유자)로 자동으로 정하고, 관리자가 바꿀 수 있다(`u3-hierarchy-people/directory/build.ts`).
- **단계 실행·의사결정 사건**: 감사 기록의 사건(STAGE_*, GATE_*, QUESTION_*, REVIEW_*, UNIT_*, PLAN_APPROVAL_RECORDED 등)에서 단계별 시간과 사람의 판단을 만든다(`u4-decisions-time/timeline/`). 경과·대기 시간 계산은 `src/shared/time-rules/` 한 곳에만 있다.
- **사람 연결**: 매핑표 → 감사 파일의 첫 커밋 작성자 → 미확인 순서로 클론을 사람에 잇는다(`u3-hierarchy-people/people/resolve.ts`).
- **비용**: STAGE_COMPLETED 사건의 비용 필드를 센트 정수로 더한다(`u5-cost/ledger/`).
- **플러그인 카탈로그와 적용 현황**: 카탈로그가 두 갈래다. (1) **사내 도구 카탈로그**는 사람이 앱에서 항목(이름, 도구, 하니스별 제공 여부·plugin id, 설명, 문서 링크)을 적고, 각 저장소에 **커밋된** `.claude/settings.json`의 `enabledPlugins`로 켜짐·설치됨-꺼짐·미적용을 판정한다(`u6-governance/rules/status.ts`). (2) **AI-DLC 플러그인 카탈로그**(U15·U16)는 등록한 **플러그인 폴더 출처**(`plugin-folder`)의 `<플러그인>/.aidlc-plugin/plugin.json` 매니페스트에서 읽고, 채택은 저장소에 커밋된 합성 도장(`.claude/tools/data/plugin-compose-*.json`)과 `harness.json`의 `plugins` 선택으로 켜짐·합성-꺼짐(`composed-disabled`)·미적용을 판정한다(`u6-governance/adoption/judge.ts`의 6행 첫-일치 표; `stage-graph.json` 플러그인 노드가 반대 증언이면 records-disagree로 센다). 두 판정 모두 Claude Code만 하고, 앱에는 설치·적용 버튼이 없다.
- **데이터 모드**: 샘플(저장소의 `demo/workspaces/*` + 이 저장소 자신 + 샘플 플러그인 폴더 `demo/plugins/`) / 실제(등록한 로컬 폴더·Git 호스팅·플러그인 폴더 출처). 모드별로 카탈로그·매핑표·조직 지정 구역이 따로 있다.

## 이번 인텐트(261109-value-metrics)와 맞닿는 업무 사실

가치 파생 지표가 쓸 데이터 원천은 **전부 서버가 이미 계산해 두고 있다**: 사람 차례·경과·대기는 `src/shared/time-rules/`(C12)와 U4 타임라인(`u4-decisions-time/timeline/`, StageRun의 대기 구간), 비용은 U5 장부(`u5-cost/ledger/`, 센트 정수 합·기간·범위·모델/에이전트 비중), 사람 의사결정과 리뷰 지적 처리(dispositions)는 U4 사건 색인(`timeline/dispositions.ts`, `/decisions/*`), 추적 사슬과 추적 상태(`none`·`not-yet`·`traced`)는 U9(`u9-traceability/chain/`, `trace-state.ts`), 거버넌스·플러그인 채택 판정은 U6(`rules/status.ts`, `adoption/judge.ts`, C34 `Governance.aidlcAdoption`)이 갖고 있다. 새 지표는 이 값들을 읽어 조합하면 되고, 기록 파일을 새로 해석할 일은 적다(새 해석이 필요하면 record-reader 한 곳에만 더한다).

## 범위 밖(코드와 README가 밝힌 것)

- 기록 쓰기·워크플로 실행·승인, 플러그인 설치·적용(읽기 전용).
- 다른 기기에서 접속(127.0.0.1 고정), Windows, 프록시 네트워크의 Git 호스팅 출처(`README.md` "알려진 한계").
- 실제 사내 데이터의 저장소 커밋(project.md Forbidden). 저장소의 데이터는 지어낸 샘플뿐이다(`demo/`, `example.com`, `github.com/demo-*`).
