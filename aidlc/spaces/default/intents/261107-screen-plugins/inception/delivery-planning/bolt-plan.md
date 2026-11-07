# Bolt 계획 — 화면 재구성·플러그인 인텐트

> 입력:
> - `inception/units-generation/unit-of-work.md`·`unit-of-work-dependency.md`(U15~U21, 의존 4개 + U21 → U18)
> - `unit-of-work-story-map.md`(스토리 27개)
> - `inception/contract-design/contract-summary.md`(C30~C39, 열린 질문)
> - `inception/requirements-analysis/requirements.md`(우선순위: Must → Should → Could, 일정이 모자라면 Could부터 뺌)
> - `inception/refined-mockups/mockups.md`(시연 화면)
> - `inception/domain-design/components.md`
> - `inception/practices-discovery/team-practices.md`와 team.md(작업 단위마다 `main`에 커밋 하나와 푸시, 뼈대 없음, 단위마다 `npm run verify`, 시연 태그 `v0.3.0`)
> - 이 단계의 `delivery-planning-questions.md`(Q1~Q4 모두 A)와 확인 명령 승인(`npm run verify`)
>
> **Bolt**는 한 번의 구축 회차다. 작업 단위 하나를 설계부터 코드·시험까지 끝내 `main`에 커밋하고, 실제로 돌아가는 결과로 끝난다. 이 인텐트는 Bolt 하나가 작업 단위 하나다.
>
> **걷는 뼈대**(walking skeleton, 처음부터 끝까지 한 번 도는 가장 얇은 조각을 먼저 만드는 방식)는 쓰지 않는다. 앱이 이미 끝까지 돌아가는 기존 제품이고, 범위가 `classic`이다(team.md).

## 진행 방식

- 순서: **플러그인 먼저**(Q1 A). U15 → U16 → U17 → U18 → U19 → U20 → U21.
- 하나씩 차례로 만든다(Construction Execution `serial`, Construction Iteration `unit-major`).
  - 한 단위의 설계 단계(Functional Design, NFR Requirements, NFR Design, Infrastructure Design 중 해당하는 것)와 코드 생성을 끝낸다.
  - 그다음 `npm run verify`로 확인하고 `main`에 커밋·푸시한 뒤 다음 단위로 간다.
- 단위 체크포인트: 요청자가 **계속 자동으로 진행**을 골랐다(Q4 A). Construction을 시작할 때 이 선택을 기록한다.
  - 다음 경우에는 멈추고 요청자에게 묻는다: 코드 계획 승인, 확인 명령 실패, 사람이 정할 일.
- 모든 Bolt의 확인 명령: `npm run verify`. 린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험과 커버리지(줄 80%, 경로별 95%), 끝-끝 시험(axe 라이트·다크), 묶음 크기 검사를 돈다.
- 커밋 메시지는 Bolt 이름으로 시작한다(예: `u15-plugin-records: …`). 푸시 뒤 GitHub Actions가 실패하면 고치는 커밋을 따로 남긴다(team.md).

## Bolt 목록

| 순서 | Bolt | 작업 단위 | 우선순위 | 뼈대 |
|---|---|---|---|---|
| 1 | B1 플러그인 기록 읽기 | U15 `u15-plugin-records` | Must | 아님 |
| 2 | B2 카탈로그·적용 현황 | U16 `u16-plugin-adoption` | Must | 아님 |
| 3 | B3 간트 플러그인 단계·페이즈 묶음 | U17 `u17-gantt-plugin-stages` | Must | 아님 |
| 4 | B4 숫자 카드·대시보드 | U18 `u18-metric-cards-dashboard` | Must | 아님 |
| 5 | B5 탐색 마스터-디테일 | U19 `u19-explorer-master-detail` | Must | 아님 |
| 6 | B6 추적 사슬 | U20 `u20-trace-chain` | Should | 아님 |
| 7 | B7 확산·좁은 화면·콘솔 오류 | U21 `u21-polish-spread` | Could | 아님 |

의존 확인: 각 Bolt는 기대는 단위가 모두 앞에 있다(U16·U17 ← U15, U21 ← U16·U18·U19). 위상 순서와 어긋나지 않는다.

## B1 플러그인 기록 읽기 (U15)

- **완료 조건**:
  - `plugin-folder` 출처 등록과 검사가 된다(C31).
  - RecordReader가 매니페스트, 오버레이 frontmatter, 합성 도장, `harness.json` `plugins`, 그래프 플러그인 노드를 읽어 스냅샷에 싣는다(C30).
  - 읽기 문제 수가 `/status`에 더해진다.
  - 샘플 플러그인 폴더와 FR13.3의 상태를 내는 샘플 기록이 있고, 실제 데이터가 없음을 저장소 검사 시험으로 확인한다.
  - 샘플이 바뀌어 기존 시험 기대값이 바뀌면 값만 고치고 이유를 남긴다.
  - `npm run verify`가 통과한다.
- **확인 가설**: 기록 형식(플러그인 자료 실측값)을 지금 RecordReader 패턴(안전 fs, 크기 한도, ReadIssue)으로 그대로 읽을 수 있다. 샘플 하나로 일곱 상태를 모두 낼 수 있다.
- **보이는 결과**: 설정 화면 API(`GET /sources`)에 "플러그인 폴더 · 샘플" 줄이 생기고, `/status`의 읽지 못한 기록 수가 샘플의 깨진 매니페스트 하나만큼 는다. 화면 변화는 B2에서 보인다.

## B2 카탈로그·적용 현황 (U16)

- **완료 조건**:
  - `GET /aidlc-plugins`(C32)가 있다.
  - `/plugin-status?kind=aidlc`·`/cell?kind=aidlc`(C33)가 있고, **쿼리 없는 응답은 지금과 한 글자도 다르지 않다**(기존 시험 고정, Q2 A 위험).
  - 새 상태 값 `composed-disabled`와 이유 `record-unreadable`의 영향 목록을 모두 고쳤다.
  - 프로젝트별 적용 요약 문(C34)이 있다.
  - 플러그인 화면 탭이 넷(AI-DLC 플러그인·적용 현황·사내 도구·버전)이고, 설정 화면에서 플러그인 폴더를 추가할 수 있으며, 프로젝트 플러그인 칸이 바뀌었다.
  - axe 0건(라이트·다크), `npm run verify` 통과.
- **확인 가설**: 두 축 판정 표(FR5.3)로 샘플의 일곱 상태가 화면에 맞게 나뉜다. `kind` 쿼리로 나누면 기존 사내 도구 판정과 보고 숫자가 그대로다.
- **보이는 결과**: 샘플 모드 `/plugins`에서 카탈로그 카드, 켜짐·합성됨·꺼짐·버전 다름·미합성·확인 불가가 섞인 적용 현황 표, 프로젝트 상세의 "적용 2개 · …"가 보인다.

## B3 간트 플러그인 단계·페이즈 묶음 (U17)

- **완료 조건**:
  - `StageRun.pluginAttribution`과 `meta.pluginStages`(C35)가 있다.
  - 간트 페이즈 머리(처음 모두 펼침, 접으면 경과), 한 줄 행, 플러그인 단계 ⬢ 배지와 "(지금 꺼짐)", 네 경우의 표시(FR6.3)가 된다.
  - 표로 보기·키보드 동작은 그대로다.
  - 지난 간트 시험 단언을 옮겼다(단언 수 유지).
  - axe 0건, `npm run verify` 통과.
- **확인 가설**: 슬러그로만 이어도(번호 없이) 샘플의 플러그인 단계가 정확히 귀속되고, 사라진 플러그인의 옛 실행은 일반 단계로 남는다.
- **보이는 결과**: 샘플 인텐트의 타임라인에서 오퍼레이션 페이즈 아래 `prd-doc` 플러그인 단계 막대와 배지가 보인다.

## B4 숫자 카드·대시보드 (U18)

- **완료 조건**:
  - MetricCard가 한 규격이다(줄바꿈 없음, 글자 크기 줄이기, 96~144px).
  - 대시보드 순서가 핵심 지표 → 수 요약 한 줄 → 조직 표·최근 결정 → 접힌 "자세한 숫자 (9)"다.
  - 비용·의사결정 중복이 없다.
  - 카드를 직접 그리던 곳이 바뀌었다.
  - 1600×1000 첫 화면 합격선과 900×900 2×2를 끝-끝으로 확인한다.
  - 옮긴 숫자의 시험을 옮겼다.
  - 진입 묶음 한도 안이다.
  - `npm run verify` 통과.
- **확인 가설**: 숫자를 지우지 않고 접힌 영역으로 옮겨도 시연 장면 1(`dashboard-card-orgs`)과 지난 숫자 시험이 그대로 통과한다.
- **보이는 결과**: 대시보드 첫 화면에 지표 4장과 요약 줄만 보이고, "경과 56.0 h / 대기 8.7 h"가 단어 중간에서 끊기지 않는다.

## B5 탐색 마스터-디테일 (U19)

- **완료 조건**:
  - 분할 패널 등록 계약이 넓어졌다(C36).
  - 탐색 화면 본문에 트리 페인과 상세 패널(선택 없음, 없는 키, 주소 상태, 키보드)이 있다.
  - 시연 가이드와 패널 공유(마지막에 연 쪽, 전환 버튼)가 된다.
  - 역할 상자를 없앴다.
  - 시연 8장면 끝-끝이 통과한다.
  - 진입 묶음 한도 안이다.
  - axe 0건, `npm run verify` 통과.
- **확인 가설**: 앱 틀의 작은 변경만으로 두 단위가 서로를 모른 채 패널 하나를 나눠 쓸 수 있고, 진입 묶음 여유(약 1.7KB) 안에 들어간다.
- **보이는 결과**: `/explore`에서 프로젝트를 고르면 오른쪽 패널에 팀·인텐트 수와 플러그인 칸이 보이고, 시연을 시작하면 같은 패널이 가이드로 바뀐다.

## B6 추적 사슬 (U20, Should)

- **완료 조건**:
  - `traceState`(C38)와 순수 판정 함수가 있다.
  - `/trace`에서 줄을 고르면 사슬 트리가 펼쳐진다.
  - FR 게이지가 있다.
  - "아직 추적 전"이면 끊김 수를 숨긴다.
  - axe 0건, `npm run verify` 통과.
- **확인 가설**: 코드 생성 전 인텐트가 더 이상 실패처럼 보이지 않고, 완료 인텐트의 끊김은 그대로 보인다.
- **보이는 결과**: 진행 중 샘플 인텐트의 추적 줄이 "아직 추적 전"으로 보이고, 완료 인텐트는 트리로 펼쳐진다.

## B7 확산·좁은 화면·콘솔 오류 (U21, Could)

- **완료 조건**:
  - `/analytics/plugin-spread`(C39)와 보고의 "플러그인 확산" 탭이 있다.
  - 900px에서 "시연 시작"이 한 줄이고, 표가 잘리지 않으며, 사이드바가 접힌다.
  - 대시보드 첫 로드 콘솔 오류 0건을 실제 브라우저와 끝-끝으로 확인한다.
  - `npm run verify` 통과.
- **확인 가설**: 적용 요약 하나로 프로젝트 칸과 확산 숫자가 어긋나지 않는다.
- **보이는 결과**: 보고 화면에 "데모 플랫폼 · prd-doc 3/4 (75%) · 확인 불가 1" 줄이 보인다.
- 일정이 모자라면 이 Bolt부터 뺀다(요구사항 1절).

## 인텐트 끝

- 모든 Bolt 뒤 Build and Test 단계에서 목표 판정표를 만든다.
- GitHub Actions가 통과한 커밋에 `v0.3.0` 태그를 붙인다(team.md Deployment).

## Assumptions & Open Questions

- [assumption] Construction 단위 체크포인트의 자동 진행 선택(Q4 A)은 Construction을 시작할 때 엔진이 묻는 자리에서 그대로 기록한다.
- 각 Bolt의 열린 계약 질문(contract-summary.md 열린 질문 표)은 그 Bolt의 Functional Design 또는 NFR Requirements에서 정한다.
