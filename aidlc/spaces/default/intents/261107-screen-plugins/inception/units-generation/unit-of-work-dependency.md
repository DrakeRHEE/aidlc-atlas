# 작업 단위 의존 — 화면 재구성·플러그인 인텐트

> 입력: 이 단계의 `unit-of-work.md`(U15~U21), `inception/domain-design/components.md`(구성 요소 의존), `decisions.md`(ADR-001~006).
>
> 이 문서는 "무엇이 무엇에 기대는지"만 적는다. 무엇을 먼저 만들지는 다음 단계(전달 계획)가 정한다.

## 의존 그래프

```yaml
units:
  - name: u15-plugin-records
    kind: service
    depends_on: []
  - name: u16-plugin-adoption
    kind: service
    depends_on: [u15-plugin-records]
  - name: u17-gantt-plugin-stages
    kind: service
    depends_on: [u15-plugin-records]
  - name: u18-metric-cards-dashboard
    kind: ui
    depends_on: []
  - name: u19-explorer-master-detail
    kind: ui
    depends_on: []
  - name: u20-trace-chain
    kind: service
    depends_on: []
  - name: u21-polish-spread
    kind: service
    depends_on: [u16-plugin-adoption, u18-metric-cards-dashboard, u19-explorer-master-detail]
```

```mermaid
flowchart LR
  U16["U16 카탈로그·적용 현황"] --> U15["U15 플러그인 기록 읽기"]
  U17["U17 간트 플러그인 단계"] --> U15
  U21["U21 확산·좁은 화면·콘솔"] --> U16
  U21 --> U19["U19 탐색 마스터-디테일"]
  U21 --> U18["U18 숫자 카드·대시보드"]
  U20["U20 추적 사슬"]
```

글 설명: 화살표는 "기댄다"는 뜻이다.
- U16과 U17은 U15가 스냅샷에 싣는 플러그인 기록(합성 도장, plugins 선택, 그래프 노드, 매니페스트)과 샘플 데이터가 있어야 코드와 시험이 돈다.
- U21은 세 단위에 기댄다.
  - 플러그인 확산 계산에 U16의 프로젝트별 적용 요약 문이 필요하다.
  - 900px 대시보드와 첫 로드 콘솔 오류는 U18이 다시 배치한 대시보드를 기준으로 확인한다.
  - 위 표시줄 정리는 U19가 역할 상자를 없앤 모양을 기준으로 한다.
- U18, U19, U20은 다른 새 단위에 기대지 않는다.

## 의존의 근거

| 의존 | 왜 필요한가 |
|---|---|
| U16 → U15 | 판정과 카탈로그가 스냅샷의 하니스 플러그인 기록·플러그인 폴더 기록을 읽는다. 시험은 U15의 샘플 기록으로 모든 상태를 확인한다 |
| U17 → U15 | 간트 귀속이 스냅샷의 `.claude` 그래프 노드를 읽는다. 시험은 U15의 플러그인 단계 감사 기록을 쓴다 |
| U21 → U16 | 확산이 PluginAdoption의 프로젝트별 적용 요약 문을 부른다 |
| U21 → U18 | 900px 시험(FR11)과 첫 로드 콘솔 오류 0건 시험(FR12)이 U18의 새 대시보드 배치를 연다 |
| U21 → U19 | 900px 위 표시줄 시험이 역할 상자가 없는 모양을 확인한다. 둘 다 앱 틀 위 표시줄 파일을 고친다 |

## 의존을 두지 않은 근거

| 두 단위 | 왜 따로 만들 수 있나 |
|---|---|
| U18과 U16·U17·U20 | MetricCard를 넓히는 변경은 지금 props를 지킨다. 다른 단위의 카드 시험은 U18 없이 통과한다. 단, U18은 다른 단위 화면에 있는 카드 파일도 고친다(아래 "같은 파일을 고치는 곳"). 그 파일의 **카드 그리기 부분과 그 기대값**은 U18만 고치고, U16·U17·U20은 그 부분을 건드리지 않는다. 그래서 코드·시험 의존은 생기지 않고, 병합할 때 겹칠 수만 있다 |
| U19와 U16 | 탐색 패널의 프로젝트 플러그인 칸은 지금 숫자 자리를 그대로 쓴다. 내용은 U16이 바꾸지만 U19 코드와 시험은 그 자리만 확인한다 |
| U17과 U16 | U4는 U6를 가져오지 않는다(ADR-003). 둘은 같은 스냅샷 값을 따로 읽는다 |
| U20과 나머지 | 추적 상태는 U9 안에서만 바뀐다 |

## 통합 지점

| 지점 | 내는 단위 | 쓰는 단위 | 방식 |
|---|---|---|---|
| 스냅샷 하니스 기록의 플러그인 필드(합성 도장, plugins 선택, 그래프 노드) | U15 | U16, U17 | 공유 계약 `src/shared/contracts/records.ts` 필드 추가, 같은 프로세스 안 호출 |
| 스냅샷의 플러그인 폴더 기록 | U15 | U16 | 같은 프로세스 안 호출 |
| 출처 종류 `plugin-folder`와 출처 목록 응답 | U15 | U16(설정 화면) | HTTP `/api/v1/sources`, 열거 값 추가 |
| 프로젝트별 적용 요약 문 | U16 | U21 | U6 `index.ts` 문(같은 프로세스) |
| `/plugin-status`·카탈로그 API | U16 | 화면(web-u6) | HTTP, 필드·열거 값 추가 |
| 간트 행 플러그인 귀속 필드 | U17 | 화면(web-u4) | HTTP, 필드 추가 |
| 분할 패널 등록 계약(`id`, `useAvailable`, `open(owner?)`) | U19 | web-u1, web-u7 | 앱 틀 등록(C13), 필드·인자 추가 |
| MetricCard 한 규격 | U18 | 모든 화면 | 앱 틀 시각 부품 |
| 추적 응답 상태 값 | U20 | 화면(web-u9) | HTTP, 열거 값 추가 |

계약의 정확한 모양은 Contract Design이 정한다.

## 함께 만들 수 있는 묶음

의존이 없는 단위는 같은 때에 따로 만들 수 있다. 가능한 위상 순서는 여럿이다.

- 처음부터 함께 할 수 있는 것: U15, U18, U19, U20.
- U15 뒤에 함께 할 수 있는 것: U16, U17.
- U16, U18, U19 뒤에: U21.

각 단위는 자기 코드, 기대는 단위, 지금 저장소만으로 시험이 통과해야 한다.

### 같은 파일을 고치는 곳

따로 만들면 병합할 때 겹칠 수 있다. 어떻게 할지는 전달 계획이 정한다. 부분별 소유는 아래와 같다.

| 파일(묶음) | 고치는 단위 | 누가 무엇을 고치나 |
|---|---|---|
| VisualKit `MetricCard`·`HeroMetricCard` | U18 | U18만 |
| VisualKit 배지·색(적용 상태, 플러그인 단계) | U16, U17 | U16은 적용 상태 배지, U17은 플러그인 단계 색·배지. 서로 다른 파일로 둔다 |
| `u6-governance/slots/GovernanceSlots.tsx` | U18, U16 | 카드 그리기와 그 기대값은 U18, 프로젝트 칸 글자(FR9)와 그 기대값은 U16 |
| `u9-traceability/TraceSummaryLine.tsx` | U18, U20 | 카드 그리기는 U18, 추적 상태 글자는 U20 |
| `u5-cost/IntentCostSlot.tsx`, `u4-decisions-time/slots/NumberSlots.tsx`, 인텐트 요약 탭 카드 | U18, U17 | 카드 그리기는 U18, U17은 간트 파일만 고치고 이 파일들은 건드리지 않는다 |
| `u8-reports-analytics/TrendLine.tsx`, 핵심 지표 카드(`HeroSlot`) | U18, U21 | 카드 그리기는 U18. U21은 U18 뒤에 오므로(의존) 확산 탭만 더한다 |
| 앱 틀 위 표시줄 | U19, U21 | 역할 상자 제거는 U19, 900px 정리는 U21(U19 뒤) |
| web-u7 시연 가이드의 분할 패널 호출부(`open('u7-demo')`) | U19 | U19만(C36) |
| 샘플 데이터 `demo/` | U15 | U15만 |

### 샘플 데이터가 바뀔 때

U15는 샘플 프로젝트·인텐트·기록을 더한다. 그래서 지난 화면 시험의 개수 기대값(대시보드 수, 목록 수, 시연 대표 대상 등)이 바뀔 수 있다.
- **U15의 커밋이 바뀐 기대값을 모두 고친다.** 값만 고치고 이유를 남긴다(FR13.5, team.md).
- U18·U19·U20·U21의 새 시험은 샘플 전체 개수를 숫자로 박지 않는다. 시험 안에서 만든 fixture나 API 응답에서 읽은 값으로 확인한다. 그래서 U15가 있든 없든 통과한다.

## Assumptions & Open Questions

- [assumption] 이 범위(`classic`)는 뼈대를 만들지 않으므로, 첫 단위를 통합 조각으로 만들 필요가 없다(team.md Walking Skeleton).
